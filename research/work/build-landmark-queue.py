import csv
import json
import re
import unicodedata
from collections import Counter, defaultdict
from math import asin, cos, isfinite, radians, sin, sqrt
from pathlib import Path


root = Path(__file__).resolve().parents[1]
outputs = root / 'outputs'
pilot = outputs / 'landmark-pilot'


def read_rows(path):
    with path.open(encoding='utf-8-sig', newline='') as source:
        return list(csv.DictReader(source))


catalog = read_rows(outputs / 'landmark-catalog-1000.csv')
identities = json.loads((root / 'work/pilot-identities.json').read_text())
observations = {row['destination']: row for row in read_rows(pilot / 'review-record.csv')}
observations_by_rank = {str(item['rank']): observations[item['destination']] for item in identities}
pilot_forms = {str(item['rank']): item['form'] for item in identities}
assert len(catalog) == len({row['geonames_id'] for row in catalog}) == 1000

id_counts = Counter(city['wikidata_id'] for city in catalog if city['wikidata_id'])
identity_decisions = json.loads((root / 'work/landmark-identity-decisions.json').read_text())
selection_candidates = json.loads((root / 'work/landmark-selection-candidates.json').read_text())
page_candidates_path = root / 'work/landmark-page-coordinate-candidates.json'
page_candidates = json.loads(page_candidates_path.read_text()) if page_candidates_path.exists() else {}
extractions = {}
extraction_failures = {}
for path in sorted((root / 'work/pilot-revisions').glob('map-extraction-*/*.json')):
    result = json.loads(path.read_text())
    destination_id = result['city']['geonames_id']
    if path.parent.name == 'map-extraction-edge-distance':
        result.setdefault("distance_method", "footprint-edge")
    if result['status'] in {'Source request failed', 'Incomplete tile retrieval'}:
        extraction_failures[destination_id] = result
    previous = extractions.get(destination_id)
    if previous and (result['status'] in {'Source request failed', 'Incomplete tile retrieval'}
                     or (previous.get('tile_pattern') and not result.get('tile_pattern')
                         and previous.get('model') == result.get('model'))):
        continue
    extractions[destination_id] = result

def largest_vertical_gap(parts):
    # Screening signal only. A spanning structure can contain intentional voids.
    intervals = sorted((part.get('minHeight', 0), part['height']) for part in parts)
    top = gap = 0
    for bottom, height in intervals:
        gap = max(gap, bottom - top)
        top = max(top, height)
    return gap


def normalized_name(value):
    return ''.join(char for char in unicodedata.normalize('NFKD', value.casefold()) if char.isalnum())


cached_places = defaultdict(set)
searched_ranks = set()
local_qualified_places = defaultdict(set)
for snapshot in sorted((root / 'work/landmark-catalog-geo').glob('*.json')):
    payload = json.loads(snapshot.read_text())
    if 'error' in payload:
        continue
    searched_ranks.add(snapshot.stem)
    for page in payload.get('query', {}).get('pages', []):
        coordinates = page.get('coordinates', [])
        map_id = page.get('pageprops', {}).get('wikibase_item')
        if coordinates and map_id:
            point = coordinates[0]
            place = (map_id, point['lat'], point['lon'], page['pageid'])
            cached_places[normalized_name(page['title'])].add(place)
            qualified = re.fullmatch(r'(.+?)(?:, (.+)| \(([^()]+)\))', page['title'])
            if qualified:
                name, comma_qualifier, parenthetical_qualifier = qualified.groups()
                local_qualified_places[(snapshot.stem, normalized_name(name),
                    normalized_name(comma_qualifier or parenthetical_qualifier))].add(place)


