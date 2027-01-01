#!/usr/bin/env python3
"""Schulferien und Feiertage für alle Bundesländer aus OpenHolidays (ODbL) in data/ferien.json schreiben.
Aufruf: python3 scripts/ferien_data.py <Pfad zu openholidaysapi.data>"""
import csv, json, sys, os, datetime

src = os.path.join(sys.argv[1], 'src', 'de', 'holidays')
y0 = datetime.date.today().year - 1
y1 = y0 + 5
LAND = ['bw', 'by', 'be', 'bb', 'hb', 'hh', 'he', 'mv', 'ni', 'nw', 'rp', 'sl', 'sn', 'st', 'sh', 'th']
ok = lambda d: d and y0 <= int(d[:4]) <= y1
de = lambda n: next((x[3:] for x in n.split(',') if x.startswith('DE ')), n)
out = {'src': 'OpenHolidays (openholidaysapi.org), ODbL', 'school': {}, 'pub': []}
for l in LAND:
    rows = []
    with open(os.path.join(src, f'holidays.school.{l}.csv'), encoding='utf-8-sig') as f:
        for r in csv.DictReader(f, delimiter=';'):
            s, e = r['StartDate'], r['EndDate'] or r['StartDate']
            if not ok(s) or s == e:  # einzelne unterrichtsfreie Tage weglassen
                continue
            rows.append([s, e, de(r['Name'])])
    out['school'][l] = sorted(rows)
with open(os.path.join(src, 'holidays.public.csv'), encoding='utf-8-sig') as f:
    for r in csv.DictReader(f, delimiter=';'):
        if not ok(r['StartDate']):
            continue
        sub = [x.strip().lower() for x in (r['Subdivisions'] or '').split(',') if x.strip()]
        sub = [x.split('-')[-1] for x in sub]
        out['pub'].append([r['StartDate'], de(r['Name']), sub])
out['pub'].sort()
os.makedirs('data', exist_ok=True)
json.dump(out, open('data/ferien.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('ok', sum(len(v) for v in out['school'].values()), len(out['pub']))
