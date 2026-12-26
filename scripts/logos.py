"""Sucht die Logos der Tankstellen-Marken und legt sie als PNG in logos/ ab.

Welche Marken es gibt, kommt aus dem Marken-Verzeichnis von OpenStreetMap
(name-suggestion-index), den tschechischen Tankstellen-Daten und der Liste in der App.
Das Logo kommt – in dieser Reihenfolge – von der Website der Marke (apple-touch-icon),
von Wikidata/Wikimedia Commons oder ersatzweise vom Favicon-Dienst von Google.

logos/index.json:
  n: Name (vereinfacht) -> Datei      f: Datei -> 1 = randlos (eigener Hintergrund)
"""
import io, json, os, re, sys, unicodedata, urllib.parse, urllib.request
from collections import Counter
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'logos')
BROWSER = {'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'}
BOT = {'User-Agent': 'tankradar-logo-bot/1.0 (https://github.com/pmgamer123/tankradar)'}
NSI = 'https://raw.githubusercontent.com/osmlab/name-suggestion-index/main/data/brands/amenity/fuel.json'
LANDS = {'de', 'at', 'cz', '001', '150'}
# Nur ein Standard-Symbol (z. B. WordPress) statt Logo
SKIP = {'fill', 'genol', 'f1', 'freie', 'tam', 'neste', 'texaco'}
# Andere Adresse, wenn die eigene Seite nichts liefert
OVERRIDE = {'total': 'totalenergies.com', 'totalenergies': 'totalenergies.com', 'orlen': 'orlen.pl', 'mol': 'molgroup.info', 'tamoil': 'tamoil.it', 'kaufland': 'kaufland.com', 'socar': 'socarenergy.ch'}
FUELWORDS = re.compile(r'fuel|petrol|gas station|filling|tankst|čerpac|cerpac|benzin|mineral|oil|energ|tankování|petrochem', re.I)


def norm(s):
    s = unicodedata.normalize('NFKD', str(s or '')).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def slug(s):
    return norm(s).replace(' ', '-')[:40] or 'x'


def get(url, timeout=20, bot=False):
    req = urllib.request.Request(url, headers=BOT if bot else BROWSER)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read(), r.geturl(), r.headers.get('Content-Type', '')


def to_img(data, ctype, url):
    if b'<svg' in data[:3000] or 'svg' in ctype or url.lower().split('?')[0].endswith('.svg'):
        import cairosvg
        data = cairosvg.svg2png(bytestring=data, output_width=256)
    im = Image.open(io.BytesIO(data))
    if getattr(im, 'format', '') == 'ICO':
        im.size = max(im.ico.sizes())
        im.load()
    return im.convert('RGBA')


def site_icons(url):
    """Icons einer Website, das beste zuerst."""
    out = []
    try:
        html, final, _ = get(url)
        html = html.decode('utf-8', 'ignore')
        for tag in re.findall(r'<link\b[^>]*>', html, re.I):
            rel = (re.search(r'rel=["\']([^"\']+)', tag, re.I) or [None, ''])[1].lower()
            href = (re.search(r'href=["\']([^"\']+)', tag, re.I) or [None, ''])[1]
            if not href or 'icon' not in rel or 'mask' in rel:
                continue
            sz = re.search(r'sizes=["\'](\d+)', tag, re.I)
            out.append(((2000 if 'apple' in rel else 0) + (int(sz.group(1)) if sz else 100), urllib.parse.urljoin(final, href.replace('&amp;', '&'))))
        out += [(1500, urllib.parse.urljoin(final, '/apple-touch-icon.png'))]
    except Exception as e:
        print('   ', url, e, file=sys.stderr)
    return [u for _, u in sorted(out, key=lambda x: -x[0])]


def fetch_best(urls, need=120):
    best = None
    for url in urls:
        try:
            data, final, ct = get(url, bot='wikimedia' in url)
            im = to_img(data, ct, final)
        except Exception:
            continue
        if min(im.size) >= 64 and (best is None or min(im.size) > min(best[0].size)):
            best = (im, url)
        if best and min(best[0].size) >= need:
            break
    return best


def commons(file):
    return 'https://commons.wikimedia.org/w/index.php?title=Special:FilePath/' + urllib.parse.quote(file.replace(' ', '_')) + '&width=256'


def wikidata(q):
    try:
        j = json.loads(get(f'https://www.wikidata.org/wiki/Special:EntityData/{q}.json', bot=True)[0])
        e = j['entities'][q] if q in j['entities'] else next(iter(j['entities'].values()))
    except Exception as ex:
        print('   wikidata', q, ex, file=sys.stderr)
        return {}
    c = e.get('claims', {})
    val = lambda p: [x['mainsnak'].get('datavalue', {}).get('value') for x in c.get(p, []) if x['mainsnak'].get('datavalue')]
    return {'icon': val('P2910'), 'small': val('P8972'), 'logo': val('P154'), 'web': val('P856'),
            'desc': ' '.join(d.get('value', '') for d in e.get('descriptions', {}).values())}