def location_evidence(city):
    if not city['recommended_landmark']:
        return '', 'No catalog selection'
    flags = []
    map_id = city['wikidata_id']
    if not map_id:
        flags.append('Map ID missing')
    elif id_counts[map_id] > 1:
        flags.append('Map ID shared by multiple catalog destinations')
    if not city['landmark_latitude'] or not city['landmark_longitude']:
        return '', ' | '.join([*flags, 'Landmark coordinates missing'])
    lat, lon, landmark_lat, landmark_lon = (float(city[key]) for key in (
        'latitude', 'longitude', 'landmark_latitude', 'landmark_longitude'))
    if not all(isfinite(x) and abs(x) <= limit for x, limit in zip(
            (lat, lon, landmark_lat, landmark_lon), (90, 180, 90, 180))):
        return '', ' | '.join([*flags, 'Coordinates invalid'])
    delta = sin(radians(landmark_lat-lat)/2)**2
    delta += cos(radians(lat))*cos(radians(landmark_lat))*sin(radians(landmark_lon-lon)/2)**2
    distance = 12742*asin(sqrt(min(1, delta)))
    if distance >= 25:
        flags.append('At least 25 km from city center; check district or municipality')
    return f'{distance:.2f}', ' | '.join(flags)

catalog_by_id = {city['geonames_id']: city for city in catalog}
catalog_by_name = defaultdict(list)
for city in catalog:
    catalog_by_name[city['city']].append(city)

revisions_by_city = {}
superseded = set()
for record in sorted(pilot.glob('*/revisions.csv')):
    for revision in read_rows(record):
        destination = revision['destination']
        destination_id = revision.get('geonames_id')
        if not destination_id:
            matches = catalog_by_name[destination]
            if len(matches) != 1:
                raise ValueError(f'Add a GeoNames ID for {destination} in {record}')
            destination_id = matches[0]['geonames_id']
        if catalog_by_id.get(destination_id, {}).get('city') != destination:
            raise ValueError(f'Invalid destination ID for {destination} in {record}')
        for field in ('phone_still', 'phone_clip'):
            capture = record.parent / revision[field]
            if not capture.is_file():
                raise ValueError(f'Missing revision capture {capture}')
            revision[field] = capture.relative_to(pilot).as_posix()
        if revision['status'] == 'Rejected experiment':
            continue
        if revision.get('prior_still'):
            previous = (record.parent / revision['prior_still']).resolve()
            if not previous.is_file():
                raise ValueError(f'Missing previous capture {previous}')
            revision['prior_still'] = previous.relative_to(pilot).as_posix()
            superseded.add(revision['prior_still'])
        revisions_by_city.setdefault(destination_id, []).append(revision)

latest_by_city = {}
for destination, revisions in revisions_by_city.items():
    latest = [row for row in revisions if row['phone_still'] not in superseded]
    if len(latest) != 1:
        raise ValueError(f'Expected one current revision for {destination}; found {len(latest)}')
    latest_by_city[destination] = latest[0]

form_patterns = [
    ('Bridge', r'\b(bridge|puente|ponte|pont)\b'),
    ('Tower', r'\b(tower|torre|minaret|lighthouse)\b'),
    ('Fortification', r'\b(fort|fortress|castle|citadel|fortaleza)\b'),
    ('Religious building', r'\b(cathedral|church|basilica|temple|pagoda|mosque|shrine|monastery|stupa|gurdwara)\b'),
    ('Museum', r'\b(museum|museo|museu)\b'),
    ('Palace', r'\b(palace|palacio|palais)\b'),
    ('Arena', r'\b(stadium|arena|estadio)\b'),
    ('Monument', r'\b(pyramid|monument|statue|memorial|mausoleum|obelisk)\b'),
]


def infer_form(landmark):
    if not landmark:
        return 'No selection'
    return next((form for form, pattern in form_patterns if re.search(pattern, landmark, flags=re.I)), 'Needs classification')


