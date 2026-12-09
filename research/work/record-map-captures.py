import csv
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
batch, batch_input = sys.argv[1:] if len(sys.argv) > 1 else (
    'map-extraction-reprovenance', 'work/reprovenance-capture-batch.json')
captures = root / 'outputs' / 'landmark-pilot' / batch
models = root / 'work' / 'pilot-revisions' / batch
record = captures / 'revisions.csv'
fields = ('geonames_id destination landmark map_id source revision phone_still phone_clip '
          'main_issue status terra_landmark terra_city terra_confidence').split()
previous = {}
if record.exists():
    with record.open(newline='', encoding='utf-8') as stream:
        previous = {row['geonames_id']: row for row in csv.DictReader(stream)}
rows = []
for city in json.loads((root / batch_input).read_text()):
    rank = city['rank']
    still, clip = f'{rank}.png', f'{rank}.mp4'
    if not all((captures / file).is_file() for file in (still, clip)):
        continue
    rank_model = json.loads((models / f'{rank}.json').read_text())
    parts = rank_model['model']['parts']
    procedural = sum(1 for part in parts if part.get('procedural'))
    derived = len(parts) - procedural
    revision = (f'Rendered {derived} map-derived parts from recorded snapshot'
                if not procedural else
                f'Rendered {derived} map-derived part(s) plus {procedural} procedural parts')
    rows.append(previous.get(city['geonames_id']) or {
        **{key: city[key] for key in fields[:5]},
        'revision': revision,
        'phone_still': still, 'phone_clip': clip,
        'main_issue': 'Extracted feature identity unverified',
        'status': 'Hold for feature identity and blind review',
    })
temporary = record.with_suffix('.tmp')
with temporary.open('w', newline='', encoding='utf-8') as stream:
    writer = csv.DictWriter(stream, fieldnames=fields)
    writer.writeheader()
    writer.writerows(rows)
temporary.replace(record)
print(f'Recorded {len(rows)} capture pairs')
