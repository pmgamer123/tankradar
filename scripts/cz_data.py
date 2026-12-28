"""Holt Daten für Tschechien und legt sie als JSON neben die App.

- data/cz.json: amtliche Höchstpreise (Finanzministerium) und Wechselkurs CZK/EUR (EZB)
- data/cz-stations.json: Tankstellen in Tschechien aus OpenStreetMap (höchstens einmal pro Woche neu)
"""
import datetime as dt, html, json, os, re, sys, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data')
UA = {'User-Agent': 'tankradar-data/1.0 (+https://github.com/pmgamer123/tankradar)'}
MF = 'https://mf.gov.cz/cs/kontrola-a-regulace/cenova-regulace-a-kontrola/maximalni-pripustne-ceny-benzinu-a-nafty'
ECB = 'https://data-api.ecb.europa.eu/service/data/EXR/D.CZK.EUR.SP00.A?lastNObservations=1&format=csvdata'
OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
MONTHS = {'ledna': 1, 'února': 2, 'března': 3, 'dubna': 4, 'května': 5, 'června': 6, 'července': 7, 'srpna': 8, 'září': 9, 'října': 10, 'listopadu': 11, 'prosince': 12}


def get(url, data=None, timeout=60):
    req = urllib.request.Request(url, data=data, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode('utf-8')


def load(name, default):
    try:
        with open(os.path.join(DATA, name), encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return default


def dump(name, obj):
    with open(os.path.join(DATA, name), 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))


def cz_date(s):
    m = re.search(r'(\d{1,2})\.\s*([a-zúůěščřžýáíé]+)\s+(\d{4})', s)
    return dt.date(int(m.group(3)), MONTHS[m.group(2)], int(m.group(1))).isoformat() if m and m.group(2) in MONTHS else None


def max_prices(page):
    t = re.sub(r'<script.*?</script>|<style.*?</style>', ' ', page, flags=re.S)
    t = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', t)))
    b = re.search(r'cena benzinu:\s*([\d]+,[\d]+)\s*Kč', t)
    n = re.search(r'cena nafty:\s*([\d]+,[\d]+)\s*Kč', t)
    if not (b and n):
        raise ValueError('Höchstpreise nicht gefunden')
    valid = {}
    v = re.search(r'Účinnost:\s*(.+?)\s+na celém území', t)
    if v:
        parts = re.split(r'\s[–-]\s', v.group(1), maxsplit=1)
        valid = {'from': cz_date(parts[0]), 'to': cz_date(parts[-1])}
    return {'benzin': float(b.group(1).replace(',', '.')), 'nafta': float(n.group(1).replace(',', '.'))}, valid


def rate():
    rows = [r for r in get(ECB).strip().splitlines() if r.startswith('EXR.')]
    f = rows[-1].split(',')
    return float(f[7]), f[6]


def overpass(q):
    last = None
    for attempt in range(3):
        for url in OVERPASS:
            try:
                return json.loads(get(url, urllib.parse.urlencode({'data': q}).encode(), timeout=200))
            except Exception as e:
                last = e
                print('  ', url, e, file=sys.stderr)
                time.sleep(3)
        time.sleep(20 * (attempt + 1))
    raise last


def dedupe(rows):
    """Gleiche Tankstelle als Punkt und als Fläche erfasst: nur einmal behalten."""
    grid, keep = {}, []
    for r in sorted(rows, key=lambda r: (r[0][0] != 'n', r[0])):
        gx, gy = int(r[1] / .001), int(r[2] / .001)
        near = [k for a in (-1, 0, 1) for b in (-1, 0, 1) for k in grid.get((gx + a, gy + b), [])]
        if any(abs(k[1] - r[1]) < .0006 and abs(k[2] - r[2]) < .0009 and (k[4] or k[3]).lower() == (r[4] or r[3]).lower() for k in near):
            continue
        grid.setdefault((gx, gy), []).append(r)
        keep.append(r)
    return keep


def fill_places(rows):
    """Tankstellen ohne Ortsangabe bekommen den nächstgelegenen Ort (Stadt, Kleinstadt, Dorf) aus OpenStreetMap."""
    if all(r[5] for r in rows):
        return rows
    q = '[out:json][timeout:180];area["ISO3166-1"="CZ"][admin_level=2]->.a;node["place"~"^(city|town|village|suburb)$"](area.a);out;'
    grid = {}
    for e in overpass(q).get('elements', []):
        n = (e.get('tags') or {}).get('name')
        if n:
            grid.setdefault((int(e['lat'] / .05), int(e['lon'] / .05)), []).append((e['lat'], e['lon'], n, e['tags'].get('place')))
    for r in rows:
        if r[5]:
            continue
        gx, gy = int(r[1] / .05), int(r[2] / .05)
        best = None
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                for la, lo, n, kind in grid.get((gx + a, gy + b), []):
                    d = ((la - r[1]) * 111) ** 2 + ((lo - r[2]) * 73) ** 2
                    d *= .5 if kind in ('city', 'town') else 1   # größere Orte leicht bevorzugen
                    if best is None or d < best[0]:
                        best = (d, n)
        if best and best[0] < 36:   # ~6 km
            r[5] = best[1]
    return rows


def stations():
    # In Kacheln abfragen, das schont die Overpass-Server
    els, seen = [], set()
    lats, lngs = [48.5, 49.4, 50.2, 51.1], [12.0, 14.3, 16.6, 18.9]
    for a in range(3):
        for b in range(3):
            bb = f'{lats[a]},{lngs[b]},{lats[a + 1]},{lngs[b + 1]}'
            q = f'[out:json][timeout:120];area["ISO3166-1"="CZ"][admin_level=2]->.a;nwr["amenity"="fuel"](area.a)({bb});out center tags;'
            for e in overpass(q).get('elements', []):
                k = e['type'] + str(e['id'])
                if k not in seen:
                    seen.add(k); els.append(e)
            time.sleep(2)
    j = {'elements': els}
    out = []
    for e in j.get('elements', []):
        t = e.get('tags', {})
        lat = e.get('lat') or (e.get('center') or {}).get('lat')
        lng = e.get('lon') or (e.get('center') or {}).get('lon')
        if lat is None or t.get('disused') or t.get('access') == 'private' or t.get('fuel:diesel') == 'no' and t.get('fuel:octane_95') == 'no':
            continue
        brand = t.get('brand') or ''
        street = ' '.join(x for x in [t.get('addr:street') or t.get('addr:place') or '', t.get('addr:housenumber') or t.get('addr:conscriptionnumber') or ''] if x)
        out.append([e['type'][0] + str(e['id']), round(lat, 6), round(lng, 6), brand, t.get('name') or '', t.get('addr:city') or t.get('addr:place') or '', street, t.get('opening_hours') or ''])
    out = fill_places(dedupe(out))
    if len(out) < 1000:
        raise ValueError(f'nur {len(out)} Tankstellen – Abfrage unvollständig?')
    return out


def main():
    os.makedirs(DATA, exist_ok=True)
    now = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    cz = load('cz.json', {})
    ok = True
    try:
        cz['max'], cz['valid'] = max_prices(get(MF))
        cz['maxAt'] = now
        # Jeden Tag einzeln merken: Das Ministerium veröffentlicht nachmittags schon den Preis für morgen –
        # ohne Verlauf wäre der heutige Preis dann weg (und mit ihm alle tschechischen Tankstellen).
        days = cz.get('days') or {}
        v = cz['valid']
        if v.get('from') and v.get('to'):
            d, end = dt.date.fromisoformat(v['from']), dt.date.fromisoformat(v['to'])
            while d <= end and (end - d).days < 14:
                days[d.isoformat()] = cz['max']; d += dt.timedelta(days=1)
        cz['days'] = dict(sorted(days.items())[-14:])
    except Exception as e:
        print('Höchstpreise:', e, file=sys.stderr); ok = False
    try:
        cz['rate'], cz['rateDate'] = rate()
    except Exception as e:
        print('Wechselkurs:', e, file=sys.stderr); ok = False
    cz['updated'] = now
    cz['src'] = 'Ministerstvo financí ČR (maximální přípustné ceny), EZB-Referenzkurs'
    dump('cz.json', cz)
    st = load('cz-stations.json', {})
    age = 1e9
    if st.get('updated'):
        age = (dt.datetime.now(dt.timezone.utc) - dt.datetime.strptime(st['updated'], '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=dt.timezone.utc)).days
    if st.get('s') and age < 7 and ('--places' in sys.argv or not st.get('placesAt')):
        try:
            st['s'] = fill_places(st['s']); st['placesAt'] = now; dump('cz-stations.json', st)
            print('Orte ergänzt:', sum(1 for r in st['s'] if r[5]), 'von', len(st['s']))
        except Exception as e:
            print('Orte:', e, file=sys.stderr)
    elif age >= 7 or '--stations' in sys.argv:
        try:
            s = stations()
            dump('cz-stations.json', {'updated': now, 'placesAt': now, 'src': '© OpenStreetMap-Mitwirkende (ODbL)', 'cols': ['id', 'lat', 'lng', 'brand', 'name', 'city', 'street', 'hours'], 's': s})
            print('Tankstellen:', len(s))
        except Exception as e:
            print('Tankstellen:', e, file=sys.stderr); ok = False
    print(json.dumps(cz, ensure_ascii=False))
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