queue = []
for city in catalog:
    baseline = observations_by_rank.get(city['rank'], {})
    extraction = extractions.get(city['geonames_id'], {})
    if extraction and extraction['city']['landmark'] != city['recommended_landmark']:
        extraction = {}
    extracted_parts = (extraction.get('model') or {}).get('parts', [])
    result = baseline.get('lookup_status', '')
    latest = latest_by_city.get(city['geonames_id'], {})
    if not city['recommended_landmark']:
        status = 'Needs landmark selection'
    elif result == 'incorrect landmark returned':
        status = 'Resolve identity mismatch'
    elif result in {'timeout', 'empty response'}:
        status = 'Prepare model'
    elif result.startswith('candidate identity matches'):
        status = 'Revise geometry or framing'
    else:
        status = 'Verify identity and geometry'
    selection = selection_candidates.get(city['geonames_id'], {}) if not city['recommended_landmark'] else {}
    if selection.get('landmark'):
        status = 'Verify proposed landmark exterior'
    distance, identity_flags = location_evidence(city)
    decision = identity_decisions.get(city['wikidata_id'], {})
    if not city['wikidata_id']:
        decision = next((dict(item, map_id=map_id) for map_id, item in identity_decisions.items()
                         if city['geonames_id'] in item['destinations'] and item.get('coordinate_source')), {})
    if city['geonames_id'] not in decision.get('destinations', []):
        decision = {}
    suggested = ()
    matches = cached_places[normalized_name(city['recommended_landmark'])]
    if not matches:
        matches = local_qualified_places[(city['rank'], normalized_name(city['recommended_landmark']),
                                          normalized_name(city['city']))]
    if len(matches) == 1 and (not city['wikidata_id'] or not distance):
        map_id, lat, lon, page_id = next(iter(matches))
        if not city['wikidata_id'] or city['wikidata_id'] == map_id:
            candidate_distance, _ = location_evidence(dict(city, wikidata_id=map_id,
                landmark_latitude=lat, landmark_longitude=lon))
            if candidate_distance and float(candidate_distance) < 25:
                suggested = (map_id, lat, lon, f'https://en.wikipedia.org/?curid={page_id}')
    candidate_id, candidate_lat, candidate_lon, candidate_source = suggested or ('', '', '', '')
    page_candidate = page_candidates.get(city['geonames_id'], {})
    page_distance = ''
    page_status = ''
    if page_candidate:
        page_distance, _ = location_evidence(dict(city, wikidata_id=page_candidate['map_id'],
            landmark_latitude=page_candidate['lat'], landmark_longitude=page_candidate['lon']))
        if not page_distance or float(page_distance) >= 25:
            page_status = 'Check coordinates and destination boundary'
        elif normalized_name(page_candidate['title']) == normalized_name(city['city']):
            page_status = 'City article pin rejected for landmark extraction'
        elif normalized_name(page_candidate['title']) != normalized_name(city['recommended_landmark']):
            title, separator, qualifier = page_candidate['title'].partition(', ')
            if not separator:
                qualified = re.fullmatch(r'(.+) \(([^()]+)\)', page_candidate['title'])
                title, qualifier = qualified.groups() if qualified else ('', '')
            if (normalized_name(title) == normalized_name(city['recommended_landmark'])
                    and normalized_name(qualifier) == normalized_name(city['city'])):
                page_status = 'Title and proximity match; verify mapped feature (city-qualified title)'
            else:
                page_status = 'Check alias or broad article scope'
        else:
            page_status = 'Title and proximity match; verify mapped feature'
    if decision.get('coordinate_source'):
        candidate_id, candidate_lat, candidate_lon, candidate_source = (
            decision.get('map_id', city['wikidata_id']), decision['latitude'], decision['longitude'], decision['coordinate_source'])
    if latest:
        status = 'Candidate rendered; on hold'
    elif status == 'Verify identity and geometry':
        if extracted_parts:
            status = 'Verify extracted feature and refine geometry'
        elif extraction.get('status') == 'No suitable geometry':
            status = 'Find alternate geometry or model procedurally'
        elif extraction:
            status = 'Retry incomplete map extraction'
        elif not distance and not candidate_source:
            status = 'Source landmark coordinates'
        else:
            status = 'Extract geometry at sourced pin'
    page_map_id = page_candidate.get('map_id') if page_status.startswith('Title and proximity match') else None
    if latest.get('map_id') and latest['map_id'] not in {city['wikidata_id'], baseline.get('map_id'), candidate_id, page_map_id}:
        raise ValueError(f'Revision map ID disagrees with available identity records for {city["city"]}')
    queue.append({
        'geonames_id': city['geonames_id'], 'rank': city['rank'], 'destination': city['city'],
        'country': city['country_code'], 'catalog_landmark': city['recommended_landmark'],
        'destination_latitude': city['latitude'], 'destination_longitude': city['longitude'],
        'inferred_form': infer_form(city['recommended_landmark'] or selection.get('landmark', '')),
        'pilot_form': pilot_forms.get(city['rank'], ''),
        'catalog_source': city['source_url'], 'catalog_map_id': city['wikidata_id'],
        'catalog_landmark_latitude': city['landmark_latitude'],
        'catalog_landmark_longitude': city['landmark_longitude'],
        'catalog_distance_km': distance, 'identity_flags': identity_flags,
        'proximity_search_cached': 'Yes' if city['rank'] in searched_ranks else 'No',
        'identity_relationship': decision.get('relationship', ''),
        'identity_relationship_source': decision.get('source', ''),
        'proposed_landmark': selection.get('landmark', ''),
        'proposed_landmark_source': selection.get('source', ''),
        'proposed_landmark_scope': selection.get('scope', ''),
        'candidate_map_id': candidate_id, 'candidate_latitude': candidate_lat,
        'candidate_longitude': candidate_lon, 'candidate_coordinate_source': candidate_source,
        'source_page_title': page_candidate.get('title', ''), 'source_page_map_id': page_candidate.get('map_id', ''),
        'source_page_latitude': page_candidate.get('lat', ''), 'source_page_longitude': page_candidate.get('lon', ''),
        'source_page_coordinate_source': page_candidate.get('source', ''),
        'source_page_distance_km': page_distance, 'source_page_review': page_status,
        'extraction_status': extraction.get('status', ''),
        'extraction_seconds': extraction.get('seconds', ''),
        'extraction_detail': extraction.get('detail', ''),
        'recorded_extraction_failure': extraction_failures.get(city['geonames_id'], {}).get('detail', ''),
        'extraction_distance_method': extraction.get('distance_method', 'Unrecorded') if extraction else '',
        'extraction_building_features': extraction.get('diagnostics', {}).get('buildingFeatures', ''),
        'extraction_usable_parts': extraction.get('diagnostics', {}).get('usableParts', ''),
        'extraction_near_pin_parts': extraction.get('diagnostics', {}).get('nearPinParts', ''),
        'extraction_minimum_height_m': extraction.get('diagnostics', {}).get('minimumHeight', ''),
        'extraction_source': (extraction.get('model') or {}).get('source', ''),
        'extraction_model_id': (extraction.get('model') or {}).get('id', ''),
        'extraction_snapshot': extraction.get('tile_pattern') or ('Unrecorded' if extraction else ''),
        'extraction_attribution': ('https://www.openstreetmap.org/copyright' if extracted_parts else ''),
        'extraction_parts': len(extracted_parts) if extraction else '',
        'extraction_shape': (
            'Single extruded footprint' if len(extracted_parts)==1 else 'Multiple extruded footprints'
        ) if extracted_parts else '',
        'extraction_vertical_gap_m': round(largest_vertical_gap(extracted_parts), 2) if extracted_parts else '',
        'extraction_height_m': max(part['height'] for part in extracted_parts) if extracted_parts else '',
        'extraction_max_ring_vertices': max(len(part['ring']) for part in extracted_parts) if extracted_parts else '',
        'pilot_landmark': baseline.get('landmark', ''), 'pilot_source': baseline.get('source', ''),
        'pilot_map_id': baseline.get('map_id', ''), 'baseline_lookup': result,
        'baseline_seconds': baseline.get('lookup_seconds', ''),
        'returned_landmark': baseline.get('returned_landmark', ''),
        'phone_still': baseline.get('still', ''), 'phone_clip': baseline.get('clip', ''),
        'terra_baseline': baseline.get('automated_recognition', ''),
        'revision_source': latest.get('source', ''),
        'revision': latest.get('revision', ''),
        'revision_phone_still': latest.get('phone_still', ''),
        'revision_phone_clip': latest.get('phone_clip', ''),
        'revision_prior_still': latest.get('prior_still', ''),
        'revision_terra_landmark': latest.get('terra_landmark', ''),
        'revision_terra_city': latest.get('terra_city', ''),
        'revision_terra_confidence': latest.get('terra_confidence', ''),
        'revision_status': latest.get('status', ''),
        'revision_next_action': latest.get('next_review_action', ''),
        'main_issue': latest.get('main_issue', baseline.get('issue', '')), 'status': status,
    })