def wd_search(name):
    """Marke auf Wikidata genau nach Namen suchen – nur Treffer, die nach Tankstelle/Öl klingen und ein Logo haben."""
    for lang in ('cs', 'de', 'en'):
        try:
            j = json.loads(get('https://www.wikidata.org/w/api.php?' + urllib.parse.urlencode({'action': 'wbsearchentities', 'search': name, 'language': lang, 'type': 'item', 'limit': 5, 'format': 'json'}), bot=True)[0])
        except Exception:
            continue
        for h in j.get('search', []):
            if norm(h.get('label')) != norm(name) and norm(name) not in [norm(a) for a in h.get('aliases', [])]:
                continue
            d = wikidata(h['id'])
            if (d.get('logo') or d.get('icon') or d.get('small')) and FUELWORDS.search(d.get('desc', '') + ' ' + h.get('description', '')):
                return h['id']
    return None


def save(im, file):
    im.thumbnail((128, 128), Image.LANCZOS)
    if im.width != im.height:   # quer- oder hochkant: mittig auf ein Quadrat
        s = max(im.size); c = Image.new('RGBA', (s, s), (0, 0, 0, 0)); c.paste(im, ((s - im.width) // 2, (s - im.height) // 2)); im = c
    a = im.getchannel('A')
    full = min(a.getpixel(p) for p in [(1, 1), (im.width - 2, 1), (1, im.height - 2), (im.width - 2, im.height - 2)]) > 200
    im.save(os.path.join(OUT, file + '.png'), optimize=True)
    return 1 if full else 0


def brands():
    """Marken mit allen Namen, unter denen sie vorkommen."""
    src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    doms = dict(re.findall(r"'?([\w\u00c0-\u017f]+)'?: '([^']+)'", re.search(r'const DOMAINS = (\{.*?\});', src).group(1)))
    out = {}   # slug -> {names, q, web}
    def add(name, q=None, web=None, more=()):
        k = slug(name)
        b = out.setdefault(k, {'names': set(), 'q': None, 'web': None, 'label': name})
        b['names'].update(norm(x) for x in (name, *more) if norm(x))
        b['q'] = b['q'] or q; b['web'] = b['web'] or web
    try:
        for it in json.loads(get(NSI, bot=True)[0])['items']:
            if not set(it.get('locationSet', {}).get('include', [])) & LANDS:
                continue
            t = it.get('tags', {})
            add(t.get('brand') or it['displayName'], t.get('brand:wikidata'), None, (it['displayName'], t.get('name', ''), *it.get('matchNames', [])))
    except Exception as e:
        print('NSI:', e, file=sys.stderr)
    for k, d in doms.items():
        hit = next((b for b in out.values() if norm(k) in b['names']), None)
        if hit:
            hit['web'] = hit['web'] or 'https://www.' + OVERRIDE.get(k, d) + '/'; hit['names'].add(norm(k))
        else:
            add(k, None, 'https://www.' + OVERRIDE.get(k, d) + '/')
    for m in re.findall(r"'([^']+)'", re.search(r'const AT_BRANDS = \[(.*?)\];', src).group(1)):
        if not any(norm(m) in b['names'] for b in out.values()):
            add(m)
    try:   # Marken aus den tschechischen Daten, die mindestens zweimal vorkommen
        cz = json.load(open(os.path.join(ROOT, 'data', 'cz-stations.json')))['s']
        for name, n in Counter((r[3] or r[4]).strip() for r in cz if (r[3] or r[4]).strip()).items():
            if n >= 2 and not any(norm(name) in b['names'] for b in out.values()):
                add(name)
    except Exception as e:
        print('CZ:', e, file=sys.stderr)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    try:
        old = json.load(open(os.path.join(OUT, 'index.json')))
    except Exception:
        old = {}
    if 'n' not in old:   # altes Format: {marke: randlos}
        old = {'n': {k: k for k in old}, 'f': dict(old)}
    idx = {'n': dict(old['n']), 'f': dict(old['f'])}
    for k in SKIP:
        idx['f'].pop(k, None)
    idx['n'] = {n: f for n, f in idx['n'].items() if f in idx['f']}
    have = set(idx['f'])
    for k, b in sorted(brands().items()):
        names = b['names']
        file = next((idx['n'][n] for n in names if n in idx['n']), None)   # schon vorhanden
        if not file and not any(n.split(' ')[0] in SKIP for n in names):
            q = b['q'] or (wd_search(b['label']) if not b['web'] else None)
            wd = wikidata(q) if q else {}
            urls = site_icons(b['web']) if b['web'] else []
            if not urls and wd.get('web'):
                urls = site_icons(wd['web'][0])
            best = fetch_best(urls)
            if not best and wd:
                best = fetch_best([commons(f) for f in wd.get('icon', []) + wd.get('small', []) + wd.get('logo', [])], need=64)
            if not best and b['web']:
                best = fetch_best(['https://www.google.com/s2/favicons?domain=' + urllib.parse.urlparse(b['web']).hostname + '&sz=256'])
            if not best:
                print(b['label'], '— nichts gefunden'); continue
            file = slug(b['label'])
            idx['f'][file] = save(best[0], file)
            print(b['label'], '→', file, best[1])
        if not file:
            continue
        for n in names:
            idx['n'].setdefault(n, file)
    json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'), sort_keys=True, ensure_ascii=False)
    print(len(idx['f']), 'Logos,', len(idx['n']), 'Namen,', len(set(idx['f']) - have), 'neu')


if __name__ == '__main__':
    main()
