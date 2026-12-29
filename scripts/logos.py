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
SKIP = {'fill', 'km', 'icom', 'coop', 'caroil', 'lagerhaus', 'unicorn', 'w8', 'vs', 'raiffeisen', 'f1', 'freie', 'tam', 'neste', 'texaco', 'lpg', 'cng', 'petrol', 'as', 'tankstelle', 'cerpaci', 'benzina plus'}
# Feste Websites für Marken, die sonst nichts finden (vor allem Tschechien)
SITES = {'mol': ['molcesko.cz', 'molgroup.info', 'mol.hu'], 'fill': ['fill.cz'], 'ok petrol': ['okpetrol.cz'], 'robin oil': ['robinoil.cz'],
         'hunsgas': ['hunsgas.cz'], 'makro': ['makro.cz'], 'pasoil': ['pasoil.cz'], 'flaga': ['flaga.cz'], 'primagas': ['primagas.cz'],
         'one1': ['one1.cz'], 'unicorn': ['unicorn.cz'], 'martin oil': ['martinoil.cz'], 'vendys petrol': ['vendyspetrol.cz'],
         'koloc oil': ['kolocoil.cz'], 'baltic oil': ['balticoil.cz'], 'free1 gas': ['free1gas.cz'], 'zaris': ['zaris.cz'],
         'chemis': ['chemis.cz'], 'herst': ['herst.cz'], 'vs petrol': ['vspetrol.cz'], 'g a s petroleum': ['gaspetroleum.cz'],
         'w8': ['w8.cz'], 'nikey': ['nikey.cz'], 'kontakt': ['kontakt-cs.cz'], 'hdb': ['hdb.cz'], }
# Zusätzliche Namen für vorhandene Logos
ALIAS = {'ono': 'tank ono', 'tank ono': 'tank ono', 'mol cesko': 'mol', 'mol slovnaft': 'mol'}
BAD_URL = re.compile(r'wp-includes|w-logo|wordpress|default[-_]?(icon|favicon)|placeholder|blank\.', re.I)
FUELPAGE = re.compile(r'čerpací|cerpaci|tankstelle|tanken|fuel|benzin|nafta|diesel|lpg|cng|phm|petrol', re.I)
# Andere Adresse, wenn die eigene Seite nichts liefert
OVERRIDE = {'total': 'totalenergies.com', 'totalenergies': 'totalenergies.com', 'orlen': 'orlen.pl', 'mol': 'molgroup.info', 'tamoil': 'tamoil.it', 'kaufland': 'kaufland.com', 'socar': 'socarenergy.ch'}
FUELWORDS = re.compile(r'fuel|petrol|gas station|filling|tankst|čerpac|cerpac|benzin|mineral|oil|energ|tankování|petrochem', re.I)


def norm(s):
    s = unicodedata.normalize('NFKD', str(s or '')).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def slug(s):
    return norm(s).replace(' ', '-')[:40] or 'x'


def get(url, timeout=15, bot=False):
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


