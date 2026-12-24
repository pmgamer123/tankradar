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
OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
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


def stations():
    q = '[out:json][timeout:180];area["ISO3166-1"="CZ"][admin_level=2]->.a;nwr["amenity"="fuel"](area.a);out center tags;'
    last = None
    for url in OVERPASS:
        try:
            j = json.loads(get(url, urllib.parse.urlencode({'data': q}).encode(), timeout=240))
            break
        except Exception as e:
            last = e
            time.sleep(5)
    else:
        raise last
    out = []
    for e in j.get('elements', []):
        t = e.get('tags', {})
        lat = e.get('lat') or (e.get('center') or {}).get('lat')
        lng = e.get('lon') or (e.get('center') or {}).get('lon')
        if lat is None or t.get('disused') or t.get('access') == 'private' or t.get('fuel:diesel') == 'no' and t.get('fuel:octane_95') == 'no':
            continue
        brand = t.get('brand') or t.get('operator') or ''
        street = ' '.join(x for x in [t.get('addr:street') or t.get('addr:place') or '', t.get('addr:housenumber') or t.get('addr:conscriptionnumber') or ''] if x)
        out.append([e['type'][0] + str(e['id']), round(lat, 6), round(lng, 6), brand, t.get('name') or '', t.get('addr:city') or t.get('addr:place') or '', street, t.get('opening_hours') or ''])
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
    if age >= 7 or '--stations' in sys.argv:
        try:
            s = stations()
            dump('cz-stations.json', {'updated': now, 'src': '© OpenStreetMap-Mitwirkende (ODbL)', 'cols': ['id', 'lat', 'lng', 'brand', 'name', 'city', 'street', 'hours'], 's': s})
            print('Tankstellen:', len(s))
        except Exception as e:
            print('Tankstellen:', e, file=sys.stderr); ok = False
    print(json.dumps(cz, ensure_ascii=False))
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