def geometry_family(name, inferred_form):
    patterns = (
        ('Tiered roofs', r'pagoda|yellow crane tower|yueyang tower'),
        ('Stupas', r'stupa|shwedagon|uppatasanti'),
        ('Cathedrals and churches', r'cathedral|church|basilica'),
        ('Mosques', r'mosque|masjid'),
        ('Pyramids', r'pyramid'),
    )
    for family, pattern in patterns:
        if re.search(rf'\b(?:{pattern})\b', name, re.I):
            if family == 'Tiered roofs' and re.search(r'stupa|shwedagon|uppatasanti', name, re.I):
                return 'Stupas'
            return family
    return inferred_form


for row in queue:
    row['geometry_family'] = geometry_family(row['catalog_landmark'], row['inferred_form'])
    verdict = row['revision_status']
    guess = row['revision_terra_landmark']
    if guess.strip().casefold() == 'unknown' or (guess and verdict == 'Hold after blind geometry screening'):
        outcome = 'Unidentified' if guess.strip().casefold() == 'unknown' else 'Incorrect identification'
        action = 'Verify feature identity and replace generic geometry with distinctive shape'
    elif row['revision_phone_still'] and not guess:
        outcome = 'Blind review pending'
        action = 'Screen anonymous capture and verify feature identity'
    elif verdict == 'Hold for district-aware review':
        outcome = 'Landmark and parent city identified'
        action = 'Check whether human reviewers recognize the district or only the parent city'
    elif verdict.startswith('Hold for human calibration'):
        outcome = 'Terra identified candidate'
        action = 'Compare the blind result against human calibration and address remaining geometry issues'
    elif row['revision_phone_still']:
        outcome = 'Terra guess needs adjudication'
        action = 'Compare the blind guess with the intended landmark and destination'
    else:
        outcome = 'Current capture unavailable'
        action = row['status']
    repair = ''
    if row['revision_phone_still'].startswith('map-extraction-'):
        if float(row['extraction_vertical_gap_m'] or 0) >= 5:
            repair = 'Check vertical continuity'
            action = 'Inspect the vertical gap against a reference and revise missing structural parts'
        elif outcome in {'Unidentified', 'Incorrect identification'}:
            if row['extraction_shape'] == 'Single extruded footprint':
                repair = 'Rebuild exterior profile'
                action = 'Verify feature identity and model the roof, openings, or taper visible in the reference'
            else:
                repair = 'Verify extracted parts'
                action = 'Compare each extracted part against the reference before rebuilding the silhouette'
    row['geometry_repair_track'] = repair
    row['current_recognition_outcome'] = outcome
    row['next_review_action'] = row['revision_next_action'] or action

    if row['proposed_landmark'] and not row['catalog_landmark']:
        identity = 'Proposed landmark documented'
        row['next_review_action'] = row['proposed_landmark_scope']
    elif not row['catalog_landmark']:
        identity = 'Selection pending'
        if row['proposed_landmark_scope']:
            row['next_review_action'] = row['proposed_landmark_scope']
    elif row['identity_relationship_source']:
        identity = 'District or city relationship documented'
    elif 'shared by multiple' in row['identity_flags'] or 'At least 25 km' in row['identity_flags']:
        identity = 'District or city relationship needs review'
    elif any(row[field] for field in ('catalog_distance_km', 'candidate_coordinate_source', 'source_page_coordinate_source')):
        identity = 'Coordinates available for verification'
    else:
        identity = 'Landmark coordinates needed'
    if row['status'] == 'Find alternate geometry or model procedurally' and not row['extraction_detail']:
        if row['extraction_near_pin_parts']:
            row['next_review_action'] = (
                'Check the nearby low parts against an exterior reference before adapting the height filter')
        elif row['extraction_building_features'] == 0:
            row['next_review_action'] = 'Use an alternate source with building coverage at the verified pin'
        elif row['extraction_usable_parts'] == 0:
            row['next_review_action'] = 'Check source heights and footprints or model the exterior from a reference'
        elif row['extraction_near_pin_parts'] == 0:
            row['next_review_action'] = (
                'Verify the feature pin or use an alternate footprint source before procedural modeling')
    if row['status'] == 'Source landmark coordinates':
        row['next_review_action'] = (
            'Check aliases or use an independent landmark source' if row['proximity_search_cached'] == 'Yes'
            else 'Run the proximity search and check direct sources')
    row['identity_review_state'] = identity
    row['feature_review_state'] = ('Extracted feature match pending' if row['extraction_model_id']
                                   else 'No extracted feature recorded')

