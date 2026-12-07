import argparse
import csv
import json
import re
import unicodedata
from collections import Counter
from pathlib import Path

LANDMARK_ALIASES = {
    'Sultanahmet Mosque': ('Sultan Ahmed Mosque', 'Blue Mosque'),
    'Kinkaku-ji Temple': ('Kinkaku-ji', 'Golden Pavilion'),
    'The National Monument': ('Monas', 'Monumen Nasional'),
    'Oriental Pearl Tower': ('Oriental Pearl TV Tower',),
}
CITY_ALIASES = {'New York City': ('New York', 'NYC'), 'Rio de Janeiro': ('Rio',)}


def normalize(value):
    decomposed = unicodedata.normalize('NFKD', value.casefold())
    return ' '.join(re.findall(r'\w+', ''.join(c for c in decomposed if not unicodedata.combining(c))))


def score(guess, answer, aliases):
    if not answer:
        return 'unscored'
    if normalize(guess) in {'unknown', 'unsure', 'i do not know'}:
        return 'unknown'
    variants = [answer, *aliases.get(answer, ()), *re.findall(r'\(([^)]+)\)', answer), re.sub(r'\s*\([^)]*\)', '', answer)]
    if answer == 'Great Pyramid of Giza' and normalize(guess) in {'pyramids of giza', 'giza pyramids'}:
        return 'group match'
    if normalize(guess) in {normalize(variant) for variant in variants}:
        return 'match'
    return 'needs adjudication'


parser = argparse.ArgumentParser(description='Join a blind human response with its issued landmark review key.')
parser.add_argument('response', type=Path)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
response = json.loads(args.response.read_text())
version = response.get('review version', 'v1')
if version not in {'v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9'}:
    parser.error('Unknown review version')
pilot = Path(__file__).resolve().parents[1] / 'outputs/landmark-pilot'
key = pilot / ('calibration-key.csv' if version == 'v1' else f'calibration-key-{version}.csv')
with key.open(encoding='utf-8-sig', newline='') as source:
    cases = list(csv.DictReader(source))

rows = []
for case in cases:
    prefix = f'Scene {case["scene"]} '
    landmark, city, confidence = (response.get(prefix + field) for field in ('landmark', 'city', 'confidence'))
    if not all(isinstance(value, str) and value.strip() for value in (landmark, city, confidence)) or confidence not in {'Low', 'Medium', 'High'}:
        parser.error(f'Missing or invalid response for scene {case["scene"]}')
    target_visible = normalize(case['selected landmark']) == normalize(case['visible candidate'])
    rows.append({**case, 'review_version': version, 'human_landmark': landmark, 'human_city': city,
                 'human_confidence': confidence,
                 'landmark_result': score(landmark, case['selected landmark'] if target_visible else '', LANDMARK_ALIASES),
                 'city_result': score(city, case['destination'] if target_visible else '', CITY_ALIASES),
                 'terra_landmark_result': score(case.get('Terra landmark', 'Unknown'), case['selected landmark'], LANDMARK_ALIASES)
                 if target_visible and case.get('Terra landmark') else 'unscored',
                 'terra_city_result': score(case.get('Terra city', 'Unknown'), case['destination'], CITY_ALIASES)
                 if target_visible and case.get('Terra city') else 'unscored'})
with args.output.open('x', encoding='utf-8-sig', newline='') as target:
    writer = csv.DictWriter(target, fieldnames=rows[0])
    writer.writeheader()
    writer.writerows(rows)
print(f'Joined {len(rows)} {version} scenes; review unresolved aliases before acceptance.')

for field in ('landmark', 'city'):
    pairs = Counter((row[f'{field}_result'], row[f'terra_{field}_result']) for row in rows)
    comparable = {pair: count for pair, count in pairs.items() if 'unscored' not in pair}
    print(f'{field.capitalize()} comparison (human / Terra): {sum(comparable.values())} paired scenes')
    for (human, terra), count in sorted(comparable.items()):
        print(f'  {human} / {terra}: {count}')
