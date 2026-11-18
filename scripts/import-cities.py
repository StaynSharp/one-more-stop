"""Build the city-search shards from the GeoNames cities500 archive and admin names."""
import argparse
import collections
import json
import pathlib
import unicodedata
import zipfile

def normalize(value):
    return ''.join(c for c in unicodedata.normalize('NFKD', value.lower().strip())
                   if not unicodedata.category(c).startswith('M'))

def shard(prefix):
    key = 0
    for char in prefix[:2]:
        key = (key * 31 + ord(char)) % 128
    return f'{key:02x}'

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cities_zip', type=pathlib.Path)
    parser.add_argument('admin_names', type=pathlib.Path)
    parser.add_argument('output', type=pathlib.Path)
    args = parser.parse_args()
    admins = {}
    for line in args.admin_names.read_text(encoding='utf-8').splitlines():
        key, name, *_ = line.split('\t')
        admins[key] = name
    groups = collections.defaultdict(list)
    with zipfile.ZipFile(args.cities_zip) as archive:
        with archive.open('cities500.txt') as source:
            for raw in source:
                fields = raw.decode('utf-8').rstrip('\n').split('\t')
                identifier, name, ascii_name = fields[:3]
                lat, lon = (round(float(coord), 5) for coord in fields[4:6])
                country = fields[8]
                region = admins.get(f'{country}.{fields[10]}', '')
                population = int(fields[14] or '0')
                keys = sorted({key for value in (name, ascii_name)
                               if (key := normalize(value)) and len(key) >= 2})
                if not keys or not country:
                    continue
                row = [int(identifier), name, region, country, lat, lon, keys]
                for bucket in {shard(key) for key in keys}:
                    groups[bucket].append((population, row))
    args.output.mkdir(parents=True, exist_ok=True)
    for bucket, records in sorted(groups.items()):
        records.sort(key=lambda item: (-item[0], item[1][0]))
        content = json.dumps([row for _, row in records], ensure_ascii=False, separators=(',', ':'))
        (args.output / f'{bucket}.json').write_text(content, encoding='utf-8')

if __name__ == '__main__':
    main()