# Match the issued scene by destination and exact revision path.
calibration_scenes = {}
for case in read_rows(pilot / 'calibration-key-v9.csv'):
    scene = case['scene']
    issued_capture = pilot / 'calibration-scenes-v9' / f'scene-{int(scene):02}.png'
    current_capture = pilot / case['capture']
    if current_capture.is_file() and issued_capture.read_bytes() == current_capture.read_bytes():
        calibration_scenes[(case['destination'], case['capture'])] = scene
for row in queue:
    scene = calibration_scenes.get((row['destination'], row['revision_phone_still']))
    row['human_calibration_form'] = 'v9' if scene else ''
    row['human_calibration_scene'] = scene or ''

with (pilot / 'catalog-queue.csv').open('w', encoding='utf-8-sig', newline='') as target:
    writer = csv.DictWriter(target, fieldnames=queue[0])
    writer.writeheader()
    writer.writerows(queue)

for status in sorted({row['status'] for row in queue}):
    print(f'{status}: {sum(row["status"] == status for row in queue)}')

with (pilot / 'geometry-batches.csv').open('w', encoding='utf-8-sig', newline='') as target:
    writer = csv.writer(target)
    writer.writerow(['geometry family', 'destinations', 'catalog coordinates present', 'candidate captures',
                     'map captures needing geometry revision', 'identity sourcing or boundary review'])
    for form, count in Counter(row['geometry_family'] for row in queue).most_common():
        group = [row for row in queue if row['geometry_family'] == form]
        writer.writerow([form, count, sum(bool(row['catalog_distance_km']) for row in group),
                         sum(bool(row['revision_phone_still']) for row in group),
                         sum(row['revision_status'] == 'Hold after blind geometry screening' for row in group),
                         sum(row['identity_review_state'] in {
                             'Selection pending', 'District or city relationship needs review',
                             'Landmark coordinates needed'} for row in group)])

