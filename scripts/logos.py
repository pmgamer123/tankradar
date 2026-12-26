"""Lädt die Logos der Tankstellen-Marken einmalig und legt sie als PNG in logos/ ab.

Quelle ist jeweils die Website der Marke (apple-touch-icon bzw. das größte Icon),
ersatzweise der Favicon-Dienst von Google. Die App nutzt dann diese Dateien –
das ist schneller und klappt auch offline.
"""
import io, json, os, re, sys, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'logos')
UA = {'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'}
from PIL import Image

def get(url, timeout=25):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read(), r.geturl(), r.headers.get('Content-Type', '')

# Andere Adresse, wenn die deutsche Seite kein Logo liefert
OVERRIDE = {'total': 'totalenergies.com', 'totalenergies': 'totalenergies.com', 'orlen': 'orlen.pl', 'mol': 'molgroup.info', 'tamoil': 'tamoil.it', 'kaufland': 'kaufland.com', 'marktkauf': 'marktkauf.de', 'socar': 'socarenergy.ch'}
# Nur ein Standard-Symbol (z. B. WordPress) statt Logo
SKIP = {'fill', 'genol'}


def domains():
    src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    m = re.search(r'const DOMAINS = (\{.*?\});', src)
    return dict(re.findall(r"'?([\w\u00c0-\u017f]+)'?: '([^']+)'", m.group(1)))

def to_img(data, ctype, url):
    if b'<svg' in data[:2000] or 'svg' in ctype or url.lower().split('?')[0].endswith('.svg'):
        import cairosvg
        data = cairosvg.svg2png(bytestring=data, output_width=256, output_height=256)
    im = Image.open(io.BytesIO(data))
    if getattr(im, 'format', '') == 'ICO':
        im.size = max(im.ico.sizes())
        im.load()
    return im.convert('RGBA')

def candidates(dom):
    out = []
    for base in (f'https://www.{dom}/', f'https://{dom}/'):
        try:
            html, final, _ = get(base)
            html = html.decode('utf-8', 'ignore')
            for tag in re.findall(r'<link\b[^>]*>', html, re.I):
                rel = (re.search(r'rel=["\']([^"\']+)', tag, re.I) or [None, ''])[1].lower()
                href = (re.search(r'href=["\']([^"\']+)', tag, re.I) or [None, ''])[1]
                if not href or 'icon' not in rel or 'mask' in rel:
                    continue
                sz = re.search(r'sizes=["\'](\d+)', tag, re.I)
                score = (2000 if 'apple' in rel else 0) + (int(sz.group(1)) if sz else 100)
                out.append((score, urllib.parse.urljoin(final, href.replace('&amp;', '&'))))
            out += [(1500, urllib.parse.urljoin(final, '/apple-touch-icon.png')), (10, urllib.parse.urljoin(final, '/favicon.ico'))]
            break
        except Exception as e:
            print('  ', base, e, file=sys.stderr)
    out.append((5, f'https://www.google.com/s2/favicons?domain={dom}&sz=256'))
    return [u for _, u in sorted(out, key=lambda x: -x[0])]

def main():
    os.makedirs(OUT, exist_ok=True)
    try:
        idx = json.load(open(os.path.join(OUT, 'index.json')))   # bisherige behalten, falls eine Seite gerade nicht antwortet
    except Exception:
        idx = {}
    for k in SKIP:
        idx.pop(k, None)
    for key, dom in domains().items():
        if key in SKIP:
            continue
        dom = OVERRIDE.get(key, dom)
        best = None
        for url in candidates(dom):
            try:
                data, final, ct = get(url)
                im = to_img(data, ct, final)
            except Exception as e:
                continue
            if min(im.size) >= 64 and (best is None or min(im.size) > min(best[0].size)):
                best = (im, url)
            if best and min(best[0].size) >= 120:
                break
        if not best:
            print(key, dom, '— kein brauchbares Logo'); continue
        im = best[0]
        im.thumbnail((128, 128), Image.LANCZOS)
        a = im.getchannel('A')
        corners = [a.getpixel(p) for p in [(1, 1), (im.width - 2, 1), (1, im.height - 2), (im.width - 2, im.height - 2)]]
        full = min(corners) > 200 and im.width == im.height   # randlos (eigener Hintergrund)
        im.save(os.path.join(OUT, key + '.png'), optimize=True)
        idx[key] = 1 if full else 0
        print(key, dom, im.size, 'randlos' if full else 'mit Rand', best[1])
    json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'), sort_keys=True)
    print(len(idx), 'Logos')

if __name__ == '__main__':
    main()