def plain(im):
    """Fast einfarbig oder durchsichtig – kein echtes Logo."""
    sm = im.convert('RGBA').resize((32, 32))
    px = [p for p in sm.getdata() if p[3] > 40]
    if len(px) < 30:
        return True
    cols = Counter((r // 32, g // 32, b // 32) for r, g, b, a in px)
    return len(cols) < 2 or cols.most_common(1)[0][1] > len(px) * .985


def page_logos(url, name=None):
    """Logo-Bilder direkt von der Seite: Firmendaten (JSON-LD), dann Bilder mit „logo“ im Kopfbereich.
    Mit name: nur, wenn die Seite wirklich zu dieser Tankstellen-Marke gehört."""
    try:
        html, final, _ = get(url)
    except Exception as e:
        print('   ', url, e, file=sys.stderr)
        return []
    html = html.decode('utf-8', 'ignore')
    if name:
        head = norm(' '.join(x + ' ' + y for x, y in re.findall(r'<title[^>]*>(.*?)</title>|content=["\']([^"\']{0,200})', html[:20000], re.I | re.S)))
        if norm(name) not in head or not FUELPAGE.search(html):
            print('   ', url, 'gehört nicht zur Marke', file=sys.stderr)
            return []
    out = [urllib.parse.urljoin(final, u.replace('\\/', '/')) for u in re.findall(r'"logo"\s*:\s*(?:\{[^}]*?"url"\s*:\s*)?"([^"]+)"', html)]
    top = html[:max(len(html) // 2, 60000)]
    imgs = []
    for tag in re.findall(r'<img\b[^>]*>', top, re.I):
        attrs = ' '.join(re.findall(r'(?:src|alt|class|id|title)=["\']([^"\']*)', tag, re.I)).lower()
        src = re.search(r'\s(?:data-src|src)=["\']([^"\']+)', tag, re.I)
        if src and 'logo' in attrs and not re.search(r'partner|sponsor|payment|karta|card|footer|social', attrs):
            u = urllib.parse.urljoin(final, src.group(1).replace('&amp;', '&'))
            imgs.append((0 if '.svg' in u.lower() else 1, u))
    out += [u for _, u in sorted(imgs)[:4]]
    return [u for u in out if not u.startswith('data:')]


def fetch_best(urls, need=120):
    best = None
    for url in urls:
        if BAD_URL.search(url):
            continue
        try:
            data, final, ct = get(url, bot='wikimedia' in url)
            if BAD_URL.search(final):
                continue
            im = to_img(data, ct, final)
        except Exception:
            continue
        if plain(im):
            continue
        if min(im.size) >= min(64, need) and (best is None or min(im.size) > min(best[0].size)):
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
    src = open(os.path.join(ROOT, 'app.js'), encoding='utf-8').read()
    m = re.search(r'const DOMAINS = (\{.*?\});', src, re.S)
    doms = dict(re.findall(r"'?([\w\u00c0-\u017f]+)'?: '([^']+)'", m.group(1))) if m else {}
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
    for m in re.findall(r"'([^']+)'", re.search(r'const AT_BRANDS = \[(.*?)\];', src, re.S).group(1)):
        if not any(norm(m) in b['names'] for b in out.values()):
            add(m)
    try:   # Marken aus den tschechischen Daten, die mindestens zweimal vorkommen
        cz = json.load(open(os.path.join(ROOT, 'data', 'cz-stations.json')))['s']
        for name, n in Counter((r[3] or r[4]).strip() for r in cz if (r[3] or r[4]).strip()).items():
            if n >= 2 and not re.search(r'\b(s\.?\s?r\.?\s?o|a\.?\s?s\.?|spol)\b|&|\d', name, re.I) and not any(norm(name) in b['names'] for b in out.values()):
                add(name)
    except Exception as e:
        print('CZ:', e, file=sys.stderr)
    for n in SITES:
        if not any(n in b['names'] for b in out.values()):
            add(n.title())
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
            sites = [b['web']] if b['web'] else []
            sites += ['https://www.' + d + '/' for n in names for d in SITES.get(n, [])]
            sites = list(dict.fromkeys(sites))
            q = b['q'] or wd_search(b['label'])
            wd = wikidata(q) if q else {}
            if wd.get('web'):
                sites.append(wd['web'][0])
            best = None
            for w in sites:   # 1. großes App-Icon der Website
                best = best or fetch_best(site_icons(w))
            if not best and wd:   # 2. Wikidata / Commons
                best = fetch_best([commons(f) for f in wd.get('icon', []) + wd.get('small', []) + wd.get('logo', [])], need=64)
            for w in sites:   # 3. Logo-Bild direkt auf der Seite
                best = best or fetch_best(page_logos(w), need=64)
            if not best and not sites:   # 4. Website erraten – nur wenn dort wirklich die Marke steht
                base = norm(b['label']).replace(' ', '')
                for tld in ('cz', 'de', 'at', 'com'):
                    if len(base) < 3 or best:
                        break
                    w = f'https://www.{base}.{tld}/'
                    pl = page_logos(w, b['label'])
                    if pl:
                        best = fetch_best(site_icons(w)) or fetch_best(pl, need=64)
            for w in sites:   # 5. Favicon-Dienste
                h = urllib.parse.urlparse(w).hostname
                best = best or fetch_best([f'https://www.google.com/s2/favicons?domain={h}&sz=256', f'https://icons.duckduckgo.com/ip3/{h}.ico'], need=48)
            if not best:
                print(b['label'], '— nichts gefunden'); continue
            file = slug(b['label'])
            idx['f'][file] = save(best[0], file)
            print(b['label'], '→', file, best[1])
        if not file:
            continue
        for n in names:
            idx['n'].setdefault(n, file)
    for a, t in ALIAS.items():   # feste Zusatznamen
        if t in idx['n']:
            idx['n'].setdefault(a, idx['n'][t])
    json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'), sort_keys=True, ensure_ascii=False)
    print(len(idx['f']), 'Logos,', len(idx['n']), 'Namen,', len(set(idx['f']) - have), 'neu')


if __name__ == '__main__':
    main()