geometry_inputs = []
current_tile_pattern = json.loads((root / "work/ofm-tilejson.json").read_text())["tiles"][0]
for row in queue:
    if row['revision_phone_still'] or not row['catalog_landmark']:
        continue
    if row['catalog_distance_km']:
        if float(row['catalog_distance_km']) >= 25 and not row['identity_relationship_source']:
            continue
        map_id, lat, lon, source = (row[key] for key in (
            'catalog_map_id', 'catalog_landmark_latitude', 'catalog_landmark_longitude', 'catalog_source'))
    elif row['candidate_coordinate_source']:
        map_id, lat, lon, source = (row[key] for key in (
            'candidate_map_id', 'candidate_latitude', 'candidate_longitude', 'candidate_coordinate_source'))
    else:
        continue
    previous = extractions.get(row['geonames_id'], {})
    previous_city = previous.get('city', {})
    if (previous.get('status') == 'No suitable geometry'
            and previous.get('tile_pattern') == current_tile_pattern
            and previous_city.get('map_id') == map_id
            and previous_city.get('landmark_lat') == float(lat)
            and previous_city.get('landmark_lon') == float(lon)):
        continue
    geometry_inputs.append(dict(rank=int(row['rank']), geonames_id=row['geonames_id'],
        destination=row['destination'], country=row['country'], form=row['inferred_form'],
        landmark=row['catalog_landmark'], landmark_lat=float(lat), landmark_lon=float(lon),
        map_id=map_id, source=source, identity_status='Candidate; verify geometry belongs to this feature'))
(pilot / 'geometry-inputs.json').write_text(json.dumps(geometry_inputs, ensure_ascii=False, indent=2)+'\n')
print(f'{len(geometry_inputs)} coordinate candidates for geometry extraction')

source_page_inputs=[dict(rank=int(row['rank']),geonames_id=row['geonames_id'],destination=row['destination'],
    country=row['country'],form=row['inferred_form'],landmark=row['catalog_landmark'],
    landmark_lat=float(row['source_page_latitude']),landmark_lon=float(row['source_page_longitude']),
    map_id=row['source_page_map_id'],source=row['source_page_coordinate_source'],
    identity_status='Source-page pin; verify geometry belongs to this feature')
    for row in queue if row['source_page_review'].startswith('Title and proximity match')]
(pilot / 'source-page-geometry-inputs.json').write_text(json.dumps(source_page_inputs,ensure_ascii=False,indent=2)+'\n')
