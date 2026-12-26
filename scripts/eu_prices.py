"""Holt die langjährige Preis-Historie aus dem Weekly Oil Bulletin der EU-Kommission.

data/eu.json: wöchentliche Durchschnittspreise (inkl. Steuern, €/l) für Deutschland,
Österreich und Tschechien – Super 95 und Diesel.
"""
import datetime as dt, io, json, os, re, sys, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = 'https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en'
UA = {'User-Agent': 'tankradar-data/1.0 (https://github.com/pmgamer123/tankradar)'}
LANDS = ('DE', 'AT', 'CZ')


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90) as r:
        return r.read()


def main():
    import openpyxl
    html = get(PAGE).decode('utf-8', 'ignore')
    links = re.findall(r'href="([^"]+)"[^>]*>([^<]*)', html)
    url = next((h for h, t in links if 'history' in (h + t).lower() and ('xlsx' in (h + t).lower() or 'download' in h)), None)
    if not url:
        print('Kein Link zur Historie gefunden:', [h for h, _ in links if 'download' in h][:20]); return 1
    if url.startswith('/'):
        url = 'https://energy.ec.europa.eu' + url
    print('Datei:', url)
    wb = openpyxl.load_workbook(io.BytesIO(get(url)), read_only=True, data_only=True)
    print('Blätter:', wb.sheetnames)
    ws = next((wb[n] for n in wb.sheetnames if 'with tax' in n.lower()), wb[wb.sheetnames[0]])
    rows = ws.iter_rows(values_only=True)
    col, hdr = {}, None
    for i, r in enumerate(rows):
        cells = [str(c or '').strip() for c in r]
        for j, c in enumerate(cells):
            m = re.match(r'^(DE|AT|CZ)_price_with_tax_(euro95|diesel)$', c, re.I)
            if m:
                col[(m.group(1).upper(), 'e5' if m.group(2).lower() == 'euro95' else 'diesel')] = j
        if col:
            hdr = cells; break
        if i > 30:
            break
    if not col:
        print('Spalten nicht gefunden. Erste Zeilen:'); 
        for k, r in enumerate(ws.iter_rows(values_only=True, max_row=6)):
            print(k, [c for c in r][:16])
        return 1
    print('Spalten:', col)
    out = []
    for r in rows:
        d = r[0]
        if isinstance(d, str):
            try: d = dt.datetime.strptime(d[:10], '%d/%m/%Y')
            except ValueError:
                try: d = dt.datetime.strptime(d[:10], '%Y-%m-%d')
                except ValueError: continue
        if not isinstance(d, (dt.date, dt.datetime)):
            continue
        row = [d.strftime('%Y-%m-%d')]
        for L in LANDS:
            for f in ('e5', 'diesel'):
                v = r[col[(L, f)]] if (L, f) in col else None
                try: v = float(str(v).replace(',', '.'))
                except (TypeError, ValueError): v = None
                row.append(round(v / 1000, 3) if v and v > 100 else (round(v, 3) if v else None))
        if any(row[1:]):
            out.append(row)
    out.sort()
    cut = (dt.date.today() - dt.timedelta(days=366 * 6)).isoformat()
    out = [r for r in out if r[0] >= cut]
    print(len(out), 'Wochen, letzte:', out[-3:])
    if len(out) < 50:
        return 1
    with open(os.path.join(ROOT, 'data', 'eu.json'), 'w') as f:
        json.dump({'updated': dt.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ'), 'src': 'Europäische Kommission, Weekly Oil Bulletin (Preise inkl. Steuern)', 'cols': ['date', 'de_e5', 'de_diesel', 'at_e5', 'at_diesel', 'cz_e5', 'cz_diesel'], 'w': out}, f, separators=(',', ':'))
    return 0


if __name__ == '__main__':
    sys.exit(main())
