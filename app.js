// Tankradar – günstig tanken in der Nähe
// Alles läuft im Browser: Preise von Tankerkönig (DE), E-Control (AT) und den
// tschechischen Höchstpreisen, Karte mit Leaflet und OpenStreetMap.
// Der Block hält die Variablen aus dem globalen Namensraum heraus.
{
  const APP_VERSION = '2027-01-01.90';
  const EN = window.TR_LANG === 'en',
    LOC = EN ? 'en-GB' : 'de-DE',
    DEC = EN ? '.' : ',';
  const $ = id => document.getElementById(id);
  const nf = (min, max) => new Intl.NumberFormat(LOC, { minimumFractionDigits: min, maximumFractionDigits: max });
  const f0 = nf(0, 0),
    f1 = nf(1, 1),
    f2 = nf(2, 2),
    f3 = nf(3, 3);
  const esc = s =>
    String(s ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const eur = v => f2.format(v) + ' €';
  const km = d => (d < 10 ? f1.format(d) : f0.format(d)) + ' km';
  const FUEL = { e5: 'Super 95', e10: 'E10', diesel: 'Diesel' };
  const FI = { e5: 1, e10: 2, diesel: 3 };
  const API = 'https://creativecommons.tankerkoenig.de/json/';
  const GEO = 'https://nominatim.openstreetmap.org';
  const OSRM = 'https://router.project-osrm.org/table/v1/driving/';
  const H = 3600e3,
    DAY = 24 * H;

  /* ---------- Einstellungen & Speicher ---------- */
  const DEF = {
    key: '',
    fuel: 'e5',
    rad: 5,
    sort: 'price',
    open: true,
    cons: 7,
    liters: 40,
    round: true,
    factor: 1.3,
    route: true,
    recent: [],
    places: {},
    czp: {},
    nav: 'apple',
    theme: 'auto',
    sup: true,
    logos: true,
    startTab: 'last',
    cards: {},
    at: true,
    cz: true,
    hrsAuto: true,
    warnKm: 80,
    driveDir: true,
    wake: true,
    onb: 0,
    tank: 50,
    level: null,
    autoL: false,
    hideB: {},
    hideS: {},
    likeB: {},
    noBAB: false,
    pos: null,
    span: 7,
    rule: 'auto',
    favs: {},
    tab: 'start',
    target: {},
    driveSort: 'save',
    favSort: 'price',
    notes: {},
    fills: [],
    mapCol: true,
    rangeC: true,
    voice: false,
    h24: false,
  };
  const load = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem(k) || 'null') ?? d;
    } catch {
      return d;
    }
  };
  const store = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  };
  const FRESH = (() => {
    try {
      return !localStorage.getItem('tankradar');
    } catch {
      return false;
    }
  })();
  let S = { ...DEF, ...load('tankradar', {}) },
    st0go = null;
  delete S.icon; // früher wählbares App-Symbol

  // Tankerkönig-API-Key der App. Er steckt in einer Web-App ohnehin im Browser,
  // deshalb liegt er hier offen. Eigener Key: https://onboarding.tankerkoenig.de
  const KEY0 = 'e20ef3e9-95cf-41fc-9640-34cd7b2ae8e9';
  const apiKey = () => KEY0;

  // Siri-Kurzbefehl: Link mit ?go= öffnet die App und startet gleich die Navigation
  const GOQ = new URLSearchParams(location.search);
  if (['best', 'cheap', 'near'].includes(GOQ.get('go'))) {
    st0go = GOQ.get('go');
    if (['e5', 'e10', 'diesel'].includes(GOQ.get('f'))) S.fuel = GOQ.get('f');
    if (+GOQ.get('l') >= 5 && +GOQ.get('l') <= 150) S.liters = +GOQ.get('l');
    if (+GOQ.get('r') >= 1 && +GOQ.get('r') <= 50) S.rad = +GOQ.get('r');
    if (GOQ.get('n') === 'google' || GOQ.get('n') === 'apple') S.nav = GOQ.get('n');
    S.onb = S.onb || 1;
    S.locAsked = true;
  }
  // Ältere Speicherstände: Einstellungen von entfernten Funktionen aufräumen
  if (S.nav !== 'apple' && S.nav !== 'google') S.nav = 'apple';
  if (S.sort === 'name') S.sort = 'price';
  S.target = {};
  delete S.car;
  delete S.key;
  delete S.accent;
  if (!S.favs || typeof S.favs !== 'object') S.favs = {};
  if (!S.cards || typeof S.cards !== 'object') S.cards = {};
  if (!FRESH && !S.onb) S.onb = 1;
  // Mehrere Autos: das aktive Auto spiegelt Verbrauch, Tank, Menge, Sprit und Tankstand
  const CARC = ['#ff9500', '#007aff', '#34c759', '#ff2d55', '#5856d6', '#30b0c7'];
  const CARK = ['cons', 'tank', 'liters', 'fuel', 'level', 'autoL', 'rem', 'acost'];
  // Tankstand bestimmt die Tankmenge nicht mehr: alte automatische Menge zurücksetzen
  const unAuto = o => {
    if (o && o.autoL) {
      o.autoL = false;
      o.liters = Math.min(40, o.tank || S.tank || 40);
    }
  };
  unAuto(S);
  if (Array.isArray(S.cars)) S.cars.forEach(unAuto);
  if (!Array.isArray(S.cars) || !S.cars.length) S.cars = [{ n: 'Mein Auto', c: 0 }];
  S.carI = Math.max(0, Math.min(S.cars.length - 1, S.carI | 0));
  function syncCar() {
    const c = S.cars?.[S.carI];
    if (c) for (const k of CARK) c[k] = S[k];
  }
  function useCar(i) {
    syncCar();
    S.carI = i;
    const c = S.cars[i];
    for (const k of CARK) if (c[k] !== undefined) S[k] = c[k];
    if (c.rem === undefined) S.rem = {};
    else if (S.rem?.tire && S.rem.tire !== 'on') S.rem = { ...S.rem, tire: 'on' };
  }
  const carName = () => S.cars[S.carI]?.n || 'Mein Auto',
    carCol = (i = S.carI) => CARC[(S.cars[i]?.c ?? i) % CARC.length];
  const save = () => {
    syncCar();
    store('tankradar', S);
  };
  // Haptik (iPhone: über einen versteckten Schalter, sonst Vibration) und leise Töne
  let hapT = 0,
    actx = null;
  function haptic(kind) {
    const now = Date.now();
    if (now - hapT < 70) return;
    hapT = now;
    if (S.haptic !== false) {
      if (navigator.vibrate) {
        try {
          navigator.vibrate(kind === 'ok' ? [12, 50, 12] : 9);
        } catch {}
      }
      // iPhone: siehe hapWire() – dort tippt der Finger selbst auf einen unsichtbaren Schalter
    }
    if (S.sound) tick(kind);
  }
  // Töne: iOS gibt Web-Audio erst nach einer Berührung frei – deshalb beim ersten Tippen entsperren
  function sndCtx() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // mischt sich mit Musik statt sie zu stoppen
      } catch {}
      actx = new AC();
    }
    if (actx.state !== 'running') actx.resume?.().catch(() => {});
    return actx;
  }
  let tickT = 0,
    tickBuf = null;
  // Klick wie die iPhone-Tastatur: ganz kurzes, gefiltertes Rauschen. Erfolg: zwei weiche Glockentöne.
  function tick(kind) {
    const now = Date.now();
    if (now - tickT < 60) return;
    tickT = now;
    try {
      const c = sndCtx();
      if (!c) return;
      const t = c.currentTime + 0.003,
        out = c.createGain();
      out.connect(c.destination);
      if (kind === 'ok') {
        out.gain.value = 0.9;
        [
          [1318.5, 0, 0.055],
          [1975.5, 0.075, 0.045],
        ].forEach(([f, d, v]) => {
          const o = c.createOscillator(),
            g = c.createGain();
          o.type = 'sine';
          o.frequency.value = f;
          g.gain.setValueAtTime(0.0001, t + d);
          g.gain.exponentialRampToValueAtTime(v, t + d + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.38);
          o.connect(g).connect(out);
          o.start(t + d);
          o.stop(t + d + 0.4);
        });
        return;
      }
      if (!tickBuf) {
        const n = Math.round(c.sampleRate * 0.012);
        tickBuf = c.createBuffer(1, n, c.sampleRate);
        const d = tickBuf.getChannelData(0);
        for (let k = 0; k < n; k++) d[k] = (Math.random() * 2 - 1) * Math.exp(-k / (n * 0.16));
      }
      const src = c.createBufferSource(),
        hp = c.createBiquadFilter(),
        bp = c.createBiquadFilter();
      src.buffer = tickBuf;
      hp.type = 'highpass';
      hp.frequency.value = 900;
      bp.type = 'peaking';
      bp.frequency.value = 3200;
      bp.gain.value = 6;
      out.gain.value = 0.32;
      src.connect(hp).connect(bp).connect(out);
      src.start(t);
    } catch {}
  }
  const sndUnlock = () => {
    if (!S.sound) return;
    const c = sndCtx();
    if (!c) return;
    try {
      // ein stiller Mini-Ton schaltet die Ausgabe auf iOS frei
      const b = c.createBuffer(1, 1, 22050),
        src = c.createBufferSource();
      src.buffer = b;
      src.connect(c.destination);
      src.start(0);
    } catch {}
  };
  ['touchend', 'pointerup', 'click'].forEach(ev =>
    document.addEventListener(ev, sndUnlock, { capture: true, passive: true })
  );
  /* iPhone-Haptik: iOS vibriert in Web-Apps nur, wenn der Finger wirklich einen Schalter umlegt.
     Darum liegt in jedem Knopf ein unsichtbarer echter Schalter (<label><input switch>) über dem Inhalt.
     Der Tipp landet auf dem Label (und läuft wie gewohnt zum Knopf hoch), der Schalter kippt – und iOS tickt. */
  const HAPOV = !navigator.vibrate || localStorage.getItem('tankradar-hapov') === '1';
  // Haptik aus: unsichtbare Schalter weg und echte Schalter ohne „switch“ – dann tickt iOS dort auch nicht mehr
  function hapMode() {
    const off = S.haptic === false;
    document.documentElement.classList.toggle('nohap', off);
    if (!HAPOV) return;
    document.querySelectorAll('input.sw, .chip.tg input, input[data-sw]').forEach(i => {
      if (off) {
        if (i.hasAttribute('switch')) {
          i.removeAttribute('switch');
          i.dataset.sw = '1';
        }
      } else if (!i.hasAttribute('switch') && (i.dataset.sw || i.closest('.chip.tg'))) i.setAttribute('switch', '');
    });
  }
  function hapScan() {
    hapScan.q = 0;
    hapMode();
    document.querySelectorAll('button:not([data-hp]), a[href]:not([data-hp])').forEach(b => {
      b.dataset.hp = '1';
      // Nicht in Knöpfen, die selbst Eingaben oder Links enthalten
      if (b.parentElement?.closest('a, label, button') || b.querySelector('button, input, select, textarea, a')) return;
      if (getComputedStyle(b).position === 'static') {
        // Absolut platzierte Kinder würden sich sonst an diesem Knopf ausrichten
        const absKid = [...b.querySelectorAll('*')].some(x => /absolute|fixed/.test(getComputedStyle(x).position));
        const absPseudo = ['::before', '::after'].some(p => getComputedStyle(b, p).position === 'absolute');
        if (absKid || absPseudo) return;
        b.style.position = 'relative';
      }
      const l = document.createElement('label');
      l.className = 'hpov';
      l.setAttribute('aria-hidden', 'true');
      const i = document.createElement('input');
      i.type = 'checkbox';
      i.tabIndex = -1;
      i.setAttribute('switch', '');
      // Der Klick des Schalters selbst soll nicht noch einmal beim Knopf ankommen
      i.addEventListener('click', e => e.stopPropagation());
      i.addEventListener('change', e => e.stopPropagation());
      l.appendChild(i);
      b.appendChild(l);
    });
  }
  function hapWire() {
    if (!HAPOV) return;
    hapScan();
    // Links: Der Tipp landet auf dem Label, also den Link danach selbst öffnen (wenn kein Handler das verhindert hat)
    document.addEventListener('click', e => {
      const a = e.target.closest?.('a[href] > .hpov')?.parentElement;
      if (!a || e.defaultPrevented) return;
      e.preventDefault();
      if (a.target === '_blank') window.open(a.href, '_blank', 'noopener');
      else location.href = a.href;
    });
    new MutationObserver(() => {
      if (!hapScan.q) hapScan.q = requestAnimationFrame(hapScan);
    }).observe(document.body, { childList: true, subtree: true });
  }
  setTimeout(hapWire, 0);
  document.addEventListener(
    'click',
    e => {
      if (
        e.isTrusted &&
        e.target.closest?.(
          '.seg button, .tabs button, .chip, .tg, .lvg button, .carc, .stb, .favbtn, .htabs button, .chl, .xgo, .btn.pri, .lkm, .dvx button, .oth button, .dva .ic, .srow, .tl, .updb, #mRef'
        )
      )
        haptic();
      // Töne auch bei allen anderen Knöpfen, Links und Schaltern – wie die Haptik
      else if (
        S.sound &&
        e.isTrusted &&
        e.target.closest?.('button, a[href], label, [role=button], [role=tab], input[type=checkbox]')
      )
        tick();
    },
    true
  );

  function applyTheme() {
    const h = document.documentElement;
    h.classList.toggle('dark', S.theme === 'dark');
    h.classList.toggle('light', S.theme === 'light');
    h.classList.toggle('compact', !!S.compact);
    h.classList.toggle('calm', !!S.calm);
    document.querySelectorAll('meta[name=theme-color]').forEach((m, i) => {
      m.content = S.theme === 'dark' ? '#05070f' : S.theme === 'light' ? '#eef2f9' : i ? '#05070f' : '#eef2f9';
    });
    try {
      syncTiles();
    } catch {}
  }
  applyTheme();
  // Stimmung je nach Tageszeit (Morgen, Tag, Abend, Nacht)
  function todTint() {
    const h = new Date().getHours(),
      c = h >= 5 && h < 10 ? 'm' : h >= 17 && h < 21 ? 'e' : h >= 21 || h < 5 ? 'n' : '';
    const H = document.documentElement;
    ['m', 'e', 'n'].forEach(x => H.classList.toggle('tod-' + x, x === c));
  }
  todTint();
  setInterval(todTint, 5 * 60e3);
  // Kartenkacheln: OpenStreetMap (frei nutzbar); im Dunkelmodus per Filter abgedunkelt
  const darkNow = () =>
    S.theme === 'dark' || (S.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  const TILE_ATT = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
  const mkTiles = dark =>
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: TILE_ATT,
      className: dark ? 'tdk' : '',
    });
  function syncTiles() {
    let dm = null;
    try {
      dm = dmap;
    } catch {}
    for (const m of [map, dm]) {
      if (!m?._tl) continue;
      const d = m._fixDark ?? darkNow();
      if (m._tl && m._tl._dk !== d) {
        m._tl.getContainer()?.classList.toggle('tdk', d);
        m._tl._dk = d;
      }
    }
  }
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => syncTiles());
  // Verlauf: st = {id: [[t,e5,e10,diesel],...]}, seen = {id: t}, area = [[t,lat,lng,rad,e5,e10,diesel],...]
  let HIST = { st: {}, seen: {}, area: [], ...load('tankradar-hist', {}) };
  const toast = msg => {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove('on'), 2200);
  };

  // Ziehen der Auswahl-Blase: solange der Finger drauf ist, wird nichts neu gezeichnet
  let segDrag = null,
    segNoClick = 0,
    renderLater = false,
    lastListKey = '';
  const st = {
    stations: [],
    fetchKey: '',
    fetchedRad: 0,
    at: null,
    demo: false,
    loading: false,
    locating: false,
    err: '',
    rows: [],
    ref: null,
    shown: 4,
    req: 0,
    favPrices: {},
  };

  /* ---------- Helfer ---------- */
  const price = p => {
    const s = (+p).toFixed(3);
    return `${s.slice(0, -4)}${DEC}${s.slice(-3, -1)}<sup>${s.slice(-1)}</sup>`;
  };
  const HUES = {
    aral: 214,
    shell: 46,
    esso: 2,
    total: 352,
    totalenergies: 352,
    jet: 50,
    star: 24,
    avia: 356,
    hem: 140,
    agip: 48,
    eni: 48,
    bft: 200,
    raiffeisen: 128,
    westfalen: 208,
    omv: 200,
    orlen: 4,
    tamoil: 18,
    q1: 220,
    oil: 270,
    team: 160,
    sprint: 30,
    globus: 120,
    markant: 190,
  };
  const bkey = n =>
    String(n || '')
      .toLowerCase()
      .replace(/[^a-z0-9äöü\s]/g, ' ')
      .trim()
      .split(/\s+/)[0] || '';
  const hue = n => {
    const k = bkey(n);
    if (k in HUES) return HUES[k];
    let h = 0;
    for (const c of k) h = (h * 31 + c.charCodeAt(0)) % 360;
    return h;
  };
  const badLogo = new Set();
  const logo = (n, cls = '') => {
    const h = hue(n),
      f = logoFile(n),
      d = f ? 'own:' + f : '';
    const src = f ? `logos/${encodeURIComponent(f)}.png?v=${LOGOS._v || 1}` : '';
    const img =
      d && S.logos !== false && !badLogo.has(d)
        ? `<img class="${okLogo.has(d) ? 'ok' : ''} ${f && LOGOS.f[f] ? 'full' : ''}" src="${src}" alt="" loading="lazy" decoding="async" data-d="${d}">`
        : '';
    return `<div class="logo ${cls} ${h >= 38 && h <= 62 ? 'dk' : ''}" style="--h:${h}" aria-hidden="true">${PUMP}${img}</div>`;
  };
  // Logo nicht ladbar oder nur Mini-Icon: Initialen zeigen
  // Zapfsäule als Platzhalter-Logo
  const PUMP =
    '<svg class="pump" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V5.5A2.5 2.5 0 0 1 6.5 3h5A2.5 2.5 0 0 1 14 5.5V21M2.5 21h13"/><rect x="6.5" y="6" width="5" height="4" rx="1" fill="currentColor" stroke="none"/><path d="M14 10h1.5a2 2 0 0 1 2 2v4.5a1.5 1.5 0 0 0 3 0V8.2a2 2 0 0 0-.6-1.4L17.5 4.5"/></svg>';
  const okLogo = new Set();
  // Mitgelieferte Logos (logos/index.json, vom Bot geladen): Marke → 1 = randlos
  let LOGOS = null;
  fetch('logos/index.json')
    .then(r => (r.ok ? r.json() : null))
    .then(j => {
      if (!j) return;
      if (!j.n) j = { n: Object.fromEntries(Object.keys(j).map(x => [lnorm(x), x])), f: j };
      LOGOS = j;
      LOGOS._v = APP_VERSION;
      logoCache.clear();
      render();
    })
    .catch(() => {});
  // Name vereinfachen wie im Logo-Skript: „Aral Tankstelle“ → „aral tankstelle“, „Turmöl“ → „turmol“
  const lnorm = x =>
    String(x || '')
      .normalize('NFKD')
      .replace(/[^\x00-\x7f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const logoCache = new Map();
  // Logo zum Namen finden: ganzer Name, dann immer kürzer („Shell Express Rosenheim“ → „Shell Express“ → „Shell“)
  function logoFile(n) {
    if (!LOGOS) return null;
    if (logoCache.has(n)) return logoCache.get(n);
    const w = lnorm(n).split(' ').filter(Boolean);
    let f = null;
    for (let i = w.length; i > 0 && !f; i--) f = LOGOS.n[w.slice(0, i).join(' ')] || null;
    logoCache.set(n, f);
    return f;
  }
  /* ---------- Farben der Kopfkarte aus dem Logo ---------- */
  // Die häufigste kräftige Farbe im Logo wird zum Verlauf der Kopfkarte; zu helle Farben
  // (Shell-Gelb, JET-Gelb) werden so weit abgedunkelt, dass weiße Schrift lesbar bleibt.
  const HC = load('tankradar-hc5', {});
  const rgb2hsl = (r, g, b) => {
    ((r /= 255), (g /= 255), (b /= 255));
    const mx = Math.max(r, g, b),
      mn = Math.min(r, g, b),
      l = (mx + mn) / 2,
      d = mx - mn;
    if (!d) return [0, 0, l];
    const s2 = d / (1 - Math.abs(2 * l - 1));
    const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s2, l];
  };
  const hsl2rgb = (h, s2, l) => {
    const c = (1 - Math.abs(2 * l - 1)) * s2,
      x = c * (1 - Math.abs(((h / 60) % 2) - 1)),
      m = l - c / 2,
      [r, g, b] =
        h < 60
          ? [c, x, 0]
          : h < 120
            ? [x, c, 0]
            : h < 180
              ? [0, c, x]
              : h < 240
                ? [0, x, c]
                : h < 300
                  ? [x, 0, c]
                  : [c, 0, x];
    return [r, g, b].map(v => Math.round((v + m) * 255));
  };
  const css = c => `rgb(${c.join(' ')})`;
  // Hauptfarbe des Logos, kräftig – sie schimmert in style.css nur ganz leicht durch
  function heroVars([c1]) {
    let [h, s1, l] = rgb2hsl(...c1);
    s1 = Math.min(0.9, Math.max(0.6, s1));
    l = Math.min(0.55, Math.max(0.45, l));
    return `--hc1:${css(hsl2rgb(h, s1, l))}`;
  }
  function logoCols(src) {
    return new Promise(res => {
      const im = new Image();
      im.onload = () => {
        try {
          const N = 48,
            cv = document.createElement('canvas');
          cv.width = cv.height = N;
          const x = cv.getContext('2d', { willReadFrequently: true });
          x.drawImage(im, 0, 0, N, N);
          const d = x.getImageData(0, 0, N, N).data,
            B = Array.from({ length: 36 }, () => ({ n: 0, r: 0, g: 0, b: 0 }));
          let all = 0;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 200) continue;
            all++;
            const [h, s2, l] = rgb2hsl(d[i], d[i + 1], d[i + 2]);
            if (s2 < 0.35 || l < 0.12 || l > 0.9) continue;
            const k = Math.floor(h / 10) % 36;
            B[k].n += s2;
            B[k].r += d[i] * s2;
            B[k].g += d[i + 1] * s2;
            B[k].b += d[i + 2] * s2;
          }
          const win = k => [-1, 0, 1].map(o => B[(k + o + 36) % 36]),
            score = k => win(k).reduce((a, x) => a + x.n, 0),
            col = k => {
              const w = win(k),
                n = w.reduce((a, x) => a + x.n, 0);
              return ['r', 'g', 'b'].map(c => Math.round(w.reduce((a, x) => a + x[c], 0) / n));
            };
          const ks = [...B.keys()].sort((a, b) => score(b) - score(a));
          const k1 = ks[0];
          if (!all || score(k1) < all * 0.04) return res(null);
          const k2 = ks.find(
            k => Math.min(Math.abs(k - k1), 36 - Math.abs(k - k1)) >= 4 && score(k) >= score(k1) * 0.12
          );
          res([col(k1), k2 != null ? col(k2) : null]);
        } catch {
          res(null);
        }
      };
      im.onerror = () => res(null);
      im.src = src;
    });
  }
  // Ohne Logo: die Farbe des Platzhalter-Logos, genauso gedämpft
  const heroStyle = n => {
    const f = logoFile(n);
    return f && HC[f] ? HC[f] : heroVars([hsl2rgb(hue(n), 0.8, 0.5), null]);
  };
  function heroTint(n, el) {
    const f = logoFile(n);
    if (!f || HC[f] || !el) return;
    logoCols(`logos/${encodeURIComponent(f)}.png?v=${LOGOS._v || 1}`).then(c => {
      if (!c) return;
      HC[f] = heroVars(c);
      store('tankradar-hc5', HC);
      if (!el.isConnected) return;
      el.style.cssText = HC[f];
    });
  }
  const dropLogo = img => {
    badLogo.add(img.dataset.d);
    img.remove();
  };
  document.addEventListener(
    'error',
    e => {
      if (e.target.matches?.('.logo img')) dropLogo(e.target);
    },
    true
  );
  document.addEventListener(
    'load',
    e => {
      if (!e.target.matches?.('.logo img')) return;
      if (e.target.naturalWidth < 32) dropLogo(e.target);
      else {
        okLogo.add(e.target.dataset.d);
        e.target.classList.add('ok');
      }
    },
    true
  );

  const title = s => (s.brand && s.brand.trim()) || s.name || 'Tankstelle';
  // Ortsname hübsch machen: „ASCHAU I.CHIEMGAU (AT)“ → „Aschau i.Chiemgau“
  const FLGS = {
    de: '<rect width="24" height="8" fill="#2a2a2a"/><rect y="8" width="24" height="8" fill="#dd0000"/><rect y="16" width="24" height="8" fill="#ffce00"/>',
    at: '<rect width="24" height="24" fill="#ed2939"/><rect y="8" width="24" height="8" fill="#fff"/>',
    cz: '<rect width="24" height="12" fill="#fff"/><rect y="12" width="24" height="12" fill="#d7141a"/><path d="M0 0 13 12 0 24z" fill="#11457e"/>',
  };
  const FLG = c =>
    `<i class="fsv" aria-hidden="true"><svg viewBox="0 0 24 24" preserveAspectRatio="none">${FLGS[c] || ''}</svg></i>`;
  const EF = h => h.replace(/🇩🇪|🇦🇹|🇨🇿/g, m => FLG({ '🇩🇪': 'de', '🇦🇹': 'at', '🇨🇿': 'cz' }[m]));
  const flag = r =>
    r.at
      ? ` <span class="flag" title="Österreich">${FLG('at')}</span>`
      : r.cz
        ? ` <span class="flag" title="Tschechien">${FLG('cz')}</span>`
        : '';
  // Kurze Adresse für Listen: Straße, Ort – ohne Länderzusatz und ohne Ort, wenn er schon im Namen steht
  const listAddr = r =>
    [[r.street, r.houseNumber].filter(Boolean).join(' ').trim(), placeOf(r)].filter(Boolean).join(' · ');
  const placeOf = s => {
    let p = String(s.place || '')
      .replace(/\s*\((AT|CZ)\)\s*$/, '')
      .replace(/^\d{4,5}\s+/, '')
      .trim();
    if (p === 'Tschechien' || p === 'Beispielort') p = '';
    if (p && p === p.toUpperCase())
      p = p
        .toLowerCase()
        .replace(/(^|[\s\-\/(.])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
        .replace(/\b(I|A|B|D|Am|An|Im|Bei)\.(?=\S)/g, m => m.toLowerCase());
    return p;
  };
  // Gibt es dieselbe Marke mehrmals (Liste + Favoriten), kommt der Ort dazu: „Shell – Frasdorf“
  let dupKey = null,
    dupMap = null;
  function tname(s) {
    const t = title(s),
      favs = Object.values(S.favs || {}),
      k = (st.stations || []).length + '|' + favs.length + '|' + ((st.stations || [])[0]?.id || '');
    if (k !== dupKey || st.stations !== dupMap?._src) {
      dupKey = k;
      dupMap = new Map();
      dupMap._src = st.stations;
      const seen = new Set();
      for (const x of [...(st.stations || []), ...favs]) {
        if (seen.has(x.id)) continue;
        seen.add(x.id);
        const b = title(x).toLowerCase(),
          p = placeOf(x).toLowerCase();
        const e = dupMap.get(b) || { n: 0, pl: new Map() };
        e.n++;
        e.pl.set(p, (e.pl.get(p) || 0) + 1);
        dupMap.set(b, e);
      }
    }
    const e = dupMap.get(t.toLowerCase());
    if (t === 'Tankstelle' && placeOf(s)) return `${t} ${placeOf(s)}`;
    if (!e || e.n < 2) return t;
    const p = placeOf(s),
      street = [s.street, s.houseNumber].filter(Boolean).join(' ').trim();
    if (!p) return street ? `${t} – ${street}` : t;
    // mehrere derselben Marke im selben Ort: Straße statt Ort
    return e.pl.get(p.toLowerCase()) > 1 && street
      ? `${t} – ${street.replace(/\b\w/, c => c.toUpperCase())}`
      : `${t} – ${p}`;
  }
  const NAVS = { apple: 'Apple Karten', google: 'Google Maps' };
  const navUrl = (r, app = S.nav) =>
    app === 'google'
      ? `https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lng}&travelmode=driving`
      : `https://maps.apple.com/?daddr=${r.lat},${r.lng}&dirflg=d`;
  const addr = s =>
    [[s.street, s.houseNumber].filter(Boolean).join(' '), [s.postCode, s.place].filter(Boolean).join(' ')]
      .filter(Boolean)
      .join(', ');
  const hav = (a, b, c, d) => {
    const R = 6371,
      r = x => (x * Math.PI) / 180;
    const x = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  };
  const num = v => (typeof v === 'number' && v > 0 ? v : null);
  const time = d => new Date(d).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
  // „gerade eben“, „vor 7 Min“, „um 14:05“ – wird jede halbe Minute aufgefrischt
  const agoTxt = t => {
    if (!isFinite(+new Date(t))) return '';
    const m = Math.floor((Date.now() - t) / 60e3);
    return m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} Min` : `um ${time(t)}`;
  };
  const ago = t => `<span data-ago="${+new Date(t)}">${agoTxt(t)}</span>`;
  setInterval(
    () =>
      document.querySelectorAll('[data-ago]').forEach(e => {
        e.textContent = agoTxt(+e.dataset.ago);
      }),
    30e3
  );
  const wd = d => new Date(d).toLocaleDateString(LOC, { weekday: 'short' }).replace('.', '');
  const dur = ms => {
    const m = Math.max(1, Math.round(ms / 60000)),
      h = Math.floor(m / 60);
    return h ? `${h} Std ${m % 60} Min` : `${m} Min`;
  };
  const rnd32 = seed => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const hash = s => {
    let h = 2166136261;
    for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  };

  /* ---------- Öffnungszeiten ---------- */
  // Modell: {ok, all, w: [Mo..So][[von, bis] in Minuten], raw: [[Text, Zeit]]}
  const WD7 = EN ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
    WD7L = EN
      ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
      : ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  const hm2m = x => {
    const m = String(x || '').match(/(\d{1,2}):(\d{2})/);
    return m ? +m[1] * 60 + +m[2] : null;
  };
  const m2hm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  const emptyW = () => Array.from({ length: 7 }, () => []);
  const hAll = () => ({ ok: true, all: true, w: Array.from({ length: 7 }, () => [[0, 1440]]) });
  const DW = {
    mo: 0,
    montag: 0,
    di: 1,
    dienstag: 1,
    mi: 2,
    mittwoch: 2,
    do: 3,
    donnerstag: 3,
    fr: 4,
    freitag: 4,
    sa: 5,
    samstag: 5,
    sonnabend: 5,
    so: 6,
    sonntag: 6,
  };
  function deDays(txt) {
    const t = String(txt || '')
      .toLowerCase()
      .replace(/\./g, '');
    if (/täglich|taeglich|durchgehend|\bmo\s*-\s*so\b|montag\s*-\s*sonntag/.test(t))
      return /au(ss|ß)er\s+so/.test(t) ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6];
    if (/werktag/.test(t)) return [0, 1, 2, 3, 4, 5];
    const out = new Set(),
      W = 'montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonnabend|sonntag|mo|di|mi|do|fr|sa|so';
    for (const m of t.matchAll(new RegExp(`\\b(${W})\\b(?:\\s*(?:-|–|bis)\\s*(${W})\\b)?`, 'g'))) {
      const a = DW[m[1]],
        b = m[2] != null ? DW[m[2]] : a;
      for (let i = a, n = 0; n < 7; i = (i + 1) % 7, n++) {
        out.add(i);
        if (i === b) break;
      }
    }
    return [...out];
  }
  const span2 = (f, t) => (f === 0 && (t === 0 || t === 1440) ? [0, 1440] : [f, t === 0 ? 1440 : t]);
  function hoursDE(s) {
    if (!s) return null;
    if (s.wholeDay) return { ...hAll(), over: !!s.overrideOpeningTimes?.length };
    const ot = s.openingTimes || [];
    if (!ot.length) return null;
    const w = emptyW(),
      raw = [];
    let ok = true;
    for (const o of ot) {
      const f = hm2m(o.start),
        t = hm2m(o.end),
        days = deDays(o.text);
      raw.push([
        o.text || '',
        f == null || t == null
          ? ''
          : f === 0 && (t === 0 || t === 1440)
            ? '24 Stunden'
            : `${m2hm(f)}–${t === 0 ? '24:00' : m2hm(t)}`,
      ]);
      if (f == null || t == null) {
        ok = false;
        continue;
      }
      if (!days.length) {
        if (!/feiertag/i.test(o.text || '')) ok = false;
        continue;
      }
      for (const d of days) w[d].push(span2(f, t));
    }
    return {
      ok,
      all: w.every(d => d.some(x => x[0] === 0 && x[1] === 1440)),
      w,
      raw,
      over: !!s.overrideOpeningTimes?.length,
    };
  }
  const ATD = { MO: 0, DI: 1, MI: 2, DO: 3, FR: 4, SA: 5, SO: 6 };
  function hoursAT(arr) {
    if (!Array.isArray(arr) || !arr.length) return null;
    const w = emptyW(),
      raw = [];
    for (const x of arr) {
      const f = hm2m(x.from),
        t = hm2m(x.to),
        closed = f == null || t == null || (f === 0 && t === 0 && x.to !== '24:00');
      raw.push([x.label || x.day, closed ? 'geschlossen' : `${x.from}–${x.to}`]);
      if (x.day in ATD && !closed) w[ATD[x.day]].push(span2(f, t));
    }
    return { ok: arr.some(x => x.day in ATD), all: w.every(d => d.some(x => x[0] === 0 && x[1] === 1440)), w, raw };
  }
  const OSD = { Mo: 0, Tu: 1, We: 2, Th: 3, Fr: 4, Sa: 5, Su: 6 };
  function hoursOSM(oh) {
    if (!oh) return null;
    if (/^\s*24\/7\s*$/.test(oh)) return hAll();
    const w = emptyW(),
      bad = { ok: false, w: emptyW(), raw: [['Laut OpenStreetMap', oh]] };
    for (const rule of oh
      .split(';')
      .map(x => x.trim())
      .filter(Boolean)) {
      if (/^PH\b|^SH\b/.test(rule)) continue;
      const m = rule.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su|PH)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?\s*,?\s*)+)?\s*(.*)$/);
      if (!m) return bad;
      const days = new Set();
      if (m[1])
        for (const part of m[1]
          .split(',')
          .map(x => x.trim())
          .filter(x => x && x !== 'PH')) {
          const [a, b] = part.split('-');
          if (!(a in OSD) || (b && !(b in OSD))) return bad;
          for (let i = OSD[a], n = 0; n < 7; i = (i + 1) % 7, n++) {
            days.add(i);
            if (i === OSD[b || a]) break;
          }
        }
      else for (let i = 0; i < 7; i++) days.add(i);
      const times = m[2].trim();
      if (!days.size) continue;
      if (/^(off|closed)$/.test(times)) {
        for (const d of days) w[d] = [];
        continue;
      }
      const sp = [...times.matchAll(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/g)];
      if (!sp.length) return bad;
      for (const d of days) w[d] = sp.map(x => span2(+x[1] * 60 + +x[2], +x[3] * 60 + +x[4]));
    }
    return {
      ok: true,
      all: w.every(d => d.some(x => x[0] === 0 && x[1] === 1440)),
      w,
      raw: [['Laut OpenStreetMap', oh]],
    };
  }
  // Zeiträume ab heute 0 Uhr (gestern bis in einer Woche), zusammengefasst
  function hSpans(h, k) {
    const iv = [];
    for (let o = -1; o <= 7; o++)
      for (const [f, t] of h.w[(((k + o) % 7) + 7) % 7]) iv.push([o * 1440 + f, o * 1440 + (t > f ? t : t + 1440)]);
    iv.sort((a, b) => a[0] - b[0]);
    const m = [];
    for (const x of iv) {
      const l = m[m.length - 1];
      if (l && x[0] <= l[1]) l[1] = Math.max(l[1], x[1]);
      else m.push([...x]);
    }
    return m;
  }
  const nowKM = (d = new Date()) => [(d.getDay() + 6) % 7, d.getHours() * 60 + d.getMinutes()];
  function hOpenNow(h, d) {
    if (!h || !h.ok) return null;
    if (h.all) return true;
    const [k, m] = nowKM(d);
    return hSpans(h, k).some(x => x[0] <= m && m < x[1]);
  }
  const HRS = load('tankradar-hours', {});
  const OSMA = load('tankradar-osm', {});
  const AMI = {
    shop: [
      '#ff9500',
      '<circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/><path d="M3 4h2l2.4 11h10.2l2-8H6.3"/>',
    ],
    wash: [
      '#32ade6',
      '<path d="M7 4s-2.5 3-2.5 4.5a2.5 2.5 0 0 0 5 0C9.5 7 7 4 7 4zM16 9s-3.5 4.2-3.5 6.5a3.5 3.5 0 0 0 7 0C19.5 13.2 16 9 16 9z"/>',
    ],
    wc: ['#5856d6', '<circle cx="12" cy="5" r="2"/><path d="M9 21v-6H7.5l1.5-6h6l1.5 6H15v6"/>'],
    air: ['#64748b', '<path d="M4.5 16a8 8 0 1 1 15 0"/><path d="M12 14l3.5-4"/><circle cx="12" cy="14.5" r="1.3"/>'],
    vac: ['#af52de', '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>'],
    charge: ['#34c759', '<path d="M13 2 5 13.5h6L10 22l9-12h-6z"/>'],
    atm: ['#30b0c7', '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>'],
    card: ['#007aff', '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h4"/>'],
    lpg: ['#0a84ff', '<path d="M12 3s5 4.5 5 9.5a5 5 0 0 1-10 0C7 10 9 8.5 9 8.5s.5 2.5 2 3c0-3.5 1-8.5 1-8.5z"/>'],
    cng: ['#30d158', '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19 13 11"/>'],
    adblue: ['#0071e3', '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'],
    hgv: [
      '#ff6b00',
      '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    ],
    food: [
      '#a2845e',
      '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M9 3c0 1.5 1 1.5 1 3M12.5 3c0 1.5 1 1.5 1 3"/>',
    ],
    h24: ['#5e5ce6', '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'],
  };
  const AMEN = {
    shop: ['🛒', 'Shop'],
    wash: ['🧽', 'Waschanlage'],
    wc: ['🚻', 'Toilette'],
    air: ['🛞', 'Luft'],
    vac: ['🧹', 'Sauger'],
    charge: ['⚡', 'Ladesäule'],
    atm: ['🏧', 'Geldautomat'],
    card: ['💳', 'Kartenzahlung'],
    lpg: ['🔵', 'Autogas (LPG)'],
    cng: ['🟢', 'Erdgas (CNG)'],
    adblue: ['💧', 'AdBlue'],
    hgv: ['🚛', 'LKW-Diesel'],
    food: ['☕', 'Snacks & Kaffee'],
    h24: ['🌙', '24 Stunden'],
  };
  async function amenities(r) {
    const c = OSMA[r.id];
    if (c && Date.now() - c.t < (c.a.length ? 30 : 7) * 864e5) return c.a;
    const q = `[out:json][timeout:8];(nwr(around:70,${r.lat},${r.lng})[amenity=fuel];nwr(around:90,${r.lat},${r.lng})[amenity~"^(charging_station|car_wash|toilets|atm|cafe|fast_food)$"];nwr(around:70,${r.lat},${r.lng})[shop~"^(convenience|kiosk|bakery)$"];);out tags 30;`;
    const ac = new AbortController(),
      to = setTimeout(() => ac.abort(), 9000);
    try {
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: 'data=' + encodeURIComponent(q),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        signal: ac.signal,
      });
      if (!res.ok) return null;
      const j = await res.json(),
        A = new Set(),
        y = v => v === 'yes' || v === 'only';
      for (const { tags: t = {} } of j.elements || []) {
        if (t.amenity === 'fuel') {
          if (t.shop && t.shop !== 'no') A.add('shop');
          if (y(t.car_wash)) A.add('wash');
          if (y(t.toilets)) A.add('wc');
          if (y(t.compressed_air)) A.add('air');
          if (y(t.vacuum_cleaner)) A.add('vac');
          if (y(t.atm)) A.add('atm');
          if (y(t['fuel:lpg'])) A.add('lpg');
          if (y(t['fuel:cng'])) A.add('cng');
          if (y(t['fuel:adblue'])) A.add('adblue');
          if (y(t['fuel:HGV_diesel'])) A.add('hgv');
          if (y(t['payment:credit_cards']) || y(t['payment:debit_cards']) || y(t['payment:girocard'])) A.add('card');
          if (t.opening_hours === '24/7') A.add('h24');
        } else if (t.amenity === 'charging_station') A.add('charge');
        else if (t.amenity === 'car_wash') A.add('wash');
        else if (t.amenity === 'toilets') A.add('wc');
        else if (t.amenity === 'atm') A.add('atm');
        else if (t.amenity === 'cafe' || t.amenity === 'fast_food' || t.shop === 'bakery') A.add('food');
        else if (t.shop) A.add('shop');
      }
      const a = Object.keys(AMEN).filter(k => A.has(k));
      OSMA[r.id] = { t: Date.now(), a };
      store('tankradar-osm', OSMA);
      return a;
    } catch {
      return null;
    } finally {
      clearTimeout(to);
    }
  }
  const hrsOf = r => (r && (r.hrs || HRS[r.id]?.h || st.favPrices?.[r.id]?.hrs)) || null;
  // Status in Worten: „bis 22:00“, „schließt 21:30“, „öffnet morgen 6:00“, „24 h geöffnet“
  function openInfo(r, d = new Date()) {
    const h = hrsOf(r),
      live = r.isOpen;
    if (!h || !h.ok) return live === false && !(r.cz && !r.ohKnown) ? { s: 'no', txt: 'geschlossen' } : null;
    if (h.all) return live === false ? { s: 'no', txt: 'geschlossen' } : { s: 'ok', txt: '24 h geöffnet' };
    const [k, m] = nowKM(d),
      iv = hSpans(h, k);
    const at = abs => {
      let dd = Math.floor(abs / 1440),
        mm = abs - dd * 1440;
      if (!mm && dd > 0) {
        dd--;
        mm = 1440;
      }
      const t = mm === 1440 ? '24:00' : m2hm(mm);
      return dd <= 0 ? t : dd === 1 ? 'morgen ' + t : WD7[(k + dd) % 7] + ' ' + t;
    };
    const cur = iv.find(x => x[0] <= m && m < x[1]);
    if (cur && live !== false) {
      if (cur[1] - m >= 6 * 1440) return { s: 'ok', txt: '24 h geöffnet' };
      return cur[1] - m <= 30
        ? { s: 'soon', txt: 'schließt ' + at(cur[1]) }
        : { s: 'ok', txt: 'geöffnet bis ' + at(cur[1]) };
    }
    if (live === true) return { s: 'ok', txt: 'geöffnet' };
    const nx = iv.find(x => x[0] > m);
    return { s: 'no', txt: nx ? 'geschlossen · öffnet ' + at(nx[0]) : 'geschlossen' };
  }
  // Schließt-bald: Minuten, bis die Tankstelle zumacht (null: 24 h, unbekannt oder gerade zu)
  function closeMin(r, d = new Date()) {
    const h = hrsOf(r);
    if (!h || !h.ok || h.all || r.isOpen === false) return null;
    const [k, m] = nowKM(d),
      cur = hSpans(h, k).find(x => x[0] <= m && m < x[1]);
    return !cur || cur[1] - m >= 6 * 1440 ? null : cur[1] - m;
  }
  // Fahrzeit: echte Route, sonst grob mit 45 km/h geschätzt
  const etaMin = r => (r.min != null ? r.min : ((r.one ?? r.dist ?? 0) / 45) * 60 + 1);
  // „late“: zu, bevor man da ist (5 Min Puffer zum Tanken) · „tight“: wird knapp (unter 20 Min Luft)
  function closeRisk(r) {
    const c = closeMin(r);
    if (c == null) return null;
    const eta = etaMin(r),
      at = time(Date.now() + c * 60e3);
    return c < eta + 5 ? { k: 'late', c, eta, at } : c < eta + 20 ? { k: 'tight', c, eta, at } : null;
  }
  // Kurz für Listen: „· geöffnet bis 22:00“
  const ohSpan = r => {
    const o = openInfo(r);
    if (!o) return '';
    const m = o.txt.match(/^(24 h geöffnet|\S+)(.*)$/);
    return `<span class="oh">· <i class="${o.s}">${m[1]}</i>${m[2]}</span>`;
  };
  // Wochenübersicht mit heute hervorgehoben, gleiche Tage zusammengefasst
  function weekHTML(h) {
    if (!h) return '';
    if (!h.ok) return (h.raw || []).map(([a, b]) => `<div><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join('');
    const txt = d =>
      !h.w[d].length
        ? 'geschlossen'
        : h.w[d]
            .map(([f, t]) =>
              f === 0 && t === 1440
                ? '24 Stunden'
                : `${m2hm(f)}–${t >= 1440 ? m2hm(t - 1440 || 1440).replace(/^24:00$/, '24:00') : m2hm(t)}`
            )
            .join(', ')
            .replace(/–0:00/g, '–24:00');
    const [k] = nowKM(),
      g = [];
    for (let d = 0; d < 7; d++) {
      const l = g[g.length - 1];
      if (l && l.t === txt(d)) l.b = d;
      else g.push({ a: d, b: d, t: txt(d) });
    }
    const rows =
      g.length === 1
        ? `<div class="today"><span>Täglich</span><span>${g[0].t}</span></div>`
        : g
            .map(
              x =>
                `<div class="${k >= x.a && k <= x.b ? 'today' : ''}"><span>${x.a === x.b ? WD7L[x.a] : WD7[x.a] + (x.b - x.a > 1 ? '–' : ', ') + WD7[x.b]}</span><span>${x.t}</span></div>`
            )
            .join('');
    return rows + (h.over ? '<div><span>Hinweis</span><span>an Feiertagen evtl. abweichend</span></div>' : '');
  }
  // Deutsche Tankstellen: Öffnungszeiten über Tankerkönig (detail.php), 3 Wochen auf dem Gerät gemerkt
  const hrsFresh = id => {
    const e = HRS[id];
    return e && Date.now() - e.t < (e.h ? 21 : 1) * DAY;
  };
  async function fetchHoursDE(id) {
    try {
      const j = await api('detail.php', { id });
      HRS[id] = { t: Date.now(), h: hoursDE(j.station) };
    } catch (e) {
      if (e.offline) return null;
      HRS[id] = { t: Date.now(), h: null };
    }
    const ids = Object.keys(HRS);
    if (ids.length > 500)
      ids
        .sort((a, b) => HRS[a].t - HRS[b].t)
        .slice(0, ids.length - 500)
        .forEach(x => delete HRS[x]);
    store('tankradar-hours', HRS);
    return HRS[id].h;
  }
  let hrsBusy = false,
    hrsN = { t: 0, n: 0 };
  function queueHours() {
    if (!apiKey() || st.demo || S.hrsAuto === false || hrsBusy || st.loading || !navigator.onLine) return;
    const want = [...st.rows.slice(0, 10), st.best, ...favRows().filter(x => !x.missing)];
    const ids = [
      ...new Set(
        want
          .filter(r => r && !r.at && !r.cz && !/^(demo|at|cz)-/.test(String(r.id)) && !hrsFresh(r.id))
          .map(r => String(r.id))
      ),
    ].slice(0, 10);
    if (!ids.length) return;
    if (Date.now() - hrsN.t > H) hrsN = { t: Date.now(), n: 0 };
    if (hrsN.n >= 60) return;
    hrsBusy = true;
    (async () => {
      for (const [i, id] of ids.entries()) {
        if (hrsN.n >= 60) break;
        if (i) await sleep(600);
        hrsN.n++;
        await fetchHoursDE(id);
      }
      hrsBusy = false;
      render();
    })();
  }
  function demoHours(rnd) {
    const x = rnd();
    if (x < 0.3) return hAll();
    const w = emptyW(),
      a =
        x < 0.65
          ? [360, 1320, 420, 1320, 480, 1260]
          : x < 0.85
            ? [330, 1380, 360, 1380, 420, 1380]
            : [420, 1200, 480, 1140, null, null];
    for (let d = 0; d < 5; d++) w[d].push([a[0], a[1]]);
    w[5].push([a[2], a[3]]);
    if (a[4] != null) w[6].push([a[4], a[5]]);
    return { ok: true, all: false, w };
  }

  /* ---------- Preisregel & typischer Tagesverlauf ---------- */
  // Seit 1. April 2026 dürfen Preise nur um 12 Uhr steigen; laut Bundestagsbeschluss fällt die Regel ab 1. Januar 2027 weg.
  const R12_FROM = new Date(2026, 3, 1),
    R12_TO = new Date(2027, 0, 1);
  const regime = (d = new Date()) =>
    S.rule === 'r12' ? 'r12' : S.rule === 'free' ? 'free' : d >= R12_FROM && d < R12_TO ? 'r12' : 'free';
  // Ab wann gespeicherte Preise zum aktuellen Preismuster passen: Daten aus der Zeit
  // mit 12-Uhr-Regel taugen danach nicht mehr für Tipp und Prognose.
  const ruleSince = (now = Date.now()) => (regime(new Date(now)) === 'free' && now >= R12_TO ? +R12_TO : 0);
  const PATTERN = {
    // 12-Uhr-Regel: Sprung um 12 Uhr, danach sinken die Preise bis zum nächsten Vormittag
    r12: Array.from({ length: 24 }, (_, h) => 1 - ((h - 12 + 24) % 24) / 23),
    // Muster vor der 12-Uhr-Regel (ADAC): morgens teuer, abends 17–22 Uhr günstig, 19–20 Uhr am günstigsten
    free: [
      0.85, 0.85, 0.85, 0.85, 0.88, 0.92, 0.97, 1, 0.9, 0.75, 0.65, 0.6, 0.62, 0.55, 0.5, 0.45, 0.5, 0.25, 0.2, 0.05,
      0.1, 0.2, 0.7, 0.8,
    ],
  };

  /* ---------- Beispieldaten ohne API-Key ---------- */
  function demoStations(pos) {
    const rnd = rnd32((Math.round(pos.lat * 100) * 7919 + Math.round(pos.lng * 100) * 104729) >>> 0);
    const brands = [
      ['ARAL', 0.05],
      ['Shell', 0.06],
      ['ESSO', 0.04],
      ['TotalEnergies', 0.03],
      ['JET', -0.04],
      ['STAR', -0.01],
      ['AVIA', 0.01],
      ['HEM', -0.03],
      ['bft', -0.02],
      ['Agip', 0.02],
      ['Raiffeisen', -0.03],
      ['Freie Tankstelle', -0.05],
      ['Westfalen', 0],
      ['OMV', 0.02],
    ];
    const streets = [
      'Hauptstraße',
      'Bahnhofstraße',
      'Industriestraße',
      'Berliner Straße',
      'Am Markt',
      'Ringstraße',
      'Gewerbepark',
      'Lindenallee',
      'Schulstraße',
      'Mühlenweg',
      'Landstraße',
      'Gartenstraße',
      'Kirchstraße',
      'Dorfstraße',
    ];
    const hr = new Date().getHours(),
      lvl = PATTERN[regime()][hr];
    const base = 1.68 + rnd() * 0.06 + lvl * 0.09,
      out = [];
    for (let i = 0; i < 56; i++) {
      const [brand, off] = brands[Math.floor(rnd() * brands.length)];
      const d = 0.25 + 29.6 * rnd() ** 1.7,
        ang = rnd() * Math.PI * 2;
      const lat = pos.lat + (d / 111.2) * Math.cos(ang),
        lng = pos.lng + (d / (111.2 * Math.cos((pos.lat * Math.PI) / 180))) * Math.sin(ang);
      const p = x => Math.round(x * 100) / 100 + 0.009;
      const e5 = p(base + off + (rnd() - 0.5) * 0.08 + (d > 8 ? -0.015 : 0));
      out.push({
        id: 'demo-' + i,
        brand,
        name:
          brand === 'Freie Tankstelle'
            ? 'Tankstelle ' + streets[i % streets.length].replace(/straße|weg|allee/i, '')
            : brand + ' Tankstelle',
        street: streets[Math.floor(rnd() * streets.length)],
        houseNumber: String(1 + Math.floor(rnd() * 140)),
        postCode: '',
        place: 'Beispielort',
        lat,
        lng,
        dist: Math.round(hav(pos.lat, pos.lng, lat, lng) * 10) / 10,
        e5,
        e10: rnd() < 0.06 ? null : Math.round((e5 - 0.06) * 1000) / 1000,
        diesel: p(e5 - 0.1 + (rnd() - 0.5) * 0.05),
      });
      const o = out[out.length - 1];
      o.hrs = demoHours(rnd);
      o.isOpen = hOpenNow(o.hrs);
    }
    return out;
  }
  // Simulierter 7-Tage-Verlauf für den Beispielmodus, endet beim aktuellen Preis
  function demoSeries(seed, now) {
    const rnd = rnd32(hash(seed)),
      L = PATTERN[regime()],
      pts = [];
    let base = 0;
    const start = new Date(now - 7 * DAY);
    start.setMinutes(0, 0, 0);
    for (let t = +start; t <= now; t += H) {
      const h = new Date(t).getHours();
      if (h === 12) base += (rnd() - 0.5) * 0.03;
      const v = Math.round((base + L[h] * 0.1 + (rnd() - 0.5) * 0.012) * 100) / 100;
      if (!pts.length || pts[pts.length - 1].v !== v) pts.push({ t, v });
    }
    const shift = cur => pts.map(p => ({ t: p.t, v: Math.round((p.v - pts[pts.length - 1].v + cur) * 1000) / 1000 }));
    return shift;
  }

  /* ---------- Verlauf speichern ---------- */
  /* ---------- Österreich (E-Control) ---------- */
  const EC = 'https://api.e-control.at/sprit/1.0/search/gas-stations/by-address';
  const nearAT = p => p && p.lat > 46.3 && p.lat < 49.1 && p.lng > 9.4 && p.lng < 17.3;
  const AT_ALIAS = { 34987: 'Reinpold' };
  const AT_BRANDS = [
    'BP',
    'OMV',
    'ENI',
    'AVIA',
    'Shell',
    'Turmöl',
    'AVANTI',
    'JET',
    'Socar',
    'Genol',
    'Diskont',
    'IQ',
    'Esso',
    'MOL',
    'Lagerhaus',
  ];
  function atStation(x) {
    const L = x.location || {},
      nm = String(x.name || '');
    const brand = AT_ALIAS[x.id] || AT_BRANDS.find(b => nm.toLowerCase().startsWith(b.toLowerCase())) || '';
    return {
      id: 'at-' + x.id,
      brand,
      name: nm,
      street: L.address,
      houseNumber: '',
      postCode: L.postalCode,
      place: (L.city || '') + ' (AT)',
      lat: L.latitude,
      lng: L.longitude,
      e5: null,
      e10: null,
      diesel: null,
      isOpen: !!x.open,
      at: true,
      hrs: hoursAT(x.openingHours),
    };
  }
  // Liefert die 10 nächsten Tankstellen; Preise zeigt E-Control nur für die günstigeren davon
  async function ecFetch(lat, lng) {
    const get = f =>
      fetch(`${EC}?latitude=${lat.toFixed(5)}&longitude=${lng.toFixed(5)}&fuelType=${f}&includeClosed=true`)
        .then(r => (r.ok ? r.json() : []))
        .catch(() => []);
    const [sup, die] = await Promise.all([get('SUP'), get('DIE')]);
    const m = new Map();
    for (const [arr, f] of [
      [sup, 'SUP'],
      [die, 'DIE'],
    ])
      for (const x of Array.isArray(arr) ? arr : []) {
        const o = m.get('at-' + x.id) || atStation(x),
          pr = (x.prices || []).find(p => p.fuelType === f);
        if (pr && pr.amount > 0) {
          if (f === 'SUP') o.e5 = o.e10 = pr.amount;
          else o.diesel = pr.amount;
        }
        m.set(o.id, o);
      }
    return [...m.values()];
  }
  // Nachbarländer: Österreich (E-Control) und Tschechien (Höchstpreis + OSM)
  async function atNearby(rad) {
    const pos = S.pos;
    const [at, cz] = await Promise.all([
      S.at !== false && nearAT(pos) ? ecFetch(pos.lat, pos.lng) : [],
      S.cz !== false ? czNearby(Math.max(45, rad + 5), pos).catch(() => []) : [],
    ]);
    const all = [...at.map(x => ({ ...x, dist: hav(pos.lat, pos.lng, x.lat, x.lng) })), ...cz];
    st.atAll = all;
    return all.filter(x => x.dist <= rad + 0.05);
  }

  /* ---------- Tschechien (amtlicher Höchstpreis + OpenStreetMap) ---------- */
  const nearCZ = p => p && p.lat > 48.3 && p.lat < 51.4 && p.lng > 11.7 && p.lng < 19.2;
  let CZ = null,
    czLoading = null;
  const loadCZ = () =>
    czLoading ||
    (czLoading = Promise.all([
      fetch('data/cz.json?d=' + new Date().toISOString().slice(0, 13), { cache: 'no-cache' }).then(r => r.json()),
      fetch('data/cz-stations.json', { cache: 'no-cache' }).then(r => r.json()),
    ])
      .catch(() =>
        new Promise(r => setTimeout(r, 1500)).then(() =>
          Promise.all([
            fetch('data/cz.json?r=' + Date.now()).then(r => r.json()),
            fetch('data/cz-stations.json?r=' + Date.now()).then(r => r.json()),
          ])
        )
      )
      .then(
        ([d, l]) =>
          (CZ = {
            ...d,
            list: (l.s || []).map(a => ({
              id: 'cz-' + a[0],
              lat: a[1],
              lng: a[2],
              brand: a[3],
              name: a[4],
              city: a[5],
              street: a[6],
              oh: a[7],
            })),
          })
      )
      .catch(() => {
        czLoading = null;
        return null;
      }));
  const czDay = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Prague' }).format(new Date());
  // Höchstpreis für heute: aus der Tagesliste; fehlt heute, den letzten bekannten Tag nehmen (lieber leicht alt als gar nichts)
  const czCapDay = () => {
    if (!CZ || !CZ.rate) return null;
    const today = czDay(),
      D = { ...(CZ.days || {}) };
    if (CZ.max && CZ.valid?.from)
      for (
        let d = new Date(CZ.valid.from + 'T12:00Z');
        d.toISOString().slice(0, 10) <= (CZ.valid.to || CZ.valid.from);
        d.setUTCDate(d.getUTCDate() + 1)
      ) {
        const k = d.toISOString().slice(0, 10);
        if (!D[k]) D[k] = CZ.max;
      }
    const ks = Object.keys(D).sort(),
      k = ks.filter(x => x <= today).pop() || ks[0];
    return k ? { max: D[k], day: k, today: k === today } : null;
  };
  const czCap = () => czCapDay()?.max || null;
  // Kein Höchstpreis für heute (z. B. Regel ausgelaufen): alter Wert bleibt stehen, aber mit Warnung
  const czOld = () => {
    const c = czCapDay();
    return c && c.day < czDay()
      ? new Date(c.day + 'T12:00').toLocaleDateString(LOC, { day: 'numeric', month: 'numeric' })
      : '';
  };
  const czDayLbl = () => {
    const c = czCapDay();
    if (!c) return '';
    const t = new Date(c.day + 'T12:00').toLocaleDateString(LOC, { day: 'numeric', month: 'numeric' });
    return c.today ? `heute, ${t}` : c.day > czDay() ? `für ${t}` : `vom ${t}`;
  };
  const OWN_DAYS = 3;
  function czStation(x) {
    const cap = czCap(),
      own = S.czp[x.id] || {},
      fresh = o => o && Date.now() - o.t < OWN_DAYS * DAY;
    const pr = (f, capKey) => (fresh(own[f]) ? own[f].kc / (CZ?.rate || 24.5) : cap ? cap[capKey] / CZ.rate : null);
    const hrs = hoursOSM(x.oh),
      open = hOpenNow(hrs);
    const brand =
      x.brand && !/independent|s\.\s?r\.\s?o|a\.\s?s\.|spol\./i.test(x.brand)
        ? x.brand.replace(/\s*s\.r\.o\.?$/i, '')
        : (x.name || x.brand || '').replace(/,.*$/, '');
    return {
      id: x.id,
      brand,
      name: x.name || brand || 'Tankstelle',
      street: x.street,
      houseNumber: '',
      postCode: '',
      place: x.city ? x.city + ' (CZ)' : 'Tschechien',
      lat: x.lat,
      lng: x.lng,
      e5: pr('e5', 'benzin'),
      e10: pr('e10', 'benzin'),
      diesel: pr('diesel', 'nafta'),
      isOpen: open !== false,
      ohKnown: open != null,
      oh: x.oh,
      hrs,
      cz: true,
      cap: { e5: !fresh(own.e5), e10: !fresh(own.e10), diesel: !fresh(own.diesel) },
      own: {
        e5: fresh(own.e5) ? own.e5 : null,
        e10: fresh(own.e10) ? own.e10 : null,
        diesel: fresh(own.diesel) ? own.diesel : null,
      },
    };
  }
  async function czNearby(maxKm = 45, pos = S.pos) {
    if (!nearCZ(pos)) return [];
    const d = await loadCZ();
    if (!d) return [];
    return d.list
      .filter(x => Math.abs(x.lat - pos.lat) < maxKm / 100 && Math.abs(x.lng - pos.lng) < maxKm / 60)
      .map(x => ({ ...czStation(x), dist: hav(pos.lat, pos.lng, x.lat, x.lng) }))
      .filter(x => x.dist <= maxKm);
  }
  const CAPI =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.5"/></svg>';
  const isCap = r => !!(r && r.cz && r.cap && r.cap[S.fuel]);
  const priceTag = r => (isCap(r) ? `<span class="mx">${EN ? 'max.' : 'bis'}</span>` : '') + price(r.p);

  function record(rows, area = true) {
    const t = Date.now();
    rows = rows.filter(s => !String(s.id).startsWith('cz-'));
    for (const s of rows) {
      const a = HIST.st[s.id] || (HIST.st[s.id] = []);
      const e = [t, s.e5 || 0, s.e10 || 0, s.diesel || 0],
        last = a[a.length - 1];
      if (!last || last[1] !== e[1] || last[2] !== e[2] || last[3] !== e[3]) a.push(e);
      HIST.seen[s.id] = t;
    }
    // Günstigster Preis im Umkreis
    const inR = area ? rows.filter(s => s.dist <= S.rad && s.isOpen !== false) : [];
    const mn = f => {
      const v = inR.map(s => s[f]).filter(Boolean);
      return v.length ? Math.min(...v) : 0;
    };
    if (inR.length && S.pos)
      HIST.area.push([t, +S.pos.lat.toFixed(3), +S.pos.lng.toFixed(3), S.rad, mn('e5'), mn('e10'), mn('diesel')]);
    // Aufräumen: 14 Tage, höchstens 250 Tankstellen
    const cut = t - 14 * DAY;
    HIST.area = HIST.area.filter(a => a[0] > t - 60 * DAY).slice(-8000);
    const ids = Object.keys(HIST.st).sort((a, b) => (HIST.seen[b] || 0) - (HIST.seen[a] || 0));
    ids.forEach((id, i) => {
      const keep = (HIST.st[id] || []).filter((e, j, arr) => e[0] > cut || (arr[j + 1] && arr[j + 1][0] > cut));
      if ((i >= 250 && !S.favs[id]) || !keep.length) {
        delete HIST.st[id];
        delete HIST.seen[id];
      } else HIST.st[id] = keep;
    });
    store('tankradar-hist', HIST);
  }
  // Punkte (Stufenlinie) einer Tankstelle für die gewählte Sorte
  function stationSeries(r) {
    if (st.demo && !r.at && !r.cz) return demoSeries(r.id + S.fuel, Date.now())(r[S.fuel]);
    return (HIST.st[r.id] || []).map(e => ({ t: e[0], v: e[FI[S.fuel]] })).filter(p => p.v > 0);
  }
  function areaSeries() {
    if (st.demo)
      return st.cheap ? demoSeries('area' + S.fuel + (S.pos ? S.pos.lat.toFixed(2) : ''), Date.now())(st.cheap) : [];
    if (!S.pos) return [];
    return HIST.area
      .filter(a => hav(a[1], a[2], S.pos.lat, S.pos.lng) < 3)
      .map(a => ({ t: a[0], v: a[FI[S.fuel] + 3] }))
      .filter(p => p.v > 0);
  }
  // Eigener Tagesverlauf aus gespeicherten Daten (nur wenn genug vorhanden)
  function ownPattern() {
    if (st.demo) return null;
    const pts = areaSeries().filter(p => p.t > Math.max(Date.now() - 14 * DAY, ruleSince()));
    const byDay = {};
    for (const p of pts) {
      const d = new Date(p.t).toDateString();
      (byDay[d] = byDay[d] || []).push(p);
    }
    const days = Object.values(byDay).filter(a => a.length >= 2);
    if (days.length < 3) return null;
    const sum = Array(24).fill(0),
      cnt = Array(24).fill(0);
    for (const a of days) {
      const m = Math.min(...a.map(p => p.v));
      for (const p of a) {
        const h = new Date(p.t).getHours();
        sum[h] += p.v - m;
        cnt[h]++;
      }
    }
    if (cnt.filter(Boolean).length < 14) return null;
    const avg = sum.map((s, h) => (cnt[h] ? s / cnt[h] : null)),
      v = avg.filter(x => x != null);
    const lo = Math.min(...v),
      hi = Math.max(...v);
    if (hi - lo < 0.01) return null;
    return { L: avg.map(x => (x == null ? null : (x - lo) / (hi - lo))), days: days.length, n: pts.length };
  }

  /* ---------- Preis-Prognose: nächste 24 Stunden aus dem eigenen Tagesverlauf ---------- */
  function fcastData() {
    if (st.demo || !S.pos) return null;
    const now = Date.now(),
      pts = areaSeries()
        .filter(p => p.t > Math.max(now - 14 * DAY, ruleSince(now)))
        .sort((a, b) => a.t - b.t);
    // Stundenwerte je Tag (Preis gilt bis zur nächsten Messung, höchstens 6 h)
    const days = {};
    for (let i = 0; i < pts.length; i++) {
      let a = pts[i].t;
      const b = Math.min(pts[i + 1] ? pts[i + 1].t : now, a + 6 * H, now);
      while (a < b) {
        const d = new Date(a),
          k = d.toDateString(),
          h = d.getHours(),
          nx = Math.min(b, new Date(d.getFullYear(), d.getMonth(), d.getDate(), h + 1).getTime());
        const D = days[k] || (days[k] = { s: Array(24).fill(0), w: Array(24).fill(0) });
        D.s[h] += pts[i].v * (nx - a);
        D.w[h] += nx - a;
        a = nx;
      }
    }
    const dev = Array(24).fill(0),
      cnt = Array(24).fill(0);
    let nd = 0;
    for (const D of Object.values(days)) {
      const hv = D.s.map((x, h) => (D.w[h] > 15 * 60e3 ? x / D.w[h] : null)),
        ok = hv.filter(x => x != null);
      if (ok.length < 6) continue;
      nd++;
      const m = ok.reduce((a, b) => a + b, 0) / ok.length;
      hv.forEach((v, h) => {
        if (v != null) {
          dev[h] += v - m;
          cnt[h]++;
        }
      });
    }
    const covered = cnt.filter(Boolean).length;
    if (nd < 3 || covered < 16) return { few: true, days: nd };
    let P = dev.map((x, h) => (cnt[h] ? x / cnt[h] : null));
    // Lücken mit den Nachbarstunden füllen
    P = P.map((v, h) => {
      if (v != null) return v;
      for (let d = 1; d < 12; d++) {
        const a = P[(h - d + 24) % 24],
          b = P[(h + d) % 24];
        if (a != null || b != null) return a != null && b != null ? (a + b) / 2 : (a ?? b);
      }
      return 0;
    });
    const f = S.fuel,
      cur = (st.rows || []).filter(r => !r.cz && r[f] > 0).map(r => r[f]),
      nowP = cur.length ? Math.min(...cur) : pts.at(-1)?.v;
    if (!nowP) return null;
    const hn = new Date().getHours(),
      base = new Date();
    base.setMinutes(0, 0, 0);
    const next = Array.from({ length: 24 }, (_, i) => {
      const t = base.getTime() + (i + 1) * H,
        h = new Date(t).getHours();
      return { t, h, v: nowP + P[h] - P[hn] };
    });
    return { days: nd, nowP, next, hn };
  }
  function fcastBody() {
    const F = fcastData();
    if (!F) return null;
    if (F.few)
      return `<p class="fcn">Für die Prognose sammelt Tankradar noch Daten (${F.days} von 3 Tagen). Öffne die App ab und an zu verschiedenen Uhrzeiten.</p>`;
    const today = new Date().toDateString(),
      when = x => `${new Date(x.t).toDateString() === today ? 'heute' : 'morgen'} ${x.h} Uhr`;
    const best = F.next.reduce((a, b) => (b.v < a.v - 1e-6 ? b : a)),
      gain = F.nowP - best.v;
    const mo = F.next.find(x => x.h === 7 && new Date(x.t).toDateString() !== today) || F.next.find(x => x.h === 7),
      md = mo ? mo.v - F.nowP : 0;
    const head =
      gain >= 0.015
        ? `<div class="fcb"><div><b>${when(best)}</b><span>wahrscheinlich am günstigsten</span></div><em>≈ −${ctTxt(gain)}</em></div>`
        : `<div class="fcb"><div><b>Jetzt ist gut</b><span>in den nächsten 24 h wohl nicht günstiger</span></div><em class="ok">✓</em></div>`;
    const line =
      mo && md >= 0.015
        ? `<p class="fcn">Morgen früh (7 Uhr) wahrscheinlich <b>${ctTxt(md)} teurer</b> als jetzt${gain >= 0.015 ? '' : ' – also lieber heute tanken'}.</p>`
        : mo && md <= -0.015
          ? `<p class="fcn">Morgen früh (7 Uhr) wahrscheinlich <b>${ctTxt(-md)} günstiger</b> als jetzt.</p>`
          : '';
    const vs = [F.nowP, ...F.next.map(x => x.v)],
      lo = Math.min(...vs),
      sp = Math.max(0.005, Math.max(...vs) - lo);
    const bars = [{ h: F.hn, v: F.nowP, now: 1 }, ...F.next.slice(0, 23)]
      .map(
        x =>
          `<i class="${x.now ? 'n' : x === best ? 'b' : ''}" style="--h:${Math.round(16 + ((x.v - lo) / sp) * 84)}%;--pc:${heatCol((x.v - lo) / sp)}" title="${x.now ? 'jetzt' : x.h + ' Uhr'}: ≈ ${f3.format(x.v)} €"></i>`
      )
      .join('');
    const lab =
      [0, 6, 12, 18].map(i => `<span>${i ? ((F.hn + i) % 24) + ' Uhr' : 'jetzt'}</span>`).join('') +
      `<span>${(F.hn + 23) % 24} Uhr</span>`;
    return `${head}<div class="dhc fcc" aria-hidden="true">${bars}</div><div class="dhx">${lab}</div>${line}<p class="fcs">Schätzung aus deinem Preisverlauf der letzten ${F.days} Tage – keine Garantie.</p>`;
  }

  /* ---------- Laden ---------- */
  async function api(path, params) {
    const q = new URLSearchParams({ ...params, apikey: apiKey() });
    let res;
    // Kurzer Aussetzer (z. B. direkt nach dem Neuladen)? Einmal kurz warten und noch mal probieren.
    try {
      res = await fetch(`${API}${path}?${q}`);
    } catch {
      await new Promise(r => setTimeout(r, 1500));
      try {
        res = await fetch(`${API}${path}?${q}`);
      } catch {
        const e = new Error('offline');
        e.offline = true;
        throw e;
      }
    }
    const j = await res.json().catch(() => ({
      ok: false,
      message:
        res.status === 429 || res.status === 503
          ? 'Zu viele Abfragen auf einmal – warte einen Moment'
          : 'Antwort ' + res.status + ' von Tankerkönig',
    }));
    if (!j.ok) throw new Error(j.message || 'Unbekannter Fehler');
    return j;
  }

  async function loadStations(force) {
    if (!S.pos) {
      render();
      return;
    }
    const fk = `${S.pos.lat.toFixed(4)},${S.pos.lng.toFixed(4)}|${apiKey()}`;
    if (
      !force &&
      st.fetchKey === fk &&
      st.fetchedRad >= S.rad &&
      (st.demo || (st.at && Date.now() - st.at < 5 * 60e3))
    ) {
      compute();
      render();
      return;
    }
    const lf = st.lastFetch;
    if (
      !force &&
      lf &&
      lf.key === apiKey() &&
      Date.now() - lf.t < 3 * 60e3 &&
      hav(lf.lat, lf.lng, S.pos.lat, S.pos.lng) < 0.5 &&
      st.fetchedRad >= S.rad &&
      st.stations.length
    ) {
      for (const x of st.stations) x.dist = hav(S.pos.lat, S.pos.lng, x.lat, x.lng);
      st.fetchKey = fk;
      compute();
      render();
      return;
    }
    // Ziehen zum Aktualisieren nicht öfter als alle 30 Sekunden (nach einem Fehler sofort)
    if (
      force &&
      lf &&
      !st.err &&
      Date.now() - lf.t < 30e3 &&
      hav(lf.lat, lf.lng, S.pos.lat, S.pos.lng) < 0.5 &&
      st.fetchedRad >= S.rad
    ) {
      compute();
      render();
      return;
    }
    // Läuft schon eine Abfrage für fast dieselbe Stelle? Dann nicht noch eine starten.
    const fl = st.inflight;
    if (st.loading && fl && fl.key === apiKey() && fl.rad >= S.rad && hav(fl.lat, fl.lng, S.pos.lat, S.pos.lng) < 0.5)
      return;
    st.inflight = { lat: S.pos.lat, lng: S.pos.lng, key: apiKey(), rad: Math.max(S.rad, 5) };
    if (force && st.lastTry && Date.now() - st.lastTry < 10e3) {
      // Höchstens alle 10 s neu fragen. Nach einem Fehler den Versuch nachholen, sobald die Zeit um ist.
      if (st.err) {
        clearTimeout(st.retryT);
        st.retryT = setTimeout(
          () => {
            st.loading = false;
            loadStations(true);
          },
          10e3 - (Date.now() - st.lastTry)
        );
        st.loading = true;
      }
      render();
      return;
    }
    if (apiKey()) st.lastTry = Date.now();
    const id = ++st.req;
    st.loading = true;
    st.err = '';
    st.errAct = '';
    render();
    let atP = null;
    try {
      if (!apiKey()) {
        await new Promise(r => setTimeout(r, 250));
        const at = await atNearby(30);
        if (id !== st.req) return;
        st.stations = [...demoStations(S.pos), ...at].sort((a, b) => a.dist - b.dist);
        st.demo = true;
        st.fetchedRad = 50;
        st.demoAt = { lat: S.pos.lat, lng: S.pos.lng };
        await loadFavPrices();
        record([...at, ...favOutside()], false);
      } else {
        // Tankerkönig liefert höchstens 25 km. Darüber fragen wir zusätzlich einen Ring von Punkten rund um den Rand ab
        // (26–30 km: 6 kleine Kreise, bis 50 km: 8 volle Kreise – deckt die ganze Fläche lückenlos ab).
        const rad = Math.max(S.rad, 5),
          big = rad > 30;
        const spots = [{ lat: S.pos.lat, lng: S.pos.lng, rad: Math.min(rad, 25) }];
        if (rad > 25)
          for (let i = 0, n = big ? 8 : 6; i < n; i++) {
            const a = (i * 2 * Math.PI) / n,
              d = big ? Math.max(27.5, rad * 0.72) : 27.5;
            spots.push({
              lat: S.pos.lat + (d / 111.2) * Math.cos(a),
              lng: S.pos.lng + (d / (111.2 * Math.cos((S.pos.lat * Math.PI) / 180))) * Math.sin(a),
              rad: big ? 25 : 15,
            });
          }
        atP = atNearby(rad).catch(() => []);
        const res = [];
        for (const [i, p] of spots.entries()) {
          if (i) await new Promise(r => setTimeout(r, 250));
          res.push(
            await api('list.php', {
              lat: p.lat.toFixed(5),
              lng: p.lng.toFixed(5),
              rad: p.rad,
              sort: 'dist',
              type: 'all',
            }).catch(e => {
              if (!i) throw e;
              return { stations: [] };
            })
          );
        }
        if (id !== st.req) return;
        const byId = new Map();
        for (const j of res) for (const s of j.stations || []) byId.set(s.id, s);
        st.stations = [...byId.values()]
          .map(s => ({
            ...s,
            e5: num(s.e5),
            e10: num(s.e10),
            diesel: num(s.diesel),
            dist: hav(S.pos.lat, S.pos.lng, s.lat, s.lng),
          }))
          .filter(s => s.dist <= rad + 0.05)
          .concat(await atP)
          .sort((a, b) => a.dist - b.dist);
        st.demo = false;
        st.fetchedRad = rad;
        store('tankradar-last', {
          at: Date.now(),
          lat: S.pos.lat,
          lng: S.pos.lng,
          rad,
          stations: st.stations.slice(0, 1500),
        });
        await loadFavPrices();
        record([...st.stations.filter(s => s.dist <= S.rad || S.favs[s.id]), ...favOutside()]);
      }
      st.fetchKey = fk;
      st.at = new Date();
      st.shown = 4;
      if (!st.demo) st.lastFetch = { t: Date.now(), lat: S.pos.lat, lng: S.pos.lng, key: apiKey() };
    } catch (e) {
      if (id !== st.req || st.leaving) return;
      // Österreich (E-Control) hängt nicht an Tankerkönig: diese Preise trotzdem frisch holen
      try {
        const at = atP ? await atP : [];
        if (at.length)
          st.stations = st.stations
            .filter(x => !/^(at|cz)-/.test(String(x.id)))
            .concat(at)
            .sort((a, b) => a.dist - b.dist);
        await loadFavPrices(true);
        if (id !== st.req) return;
      } catch {}
      const old = st.stations.length && !st.demo && st.at ? ` – du siehst die Preise von ${time(st.at)} Uhr.` : '';
      st.err = /api.?key|apikey/i.test(e.message)
        ? 'Tankerkönig nimmt gerade keine Anfragen an' + (old || '. Versuch es in ein paar Minuten noch einmal.')
        : e.offline
          ? navigator.onLine === false
            ? 'Keine Internetverbindung' + (old || '. Prüfe WLAN oder mobile Daten.')
            : 'Tankerkönig ist gerade nicht erreichbar' + (old || '. Versuch es gleich noch einmal.')
          : `Tankerkönig meldet: „${e.message}“` + (old || '.');
      st.errAct = 'retry';
    }
    if (id !== st.req) return;
    st.loading = false;
    compute();
    render();
  }

  // Favoriten außerhalb des geladenen Umkreises einzeln abfragen (max. 10 pro Anfrage)
  async function loadFavPrices(atOnly) {
    const have = new Set(st.stations.map(s => s.id));
    const ids = Object.keys(S.favs).filter(
      id => !have.has(id) && !id.startsWith('demo-') && !id.startsWith('at-') && !id.startsWith('cz-')
    );
    if (!atOnly) st.favPrices = {};
    await Promise.all(
      Object.values(S.favs)
        .filter(f => f.id.startsWith('at-') && !have.has(f.id) && f.lat)
        .map(async f => {
          const x = (await ecFetch(f.lat, f.lng)).find(y => y.id === f.id);
          if (x)
            st.favPrices[f.id] = { e5: x.e5, e10: x.e10, diesel: x.diesel, isOpen: x.isOpen, hrs: x.hrs, at: true };
        })
    );
    const czF = Object.values(S.favs).filter(f => f.id.startsWith('cz-') && !have.has(f.id));
    if (czF.length && (await loadCZ()))
      for (const f of czF) {
        const x = CZ.list.find(y => y.id === f.id);
        if (x) {
          const c = czStation(x);
          st.favPrices[f.id] = {
            e5: c.e5,
            e10: c.e10,
            diesel: c.diesel,
            isOpen: c.isOpen,
            cz: true,
            cap: c.cap,
            own: c.own,
            oh: c.oh,
            ohKnown: c.ohKnown,
            hrs: c.hrs,
          };
        }
      }
    if (!apiKey() || atOnly) return;
    for (let i = 0; i < ids.length; i += 10) {
      try {
        const j = await api('prices.php', { ids: ids.slice(i, i + 10).join(',') });
        for (const [id, p] of Object.entries(j.prices || {}))
          st.favPrices[id] = { e5: num(p.e5), e10: num(p.e10), diesel: num(p.diesel), isOpen: p.status === 'open' };
      } catch {}
    }
  }
  function favOutside() {
    const have = new Set(st.stations.map(s => s.id));
    return Object.values(S.favs)
      .filter(f => !have.has(f.id) && st.favPrices[f.id])
      .map(f => ({ ...f, ...st.favPrices[f.id], dist: S.pos ? hav(S.pos.lat, S.pos.lng, f.lat, f.lng) : 0 }));
  }

  // Aktualisieren (Knopf oder Runterziehen): auch den Standort neu bestimmen
  /* Ziehen zum Aktualisieren (Startseite, ganz oben) */
  {
    const ind = $('ptr');
    let y0 = null,
      dy = 0,
      busy = false;
    const ok = () =>
      !busy &&
      S.tab !== 'map' &&
      !driveOn &&
      !sheet.classList.contains('on') &&
      !document.documentElement.classList.contains('mini') &&
      scrollY <= 0;
    addEventListener(
      'touchstart',
      e => {
        y0 =
          ok() && e.touches.length === 1 && !e.target.closest('input, .hsc, .chw, .seg, .tabs, #list')
            ? e.touches[0].clientY
            : null;
        dy = 0;
      },
      { passive: true }
    );
    addEventListener(
      'touchmove',
      e => {
        if (y0 == null) return;
        dy = e.touches[0].clientY - y0;
        if (scrollY > 0) {
          y0 = null;
          dy = 0;
        }
        const d = Math.max(0, dy),
          pr = Math.min(1, d / 90);
        ind.style.setProperty('--y', Math.min(110, d * 0.55) + 'px');
        ind.style.setProperty('--p', pr);
        ind.classList.toggle('on', d > 8);
        ind.classList.toggle('arm', pr >= 1);
        if (pr >= 1 && !ind._arm) {
          ind._arm = true;
          haptic();
        } else if (pr < 1) ind._arm = false;
      },
      { passive: true }
    );
    addEventListener(
      'touchend',
      () => {
        if (y0 == null) return;
        y0 = null;
        if (dy >= 90 && st.lastFetch && Date.now() - st.lastFetch.t < 30e3) {
          toast('Die Preise sind schon aktuell');
          ind.classList.remove('on', 'arm');
          ind.style.setProperty('--y', '0px');
        } else if (dy >= 90) {
          busy = true;
          ind.classList.add('spin');
          ind.style.setProperty('--y', '56px');
          refreshNow();
          const t0 = Date.now(),
            w = setInterval(() => {
              if ((!st.loading && !st.locating && Date.now() - t0 > 700) || Date.now() - t0 > 15000) {
                clearInterval(w);
                busy = false;
                ind.classList.remove('spin', 'on', 'arm');
                ind.style.setProperty('--y', '0px');
              }
            }, 150);
        } else {
          ind.classList.remove('on', 'arm');
          ind.style.setProperty('--y', '0px');
        }
        dy = 0;
      },
      { passive: true }
    );
  }
  function refreshNow() {
    if (S.pos?.gps && navigator.geolocation) {
      st.forceNext = true;
      locate(true);
    } else if (S.pos) loadStations(true);
    else locate();
  }
  function locate(quiet) {
    if (!navigator.geolocation) {
      st.err = 'Dein Browser gibt keinen Standort frei. Such oben nach einem Ort.';
      st.errAct = 'search';
      render();
      return;
    }
    st.locating = true;
    if (!quiet) renderLoc();
    // Schneller Start: mit der letzten Position schon laden, während das GPS noch sucht (nur wenn die kürzlich war)
    if (!quiet && S.pos?.gps && !st.stations.length && !st.loading && Date.now() - (S.gpsAt || 0) < 6 * H)
      loadStations();
    navigator.geolocation.getCurrentPosition(
      p => {
        st.locating = false;
        const prev = S.pos && S.pos.gps ? S.pos : null;
        const same = prev && hav(prev.lat, prev.lng, p.coords.latitude, p.coords.longitude) < 0.3;
        S.pos = {
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          label: same ? prev.label : 'Aktueller Standort',
          gps: true,
        };
        save();
        me = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy };
        drawMe();
        st.geoOk = true;
        S.gpsAt = Date.now();
        save();
        startWatch();
        for (const x of st.stations) x.dist = hav(S.pos.lat, S.pos.lng, x.lat, x.lng);
        renderLoc();
        loadStations(!!st.forceNext);
        st.forceNext = false;
        if (!same) {
          revAt = { lat: S.pos.lat, lng: S.pos.lng, t: Date.now() };
          reverse(S.pos);
        }
      },
      e => {
        st.locating = false;
        if (quiet && S.pos) {
          if (st.forceNext || (st.at && Date.now() - st.at > 5 * 60e3)) loadStations(true);
          st.forceNext = false;
          return;
        }
        st.errAct = S.pos ? 'retry' : 'search';
        st.err =
          e.code === 1
            ? isIOS
              ? 'Kein Standortzugriff. Erlaube ihn unter Einstellungen › Datenschutz › Ortungsdienste – oder such oben nach einem Ort.'
              : 'Kein Standortzugriff. Erlaube ihn im Browser – oder such oben nach einem Ort.'
            : 'Dein Standort ließ sich nicht bestimmen. Such oben nach einem Ort.';
        renderLoc();
        if (S.pos) loadStations();
        else render();
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  }

  async function reverse(pos) {
    try {
      const r = await fetch(
        `${GEO}/reverse?format=jsonv2&zoom=16&accept-language=de&lat=${pos.lat}&lon=${pos.lng}`
      ).then(r => r.json());
      const a = r.address || {};
      blFrom(a);
      const place = a.city || a.town || a.village || a.municipality || '';
      const part = a.suburb || a.city_district || a.road || '';
      const lbl = [part, place].filter((v, i, arr) => v && arr.indexOf(v) === i).join(', ');
      if (lbl && S.pos === pos) {
        S.pos.label = lbl;
        save();
        renderLoc();
      }
    } catch {}
  }

  async function search(q) {
    q = q.trim();
    if (!q) return;
    st.locating = true;
    renderLoc();
    try {
      const r = await fetch(
        `${GEO}/search?format=jsonv2&limit=1&countrycodes=de,at,cz&accept-language=de&addressdetails=1&q=${encodeURIComponent(q)}`
      ).then(r => r.json());
      if (!r.length) throw new Error('nf');
      const a = r[0].address || {};
      blFrom(a);
      const lbl =
        [a.road || a.suburb || a.postcode, a.city || a.town || a.village || a.municipality]
          .filter(Boolean)
          .join(', ') || r[0].display_name.split(',').slice(0, 2).join(',');
      goPlace({ lat: +r[0].lat, lng: +r[0].lon, label: lbl }, true);
      $('q').value = '';
      closeSearch();
      st.locating = false;
      st.err = '';
      st.errAct = '';
      renderLoc();
      loadStations();
    } catch {
      st.locating = false;
      st.err = `„${q}“ wurde nicht gefunden.`;
      renderLoc();
      render();
    }
  }

  /* ---------- Echte Fahrstrecke (OpenStreetMap-Routing) ---------- */
  const ROUTE = {};
  let routeAt = 0,
    routeFail = 0,
    routeBusy = false,
    routeTimer = 0;
  const okey = () => (S.pos ? `${S.pos.lat.toFixed(2)},${S.pos.lng.toFixed(2)}` : '');
  S.route = true;
  S.factor = 1.3; // immer echte Strecke; 1,3 nur als stille Schätzung, bis sie geladen ist
  const routeOf = s => {
    const e = ROUTE[s.id];
    return e && !e.bad && e.o === okey() ? e : null;
  };
  async function loadRoutes() {
    if (!S.pos || routeBusy || st.loading) return;
    if (Date.now() - routeFail < 5 * 60e3) return;
    if (Date.now() - routeAt < 15e3) {
      if (!routeTimer)
        routeTimer = setTimeout(
          () => {
            routeTimer = 0;
            loadRoutes();
          },
          15e3 - (Date.now() - routeAt) + 50
        );
      return;
    }
    const ok = okey();
    const pool = [
      ...st.stations.filter(x => x.dist <= S.rad + 0.05),
      ...(st.atAll || []).filter(x => x.dist > S.rad && x.dist <= 45),
    ];
    const all = pool
      .filter(x => !(ROUTE[x.id] && ROUTE[x.id].o === ok))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 270);
    if (!all.length) return;
    routeBusy = true;
    routeAt = Date.now();
    try {
      for (let b = 0; b < all.length; b += 90) {
        if (b) await new Promise(r => setTimeout(r, 1100));
        if (okey() !== ok) break;
        const cand = all.slice(b, b + 90);
        const o = { lat: S.pos.lat, lng: S.pos.lng };
        const coords = [o, ...cand].map(p => `${(+p.lng).toFixed(5)},${(+p.lat).toFixed(5)}`).join(';');
        const ctl = new AbortController();
        const tm = setTimeout(() => ctl.abort(), 9000);
        const j = await fetch(`${OSRM}${coords}?sources=0&annotations=distance,duration`, { signal: ctl.signal })
          .then(r => r.json())
          .finally(() => clearTimeout(tm));
        if (j.code !== 'Ok') throw new Error(j.code);
        // Standort weit weg von jeder Straße (oder auf die Autobahn gerutscht): dann lieber schätzen
        const snap = j.sources?.[0]?.distance ?? 0;
        cand.forEach((x, i) => {
          const d = j.distances?.[0]?.[i + 1],
            t = j.durations?.[0]?.[i + 1],
            air = x.dist;
          const sane =
            d != null &&
            t != null &&
            snap < 250 &&
            (j.destinations?.[i + 1]?.distance ?? 0) < 400 &&
            d / 1000 <= air * 3 + 3;
          ROUTE[x.id] = sane ? { km: d / 1000, min: t / 60, o: ok } : { o: ok, bad: true };
        });
        if (okey() === ok) {
          compute();
          render();
        }
      }
    } catch {
      routeFail = Date.now();
    }
    routeBusy = false;
  }
  const wkm = s => km(routeOf(s)?.km ?? s.dist * S.factor); // Weg-km (geschätzt, bis die Strecke geladen ist)
  const distTxt = r =>
    r.min != null
      ? S.distMode === 'km'
        ? km(r.road)
        : S.distMode === 'min'
          ? `${Math.max(1, Math.round(r.min))} Min`
          : `${Math.max(1, Math.round(r.min))} Min · ${km(r.road)}`
      : wkm(r);

  /* ---------- Schnellauswahl: Standort, Zuhause, Arbeit, letzte Orte ---------- */
  function goPlace(p, remember) {
    S.pos = { lat: p.lat, lng: p.lng, label: p.label };
    if (remember && !S.noRecent)
      S.recent = [
        { lat: p.lat, lng: p.lng, label: p.label },
        ...(S.recent || []).filter(x => hav(x.lat, x.lng, p.lat, p.lng) > 0.3),
      ].slice(0, 5);
    save();
    for (const x of [...st.stations, ...(st.atAll || [])]) x.dist = hav(S.pos.lat, S.pos.lng, x.lat, x.lng);
    st.err = '';
    st.errAct = '';
    renderLoc();
    loadStations();
  }
  const PL = { home: '🏠 Zuhause', work: '💼 Arbeit' };
  // Vorschläge unter dem Suchfeld – als aufgeräumte Liste wie in der iPhone-Suche
  const SGI = {
    gps: ['#0a84ff', '<path d="M21 3 3 10.5l7.2 2.3L12.5 20z" fill="currentColor" stroke="none"/>'],
    home: ['#34c759', '<path d="M4 11 12 4l8 7"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>'],
    work: [
      '#a2845e',
      '<rect x="4" y="8" width="16" height="11" rx="2"/><path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M4 13h16"/>',
    ],
    recent: ['#8e8e93', '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'],
    route: ['#ff9500', '<path d="M7 20 10 4M17 20 14 4M12 7v2M12 12v2M12 17v2"/>'],
    cost: [
      '#30b0c7',
      '<rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9.5v5M17.5 9.5v5"/>',
    ],
  };
  function renderSugg() {
    const el = $('sugg'),
      P = S.places || {};
    const row = (g, ico, t, sub) =>
      `<button type="button" class="sgr" data-g="${g}"><i style="background:${SGI[ico][0]}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SGI[ico][1]}</svg></i><span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span><em class="sgc" aria-hidden="true"></em></button>`;
    const A = [row('gps', 'gps', 'Mein Standort', S.pos?.gps ? `${esc(S.pos.label || '')} · jetzt` : 'Per GPS finden')];
    for (const k of ['home', 'work'])
      if (P[k]) A.push(row(k, k, k === 'home' ? 'Zuhause' : 'Arbeit', esc(P[k].label || '')));
    (S.recent || []).slice(0, 4).forEach((x, i) => A.push(row(`r${i}`, 'recent', esc(x.label), 'Zuletzt gesucht')));
    const B = [
      row('route', 'route', 'Strecke planen', 'Günstig tanken auf dem Weg'),
      row('cost', 'cost', 'Fahrtkosten', 'Was kostet die Fahrt?'),
    ];
    const sv =
      S.pos && !(P.home && P.work)
        ? `<div class="sl">${esc(S.pos.label || 'Diesen Ort')} merken als ${P.home ? '' : '<button type="button" data-s="home">Zuhause</button>'}${P.work ? '' : '<button type="button" data-s="work">Arbeit</button>'}</div>`
        : '';
    el.innerHTML = `<div class="sgl">${A.join('')}</div><div class="sgl">${B.join('')}</div>${sv}`;
  }
  function showSugg(on) {
    if (on) renderSugg();
    $('sugg').hidden = !on;
  }

  /* ---------- Marken-Filter ---------- */
  const BAB = /\bBAB\b|autobahn|raststätte|rastanlage|tank\s?(&|und)\s?rast|serways/i;
  const isBAB = s => BAB.test(`${s.name || ''} ${s.street || ''} ${s.brand || ''}`);
  const bk = s => bkey(title(s));
  const okStation = s => !S.hideB[bk(s)] && !S.hideS?.[String(s.id)] && !(S.noBAB && isBAB(s));
  // Schnellfilter: [Schlüssel in S, Farbe, Symbol, Titel, Untertitel]
  const FQ = [
    ['open', '#34c759', '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', 'Geöffnet', 'Hat jetzt offen'],
    [
      'h24',
      '#5e5ce6',
      '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
      '24 Stunden',
      'Rund um die Uhr',
    ],
    ['belowAvg', '#30b0c7', '<path d="m3 7 6 6 4-4 8 8M21 11v6h-6"/>', 'Unter Ø', 'Günstiger als üblich'],
    [
      'noBAB',
      '#ff9500',
      '<path d="M5 21 9 3M19 21 15 3M12 6v2M12 11v2M12 16v2"/>',
      'Ohne Autobahn',
      'Dort meist teurer',
    ],
    [
      'noCap',
      '#ff3b30',
      '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4M12 17v.5"/>',
      'Echte Preise',
      'Ohne CZ-Höchstpreis',
    ],
    [
      'onlyLike',
      '#ff2d55',
      '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
      'Lieblinge',
      'Nur ♥-Marken',
    ],
  ];
  const XSVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M7 7l10 10M17 7 7 17"/></svg>';
  const AMFK = ['shop', 'wash', 'wc', 'air', 'card', 'food', 'lpg', 'adblue', 'charge'];
  const fCount = () => {
    const tot = st.stations.filter(x => x.dist <= S.rad + 1e-9 && x[S.fuel]).length;
    return { n: st.rows.length, tot };
  };
  function showBrands() {
    sheet.dataset.mode = 'brands';
    const cnt = {};
    for (const x of [...st.stations, ...(st.atAll || [])]) {
      const k = bk(x);
      if (!k) continue;
      (cnt[k] = cnt[k] || { n: 0, name: title(x) }).n++;
    }
    if (cnt.tankstelle) cnt.tankstelle.name = 'Ohne Marke';
    for (const k of [...Object.keys(S.hideB), ...Object.keys(S.likeB)])
      if (!cnt[k]) cnt[k] = { n: 0, name: S.hideB[k] || S.likeB[k] };
    // Gewählte zuerst, dann nach Anzahl
    const L = Object.entries(cnt).sort(
      (a, b) =>
        !!(S.likeB[b[0]] || S.hideB[b[0]]) - !!(S.likeB[a[0]] || S.hideB[a[0]]) ||
        b[1].n - a[1].n ||
        a[1].name.localeCompare(b[1].name, 'de')
    );
    const TOP = 12;
    const ic = (c, p) =>
      `<i style="--ac:${c}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${p}</svg></i>`;
    const chip = (k, v, i) =>
      `<button type="button" class="fbr ${S.likeB[k] ? 'like' : S.hideB[k] ? 'off' : ''}${i >= TOP ? ' more' : ''}" data-k="${esc(k)}" data-n="${esc(v.name)}" aria-label="${esc(v.name)}: ${S.likeB[k] ? 'Lieblingsmarke' : S.hideB[k] ? 'ausgeblendet' : 'normal'}">${k === 'tankstelle' ? logo('') : logo(v.name)}<span>${esc(v.name)}</span>${v.n ? `<small>${v.n}</small>` : ''}<em aria-hidden="true">${S.likeB[k] ? '♥' : S.hideB[k] ? XSVG : ''}</em></button>`;
    const fq = ([k, c, p, t, sub]) =>
      `<button type="button" class="fq${S[k] ? ' on' : ''}" data-q="${k}" aria-pressed="${!!S[k]}" style="--ac:${c}">${ic(c, p)}<span><b>${t}</b><small>${sub}</small></span></button>`;
    const am = k => {
      const [c, p] = AMI[k] || ['#8e8e93', '<circle cx="12" cy="12" r="3"/>'];
      const on = (S.amen || []).includes(k);
      return `<button type="button" class="fam${on ? ' on' : ''}" data-am="${k}" aria-pressed="${on}" style="--ac:${c}">${ic(c, p)}<span>${AMEN[k][1].replace(/^(Karten|Wasch|Lade)/, '$1&shy;')}</span></button>`;
    };
    const c0 = fCount();
    openSheet(
      `<div class="fhead"><h2>Filter</h2><p id="fCnt">${c0.n} von ${c0.tot} Tankstellen passen</p></div>
    <section class="fsec"><h3>Schnellfilter</h3><div class="fqs" id="fqs">${FQ.map(fq).join('')}</div></section>
    <section class="fsec"><h3>Ausstattung<small>laut OpenStreetMap</small></h3><div class="fams" id="amfs">${AMFK.map(am).join('')}</div>
    <p class="fnote">Nicht jede Tankstelle ist dort vollständig eingetragen – gezeigt werden nur sichere Treffer.</p></section>
    <section class="fsec"><h3>Marken<small>${L.length || ''}</small></h3>
    <div class="fleg"><span><i class="lk">♥</i>1× Liebling</span><span><i class="hd">${XSVG}</i>2× ausblenden</span><span><i></i>3× normal</span></div>
    <div class="fbrs" id="brChips">${L.length ? L.map(([k, v], i) => chip(k, v, i)).join('') : '<p class="fnote">Noch keine Tankstellen geladen.</p>'}</div>
    ${L.length > TOP ? `<button type="button" class="fmore" id="brMore">Alle ${L.length} Marken zeigen</button>` : ''}</section>
    ${
      Object.keys(S.hideS || {}).length
        ? `<section class="fsec" id="hsSec"><h3>Ausgeblendete Tankstellen<small>${Object.keys(S.hideS).length}</small></h3><div class="hsl2" id="hsList">${Object.entries(
            S.hideS
          )
            .map(
              ([id, n]) =>
                `<button type="button" class="hsr" data-hs="${esc(id)}" aria-label="${esc(n)} zurückholen">${logo(n)}<span>${esc(n)}</span><em>Zurückholen</em></button>`
            )
            .join('')}</div><p class="fnote">Diese Tankstellen zeigt Tankradar nirgends mehr an.</p></section>`
        : ''
    }
    <button type="button" class="btn wbtn" id="brReset">Alle Filter zurücksetzen</button>`,
      'Filter'
    );
    const apply = () => {
      save();
      compute();
      render();
      const c = fCount();
      $('fCnt').textContent = `${c.n} von ${c.tot} Tankstellen passen`;
    };
    $('fqs').addEventListener('click', e => {
      const b = e.target.closest('[data-q]');
      if (!b) return;
      haptic();
      const k = b.dataset.q;
      S[k] = !S[k];
      if (k === 'onlyLike' && S[k] && !Object.keys(S.likeB).length)
        toast('Tipp unten bei Marken einmal auf deine Lieblingsmarke');
      b.classList.toggle('on', !!S[k]);
      b.setAttribute('aria-pressed', !!S[k]);
      if (k === 'h24' && S.h24) load24();
      apply();
    });
    $('amfs').addEventListener('click', e => {
      const b = e.target.closest('[data-am]');
      if (!b) return;
      haptic();
      const k = b.dataset.am,
        A = new Set(S.amen || []);
      A.has(k) ? A.delete(k) : A.add(k);
      S.amen = [...A];
      b.classList.toggle('on', A.has(k));
      b.setAttribute('aria-pressed', A.has(k));
      apply();
      if (A.size && !amenReady()) {
        toast('Suche Ausstattung in der Nähe …');
        loadAmen().then(() => $('fCnt') && apply());
      }
    });
    $('brChips').addEventListener('click', e => {
      const b = e.target.closest('[data-k]');
      if (!b) return;
      const k = b.dataset.k,
        n = b.dataset.n;
      if (S.likeB[k]) {
        delete S.likeB[k];
        S.hideB[k] = n;
      } else if (S.hideB[k]) delete S.hideB[k];
      else S.likeB[k] = n;
      const i = [...b.parentElement.children].indexOf(b);
      b.outerHTML = chip(k, { n: cnt[k]?.n || 0, name: n }, b.classList.contains('more') ? TOP : i);
      apply();
    });
    $('hsList')?.addEventListener('click', e => {
      const b = e.target.closest('[data-hs]');
      if (!b) return;
      S.hideS = { ...S.hideS };
      delete S.hideS[b.dataset.hs];
      haptic();
      apply();
      showBrands();
    });
    $('brMore')?.addEventListener('click', e => {
      $('brChips').classList.add('all');
      e.currentTarget.remove();
      if (motionOK() && document.body.animate) fadeKids([...$('brChips').querySelectorAll('.fbr.more')], 0, 12, 260);
    });
    $('brReset').addEventListener('click', () => {
      S.hideB = {};
      S.hideS = {};
      S.likeB = {};
      S.noBAB = false;
      S.amen = [];
      S.open = false;
      S.h24 = false;
      S.belowAvg = S.noCap = S.onlyLike = false;
      apply();
      showBrands();
      toast('Filter zurückgesetzt');
    });
  }

  /* ---------- Rechnen ---------- */
  // Tankkarten & Rabatte: z. B. −2 ct bei Aral
  // In Tschechien gelten deutsche Kunden- und Clubkarten nicht – dort immer der normale Preis
  const discOf = s => {
    const L = S.disc || [];
    if (!L.length || s.cz || /^cz-/.test(String(s.id))) return 0;
    const k = lnorm(title(s) + ' ' + (s.name || ''));
    const d = L.find(x => lnorm(x.n).length >= 2 && (' ' + k + ' ').includes(' ' + lnorm(x.n) + ' '));
    return d ? d.c / 100 : 0;
  };
  function enrich(s, ref) {
    const f = S.fuel,
      mult = S.round ? 2 : 1,
      lpk = S.cons / 100,
      rt = routeOf(s);
    const one = rt ? rt.km : s.dist * S.factor;
    const kc = (S.kmCost || 0) / 100;
    const dc = discOf(s),
      p = s[f] - dc,
      tripKm = one * mult,
      tripL = tripKm * lpk,
      fill = p * S.liters,
      fuelT = p * tripL,
      wear = tripKm * kc,
      trip = fuelT + wear;
    const r = {
      ...s,
      p,
      dc,
      one,
      road: rt ? rt.km : null,
      min: rt ? rt.min : null,
      tripKm,
      tripL,
      fill,
      fuelT,
      wear,
      trip,
      total: fill + trip,
    };
    if (ref) {
      r.save = ref.total - r.total;
      r.isRef = ref.id === r.id;
      r.det = Math.max(0, (r.one - ref.one) * mult);
      const k = mult * (lpk * r.p + kc);
      r.be = k > 0 ? (ref.total - S.liters * r.p) / k : Infinity;
    }
    return r;
  }
  // 24 h geöffnet: aus den bekannten Öffnungszeiten, sonst aus OpenStreetMap (opening_hours=24/7)
  let O24 = { k: '', p: [], fail: 0 };
  const is24 = s => {
    const h = hrsOf(s);
    if (h && h.ok) return !!(h.all || (h.w && h.w.every(d => d.some(x => x[0] <= 0 && x[1] >= 1440))));
    return O24.p.some(p => Math.abs(p[0] - s.lat) < 8e-4 && Math.abs(p[1] - s.lng) < 1.2e-3);
  };
  // Ausstattung als Filter (Waschanlage, Shop): einmal für den ganzen Umkreis aus OpenStreetMap
  let OAM = { k: '', f: [], w: [], s: [], fail: 0, busy: false, ...load('tankradar-osmarea', {}) };
  const near = (L, s, m) => L.some(p => Math.abs(p[0] - s.lat) < m / 111000 && Math.abs(p[1] - s.lng) < m / 70000);
  function amenOf(s) {
    const c = OSMA[s.id];
    if (c && c.a && c.a.length) return new Set(c.a);
    if (!OAM.f.length && !OAM.w.length) return null;
    const A = new Set(),
      f = OAM.f.filter(p => Math.abs(p[0] - s.lat) < 120 / 111000 && Math.abs(p[1] - s.lng) < 120 / 70000);
    for (const p of f) for (const k of p[2]) A.add(k);
    if (near(OAM.w, s, 150)) A.add('wash');
    if (near(OAM.s, s, 70)) A.add('shop');
    if (near(OAM.c || [], s, 90)) A.add('charge');
    if (near(OAM.t || [], s, 70)) A.add('wc');
    if (near(OAM.kf || [], s, 70)) A.add('food');
    return A;
  }
  const amenKey = () => (S.pos ? `${S.pos.lat.toFixed(2)},${S.pos.lng.toFixed(2)},${S.rad}` : '');
  const amenReady = () => {
    if (!S.pos || !OAM.k || OAM.v !== 2) return false;
    if (OAM.k === amenKey()) return true;
    const [a, b, r] = OAM.k.split(',');
    return hav(+a, +b, S.pos.lat, S.pos.lng) + S.rad <= +r + 1.5;
  };
  function amenOk(s) {
    const need = S.amen || [];
    if (!need.length || s.cz || st.demo) return true;
    if (!amenReady()) return true; // noch nicht geladen: erst mal nicht filtern
    const A = amenOf(s);
    return !!A && need.every(k => A.has(k));
  }
  async function loadAmen() {
    if (!(S.amen || []).length || !S.pos || st.demo || OAM.busy || amenReady() || Date.now() - OAM.fail < 60e3) return;
    OAM.busy = true;
    const k = amenKey(),
      R = Math.round(S.rad * 1000 + 1500),
      c = `${S.pos.lat},${S.pos.lng}`;
    const q = `[out:json][timeout:25];(nwr(around:${R},${c})[amenity=fuel];nwr(around:${R},${c})[amenity=car_wash];nwr(around:${R},${c})[shop~"^(convenience|kiosk|bakery)$"];nwr(around:${R},${c})[amenity~"^(charging_station|toilets|cafe|fast_food)$"];);out tags center 8000;`;
    const ac = new AbortController(),
      to = setTimeout(() => ac.abort(), 28000);
    st.amenBusy = true;
    render();
    try {
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: 'data=' + encodeURIComponent(q),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        signal: ac.signal,
      });
      if (!res.ok) throw 0;
      const els = (await res.json()).elements || [],
        y = v => v === 'yes' || v === 'only',
        F = [],
        W = [],
        C = [],
        T = [],
        K = [],
        Sh = [];
      for (const e of els) {
        const la = e.lat ?? e.center?.lat,
          lo = e.lon ?? e.center?.lon,
          t = e.tags || {};
        if (la == null) continue;
        const p = [+la.toFixed(5), +lo.toFixed(5)];
        if (t.amenity === 'fuel') {
          const a = [];
          if (t.shop && t.shop !== 'no') a.push('shop');
          if (y(t.car_wash)) a.push('wash');
          if (y(t.toilets)) a.push('wc');
          if (y(t.compressed_air)) a.push('air');
          if (y(t['fuel:lpg'])) a.push('lpg');
          if (y(t['fuel:adblue'])) a.push('adblue');
          if (y(t['payment:credit_cards']) || y(t['payment:debit_cards']) || y(t['payment:girocard'])) a.push('card');
          if (t.cafe === 'yes' || y(t.fast_food)) a.push('food');
          F.push([...p, a]);
        } else if (t.amenity === 'car_wash') W.push(p);
        else if (t.amenity === 'charging_station') C.push(p);
        else if (t.amenity === 'toilets') T.push(p);
        else if (t.amenity === 'cafe' || t.amenity === 'fast_food' || t.shop === 'bakery') K.push(p);
        else if (t.shop) Sh.push(p);
      }
      OAM = { v: 2, k, f: F, w: W, s: Sh, c: C, t: T, kf: K, fail: 0, busy: false };
      store('tankradar-osmarea', { v: 2, k, f: F, w: W, s: Sh, c: C, t: T, kf: K });
    } catch {
      OAM.fail = Date.now();
      toast('Ausstattung gerade nicht abrufbar. Versuch es gleich noch mal.');
    } finally {
      clearTimeout(to);
      OAM.busy = false;
      st.amenBusy = false;
    }
    compute();
    render();
  }
  async function load24() {
    if (!S.pos || st.demo || Date.now() - O24.fail < 60e3) return;
    const k = `${S.pos.lat.toFixed(2)},${S.pos.lng.toFixed(2)},${S.rad}`;
    if (O24.k === k) return;
    O24.k = k;
    const q = `[out:json][timeout:20];nwr(around:${Math.round(S.rad * 1000 + 1500)},${S.pos.lat},${S.pos.lng})[amenity=fuel][opening_hours="24/7"];out center 1500;`;
    const ac = new AbortController(),
      to = setTimeout(() => ac.abort(), 22000);
    try {
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: 'data=' + encodeURIComponent(q),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        signal: ac.signal,
      });
      if (!res.ok) throw 0;
      O24.p = ((await res.json()).elements || [])
        .map(e => [e.lat ?? e.center?.lat, e.lon ?? e.center?.lon])
        .filter(p => p[0]);
    } catch {
      O24.k = '';
      O24.fail = Date.now();
      return;
    } finally {
      clearTimeout(to);
    }
    if (S.h24) {
      compute();
      render();
    }
  }
  function compute() {
    const f = S.fuel;
    let rows = st.stations
      .filter(
        s => okStation(s) && s.dist <= S.rad + 1e-9 && s[f] && (!S.open || s.isOpen) && (!S.h24 || is24(s)) && amenOk(s)
      )
      .map(s => enrich(s));
    // Tschechien ohne eigenen Preis: nur der amtliche Höchstpreis, für alle gleich – darum nur die 3 nächsten zeigen
    const capIds = new Set(
      rows
        .filter(isCap)
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 3)
        .map(r => r.id)
    );
    rows = rows.filter(r => !isCap(r) || capIds.has(r.id));
    if (S.noCap) rows = rows.filter(r => !isCap(r));
    if (S.onlyLike && Object.keys(S.likeB).length) rows = rows.filter(r => S.likeB[bk(r)]);
    if (S.belowAvg && rows.length > 2) {
      const av = rows.reduce((a, r) => a + r.p, 0) / rows.length;
      rows = rows.filter(r => r.p < av - 1e-9);
    }
    // Vergleichsbasis möglichst eine Tankstelle mit echtem Preis
    const real = rows.filter(r => !isCap(r));
    const ref = (real.length ? real : rows).reduce((a, b) => (!a || b.one < a.one ? b : a), null);
    rows = rows.map(r => enrich(r, ref));
    const by = {
      price: (a, b) => (Math.abs(a.p - b.p) > 1e-9 ? a.p - b.p : 0) || (b.save || 0) - (a.save || 0) || a.one - b.one,
      dist: (a, b) => a.one - b.one,
      value: (a, b) => b.save - a.save || a.dist - b.dist,
      name: (a, b) => title(a).localeCompare(title(b), 'de') || a.dist - b.dist,
    };
    rows.sort(by[S.sort] || by.price);
    if (S.favTop) rows.sort((a, b) => !!S.favs[b.id] - !!S.favs[a.id]);
    st.rows = rows;
    st.ref = ref && rows.find(r => r.isRef);
    st.cheap = rows.length ? Math.min(...rows.map(r => r.p)) : null;
    const okBest = b => b.save > Math.max(0.005, S.minSave || 0) && (!S.maxDet || b.det <= S.maxDet);
    // Nie eine Tankstelle empfehlen, die zu ist, bevor man ankommt
    st.best = rows.reduce((a, b) => (okBest(b) && closeRisk(b)?.k !== 'late' && (!a || b.save > a.save) ? b : a), null);
    const bl = rows.reduce((a, b) => (okBest(b) && (!a || b.save > a.save) ? b : a), null);
    st.bestLate = bl && bl !== st.best && closeRisk(bl)?.k === 'late' ? bl : null;
    st.goal = S.alarm?.on && S.alarm[S.fuel] ? S.alarm[S.fuel] : null;
    st.hits = st.goal ? rows.filter(r => r.p <= st.goal + 1e-9).sort((a, b) => a.p - b.p || a.dist - b.dist) : [];
  }
  // Alle Favoriten mit aktuellen Preisen (im Umkreis oder einzeln geladen)
  // Letzter gespeicherter Preis einer Tankstelle für die gewählte Sorte
  function lastPrice(id) {
    const a = HIST.st[id] || [];
    for (let i = a.length - 1; i >= 0; i--) {
      const v = a[i][FI[S.fuel]];
      if (v) return { v, t: a[i][0] };
    }
    return null;
  }
  const missTxt = r => (r.closed ? 'gerade geschlossen' : st.demo ? 'nicht im Beispiel' : 'kein Preis gemeldet');
  const lastTxt = r =>
    r.last
      ? `zuletzt ${new Date(r.last.t).toDateString() === new Date().toDateString() ? 'heute' : new Date(r.last.t).toLocaleDateString(LOC, { weekday: 'short' })} ${time(r.last.t)}`
      : '';
  const missPrice = r => (r.last ? `<span class="lastp">${price(r.last.v)}</span>` : '–');
  function favRows() {
    const all = [...st.stations, ...favOutside()];
    return Object.values(S.favs)
      .map(f => {
        const s = all.find(x => x.id === f.id);
        if (s && s[S.fuel]) return enrich(s, st.ref);
        // Kein aktueller Preis – meist weil die Tankstelle gerade zu hat: zuletzt bekannten Preis zeigen
        const fp = st.favPrices[f.id],
          closed = s ? s.isOpen === false : fp ? fp.isOpen === false : false;
        return {
          ...f,
          ...(s || {}),
          missing: true,
          closed,
          last: lastPrice(f.id),
          dist: S.pos ? hav(S.pos.lat, S.pos.lng, f.lat, f.lng) : 0,
        };
      })
      .sort((a, b) => a.missing - b.missing || (a.p || 9) - (b.p || 9));
  }
  function findRow(id) {
    id = String(id);
    return st.rows.find(x => String(x.id) === id) || favRows().find(x => String(x.id) === id && !x.missing);
  }

  /* ---------- Tank-Tipp ---------- */
  function advice() {
    const now = new Date(),
      hr = now.getHours(),
      reg = regime(now),
      own = ownPattern();
    const L = own ? own.L : PATTERN[reg];
    const known = L.filter(x => x != null).sort((a, b) => a - b);
    const thr = known[Math.min(3, known.length - 1)];
    const cheap = h => L[h] != null && L[h] <= thr + 1e-9;
    // nächstes günstiges Zeitfenster
    let k = 0;
    while (k < 48 && !cheap((hr + k) % 24)) k++;
    let e = k;
    while (e < k + 24 && cheap((hr + e) % 24)) e++;
    const sH = (hr + k) % 24,
      eH = (hr + e) % 24,
      tomorrow = hr + k >= 24;
    const win =
      k === 0
        ? eH
          ? `bis ${eH} Uhr`
          : 'bis Mitternacht'
        : `${tomorrow ? 'morgen' : sH >= 18 ? 'heute Abend' : 'heute'} ${sH}–${eH || 24} Uhr`;
    const lv = L[hr] ?? 0.5;
    let state = cheap(hr) ? 'go' : lv >= 0.6 ? 'wait' : 'mid';
    let head = { go: 'Jetzt tanken', wait: 'Besser warten', mid: 'Später günstiger' }[state];
    const chip =
      k === 0
        ? eH
          ? `bis ${eH} Uhr`
          : 'bis 24 Uhr'
        : +sH === 0
          ? 'ab Mitternacht'
          : `${tomorrow ? 'morgen ' : ''}ab ${sH} Uhr`;
    let text;
    if (own)
      text = {
        go: `Deine Daten zeigen: Gerade ist die günstigste Zeit des Tages – <strong>${win}</strong>.`,
        wait: `Gerade ist es bei dir eher teuer. Günstiger wird’s <strong>${win}</strong>.`,
        mid: `Geht schon – am günstigsten war es bei dir bisher <strong>${win}</strong>.`,
      }[state];
    else if (reg === 'r12') {
      const noon = new Date(now);
      noon.setHours(12, 0, 0, 0);
      if (state === 'go')
        text = `Kurz vor 12 ist Sprit am günstigsten. Ab 12 Uhr darf der Preis wieder steigen – du hast noch <strong>${dur(noon - now)}</strong>.`;
      else if (state === 'wait')
        text =
          hr >= 12 && hr < 17
            ? `Um 12 Uhr ging der Preis nach oben. Bis morgen früh sinkt er wieder – am günstigsten <strong>${win}</strong>.`
            : `Der Preis sinkt seit Mittag, ist aber noch hoch. Am günstigsten wird’s <strong>${win}</strong>.`;
      else
        text =
          hr < 12
            ? `Der Preis sinkt noch – am günstigsten <strong>${win}</strong>. Spätestens vor 12 Uhr tanken.`
            : `Der Preis sinkt seit Mittag. Wenn’s nicht eilt: <strong>${win}</strong> ist es am günstigsten.`;
    } else {
      if (state === 'go')
        text = `Abends ist Sprit meist am günstigsten – gerade passt es gut, <strong>${win}</strong>.`;
      else if (state === 'wait')
        text =
          hr >= 4 && hr < 12
            ? `Morgens ist Sprit meist am teuersten. Günstiger wird’s <strong>${win}</strong>.`
            : `Nachts ist Sprit meist teurer. Günstiger wird’s <strong>${win}</strong>.`;
      else text = `Geht schon – am günstigsten ist es meist <strong>${win}</strong>.`;
    }
    // Wochenvergleich aus eigenen Daten
    let week = '',
      weekT = '',
      weekK = '';
    const pts = areaSeries().filter(p => p.t > Date.now() - 7 * DAY);
    if (!st.demo && st.cheap && pts.length >= 4 && pts[pts.length - 1].t - pts[0].t > DAY) {
      const lo = Math.min(...pts.map(p => p.v)),
        hi = Math.max(...pts.map(p => p.v)),
        avg = pts.reduce((s, p) => s + p.v, 0) / pts.length;
      const d = Math.round((st.cheap - avg) * 100);
      if (st.cheap <= lo + 0.005) {
        state = 'go';
        head = 'Jetzt tanken – Wochentief';
      }
      week =
        st.cheap <= lo + 0.005
          ? `📉 So günstig wie seit 7 Tagen nicht – der beste Preis in deiner Nähe ist gerade ganz unten.`
          : st.cheap >= hi - 0.005 && hi - lo > 0.03
            ? `📈 Gerade eher teuer: Der beste Preis in deiner Nähe liegt am oberen Ende der letzten 7 Tage.`
            : d === 0
              ? '↔️ Der beste Preis in deiner Nähe liegt genau auf deinem 7-Tage-Schnitt.'
              : `${d < 0 ? '📉' : '📈'} Der beste Preis in deiner Nähe liegt ${Math.abs(d)} ct ${d < 0 ? 'unter' : 'über'} deinem 7-Tage-Schnitt.`;
      // Kurzform für die Karte
      [weekT, weekK] =
        st.cheap <= lo + 0.005
          ? ['So günstig wie seit 7 Tagen nicht', 'dn']
          : st.cheap >= hi - 0.005 && hi - lo > 0.03
            ? ['Teuer für diese Woche', 'up']
            : d === 0
              ? ['Genau im 7-Tage-Schnitt', 'eq']
              : [`${Math.abs(d)} ct ${d < 0 ? 'unter' : 'über'} dem 7-Tage-Schnitt`, d < 0 ? 'dn' : 'up'];
    }
    let goal = '';
    if (st.hits && st.hits.length) {
      const h = st.hits[0];
      state = 'go';
      head = 'Jetzt tanken – Zielpreis erreicht';
      goal =
        `${title(h)} (${km(h.dist)}) hat ${FUEL[S.fuel]} für ${f3.format(h.p)} € – dein Ziel war ${f3.format(st.goal)} €.` +
        (st.hits.length > 1
          ? ` ${st.hits.length - 1} weitere Tankstelle${st.hits.length > 2 ? 'n' : ''} ebenfalls.`
          : '');
    }
    let extra = '',
      extraT = '';
    if (now >= new Date(2026, 11, 1) && now < new Date(2027, 0, 1)) {
      const left = Math.ceil((new Date(2027, 0, 1) - now) / DAY);
      extraT = left === 1 ? 'Heute letzter Tag mit Tankrabatt' : `Tankrabatt endet in ${left} Tagen`;
      extra = `Ab 1. Januar wird Sprit voraussichtlich knapp 17 ct/l teurer – bei ${f0.format(S.liters)} l rund ${eur(0.17 * S.liters)} pro Tankfüllung. Auch die 12-Uhr-Regel fällt weg. Vor Silvester volltanken lohnt sich.`;
    }
    const src = own
      ? `Basis: ${own.n} Preise aus ${own.days} Tagen in deiner Gegend.`
      : reg === 'r12'
        ? 'Basis: 12-Uhr-Regel und ADAC – bald deine eigenen Daten.'
        : 'Basis: typischer Tagesverlauf laut ADAC – bald deine eigenen Daten.';
    const srcS = own
      ? `${own.n} Preise · ${own.days} ${own.days === 1 ? 'Tag' : 'Tage'}`
      : reg === 'r12'
        ? '12-Uhr-Regel & ADAC'
        : 'Tagesverlauf laut ADAC';
    const extraS = extra
      ? EN
        ? `From 1 January about 17 ct/l more – filling up before New Year saves ≈ ${eur(0.17 * S.liters)}`
        : `Ab 1. Januar rund 17 ct/l teurer – vor Silvester volltanken spart ≈ ${eur(0.17 * S.liters)}`
      : '';
    return {
      state,
      head,
      text,
      week,
      weekT,
      weekK,
      extra,
      extraT,
      extraS,
      goal,
      src,
      srcS,
      L,
      hr,
      now,
      win,
      chip,
      k,
      e,
      nowCheap: k === 0,
    };
  }
  const ICONS = {
    go: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17 19 7"/></svg>',
    mid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    wait: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 2"/></svg>',
  };
  const TINSVG = {
    dn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m3 7 6 6 4-4 8 8M21 11v6h-6"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m3 17 6-6 4 4 8-8M21 13V7h-6"/></svg>',
    eq: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 9h14M5 15h14"/></svg>',
    rb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/></svg>',
  };
  function tipBars(a, cls) {
    const L = a.L,
      k = L.filter(x => x != null),
      lo = Math.min(...k),
      hi = Math.max(...k),
      n = v => (hi - lo > 1e-6 ? (v - lo) / (hi - lo) : 0.5);
    return `<div class="tbars ${cls}" aria-hidden="true">${L.map((l, h) => (l == null ? '<i class="na"></i>' : `<i class="${h === a.hr ? 'cur' : ''}" style="--h:${(0.22 + 0.78 * n(l)).toFixed(2)};--l:${n(l).toFixed(2)}"></i>`)).join('')}</div>`;
  }
  function renderTip() {
    const a = advice();
    const [h1, tag] = a.head.split(' – ');
    // „Jetzt tanken“ wegen Wochentief, obwohl die übliche günstige Zeit erst später kommt: dann nur das Wochentief nennen
    const sub =
      a.state === 'go'
        ? a.nowCheap
          ? tag
            ? `${tag} · günstig ${a.chip}`
            : `Günstig ${a.chip}`
          : 'Günstigster Preis der Woche'
        : `Am günstigsten ${a.chip}`;
    const el = $('tip');
    el.className =
      'card g tip ' +
      a.state +
      (S.tipOpen ? '' : ' shut') +
      (el.parentElement?.closest('#tCtl') ? ' joined' : '') +
      (S.tab && S.tab !== 'start' ? ' offtab' : '');
    $('tip').innerHTML =
      `<button type="button" class="th2" id="tipT" aria-expanded="${!!S.tipOpen}"><div class="ic">${ICONS[a.state]}</div><div class="tt2"><span>Tank-Tipp · ${time(a.now)}</span><b>${esc(h1)}</b><em>${esc(sub)}</em></div><i class="tchev" aria-hidden="true"></i></button>
    <p class="ttx">${a.text}</p>
    <div class="tchart">${tipBars(a, 'big')}
    <div class="dayl"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div></div>
    ${
      a.weekT || a.extraT
        ? `<div class="tinfo">${a.weekT ? `<div class="tin ${a.weekK}"><i>${TINSVG[a.weekK]}</i><span><b>${esc(a.weekT)}</b><small>Bester Preis in deiner Nähe</small></span></div>` : ''}${a.extraT ? `<div class="tin rb"><i>${TINSVG.rb}</i><span><b>${esc(a.extraT)}</b><small>${esc(a.extraS)}</small></span></div>` : ''}</div>`
        : ''
    }
    ${a.nowCheap ? '' : `<button type="button" class="tcal" id="tipCal"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4M12 13v4M10 15h4"/></svg><span><b>${EN ? 'Remind me' : 'Erinnern, wenn’s günstig wird'}</b><small>${EN ? 'Calendar' : 'Termin im Kalender'} · ${esc(a.chip)}</small></span><i class="chev" aria-hidden="true"></i></button>`}
    <div class="tfoot"><span><i class="g"></i>günstig</span><span><i class="o"></i>teuer</span><span class="tsrc">${esc(a.srcS)}</span></div>`;
  }

  /* ---------- Diagramm ---------- */
  const charts = new Map();
  function chart(el, pts, days, opt = {}) {
    el.innerHTML = '<svg aria-hidden="true"></svg><div class="tt"></div>';
    const svg = el.firstChild,
      tt = el.lastChild;
    const to = Date.now(),
      from = to - days * DAY;
    // Stufenlinie: letzter Wert vor dem Zeitraum gilt am Anfang weiter
    const before = pts.filter(p => p.t <= from).pop();
    let P = pts.filter(p => p.t > from);
    if (before) P = [{ t: from, v: before.v }, ...P];
    const end = opt.end ? Math.min(to, opt.end) : to;
    const draw = () => {
      const W = el.clientWidth || 300,
        Ht = 160,
        l = 2,
        r = 40,
        t = 16,
        b = 24;
      if (!P.length) return;
      let lo = Math.min(...P.map(p => p.v)),
        hi = Math.max(...P.map(p => p.v));
      if (hi - lo < 0.04) {
        const m = (hi + lo) / 2;
        lo = m - 0.02;
        hi = m + 0.02;
      }
      const step = hi - lo > 0.2 ? 0.1 : hi - lo > 0.08 ? 0.05 : 0.02;
      lo = Math.floor(lo / step) * step;
      hi = Math.ceil(hi / step) * step;
      const X = tm => l + ((tm - from) / (to - from)) * (W - l - r),
        Y = v => t + ((hi - v) / (hi - lo)) * (Ht - t - b);
      let d = `M${X(P[0].t)},${Y(P[0].v)}`;
      for (let i = 1; i < P.length; i++) d += `H${X(P[i].t)}V${Y(P[i].v)}`;
      d += `H${X(end)}`;
      const area = `${d}V${Ht - b}H${X(P[0].t)}Z`;
      let g = '';
      const gid = 'cg' + Math.random().toString(36).slice(2, 7);
      for (let v = lo; v <= hi + 1e-9; v += step)
        g += `<line class="gl" x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ax" x="${W - r + 8}" y="${Y(v) + 4}">${f2.format(v)}</text>`;
      // X-Achse: Tage bzw. Stunden; gestrichelt = 12 Uhr
      const d0 = new Date(from);
      d0.setHours(0, 0, 0, 0);
      for (let tm = +d0; tm <= to; tm += days > 1 ? DAY : 6 * H) {
        if (tm < from) continue;
        const x = X(tm),
          lbl = days > 1 ? wd(tm) : new Date(tm).getHours() + ' Uhr';
        const xm = days > 1 ? X(Math.min(to, tm + DAY / 2)) : x;
        if (xm < W - r - 4)
          g += `<text class="ax xl" x="${xm}" y="${Ht - 4}" text-anchor="${days > 1 ? 'middle' : 'start'}">${lbl}</text>`;
      }
      const lp = P[P.length - 1];
      const mn = P.filter(p => p.t >= from).reduce((a, p) => (!a || p.v < a.v ? p : a), null);
      const mnM =
        mn && P.length > 2 && hi - lo > 0.001
          ? `<circle class="mn" r="4.5" cx="${Math.max(l + 5, X(mn.t))}" cy="${Y(mn.v)}"/>`
          : '';
      svg.setAttribute('viewBox', `0 0 ${W} ${Ht}`);
      svg.innerHTML = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--accent);stop-opacity:.42"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></linearGradient></defs>${g}<path class="ar" d="${area}" style="fill:url(#${gid})"/><path class="ln" d="${d}" pathLength="1"/>${mnM}<circle class="pg" r="9" cx="${X(end)}" cy="${Y(lp.v)}"/><circle class="pt" r="5" cx="${X(end)}" cy="${Y(lp.v)}"/><line class="cx" y1="${t}" y2="${Ht - b}" visibility="hidden"/><circle class="cxd" r="5" visibility="hidden"/>`;
      const cxd = svg.lastChild;
      const cx = cxd.previousSibling;
      const at = tm => {
        let v = null;
        for (const p of P) {
          if (p.t <= tm) v = p.v;
          else break;
        }
        return v;
      };
      const move = e => {
        const rect = svg.getBoundingClientRect(),
          x = Math.max(l, Math.min(X(end), e.clientX - rect.left));
        const tm = from + ((x - l) / (W - l - r)) * (to - from),
          v = at(tm);
        if (v == null) {
          hide();
          return;
        }
        cx.setAttribute('x1', x);
        cx.setAttribute('x2', x);
        cx.setAttribute('visibility', 'visible');
        cxd.setAttribute('cx', x);
        cxd.setAttribute('cy', Y(v));
        cxd.setAttribute('visibility', 'visible');
        tt.style.display = 'block';
        tt.style.left = Math.max(60, Math.min(W - 60, x)) + 'px';
        tt.innerHTML = `${wd(tm)} ${time(tm)} · <b>${price(v)}</b>`;
      };
      const hide = () => {
        cx.setAttribute('visibility', 'hidden');
        cxd.setAttribute('visibility', 'hidden');
        tt.style.display = 'none';
      };
      svg.onpointermove = move;
      svg.onpointerdown = move;
      svg.onpointerleave = hide;
      svg.onpointerup = e => {
        if (e.pointerType !== 'mouse') hide();
      };
    };
    draw();
    charts.get(el)?.disconnect();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    charts.set(el, ro);
    const vals = P.filter(p => p.t >= from).map(p => p.v);
    return vals.length ? { lo: Math.min(...vals), hi: Math.max(...vals), cur: lp(P) } : null;
  }
  const lp = P => P[P.length - 1].v;

  function flowHTML(pts, days, what) {
    const n = pts.filter(p => p.t > Date.now() - days * DAY).length;
    if (pts.length < 2 || (n < 1 && !pts.some(p => p.t <= Date.now() - days * DAY))) {
      return `<div class="chempty">${st.demo || !apiKey() ? 'Mit API-Key entsteht hier dein echter Preisverlauf.' : `Entsteht automatisch – bei jedem Öffnen merkt sich Tankradar die Preise${what ? ' ' + what : ''}.`}${pts.length === 1 ? `<br>Bisher: ${price(pts[0].v)} um ${time(pts[0].t)} Uhr.` : ''}</div>`;
    }
    return (
      '<div class="chw"></div><div class="chs"></div>' +
      (st.demo ? '<p class="sim">Simulierte Beispieldaten – mit API-Key siehst du deinen echten Verlauf.</p>' : '')
    );
  }
  function fillFlow(box, pts, days, opt) {
    const w = box.querySelector('.chw');
    if (!w) return;
    const s = chart(w, pts, days, opt);
    if (s)
      box.querySelector('.chs').innerHTML =
        `<div class="c-lo"><small>Tief</small><b>${price(s.lo)}</b></div><div class="c-hi"><small>Hoch</small><b>${price(s.hi)}</b></div><div class="c-now"><small>Jetzt</small><b>${price(s.cur)}</b></div>`;
  }
  /* ---------- Darstellung ---------- */
  function renderLoc() {
    $('locLbl').textContent =
      st.locating && !(S.pos && S.pos.gps && st.geoOk)
        ? 'Standort wird gesucht…'
        : S.pos
          ? S.pos.label +
            (S.pos.gps && !st.geoOk && S.gpsAt && Date.now() - S.gpsAt > 5 * 60e3 ? ` · ${agoTxt(S.gpsAt)}` : '')
          : 'Kein Standort';
    // Der Ort steht in der Suchleiste: „Dein Standort“ bei GPS, „Gewählter Ort“ nach einer Suche
    $('locK').textContent = S.pos && !S.pos.gps && !st.locating ? 'Gewählter Ort' : 'Dein Standort';
    $('loc').classList.toggle('none', !S.pos && !st.locating);
    const live = !!(S.pos && S.pos.gps && watchId != null);
    $('locLive').hidden = !live;
    $('loc').classList.toggle('live', live);
    $('btnLoc').classList.toggle('busy', st.locating);
    // Standort-Zeile unter dem Titel
    if ($('locLn')) {
      $('locLn').textContent = $('locLbl').textContent;
      $('locLv').hidden = !live;
      $('locLine').classList.toggle('busy', !!st.locating);
    }
  }
  function setSeg(el, v) {
    const b = [...el.querySelectorAll('button')],
      i = Math.max(
        0,
        b.findIndex(x => x.dataset.v === v)
      );
    el.style.setProperty('--i', i);
    b.forEach((x, j) => x.setAttribute('aria-pressed', j === i));
  }
  function renderControls() {
    setSeg($('fuelSeg'), S.fuel);
    setSeg($('sortSeg'), S.sort);
    $('rad').value = S.rad;
    $('rad').style.setProperty('--p', ((S.rad - 1) / 49) * 100 + '%');
    $('radOut').textContent = S.rad + ' km';
    $('open').checked = S.open;
    $('h24').checked = !!S.h24;
    const nh =
        Object.keys(S.hideB).length +
        Object.keys(S.hideS || {}).length +
        (S.noBAB ? 1 : 0) +
        (S.belowAvg ? 1 : 0) +
        (S.noCap ? 1 : 0) +
        (S.onlyLike ? 1 : 0) +
        (S.amen || []).length,
      nl = Object.keys(S.likeB).length;
    $('brSum').textContent = nh || nl ? String(nh + nl) : '';
    $('brSum').hidden = !(nh || nl);
    $('btnBrands').classList.toggle('on', !!(nh || nl));
  }
  // Preis-Pfeil in der Liste: Preis jetzt gegenüber dem Preis, der heute um 0 Uhr galt
  // (fehlt der, gegenüber dem ersten Preis von heute). Ergebnis in Cent, 0 = unverändert.
  function dayTrend(r) {
    if (r.cz || r.missing || !r.p) return 0;
    const today = new Date().setHours(0, 0, 0, 0);
    let base = null;
    for (const p of stationSeries(r)) {
      if (p.t <= today) base = p.v;
      else {
        if (base == null) base = p.v;
        break;
      }
    }
    return base ? Math.round((r.p + (r.dc || 0) - base) * 100) : 0;
  }
  function trendArrow(r) {
    const d = dayTrend(r);
    if (!d) return '';
    const up = d > 0,
      txt = `seit heute früh ${up ? '+' : '−'}${Math.abs(d)} ct`;
    return `<i class="pda ${up ? 'up' : 'dn'}" role="img" aria-label="${txt}" title="${txt}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${up ? 'M12 19V5M6 11l6-6 6 6' : 'M12 5v14M6 13l6 6 6-6'}"/></svg></i>`;
  }

  function trend(r) {
    if (r.cz) return '';
    if (st.demo && !r.at) {
      const s = stationSeries(r);
      if (s.length < 2) return '';
      const d = Math.round((s[s.length - 1].v - s[s.length - 2].v) * 100);
      return d ? `<span class="tr ${d > 0 ? 'up' : 'dn'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d)} ct</span>` : '';
    }
    const a = (HIST.st[r.id] || []).map(e => e[FI[S.fuel]]).filter(Boolean);
    for (let i = a.length - 2; i >= 0; i--)
      if (a[i] !== a[a.length - 1]) {
        const d = Math.round((a[a.length - 1] - a[i]) * 100);
        return `<span class="tr ${d > 0 ? 'up' : 'dn'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d)} ct</span>`;
      }
    return '';
  }
  /* ---------- Kachel-Ansicht der Startseite ---------- */
  // Lade-Skelette: Platzhalter in der Form der echten Karten, mit Schimmer
  const SKHERO = `<div class="skh" aria-label="Tankstellen werden gesucht …" role="status"><div class="skt"><i class="sk"></i><i class="sk"></i></div>
  <div class="skn"><i class="sk sklg"></i><div><i class="sk" style="width:58%;height:20px"></i><i class="sk" style="width:38%"></i></div></div>
  <div class="skp"><div><i class="sk" style="width:28%;height:11px"></i><i class="sk" style="width:62%;height:44px;border-radius:12px"></i><i class="sk" style="width:40%;height:24px;border-radius:12px"></i></div><i class="sk skgo"></i></div>
  <div class="ski"><i class="sk" style="width:36px;height:36px;border-radius:11px;flex:none"></i><div style="flex:1"><i class="sk" style="width:64%"></i><i class="sk" style="width:84%;height:10px"></i></div></div></div>`;
  const SKROW = `<li class="skr g" aria-hidden="true"><i class="sk sklg"></i><div class="skm"><i class="sk" style="width:54%;height:16px"></i><i class="sk" style="width:78%"></i><i class="sk" style="width:36%"></i></div><div class="skv"><i class="sk" style="width:72px;height:26px;border-radius:10px"></i><i class="sk" style="width:52px;height:18px;border-radius:9px"></i></div></li>`;
  function renderTiles() {
    const el = $('tiles'),
      on = !!S.tiles && (!S.tab || S.tab === 'start') && !!S.pos;
    document.documentElement.classList.toggle('tilemode', on);
    if (!on) {
      el.hidden = true;
      return;
    }
    const T = [];
    try {
      const a = advice(),
        [h1] = a.head.split(' – ');
      T.push(
        `<button type="button" class="tl tl-tip ${a.state}" data-t="tip"><span class="tlk">Tank-Tipp</span><i class="tli">${ICONS[a.state]}</i><b>${esc(h1)}</b><small>${a.state === 'go' ? 'günstig ' : 'günstiger '}${esc(a.chip)}</small></button>`
      );
    } catch {}
    const v = levelNow(),
      R = rangeKm(),
      col = v == null ? '#8e8e93' : v < 0.2 ? '#ff3b30' : v < 0.4 ? '#ff9500' : '#34c759',
      C = 2 * Math.PI * 22;
    T.push(
      `<button type="button" class="tl tl-lvl" data-t="lvl" style="--c:${col}"><span class="tlk">Tankstand</span><svg class="tlr" viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="22"/><circle cx="27" cy="27" r="22" class="f" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - (v ?? 0))}"/></svg><b>${v == null ? '–' : Math.round(v * 100) + ' %'}</b><small>${R != null ? `≈ ${f0.format(R)} km` : 'Zum Eintragen antippen'}</small></button>`
    );
    const fl = S.fills || [],
      tot = fl.reduce((a, x) => a + fillSave(x), 0);
    T.push(
      `<button type="button" class="tl tl-sav" data-t="sav"><span class="tlk">Ersparnis</span>${goalRing(46)}<b class="${tot >= 0 ? 'gd' : 'bd'}">${eur(Math.abs(tot))}</b><small>${fl.length ? `${fl.length}× getankt` : 'noch nichts getankt'}</small></button>`
    );
    const fr = favRows().filter(r => !r.missing),
      fc = fr.length ? fr.reduce((a, r) => (r.p < a.p ? r : a)) : null;
    T.push(
      `<button type="button" class="tl tl-fav" data-t="fav"><span class="tlk">Favoriten</span><i class="tli">${starSVG(true)}</i><b>${fc ? price(fc.p) : Object.keys(S.favs).length || '–'}</b><small>${fc ? esc(tname(fc)) : Object.keys(S.favs).length ? 'gespeichert' : 'noch keine'}</small></button>`
    );
    const html = T.join('');
    if (el._h !== html) {
      el.innerHTML = html;
      el._h = html;
    }
    el.hidden = false;
    if (!el._on) {
      el._on = 1;
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-t]');
        if (!b) return;
        const k = b.dataset.t;
        if (k === 'tip') showSettings('tipp');
        else if (k === 'sav') showFills();
        else if (k === 'fav') setTab('favs');
        else if (k === 'lvl') showLvl();
      });
    }
  }
  function showLvl() {
    sheet.dataset.mode = 'lvl';
    openSheet(
      `<h2>Tankstand</h2><p class="lead">Wie voll ist dein Tank gerade?</p><div class="card g lvl lvsheet" id="lvlSh">${levelHTML('lvlSeg3')}</div>`,
      'Tankstand'
    );
    $('lvlSh').addEventListener('click', e => {
      const b = e.target.closest('#lvlSeg3 [data-v]');
      if (b) {
        setLevel(+b.dataset.v);
        lvlPaint($('lvlSh'), 'lvlSeg3');
      }
      if (e.target.closest('#lvCar')) {
        /* Auto wechseln */
      }
    });
  }
  function renderFavs() {
    const all = favRows(),
      list = S.hideNoP ? all.filter(r => !r.missing) : all;
    $('favWrap').hidden = !list.length;
    if (!list.length) return;
    $('favInfo').textContent = `${all.length} gespeichert`;
    $('favs').innerHTML = list
      .map(
        r => `<button type="button" class="fav g" data-id="${esc(r.id)}" ${r.missing ? 'data-missing="1"' : ''}>
    ${logo(title(r))}<div class="nm">${esc(title(r))}</div><div class="ad">${esc(placeOf(r) || r.street || '')} · ${wkm(r)}</div>
    <div class="pr">${r.missing ? missPrice(r) : price(r.p)}</div>${r.missing ? `<span class="ad ms ${r.closed ? 'cl' : ''}">${missTxt(r)}${r.last ? `<br><span style="font-weight:500;opacity:.8">${lastTxt(r)}</span>` : ''}</span>` : trend(r)}${r.missing ? '' : `<span class="ad oh3">${ohSpan(r).replace('· ', '')}</span>`}</button>`
      )
      .join('');
  }

  /* ---------- Tankstand & Reichweite ---------- */
  const LV = [
    ['Reserve', 0.08],
    ['¼', 0.25],
    ['½', 0.5],
    ['¾', 0.75],
    ['Voll', 1],
  ];
  const levelNow = () => (S.level && Date.now() - S.level.t < 7 * DAY ? Math.max(0, Math.min(1, S.level.v)) : null);
  const rangeKm = () => {
    const v = levelNow();
    return v == null ? null : ((v * S.tank) / S.cons) * 100;
  };
  function setLevel(v) {
    S.level = { v, t: Date.now() };
    save();
    compute();
    render();
    lvlSetRender();
    drvPrev();
    if ($('lvlSh')) lvlPaint($('lvlSh'), 'lvlSeg3');
    haptic('ok');
    toast(`Reichweite ≈ ${f0.format(rangeKm())} km`);
  }
  function renderLevel() {
    lvlPaint($('lvl'), 'lvlSeg');
  }
  function lvlSetRender() {
    const el = $('lvlSet');
    if (el) lvlPaint(el, 'lvlSeg2');
  }
  const lvlCol = v => (v == null ? '#8e8e93' : v < 0.2 ? '#ff453a' : v < 0.4 ? '#ff9f0a' : '#34c759');
  // Tankstand neu zeichnen – der Regler bleibt stehen und gleitet weich zum neuen Stand
  function lvlPaint(el, id) {
    if (!el) return;
    const html = levelHTML(id);
    if (el._h === html) return;
    el._h = html;
    const old = el.querySelector('.lvtr');
    if (!old) {
      el.innerHTML = html;
      const g = el.querySelector('.lvtr');
      if (g && motionOK()) {
        g.classList.add('intro');
        setTimeout(() => g.classList.remove('intro'), 1100);
      }
      return;
    }
    const t = document.createElement('div');
    t.innerHTML = html;
    const nt = t.querySelector('.lvtr');
    old.className = nt.className;
    old.style.cssText = nt.style.cssText;
    old.setAttribute('aria-valuenow', nt.getAttribute('aria-valuenow'));
    old.setAttribute('aria-valuetext', nt.getAttribute('aria-valuetext'));
    const keep = new Set([old.closest('.lvgw')]);
    [...el.children].forEach(c => {
      if (!keep.has(c)) c.remove();
    });
    const w = old.closest('.lvgw'),
      nw = nt.closest('.lvgw');
    // Kopf vor den Regler, alles andere dahinter
    [...t.children].forEach(c => {
      if (c === nw) return;
      if (c.classList.contains('lvh')) w.before(c);
      else el.appendChild(c);
    });
    w.querySelectorAll('.lvtk').forEach((b, i) => {
      const n = nw.querySelectorAll('.lvtk')[i];
      if (n) {
        b.className = n.className;
        b.setAttribute('aria-pressed', n.getAttribute('aria-pressed'));
      }
    });
  }
  function levelHTML(id) {
    const v = levelNow(),
      R = rangeKm(),
      col = lvlCol(v),
      warnKm = S.warnKm || 80,
      low = v != null && R < warnKm;
    const near = v == null ? -1 : LV.reduce((a, b, i) => (Math.abs(b[1] - v) < Math.abs(LV[a][1] - v) ? i : a), 0);
    const ticks = LV.map(
      ([l, x], i) =>
        `<button type="button" class="lvtk${i === near ? ' cur' : ''}" data-v="${x}" aria-pressed="${i === near}" aria-label="Tank ${l}" style="--x:${x === 0.08 ? 0 : x}">${l}</button>`
    ).join('');
    const pct = v == null ? 0 : Math.round(v * 100);
    const gauge = `<div class="lvgw" id="${id}"><div class="lvtr${low ? ' low' : ''}${v == null ? ' none' : ''}" role="slider" tabindex="0" aria-label="Tankstand" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-valuetext="${pct} %" style="--v:${v ?? 0};--c:${col}"><i class="lvfl"></i><i class="lvkn"></i><span class="lvq" aria-hidden="true"><i></i><i></i><i></i></span></div><div class="lvtks">${ticks}</div></div>`;
    const head = `<div class="lvh"><i class="lvi" style="--c:${col}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14M3 20h12M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/><path d="M6.5 8h5"/></svg></i>
      <div class="lvt"><span>Tankstand${S.cars.length > 1 ? ` · <button type="button" class="lvcar" id="lvCar" style="--c:${carCol()}">${esc(carName())} ›</button>` : ''}</span><b>${v == null ? 'Wie voll ist dein Tank?' : `≈ ${f0.format(R)} km Reichweite`}</b></div>${v != null ? `<em class="lvp" style="color:${col}">${pct} %</em>` : ''}</div>`;
    if (v == null)
      return `${head}${gauge}<p class="lvs">Zieh den Regler oder tippe an, wie voll dein Tank ist – dann siehst du, wie weit du kommst und was Volltanken kostet.</p>`;
    // Was bringt mir das? Kosten fürs Volltanken, günstigste erreichbare Tankstelle, Tankstellen in Reichweite
    const L = Math.max(0, S.tank * (1 - v)),
      inR = st.rows.filter(r => r.one <= R - 5 && !r.missing),
      best = inR.length ? inR.reduce((a, b) => (b.p < a.p || (b.p === a.p && b.one < a.one) ? b : a)) : null,
      avg = st.avg;
    const cost = best ? L * best.p : avg ? L * avg : null,
      save = best && avg ? L * (avg - best.p) : 0;
    const age = Date.now() - S.level.t,
      ageT = age > DAY ? (age > 2 * DAY ? `vor ${Math.floor(age / DAY)} Tagen` : 'gestern') : '';
    const tile = (k, val, sub, cls = '') =>
      `<div class="lvx${cls}"><span>${k}</span><b>${val}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    const tiles = `<div class="lvxs">${tile('Im Tank', `${f0.format(v * S.tank)} l`, `von ${f0.format(S.tank)} l`)}${tile('Volltanken', cost != null && L >= 1 ? `≈ ${eur(cost)}` : '–', L >= 1 ? `${f0.format(L)} l${save > 0.3 ? `<br>spart ${eur(save)}` : ''}` : 'Tank ist voll')}${tile('Erreichbar', `${inR.length}`, inR.length === 1 ? 'Tankstelle' : 'Tankstellen')}</div>`;
    const go = best
      ? `<button type="button" class="lvgo${low ? ' warn' : ''}" data-id="${esc(best.id)}">${logo(title(best))}<span><small>${low ? 'Bald tanken – günstigste in Reichweite' : 'Günstigste in Reichweite'}</small><b>${esc(tname(best))}</b><em>${distTxt(best)}${best.cz ? '' : ''}</em></span><strong>${price(best.p)}</strong><svg class="lvar" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`
      : low
        ? `<p class="xnote" style="margin-top:12px"><b>Bald tanken!</b> Im Umkreis ist keine Tankstelle sicher erreichbar – vergrößere den Umkreis.</p>`
        : '';
    const foot = `<p class="lvs"><span>${f1.format(S.cons)} l/100 km</span>${S.autoL ? '<span>Tankmenge folgt dem Tankstand</span>' : ''}${ageT ? `<b class="lvold">${EN ? `set ${age > 2 * DAY ? `${Math.floor(age / DAY)} days ago` : 'yesterday'} – still right?` : `eingestellt ${ageT} – passt das noch?`}</b>` : ''}</p>`;
    return `${head}${gauge}${tiles}${go}${foot}`;
  }
  // Regler ziehen oder antippen (alle Tankstand-Regler: Startseite, Kachel-Blatt, Einstellungen)
  {
    let lv = null;
    const vAt = (tr, x) => {
      const q = tr.getBoundingClientRect();
      return Math.max(0, Math.min(1, (x - q.left) / q.width));
    };
    const show = (d, v) => {
      d.v = Math.round(v * 20) / 20;
      d.tr.style.setProperty('--v', d.v);
      d.tr.style.setProperty('--c', lvlCol(d.v));
      d.tr.classList.remove('none');
      const box = d.tr.closest('.lvgw')?.parentElement,
        p = box?.querySelector('.lvp');
      if (p) {
        p.textContent = `${Math.round(d.v * 100)} %`;
        p.style.color = lvlCol(d.v);
      }
      const b = box?.querySelector('.lvt b');
      if (b) b.textContent = `≈ ${f0.format(((d.v * S.tank) / S.cons) * 100)} km Reichweite`;
      box?.querySelector('.lvi')?.style.setProperty('--c', lvlCol(d.v));
      if (Math.round(d.v * 10) !== d.tick) {
        if (d.tick != null && navigator.vibrate && S.haptic !== false) navigator.vibrate(4);
        d.tick = Math.round(d.v * 10);
      }
    };
    document.addEventListener('pointerdown', e => {
      const tr = e.target.closest?.('.lvtr');
      if (!tr || e.button > 0) return;
      lv = { tr, id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false };
      try {
        tr.setPointerCapture(e.pointerId);
      } catch {}
      tr.classList.add('drag');
      show(lv, vAt(tr, e.clientX));
    });
    document.addEventListener('pointermove', e => {
      if (!lv || e.pointerId !== lv.id) return;
      lv.moved = true;
      show(lv, vAt(lv.tr, e.clientX));
    });
    document.addEventListener(
      'touchmove',
      e => {
        if (lv) e.preventDefault();
      },
      { passive: false }
    );
    const end = e => {
      if (!lv || (e.pointerId != null && e.pointerId !== lv.id)) return;
      const d = lv;
      lv = null;
      d.tr.classList.remove('drag');
      if (e.type === 'pointercancel') return renderLevel();
      setLevel(Math.max(0.02, d.v));
    };
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
    document.addEventListener('keydown', e => {
      const tr = e.target.closest?.('.lvtr');
      if (!tr || !/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
      e.preventDefault();
      const v = levelNow() ?? 0.5;
      setLevel(Math.max(0.02, Math.min(1, v + (/Right|Up/.test(e.key) ? 0.05 : -0.05))));
    });
    // „Günstigste in Reichweite“ öffnet die Tankstelle
    document.addEventListener('click', e => {
      const g = e.target.closest?.('.lvgo[data-id]');
      if (g) showDetail(g.dataset.id);
    });
  }

  /* ---------- Deine beste Tankzeit (aus eigenen Messungen) ---------- */
  const WD = WD7,
    WDL = WD7L;
  const ctTxt = d => `${(Math.round(Math.abs(d) * 1000) / 10).toLocaleString(LOC)} ct`;
  function renderWeek() {
    const el = $('weekR');
    if (S.cards.week === false || !S.pos) {
      el.hidden = true;
      return;
    }
    const now = Date.now(),
      k = FI[S.fuel] + 3;
    const pts = st.demo
      ? []
      : HIST.area
          .filter(a => a[k] > 0 && a[0] > now - 14 * DAY && hav(a[1], a[2], S.pos.lat, S.pos.lng) < 15)
          .map(a => ({ t: a[0], v: a[k] }));
    const cur = pts.filter(p => p.t > now - 7 * DAY),
      prev = pts.filter(p => p.t <= now - 7 * DAY);
    const days = new Set(cur.map(p => new Date(p.t).toDateString())).size;
    const avg = a => a.reduce((x, p) => x + p.v, 0) / a.length;
    const fl = S.fills || [],
      fw = fl.filter(x => x.t > now - 7 * DAY),
      sv = x => (x.avg - x.p) * x.l;
    const tot = fl.reduce((a, x) => a + sv(x), 0),
      totW = fw.reduce((a, x) => a + sv(x), 0);
    const fc = fcastBody();
    if (days < 2 && !fl.length && !fc) {
      el.hidden = true;
      return;
    }
    let body = '',
      wk = '';
    if (days >= 2) {
      const mn = cur.reduce((a, b) => (b.v < a.v ? b : a)),
        mx = cur.reduce((a, b) => (b.v > a.v ? b : a));
      const byD = {};
      for (const p of cur) {
        const d = new Date(p.t),
          key = d.toDateString();
        (byD[key] = byD[key] || { d, a: [] }).a.push(p.v);
      }
      const dd = Object.values(byD)
        .filter(x => x.a.length >= 1)
        .map(x => ({ d: x.d, v: x.a.reduce((s, v) => s + v, 0) / x.a.length }));
      const bd = dd.length >= 2 ? dd.reduce((a, b) => (b.v < a.v ? b : a)) : null;
      const tr = prev.length >= 5 ? avg(cur) - avg(prev) : null;
      const when = t => {
        const d = new Date(t);
        return `${WD[(d.getDay() + 6) % 7]} ${d.getHours()} Uhr`;
      };
      // Die letzten 7 Tage als Balken: Durchschnittspreis je Tag, auch Tage ohne Daten
      const spark = (() => {
        const t0 = new Date(now);
        t0.setHours(0, 0, 0, 0);
        const slots = [...Array(7)].map((_, i) => {
          const d = new Date(t0.getTime() - (6 - i) * DAY),
            a = byD[d.toDateString()]?.a || [];
          return { d, v: a.length ? a.reduce((x, y) => x + y, 0) / a.length : null, today: i === 6 };
        });
        const have = slots.filter(x => x.v != null);
        if (have.length < 2) return '';
        const lo = Math.min(...have.map(x => x.v)),
          hi = Math.max(...have.map(x => x.v)),
          sp = Math.max(0.001, hi - lo);
        return `<div class="wkb2"><div class="wkbr">${slots
          .map((x, i) => {
            const k = x.v == null ? 'no' : x.v === lo ? 'lo' : x.v === hi ? 'hi' : '';
            const day = x.today ? 'Heute' : WD[(x.d.getDay() + 6) % 7].slice(0, 2);
            return `<div class="${k}" style="--k:${i}">${x.v == null ? '<em>–</em><i></i>' : `<em>${f2.format(x.v)}</em><i style="--h:${Math.round(28 + ((x.v - lo) / sp) * 72)}%"></i>`}<span>${day}</span></div>`;
          })
          .join(
            ''
          )}</div><p class="wkbl"><span class="lo">günstigster Tag</span><span class="hi">teuerster Tag</span><span>Ø-Preis pro Tag</span></p></div>`;
      })();
      wk += `${spark}<div class="wk3">
      <div><span>Tiefstwert</span><b>${price(mn.v)}</b><small>${when(mn.t)}</small></div>
      <div><span>Höchstwert</span><b>${price(mx.v)}</b><small>${when(mx.t)}</small></div>
      <div><span>Vorwoche</span><b class="${tr == null ? '' : tr < -0.0005 ? 'gd' : tr > 0.0005 ? 'bd' : ''}">${tr == null ? '–' : (tr < 0 ? '−' : tr > 0 ? '+' : '±') + ctTxt(tr)}</b><small>${tr == null ? 'noch keine Daten' : tr < -0.0005 ? 'günstiger' : tr > 0.0005 ? 'teurer' : 'gleich'}</small></div>
    </div>
    <p class="wkt">${bd ? (bd.d.toDateString() === new Date(now).toDateString() ? 'Am günstigsten ist es <b>heute</b>. ' : `Am günstigsten war <b>${WDL[(bd.d.getDay() + 6) % 7]}</b>. `) : ''}Größter Unterschied: <b>${ctTxt(mx.v - mn.v)}</b> – bei ${f0.format(S.liters)} l sind das ${eur((mx.v - mn.v) * S.liters)}.</p>`;
    } else
      wk += `<p class="wkt">Noch zu wenig Preisdaten für diese Woche – öffne Tankradar ab und zu, dann füllt sich der Rückblick.</p>`;
    body += `<div class="wks"><div><span>Mit Tankradar gespart</span><b class="${tot >= 0 ? 'gd' : 'bd'}">${tot < 0 ? '−' : ''}${eur(Math.abs(tot))}</b><small>${fl.length ? `${fl.length}× getankt${fw.length ? ` · diese Woche ${eur(totW)}` : ''} · gegenüber dem Schnitt im Umkreis` : 'Tippe bei einer Tankstelle auf „Hier getankt“'}</small></div>${fl.length ? '<button type="button" class="pillbtn" id="fillsB">Verlauf</button>' : ''}</div>`;
    const RM = new Date().getDate() <= 7 ? monthStats(1) : null;
    if (RM && RM.fl.length)
      body += `<button type="button" class="wmr" id="mrB"><span>${ARI('#ff9f0a', '<path d="M12 3l2.5 5.5L20 9.3l-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.5-.8z"/>')}</span><div><b>${EN ? `Your ${RM.name} recap is here` : `Dein ${RM.name}-Rückblick ist da`}</b><small>${eur(Math.max(0, RM.sv))} gespart · ${RM.fl.length}× getankt</small></div><i class="chev" aria-hidden="true">›</i></button>`;
    if (fl.length)
      body += `<div class="wgoal" role="button" tabindex="0" id="goalB">${goalRing()}<div><span>Spar-Ziel ${new Date().getFullYear()}</span><b>${eur(Math.max(0, yearSave()))} <small>von ${eur(S.saveGoal || 100)}</small></b></div><i class="chev" aria-hidden="true">›</i></div>${badgesHTML(true)}`;
    // Preis-Radar: Prognose für die nächsten 24 h und Rückblick auf die letzten 7 Tage
    const both = !!fc && days >= 2,
      tab = !fc ? 'w' : days < 2 ? 'f' : S.pwTab === 'w' ? 'w' : 'f';
    const SUB = { f: 'Prognose · nächste 24 Stunden', w: 'Rückblick · letzte 7 Tage' };
    const panes =
      (fc ? `<div class="pwv${tab === 'f' ? ' on' : ''}" data-v="f">${fc}</div>` : '') +
      (fc && days < 2 ? '' : `<div class="pwv${tab === 'w' ? ' on' : ''}" data-v="w">${wk}</div>`);
    el.innerHTML = `<div class="ahd">${ARI('#5856d6', '<path d="M3 12h3l2.5-6 4 12 2.5-6H21"/>')}<div><b>Dein Preis-Radar</b><span id="pwSub">${FUEL[S.fuel]} · ${SUB[tab]}</span></div></div>
    ${
      both
        ? segH(
            'pwSeg',
            [
              ['f', 'Nächste 24 h'],
              ['w', 'Letzte 7 Tage'],
            ],
            tab
          )
        : ''
    }<div class="pwp" id="pwP" data-t="${tab}">${panes}</div>${body}`;
    el.hidden = false;
    if ($('pwSeg'))
      $('pwSeg').onclick = e => {
        const b = e.target.closest('[data-v]');
        if (!b || b.dataset.v === $('pwP').dataset.t) return;
        haptic();
        const v = b.dataset.v,
          P = $('pwP'),
          from = P.querySelector('.pwv.on'),
          to = P.querySelector(`.pwv[data-v="${v}"]`);
        S.pwTab = v;
        save();
        setSeg($('pwSeg'), v);
        $('pwSub').textContent = `${FUEL[S.fuel]} · ${SUB[v]}`;
        P.dataset.t = v;
        const h0 = P.offsetHeight;
        from.classList.remove('on');
        to.classList.add('on');
        const h1 = P.offsetHeight;
        if (motionOK()) {
          P.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], {
            duration: 380,
            easing: 'cubic-bezier(.32,.72,0,1)',
          });
          to.animate(
            [
              { opacity: 0, transform: `translateX(${v === 'w' ? 24 : -24}px)` },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 380, easing: 'cubic-bezier(.32,.72,0,1)' }
          );
        }
      };
    if ($('fillsB')) $('fillsB').onclick = showFills;
    if ($('goalB')) $('goalB').onclick = showFills;
    if ($('mrB')) $('mrB').onclick = showFills;
    if ($('bdgB')) $('bdgB').onclick = showFills;
  }
  /* ---------- Spar-Ziel & Abzeichen ---------- */
  const fillSave = x => (x.avg - x.p) * x.l;
  function badgeList() {
    const fl = S.fills || [],
      tot = fl.reduce((a, x) => a + fillSave(x), 0),
      nf = Object.keys(S.favs || {}).length;
    return [
      [
        'first',
        [
          '#34c759',
          '<path d="M4 20V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14M3 20h12M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/>',
        ],
        'Erster Stopp',
        'Einmal „Hier getankt“',
        fl.length >= 1,
      ],
      [
        'f10',
        [
          '#007aff',
          '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
        ],
        'Stammkunde',
        '10× getankt',
        fl.length >= 10,
      ],
      ['f25', ['#5856d6', '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>'], 'Vielfahrer', '25× getankt', fl.length >= 25],
      [
        's10',
        [
          '#ffb800',
          '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"/>',
        ],
        '10 € gespart',
        'Erste Ersparnis',
        tot >= 10,
      ],
      [
        's50',
        [
          '#30b0c7',
          '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9v.5M18 14.5v.5"/>',
        ],
        '50 € gespart',
        'Läuft bei dir',
        tot >= 50,
      ],
      [
        's100',
        [
          '#ff9500',
          '<path d="M5 11a7 6 0 0 1 13-2h2v4l-2 1v3h-3v-2H9v2H6v-3a6 6 0 0 1-1-3z"/><circle cx="15" cy="10" r=".6" fill="currentColor"/>',
        ],
        '100 € gespart',
        'Sparfuchs',
        tot >= 100,
      ],
      [
        's250',
        [
          '#ff2d55',
          '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M9.5 17h5"/>',
        ],
        '250 € gespart',
        'Tank-Profi',
        tot >= 250,
      ],
      [
        'deal',
        [
          '#ff3b30',
          '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
        ],
        'Schnäppchen',
        '10 ct unter dem Schnitt getankt',
        fl.some(x => x.avg - x.p >= 0.1),
      ],
      [
        'fav3',
        ['#ffb800', '<path d="M12 4l2.4 5 5.6.6-4.2 3.8 1.2 5.6L12 16.2 7 19l1.2-5.6L4 9.6l5.6-.6z"/>'],
        'Sammler',
        '3 Favoriten gespeichert',
        nf >= 3,
      ],
      [
        'cars',
        [
          '#8e5cf7',
          '<path d="M4 16h16M5.5 16l2-6h9l2 6M5 16v3M19 16v3"/><circle cx="8" cy="16" r="1"/><circle cx="16" cy="16" r="1"/>',
        ],
        'Fuhrpark',
        'Zwei Autos angelegt',
        (S.cars || []).length >= 2,
      ],
    ];
  }
  // Konfetti bei Erfolgen
  function confetti() {
    if (!motionOK()) return;
    const c = document.createElement('canvas'),
      dpr = Math.min(2, devicePixelRatio || 1),
      W = innerWidth,
      H = innerHeight;
    c.className = 'confetti';
    c.width = W * dpr;
    c.height = H * dpr;
    document.body.appendChild(c);
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    const cols = ['#34c759', '#0a84ff', '#ff9500', '#ff2d78', '#ffcc00', '#af52de', '#30d0c6'];
    const P = Array.from({ length: 140 }, (_, i) => {
      const side = i % 2,
        a = (side ? -1 : 1) * (Math.PI / 4 + (Math.random() * Math.PI) / 5);
      return {
        x: side ? W + 10 : -10,
        y: H * 0.62,
        vx: Math.sin(a) * -(9 + Math.random() * 9) * (side ? -1 : 1) * (side ? 1 : -1),
        vy: -(11 + Math.random() * 9),
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 6,
        r: Math.random() * 6,
        vr: (Math.random() - 0.5) * 0.4,
        c: cols[i % cols.length],
        o: 1,
      };
    });
    for (const p of P) p.vx = (p.x < 0 ? 1 : -1) * (5 + Math.random() * 9);
    const t0 = performance.now();
    const step = t => {
      const k = (t - t0) / 1000;
      g.clearRect(0, 0, W, H);
      for (const p of P) {
        p.vy += 0.42;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        if (k > 1.6) p.o = Math.max(0, p.o - 0.03);
        g.save();
        g.globalAlpha = p.o;
        g.translate(p.x, p.y);
        g.rotate(p.r);
        g.fillStyle = p.c;
        g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)));
        g.restore();
      }
      if (k < 2.8) requestAnimationFrame(step);
      else c.remove();
    };
    requestAnimationFrame(step);
  }
  function checkBadges() {
    const got = new Set(S.badges || []),
      now = badgeList().filter(b => b[4]);
    const fresh = now.filter(b => !got.has(b[0]));
    if (!fresh.length) return;
    S.badges = now.map(b => b[0]);
    save();
    if (got.size || fresh.length < 3)
      setTimeout(() => {
        confetti();
        haptic('ok');
        toast(`Neues Abzeichen: ${fresh[0][2]}`);
      }, 900);
  }
  function yearSave() {
    const y = new Date().getFullYear();
    return (S.fills || []).filter(x => new Date(x.t).getFullYear() === y).reduce((a, x) => a + fillSave(x), 0);
  }
  function goalRing(size = 64) {
    const g = S.saveGoal || 100,
      v = Math.max(0, yearSave()),
      f = Math.min(1, v / g),
      R = size / 2 - 5,
      C = 2 * Math.PI * R;
    return `<svg class="gring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${R}" class="gr0"/><circle cx="${size / 2}" cy="${size / 2}" r="${R}" class="gr1" style="--c:${C};--o:${C * (1 - f)}" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - f)}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle">${Math.round(f * 100)}%</text></svg>`;
  }
  const BI = b =>
    `<i class="bdi" style="--c:${b[1][0]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b[1][1]}</svg></i>`;
  function badgesHTML(small) {
    const L = badgeList(),
      n = L.filter(b => b[4]).length;
    return small
      ? `<div class="bdgs" role="button" tabindex="0" id="bdgB">${L.filter(b => b[4])
          .slice(-5)
          .map(b => BI(b).replace('<i ', `<i title="${esc(b[2])}" `))
          .join('')}<span>${n} von ${L.length} Abzeichen ›</span></div>`
      : `<div class="bgrid">${L.map(b => `<div class="${b[4] ? 'on' : ''}">${BI(b)}<b>${esc(b[2])}</b><small>${esc(b[3])}</small></div>`).join('')}</div>`;
  }
  /* ---------- Tankquittung fotografieren ---------- */
  // Texterkennung (Tesseract) läuft komplett auf dem Gerät – wird erst beim ersten Scan geladen (ca. 9 MB)
  let OCR = null;
  const vurl = p => new URL('vendor/tesseract/' + p, location.href).href;
  const simdOK = () => {
    try {
      return WebAssembly.validate(
        new Uint8Array([
          0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11,
        ])
      );
    } catch {
      return false;
    }
  };
  function ocrLoad(log) {
    if (OCR) return OCR;
    OCR = new Promise((ok, bad) => {
      const sc = document.createElement('script');
      sc.src = vurl('tesseract.min.js');
      sc.onload = () =>
        window.Tesseract.createWorker('deu', 1, {
          workerPath: vurl('worker.min.js'),
          // SIMD können alle aktuellen iPhones (ab iOS 16.4) – sonst die langsamere Fassung
          corePath: vurl(simdOK() ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js'),
          langPath: vurl('').replace(/\/$/, ''),
          logger: m => log?.(m),
        }).then(ok, bad);
      sc.onerror = bad;
      document.head.appendChild(sc);
    }).catch(e => {
      OCR = null;
      throw e;
    });
    return OCR;
  }
  // Foto verkleinern, grau und kontrastreich machen – das liest sich deutlich besser
  async function ocrPrep(file) {
    const bm = await createImageBitmap(file),
      k = Math.min(1, 2000 / Math.max(bm.width, bm.height)),
      w = Math.round(bm.width * k),
      h = Math.round(bm.height * k),
      cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const cx = cv.getContext('2d');
    cx.drawImage(bm, 0, 0, w, h);
    const d = cx.getImageData(0, 0, w, h),
      a = d.data;
    let lo = 255,
      hi = 0;
    for (let i = 0; i < a.length; i += 4) {
      const g = a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11;
      a[i] = g;
      if (g < lo) lo = g;
      if (g > hi) hi = g;
    }
    const sp = Math.max(40, hi - lo);
    for (let i = 0; i < a.length; i += 4)
      a[i] = a[i + 1] = a[i + 2] = Math.max(0, Math.min(255, ((a[i] - lo) / sp) * 290 - 20));
    cx.putImageData(d, 0, 0);
    return cv;
  }
  // Aus dem erkannten Text: Liter, Preis pro Liter, Summe, Sorte, Marke, Datum
  function rcptParse(txt) {
    const T = String(txt || '')
        .replace(/[Oo](?=[,.]\d)|(?<=\d[,.]?)[Oo]/g, '0')
        .replace(/(?<=\d)\s*[,.]\s*(?=\d)/g, ','),
      U = T.toUpperCase(),
      lines = T.split(/\n/)
        .map(x => x.trim())
        .filter(Boolean),
      num = x => parseFloat(x.replace(',', '.'));
    const all = [...T.matchAll(/(?<![\d,])(\d{1,4}),(\d{2,3})(?![\d,])/g)].map(m => ({
      v: num(m[0]),
      d: m[2].length,
      i: m.index,
    }));
    const P = all.filter(x => x.d === 3 && x.v >= 0.8 && x.v <= 3.5),
      L = all.filter(x => x.v >= 1 && x.v <= 200),
      Sm = all.filter(x => x.d === 2 && x.v >= 2 && x.v <= 600);
    let best = null;
    // 1. Am sichersten: drei Zahlen, die zusammenpassen (Liter × Preis = Summe)
    for (const p of P)
      for (const l of L) {
        if (l === p) continue;
        for (const sm of Sm) {
          if (sm === l) continue;
          const e = Math.abs(l.v * p.v - sm.v);
          if (e < 0.03 && (!best || e < best.e)) best = { e, l: l.v, p: p.v, s: sm.v };
        }
      }
    const near = (re, arr) => {
      for (const ln of lines)
        if (re.test(ln.toUpperCase())) {
          const m = [...ln.matchAll(/(\d{1,4}),(\d{2,3})/g)].map(x => num(x[0])).filter(v => arr.some(a => a.v === v));
          if (m.length) return m[m.length - 1];
        }
      return null;
    };
    let l =
        best?.l ??
        (T.match(/(\d{1,3},\d{2,3})\s*(?:L\b|LTR|LITER|l\b|I\b|1\b)/i)
          ? num(T.match(/(\d{1,3},\d{2,3})\s*(?:L\b|LTR|LITER|l\b|I\b|1\b)/i)[1])
          : near(/MENGE|LITER|LTR/, L)),
      p = best?.p ?? near(/\/\s*L|PREIS|EUR\/|€\//, P) ?? (P.length === 1 ? P[0].v : null),
      sm = best?.s ?? near(/SUMME|GESAMT|BETRAG|TOTAL|ZU ZAHLEN|BAR\b|EC\b|KARTE|GIROCARD|VISA|MASTER/, Sm);
    if (sm == null && Sm.length) sm = Math.max(...Sm.map(x => x.v).filter(v => v !== l));
    if (l == null && p && sm) l = Math.round((sm / p) * 100) / 100;
    if (p == null && l && sm) p = Math.round((sm / l) * 1000) / 1000;
    if (p && !(p >= 0.8 && p <= 3.5)) p = null;
    const f = /DIESEL/.test(U)
      ? 'diesel'
      : /E\s?10\b/.test(U)
        ? 'e10'
        : /SUPER|E\s?5\b|BENZIN|ULTIMATE|V-?POWER|\b95\b|\b98\b/.test(U)
          ? 'e5'
          : null;
    const lo = T.toLowerCase(),
      br = Object.keys(HUES)
        .filter(k => k.length > 2)
        .find(k => new RegExp('\\b' + k + '\\b').test(lo));
    const BRN = {
      aral: 'Aral',
      shell: 'Shell',
      esso: 'Esso',
      total: 'TotalEnergies',
      totalenergies: 'TotalEnergies',
      jet: 'JET',
      star: 'star',
      avia: 'AVIA',
      hem: 'HEM',
      agip: 'Agip',
      eni: 'Eni',
      bft: 'bft',
      raiffeisen: 'Raiffeisen',
      westfalen: 'Westfalen',
      omv: 'OMV',
      orlen: 'Orlen',
      tamoil: 'Tamoil',
      globus: 'Globus',
      markant: 'Markant',
    };
    const place = (T.match(/\b\d{5}\s+([A-ZÄÖÜ][\wäöüß.-]+(?:\s[A-ZÄÖÜ][\wäöüß.-]+)?)/) || [])[1];
    const n = br
      ? (BRN[br] || br[0].toUpperCase() + br.slice(1)) + (place ? ' ' + place : '')
      : lines.find(x => /[A-Za-zÄÖÜ]{3}/.test(x))?.slice(0, 40) || '';
    const O = String(txt || ''),
      dm = O.match(/\b(\d{1,2})[.\/-](\d{1,2})[.\/-](20\d{2}|\d{2})\b/),
      tm = O.match(/\b([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?\b/) || O.match(/\b([01]?\d|2[0-3])\.([0-5]\d)\s*UHR\b/i);
    let t = null;
    if (dm) {
      const y = +dm[3] < 100 ? 2000 + +dm[3] : +dm[3],
        d = new Date(y, +dm[2] - 1, +dm[1], tm ? +tm[1] : 12, tm ? +tm[2] : 0);
      if (!isNaN(d) && d <= Date.now() + 864e5 && d > Date.now() - 400 * 864e5) t = d.getTime();
    }
    return { l, p, s: sm, f, n, t, sure: !!best };
  }
  function showScan() {
    sheet.dataset.mode = 'scan';
    const ic = p =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
    openSheet(
      `<div class="remh"><i class="remhi schi" aria-hidden="true">${ic('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>')}</i><h2>Quittung scannen</h2><p>Fotografiere deinen Tankbeleg – Liter, Preis und Tankstelle trägt die App dann ins Tankbuch ein.</p></div>
    <div id="scBody"><div class="scbtns"><label class="scb pri">${ic('<path d="M4 8a2 2 0 0 1 2-2h2l2-2h4l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>')}<span>Foto machen</span><input type="file" accept="image/*" capture="environment" data-scan hidden></label><label class="scb">${ic('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>')}<span>Aus Fotos wählen</span><input type="file" accept="image/*" data-scan hidden></label></div>
    <ul class="sctips"><li>Beleg flach hinlegen, gutes Licht</li><li>Ganzer Beleg im Bild, möglichst gerade</li></ul></div>
    <p class="note">Die Texterkennung läuft direkt auf deinem iPhone – das Foto verlässt es nicht. Beim ersten Mal lädt die App dafür einmalig ca. 9 MB.</p>`,
      'Quittung'
    );
    // am eigenen Bereich lauschen (der Sheet-Rahmen bleibt, sonst käme jeder Scan mehrfach an)
    $('scBody').addEventListener('change', e => {
      const i = e.target.closest('[data-scan]');
      if (i?.files?.[0]) scanRun(i.files[0]);
    });
  }
  async function scanRun(file) {
    const B = $('scBody');
    if (!B) return;
    const url = URL.createObjectURL(file);
    const prog = (t, p) => {
      if (!$('scBody')) return;
      B.innerHTML = `<div class="scprog"><img src="${url}" alt=""><div><b>${t}</b><u><i style="width:${Math.round((p || 0) * 100)}%"></i></u></div></div>`;
    };
    prog('Bereite Foto vor …', 0.05);
    let r;
    try {
      const cv = await ocrPrep(file);
      prog('Lade Texterkennung …', 0.1);
      const w = await ocrLoad(m => {
        if (m.status === 'recognizing text') prog('Lese Quittung …', 0.3 + m.progress * 0.7);
        else if (/load|initializ/.test(m.status || '')) prog('Lade Texterkennung …', 0.1 + (m.progress || 0) * 0.2);
      });
      prog('Lese Quittung …', 0.3);
      const res = await w.recognize(cv);
      r = rcptParse(res.data.text);
      r.raw = res.data.text;
    } catch {
      if (!$('scBody')) return;
      B.innerHTML = `<div class="scerr"><b>Das hat nicht geklappt</b><small>Die Texterkennung konnte nicht geladen werden. Prüfe deine Verbindung und versuche es noch einmal.</small></div>`;
      return;
    }
    if ($('scBody')) scanForm(r, url);
  }
  function scanForm(r, url) {
    const B = $('scBody'),
      d = new Date(r.t || Date.now()),
      p2 = x => String(x).padStart(2, '0'),
      dv = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`,
      fmt = (v, n) => (v == null ? '' : v.toFixed(n).replace('.', DEC)),
      miss = k => (r[k] == null ? ' miss' : ''),
      got = ['l', 'p', 's'].filter(k => r[k] != null).length;
    B.innerHTML = `<div class="scres ${got === 3 ? 'ok' : got ? 'part' : 'bad'}"><img src="${url}" alt="Dein Foto"><div><b>${got === 3 ? (r.sure ? 'Alles erkannt' : 'Erkannt – bitte kurz prüfen') : got ? 'Teilweise erkannt' : 'Kaum etwas erkannt'}</b><small>${got === 3 ? 'Stimmen die Werte mit deinem Beleg überein?' : 'Ergänze die fehlenden Felder – oder mach ein schärferes Foto.'}</small></div></div>
    <div class="set scf">
      <div class="scr"><label for="scN">Tankstelle</label><input id="scN" type="text" value="${esc(r.n || '')}" placeholder="z. B. Aral Dippoldiswalde"></div>
      <div class="scr"><label for="scD">Datum</label><input id="scD" type="date" value="${dv}" max="${new Date().toISOString().slice(0, 10)}"></div>
      <div class="scr${miss('l')}"><label for="scL">Liter</label><span><input id="scL" type="text" inputmode="decimal" value="${fmt(r.l, 2)}" placeholder="0${DEC}00"><em>l</em></span></div>
      <div class="scr${miss('p')}"><label for="scP">Preis pro Liter</label><span><input id="scP" type="text" inputmode="decimal" value="${fmt(r.p, 3)}" placeholder="0${DEC}000"><em>€</em></span></div>
      <div class="scr sum"><span>Summe</span><b id="scS">–</b></div>
    </div>
    ${segH(
      'scF',
      [
        ['e5', 'Super 95'],
        ['e10', 'E10'],
        ['diesel', 'Diesel'],
      ],
      r.f || S.fuel
    )}
    <div class="setbtns"><button type="button" class="btn" id="scAgain">Neues Foto</button><button type="button" class="btn pri" id="scOk">Ins Tankbuch</button></div>`;
    const val = id => parseFloat(String($(id).value).replace(/\s/g, '').replace(',', '.'));
    const sum = () => {
      const l = val('scL'),
        p = val('scP');
      $('scS').textContent = l > 0 && p > 0 ? eur(l * p) : '–';
      $('scS').classList.toggle('chk', !!(r.s && l > 0 && p > 0 && Math.abs(l * p - r.s) < 0.05));
    };
    sum();
    B.addEventListener('input', sum);
    let fu = r.f || S.fuel;
    $('scF').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      fu = b.dataset.v;
      const bs = [...$('scF').querySelectorAll('button')];
      bs.forEach(x => x.setAttribute('aria-pressed', x === b));
      $('scF').style.setProperty('--i', bs.indexOf(b));
      haptic();
    });
    $('scAgain').addEventListener('click', showScan);
    $('scOk').addEventListener('click', () => {
      const l = val('scL'),
        p = val('scP');
      if (!(l > 0 && l < 250)) return toast('Bitte die Liter eintragen');
      if (!(p > 0.5 && p < 5)) return toast('Bitte den Preis pro Liter eintragen');
      const [y, m, dd] = $('scD').value.split('-').map(Number),
        t0 = y
          ? new Date(y, m - 1, dd, r.t ? new Date(r.t).getHours() : 12, r.t ? new Date(r.t).getMinutes() : 0).getTime()
          : Date.now(),
        t = Math.min(Date.now(), t0),
        // Ersparnis nur, wenn wir den Schnitt von damals kennen (heute getankt, gleiche Sorte) – sonst neutral
        avg = fu === S.fuel && Date.now() - t < 36 * 3600e3 && st.avg ? st.avg : p;
      S.fills = [
        ...(S.fills || []),
        { t, id: 'scan', n: $('scN').value.trim() || 'Tankstelle', p, l, avg, f: fu, scan: 1 },
      ]
        .sort((a, b) => a.t - b.t)
        .slice(-200);
      save();
      render();
      haptic('ok');
      toast(`Eingetragen: ${f1.format(l)} l für ${eur(l * p)}`);
      delete sheet.dataset.back;
      showFills();
    });
  }
  function showFills() {
    sheet.dataset.mode = 'fills';
    const fl = [...(S.fills || [])].reverse(),
      sv = x => (x.avg - x.p) * x.l;
    const tot = fl.reduce((a, x) => a + sv(x), 0);
    const M = recapPick();
    openSheet(
      `<h2>Deine Ersparnis</h2><p class="lead">${EN ? `Compared with the local average you have saved <b>${eur(tot)}</b>.` : `Gegenüber dem Schnitt im Umkreis hast du <b>${eur(tot)}</b> gespart.`}</p>${M ? recapHTML(M) : ''}
    <div class="pvc fgoal">${goalRing(96)}<div><span>Spar-Ziel ${new Date().getFullYear()}</span><b>${eur(Math.max(0, yearSave()))}</b><small>von ${eur(S.saveGoal || 100)} · ${yearSave() >= (S.saveGoal || 100) ? 'geschafft 🎉' : `noch ${eur((S.saveGoal || 100) - Math.max(0, yearSave()))}`}</small></div></div>
    <div class="ocard"><div class="ohd">${ARI('#34c759', '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>')}<b>Jahresziel</b></div>${segH(
      'goalSeg',
      [
        ['50', '50 €'],
        ['100', '100 €'],
        ['200', '200 €'],
        ['500', '500 €'],
      ],
      String(S.saveGoal || 100)
    )}</div>
    ${topHTML(fl)}
    <p class="sub-lbl">Abzeichen</p>${badgesHTML(false)}
    <p class="sub-lbl">Getankt</p>
    <button type="button" class="linkrow costlnk" id="scanBtn">${ARI('#5ac8fa', '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>')}<span><b>Quittung scannen</b><small>Foto vom Tankbeleg – wird automatisch eingetragen</small></span><i class="chev" aria-hidden="true">›</i></button>
    <ul class="fills">${fl.map(x => `<li><div><b>${esc(x.n)}</b><span>${new Date(x.t).toLocaleDateString(LOC, { day: 'numeric', month: 'short' })} · ${f1.format(x.l)} l ${FUEL[x.f] || ''} · ${f3.format(x.p)} €</span></div><em class="${sv(x) >= 0 ? 'gd' : 'bd'}">${sv(x) >= 0 ? '' : '−'}${eur(Math.abs(sv(x)))}</em><button type="button" class="rm" data-t="${x.t}" aria-label="Eintrag löschen">✕</button></li>`).join('')}</ul>`,
      'Getankt'
    );
    $('mrShare')?.addEventListener('click', () => shareRecap(M));
    $('scanBtn')?.addEventListener('click', () => {
      sheet.dataset.back = 'fills';
      showScan();
    });
    $('goalSeg').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      S.saveGoal = +b.dataset.v;
      save();
      render();
      showFills();
    });
    $('sheetBody')
      .querySelectorAll('[data-t]')
      .forEach(b =>
        b.addEventListener('click', () => {
          S.fills = S.fills.filter(x => String(x.t) !== b.dataset.t);
          save();
          render();
          if (S.fills.length) showFills();
          else closeSheet();
        })
      );
  }

  /* ---------- Fahrmodus ---------- */
  let driveOn = false,
    wake = null;
  const bearing = (a, b, c, d) => {
    const r = x => (x * Math.PI) / 180,
      y = Math.sin(r(d - b)) * Math.cos(r(c)),
      x = Math.cos(r(a)) * Math.sin(r(c)) - Math.sin(r(a)) * Math.cos(r(c)) * Math.cos(r(d - b));
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  };
  const headingNow = () =>
    me && me.hd != null && !isNaN(me.hd) && (me.spd == null || me.spd > 1.5)
      ? me.hd
      : me && me.hd2 != null && Date.now() - (me.hd2t || 0) < 120e3
        ? me.hd2
        : null;
  async function keepAwake() {
    try {
      if (driveOn && S.wake !== false && 'wakeLock' in navigator && document.visibilityState === 'visible')
        wake = await navigator.wakeLock.request('screen');
    } catch {}
  }
  // Sanfter Übergang (View Transitions, wo verfügbar)
  function softly(fn) {
    if (document.startViewTransition && !S.calm && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      document.startViewTransition(fn);
    else fn();
  }
  const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
  // Höhe von a nach b gleiten lassen (Inhalt während der Animation abschneiden)
  function grow(el, a, b, ms = 380, easing = EASE) {
    el.style.overflow = 'hidden';
    const an = el.animate([{ height: a + 'px' }, { height: b + 'px' }], { duration: ms, easing });
    an.addEventListener('finish', () => (el.style.overflow = ''));
    return an;
  }
  // Neue Inhalte nacheinander leicht von oben einblenden
  function fadeKids(list, d0 = 70, step = 40, ms = 320) {
    list.forEach((c, i) =>
      c.animate(
        [
          { opacity: 0, transform: 'translateY(-8px)' },
          { opacity: 1, transform: 'none' },
        ],
        {
          duration: ms,
          delay: d0 + i * step,
          easing: 'ease-out',
          fill: 'backwards',
        }
      )
    );
  }
  const motionOK = () => !S.calm && !matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Fahrstil-Punkte ---------- */
  // Während der Fahrt: ruckartiges Bremsen, Gasgeben und scharfe Kurven zählen.
  // Bewegungssensor (wenn erlaubt): Beschleunigung waagerecht, egal wie das iPhone liegt.
  // Ob gebremst oder Gas gegeben wurde, zeigt die GPS-Geschwindigkeit. Ohne Sensor nur über GPS.
  let DS = null;
  const G_HARD = 3.2; // m/s² (≈ 0,33 g) – deutlich spürbar, normales Bremsen liegt bei 1–2
  function dsStart() {
    DS = null;
    if (S.dstyle === false) return;
    DS = {
      t0: Date.now(),
      km: 0,
      brake: 0,
      acc: 0,
      turn: 0,
      vmax: 0,
      sp: [],
      last: null,
      lastEv: 0,
      sens: false,
      g: null,
      h: 0,
      hT: 0,
    };
    const M = window.DeviceMotionEvent;
    if (!M || S.dsMotion === 'no') return;
    const on = () => {
      if (!DS) return;
      DS.sens = true;
      window.addEventListener('devicemotion', dsMotion);
    };
    // iOS fragt einmal nach „Bewegung & Ausrichtung“ – geht nur direkt nach einem Tippen
    if (typeof M.requestPermission === 'function')
      M.requestPermission()
        .then(r => {
          S.dsMotion = r === 'granted' ? 'ok' : 'no';
          save();
          if (r === 'granted') on();
        })
        .catch(() => {});
    else on();
  }
  function dsMotion(e) {
    if (!DS) return;
    const ag = e.accelerationIncludingGravity;
    if (!ag || ag.x == null) return;
    // Schwerkraft langsam mitführen (Tiefpass), Rest = eigene Beschleunigung
    const g0 = DS.g || { x: ag.x, y: ag.y, z: ag.z };
    DS.g = { x: g0.x * 0.95 + ag.x * 0.05, y: g0.y * 0.95 + ag.y * 0.05, z: g0.z * 0.95 + ag.z * 0.05 };
    const gl = Math.hypot(DS.g.x, DS.g.y, DS.g.z) || 1,
      a = e.acceleration?.x != null ? e.acceleration : { x: ag.x - DS.g.x, y: ag.y - DS.g.y, z: ag.z - DS.g.z },
      up = (a.x * DS.g.x + a.y * DS.g.y + a.z * DS.g.z) / gl;
    // Nur der waagerechte Anteil – Schlaglöcher (senkrecht) zählen nicht
    const hz = Math.sqrt(Math.max(0, a.x * a.x + a.y * a.y + a.z * a.z - up * up));
    DS.h = DS.h * 0.85 + hz * 0.15;
    const now = Date.now();
    if (DS.h > G_HARD) {
      if (!DS.hT) DS.hT = now;
      else if (now - DS.hT > 400 && now - DS.lastEv > 5000) {
        DS.lastEv = now;
        DS.hT = 0;
        // Richtung aus der Geschwindigkeit der letzten Sekunden
        const sp = DS.sp.filter(x => now - x[0] < 4000),
          dv = sp.length > 1 ? sp[sp.length - 1][1] - sp[0][1] : 0;
        if (dv < -1.5) DS.brake++;
        else if (dv > 1.5) DS.acc++;
        else if ((me?.spd ?? sp[sp.length - 1]?.[1] ?? 0) > 4) DS.turn++;
      }
    } else DS.hT = 0;
  }
  // Jede GPS-Position: Strecke, Tempo – und ohne Sensor die Bremsungen aus der Tempo-Änderung
  function dsTick(p) {
    if (!DS || !p?.coords) return;
    const c = p.coords,
      t = p.timestamp || Date.now(),
      L = DS.last;
    if ((c.accuracy || 0) > 60) return;
    let v = c.speed != null && c.speed >= 0 ? c.speed : null;
    if (L) {
      const dt = (t - L.t) / 1000,
        d = hav(L.lat, L.lng, c.latitude, c.longitude);
      if (dt <= 0) return;
      if (v == null) v = (d * 1000) / dt;
      if (v > 1 && v < 70) DS.km += d;
      if (!DS.sens && L.v != null && dt >= 0.5 && dt <= 4) {
        const a = (v - L.v) / dt;
        if (Math.abs(a) > G_HARD && t - DS.lastEv > 5000 && Math.max(v, L.v) > 4) {
          DS.lastEv = t;
          if (a < 0) DS.brake++;
          else DS.acc++;
        }
      }
    }
    if (v != null && v < 70) {
      DS.vmax = Math.max(DS.vmax, v);
      DS.sp.push([Date.now(), v]);
      if (DS.sp.length > 12) DS.sp.shift();
    }
    DS.last = { t, lat: c.latitude, lng: c.longitude, v };
  }
  // Auswertung: Punkte 0–100, dazu grob geschätzter Mehrverbrauch (unruhig fahren kostet bis ~20 %)
  function dsScore(d) {
    const km = Math.max(d.km, 1),
      ev = ((d.brake * 1.5 + d.acc + d.turn * 0.7) / km) * 10,
      pts = Math.max(0, Math.min(100, Math.round(100 - ev * 7))),
      extra = Math.min(0.2, ev * 0.025),
      L = ((d.km * (S.cons || 7)) / 100) * (extra / (1 + extra)),
      p = st.cheap || st.avg || 1.8;
    return {
      pts,
      cost: L * p,
      lbl: pts >= 90 ? 'Sehr entspannt' : pts >= 75 ? 'Gut gefahren' : pts >= 55 ? 'Geht so' : 'Ziemlich unruhig',
      col: dsCol(pts),
    };
  }
  const dsCol = pts => (pts >= 90 ? '#34c759' : pts >= 75 ? '#30b0c7' : pts >= 55 ? '#ff9f0a' : '#ff453a');
  function dsEnd() {
    window.removeEventListener('devicemotion', dsMotion);
    const d = DS;
    DS = null;
    if (!d || d.km < 1 || Date.now() - d.t0 < 3 * 60e3) return;
    const r = {
      t: d.t0,
      min: Math.round((Date.now() - d.t0) / 60e3),
      km: +d.km.toFixed(1),
      b: d.brake,
      a: d.acc,
      c: d.turn,
      v: Math.round(d.vmax * 3.6),
      s: d.sens ? 1 : 0,
    };
    S.dsLog = [...(S.dsLog || []).slice(-29), r];
    save();
    setTimeout(() => showDs(r), 480);
  }
  const dsRing = (pts, col, big) =>
    `<div class="dsring${big ? ' big' : ''}" style="--p:${pts};--c:${col}"><b>${pts}</b><small>Punkte</small></div>`;
  function showDs(r) {
    const sc = dsScore({ km: r.km, brake: r.b, acc: r.a, turn: r.c }),
      it = (ic, n, t) =>
        `<div class="dsi${n ? ' bad' : ''}"><i aria-hidden="true">${ic}</i><b>${n}×</b><small>${t}</small></div>`,
      sv = p =>
        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
    const tip =
      r.b >= r.a && r.b >= r.c && r.b
        ? 'Früher vom Gas gehen und ausrollen lassen – dann musst du seltener hart bremsen.'
        : r.a >= r.c && r.a
          ? 'Sanfter anfahren: zügig, aber ohne Vollgas – und früh hochschalten.'
          : r.c
            ? 'Vor Kurven etwas früher abbremsen, dann geht es ruhiger hindurch.'
            : 'Weiter so – gleichmäßiges Fahren spart am meisten.';
    sheet.dataset.mode = 'ds';
    openSheet(
      `<div class="dsth">${dsRing(sc.pts, sc.col, true)}<h2>${sc.lbl}</h2><p>${f1.format(r.km)} km · ${r.min} Min${r.v ? ` · max. ${r.v} km/h` : ''}</p></div>
    <div class="dsis">${it(sv('<path d="M12 5v14M6 13l6 6 6-6"/>'), r.b, 'hart gebremst')}${it(sv('<path d="M12 19V5M6 11l6-6 6 6"/>'), r.a, 'stark Gas gegeben')}${it(sv('<path d="M5 19V11a6 6 0 0 1 6-6h8M15 1l4 4-4 4"/>'), r.c, 'scharfe Kurven')}</div>
    <div class="dssv ${sc.cost >= 0.05 ? 'warn' : 'ok'}"><b>${sc.cost >= 0.05 ? `Ruhiger gefahren: ca. ${eur(sc.cost)} gespart` : 'Kaum Sprit verschwendet'}</b><small>${esc(tip)}</small></div>
    <p class="note">${r.s ? 'Gemessen mit dem Bewegungssensor und GPS.' : 'Gemessen über GPS – mit Zugriff auf „Bewegung & Ausrichtung“ wird es genauer.'} Die Ersparnis ist grob geschätzt: Unruhiges Fahren kostet bis zu 20 % mehr Sprit.</p>
    <div class="setbtns"><button type="button" class="btn" id="dsOk">Fertig</button></div>`,
      'Fahrstil'
    );
    $('dsOk').addEventListener('click', closeSheet);
  }
  // Verlauf in den Einstellungen: Schnitt der letzten Fahrten
  function dsHist() {
    const L = (S.dsLog || []).slice(-10);
    if (!L.length || S.dstyle === false) return '';
    const sc = L.map(r => dsScore({ km: r.km, brake: r.b, acc: r.a, turn: r.c })),
      avg = Math.round(sc.reduce((a, x) => a + x.pts, 0) / sc.length),
      col = dsCol(avg);
    return `<p class="sub-lbl">Dein Fahrstil</p><div class="set"><div class="dsavg">${dsRing(avg, col)}<span><b>Schnitt der letzten ${L.length === 1 ? 'Fahrt' : L.length + ' Fahrten'}</b><small>${f1.format(L.reduce((a, r) => a + r.km, 0))} km · ${L.reduce((a, r) => a + r.b, 0)}× hart gebremst</small></span><div class="dsbars">${sc.map(x => `<i style="--h:${Math.max(8, x.pts)}%;--c:${x.col}"></i>`).join('')}</div></div></div>`;
  }
  let driveAnimT = 0;
  function openDrive() {
    driveOn = true;
    clearTimeout(driveAnimT);
    $('drive').hidden = false;
    document.body.classList.add('lock');
    const el = $('drive');
    const br = $('btnDrive')?.getBoundingClientRect();
    if (br) {
      el.style.setProperty('--cx', Math.round(br.left + br.width / 2) + 'px');
      el.style.setProperty('--cy', Math.round(br.top + br.height / 2) + 'px');
    }
    el.classList.remove('dout', 'din');
    void el.offsetWidth;
    if (motionOK()) el.classList.add('din');
    if (!$('dmap'))
      el.innerHTML = `<div id="dmap"></div><div class="dtb"><button type="button" class="dx" id="driveX" aria-label="Fahrmodus beenden">✕</button><div id="dTop"></div></div><div id="dWarn"></div><button type="button" class="dre" id="dRe" hidden>Zentrieren</button><div class="dcard2" id="dCard"></div>`;
    dFollow = true;
    dFit = '';
    dPins = '';
    $('dRe').hidden = true;
    if (!S.pos || !S.pos.gps) locate();
    else {
      stopWatch();
      startWatch(true);
    }
    keepAwake();
    dsStart();
    renderDrive();
    initDriveMap();
  }
  function closeDrive() {
    driveOn = false;
    dCardH = dTopH = '';
    document.body.classList.remove('lock');
    const el = $('drive');
    clearTimeout(driveAnimT);
    el.classList.remove('din');
    if (motionOK()) {
      el.classList.add('dout');
      driveAnimT = setTimeout(() => {
        el.hidden = true;
        el.classList.remove('dout');
      }, 420);
    } else el.hidden = true;
    try {
      wake?.release();
    } catch {}
    wake = null;
    stopWatch();
    startWatch();
    dsEnd();
  }
  // Karte im Fahrmodus: folgt dir und zeigt die Tankstellen vor dir
  let dmap = null,
    dLayer = null,
    dMe = null,
    dFollow = true,
    dFit = '',
    dPins = '',
    dSel = null,
    dCardH = '',
    dTopH = '',
    driveTimer = 0;
  async function initDriveMap() {
    try {
      await loadLeaflet();
    } catch {
      $('dmap').classList.add('off');
      return;
    }
    if (!driveOn) return;
    if (!dmap) {
      dmap = L.map('dmap', { zoomControl: false, attributionControl: false });
      dmap._tl = mkTiles(true).addTo(dmap);
      dmap._tl._dk = true;
      dmap._fixDark = true;
      dLayer = L.layerGroup().addTo(dmap);
      dmap.on('dragstart', () => {
        dFollow = false;
        $('dRe').hidden = false;
      });
      const p = me || S.pos;
      dmap.setView(p ? [p.lat, p.lng] : [51.16, 10.45], p ? 13 : 6);
    }
    dmap.invalidateSize();
    dPins = '';
    dFit = '';
    renderDrive();
  }
  function driveList() {
    const hd = headingNow(),
      ds = S.driveSort || 'save';
    let rows = st.rows.filter(r => r.p);
    const dirOn = hd != null && S.pos && S.driveDir !== false;
    if (dirOn)
      rows = rows.filter(r => {
        const b = bearing(S.pos.lat, S.pos.lng, r.lat, r.lng),
          df = Math.abs(((b - hd + 540) % 360) - 180);
        return df <= 70 || r.dist < 0.4;
      });
    const top = [...rows]
      .sort(ds === 'dist' ? (a, b) => (a.road ?? a.dist) - (b.road ?? b.dist) : (a, b) => b.save - a.save || a.p - b.p)
      .slice(0, 5);
    return { top, hd, ds, dirOn };
  }
  function renderDrive() {
    if (!driveOn || !$('dCard')) return;
    const el = $('drive');
    // Nicht neu zeichnen, während der Finger auf dem Bildschirm ist
    if ((segDrag && el.contains(segDrag.seg)) || Date.now() - (el._touch || 0) < 900) {
      clearTimeout(driveTimer);
      driveTimer = setTimeout(renderDrive, 900);
      return;
    }
    const { top, hd, ds, dirOn } = driveList(),
      R = rangeKm(),
      n = top.length;
    let i = Math.max(
      0,
      top.findIndex(r => r.id === dSel)
    );
    if (!n) i = 0;
    const r = top[i];
    dSel = r ? r.id : null;
    const low = R != null && R < (S.warnKm || 80);
    const reach = x => R == null || (x.road ?? x.dist * S.factor) <= R - 3;
    const topH = segH(
      'dFuel',
      [
        ['e5', 'Super 95'],
        ['e10', 'E10'],
        ['diesel', 'Diesel'],
      ],
      S.fuel
    );
    if (topH !== dTopH) {
      $('dTop').innerHTML = topH;
      dTopH = topH;
    }
    $('dWarn').innerHTML = low ? `<p class="dwarn"><b>Reichweite ≈ ${f0.format(R)} km</b> – bald tanken</p>` : '';
    let card;
    const head = `<div class="dch"><span class="dlive"><i></i>${!n ? 'Fahrmodus' : i === 0 ? (ds === 'dist' ? 'Am nächsten' : 'Beste Wahl') : `Option ${i + 1}`}${n ? ` · ${i + 1} von ${n}` : ''}</span>${segH(
      'dSort',
      [
        ['save', 'Ersparnis'],
        ['dist', 'Nähe'],
      ],
      ds
    )}</div>`;
    if (!r)
      card =
        head +
        `<p class="dempty">${st.loading ? 'Tankstellen werden gesucht …' : `Keine Tankstelle ${dirOn ? 'in Fahrtrichtung ' : ''}im Umkreis von ${S.rad} km.`}</p>`;
    else {
      const o = openInfo(r);
      const sv = !reach(r)
        ? '<span class="sv2 far">außer Reichweite</span>'
        : r.isRef
          ? '<span class="sv2 ref">nächste Tankstelle</span>'
          : r.save > 0.005
            ? `<span class="sv2">${isCap(r) ? (czOld() ? 'spart ca.' : 'spart mind.') : 'spart'} ${eur(r.save)}</span>`
            : `<span class="sv2 bad">${eur(-r.save)} teurer</span>`;
      card =
        head +
        `<div class="dmain">${logo(title(r), 'lg')}<div class="who"><b>${esc(tname(r))}</b><span>${dirHTML(r, hd)}${distTxt(r)}${r.at ? ' · AT' : r.cz ? ' · CZ' : ''}</span>${o ? `<span class="dh2 ${o.s}">${o.txt.charAt(0).toUpperCase() + o.txt.slice(1)}</span>` : ''}</div></div>
      <div class="dbot"><div><div class="pr">${priceTag(r)}</div>${sv}</div><a class="dgo" href="${navUrl(r)}" target="_blank" rel="noopener">Los<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 3 10.5l7.2 2.3L12.5 20z" fill="currentColor"/></svg></a></div>
      ${n > 1 ? `<div class="dpg"><button type="button" class="dpv" data-d="-1" aria-label="Vorherige" ${i === 0 ? 'disabled' : ''}>‹</button><span class="dots">${top.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</span><button type="button" class="dpv" data-d="1" aria-label="Nächste" ${i === n - 1 ? 'disabled' : ''}>›</button></div>` : ''}
      <p class="dfoot">${dirOn ? 'Nur Tankstellen in Fahrtrichtung' : 'Alle Richtungen'} · ${NAVS[S.nav] || 'Apple Karten'} · Karte © OpenStreetMap</p>`;
    }
    if (card !== dCardH) {
      $('dCard').innerHTML = card;
      dCardH = card;
    }
    $('dRe').style.bottom = `calc(env(safe-area-inset-bottom) + ${$('dCard').offsetHeight + 22}px)`;
    driveMap(top, r, hd);
  }
  function driveMap(top, sel, hd) {
    if (!dmap || !window.L) return;
    const p = me || S.pos;
    if (!p) return;
    // Pins nur neu setzen, wenn sich Auswahl oder Liste ändert
    const pk = top.map(x => x.id + ':' + x.p).join(',') + '|' + (sel?.id || '');
    if (pk !== dPins) {
      dPins = pk;
      dLayer.clearLayers();
      for (const x of [...top].reverse()) {
        const on = sel && x.id === sel.id;
        L.marker([x.lat, x.lng], {
          icon: L.divIcon({
            className: 'pinw',
            html: `<div class="pin ${on ? 'sel best' : ''}">${logo(title(x), 'xs')}<span>${price(x.p)}</span></div>`,
            iconSize: [0, 0],
          }),
          zIndexOffset: on ? 1000 : 0,
          keyboard: false,
        })
          .on('click', () => {
            dSel = x.id;
            dFollow = true;
            $('dRe').hidden = true;
            dFit = '';
            renderDrive();
          })
          .addTo(dLayer);
      }
    }
    const ll = [p.lat, p.lng],
      rot = hd != null ? hd : null;
    const meHTML = `<div class="dme">${rot != null ? `<i class="cone" style="transform:rotate(${Math.round(rot)}deg)"></i>` : ''}<b></b></div>`;
    if (!dMe)
      dMe = L.marker(ll, {
        icon: L.divIcon({ className: 'pinw', html: meHTML, iconSize: [0, 0] }),
        zIndexOffset: 3000,
        interactive: false,
        keyboard: false,
      }).addTo(dmap);
    else {
      dMe.setLatLng(ll);
      const c = dMe.getElement()?.querySelector('.cone');
      if (c && rot != null) c.style.transform = `rotate(${Math.round(rot)}deg)`;
      else if (!!c !== (rot != null)) dMe.setIcon(L.divIcon({ className: 'pinw', html: meHTML, iconSize: [0, 0] }));
    }
    if (!dFollow) return;
    const fk = `${sel?.id || ''}|${p.lat.toFixed(3)},${p.lng.toFixed(3)}`;
    if (fk === dFit) return;
    dFit = fk;
    const topH = 90 + (document.querySelector('.dwarn') ? 50 : 0),
      cardH = ($('dCard').offsetHeight || 260) + 30;
    // etwas weiter raus, damit man die Umgebung sieht
    if (sel) {
      dmap.fitBounds(L.latLngBounds([ll, [sel.lat, sel.lng]]), {
        paddingTopLeft: [70, topH + 30],
        paddingBottomRight: [70, cardH + 30],
        maxZoom: 14,
        animate: true,
      });
    } else dmap.setView(ll, 13, { animate: true });
  }
  // Große Tankstellen-Karte wie im Fahrmodus (Startseite, Favoriten, Karte)
  const GOSVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 3 10.5l7.2 2.3L12.5 20z" fill="currentColor"/></svg>';
  const xSave = r =>
    r.save == null
      ? ''
      : r.isRef
        ? '<span class="xsv ref">nächste Tankstelle</span>'
        : r.save > 0.005
          ? `<span class="xsv">${isCap(r) ? (czOld() ? 'spart ca.' : 'spart mind.') : 'spart'} ${eur(r.save)}</span>`
          : `<span class="xsv bad">${eur(-r.save)} teurer</span>`;
  function xMain(r) {
    const o = openInfo(r);
    return `<div class="xmain">${logo(title(r), 'lg')}<div class="who"><b>${esc(tname(r))}${S.favs[r.id] ? ' <span class="star">★</span>' : ''}</b><span>${dirHTML(r, headingNow())}${distTxt(r)}${r.at ? ' · Österreich' : r.cz ? ' · Tschechien' : ''}</span>${o ? `<span class="xoh ${o.s}">${o.txt.charAt(0).toUpperCase() + o.txt.slice(1)}</span>` : ''}</div></div>`;
  }
  const xBot = (r, sv, extra = '') =>
    `<div class="xbot"><div class="xl"><div class="xpr">${priceTag(r)}</div>${sv}</div><div class="xbtns">${extra}<a class="xgo" href="${navUrl(r)}" target="_blank" rel="noopener">Los${GOSVG}</a></div></div>`;
  const DIRS = EN ? ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] : ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
  // Pfeil: mit Fahrtrichtung relativ zum Auto, sonst nach Norden ausgerichtet plus Himmelsrichtung
  function dirHTML(r, hd) {
    if (!S.pos || r.dist < 0.08) return '';
    const b = bearing(S.pos.lat, S.pos.lng, r.lat, r.lng),
      rot = hd != null ? b - hd : b;
    return `<svg class="arr" viewBox="0 0 24 24" style="transform:rotate(${Math.round(rot)}deg)" aria-hidden="true"><path d="M12 3 19 20l-7-4-7 4z" fill="currentColor"/></svg>${hd != null ? '' : DIRS[Math.round(b / 45) % 8] + ' · '}`;
  }
  /* ---------- Tanken auf der Strecke ---------- */
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let routeReqId = 0;
  async function geocode(q) {
    const r = await fetch(
      `${GEO}/search?format=jsonv2&limit=1&countrycodes=de,at,cz&accept-language=de&addressdetails=1&q=${encodeURIComponent(q)}`
    ).then(r => r.json());
    if (!r.length) throw new Error(`„${q}“ wurde nicht gefunden.`);
    const a = r[0].address || {};
    return {
      lat: +r[0].lat,
      lng: +r[0].lon,
      label:
        [a.city || a.town || a.village || a.municipality, a.road && !(a.city || a.town || a.village) ? a.road : '']
          .filter(Boolean)
          .join(', ') || r[0].display_name.split(',')[0],
    };
  }
  function showRoute(pre) {
    st.rtFromMap = !!st.rtM;
    st.rtM = false;
    sheet.dataset.mode = 'route';
    const P = S.places || {};
    const quick = [
      ...['home', 'work'].filter(k => P[k]).map(k => ({ ...P[k], tag: PL[k] })),
      ...(S.recent || []).slice(0, 3).map(x => ({ ...x, tag: '🕘 ' + x.label })),
      ...(S.lastRoute && !(S.recent || []).some(x => x.label === S.lastRoute.label)
        ? [{ ...S.lastRoute, tag: '🛣️ ' + S.lastRoute.label }]
        : []),
    ];
    openSheet(
      `<h2>Tanken auf der Strecke</h2>
    <p class="note">Wohin geht’s? Tankradar findet die günstigsten Tankstellen an deiner Route${levelNow() != null ? ' und prüft, ob dein Tank reicht' : ''}.</p>
    <form id="rtForm" class="czf"><input id="rtQ" type="text" placeholder="Ziel, z. B. München" enterkeyhint="go" autocomplete="off" value="${esc(pre?.label || '')}" aria-label="Ziel"><button class="btn pri" type="submit">Los</button></form>
    ${quick.length ? `<div class="chips" id="rtQuick">${quick.map((x, i) => `<button type="button" class="chip" data-i="${i}">${esc(x.tag)}</button>`).join('')}</div>` : ''}
    <div id="rtOut"></div>`,
      'Tanken auf der Strecke'
    );
    $('rtForm').addEventListener('submit', e => {
      e.preventDefault();
      const q = $('rtQ').value.trim();
      if (q) {
        $('rtQ').blur();
        planRoute({ label: q });
      }
    });
    $('rtQuick')?.addEventListener('click', e => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const x = quick[+b.dataset.i];
      $('rtQ').value = x.label;
      planRoute(x);
    });
    $('rtOut').addEventListener('click', e => {
      if (e.target.closest('#rtMap')) showRouteMap();
    });
    if (pre && pre.lat) planRoute(pre);
  }
  async function planRoute(dest) {
    const id = ++routeReqId,
      out = () => (sheet.dataset.mode === 'route' && id === routeReqId ? $('rtOut') : null);
    const prog = (t, p) => {
      const o = out();
      if (o)
        o.innerHTML = `<p class="note" style="margin-top:14px">${t}</p><div class="prog"><i style="width:${p}%"></i></div>`;
    };
    const fail = t => {
      const o = out();
      if (o) o.innerHTML = `<p class="banner g err" style="margin-top:14px">${esc(t)}</p>`;
    };
    if (!S.pos) return fail('Erst deinen Standort bestimmen oder oben einen Startort suchen.');
    try {
      if (dest.lat == null) {
        prog('Ziel wird gesucht …', 4);
        dest = await geocode(dest.label);
      }
      S.lastRoute = { lat: dest.lat, lng: dest.lng, label: dest.label };
      save();
      prog('Route wird berechnet …', 8);
      const o = { lat: S.pos.lat, lng: S.pos.lng };
      const ctl = new AbortController(),
        tm = setTimeout(() => ctl.abort(), 15000);
      const j = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${o.lng.toFixed(5)},${o.lat.toFixed(5)};${dest.lng.toFixed(5)},${dest.lat.toFixed(5)}?overview=full&geometries=geojson`,
        { signal: ctl.signal }
      )
        .then(r => r.json())
        .finally(() => clearTimeout(tm));
      if (j.code !== 'Ok' || !j.routes?.length) throw new Error('Für dieses Ziel wurde keine Route gefunden.');
      const RT = j.routes[0],
        C = RT.geometry.coordinates;
      const pts = [{ lat: C[0][1], lng: C[0][0], km: 0 }];
      let acc = 0;
      for (let i = 1; i < C.length; i++) {
        acc += hav(C[i - 1][1], C[i - 1][0], C[i][1], C[i][0]);
        if (acc - pts[pts.length - 1].km >= 0.25 || i === C.length - 1)
          pts.push({ lat: C[i][1], lng: C[i][0], km: acc });
      }
      const sc = acc > 0 ? RT.distance / 1000 / acc : 1;
      pts.forEach(p => {
        p.km *= sc;
      });
      const total = RT.distance / 1000;
      // Abfragepunkte entlang der Strecke (höchstens 14, damit Tankerkönig nicht überlastet wird)
      const n = Math.min(14, Math.max(2, Math.ceil(total / 30) + 1)),
        step = total / (n - 1),
        rad = Math.min(25, Math.max(4, step / 2 + 3));
      const samples = Array.from({ length: n }, (_, i) =>
        pts.reduce((a, b) => (Math.abs(b.km - i * step) < Math.abs(a.km - i * step) ? b : a))
      );
      const found = new Map();
      for (let i = 0; i < n; i++) {
        prog(`Suche Tankstellen an der Strecke … ${i + 1} von ${n}`, 12 + (84 * i) / n);
        const sp = samples[i];
        let L = [];
        if (apiKey()) {
          if (i) await sleep(350);
          try {
            const r = await api('list.php', {
              lat: sp.lat.toFixed(5),
              lng: sp.lng.toFixed(5),
              rad: rad.toFixed(1),
              sort: 'dist',
              type: 'all',
            });
            L = (r.stations || []).map(x => ({ ...x, e5: num(x.e5), e10: num(x.e10), diesel: num(x.diesel) }));
          } catch (e) {
            if (e.offline || /api.?key/i.test(e.message) || i === 0) throw e;
          }
        } else
          L = demoStations(sp)
            .filter(x => x.dist <= rad)
            .map(x => ({ ...x, id: x.id + '-' + i }));
        if (S.at !== false && nearAT(sp)) L = L.concat(await ecFetch(sp.lat, sp.lng));
        if (S.cz !== false && nearCZ(sp)) L = L.concat(await czNearby(rad, sp).catch(() => []));
        for (const x of L) if (!found.has(x.id)) found.set(x.id, x);
        if (id !== routeReqId) return;
      }
      const f = S.fuel,
        lpk = S.cons / 100;
      const cand = [];
      for (const x of found.values()) {
        if (!x[f] || !okStation(x) || (S.open && !x.isOpen)) continue;
        let off = 1e9,
          atKm = 0;
        for (const p of pts) {
          if (Math.abs(p.lat - x.lat) > 0.04 || Math.abs(p.lng - x.lng) > 0.06) continue;
          const d = hav(p.lat, p.lng, x.lat, x.lng);
          if (d < off) {
            off = d;
            atKm = p.km;
          }
        }
        if (off > 2) continue;
        const det = off < 0.15 ? 0 : off * 2 * 1.4;
        const px = x[f] - discOf(x);
        cand.push({
          ...x,
          p: px,
          off,
          rk: atKm,
          det,
          mins: det ? (det / 45) * 60 + 2 : 1,
          cost: px * S.liters + px * det * lpk,
        });
      }
      if (!cand.length) throw new Error('Keine Tankstellen direkt an der Strecke gefunden.');
      const avg = cand.reduce((a, c) => a + c.p, 0) / cand.length;
      for (const c of cand) c.save = (avg - c.p) * S.liters - c.p * c.det * lpk;
      cand.sort((a, b) => a.cost - b.cost);
      const R = rangeKm(),
        reach = c => R == null || c.rk <= R - 15;
      const best = cand.slice(0, 12);
      const bestReach = R != null && !reach(best[0]) ? cand.find(reach) : null;
      if (bestReach && !best.includes(bestReach)) best.unshift(bestReach);
      const o2 = out();
      if (!o2) return;
      st.route = {
        dest,
        line: pts.map(p => [p.lat, p.lng]),
        total,
        dur: RT.duration,
        list: best,
        avg,
        R,
        bestReach,
        o,
        f,
      };
      st.rtSel = 0;
      if (st.rtFromMap) {
        st.rtFromMap = false;
        return showRouteMap();
      }
      const gm = c =>
        `https://www.google.com/maps/dir/?api=1&origin=${o.lat},${o.lng}&destination=${dest.lat},${dest.lng}&waypoints=${c.lat},${c.lng}&travelmode=driving`;
      // Vorschlag + Zeitleiste der Strecke
      const rec = R == null || reach(best[0]) ? best[0] : bestReach || best[0];
      const tlc = cand
          .filter(c => c.rk <= total)
          .sort((a, b) => a.cost - b.cost)
          .slice(0, 40),
        plo = Math.min(...tlc.map(c => c.p)),
        phi = Math.max(...tlc.map(c => c.p));
      const X = k => Math.max(1.5, Math.min(98.5, (k / total) * 100));
      const lvQ =
        R == null
          ? `<div class="rlv"><span>Wie voll ist dein Tank? Dann zeigt dir Tankradar, wo du spätestens tanken musst.</span><div>${LV.map(([l, x]) => `<button type="button" data-rlv="${x}">${l}</button>`).join('')}</div></div>`
          : '';
      const plan = `<div class="rplan g"><span class="rpk">Unser Vorschlag</span>
      <div class="rpm">${logo(title(rec), 'lg')}<div><b>${esc(tname(rec))}</b><small>bei km ${f0.format(rec.rk)} von ${f0.format(total)} · ${rec.det ? `+${f0.format(Math.round(rec.mins))} Min Umweg` : 'direkt an der Strecke'}</small></div><em>${priceTag({ ...rec, cap: rec.cap })}</em></div>
      <div class="rtl" aria-hidden="true"><div class="rtt">${R != null && R - 15 < total ? `<i class="rz" style="left:${X(Math.max(0, R - 15))}%"></i>` : ''}${tlc.map(c => `<i class="rd${c === rec ? ' on' : ''}" style="left:${X(c.rk)}%;--pc:${phi - plo >= 0.005 ? heatCol((c.p - plo) / (phi - plo)) : '#34c759'}"></i>`).join('')}<i class="rme" style="left:0"></i><i class="rgo" style="left:100%"></i></div>
        <div class="rtx"><span>Start</span>${R != null && R - 15 < total ? `<span class="rzl" style="left:${X(Math.max(0, R - 15))}%">Tank leer</span>` : ''}<span>Ziel · ${f0.format(total)} km</span></div></div>
      <p class="rps">${rec.save > 0.005 ? `Spart ca. <b>${eur(rec.save)}</b> ggü. dem Schnitt an der Strecke` : 'Gute Wahl an deiner Strecke'}${R != null ? (R < total ? ` · spätestens bei km ${f0.format(Math.max(0, R - 15))} tanken` : ' · dein Tank reicht bis ans Ziel') : ''}.</p>
      <a class="btn pri rpgo" href="${gm(rec)}" target="_blank" rel="noopener">${GOSVG}Mit diesem Stopp losfahren</a></div>${lvQ}`;
      const reachTxt =
        R == null
          ? ''
          : R < total
            ? `<p class="xnote" style="margin-top:12px">Du musst unterwegs tanken – spätestens bei <b>km ${f0.format(Math.max(0, R - 15))}</b> (Reichweite ≈ ${f0.format(R)} km).</p>`
            : `<p class="xnote good" style="margin-top:12px">Dein Tank reicht bis ans Ziel (≈ ${f0.format(R)} km). Tank einfach, wo’s am günstigsten ist.</p>`;
      const tl = total * lpk;
      o2.innerHTML = `<button type="button" class="btn pri rtmapb" id="rtMap"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 0v14m6-12v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>Auf der Karte ansehen</button>${plan}<div class="rsum"><b>${esc(dest.label)}</b>${km(total)} · ${dur(RT.duration * 1000)} · ${cand.length} Tankstellen an der Strecke, Ø ${f3.format(avg)} € (${FUEL[f]})<br>Sprit für die Fahrt: ≈ ${f1.format(tl)} l ≈ <b style="display:inline;font-size:inherit">${eur(tl * avg)}</b> (hin und zurück ${eur(2 * tl * avg)})</div>${reachTxt}
      ${best
        .map(
          (
            c,
            i
          ) => `<div class="rti ${i === 0 ? 'top1' : ''}"><div class="tp">${logo(title(c))}<div class="who"><b>${esc(tname(c))}${c.at ? ' · AT' : c.cz ? ' · CZ' : ''}</b>
        <span>bei km ${f0.format(c.rk)} · ${c.det ? `+${f0.format(Math.round(c.mins))} Min Umweg` : 'direkt an der Strecke'}${R != null && !reach(c) ? ' · <span style="color:var(--bad)">nicht mehr in Reichweite</span>' : bestReach && c === bestReach ? ' · <span style="color:var(--good)">günstigste in Reichweite</span>' : ''}</span>
        <span>${esc(addr(c))} ${ohSpan(c)}</span></div>
        <div class="rt"><div class="pr">${priceTag({ ...c, cap: c.cap })}</div>${c.save > 0.005 ? `<span class="sv good">${isCap(c) ? (czOld() ? 'spart ca.' : 'spart mind.') : 'spart'} ${eur(c.save)}</span>` : `<span class="sv bad">+${eur(-c.save)}</span>`}</div></div>
        <div class="acts"><a class="btn pri" href="${gm(c)}" target="_blank" rel="noopener">Route mit Stopp</a><a class="btn" href="${navUrl(c)}" target="_blank" rel="noopener">${NAVS[S.nav] || 'Apple Karten'}</a></div></div>`
        )
        .join('')}
      <p class="note">„Spart“ = ggü. dem Schnitt an der Strecke, bei ${f0.format(S.liters)} l und mit Umweg. „Route mit Stopp“ plant die Tankstelle als Zwischenziel ein.</p>`;
      o2.querySelectorAll('[data-rlv]').forEach(b =>
        b.addEventListener('click', () => {
          setLevel(+b.dataset.rlv);
          planRoute(dest);
        })
      );
    } catch (e) {
      fail(
        e.offline
          ? 'Keine Internetverbindung.'
          : e.name === 'AbortError'
            ? 'Der Routen-Dienst antwortet gerade nicht. Versuch es gleich noch mal.'
            : e.message || 'Route konnte nicht berechnet werden.'
      );
    }
  }

  // Startkarte: drei Seiten zum Wischen – Bester Deal, Günstigste, Nächste
  function heroPicks(rows, b, ref) {
    const cheap = rows.reduce(
      (a, r) => (r.p < a.p - 1e-9 || (Math.abs(r.p - a.p) < 1e-9 && (r.road ?? r.dist) < (a.road ?? a.dist)) ? r : a),
      rows[0]
    );
    const near = ref || rows.reduce((a, r) => ((r.road ?? r.dist) < (a.road ?? a.dist) ? r : a), rows[0]);
    const out = [];
    const add = (r, k) => {
      const o = out.find(x => x.r.id === r.id);
      if (o) o.also.push(k);
      else out.push({ r, k, also: [] });
    };
    add(b, st.best ? 'best' : 'top');
    add(cheap, 'cheap');
    add(near, 'near');
    if (out.length < 3) {
      const rest = rows.filter(r => !out.some(x => x.r.id === r.id) && r.save != null).sort((x, y) => y.save - x.save);
      if (rest[0]) out.push({ r: rest[0], k: 'next', also: [] });
    }
    return out.slice(0, 3);
  }
  const HK = { best: 'Bester Deal', top: 'Am besten', cheap: 'Günstigste', near: 'Nächste', next: 'Zweitbeste' };
  const HKC = { best: '#34c759', top: '#34c759', cheap: '#30b0c7', near: '#0a84ff', next: '#ff9f0a' };
  const HKI = {
    best: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
    top: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    cheap: '<path d="M12 4v16M6 14l6 6 6-6"/>',
    near: '<path d="M20 4 4 11l7 2 2 7z"/>',
    next: '<path d="M7 7h10v10M7 17 17 7"/>',
  };
  // Unterer Teil der Startkarte: Preis-Panel mit Los-Knopf und Info-Zeile
  const HMI = {
    best: '<path d="M12 4v16M5 8h14M5 8l-3 6a3 3 0 0 0 6 0zM19 8l-3 6a3 3 0 0 0 6 0z"/>',
    top: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    cheap: '<path d="M20 12 12 20l-8-8V4h8z"/><circle cx="8.5" cy="8.5" r="1.2"/>',
    near: '<path d="M20 4 4 11l7 2 2 7z"/>',
    next: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  };
  function heroBot(x) {
    const r = x.r,
      refR = st.rows.find(q => q.isRef),
      sv =
        x.k === 'top' || r.isRef
          ? '<span class="hsv ref">nächste Tankstelle</span>'
          : x.k === 'cheap' && (r.save == null || r.save <= 0.005)
            ? `<span class="hsv chp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>${refR && refR.p - r.p > 0.0005 ? `−${f1.format((refR.p - r.p) * 100)} ct/l` : EN ? 'Cheapest' : 'Günstigste'}</span>`
            : r.save == null
              ? ''
              : r.save > 0.005
                ? `<span class="hsv"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>${isCap(r) ? (czOld() ? 'spart ca.' : 'spart mind.') : 'spart'} ${eur(r.save)}</span>`
                : `<span class="hsv bad">+${eur(-r.save)}</span>`;
    const m = heroMsg(
      x,
      st.best,
      st.rows.find(q => q.isRef),
      st.avg
    );
    return `<div class="hbx"><div class="hbl">${isCap(r) ? `<span class="capb${czOld() ? ' old' : ''}">${CAPI}<span>${czOld() ? `<b>Alter Höchstpreis vom ${czOld()}</b><small>kann jetzt höher sein</small>` : '<b>Höchstpreis vom Staat</b><small>vor Ort meist günstiger</small>'}</span></span>` : `<span class="hfl">${FUEL[S.fuel]}${r.dc ? ` · inkl. −${f1.format(r.dc * 100)} ct` : ''}</span>`}<div class="hpr">${isCap(r) ? `<span class="hbis">${EN ? 'max.' : 'bis'}</span>` : ''}${price(r.p)}</div>${sv}</div>
    <a class="hgo" href="${navUrl(r)}" target="_blank" rel="noopener"><span>Los</span>${GOSVG}</a></div>
    ${closeWarn(r, x.k)}    <div class="hinf"><i class="hii" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${HMI[x.k] || HMI.next}</svg></i><div class="hit">${m}</div><button type="button" class="hshr" data-hshare="${esc(r.id)}" aria-label="${EN ? 'Share deal' : 'Deal als Bild teilen'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg></button></div>`;
  }
  // Warnung unter dem Preis: schließt vor Ankunft / wird knapp / bessere Tankstelle hat schon zu, wenn man ankommt
  const CLKI =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>';
  function closeWarn(r, k) {
    const c = closeRisk(r),
      mn = v => `${Math.max(1, Math.round(v))} Min`;
    if (c?.k === 'late')
      return `<div class="hlate late">${CLKI}<span><b>Schließt um ${c.at} – vor deiner Ankunft</b><small>Du brauchst ca. ${mn(c.eta)}. Lieber eine andere nehmen.</small></span></div>`;
    if (c?.k === 'tight')
      return `<div class="hlate tight">${CLKI}<span><b>Wird knapp: schließt um ${c.at}</b><small>Ca. ${mn(c.eta)} Fahrt – dann noch ${mn(c.c - c.eta)} Zeit.</small></span></div>`;
    const bl = st.bestLate;
    if (k === 'best' && bl)
      return `<div class="hlate info">${CLKI}<span><b>${esc(bl.brand || tname(bl))} wäre günstiger</b><small>Schließt aber um ${closeRisk(bl).at}, bevor du da bist – darum diese hier.</small></span></div>`;
    return '';
  }
  function heroMsg(x, b, ref, avg) {
    const r = x.r,
      also = x.also.map(k => HK[k].toLowerCase());
    const ct = v => `${f1.format(Math.abs(v) * 100)} ct`,
      sn = q => esc(q?.brand || tname(q)),
      T = (de, en) => (EN ? en : de),
      ok = also.length
        ? `<em class="hok"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>${T('Auch die', 'Also the')} ${also.join(' & ')}</em>`
        : '';
    if (x.k === 'best') {
      if (!ref || r.save == null) return `<b>${T('Gerechnet gegen', 'Compared with')} ${sn(ref)}</b>${ok}`;
      // Warum Bester Deal: Preisvorteil pro Liter, Umweg-Kosten
      const extra = Math.max(0, S.liters * (ref.p - r.p) - r.save);
      return `<b>${T('Warum Bester Deal?', 'Why best deal?')}</b><span>${ct(ref.p - r.p)}/l ${T('billiger als', 'cheaper than')} ${sn(ref)}${extra > 0.005 ? `, ${T('Umweg kostet', 'detour costs')} ${eur(extra)}` : ''}.</span>${ok}`;
    }
    // Ab wie vielen Litern sich eine billigere, aber weiter entfernte Tankstelle lohnt
    const worth = q => {
      if (!ref || q.isRef || q.save == null || q.save >= -0.005) return '';
      const dp = ref.p - q.p;
      if (dp <= 0.001) return '';
      const L = (S.liters * dp - q.save) / dp;
      return L <= S.tank
        ? `<span class="hw">${T('Lohnt sich erst ab ca.', 'Worth it from approx.')} ${f0.format(Math.ceil(L))} l.</span>`
        : `<span class="hw">${T('Anfahrt zu weit – lohnt sich nicht.', 'Too far – not worth the drive.')}</span>`;
    };
    if (x.k === 'top') return T('Die nächste ist schon die beste Wahl.', 'The nearest is already the best choice.');
    if (x.k === 'cheap') {
      const w = worth(r);
      if (w) return `${T('Niedrigster Preis.', 'Lowest price.')} ${w}`;
      const d = avg - r.p;
      return `${T('Niedrigster Preis', 'Lowest price')}${d > 0.0005 ? ` – ${ct(d)} ${T('unter Schnitt', 'below average')}` : ''}.`;
    }
    if (x.k === 'near') {
      const d = r.p - (b?.p ?? r.p);
      return d > 0.0005
        ? `${T('Am schnellsten da', 'Quickest to reach')} – ${ct(d)} ${T('teurer als', 'dearer than')} ${sn(b)}.`
        : T('Am schnellsten da.', 'Quickest to reach.');
    }
    return worth(r) || T('Zweitbeste Wahl, Anfahrt eingerechnet.', 'Second-best choice, drive included.');
  }
  function heroRender(hero, rows, b, ref, avg) {
    const P = heroPicks(rows, b, ref);
    const ix = Math.min(st.heroI || 0, P.length - 1);
    hero.dataset.id = P[ix].r.id;
    hero.classList.toggle('one', P.length < 2);
    hero.style.setProperty('--hk', HKC[P[ix].k]);
    const hic = k =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${HKI[k]}</svg>`;
    hero.innerHTML = `<div class="htabs" role="tablist">${P.map((x, i) => `<button type="button" role="tab" class="${i === ix ? 'on' : ''}" data-i="${i}" aria-selected="${i === ix}" style="--hk:${HKC[x.k]}">${hic(x.k)}<span>${HK[x.k]}</span></button>`).join('')}<i class="hind"></i></div>
    <div class="hsc" id="hsc">${P.map(x => `<div class="hsl" data-id="${esc(x.r.id)}" style="--hk:${HKC[x.k]}">${P.length < 2 ? `<p class="hkl">${hic(x.k)}${HK[x.k]}</p>` : ''}${xMain(x.r)}${heroBot(x)}</div>`).join('')}</div>`;
    const sc = $('hsc'),
      tabs = hero.querySelectorAll('.htabs button'),
      ind = hero.querySelector('.hind');
    const mark = (i, f) => {
      tabs.forEach((t, k) => {
        t.classList.toggle('on', k === i);
        t.setAttribute('aria-selected', k === i);
      });
      if (P[i]) hero.style.setProperty('--hk', HKC[P[i].k]);
      const t = tabs[i];
      if (t) {
        ind.style.width = t.offsetWidth + 'px';
        ind.style.transform = `translateX(${t.offsetLeft}px)`;
      }
    };
    const pos = () => {
      const w = sc.clientWidth || 1;
      const f = sc.scrollLeft / w;
      const a = Math.floor(f),
        bb = Math.min(P.length - 1, a + 1),
        t = f - a;
      const A = tabs[a],
        B = tabs[bb];
      if (A && B) {
        ind.style.width = A.offsetWidth + (B.offsetWidth - A.offsetWidth) * t + 'px';
        ind.style.transform = `translateX(${A.offsetLeft + (B.offsetLeft - A.offsetLeft) * t}px)`;
      }
      fitH(a, bb, t);
      const i = Math.round(f);
      if (i !== st.heroI) {
        st.heroI = i;
        hero.dataset.id = P[i]?.r.id || '';
        renderSticky();
        // Rahmen der Auswahl in der Farbe der gewählten Schrift
        if (P[i]) hero.style.setProperty('--hk', HKC[P[i].k]);
        tabs.forEach((t, k) => {
          t.classList.toggle('on', k === i);
          t.setAttribute('aria-selected', k === i);
        });
      }
    };
    // Karte nur so hoch wie die gerade gezeigte Option – kein leerer Platz unten
    const sl = [...sc.children];
    const fitH = (a, bb, t) => {
      const ha = sl[a]?.offsetHeight,
        hb = sl[bb]?.offsetHeight ?? ha;
      if (ha) sc.style.height = Math.round(ha + (hb - ha) * t) + 'px';
    };
    requestAnimationFrame(() => {
      sc.style.scrollBehavior = 'auto';
      sc.scrollLeft = ix * sc.clientWidth;
      sc.style.scrollBehavior = '';
      mark(ix);
      fitH(ix, ix, 0);
    });
    sc.addEventListener('scroll', () => requestAnimationFrame(pos), { passive: true });
    hero.querySelector('.htabs').addEventListener('click', e => {
      const t = e.target.closest('[data-i]');
      if (!t) return;
      e.stopPropagation();
      sc.scrollTo({ left: +t.dataset.i * sc.clientWidth, behavior: 'smooth' });
    });
  }

  // Was rechts unter dem Preis steht (Einstellung „Liste & Anzeige“)
  function rightVal(r) {
    if (S.right === 'full') return `<span class="sv ref">${eur(r.p * S.liters)}</span>`;
    if (S.right === 'diff' && st.avg) {
      const d = Math.round((r.p - st.avg) * 100);
      return `<span class="sv ${d < 0 ? 'good' : d > 0 ? 'bad' : 'ref'}">${d ? (d < 0 ? '−' : '+') + Math.abs(d) + ' ct' : 'Ø'}</span>`;
    }
    return r.isRef
      ? `<span class="sv ref">nächste</span>`
      : r.save > 0.005
        ? `<span class="sv good">${isCap(r) ? (czOld() ? 'spart ca.' : 'spart mind.') : 'spart'} ${eur(r.save)}</span>`
        : `<span class="sv bad">+${eur(-r.save)}</span>`;
  }
  // Startkarte, wenn keine Tankstelle passt: Grund nennen und den nächsten Schritt anbieten
  function emptyHero() {
    const btn = (act, txt) => `<button type="button" class="pillbtn" data-hact="${act}">${txt}</button>`;
    if (st.err && !st.stations.length)
      return `<p class="lbl">Gerade keine Preise</p><div class="who"><b>Preise konnten nicht geladen werden</b><span>${esc(st.err)}</span></div><div class="hacts">${btn('retry', 'Noch mal versuchen')}</div>`;
    const amen = (S.amen || []).length,
      next = [10, 25, 50].find(r => r > S.rad);
    const why = amen
      ? `Keine mit ${(S.amen || []).map(k => AMEN[k]?.[1] || k).join(' und ')} eingetragen.`
      : S.h24
        ? 'Keine, die rund um die Uhr offen ist.'
        : S.open
          ? 'Gerade hat keine geöffnet.'
          : 'Hier meldet gerade keine Tankstelle einen Preis.';
    const acts = [
      next ? btn('rad' + next, `Umkreis ${next} km`) : '',
      amen
        ? btn('amen', 'Filter entfernen')
        : S.h24
          ? btn('h24', '„24 h“ aus')
          : S.open
            ? btn('open', 'Auch geschlossene')
            : '',
    ].join('');
    return `<p class="lbl">Keine Treffer</p><div class="who"><b>Nichts im Umkreis von ${S.rad} km</b><span>${why}</span></div>${acts ? `<div class="hacts">${acts}</div>` : ''}`;
  }
  function render() {
    if (segDrag) {
      renderLater = true;
      return;
    }
    renderLoc();
    renderControls();
    try {
      renderTip();
    } catch (e) {
      console.warn(e);
    }
    const B = [];
    // Ohne geladene Tankstellen erklärt die Startkarte den Fehler selbst
    const errInHero = st.err && S.pos && !st.stations.length && !st.loading;
    if (st.err && !errInHero) {
      const act = { retry: 'Noch mal', search: 'Ort suchen' }[st.errAct];
      B.push(
        `<div class="banner g err"><p>${esc(st.err)}</p>${act ? `<button type="button" class="pillbtn" data-act="${st.errAct}">${act}</button>` : ''}</div>`
      );
    }
    if (st.demo && !st.loading)
      B.push(
        `<div class="banner g"><div><b>Beispielpreise</b><p>Echte Preise sind gerade nicht verfügbar.</p></div></div>`
      );
    if (st.cmp && findRow(st.cmp))
      B.push(
        `<div class="banner g cmpb"><div><b>Vergleichen mit ${esc(tname(findRow(st.cmp)))}</b><p>Tippe eine zweite Tankstelle an.</p></div><button type="button" class="pillbtn" id="cmpX">Abbrechen</button></div>`
      );
    $('banner').innerHTML = B.join('');
    if ($('cmpX'))
      $('cmpX').onclick = () => {
        st.cmp = null;
        render();
      };

    const rows = st.rows,
      ref = st.ref,
      hero = $('hero');
    $('btnRef').classList.toggle('busy', st.loading);
    if (!S.pos) {
      hero.innerHTML = `<p class="lbl">Los geht's</p><div class="who"><b>Wo bist du?</b><span>Tippe oben auf den Pfeil für deinen Standort – oder such nach einem Ort.</span></div>`;
    } else if (st.loading && !rows.length) {
      hero.innerHTML = SKHERO;
      hero.dataset.id = '';
    } else if (!rows.length) {
      hero.innerHTML = emptyHero();
      hero.dataset.id = '';
    } else {
      const b = st.best || ref;
      const avg = rows.reduce((s, r) => s + r.p, 0) / rows.length;
      st.avg = avg;
      heroRender(hero, rows, b, ref, avg);
    }
    for (const f of [
      renderLevel,
      renderFavs,
      renderWeek,
      renderDrive,
      renderGreet,
      renderTiles,
      renderQuick,
      renderSticky,
      goCheck,
    ]) {
      try {
        f();
      } catch (e) {
        console.warn(e);
      }
    }
    $('tip').hidden = S.cards.tip === false || S.tab !== 'start' || !!S.tiles;
    $('lvl').hidden = S.cards.lvl === false || !!S.tiles;
    $('flow').hidden = true;
    if (!st.loading) {
      setTimeout(loadRoutes, 0);
      setTimeout(queueHours, 400);
      if (S.h24) setTimeout(load24, 0);
      if ((S.amen || []).length) setTimeout(loadAmen, 0);
    }
    if (S.tab === 'map') renderMap();
    if (S.tab === 'favs') renderFavPage();
    if (st.mini) renderMini();
    if (st.tourNext && rows.length && !sheet.classList.contains('on') && (!S.tab || S.tab === 'start')) {
      st.tourNext = false;
      setTimeout(() => {
        if (!sheet.classList.contains('on')) startTour();
        else st.tourNext = true;
      }, 1400);
    }
    clearTimeout(st.alT);
    st.alT = setTimeout(() => {
      try {
        alarmCheck();
        openShared();
        famImport();
      } catch (e) {
        console.warn(e);
      }
    }, 600);

    // Länder-Umschalter: nur wenn Tankstellen aus mehr als einem Land da sind
    const allRows = rows,
      cs = [...new Set(allRows.map(ctyOf))];
    const lf = cs.length > 1 && S.ctry && cs.includes(S.ctry) ? S.ctry : 'all';
    {
      const cr = $('ctyRow'),
        opts = [['all', 'Alle'], ...['de', 'at', 'cz'].filter(c => cs.includes(c)).map(c => [c, CTY[c]])];
      cr.hidden = cs.length < 2;
      const h =
        cs.length < 2
          ? ''
          : `<div class="cty" id="ctySeg" role="group" aria-label="Land">${opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${v === lf}" aria-label="${l}" title="${l}">${v === 'all' ? '<i class="fsv fall" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.5 2.5 13.5 0 16M12 4c-2.5 2.5-2.5 13.5 0 16"/></svg></i>' : FLG(v)}</button>`).join('')}</div>`;
      if (cr._h !== h) {
        cr.innerHTML = h;
        cr._h = h;
      }
    }
    const out = renderList(lf === 'all' ? allRows : allRows.filter(r => ctyOf(r) === lf));
    try {
      rollPrices();
    } catch (e) {
      console.warn(e);
    }
    return out;
  }
  /* Rollende Preis-Ziffern: ändert sich ein Preis, rollen die geänderten Ziffern wie auf einer Anzeigetafel */
  const ROLLP = new Map(),
    ROLLA = new Map();
  function rollPrices() {
    const els = document.querySelectorAll('#list .st[data-id] .pr, #favs .fav[data-id] .pr, #hero [data-id] .hpr');
    const ok = motionOK() && document.visibilityState === 'visible';
    for (const el of els) {
      const id = el.closest('[data-id]')?.dataset.id;
      if (!id) continue;
      const key = (el.closest('#hero') ? 'h' : el.closest('#favs') ? 'f' : 'l') + '|' + id + '|' + S.fuel;
      const txt = el.textContent.replace(/\s+/g, ''),
        prev = ROLLP.get(key);
      ROLLP.set(key, txt);
      if (!ok || el._roll) continue;
      // Läuft für diesen Preis gerade eine Animation (Liste wurde neu gezeichnet)? Dann an der Stelle weitermachen.
      let A = ROLLA.get(key),
        el0 = 0;
      if (prev != null && prev !== txt && prev.length === txt.length) {
        A = { old: prev, t: Date.now(), to: txt };
        ROLLA.set(key, A);
      } else if (A && A.to === txt && Date.now() - A.t < 950) el0 = Date.now() - A.t;
      else continue;
      const old = A.old;
      const ov = parseFloat(old.replace(/[^\d,.]/g, '').replace(',', '.')),
        nv = parseFloat(txt.replace(/[^\d,.]/g, '').replace(',', '.')),
        up = nv > ov;
      const clean = el.innerHTML;
      let i = 0;
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT),
        nodes = [];
      while (tw.nextNode()) nodes.push(tw.currentNode);
      for (const n of nodes) {
        const t = n.nodeValue,
          f = document.createDocumentFragment();
        for (const ch of t) {
          if (/\s/.test(ch)) {
            f.appendChild(document.createTextNode(ch));
            continue;
          }
          const oc = old[i++];
          if (/\d/.test(ch) && /\d/.test(oc) && oc !== ch) {
            const a = +oc,
              b = +ch,
              seq = [];
            for (let d = a; ; d = (d + (up ? 1 : 9)) % 10) {
              seq.push(d);
              if (d === b) break;
            }
            const w = document.createElement('span');
            w.className = 'rd';
            const c = document.createElement('span');
            c.className = 'rdc';
            c.style.setProperty('--n', seq.length - 1);
            c.style.setProperty('--d', Math.min(900, 420 + seq.length * 45) + 'ms');
            if (el0) c.style.animationDelay = -el0 + 'ms';
            seq.forEach(d => {
              const s = document.createElement('span');
              s.textContent = d;
              c.appendChild(s);
            });
            w.appendChild(c);
            f.appendChild(w);
          } else f.appendChild(document.createTextNode(ch));
        }
        n.replaceWith(f);
      }
      el._roll = 1;
      el.classList.add('rolling', up ? 'pup' : 'pdn');
      setTimeout(
        () => {
          el._roll = 0;
          if (el.isConnected) {
            el.innerHTML = clean;
            el.classList.remove('rolling');
            setTimeout(() => el.classList.remove('pup', 'pdn'), 900);
          }
        },
        Math.max(150, 1100 - el0)
      );
    }
  }
  /* ---------- App-Tour: zeigt Schritt für Schritt die wichtigsten Stellen ---------- */
  const TOUR = [
    [
      '#hero',
      'Bester Deal',
      'Hier steht immer die Tankstelle, bei der du mit Anfahrt am meisten sparst. Wisch zur Seite für die günstigste und die nächste.',
    ],
    [
      '#tCtl',
      'Sorte & Filter',
      'Wähle Super 95, E10 oder Diesel, stell den Umkreis ein und filtere nach Marken, Waschanlage oder Shop.',
    ],
    [
      '#list .st',
      'Wischen in der Liste',
      'Nach links wischen = Favorit, nach rechts = Route. Antippen zeigt alle Details zur Tankstelle.',
    ],
    [
      '#weekR',
      'Dein Preis-Radar',
      'Zeigt, wann es in den nächsten 24 Stunden wohl günstiger wird – und wie die letzte Woche lief.',
    ],
    [
      '#tabs',
      'Karte & Favoriten',
      'Unten wechselst du zur Karte mit allen Preisen und zu deinen gespeicherten Tankstellen.',
    ],
    [
      '#btnSet',
      'Einstellungen',
      'Hier stellst du Auto, Verbrauch, Design und vieles mehr ein. Tipp: Oben runterziehen aktualisiert die Preise.',
    ],
  ];
  function startTour() {
    if ($('tour')) return;
    const steps = TOUR.filter(([q]) => {
      const e = document.querySelector(q);
      return e && !e.hidden && e.getClientRects().length > 0 && !e.closest('[hidden]');
    });
    if (!steps.length) return;
    const T = document.createElement('div');
    T.id = 'tour';
    T.setAttribute('role', 'dialog');
    T.setAttribute('aria-label', 'App-Tour');
    T.innerHTML = `<div class="thole"></div><div class="tbub"><div class="tbt"><span class="tbn"></span><button type="button" class="tbx">Überspringen</button></div><b class="tbh"></b><p class="tbp"></p><div class="tbf"><div class="tbd">${steps.map(() => '<i></i>').join('')}</div><button type="button" class="btn pri tbg">Weiter</button></div></div>`;
    document.body.appendChild(T);
    document.body.classList.add('touron');
    let i = 0;
    const end = () => {
      S.tour = 1;
      save();
      T.classList.remove('on');
      document.body.classList.remove('touron');
      setTimeout(() => T.remove(), 350);
      removeEventListener('resize', place);
    };
    const place = () => {
      const el = document.querySelector(steps[i][0]);
      if (!el) return;
      const r = el.getBoundingClientRect(),
        pad = 8,
        H = T.querySelector('.thole'),
        B = T.querySelector('.tbub'),
        bh = B.offsetHeight;
      // Große Bereiche: nur den oberen Teil zeigen, damit die Sprechblase darunter Platz hat
      const top = Math.max(6, r.top - pad),
        room = innerHeight - bh - 40,
        h = Math.min(
          r.height + pad * 2,
          top + r.height + pad * 2 > room && r.top > innerHeight / 2 ? r.height + pad * 2 : Math.max(120, room - top)
        );
      Object.assign(H.style, {
        left: r.left - pad + 'px',
        top: top + 'px',
        width: r.width + pad * 2 + 'px',
        height: h + 'px',
        borderRadius: Math.min(30, parseFloat(getComputedStyle(el).borderTopLeftRadius) + pad || 24) + 'px',
      });
      const below = top + h + 14,
        above = top - bh - 14;
      B.style.top =
        (below + bh < innerHeight - 10 ? below : above > 10 ? above : Math.max(10, innerHeight - bh - 110)) + 'px';
    };
    const show = () => {
      const [q, h, p] = steps[i],
        el = document.querySelector(q);
      T.querySelector('.tbn').textContent = `${i + 1} von ${steps.length}`;
      T.querySelector('.tbh').textContent = h;
      T.querySelector('.tbp').textContent = p;
      T.querySelectorAll('.tbd i').forEach((d, k) => d.classList.toggle('on', k === i));
      T.querySelector('.tbg').textContent = i === steps.length - 1 ? 'Los geht’s' : 'Weiter';
      const fixed = getComputedStyle(el).position === 'fixed' || !!el.closest('.tabs');
      if (!fixed) {
        const r = el.getBoundingClientRect(),
          y = scrollY + r.top;
        if (r.top < 90 || r.bottom > innerHeight - 260)
          scrollTo({
            top: y < 200 ? 0 : y - Math.max(90, (innerHeight - 260 - r.height) / 2),
            behavior: motionOK() ? 'smooth' : 'auto',
          });
      }
      T.querySelector('.tbub').classList.remove('in');
      setTimeout(
        () => {
          place();
          T.querySelector('.tbub').classList.add('in');
        },
        fixed ? 60 : 420
      );
    };
    T.querySelector('.tbg').onclick = () => {
      haptic();
      if (++i >= steps.length) end();
      else show();
    };
    T.querySelector('.tbx').onclick = end;
    T.addEventListener('keydown', e => {
      if (e.key === 'Escape') end();
    });
    addEventListener('resize', place);
    requestAnimationFrame(() => {
      T.classList.add('on');
      show();
      T.querySelector('.tbg').focus({ preventScroll: true });
    });
  }
  const CTY = { de: 'Deutschland', at: 'Österreich', cz: 'Tschechien' };
  const ctyOf = r => (/^at-/.test(String(r.id)) ? 'at' : /^cz-/.test(String(r.id)) ? 'cz' : 'de');
  function renderList(rows) {
    $('count').textContent =
      S.pos && st.loading && !rows.length
        ? 'Tankstellen werden gesucht …'
        : S.pos
          ? `${rows.length} ${rows.length === 1 ? 'Tankstelle' : 'Tankstellen'}`
          : 'Tankstellen';
    $('upd').innerHTML =
      (st.at ? `${S.rad} km · Ø ${st.avg ? price(st.avg) : '–'} · ${ago(st.at)}` : '') +
      (navigator.onLine === false ? '<span class="offl">OFFLINE</span>' : '');

    const list = $('list');
    if (st.loading && !rows.length) list.innerHTML = SKROW.repeat(5);
    else if (!rows.length)
      list.innerHTML =
        S.pos && !st.loading && !(st.err && !st.stations.length)
          ? `<li class="empty g">Keine Tankstelle passt zu deinen Filtern.</li>`
          : '';
    else
      list.innerHTML = rows
        .slice(0, st.shown)
        .map(r => {
          const sv = rightVal(r);
          const tags =
            (st.best && r.id === st.best.id ? '<span class="tag best">Bester Deal</span>' : '') +
            (c =>
              c?.k === 'late'
                ? `<span class="tag late">zu, bevor du da bist</span>`
                : c?.k === 'tight'
                  ? `<span class="tag tight">knapp · zu um ${c.at}</span>`
                  : '')(closeRisk(r)) +
            (r.p === st.cheap && !isCap(r) ? '<span class="tag cheap">Günstigste</span>' : '') +
            (isCap(r)
              ? czOld()
                ? `<span class="capn old">${CAPI}vom ${czOld()} – kann höher sein</span>`
                : `<span class="capn">${CAPI}vor Ort oft günstiger</span>`
              : '') +
            (st.goal && r.p <= st.goal + 1e-9 ? '<span class="tag goal">Zielpreis</span>' : '') +
            (S.likeB[bk(r)] ? '<span class="tag like">♥ Lieblingsmarke</span>' : '');
          return `<li><button type="button" class="st g" data-id="${esc(r.id)}">${logo(title(r))}
      <div class="mid"><div class="nm"><span class="nmt">${esc(title(r))}</span>${flag(r)}${S.favs[r.id] ? '<span class="star" aria-label="Favorit">★</span>' : ''}</div>${(a => (a ? `<div class="ad">${esc(a)}</div>` : ''))(listAddr(r))}
      <div class="meta"><span>${distTxt(r)}</span></div>${ohSpan(r) || tags ? `<div class="ohrow">${ohSpan(r).replace('· ', '')}${tags}</div>` : ''}</div>
      <div class="rt">${isCap(r) ? `<span class="capl${czOld() ? ' old' : ''}">${czOld() ? 'alter Höchstpreis' : 'Höchstpreis'}</span>` : ''}<div class="prl">${trendArrow(r)}<div class="pr">${priceTag(r)}</div></div>${sv}</div></button></li>`;
        })
        .join('');
    const lk =
      rows
        .slice(0, 8)
        .map(r => r.id)
        .join() +
      S.fuel +
      S.sort +
      (S.ctry || '');
    if (lk !== lastListKey && rows.length) {
      lastListKey = lk;
      list.classList.remove('enter');
      void list.offsetWidth;
      list.classList.add('enter');
      clearTimeout(list._t);
      list._t = setTimeout(() => list.classList.remove('enter'), 900);
    }
    $('more').hidden = rows.length <= 4;
    $('more').textContent = st.shown >= rows.length ? 'Weniger anzeigen' : `Alle ${rows.length} Tankstellen anzeigen`;
    $('more').classList.toggle('up', st.shown >= rows.length);
  }

  /* ---------- Sheet ---------- */
  const sheet = $('sheet');
  let lastFocus = null;
  // Kopfzeile im Sheet: Zurück-Taste und kleiner Titel beim Scrollen (wie in iOS)
  function sheetNav() {
    const pg = sheet.dataset.mode === 'settings' ? $('sheetBody').querySelector('.spg:not([hidden])') : null;
    const bk = sheet.dataset.mode !== 'settings' && sheet.dataset.back; // Unterseite aus den Einstellungen (z. B. Rabatte)
    const sub = (pg && pg.dataset.pg !== 'main') || !!bk;
    $('sheetBack').hidden = !sub;
    const bt = $('sheetBackT');
    if (bt) bt.textContent = bk === 'fills' ? (EN ? 'Savings' : 'Ersparnis') : EN ? 'Settings' : 'Einstellungen';
    const h2 = pg?.querySelector('h2') || (bk ? $('sheetBody').querySelector('h2') : null);
    $('sheetTitle').textContent = h2?.textContent || '';
    $('grab').classList.toggle('ttl', !!h2 && sheet.scrollTop > 46);
  }
  function openSheet(html, label) {
    html = EF(html);
    if (!sheet.classList.contains('on')) lastFocus = document.activeElement;
    $('sheetBody').innerHTML = html;
    sheet.setAttribute('aria-label', label);
    sheet.classList.toggle('tall', sheet.dataset.mode === 'settings');
    sheet.scrollTop = 0;
    sheet.style.transform = '';
    const fresh = !sheet.classList.contains('on');
    if (fresh) {
      document.querySelector('.wrap').style.transformOrigin = `50% ${scrollY + innerHeight * 0.45}px`;
      sheet.classList.add('opening');
      clearTimeout(sheet._op);
      sheet._op = setTimeout(() => sheet.classList.remove('opening'), 700);
    }
    sheet.classList.add('on');
    $('scrim').classList.add('on');
    document.body.classList.add('lock', 'sheeton');
    sheetNav();
    setTimeout(() => $('sheetX').focus({ preventScroll: true }), 60);
  }
  function closeSheet() {
    delete sheet.dataset.back;
    sheet.classList.remove('on');
    $('scrim').classList.remove('on');
    document.body.classList.remove('lock', 'sheeton', 'sheetdrag');
    document.body.style.removeProperty('--bs');
    sheet.style.transform = '';
    if (sheet.dataset.mode === 'settings') loadStations(apiKey() !== sheet.dataset.key || sheet.dataset.reload === '1');
    if (sheet.dataset.mode === 'setup') {
      S.suDone = 2;
      save();
      st.tourNext = !S.tour;
      if (!S.pos) locate();
    }
    if (sheet.dataset.mode === 'welcome' && !S.onb) {
      S.onb = 1;
      st.tourNext = !S.tour;
      save();
      if (!S.pos) locate();
    }
    if (sheet.dataset.mode === 'locask' && !S.locAsked) {
      S.locAsked = Date.now();
      save();
      if (S.pos) loadStations();
      else render();
    }
    sheet.dataset.mode = '';
    lastFocus?.focus?.({ preventScroll: true });
  }

  const starSVG = on =>
    `<svg viewBox="0 0 24 24" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>`;
  function toggleFav(r) {
    if (S.favs[r.id]) delete S.favs[r.id];
    else
      S.favs[r.id] = {
        id: r.id,
        brand: r.brand,
        name: r.name,
        street: r.street,
        houseNumber: r.houseNumber,
        postCode: r.postCode,
        place: r.place,
        lat: r.lat,
        lng: r.lng,
        at: !!r.at,
        cz: !!r.cz,
      };
    save();
    if (!st.demo && S.favs[r.id]) record([r]);
    render();
    const b = $('favBtn'),
      on = !!S.favs[r.id];
    if (b && b.classList.contains('ic')) {
      b.classList.toggle('on', on);
      b.innerHTML = starSVG(on);
      b.classList.remove('pop');
      void b.offsetWidth;
      b.classList.add('pop');
      b.setAttribute('aria-label', on ? 'Favorit entfernen' : 'Als Favorit speichern');
    } else if (b) {
      b.classList.toggle('on', on);
      b.textContent = on ? '★ Favorit – entfernen' : '☆ Als Favorit speichern';
    }
    toast(on ? 'Als Favorit gespeichert' : 'Favorit entfernt');
  }

  function showDetail(id) {
    if (st.cmp && st.cmp !== String(id) && findRow(st.cmp) && findRow(id)) return showCompare(st.cmp, id);
    const r = findRow(id);
    if (!r) return;
    sheet.dataset.mode = 'detail';
    sheet.dataset.id = r.id;
    const fav = !!S.favs[r.id];
    const pts = stationSeries(r);
    const o = openInfo(r);
    const open = `<span class="pill ${o ? o.s : 'ok'}" id="dOpen">${o ? o.txt.charAt(0).toUpperCase() + o.txt.slice(1) : r.cz ? 'Öffnungszeiten unbekannt' : 'Geöffnet'}</span>`;
    const way2 = r.road != null ? `${Math.max(1, Math.round(r.min))} Min · ${km(r.road)}` : wkm(r);
    const capP = f => (r.cz && r.cap?.[f] ? `<span class="mx">${EN ? 'max.' : 'bis'}</span>` : '') + price(r[f]);
    const tr = trend(r).replace(/<[^>]+>/g, ''),
      trUp = tr.startsWith('▲'),
      trTxt = tr
        ? `<em class="dtr ${trUp ? 'up' : 'dn'}" title="${trUp ? 'teurer' : 'günstiger'} als beim letzten Preis"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${trUp ? 'M12 19V5M6 11l6-6 6 6' : 'M12 5v14M6 13l6 6 6-6'}"/></svg>${tr.slice(2)} ${trUp ? 'teurer' : 'günstiger'}</em>`
        : '';
    const others = ['e5', 'e10', 'diesel'].filter(f => f !== S.fuel);
    const k = NAVS[S.nav] ? S.nav : 'apple';
    const html = `
    <div class="dhero bc" id="dHero" style="${heroStyle(title(r))}"><div class="dvh"><div class="dlg">${logo(title(r), 'lg')}${r.at ? `<span class="dfl" title="Österreich">${FLG('at')}</span>` : r.cz ? `<span class="dfl" title="Tschechien">${FLG('cz')}</span>` : ''}</div><div class="t"><h2>${esc(title(r))}</h2><p>${esc(addr(r))}</p></div></div>
    <div class="pills dmeta">${open}<span class="pill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 17h14M6.5 17l1.8-5.5h7.4l1.8 5.5"/><circle cx="8" cy="18.5" r="1.4"/><circle cx="16" cy="18.5" r="1.4"/></svg>${way2}</span></div>
    <div class="dvp dprice">
      <div class="main"><span class="dpl">${FUEL[S.fuel]}</span><b>${r[S.fuel] ? price(r[S.fuel] - (r.dc || 0)) : '–'}</b><small>${r.dc ? `<em class="ddc">inkl. −${f1.format(r.dc * 100)} ct Rabatt</em>` : r.cz && r.cap?.[S.fuel] ? (czOld() ? `<em class="cold">Alter Höchstpreis vom ${czOld()} – seitdem gibt es keinen neuen, der Preis kann jetzt höher sein</em>` : '<em>Amtlicher Höchstpreis</em>') : tr ? trTxt : st.at ? `<em class="dtr"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>Stand ${ago(st.at)}</em>` : ''}</small></div>
      <div class="oth">${others.map(f => `<button type="button" data-f="${f}" ${r[f] ? '' : 'disabled'}><span>${FUEL[f]}</span><b>${r[f] ? capP(f) : '–'}</b><i class="chev" aria-hidden="true">›</i></button>`).join('')}</div>
    </div>
    <div class="dva">
      <a class="btn pri" href="${navUrl(r, k)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 3 10.5l7.2 2.3L12.5 20z" fill="currentColor"/></svg>Route</a>
      <button type="button" class="ic favbtn ${fav ? 'on' : ''}" id="favBtn" aria-label="${fav ? 'Favorit entfernen' : 'Als Favorit speichern'}">${starSVG(fav)}</button>
      <button type="button" class="ic" id="shareBtn" aria-label="Teilen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg></button>
    </div>
    <p class="dvo din"><span>Öffnet ${NAVS[k]} · auch in</span>${Object.keys(NAVS)
      .filter(x => x !== k)
      .map(x => `<a href="${navUrl(r, x)}" target="_blank" rel="noopener">${NAVS[x]}</a>`)
      .join('')}</p>
    </div>
    <div class="dvx"><button type="button" id="fillBtn"><i class="g1">${FILLSVG}</i><span><b>Hier getankt</b><small>Ersparnis zählen</small></span></button><button type="button" id="cmpBtn"><i class="g2">${CMPSVG}</i><span><b>${st.cmp && st.cmp !== String(r.id) && findRow(st.cmp) ? 'Jetzt vergleichen' : 'Vergleichen'}</b><small>${st.cmp && st.cmp !== String(r.id) && findRow(st.cmp) ? 'mit ' + esc(tname(findRow(st.cmp))) : 'mit einer zweiten'}</small></span></button></div>
    <div id="fillF" hidden></div>
    ${tripCard(r)}
    <section class="dvc damc" id="dAmC" hidden><h3 class="dsh">${ARI('#5856d6', '<path d="M4 7h16M4 12h16M4 17h10"/>')}<span>Ausstattung<small>Was es hier gibt</small></span><em class="amn" id="dAmN"></em></h3><div class="amg" id="dAm"></div><p class="amsrc"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6.5v13.5L9 17.5l6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/></svg>Laut OpenStreetMap – kann unvollständig sein</p></section>
    ${histCard(r, pts)}
    ${r.at ? `<p class="hint">Preis von E-Control. Österreich meldet nur Super 95 – gilt hier für E5 und E10.</p>` : ''}
    ${st.demo ? '<p class="hint">Das sind Beispielpreise, keine echte Tankstelle.</p>' : `<button type="button" class="dhide" id="hideSBtn">${XSVG}<span>Tankstelle ausblenden</span></button>`}`;
    openSheet(html, title(r));
    heroTint(title(r), $('dHero'));
    const drawFlow = () =>
      fillFlow($('dFlow'), pts, 7, { noon: regime() === 'r12', end: st.demo ? 0 : HIST.seen[r.id] });
    drawFlow();
    histWire(drawFlow);
    $('favBtn').addEventListener('click', () => toggleFav(r));
    if (!st.demo && !String(r.id).startsWith('demo-') && S.osmA !== false && r.lat)
      amenities(r).then(a => {
        if (!a || !a.length || sheet.dataset.id !== String(r.id) || !$('dAm')) return;
        $('dAm').innerHTML = amBento(a)
          .map(([k, w]) => {
            const [c, p] = AMI[k] || ['#8e8e93', '<circle cx="12" cy="12" r="3"/>'];
            return `<div class="amt a${w}" style="--ac:${c}"><i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg></i><span>${AMEN[k][1].replace(/^(Karten|Wasch|Lade)/, '$1&shy;')}</span></div>`;
          })
          .join('');
        $('dAmN').textContent = a.length === 1 ? '1 Extra' : `${a.length} Extras`;
        $('dAmC').hidden = false;
      });
    $('shareBtn').addEventListener('click', () => share(r));
    $('hideSBtn')?.addEventListener('click', () => {
      S.hideS = { ...(S.hideS || {}), [String(r.id)]: tname(r) };
      save();
      haptic('ok');
      closeSheet();
      compute();
      render();
      toast(`${tname(r)} ausgeblendet – zurückholen unter Filter`);
    });
    $('cmpBtn').addEventListener('click', () => {
      const o = st.cmp && st.cmp !== String(r.id) ? findRow(st.cmp) : null;
      if (o) return showCompare(o.id, r.id);
      st.cmp = String(r.id);
      closeSheet();
      render();
      toast('Tippe jetzt eine zweite Tankstelle an');
    });
    $('fillBtn').addEventListener('click', () => {
      const f = $('fillF');
      if (!f.hidden) {
        f.hidden = true;
        return;
      }
      f.innerHTML = `<div class="fillf"><label for="fillL">Wie viel hast du getankt?</label><div class="fillrow"><input id="fillL" type="number" inputmode="decimal" min="1" max="200" step="0.1" value="${f0.format(S.liters)}"><span>Liter</span><button type="button" class="btn pri" id="fillOk">Speichern</button></div><p class="amsrc">Tankradar merkt sich, wie viel du gegenüber dem Durchschnitt im Umkreis gespart hast.</p></div>`;
      f.hidden = false;
      if (motionOK() && f.animate) {
        grow(f, 0, f.offsetHeight, 340);
        fadeKids([...f.firstElementChild.children], 40);
      }
      $('fillL').focus();
      $('fillL').select();
      $('fillOk').addEventListener('click', () => {
        const l = parseFloat(String($('fillL').value).replace(',', '.'));
        if (!(l > 0 && l < 250)) {
          toast('Bitte die Liter eingeben, z. B. 40');
          return;
        }
        const avg = st.avg || st.ref?.p || r.p;
        const ys0 = yearSave();
        S.fills = [
          ...(S.fills || []),
          { t: Date.now(), id: String(r.id), n: tname(r), p: r.p, l, avg, f: S.fuel },
        ].slice(-200);
        save();
        if (ys0 < (S.saveGoal || 100) && yearSave() >= (S.saveGoal || 100))
          setTimeout(() => {
            confetti();
            haptic('ok');
            toast(`Spar-Ziel ${new Date().getFullYear()} erreicht! 🎉`);
          }, 700);
        const sv = (avg - r.p) * l,
          ys = yearSave(),
          k = sv > 0.005 ? 'fgd' : sv < -0.005 ? 'fbd' : 'feq';
        // Ergebnis direkt hier zeigen statt nur kurz als Hinweis
        f.innerHTML = `<div class="fillok ${k}">
          <i class="fok">${FILLSVG}</i>
          <b>${EN ? 'Filled up at' : 'Getankt bei'} ${esc(tname(r))}</b>
          <span class="fosum">${f1.format(l)} l · ${eur(r.p * l)}</span>
          <p class="fosv">${
            k === 'fgd'
              ? EN
                ? `You saved <em>${eur(sv)}</em>`
                : `Du hast <em>${eur(sv)}</em> gespart`
              : k === 'fbd'
                ? `<em>${eur(-sv)}</em> mehr als der Schnitt im Umkreis`
                : 'Genau so viel wie der Schnitt im Umkreis'
          }</p>
          <small>${ys > 0.005 ? `Dieses Jahr schon ${eur(ys)} gespart` : 'Verglichen mit dem Durchschnittspreis in deiner Nähe'}</small>
          <button type="button" class="fundo" id="fillUndo">Rückgängig</button>
        </div>`;
        render();
        haptic('ok');
        checkBadges?.();
        $('fillUndo').addEventListener('click', () => {
          S.fills = S.fills.slice(0, -1);
          save();
          render();
          f.hidden = true;
          toast('Eintrag entfernt');
        });
      });
    });
    tripWire(r);
    $('sheetBody')
      .querySelectorAll('.dvp [data-f]')
      .forEach(b =>
        b.addEventListener('click', () => {
          S.fuel = b.dataset.f;
          save();
          compute();
          render();
          showDetail(r.id);
        })
      );
    if (!hrsOf(r) && apiKey() && !st.demo && !r.at && !r.cz && !String(r.id).startsWith('demo-') && !hrsFresh(r.id))
      fetchHoursDE(r.id).then(h => {
        if (!h || sheet.dataset.id !== String(r.id) || !$('dOpen')) return;
        const o = openInfo(r);
        if (o) {
          $('dOpen').className = 'pill ' + o.s;
          $('dOpen').textContent = o.txt.charAt(0).toUpperCase() + o.txt.slice(1);
        }
        render();
      });
  }

  // Ausstattung abwechslungsreich anordnen: Reihen mit zwei breiten (je 3 von 6 Spalten) und drei kleinen Kacheln
  // im Wechsel; lange Namen kommen in die breiten Kacheln, eine einzelne Kachel am Ende geht über die ganze Breite.
  function amBento(list) {
    const n = list.length,
      rows = [];
    let left = n,
      wideNext = true;
    while (left > 0) {
      if (left === 1) rows.push([6]);
      else if (left === 2 || left === 4 || wideNext) rows.push([3, 3]);
      else rows.push([2, 2, 2]);
      left -= rows[rows.length - 1].length;
      wideNext = !wideNext;
    }
    const slots = rows.flat(),
      len = k => (AMEN[k]?.[1] || '').length,
      pool = [...list],
      nWide = slots.filter(w => w > 2).length,
      wideSet = new Set([...pool].sort((x, y) => len(y) - len(x)).slice(0, nWide));
    const wides = pool.filter(k => wideSet.has(k)),
      smalls = pool.filter(k => !wideSet.has(k));
    return slots.map(w => [w > 2 ? wides.shift() : smalls.shift(), w]);
  }
  const FILLSVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>';
  const CMPSVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M5 7h14M5 7l-3 7a3.5 3.5 0 0 0 6 0zM19 7l-3 7a3.5 3.5 0 0 0 6 0z"/></svg>';
  // Zwei Tankstellen nebeneinander
  /* ---------- Beste Uhrzeit an genau dieser Tankstelle ---------- */
  function hourProfile(id, f = S.fuel, hrs = null) {
    const E = HIST.st[id] || [],
      k = FI[f],
      now = Date.now(),
      from = Math.max(now - 30 * DAY, ruleSince(now)),
      end = Math.min(now, HIST.seen[id] || now);
    const sum = Array(24).fill(0),
      wt = Array(24).fill(0),
      days = new Set();
    for (let i = 0; i < E.length; i++) {
      const v = E[i][k];
      if (!(v > 0)) continue;
      let a = Math.max(E[i][0], from);
      const b = Math.min(E[i + 1] ? E[i + 1][0] : end, a + 12 * 3600e3);
      if (b <= a) continue;
      while (a < b) {
        const d = new Date(a),
          h = d.getHours(),
          nx = Math.min(b, new Date(d.getFullYear(), d.getMonth(), d.getDate(), h + 1).getTime()),
          w = (nx - a) / 3600e3;
        // Nur Zeiten, in denen die Tankstelle offen hatte – sonst zählt ein alter Preis von gestern Abend mit
        if (!hrs || !hrs.ok || hrs.all || hOpenNow(hrs, d) !== false) {
          sum[h] += v * w;
          wt[h] += w;
          days.add(d.toDateString());
        }
        a = nx;
      }
    }
    const avg = sum.map((x, h) => (wt[h] >= 0.4 ? x / wt[h] : null));
    return { avg, days: days.size, n: avg.filter(x => x != null).length };
  }
  function hourBody(r) {
    if (r.cz) return null;
    const P = hourProfile(r.id, S.fuel, hrsOf(r));
    // Öffnungszeiten von heute: geschlossene Stunden zählen nicht für die beste Zeit
    const H = hrsOf(r),
      d0 = new Date();
    const openH = Array.from({ length: 24 }, (_, h) =>
      !H || !H.ok || H.all
        ? true
        : hOpenNow(H, new Date(d0.getFullYear(), d0.getMonth(), d0.getDate(), h, 30)) !== false
    );
    P.avg = P.avg.map((v, h) => (openH[h] ? v : null));
    P.n = P.avg.filter(x => x != null).length;
    const nOpen = openH.filter(Boolean).length,
      ok = P.days >= 3 && P.n >= Math.min(12, Math.max(4, nOpen - 2));
    const sub = `aus ${P.days} ${P.days === 1 ? 'Tag' : 'Tagen'} nach Uhrzeit`;
    if (!ok)
      return {
        sub,
        html: `<p class="dhn">Noch zu wenig Daten. Öffne Tankradar ab und an zu verschiedenen Uhrzeiten – nach ein paar Tagen siehst du hier, wann genau diese Tankstelle am günstigsten ist.</p>`,
      };
    const vals = P.avg.filter(x => x != null),
      lo = Math.min(...vals),
      hi = Math.max(...vals),
      sp = Math.max(0.001, hi - lo);
    // günstigstes 2-Stunden-Fenster
    let bw = null;
    for (let h = 0; h < 24; h++) {
      const a = P.avg[h],
        b = P.avg[(h + 1) % 24];
      if (a == null || b == null) continue;
      const m = (a + b) / 2;
      if (!bw || m < bw.m) bw = { h, m };
    }
    const ex = P.avg.reduce((a, v, h) => (v != null && (a == null || v > P.avg[a]) ? h : a), null);
    const nowH = new Date().getHours();
    const bars = P.avg
      .map(
        (v, h) =>
          `<i class="${bw && (h === bw.h || h === (bw.h + 1) % 24) ? 'b' : ''}${h === nowH ? ' n' : ''}${openH[h] ? '' : ' zu'}" style="--h:${v == null ? 6 : Math.round(18 + ((v - lo) / sp) * 82)}%;--pc:${v == null ? 'var(--fill)' : heatCol((v - lo) / sp)}"></i>`
      )
      .join('');
    return {
      sub,
      html: `<div class="dhb"><div><b>${bw ? `${bw.h}–${(bw.h + 2) % 24} Uhr` : '–'}</b><span>meist am günstigsten</span></div>${sp >= 0.005 ? `<em>−${ctTxt(P.avg[ex] - bw.m)}</em>` : '<em class="eq">kaum Unterschied</em>'}</div>
    <div class="dhc" aria-hidden="true">${bars}</div><div class="dhx"><span>0</span><span>6</span><span>12</span><span>18</span><span>24 Uhr</span></div>
    ${nOpen < 24 ? `<p class="dhz"><i></i>${EN ? 'closed – not counted' : 'geschlossen – zählt nicht mit'}</p>` : ''}
    ${sp >= 0.005 ? `<p class="dhn">Am teuersten ist es hier meist gegen <b>${ex} Uhr</b>. Bei ${f0.format(S.liters)} l sparst du im günstigen Fenster rund <b>${eur((P.avg[ex] - bw.m) * S.liters)}</b>.</p>` : ''}`,
    };
  }
  // Detail: Preisverlauf und beste Uhrzeit, umschaltbar
  function histCard(r, pts) {
    const H = hourBody(r),
      tab = H && S.dhTab === 'h' ? 'h' : 'v';
    const sub = v => `${FUEL[S.fuel]} · ${v === 'h' ? H.sub : 'letzte 7 Tage'}`;
    return `<section class="dvc dflow dhour" id="dHist"><h3 class="dsh">${ARI('#007aff', '<path d="M4 18l5-6 4 3 7-9"/>')}<span>Preisverlauf<small id="dHistS">${sub(tab)}</small></span></h3>
    ${
      H
        ? segH(
            'dHistSeg',
            [
              ['v', 'Letzte 7 Tage'],
              ['h', 'Beste Uhrzeit'],
            ],
            tab
          )
        : ''
    }
    <div class="pwp" id="dHistP" data-t="${tab}"><div class="pwv ${tab === 'v' ? 'on' : ''}" data-v="v"><div id="dFlow">${flowHTML(pts, 7, 'dieser Tankstelle')}</div></div>${H ? `<div class="pwv ${tab === 'h' ? 'on' : ''}" data-v="h">${H.html}</div>` : ''}</div></section>`;
  }
  function histWire(draw) {
    const sg = $('dHistSeg');
    if (!sg) return;
    sg.onclick = e => {
      const b = e.target.closest('[data-v]'),
        P = $('dHistP');
      if (!b || b.dataset.v === P.dataset.t) return;
      haptic();
      const v = b.dataset.v,
        from = P.querySelector('.pwv.on'),
        to = P.querySelector(`.pwv[data-v="${v}"]`);
      S.dhTab = v;
      save();
      setSeg(sg, v);
      P.dataset.t = v;
      $('dHistS').textContent =
        `${FUEL[S.fuel]} · ${v === 'h' ? hourBody(findRow(sheet.dataset.id) || {}).sub : 'letzte 7 Tage'}`;
      const h0 = P.offsetHeight;
      from.classList.remove('on');
      to.classList.add('on');
      if (v === 'v') draw();
      const h1 = P.offsetHeight;
      if (motionOK()) {
        P.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], {
          duration: 380,
          easing: 'cubic-bezier(.32,.72,0,1)',
        });
        to.animate(
          [
            { opacity: 0, transform: `translateX(${v === 'h' ? 24 : -24}px)` },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 380, easing: 'cubic-bezier(.32,.72,0,1)' }
        );
      }
    };
  }
  /* ---------- Tankfüllung planen: voll oder nur halb? ---------- */
  // Detail: Lohnt sich die Fahrt? Die gewählte Tankmenge rechnet Ersparnis und Kosten neu
  function planOpts(r) {
    const lv = levelNow(),
      tank = S.tank || 50,
      p = r.p;
    const own = (HIST.st[r.id] || [])
      .filter(e => e[0] > Date.now() - 14 * DAY)
      .map(e => e[FI[S.fuel]])
      .filter(v => v > 0);
    const avg = own.length >= 3 ? own.reduce((a, b) => a + b, 0) / own.length - (r.dc || 0) : st.avg;
    const d = avg ? p - avg : 0,
      rec = d <= -0.015 ? 1 : d >= 0.025 ? 0.5 : 0.75;
    const opts = [
      [0.5, '½'],
      [0.75, '¾'],
      [1, 'Voll'],
    ]
      .map(([to, l]) => ({ to, l, L: Math.round(Math.max(0, tank * (to - (lv ?? 0)))) }))
      .filter(o => o.L >= 3);
    const why =
      d <= -0.015
        ? `Gerade <b>${ctTxt(-d)} günstiger</b> als hier üblich – lohnt sich, voll zu machen.`
        : d >= 0.025
          ? `Gerade <b>${ctTxt(d)} teurer</b> als hier üblich – tank nur so viel wie nötig.`
          : 'Normaler Preis – tank so viel, wie du brauchst.';
    return { lv, opts, tip: opts.find(o => o.to === rec) || opts[opts.length - 1], why };
  }
  function tripBody(r, L, P) {
    const ref = st.ref,
      way = S.round ? 'hin & zurück' : 'einfache Strecke',
      tankL = S.tank || 50;
    const fill = r.p * L,
      tot = fill + r.trip,
      rtot = ref ? ref.p * L + ref.trip : 0,
      save = rtot - tot;
    const v = !ref ? 'nr' : r.isRef ? 'ref' : save > 0.005 ? 'good' : 'meh';
    const I = p =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
    let hero = '',
      bars = '',
      hint = '';
    if (v === 'good' || v === 'meh') {
      hero = `<div class="tvh"><span class="tvl">${v === 'good' ? `${I('<path d="M5 12.5l4.5 4.5L19 7.5"/>')}Lohnt sich – du sparst` : `${I('<path d="M12 7v6M12 17v.5"/>')}Hier zahlst du mehr`}</span>
      <b class="tvn">${v === 'good' ? '' : '+'}${eur(Math.abs(save))}</b><span class="tvs">${v === 'good' ? `Für ${f0.format(L)} l – die Anfahrt ist schon eingerechnet.` : `Für ${f0.format(L)} l inkl. Anfahrt – die nächste Tankstelle ist günstiger.`}</span></div>`;
      const mx = Math.max(tot, rtot) || 1,
        bar = (n, sub, val, me) =>
          `<div class="tcr${me ? ' tme' : ''}"><span class="tcn">${n}<small>${sub}</small></span><span class="tct"><i style="width:${Math.max(8, (val / mx) * 100).toFixed(1)}%"></i></span><b>${eur(val)}</b></div>`;
      bars = `<div class="tcs">${bar('Hier', distTxt(r), tot, true)}${bar(esc(tname(ref)), `Nächste · ${distTxt(ref)}`, rtot, false)}</div>`;
    } else if (v === 'ref')
      hero = `<div class="tvh"><span class="tvl">${I('<path d="M20 4 4 11l7 2 2 7z"/>')}Vergleichsbasis</span><b class="tvn tvx">Nächste Tankstelle</b><span class="tvs">Mit ihr werden alle anderen verglichen.</span></div>`;
    // Einordnung als Infozeilen: lohnt sich die Entfernung, ab wie viel Litern
    const row = (k, ico, t, sub) =>
      `<div class="tin2 ${k}"><i aria-hidden="true">${I(ico)}</i><span><b>${t}</b><small>${sub}</small></span></div>`;
    const IR =
        '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h6"/>',
      IF =
        '<path d="M4 20V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14M3 20h12M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/>',
      IX = '<circle cx="12" cy="12" r="8"/><path d="M9 9l6 6M15 9l-6 6"/>';
    if (ref && !r.isRef && r.p < ref.p && isFinite(r.be)) {
      const minL = Math.ceil((r.trip - ref.trip) / (ref.p - r.p)),
        be = km(Math.max(0, r.be));
      hint =
        (v === 'good'
          ? row('ok', IR, `Lohnt sich bis ${be}`, `So weit dürfte die Tankstelle bei ${f0.format(L)} l entfernt sein.`)
          : row('bad', IR, 'Zu weit weg', `Bei ${f0.format(L)} l lohnt sich die Fahrt nur bis ca. ${be}.`)) +
        (minL > tankL
          ? row('bad', IF, `Erst ab ${f0.format(minL)} l`, `Mehr, als in deinen Tank passt (${f0.format(tankL)} l).`)
          : minL > 0
            ? minL <= L
              ? row('ok', IF, `Lohnt sich ab ${f0.format(minL)} l`, `Du tankst ${f0.format(L)} l – passt.`)
              : row(
                  'warn',
                  IF,
                  `Lohnt sich ab ${f0.format(minL)} l`,
                  `Du tankst nur ${f0.format(L)} l – mehr tanken, dann lohnt es sich.`
                )
            : '');
    } else if (ref && !r.isRef && r.p >= ref.p)
      hint = row(
        'bad',
        IX,
        'Kein günstigerer Preis',
        'Der Liter kostet hier nicht weniger als bei der nächsten Tankstelle.'
      );
    const tiles =
      P.opts.length > 1 || (P.opts.length && P.opts[0].L !== L)
        ? `<p class="dtq">Wie viel tankst du?</p>
    <div class="tam" role="radiogroup" aria-label="Tankmenge">${P.opts.map(o => `<button type="button" role="radio" aria-checked="${o.L === L}" data-l="${o.L}" class="${o.L === L ? 'on' : ''}">${o === P.tip ? '<em>Tipp</em>' : ''}<span>bis ${o.l}</span><b>${f0.format(o.L)} l</b><small>${eur(o.L * r.p)}</small></button>`).join('')}</div>
    <p class="tw">${I('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>')}<span>${P.why}</span></p>`
        : '';
    const calc = `<div class="calc">
      <div><span>Tanken<small>${f0.format(L)} l × ${f3.format(r.p)} €</small></span><span>${eur(fill)}</span></div>
      <div><span>Anfahrt<small>${way} · ${f1.format(r.tripKm)} km · ≈ ${f1.format(r.tripL)} l Sprit</small></span><span>${eur(r.fuelT)}</span></div>${
        S.kmCost
          ? `
      <div><span>Abnutzung<small>${f1.format(r.tripKm)} km × ${S.kmCost} ct</small></span><span>${eur(r.wear)}</span></div>`
          : ''
      }
      <div class="tot"><span>Gesamtkosten</span><span>${eur(tot)}</span></div>
      <div><span>Pro Liter mit Anfahrt</span><span>${f3.format(tot / L)} €</span></div>
      ${!ref || r.isRef ? '' : `<div><span>Zum Vergleich<small>${esc(tname(ref))} · ${f3.format(ref.p)} €/l</small></span><span>${eur(rtot)}</span></div>`}
      ${isCap(r) ? (czOld() ? `<div><span>Mit altem Höchstpreis vom ${czOld()} gerechnet – kann jetzt teurer sein</span><span></span></div>` : '<div><span>Mit Höchstpreis gerechnet – echte Ersparnis meist höher</span><span></span></div>') : ''}
    </div>`;
    return `<div class="tvw" data-v="${v}">${hero}${bars}${tiles}
    <div class="tk"><div><small>Gesamt</small><b>${eur(tot)}</b></div><div><small>Pro Liter</small><b>${f3.format(tot / L)} €</b></div><div><small>Anfahrt</small><b>${eur(r.trip ?? 0)}</b></div></div>
    <details class="dvd tcalc"${tripBody.open ? ' open' : ''}><summary>${I('<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7M8.5 12h1M12 12h1M15.5 12h0M8.5 16h1M12 16h1M15.5 16h0"/>')}<span>Rechnung ansehen</span><i class="tch" aria-hidden="true"></i></summary>${calc}${hint ? `<div class="tins2">${hint}</div>` : ''}
      <div class="tbas"><small>Basis:</small><span>${f0.format(L)} l</span><span>${f1.format(S.cons)} l/100 km</span><span>echte Strecke</span></div></details></div>`;
  }
  function tripCard(r) {
    const P = planOpts(r),
      L = P.tip ? P.tip.L : S.liters;
    if (!st.ref && !P.opts.length) return '';
    return `<section class="dvc dlohn" id="dTrip"><h3 class="dsh">${ARI('#34c759', '<path d="M4 17l5-5 4 4 7-8"/><path d="M14 8h6v6"/>')}<span>Lohnt sich die Fahrt?<small>${P.lv == null ? 'Tankstand unbekannt – gerechnet ab leer' : `Tank gerade bei ${Math.round(P.lv * 100)} %`}</small></span></h3>
    <div id="dTripB">${tripBody(r, L, P)}</div></section>`.replace(
      'id="dTrip">',
      `id="dTrip" data-v="${!st.ref ? 'nr' : r.isRef ? 'ref' : st.ref.p * L + st.ref.trip - (r.p * L + r.trip) > 0.005 ? 'good' : 'meh'}">`
    );
  }
  function tripWire(r) {
    const box = $('dTripB');
    if (!box) return;
    const P = planOpts(r);
    box.addEventListener(
      'toggle',
      e => {
        if (e.target.matches?.('.dvd')) tripBody.open = e.target.open;
      },
      true
    );
    box.addEventListener('click', e => {
      const b = e.target.closest('.tam [data-l]');
      if (!b || b.classList.contains('on')) return;
      haptic();
      const h = box.offsetHeight;
      box.innerHTML = tripBody(r, +b.dataset.l, P);
      box.closest('#dTrip').dataset.v = box.querySelector('.tvw').dataset.v;
      if (motionOK()) {
        box.querySelectorAll('.tvn, .tk b, .tct i').forEach(x => {
          x.classList.remove('dflash');
          void x.offsetWidth;
          x.classList.add('dflash');
        });
        box.animate([{ height: h + 'px' }, { height: box.offsetHeight + 'px' }], {
          duration: 260,
          easing: 'cubic-bezier(.32,.72,0,1)',
        });
      }
    });
  }

  function showCompare(aId, bId) {
    const a = findRow(aId),
      b = findRow(bId);
    if (!a || !b) return;
    st.cmp = null;
    sheet.dataset.mode = 'cmp';
    const k = NAVS[S.nav] ? S.nav : 'apple';
    const way = S.round ? 'hin & zurück' : 'einfach';
    const d = b.total - a.total,
      win = d > 0.005 ? 'a' : d < -0.005 ? 'b' : '',
      W = win === 'a' ? a : win === 'b' ? b : null;
    const oa = openInfo(a),
      ob = openInfo(b);
    const card = (x, side) =>
      `<div class="cpc ${win === side ? 'win' : win ? 'lose' : ''}">${win === side ? '<span class="cpw">Günstiger</span>' : ''}${logo(title(x), 'lg')}<b>${esc(tname(x))}</b><small>${esc(placeOf(x) || listAddr(x) || '')}${x.cz ? ' · CZ' : x.at ? ' · AT' : ''}</small><div class="cpp">${priceTag(x)}</div><span class="cpd">${distTxt(x)}</span></div>`;
    // Schmetterlings-Balken: links A, rechts B, der bessere Wert leuchtet grün
    const bar = (lbl, va, vb, ta, tb, fmtD, word) => {
      const mx = Math.max(ta, tb) || 1,
        df = Math.abs(ta - tb),
        w = df < 1e-6 ? 0 : ta < tb ? 1 : 2;
      const lw = Math.max(28, Math.min(90, 100 - (df / mx) * 400)); // der schlechtere Balken ist kürzer
      const L = w === 2 ? lw : 100,
        R = w === 1 ? lw : 100;
      return `<div class="cpr"><div class="cph"><span>${lbl}</span>${w ? `<em>${w === 1 ? '◂ ' : ''}${fmtD(df)} ${word}${w === 2 ? ' ▸' : ''}</em>` : '<em class="eq">gleich</em>'}</div>
      <div class="cpbar"><div class="l ${w === 1 ? 'w' : ''}"><b>${va}</b><i style="--w:${L}%"></i></div><div class="r ${w === 2 ? 'w' : ''}"><i style="--w:${R}%"></i><b>${vb}</b></div></div></div>`;
    };
    const ohC = o =>
      !o
        ? '<span class="cpo">–</span>'
        : `<span class="cpo ${o.s}"><i></i>${esc(o.txt.charAt(0).toUpperCase() + o.txt.slice(1))}</span>`;
    const pa = Math.round((a.total / (a.total + b.total)) * 100);
    const html = `<h2 class="cmph">Vergleich</h2>
    <div class="cpx">${card(a, 'a')}<i class="cpvs">VS</i>${card(b, 'b')}</div>
    <div class="cpv ${W ? '' : 'tie'}">${W ? `<span class="cpk">Unterm Strich</span><div class="cpbig"><b>${eur(Math.abs(d))}</b><span>sparst du bei<br><strong>${esc(tname(W))}</strong></span></div>` : '<span class="cpk">Unterm Strich</span><div class="cpbig"><b>±0 €</b><span>beide gleich teuer</span></div>'}
      <div class="cpsplit" aria-hidden="true"><i class="${win === 'a' ? 'w' : ''}" style="flex:${pa}"></i><i class="${win === 'b' ? 'w' : ''}" style="flex:${100 - pa}"></i></div>
      <div class="cpst"><span>${eur(a.total)}</span><small>Gesamt bei ${f0.format(S.liters)} l, Anfahrt ${way}</small><span>${eur(b.total)}</span></div></div>
    <div class="cpt">
      ${bar(FUEL[S.fuel], price(a.p), price(b.p), a.p, b.p, v => ctTxt(v), 'günstiger')}
      ${bar(a.road != null && b.road != null ? 'Weg (Straße)' : 'Weg', `${f1.format(a.one)} km`, `${f1.format(b.one)} km`, a.one, b.one, v => `${f1.format(v)} km`, 'kürzer')}
      ${bar(`${f0.format(S.liters)} l tanken`, eur(a.fill), eur(b.fill), a.fill, b.fill, v => eur(v), 'günstiger')}
      ${bar(`Anfahrt (${way})`, eur(a.trip), eur(b.trip), a.trip, b.trip, v => eur(v), 'günstiger')}
    </div>
    <div class="cpoh"><div>${ohC(oa)}</div><em>Öffnungszeiten</em><div>${ohC(ob)}</div></div>
    <div class="cpgo"><a class="btn ${win === 'a' ? 'pri' : ''}" href="${navUrl(a, k)}" target="_blank" rel="noopener">${GOSVG}<span>${esc(tname(a))}</span></a><a class="btn ${win === 'b' ? 'pri' : ''}" href="${navUrl(b, k)}" target="_blank" rel="noopener">${GOSVG}<span>${esc(tname(b))}</span></a></div>`;
    openSheet(html, 'Vergleich');
  }
  const segH = (id, opts, v) =>
    `<div class="seg sm" id="${id}" style="--n:${opts.length};--i:${Math.max(
      0,
      opts.findIndex(o => o[0] === v)
    )}"><i class="th" aria-hidden="true"></i>${opts.map(([k, l]) => `<button type="button" data-v="${k}" aria-pressed="${k === v}">${l}</button>`).join('')}</div>`;
  const TGI = {
    logos: ['#ff9500', '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9h6v6H9z"/>'],
    osmA: ['#34c759', '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'],
    tiles: [
      '#34c759',
      '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    ],
    mapCol: ['#ff3b30', '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>'],
    rangeC: ['#30b0c7', '<circle cx="12" cy="12" r="8" stroke-dasharray="3 3"/><circle cx="12" cy="12" r="2"/>'],
    compact: ['#5856d6', '<path d="M5 7h14M5 12h14M5 17h14"/>'],
    calm: ['#8e8e93', '<path d="M5 12c2-3 4-3 7 0s5 3 7 0"/>'],
    haptic: ['#ff9500', '<rect x="8" y="3" width="8" height="18" rx="2"/><path d="M4 8v8M20 8v8"/>'],
    sound: ['#ff2d55', '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>'],
    open: ['#34c759', '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/>'],
    favTop: ['#ff9500', '<path d="M12 4l2.4 5 5.6.6-4.2 3.8 1.2 5.6L12 16.2 7 19l1.2-5.6L4 9.6l5.6-.6z"/>'],
    mini: ['#007aff', '<rect x="4" y="4" width="16" height="16" rx="5"/><path d="M8 10h8M8 14h5"/>'],
    hideNoP: [
      '#ff2d55',
      '<path d="M3 3l18 18M10.6 6.1A8 8 0 0 1 20 12a8 8 0 0 1-1.6 3M6.3 6.3A8 8 0 0 0 4 12a8 8 0 0 0 11.7 5.7"/>',
    ],
    driveDir: ['#007aff', '<path d="M12 3l6 16-6-4-6 4z" fill="currentColor"/>'],
    dstyle: ['#34c759', '<path d="M4 15a8 8 0 0 1 16 0"/><path d="M12 15l4-5"/><circle cx="12" cy="15" r="1.2"/>'],
    wake: [
      '#ffcc00',
      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    ],
    noRecent: ['#8e8e93', '<path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4.5h4.5M12 8v4.5l3 2"/>'],
    hrsAuto: ['#5856d6', '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>'],
  };
  const tgl = (k, label, sub, on, attr = 'data-k') => {
    const ic = TGI[k];
    return `<div${ic ? ' class="ti"' : ''}>${ic ? ARI(ic[0], ic[1]) : ''}<label for="t_${k}">${label}${sub ? `<small>${sub}</small>` : ''}</label><input id="t_${k}" type="checkbox" switch class="sw" ${attr}="${k}" ${on ? 'checked' : ''}></div>`;
  };
  const CARDS = [
    ['tip', 'Tank-Tipp'],
    ['lvl', 'Tankstand & Reichweite'],
    ['week', 'Wochenrückblick & Ersparnis'],
  ];
  let installEv = null;
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installEv = e;
  });
  const isIOS =
    /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const SKW = {
    auto: 'verbrauch tank tankgröße tankmenge liter auto',
    umweg: 'umweg strecke rückfahrt bester deal mindest ersparnis lohnt',
    look: 'design dunkel hell sprache symbol logos navigation apple google karten navi öffnen start haptik töne ton animation bewegung',
    liste: 'liste kompakt geöffnet entfernung zeit km ersparnis tankfüllung sprit umkreis radius favoriten zuerst',
    start: 'startseite karten tank-tipp tankstand preisentwicklung wann tanken',
    unterw: 'fahrmodus reichweite warnung fahrtrichtung bildschirm display',
    orte: 'zuhause arbeit adresse suche verlauf orte standort gps fragen ortung',
    tipp: 'tank-tipp 12-uhr-regel tipp',
    land: 'österreich tschechien länder grenze öffnungszeiten',
    key: 'live preise aktualisieren automatisch tankerkönig quellen',
    daten: 'backup daten löschen zurücksetzen speicher export import',
    about: 'über version teilen installieren datenschutz quellen hilfe',
  };
  const SICO = {
    liste: [
      '#ff2d55',
      '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/>',
    ],
    auto: [
      '#ff9500',
      '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M8.9 4.5h6.2c1 0 1.8.6 2.1 1.5l1.5 4.1c1.2.4 2 1.5 2 2.8v3.6c0 .7-.5 1.2-1.2 1.2H4.5c-.7 0-1.2-.5-1.2-1.2v-3.6c0-1.3.8-2.4 2-2.8L6.8 6c.3-.9 1.1-1.5 2.1-1.5Zm-.6 2.1L7.1 9.9h9.8l-1.2-3.3c-.1-.3-.4-.5-.7-.5H9c-.3 0-.6.2-.7.5ZM5.9 13.5a1.3 1.3 0 1 0 2.6 0 1.3 1.3 0 1 0-2.6 0Zm9.6 0a1.3 1.3 0 1 0 2.6 0 1.3 1.3 0 1 0-2.6 0ZM10 13.1c-.4 0-.7.3-.7.7s.3.7.7.7h4c.4 0 .7-.3.7-.7s-.3-.7-.7-.7h-4Z"/><rect fill="currentColor" stroke="none" x="4.6" y="17.2" width="3.6" height="2.6" rx="1.1"/><rect fill="currentColor" stroke="none" x="15.8" y="17.2" width="3.6" height="2.6" rx="1.1"/>',
    ],
    umweg: [
      '#34c759',
      '<path d="M5 19c0-6 14-4 14-12M5 19h.01M19 7h.01" stroke-width="2.6"/><circle cx="5" cy="19" r="1.5"/><circle cx="19" cy="6" r="1.5"/>',
    ],
    ziel: [
      '#ff3b30',
      '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
    ],
    look: [
      '#5856d6',
      '<path d="M12 4a8 8 0 1 0 0 16c1.2 0 1.5-1 1-2-.6-1.2.2-2.5 1.5-2.5H17a3 3 0 0 0 3-3C20 7.5 16.4 4 12 4z"/><circle cx="8.5" cy="11" r=".9" fill="currentColor"/><circle cx="12" cy="8" r=".9" fill="currentColor"/><circle cx="15.5" cy="10" r=".9" fill="currentColor"/>',
    ],
    start: [
      '#007aff',
      '<rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    ],
    unterw: [
      '#30b0c7',
      '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M4.5 10.5c4.5-1.5 10.5-1.5 15 0M10.3 13.6 7.5 19.5M13.7 13.6l2.8 5.9"/>',
    ],
    orte: [
      '#ff6b2c',
      '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
    ],
    tipp: [
      '#ffcc00',
      '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
    ],
    land: [
      '#0a84ff',
      '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.5 2.5 13.5 0 16M12 4c-2.5 2.5-2.5 13.5 0 16"/>',
    ],
    key: ['#8e8e93', '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l2 2M14 9l2 2"/>'],
    daten: [
      '#636366',
      '<ellipse cx="12" cy="6" rx="7" ry="2.5"/><path d="M5 6v12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>',
    ],
    about: ['#8e8e93', '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8h.01" stroke-width="2.4"/>'],
  };
  // Daten-Seite: Übersicht, Backup, Löschen
  const ARI = (c, p) =>
    `<i class="sico" style="background:${c}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg></i>`;
  function datenHTML() {
    const nSt = Object.keys(HIST.st).length,
      nPr = Object.values(HIST.st).reduce((a, x) => a + x.length, 0) + HIST.area.length,
      nFav = Object.keys(S.favs).length;
    const kb =
      [
        'tankradar',
        'tankradar-hist',
        'tankradar-hours',
        'tankradar-last',
        'tankradar-log',
        'tankradar-osm',
        'tankradar-osmarea',
      ].reduce((a, k) => a + (localStorage.getItem(k) || '').length, 0) / 1024;
    const n0 = new Intl.NumberFormat(LOC);
    const bk = S.bkAt
      ? `Zuletzt ${new Date(S.bkAt).toLocaleDateString(LOC, { day: 'numeric', month: 'long' })}`
      : 'Noch nie gesichert';
    const old = !S.bkAt || Date.now() - S.bkAt > 30 * DAY;
    return `<div class="dstat">
      <div><b>${n0.format(nFav)}</b><span>Favoriten</span></div>
      <div><b>${n0.format(nSt)}</b><span>Tankstellen</span></div>
      <div><b>${n0.format(nPr)}</b><span>Preise</span></div>
    </div>
    <p class="dsize">Belegt ${kb < 1000 ? f0.format(Math.max(1, kb)) + ' KB' : f1.format(kb / 1024) + ' MB'} · nur auf diesem Gerät</p>
    <button type="button" class="linkrow costlnk" id="famBtn">${ARI('#ff2d78', '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>')}<span><b>Mit Familie teilen</b><small>Favoriten, Auto & Rabatte per Link schicken</small></span><i class="chev" aria-hidden="true">›</i></button>
    <p class="scap">Backup</p>
    <div class="sgrp">
      <button type="button" class="srow act" id="bkSave">${ARI('#34c759', '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14"/>')}<span class="lb">Backup sichern<small>${bk}</small></span>${old ? '<span class="dot" aria-label="Empfohlen"></span>' : ''}</button>
      <button type="button" class="srow act" id="bkLoad">${ARI('#007aff', '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14"/>')}<span class="lb">Backup laden<small>Aus einer gesicherten Datei</small></span></button>
    </div>
    <p class="snote">Am besten in iCloud Drive sichern – dann ist beim Handywechsel nichts weg.</p>
    <p class="scap">Löschen</p>
    <div class="sgrp">
      <button type="button" class="srow act red" id="histDel">${ARI('#ff9500', '<path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4.5h4.5M12 8v4.5l3 2"/>')}<span class="lb">Preisverlauf löschen<small>Favoriten und Einstellungen bleiben</small></span></button>
      <button type="button" class="srow act red" id="setDel">${ARI('#8e8e93', '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>')}<span class="lb">Einstellungen zurücksetzen<small>Favoriten, Orte und Preisverlauf bleiben</small></span></button>
      <button type="button" class="srow act red" id="allDel">${ARI('#ff3b30', '<path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v5M14 11v5"/>')}<span class="lb">Alles zurücksetzen<small>Wie frisch installiert</small></span></button>
    </div>
    `;
  }
  // Länder-Seite: eine Karte pro Land
  function landHTML() {
    const near = p => st.stations.filter(x => String(x.id).startsWith(p + '-') && x.dist <= S.rad).length;
    const nAt = near('at'),
      nCz = near('cz');
    const cap = czCap(),
      kc = v => new Intl.NumberFormat(LOC, { minimumFractionDigits: 2 }).format(v);
    const czD = czDayLbl();
    const stat = (n, on, nearIt) =>
      !on
        ? '<span class="lst off">Ausgeschaltet</span>'
        : n
          ? `<span class="lst ok">${n} in deinem Umkreis</span>`
          : `<span class="lst">${nearIt ? 'Keine in deinem Umkreis' : 'Erscheint in Grenznähe'}</span>`;
    const card = (
      fl,
      name,
      src,
      txt,
      k,
      on,
      extra = ''
    ) => `<div class="lcard lc-${{ '🇩🇪': 'de', '🇦🇹': 'at', '🇨🇿': 'cz' }[fl] || 'x'}${on ? '' : ' off'}">
      <div class="lhd"><span class="lfl" aria-hidden="true">${fl}</span><div class="ltx"><b>${name}</b><span>${src}</span></div>${k ? `<input id="t_${k}" type="checkbox" class="sw" data-k="${k}" aria-label="${name} anzeigen" ${on ? 'checked' : ''}>` : '<span class="lst ok">Immer an</span>'}</div>
      <p>${txt}</p>${extra}</div>`;
    const on = [true, S.at !== false, S.cz !== false],
      nDe = st.stations.filter(x => !/^(at|cz|demo)-/.test(String(x.id)) && x.dist <= S.rad).length;
    const fc = (fl, n, c, o) =>
      `<div class="lfc${o ? '' : ' off'}"><span class="lfb" style="--c:${c}">${fl}</span><b>${o ? n : 'aus'}</b><small>${o ? 'im Umkreis' : 'ausgeschaltet'}</small></div>`;
    const hero = `<div class="pvc lhero"><div class="pvh"><span>Grenz-Radar</span><b>${on.filter(Boolean).length} von 3 Ländern an</b></div>
    <div class="lfcs">${fc('🇩🇪', nDe, '#ffce00', true)}${fc('🇦🇹', nAt, '#ef3340', on[1])}${fc('🇨🇿', nCz, '#11457e', on[2])}</div>
    <p class="pvt">${nAt + nCz ? `Gerade <b>${nAt + nCz} Tankstelle${nAt + nCz === 1 ? '' : 'n'}</b> von nebenan in deinem Umkreis.` : 'Tankstellen von nebenan erscheinen, sobald du in Grenznähe bist.'}</p></div>`;
    return `${hero}<p class="sub-lbl">Länder</p><div class="lgrid">
    ${card('🇩🇪', 'Deutschland', 'Markttransparenzstelle · Tankerkönig', 'Echte Preise von jeder Tankstelle, fast in Echtzeit.', '', true, '')}
    ${card('🇦🇹', 'Österreich', 'E-Control', 'Echte Preise – in Österreich müssen alle Tankstellen ihre Preise melden.', 'at', S.at !== false, `<div class="lft">${stat(nAt, S.at !== false, nearAT(S.pos))}</div>`)}
    ${card(
      '🇨🇿',
      'Tschechien',
      'Finanzministerium ČR · OpenStreetMap',
      EN
        ? 'The government sets a <b>maximum price</b> every day. It applies to the normal price without a club card – on site it is often a little cheaper.' +
            (czOld()
              ? ` <b class="cold">There is no new maximum price for today – the last one is from ${czOld()}, prices may now be higher.</b>`
              : '')
        : 'Der Staat legt jeden Tag einen <b>Höchstpreis</b> fest. Er gilt für den normalen Preis ohne Clubkarte – vor Ort ist es oft etwas günstiger.' +
            (czOld()
              ? ` <b class="cold">Für heute gibt es keinen neuen Höchstpreis – der letzte ist vom ${czOld()}, die Preise können jetzt höher sein.</b>`
              : ''),
      'cz',
      S.cz !== false,
      `${cap ? `<div class="lcap"><div><span>Benzin max.</span><b>${kc(cap.benzin)} Kč</b><small>≈ ${price(cap.benzin / CZ.rate)} €</small></div><div><span>Diesel max.</span><b>${kc(cap.nafta)} Kč</b><small>≈ ${price(cap.nafta / CZ.rate)} €</small></div></div><p class="lsm">${czD ? `Höchstpreis ${czD} · ` : ''}1 € = ${kc(CZ.rate)} Kč (EZB)</p>` : ''}<div class="lft">${stat(nCz, S.cz !== false, nearCZ(S.pos))}</div>`
    )}
  </div>
  <p class="scap">Öffnungszeiten</p>
  <div class="set">${tgl('hrsAuto', 'Automatisch laden', 'Für Tankstellen in Deutschland, drei Wochen lang gespeichert', S.hrsAuto !== false)}</div>`;
  }
  // Orte: Zuhause, Arbeit, Suchverlauf
  function orteHTML() {
    const P = S.places || {},
      R = S.recent || [];
    const pl = k => {
      const x = P[k],
        n = { home: 'Zuhause', work: 'Arbeit' }[k];
      return `<div class="orow">${ARI(k === 'home' ? '#ff9500' : '#5856d6', k === 'home' ? '<path d="M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-5h4v5"/>' : '<rect x="4" y="8" width="16" height="11" rx="2"/><path d="M9 8V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v2M4 13h16"/>')}<div class="lb"><b>${n}</b><small>${x ? esc(x.label || 'Gespeicherter Ort') : 'Noch nicht festgelegt'}</small></div>
      ${x ? `<button type="button" class="obtn x" data-odel="${k}" aria-label="${n} entfernen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M7 7l10 10M17 7 7 17"/></svg></button>` : ''}<button type="button" class="obtn pri" data-oset="${k}" ${S.pos ? '' : 'disabled'}>${x ? 'Ändern' : 'Hier'}</button></div>`;
    };
    return `<div class="sgrp">${pl('home')}${pl('work')}</div>
    <p class="snote">„Hier“ speichert den Ort, den Tankradar gerade zeigt${S.pos?.label ? ` (<b>${esc(S.pos.label)}</b>)` : ''}. Andere Adresse? Erst oben suchen.</p>
    <p class="scap">Letzte Suchen</p>
    <div class="sgrp">${R.length ? R.map(x => `<div class="orow sm"><span class="oic" aria-hidden="true">🕘</span><div class="lb"><b>${esc(x.label)}</b></div></div>`).join('') : '<div class="orow sm"><div class="lb"><small>Noch keine Suchen</small></div></div>'}
      ${R.length ? '<button type="button" class="srow act red" id="recDel"><span class="lb">Verlauf löschen</span></button>' : ''}</div>
    <div class="set" style="margin-top:14px">${tgl('noRecent', 'Suchen nicht merken', 'Gesuchte Orte werden nicht gespeichert', !!S.noRecent)}</div>`;
  }
  // Live-Preise: Status und Quellen
  function keyHTML() {
    const live = apiKey() && !st.demo;
    const nDe = st.stations.filter(x => !/^(at|cz|demo)-/.test(String(x.id))).length,
      nAt = st.stations.filter(x => String(x.id).startsWith('at-')).length,
      nCz = st.stations.filter(x => String(x.id).startsWith('cz-')).length;
    const czTo = czDayLbl();
    const src = (fl, name, by, on, n, extra) =>
      `<div class="ksrcrow${on ? '' : ' off'}"><span class="lfl sm" aria-hidden="true">${fl}</span><div><b>${name}</b><span>${by}</span></div><em class="kst ${on ? (n ? 'ok' : '') : 'off'}">${!on ? 'Aus' : n ? `${n} Tankst.` : extra || 'bereit'}</em></div>`;
    const kc = st.err ? 'bad' : live ? 'ok' : 'demo';
    return `<div class="pvc khero2 ${kc}"><div class="krad" aria-hidden="true"><i></i><i></i><span></span></div>
      <b>${st.err ? 'Gerade ein Problem' : live ? 'Live-Preise sind an' : apiKey() ? 'Wird geladen …' : 'Nur Beispielpreise'}</b>
      <span class="ksub">${st.err ? esc(st.err) : live ? `Du musst nichts einrichten${st.at ? ` · zuletzt ${time(st.at)} Uhr` : ''}` : 'Gerade sind keine echten Preise verfügbar.'}</span>
      <div class="kstats"><div><b>${nDe + nAt + nCz}</b><small>Tankstellen</small></div><div><b>${[!!apiKey(), S.at !== false, S.cz !== false].filter(Boolean).length}</b><small>Quellen an</small></div><div><b>${S.refMin === 0 || S.refMin === '0' ? 'Aus' : (S.refMin ?? 10) + ' Min'}</b><small>Aktualisierung</small></div></div>
    </div>
    <p class="scap">Woher die Preise kommen</p>
    <div class="sgrp ksrcs">
      ${src('🇩🇪', 'Deutschland', 'Markttransparenzstelle · Tankerkönig', !!apiKey(), live ? nDe : 0, st.demo ? 'Beispiel' : '')}
      ${src('🇦🇹', 'Österreich', 'E-Control · in Grenznähe', S.at !== false, nAt)}
      ${src('🇨🇿', 'Tschechien', `Höchstpreis vom Finanzministerium${czTo ? ` · ${czTo}` : ''}`, S.cz !== false, nCz)}
    </div>
    <p class="scap">Automatisch aktualisieren</p>
    <div style="margin-top:12px">${segH(
      'refSeg',
      [
        ['0', 'Aus'],
        ['5', '5 Min'],
        ['10', '10 Min'],
        ['30', '30 Min'],
      ],
      String(S.refMin ?? 10)
    )}</div>
    <p class="snote">Solange die App offen ist – und immer beim Öffnen.</p>
`;
  }
  // Über Tankradar
  function aboutHTML() {
    const ic = (c, p) =>
      `<i class="sico" style="background:${c}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg></i>`;
    const SH =
      '<svg class="ish" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>';
    const inst = standalone()
      ? `<div class="ainst done"><span class="aok">✓</span><div><b>Als App installiert</b><span>Tankradar startet im Vollbild – wie eine richtige App.</span></div></div>`
      : installEv
        ? `<div class="ainst"><div><b>Als App installieren</b><span>Startet dann im Vollbild – ohne Browserleiste.</span></div><button type="button" class="btn pri" id="instBtn">Installieren</button></div>`
        : `<div class="ainst"><div><b>Als App installieren</b><span>So startet Tankradar im Vollbild – ohne Browserleiste.</span></div></div>
       <ol class="asteps"><li><span>1</span>${isIOS ? (EN ? `In Safari, tap ${SH} <b>Share</b>` : `In Safari auf ${SH} <b>Teilen</b> tippen`) : 'Das Browser-Menü öffnen'}</li><li><span>2</span>${isIOS ? (EN ? 'Choose <b>Add to Home Screen</b>' : '<b>Zum Home-Bildschirm</b> wählen') : '<b>App installieren</b> wählen'}</li><li><span>3</span>Tankradar auf dem Home-Bildschirm öffnen</li></ol>`;
    return `<div class="ahero"><img src="icon-180.png" alt=""><b>Tankradar</b><span>Version ${APP_VERSION}</span>
      <div class="apills"><i>Kostenlos</i><i>Ohne Werbung</i><i>Ohne Konto</i></div></div>
    <p class="aline">Günstig tanken in Deutschland, Österreich und Tschechien – mit Umweg-Rechnung.</p>
    ${inst}
    <p class="scap">Mehr</p>
    <div class="sgrp">
      <button type="button" class="srow" id="shareApp">${ic('#34c759', '<path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1"/>')}<span class="lb">App teilen</span></button>
      <button type="button" class="srow" id="welBtn">${ic('#ff9500', '<path d="M12 3l2.4 5.6L20 9.3l-4.3 3.9 1.2 5.8L12 16.1 7.1 19l1.2-5.8L4 9.3l5.6-.7z"/>')}<span class="lb">Einführung ansehen</span></button>
      <button type="button" class="srow" id="suBtn">${ic('#007aff', '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>')}<span class="lb">Einrichtung wiederholen</span></button>
      <button type="button" class="srow" id="tourBtn">${ic('#5856d6', '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>')}<span class="lb">App-Tour starten</span></button>
      <button type="button" class="srow" id="privBtn">${ic('#007aff', '<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z"/>')}<span class="lb">Datenschutz</span></button>
      <button type="button" class="srow" id="srcBtn">${ic('#8e8e93', '<path d="M5 4h10l4 4v12H5zM15 4v4h4M8 12h8M8 16h6"/>')}<span class="lb">Quellen & Lizenzen</span></button>
      <a class="srow" href="https://github.com/pmgamer123/tankradar/issues" target="_blank" rel="noopener">${ic('#ff2d55', '<path d="M4 5h16v11H9l-5 4z"/><path d="M9 10h6"/>')}<span class="lb">Fehler melden oder Idee vorschlagen</span></a>
    </div>
    <p class="afoot">Alle Preise ohne Gewähr.<br>Mit ♥ gemacht für alle, die gern günstig tanken.</p>`;
  }
  function setMainHTML() {
    const nc = CARDS.filter(([k]) => S.cards[k] !== false).length;
    const row = (k, l, v, warn) =>
      `<button type="button" class="srow" data-go="${k}" data-q="${esc((l + ' ' + (SKW[k] || '')).toLowerCase())}"><i class="sico" style="background:${SICO[k][0]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SICO[k][1]}</svg></i><span class="lb">${l}</span><span class="vl ${warn ? 'warn' : ''}">${v}</span></button>`;
    return `
    ${!apiKey() ? `<button type="button" class="skey g" data-go="key"><b>Live-Preise einschalten</b><span>Kostenlosen API-Key eintragen – sonst siehst du nur Beispielpreise ›</span></button>` : ''}
    <label class="sq"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg><input id="setQ" type="search" placeholder="Einstellungen durchsuchen" autocomplete="off" enterkeyhint="search"></label>
    <p class="sqnone" id="setQNone" hidden>Nichts gefunden.</p>
    <p class="scap">Auto & Rechnen</p>
    <div class="sgrp">
      ${row('auto', 'Dein Auto', `${f1.format(S.cons)} l/100 km`)}
      ${row('umweg', 'Umweg-Rechnung', (S.round ? 'hin & zurück' : 'nur Hinweg') + (S.maxDet ? ` · max. ${S.maxDet} km` : ''))}
    </div>
    <p class="scap">Anzeige</p>
    <div class="sgrp">
      ${row('look', 'Darstellung & Navi', { auto: 'System', light: 'Hell', dark: 'Dunkel' }[S.theme] || 'System')}
      ${row('liste', 'Liste & Anzeige', { save: 'Ersparnis', full: 'Tankfüllung', diff: 'Zum Schnitt' }[S.right || 'save'])}
      ${row('start', 'Startseite', `${nc} von ${CARDS.length} Karten`)}
    </div>
    <p class="scap">Unterwegs</p>
    <div class="sgrp">
      ${row('unterw', 'Fahrmodus', `Warnung ab ${S.warnKm} km`)}
      ${row(
        'orte',
        'Standort & Orte',
        ['home', 'work']
          .filter(k => S.places?.[k])
          .map(k => ({ home: 'Zuhause', work: 'Arbeit' })[k])
          .join(', ') || 'Zuhause festlegen'
      )}
      ${row('tipp', 'Tank-Tipp', { auto: 'Automatisch', r12: '12-Uhr-Regel', free: 'Ohne Regel' }[S.rule] || 'Automatisch')}
      ${row(
        'land',
        'Länder',
        `<span class="flst">${[
          ['&#x1F1E9;&#x1F1EA;', 1],
          ['&#x1F1E6;&#x1F1F9;', S.at !== false],
          ['&#x1F1E8;&#x1F1FF;', S.cz !== false],
        ]
          .filter(x => x[1])
          .map(x => `<i>${x[0]}</i>`)
          .join('')}</span>`
      )}
    </div>
    <p class="scap">Daten</p>
    <div class="sgrp">
      ${row('key', 'Live-Preise', apiKey() ? (S.refMin === 0 ? 'Aktiv' : `alle ${S.refMin || 10} Min`) : 'Kein Key', !apiKey())}
      ${row('daten', 'Daten & Backup', !S.bkAt ? 'Kein Backup' : `${Object.keys(S.favs).length} Favoriten`)}
      ${row('about', 'Über Tankradar', standalone() ? '' : 'App installieren')}
    </div>`;
  }

  // Vorschau-Karten oben auf den Einstellungs-Seiten
  function lookPrev() {
    const el = $('lookPrev');
    if (!el) return;
    const A = m => [m === 'd' ? '#3b9bff' : '#007aff', '#fff'];
    const mock = (m, name) => {
      const [a, on] = A(m),
        act = S.theme === 'auto' || S.theme === (m === 'd' ? 'dark' : 'light');
      return `<button type="button" class="lkm ${m}${act ? ' on' : ''}" data-th="${m === 'd' ? 'dark' : 'light'}" aria-label="${name}"><div class="scr">
      <div class="h"><b>Tankradar</b><i></i></div><div class="q"></div>
      <div class="c"><span class="t" style="background:${a};color:${on}">Bester Deal</span><div class="r"><i class="lg"></i><div><b>Shell</b><small>${f1.format(2.1)} km</small></div><em>${f2.format(1.79)}<sup>9</sup></em></div><span class="go" style="background:${a};color:${on}">Los</span></div>
      <div class="c s"></div><div class="c s"></div></div><span class="cap">${act && S.theme !== 'auto' ? '✓ ' : ''}${name}</span></button>`;
    };
    el.innerHTML = `<div class="pvh"><span>Vorschau</span><b>${S.theme === 'auto' ? 'Folgt deinem iPhone' : S.theme === 'dark' ? 'Immer dunkel' : 'Immer hell'}</b></div><div class="lkms">${mock('l', 'Hell')}${mock('d', 'Dunkel')}</div><button type="button" class="lkauto${S.theme === 'auto' ? ' on' : ''}" role="switch" aria-checked="${S.theme === 'auto'}"><i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg></i><span><b>Wie das iPhone</b><small>Hell am Tag, dunkel am Abend – automatisch</small></span><em aria-hidden="true"></em></button>`;
  }
  function listPrev() {
    const el = $('listPrev');
    if (!el) return;
    const p = st.cheap || 1.799,
      rt = S.right || 'save',
      dm = S.distMode || 'both';
    const km = v => `${f1.format(v)} km`;
    const dist = dm === 'km' ? km(2.1) : dm === 'min' ? '4 Min' : `4 Min · ${km(2.1)}`;
    const rv = rt === 'full' ? eur(S.liters * p) : rt === 'diff' ? '−3 ct' : `spart ${eur(1.2)}`;
    const row = (n, sub, pr, tag, best) =>
      `<div class="lpr${S.compact ? ' cp' : ''}">${logo(n)}<div class="t"><b>${n}</b><small>${sub}</small>${!S.compact ? `<small class="${best ? 'ok' : ''}">${best ? 'geöffnet · 24 h' : 'geöffnet bis 22:00'}</small>` : ''}</div><div class="r"><b>${price(pr)}</b><span class="${tag}">${best ? rv : rt === 'save' ? `+${eur(0.4)}` : rt === 'full' ? eur(S.liters * pr) : '+2 ct'}</span></div></div>`;
    el.innerHTML = `<div class="pvh"><span>So sieht deine Liste aus</span><b>${S.compact ? 'Kompakt' : 'Normal'} · ${{ save: 'mit Ersparnis', full: 'mit Tankfüllung', diff: 'mit Abstand zum Schnitt' }[rt]}</b></div>
    <div class="lps">${row('Shell', 'Hauptstraße · ' + dist, p, 'sv', true)}${row('Aral', 'Bahnhofstraße · ' + (dm === 'km' ? km(3.4) : dm === 'min' ? '6 Min' : `6 Min · ${km(3.4)}`), p + 0.01, 'nv', false)}</div>`;
  }
  function drvPrev() {
    const el = $('drvPrev');
    if (!el) return;
    const w = S.warnKm || 80,
      lv = levelNow(),
      left = lv != null ? ((lv * S.tank) / S.cons) * 100 : null;
    // Skala passt sich an; Wurzel-Skala, damit der Warnbereich auch bei vollem Tank gut sichtbar bleibt
    const M = Math.min(1500, Math.max(200, Math.ceil((Math.max(w * 2, (left || 0) * 1.1) || 200) / 100) * 100)),
      pos = x => Math.sqrt(Math.max(0, Math.min(x, M)) / M),
      pt = (f, r = 70) => [90 + r * Math.cos(Math.PI * (1 - f)), 84 - r * Math.sin(Math.PI * (1 - f))];
    const a = pos(w),
      [cx, cy] = pt(a),
      [tx, ty] = pt(a, 88),
      b = left != null ? pos(left) : null,
      low = left != null && left <= w;
    const mid = [M / 4, M / 2].map(x => [pt(pos(x), 61), pt(pos(x), 79), x]);
    el.innerHTML = `<div class="pvh"><span>Reichweiten-Warnung</span><b>Ab ${w} km Restreichweite</b></div>
    <svg class="gau" viewBox="0 -6 180 ${left != null ? 138 : 110}" aria-hidden="true">
      <path d="M20 84a70 70 0 0 1 140 0" fill="none" stroke="var(--glass2)" stroke-width="12" stroke-linecap="round"/>
      <path class="ga" pathLength="1" d="M20 84a70 70 0 0 1 ${f1n(cx - 20)} ${f1n(cy - 84)}" fill="none" stroke="${low ? '#ff453a' : '#ff9f0a'}" stroke-width="12" stroke-linecap="round"/>
      ${mid.map(([[x1, y1], [x2, y2]]) => `<line x1="${f1n(x1)}" y1="${f1n(y1)}" x2="${f1n(x2)}" y2="${f1n(y2)}" stroke="var(--ink3)" stroke-width="1" opacity=".5"/>`).join('')}
      <text x="${f1n(tx)}" y="${f1n(ty + 3)}" font-size="8.5" font-weight="800" fill="${low ? '#ff453a' : '#ff9f0a'}" text-anchor="${a < 0.45 ? 'end' : a > 0.55 ? 'start' : 'middle'}">${w}</text>
      ${
        b != null
          ? `<g class="gn"><path d="M${f1n(90 + 6 * Math.cos(Math.PI * (1 - b) + Math.PI / 2))} ${f1n(84 - 6 * Math.sin(Math.PI * (1 - b) + Math.PI / 2))} L${f1n(pt(b, 60)[0])} ${f1n(pt(b, 60)[1])} L${f1n(90 + 6 * Math.cos(Math.PI * (1 - b) - Math.PI / 2))} ${f1n(84 - 6 * Math.sin(Math.PI * (1 - b) - Math.PI / 2))} Z" fill="${low ? '#ff453a' : 'var(--ink)'}"/><circle cx="90" cy="84" r="9" fill="${low ? '#ff453a' : 'var(--ink)'}"/><circle cx="90" cy="84" r="3.5" fill="var(--glass2)"/></g>`
          : ''
      }
      <text x="20" y="100" font-size="9" fill="var(--ink3)" text-anchor="middle">0</text><text x="160" y="100" font-size="9" fill="var(--ink3)" text-anchor="middle">${f0.format(M)} km</text>
      ${b != null ? `<text x="90" y="118" font-size="20" font-weight="800" fill="${low ? '#ff453a' : 'var(--ink)'}" text-anchor="middle">${f0.format(left)} km</text><text x="90" y="129" font-size="8" fill="var(--ink3)" text-anchor="middle">${EN ? 'range left' : 'Reichweite'}</text>` : ''}</svg>
    <p class="pvt">${left != null ? `Laut deinem Tankstand kommst du noch ca. <b>${f0.format(left)} km</b>${left <= w ? ' – <b class="wr">die Warnung wäre jetzt an</b>' : ''}.` : 'Im Fahrmodus warnt Tankradar, sobald dein Tank nur noch für diese Strecke reicht.'}</p>`;
  }
  const f1n = v => (Math.round(v * 10) / 10).toFixed(1);
  function ortPrev() {
    const el = $('ortPrev');
    if (!el) return;
    const P = S.places || {},
      chip = (k, n, c) =>
        `<span class="och${P[k] ? ' on' : ''}"><i style="background:${c}"></i>${n}${P[k] ? ' ✓' : ''}</span>`;
    el.innerHTML = `<div class="orh"><i class="opin" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></i>
    <div><span>${S.pos?.gps ? 'Dein Standort · per GPS' : S.pos ? 'Gesuchter Ort' : 'Noch kein Standort'}</span><b>${S.pos?.label ? esc(S.pos.label) : '–'}</b></div></div>
    <div class="ochs">${chip('home', 'Zuhause', '#ff9500')}${chip('work', 'Arbeit', '#5856d6')}<span class="och">${S.locMode === 'tap' ? 'Orten auf Tippen' : 'Automatisch orten'}</span></div>`;
  }
  function setPrevs() {
    lookPrev();
    listPrev();
    drvPrev();
    ortPrev();
    lvlSetRender();
  }
  // Umweg-Rechnung: Rechenbeispiel mit echten Tankstellen (sonst ein ausgedachtes)
  function umPrev() {
    const el = $('umPrev');
    if (!el) return;
    let a = st.ref,
      b = st.best || (st.rows || []).filter(r => !r.isRef && a && r.p < a.p).sort((x, y) => y.save - x.save)[0],
      demo = false;
    if (!a || !b) {
      demo = true;
      const ex = (id, dist, p) => ({ id, name: id, brand: '', dist, [S.fuel]: p });
      a = enrich(ex('ex-a', 1.5, 1.799));
      b = enrich(ex('ex-b', 5, 1.739), a);
      a = enrich(a, a);
    }
    const nm = r => (demo ? (r.id === 'ex-a' ? 'Tankstelle A' : 'Tankstelle B') : esc(title(r)));
    const way = S.round ? 'hin & zurück' : 'nur Hinweg';
    const lim = S.maxDet && b.det > S.maxDet,
      low = b.save <= Math.max(0.005, S.minSave || 0);
    const v =
      b.save <= 0.005
        ? ['bad', '✕', `Lohnt sich nicht – ${eur(-b.save)} teurer`]
        : lim
          ? ['meh', '•', `Spart ${eur(b.save)}, aber ${km(b.det)} Umweg – mehr als deine ${S.maxDet} km`]
          : low
            ? ['meh', '•', `Spart nur ${eur(b.save)} – unter deiner Mindest-Ersparnis`]
            : ['good', '✓', `Du sparst ${eur(b.save)} – das ist dein „Bester Deal“`];
    const L = (t, x, y, c = '') => `<div class="${c}"><span>${t}</span><b>${x}</b><b>${y}</b></div>`;
    el.innerHTML = `<div class="uph"><span>${demo ? 'Rechenbeispiel' : 'Rechenbeispiel mit deinen Tankstellen'}</span><b>Lohnt sich der Umweg?</b></div>
    <div class="ucols"><div><small>Nächste</small><b>${nm(a)}</b><em>${km(a.one)} · ${f3.format(a.p)} €</em></div><i>vs.</i><div><small>Günstiger</small><b>${nm(b)}</b><em>${km(b.one)} · ${f3.format(b.p)} €</em></div></div>
    <div class="ugrid">${L(`Tanken (${f0.format(S.liters)} l)`, eur(a.fill), eur(b.fill))}${L(`Anfahrt (${way})`, eur(a.fuelT), eur(b.fuelT))}${S.kmCost ? L(`Abnutzung (${S.kmCost} ct/km)`, eur(a.wear), eur(b.wear)) : ''}${L('Zusammen', eur(a.total), eur(b.total), 'tot')}</div>
    <p class="uv ${v[0]}"><i>${v[1]}</i>${v[2]}</p>`;
  }
  // Tank-Tipp-Einstellung: so sieht der Tipp gerade aus
  function tipPrev() {
    const el = $('tipPrev');
    if (!el) return;
    const a = advice(),
      [h1, tag] = a.head.split(' – ');
    el.className = 'tprev tip ' + a.state;
    el.innerHTML = `<div class="tph"><div class="ic">${ICONS[a.state]}</div><div><span>So sieht dein Tipp gerade aus</span><b>${esc(h1)}${tag ? ` · ${esc(tag)}` : ''}</b></div></div>
    ${tipBars(a, 'big')}<div class="dayl"><span>0</span><span>6</span><span>12</span><span>18</span><span>24 Uhr</span></div>
    <p>${a.text}</p>`;
  }

  // Reihenfolge der Startseite
  const HOME_DEF = ['tip', 'hero', 'favs', 'list', 'lvl', 'week'];
  const homeOrder = () => {
    const o = Array.isArray(S.homeOrder) ? S.homeOrder.filter(k => HOME_DEF.includes(k)) : [];
    return [...new Set([...o, ...HOME_DEF])];
  };
  function applyHomeOrder() {
    const ord = homeOrder(),
      ts = $('tStart'),
      N = { tip: 'tip', hero: 'hero', favs: 'favWrap', lvl: 'lvl', list: 'tList', week: 'tMore' };
    // Steht der Tipp ganz oben, teilt er sich die Karte mit Sorte & Filter
    const joined = ord[0] === 'tip';
    $('tip').classList.toggle('joined', joined);
    if (joined) {
      $('tCtl').querySelector('section').prepend($('tip'));
      ord.shift();
    }
    for (const k of ord) ts.appendChild($(N[k]));
    $('hero').after($('tiles'));
    $('tiles').after($('quick'));
  }
  // Startseiten-Einstellung: Vorschau in der echten Reihenfolge
  function startPrev() {
    const I = {
      tip: [
        '#ffcc00',
        '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
      ],
      filt: ['#8e8e93', '<path d="M4 6h16M7 12h10M10 18h4"/>'],
      hero: ['#34c759', '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'],
      favs: ['#ff9500', '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'],
      lvl: ['#30b0c7', '<path d="M5 18a8 8 0 1 1 14 0"/><path d="M12 14l4-5"/>'],
      list: ['#007aff', '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'],
      week: ['#af52de', '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
    };
    const R = [
      ['tip', 'Tank-Tipp', 'Jetzt tanken oder warten – mit Tagesverlauf', 'tip'],
      ['filt', 'Sorte & Filter', 'Super, Diesel, Umkreis, Geöffnet, Marken'],
      ['hero', 'Bester Deal', 'Bester Deal, Günstigste und Nächste zum Wischen'],
      ['favs', 'Favoriten', 'Erscheint, sobald du welche gespeichert hast'],
      ['lvl', 'Tankstand & Reichweite', 'Wie weit du mit deinem Tank noch kommst', 'lvl'],
      ['list', 'Tankstellen-Liste', 'Alle Tankstellen im Umkreis, sortiert'],
      ['week', 'Wochenrückblick & Ersparnis', 'Tiefst- und Höchstwerte, dein Ersparnis-Zähler', 'week'],
    ];
    const ord = homeOrder(),
      ed = !!st.ordEd;
    const seq = ord[0] === 'tip' ? ['tip', 'filt', ...ord.slice(1)] : ['filt', ...ord];
    const byK = Object.fromEntries(R.map(x => [x[0], x]));
    const mv = seq.filter(k => k !== 'filt');
    return `<div class="spvh"><span>${ed ? 'Mit den Pfeilen verschieben' : 'Von oben nach unten'}</span><button type="button" class="lnk" id="ordEd">${ed ? 'Fertig' : 'Reihenfolge ändern'}</button></div>
    <div class="spv${ed ? ' ed' : ''}" id="spv">${seq
      .map(k => {
        const [, t, d, c] = byK[k],
          on = !c || S.cards[c] !== false,
          i = mv.indexOf(k);
        const right = ed
          ? k === 'filt'
            ? '<em>Fest</em>'
            : `<span class="ordb"><button type="button" data-mv="${k}" data-d="-1" aria-label="Nach oben" ${i === 0 ? 'disabled' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg></button><button type="button" data-mv="${k}" data-d="1" aria-label="Nach unten" ${i === mv.length - 1 ? 'disabled' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button></span>`
          : c
            ? `<input id="t_${c}" type="checkbox" class="sw" data-card="${c}" ${on ? 'checked' : ''}>`
            : '<em>Immer da</em>';
        return `<div class="spr${on ? '' : ' off'}" data-k="${k}"><i class="sico" style="background:${I[k][0]}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[k][1]}</svg></i><label ${c && !ed ? `for="t_${c}"` : ''}><b>${t}</b><small>${k === 'filt' && ed ? 'Steht immer direkt über deinen Karten' : d}</small></label>${right}</div>`;
      })
      .join(
        ''
      )}</div>${ed && JSON.stringify(ord) !== JSON.stringify(HOME_DEF) ? '<button type="button" class="lnk spreset" id="ordReset">Ursprüngliche Reihenfolge</button>' : ''}`;
  }
  // „Dein Auto“: was die Zahlen bedeuten
  function carBar() {
    const el = $('carBar');
    if (!el) return;
    el.innerHTML = `<div class="carl">${S.cars.map((c, i) => `<button type="button" class="carc${i === S.carI ? ' on' : ''}" data-car="${i}" style="--c:${carCol(i)}"><i></i>${esc(c.n)}</button>`).join('')}${S.cars.length < 6 ? '<button type="button" class="carc add" id="carAdd" aria-label="Auto hinzufügen">＋ Auto</button>' : ''}</div>
    <div class="carn"><label for="carName">Name</label><input id="carName" type="text" maxlength="24" value="${esc(carName())}" autocomplete="off">${S.cars.length > 1 ? '<button type="button" class="lnk" id="carDel">Löschen</button>' : ''}</div>`;
  }
  function carRefresh() {
    carBar();
    autoSum();
    for (const [id, k] of [
      ['sCons', 'cons'],
      ['sTank', 'tank'],
      ['sLit', 'liters'],
    ])
      if ($(id)) $(id).value = S[k];
    setPrevs?.();
    if (typeof umPrev === 'function') umPrev();
    setSeg?.($('fuelSeg'), S.fuel);
    compute();
    render();
  }
  function autoSum() {
    const el = $('aSum');
    if (!el) return;
    el.style.setProperty('--cc', carCol());
    const rng = (S.tank / S.cons) * 100,
      p = st.avg || st.cheap || 1.75,
      km100 = S.cons * p,
      fr = Math.max(4, Math.min(100, (S.liters / S.tank) * 100));
    el.innerHTML = `<svg class="carsvg" viewBox="0 0 124 54" aria-hidden="true"><defs><linearGradient id="cbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb,var(--cc) 70%,#fff)"/><stop offset="1" style="stop-color:var(--cc)"/></linearGradient></defs>
      <ellipse cx="62" cy="50" rx="54" ry="3.5" fill="rgba(0,0,0,.22)"/>
      <path d="M8 38c0-7 4-10 12-11l14-2 12-11c3-3 7-4 11-4h23c5 0 9 2 12 6l8 9 8 2c5 1 8 4 8 9v4c0 2-2 3-4 3H10c-1 0-2-1-2-3z" fill="url(#cbg)"/>
      <path d="M49 16c2-2 4-3 7-3h10v12H39zM70 13h10c4 0 7 1 9 4l6 8H70z" fill="rgba(20,24,40,.55)"/><path d="M12 33h8M104 31h8" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>
      <circle cx="31" cy="43" r="8.5" fill="#1c1c1e"/><circle cx="31" cy="43" r="3.6" fill="#a1a1a6"/><circle cx="94" cy="43" r="8.5" fill="#1c1c1e"/><circle cx="94" cy="43" r="3.6" fill="#a1a1a6"/></svg>
    <div class="carr"><span>Reichweite mit vollem Tank</span><b>${f0.format(rng)} km</b></div>
    <div class="tbar"><i style="width:${fr}%"></i></div><div class="tbl"><span>Du tankst meist ${f0.format(S.liters)} l</span><span>Tank ${f0.format(S.tank)} l</span></div>
    <div class="carx"><div><b>${eur(S.liters * p)}</b><span>pro Tankfüllung</span></div><div><b>${eur(km100)}</b><span>pro 100 km</span></div></div>`;
    const n = $('aNote');
    if (n)
      n.textContent = EN
        ? `Based on ${f3.format(p)} € per litre of ${FUEL[S.fuel]}${st.avg ? ' – the average near you' : ''}.${S.autoL ? ' The fill amount follows your tank level.' : ''}`
        : `Gerechnet mit ${f3.format(p)} € pro Liter ${FUEL[S.fuel]}${st.avg ? ' – dem Schnitt in deiner Nähe' : ''}.${S.autoL ? ' Die Tankmenge folgt deinem Tankstand.' : ''}`;
  }

  // Überschrift + Leiste + Erklärung werden zu einer gemeinsamen Karte mit Symbol
  const OPTL = {
    Strecke: [
      '#ff9500',
      '<path d="M5 19c0-6 14-4 14-12"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/>',
    ],
    'Rechts unter dem Preis': ['#34c759', '<path d="M4 7h16M4 12h10M4 17h6"/>'],
    Karte: ['#30b0c7', '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 0v14m6-12v14"/>'],
    'Anzeige & Karte': ['#30b0c7', '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 0v14m6-12v14"/>'],
    Liste: ['#007aff', '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'],
    Einstellungen: [
      '#0a84ff',
      '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/>',
    ],
    'Standort beim Öffnen': [
      '#ff6a00',
      '<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
    ],
    'Wonach sich der Tipp richtet': [
      '#ffcc00',
      '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    ],
    Öffnungszeiten: ['#34c759', '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'],
    'Deine Werte': ['#0a84ff', '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>'],
    Bedienung: [
      '#ff9500',
      '<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1-6 6h-.6a6 6 0 0 1-4.7-2.3L4.5 15a1.5 1.5 0 0 1 2.3-1.9L9 15"/>',
    ],
  };
  const OPTI = {
    minSeg: ['#34c759', '<circle cx="12" cy="12" r="8"/><path d="M15 9.2a3.5 3.5 0 1 0 0 5.6M8 11h5M8 13.5h5"/>'],
    detSeg: ['#ff9500', '<path d="M5 19c0-6 14-4 14-12"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/>'],
    kmSeg: [
      '#8e8e93',
      '<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L4 17l3 3 5.2-5.2a4 4 0 0 0 5.3-5.3l-2.5 2.5-2.5-.5-.5-2.5z"/>',
    ],
    langSeg: [
      '#007aff',
      '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.5 2.5 13.5 0 16M12 4c-2.5 2.5-2.5 13.5 0 16"/>',
    ],
    themeSeg: ['#5856d6', '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'],
    startSeg: ['#30b0c7', '<rect x="5" y="4" width="14" height="16" rx="3"/><path d="M9 9h6M9 13h4"/>'],
    navSeg: ['#007aff', '<path d="M20 4 4 11l7 2 2 7z"/>'],
    distSeg: ['#ff9500', '<path d="M4 16 16 4l4 4L8 20zM8 12l2 2M11 9l2 2M14 6l2 2"/>'],
    fuelSet: [
      '#34c759',
      '<path d="M4 20V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14M3 20h12M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/>',
    ],
    refSeg: ['#007aff', '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>'],
  };
  function optCards() {
    $('sheetBody')
      .querySelectorAll('.spg .sub-lbl, .spg .scap')
      .forEach(l => {
        let x = l.nextElementSibling;
        if (x && !x.matches('.seg, .acc') && x.firstElementChild?.matches('.seg') && x.children.length === 1)
          x = x.firstElementChild; // Leiste in einem Wrapper
        if (!x || l.closest('.ocard')) return;
        const lbl = l.textContent.trim(),
          pgk = l.closest('.spg')?.dataset.pg;
        // Auswahl-Liste (versteckte Leiste + Häkchen-Liste), Symbol-Raster oder Schalter-Gruppe
        let chl = null;
        if (x.matches('.seg.chhid')) {
          let n = x.nextElementSibling;
          while (n && n.matches('.chhid')) n = n.nextElementSibling;
          if (n?.matches('.chl')) chl = n;
        }
        const kind = x.matches('.seg:not(.chhid), .acc')
          ? 'seg'
          : chl
            ? 'chl'
            : x.matches('.set') && pgk !== 'main'
              ? 'grp'
              : '';
        if (!kind) return;
        const holder = kind === 'seg' && x.parentElement !== l.parentElement ? x.parentElement : x;
        const moves = [holder];
        if (chl) {
          let n = x.nextElementSibling;
          while (n && n !== chl) {
            moves.push(n);
            n = n.nextElementSibling;
          }
          moves.push(chl);
          n = chl.nextElementSibling;
          while (n && n.matches('.chhid')) {
            moves.push(n);
            n = n.nextElementSibling;
          }
        }
        // Ein Regler direkt unter der Leiste gehört mit in die Karte (z. B. Sorte & Umkreis beim Start)
        if (kind === 'seg' && holder.nextElementSibling?.matches('.rng1')) moves.push(holder.nextElementSibling);
        const last = moves[moves.length - 1];
        const nt = last.nextElementSibling?.matches('.note:not(.chhid), .snote') ? last.nextElementSibling : null;
        const ic = OPTI[x.id] || OPTL[lbl];
        const card = document.createElement('div');
        card.className = 'ocard ' + (kind !== 'seg' ? 'ok-' + kind : '');
        card.innerHTML = `<div class="ohd">${ic ? ARI(ic[0], ic[1]) : ''}<b>${l.innerHTML}</b></div>`;
        if (ic && !x.matches('.acc') && !/^#(8e8e93|636366|98989d|aeaeb2|8a8a8e)$/i.test(ic[0]))
          card.style.setProperty('--oc', ic[0]);
        l.replaceWith(card);
        moves.forEach(m => card.appendChild(m));
        if (nt) card.appendChild(nt);
      });
    // Mehrere Auswahl-Karten direkt hintereinander werden zu einer gemeinsamen Karte
    $('sheetBody')
      .querySelectorAll('.spg')
      .forEach(pg => {
        const one = el => el?.matches?.('.ocard') && !/\bok-/.test(el.className);
        [...pg.children].forEach(c => {
          if (!one(c) || one(c.previousElementSibling) || !one(c.nextElementSibling)) return;
          const w = document.createElement('div');
          w.className = 'ocwrap';
          c.before(w);
          let n = c;
          while (one(n)) {
            const nx = n.nextElementSibling;
            w.appendChild(n);
            n = nx;
          }
        });
      });
  }
  // Zusammengefasste Auswahl-Karten als iPhone-Liste: Name links, Wert rechts als Auswahlmenü
  function optRows() {
    $('sheetBody')
      .querySelectorAll('.ocwrap')
      .forEach(w => {
        const cards = [...w.children].filter(c => c.matches('.ocard'));
        cards.forEach(card => {
          if (card.dataset.row) return;
          const seg = card.querySelector('.seg');
          if (!seg || seg.matches('.chhid') || card.querySelector('.rng1, .chl, input[type=range]')) return;
          const btns = [...seg.querySelectorAll(':scope > button')];
          if (btns.length < 2) return;
          card.dataset.row = '1';
          card.classList.add('orow');
          const hd = card.querySelector('.ohd'),
            nt = card.querySelector(':scope > .note, :scope > .snote');
          const sel = document.createElement('select');
          sel.className = 'osel';
          sel.setAttribute('aria-label', hd?.textContent.trim() || '');
          sel.innerHTML = btns.map((b, i) => `<option value="${i}">${esc(b.textContent.trim())}</option>`).join('');
          const sync = () => {
            const bs = [...card.querySelectorAll('.seg > button')],
              i = bs.findIndex(b => b.getAttribute('aria-pressed') === 'true');
            if (i >= 0) sel.value = String(i);
            const o = sel.options[sel.selectedIndex],
              t = o ? o.textContent : '';
            if (pill.firstChild.textContent !== t) pill.firstChild.textContent = t;
          };
          const pill = document.createElement('label');
          pill.className = 'opill';
          pill.innerHTML = `<span></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 10 4-4 4 4M8 14l4 4 4-4"/></svg>`;
          pill.appendChild(sel);
          sel.addEventListener('change', () => {
            haptic();
            card.querySelectorAll('.seg > button')[+sel.value]?.click();
            setTimeout(sync, 0);
          });
          const txt = document.createElement('div');
          txt.className = 'otx';
          if (hd) {
            const b = hd.querySelector('b');
            if (b) txt.appendChild(b);
          }
          if (nt) {
            const sm = document.createElement('small');
            sm.innerHTML = nt.innerHTML;
            txt.appendChild(sm);
            nt.hidden = true;
          }
          hd?.appendChild(txt);
          hd?.appendChild(pill);
          seg.classList.add('ohid');
          sync();
          new MutationObserver(sync).observe(seg.parentElement, {
            subtree: true,
            attributes: true,
            attributeFilter: ['aria-pressed'],
            childList: true,
          });
        });
      });
  }
  // Einstellungen mit Erklärung: Liste mit Häkchen
  function choiceLists() {
    const L = {
      ruleSeg: {
        auto: [
          'Automatisch',
          'Bis 31.12.2026 nach der 12-Uhr-Regel, danach ohne. Sobald genug eigene Daten da sind, nach deinen echten Preisen.',
        ],
        r12: ['12-Uhr-Regel', 'Preise dürfen nur um 12 Uhr steigen – am günstigsten kurz davor.'],
        free: ['Ohne Regel', 'Typischer Tagesverlauf: abends meist am günstigsten.'],
      },
      rightSeg: {
        save: ['Ersparnis', 'Was du gegenüber der nächsten Tankstelle sparst, Anfahrt schon abgezogen'],
        full: ['Tankfüllung', `Was ${f0.format(S.liters)} Liter dort kosten`],
        diff: ['Abstand zum Schnitt', 'Cent unter oder über dem Schnitt im Umkreis'],
      },
      roundSeg: {
        rt: ['Hin & zurück', 'Du fährst danach wieder zurück – der Rückweg zählt mit'],
        one: ['Nur Hinweg', 'Die Tankstelle liegt sowieso auf deinem Weg'],
      },
      locSeg: {
        auto: ['Automatisch', 'Beim Öffnen sucht Tankradar deinen Standort'],
        tap: ['Nur auf Tippen', 'Nimmt deinen letzten Ort. Neu orten: Pfeil in der Suchleiste'],
      },
    };
    for (const [id, m] of Object.entries(L)) {
      const sg = $(id);
      if (!sg || sg.nextElementSibling?.classList.contains('chl')) continue;
      const nt = sg.nextElementSibling?.classList.contains('note') ? sg.nextElementSibling : null;
      sg.classList.add('chhid');
      if (nt) nt.classList.add('chhid');
      const cur =
        sg.querySelector('button[aria-pressed="true"]')?.dataset.v ?? sg.querySelector('button.on')?.dataset.v;
      const box = document.createElement('div');
      box.className = 'chl';
      box.setAttribute('role', 'radiogroup');
      box.innerHTML = Object.entries(m)
        .map(
          ([v, [t, d]]) =>
            `<button type="button" role="radio" data-v="${v}" aria-checked="${v === cur}"><span><b>${t}</b><small>${d}</small></span><i aria-hidden="true"></i></button>`
        )
        .join('');
      (nt || sg).after(box);
      box.addEventListener('click', e => {
        const b = e.target.closest('[data-v]');
        if (!b) return;
        sg.querySelector(`button[data-v="${b.dataset.v}"]`)?.click();
        box.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-checked', x === b));
      });
    }
  }
  function showSettings(pg) {
    delete sheet.dataset.back;
    sheet.dataset.mode = 'settings';
    sheet.dataset.key = apiKey();
    sheet.dataset.reload = '';
    sheet._mainY = 0;
    const html = `
    <div class="spg" data-pg="main"><h2>Einstellungen</h2><div id="setMain">${setMainHTML()}</div><button type="button" class="verchk" id="verChk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg>Nach Updates suchen</button><p class="ver">Tankradar · Version ${APP_VERSION}</p></div>
    <div class="spg" data-pg="auto" hidden><button type="button" class="sback" data-go="main">‹ Einstellungen</button><h2>Dein Auto</h2><p class="lead">Damit rechnet Tankradar Umweg und Reichweite.</p>
    <div class="cars" id="carBar"></div>
    <div class="car" id="aSum"></div>
    <button type="button" class="linkrow costlnk" id="costBtn">${ARI('#34c759', '<path d="M4 17h16M6 17l2-6h8l2 6M9 11V8h6v3"/><circle cx="8" cy="19" r="1.5"/><circle cx="16" cy="19" r="1.5"/>')}<span><b>Fahrtkosten berechnen</b><small>Was kostet die Fahrt nach …?</small></span><i class="chev" aria-hidden="true">›</i></button>
    <button type="button" class="linkrow costlnk" id="discBtn">${ARI('#ff9f0a', '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M3 10h18M7 15h3"/>')}<span><b>Tankkarten & Rabatte</b><small id="discSub">${discSub()}</small></span><i class="chev" aria-hidden="true">›</i></button>
    <button type="button" class="linkrow costlnk" id="e10Btn"${S.fuel === 'diesel' ? ' hidden' : ''}>${ARI('#30b0c7', '<path d="M4 20V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14M3 20h12M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/><path d="M6.5 8h5"/>')}<span><b>Lohnt sich E10?</b><small>Super 95 und E10 im Vergleich</small></span><i class="chev" aria-hidden="true">›</i></button>
    <button type="button" class="linkrow costlnk" id="acBtn">${ARI('#5856d6', '<path d="M4 19h16M7 19V11M12 19V6M17 19v-5"/>')}<span><b>Autokosten gesamt</b><small id="acSub">${acSub()}</small></span><i class="chev" aria-hidden="true">›</i></button>
    <button type="button" class="linkrow costlnk" id="remBtn">${ARI('#ff3b30', '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/>')}<span><b>Erinnerungen</b><small id="remSub">${remSub()}</small></span><i class="chev" aria-hidden="true">›</i></button>
    <p class="sub-lbl">Deine Werte</p>
    <div class="set stps">
      ${[
        [
          'sCons',
          'Verbrauch',
          'Dein Verbrauch laut Bordcomputer',
          'l/100 km',
          S.cons,
          0.1,
          1,
          30,
          '#ff9500',
          '<path d="M4 20V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14M3 20h12M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/><path d="M6.5 8h5"/>',
        ],
        [
          'sTank',
          'Tankgröße',
          'So viel passt in den Tank',
          'Liter',
          S.tank,
          1,
          10,
          200,
          '#30b0c7',
          '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M5 13h14"/>',
        ],
        [
          'sLit',
          'Tankmenge',
          'So viel tankst du meistens',
          'Liter',
          S.liters,
          1,
          5,
          150,
          '#34c759',
          '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
        ],
      ]
        .map(
          ([id, t, d, u, v, step, mn, mx, c, ic]) =>
            `<div class="stpr"><i class="sico" style="background:${c}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ic}</svg></i><label for="${id}">${t}<small>${d}</small></label>
        <span class="stp"><button type="button" class="stb" data-st="${id}" data-d="-${step}" aria-label="${t} weniger">−</button><span class="stv"><input id="${id}" type="number" inputmode="${step < 1 ? 'decimal' : 'numeric'}" step="${step}" min="${mn}" max="${mx}" value="${v}"><small>${u}</small></span><button type="button" class="stb" data-st="${id}" data-d="${step}" aria-label="${t} mehr">+</button></span></div>`
        )
        .join('')}
    </div>
    <p class="note" id="aNote"></p>
    </div>
    <div class="spg" data-pg="umweg" hidden><button type="button" class="sback" data-go="main">‹ Einstellungen</button><h2>Umweg-Rechnung</h2><p class="lead">So rechnet Tankradar, ob sich die Fahrt lohnt.</p>
    <div class="uprev" id="umPrev"></div>
    <p class="sub-lbl">Strecke</p>
    ${segH(
      'roundSeg',
      [
        ['rt', 'Hin & zurück'],
        ['one', 'Nur Hinweg'],
      ],
      S.round ? 'rt' : 'one'
    )}
    <p class="sub-lbl">„Bester Deal“ erst ab</p>
    ${segH(
      'minSeg',
      [
        ['0', 'Immer'],
        ['0.5', eur(0.5)],
        ['1', '1 €'],
        ['2', '2 €'],
      ],
      String(S.minSave || 0)
    )}
    <p class="note">Mindest-Ersparnis für eine weiter entfernte Tankstelle</p>
    <p class="sub-lbl">Höchstens so viel Umweg</p>
    ${segH(
      'detSeg',
      [
        ['0', 'Egal'],
        ['5', '5 km'],
        ['10', '10 km'],
        ['20', '20 km'],
      ],
      String(S.maxDet || 0)
    )}
    <p class="note">Mehrweg gegenüber der nächsten Tankstelle</p>
    <p class="sub-lbl">Kosten pro Kilometer</p>
    ${segH(
      'kmSeg',
      [
        ['0', 'Nur Sprit'],
        ['5', '5 ct'],
        ['10', '10 ct'],
        ['20', '20 ct'],
      ],
      String(S.kmCost || 0)
    )}
    <p class="note">Abnutzung zusätzlich zum Sprit</p>
    </div>
    <div class="spg" data-pg="look" hidden><button type="button" class="sback" data-go="main">‹ Einstellungen</button><h2>Darstellung</h2><p class="lead">So sieht Tankradar für dich aus.</p>
    <div class="pvc" id="lookPrev"></div>
    <p class="sub-lbl">Sprache · Language</p>
    ${segH(
      'langSeg',
      [
        ['auto', 'Automatisch'],
        ['de', 'Deutsch'],
        ['en', 'English'],
      ],
      S.lang || 'auto'
    )}
    <p class="sub-lbl">Beim Öffnen zeigen</p>
    ${segH(
      'startSeg',
      [
        ['last', 'Zuletzt'],
        ['start', 'Preise'],
        ['map', 'Karte'],
        ['favs', 'Favoriten'],
      ],
      S.startTab || 'last'
    )}
    <p class="sub-lbl">Navigation</p>
    ${segH(
      'navSeg',
      [
        ['apple', 'Apple Karten'],
        ['google', 'Google Maps'],
      ],
      NAVS[S.nav] ? S.nav : 'apple'
    )}
    <p class="sub-lbl">Anzeige & Karte</p>
    <div class="set">
      ${tgl('logos', 'Marken-Logos', 'Zeigt die echten Logos der Tankstellen', S.logos !== false)}
      ${tgl('osmA', 'Ausstattung anzeigen', 'Shop, Waschanlage & Co. aus OpenStreetMap', S.osmA !== false)}
      ${tgl('mapCol', 'Preis-Farben', 'Grün = günstig, Rot = teuer', S.mapCol !== false)}
      ${tgl('rangeC', 'Reichweite zeigen', 'Ein Kreis zeigt, wie weit dein Tank noch reicht', S.rangeC !== false)}
    </div>
    <p class="sub-lbl">Bedienung</p>
    <div class="set">
      ${tgl('haptic', 'Haptik', 'Kurzes Vibrieren beim Umschalten und Speichern', S.haptic !== false)}
      ${tgl('sound', 'Töne', 'Leises Klicken beim Tippen – nicht, wenn das iPhone stumm ist', !!S.sound)}
      ${tgl('calm', 'Weniger Bewegung', 'Ruhiger, ohne Animationen', !!S.calm)}
    </div>
    </div>
    <div class="spg" data-pg="liste" hidden><button type="button" class="sback" data-go="main">‹ Einstellungen</button><h2>Liste & Anzeige</h2><p class="lead">So zeigt Tankradar die Tankstellen in der Liste.</p>
    <div class="pvc" id="listPrev"></div>
    <p class="sub-lbl">Rechts unter dem Preis</p>
    ${segH(
      'rightSeg',
      [
        ['save', 'Ersparnis'],
        ['full', 'Tankfüllung'],
        ['diff', 'Zum Schnitt'],
      ],
      S.right || 'save'
    )}
    <p class="note">${{ save: 'Ersparnis gegenüber der nächsten Tankstelle, Anfahrt schon abgezogen.', full: `Was ${f0.format(S.liters)} Liter dort kosten.`, diff: 'Cent unter oder über dem Durchschnitt.' }[S.right || 'save']}</p>
    <p class="sub-lbl">Entfernung</p>
    ${segH(
      'distSeg',
      [
        ['both', 'Zeit + km'],
        ['min', 'Nur Zeit'],
        ['km', 'Nur km'],
      ],
      S.distMode || 'both'
    )}
    <p class="sub-lbl">Liste</p>
    <div class="set">
      ${tgl('open', 'Nur geöffnete Tankstellen', 'Blendet geschlossene Tankstellen aus', S.open !== false)}
      ${tgl('favTop', 'Favoriten zuerst', 'Deine Favoriten stehen ganz oben', !!S.favTop)}
      ${tgl('compact', 'Kompakte Liste', 'Kleinere Zeilen – mehr Tankstellen auf einen Blick', !!S.compact)}
      ${tgl('hideNoP', 'Ohne Preis ausblenden', 'Blendet Favoriten aus, die gerade keinen Preis melden', !!S.hideNoP)}
    </div>
    <p class="sub-lbl">Beim Start: Sorte & Umkreis</p>
    ${segH(
      'fuelSet',
      [
        ['e5', 'Super 95'],
        ['e10', 'E10'],
        ['diesel', 'Diesel'],
      ],
      S.fuel
    )}
    <div class="set rng1"><div class="rng"><div class="row"><label for="sRad">Umkreis</label><output id="sRadOut">${S.rad} km</output></div>
      <input id="sRad" type="range" min="1" max="50" step="1" value="${S.rad}" style="--p:${((S.rad - 1) / 49) * 100}%"></div></div>
    </div>
    <div class="spg" data-pg="start" hidden><button type="button" class="sback" data-go="main">‹ Einstellungen</button><h2>Startseite</h2><p class="lead">Wähle, was auf deiner Startseite steht und in welcher Reihenfolge.</p>
    ${startPrev()}
    <div class="set" style="margin-top:18px">${tgl('tiles', 'Kachel-Ansicht', 'Tank-Tipp, Tankstand, Ersparnis und Favoriten als kompakte Kacheln', !!S.tiles)}${tgl('mini', 'Als Widget starten', 'Beim Öffnen nur der beste Preis auf einen Blick – „Ganze App öffnen“ führt weiter', !!S.mini)}</div>
    <p class="note">Bereiche mit „Immer da“ lassen sich nicht ausblenden. „Sorte & Filter“ steht immer über deinen Karten – nur der Tank-Tipp darf darüber.</p>
    </div>
    <div class="spg" data-pg="unterw" hidden><button type="button" class="sback" data-go="main">‹ Einstellungen</button><h2>Unterwegs & Fahrmodus</h2><p class="lead">Für unterwegs: große Anzeige, Warnung bei wenig Sprit.</p>
    <div class="pvc" id="drvPrev"></div>
    <p class="sub-lbl">Dein Tankstand</p>
    <div class="lvl lvset" id="lvlSet"></div>
    <p class="sub-lbl">Einstellungen</p>
    <div class="set">
      <div class="rng"><div class="row"><label for="sWarn">Reichweiten-Warnung ab</label><output id="sWarnOut">${S.warnKm} km</output></div>
        <input id="sWarn" type="range" min="20" max="200" step="10" value="${S.warnKm}" style="--p:${((S.warnKm - 20) / 180) * 100}%"></div>
      ${tgl('driveDir', 'Nur in Fahrtrichtung', 'Blendet Tankstellen hinter dir aus', S.driveDir !== false)}
      ${tgl('wake', 'Bildschirm anlassen', 'Im Fahrmodus geht das Display nicht aus', S.wake !== false)}
      ${tgl('dstyle', 'Fahrstil bewerten', 'Nach der Fahrt: Punkte für ruhiges Fahren und was es gespart hätte', S.dstyle !== false)}
    </div>
    ${dsHist()}
    <p class="sub-lbl">Siri</p>
    <button type="button" class="linkrow costlnk" id="siriBtn">${ARI('#bf5af2', '<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>')}<span><b>Siri-Kurzbefehl</b><small>„Hey Siri, billig tanken“ startet die Navigation</small></span><i class="chev" aria-hidden="true"></i></button>
    </div>
    <div class="spg" data-pg="orte" hidden><button type="button" class="sback" data-go="main">‹ Einstellungen</button><h2>Standort & Orte</h2><p class="lead">Zuhause und Arbeit speichern – mit einem Tipp bist du dort.</p>
    <div class="pvc" id="ortPrev"></div>
    <p class="sub-lbl">Standort beim Öffnen</p>
    ${segH(
      'locSeg',
      [
        ['auto', 'Automatisch'],
        ['tap', 'Nur auf Tippen'],
      ],
      S.locMode === 'tap' ? 'tap' : 'auto'
    )}
    <p class="note">${isIOS ? 'iOS fragt bei Web-Apps oft bei jedem Start nach. Mit „Nur auf Tippen“ nimmt Tankradar deinen letzten Ort – neu orten mit dem Pfeil in der Suche.' : 'Mit „Nur auf Tippen“ nimmt Tankradar deinen letzten Ort – neu orten mit dem Pfeil in der Suche.'}</p>
    <div id="orteBody">${orteHTML()}</div>
    </div>
    <div class="spg" data-pg="tipp" hidden><button type="button" class="sback" data-go="main">‹ Einstellungen</button><h2>Tank-Tipp</h2><p class="lead">Jetzt tanken oder lieber warten?</p>
    <div class="tprev" id="tipPrev"></div>
    <p class="scap">Wonach sich der Tipp richtet</p>
    ${segH(
      'ruleSeg',
      [
        ['auto', 'Automatisch'],
        ['r12', '12-Uhr-Regel'],
        ['free', 'Ohne Regel'],
      ],
      S.rule
    )}
    <p class="note"><b>Automatisch:</b> 12-Uhr-Regel bis 31.12.2026, danach ohne. Mit genug eigenen Daten richtet sich der Tipp nach deinen echten Preisen.</p>
    </div>
    <div class="spg" data-pg="land" hidden><button type="button" class="sback" data-go="main">‹ Einstellungen</button><h2>Länder</h2><p class="lead">Nah an der Grenze? Dann siehst du auch die Tankstellen von nebenan.</p>
    ${landHTML()}
    </div>
    <div class="spg" data-pg="key" hidden><button type="button" class="sback" data-go="main">‹ Einstellungen</button><h2>Live-Preise</h2>
    ${keyHTML()}
    </div>
    <div class="spg" data-pg="daten" hidden><button type="button" class="sback" data-go="main">‹ Einstellungen</button><h2>Daten & Backup</h2>
    ${datenHTML()}
    <input type="file" id="bkFile" accept="application/json,.json" hidden>
    </div>
    <div class="spg" data-pg="about" hidden><button type="button" class="sback" data-go="main">‹ Einstellungen</button>
    ${aboutHTML()}
    </div>
`;
    openSheet(html, 'Einstellungen');
    choiceLists();
    optCards();
    optRows();
    // Unterseiten: großes Symbol über dem Titel, wie in der Übersicht
    sheet.querySelectorAll('.spg[data-pg]:not([data-pg=main]):not([data-pg=about]):not([data-pg=auto])').forEach(p => {
      const k = SICO[p.dataset.pg],
        h = p.querySelector('h2');
      if (!k || !h || p.querySelector('.sbig')) return;
      h.insertAdjacentHTML(
        'beforebegin',
        `<i class="sico sbig" style="background:${k[0]}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${k[1]}</svg></i>`
      );
    });
    $('sheetBody').addEventListener('click', e => {
      const g = e.target.closest('[data-go]');
      if (!g) return;
      const pg = g.dataset.go;
      // Position auf der Übersicht merken, damit „Zurück“ wieder an dieselbe Stelle führt
      const fromMain = !$('sheetBody').querySelector('.spg[data-pg="main"]').hidden;
      if (fromMain && pg !== 'main') sheet._mainY = sheet.scrollTop;
      $('sheetBody')
        .querySelectorAll('.spg')
        .forEach(x => {
          x.hidden = x.dataset.pg !== pg;
          x.classList.remove('in', 'back');
        });
      if (pg === 'main') $('setMain').innerHTML = setMainHTML();
      sheet.scrollTop = pg === 'main' ? sheet._mainY || 0 : 0;
      $('sheetBody').scrollTop = 0;
      void $('sheetBody').offsetWidth;
      const np = $('sheetBody').querySelector(`.spg[data-pg="${pg}"]`);
      np?.classList.add(pg === 'main' ? 'back' : 'in');
      clearTimeout(np?._t);
      if (np) np._t = setTimeout(() => np.classList.remove('in', 'back'), 1100);
      sheetNav();
    });
    if (pg) $('sheetBody').querySelector(`[data-go="${pg}"]`)?.click();
    const seg = (id, fn) =>
      $(id).addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        fn(b.dataset.v);
        setSeg($(id), b.dataset.v);
        save();
        compute();
        render();
      });
    seg('ruleSeg', v => {
      S.rule = v;
      setTimeout(tipPrev, 0);
    });
    tipPrev();
    setPrevs();
    if (!$('sheetBody')._pvH) {
      $('sheetBody')._pvH = 1;
      const sb = $('sheetBody'),
        up = () => {
          if (sheet.dataset.mode === 'settings') setTimeout(setPrevs, 0);
        };
      sb.addEventListener('change', up);
      sb.addEventListener('input', up);
      sb.addEventListener('click', e => {
        const lb = e.target.closest('#lvlSeg2 button');
        if (lb && sheet.dataset.mode === 'settings') {
          setLevel(+lb.dataset.v);
          setTimeout(() => {
            setPrevs();
            autoSum();
          }, 0);
          return;
        }
        const m = e.target.closest('.lkm[data-th], .lkauto');
        if (m && sheet.dataset.mode === 'settings') {
          const v = m.classList.contains('lkauto')
            ? S.theme === 'auto'
              ? matchMedia('(prefers-color-scheme: dark)').matches
                ? 'dark'
                : 'light'
              : 'auto'
            : m.dataset.th;
          if (v !== S.theme) {
            S.theme = v;
            save();
            haptic();
            softly(applyTheme);
            setTimeout(lookPrev, 0);
          }
        }
        if (e.target.closest('.seg, .chl, [data-odel], [data-oset], .obtn')) up();
      });
    }
    if (!$('sheetBody')._ordH)
      (($('sheetBody')._ordH = 1),
        $('sheetBody').addEventListener('click', e => {
          const b = e.target.closest('#ordEd, #ordReset, [data-mv]');
          if (!b || sheet.dataset.mode !== 'settings') return;
          if (b.id === 'ordEd') st.ordEd = !st.ordEd;
          else if (b.id === 'ordReset') S.homeOrder = null;
          else {
            const o = homeOrder(),
              i = o.indexOf(b.dataset.mv),
              j = i + +b.dataset.d;
            if (j < 0 || j >= o.length) return;
            [o[i], o[j]] = [o[j], o[i]];
            S.homeOrder = o;
            st.ordMoved = b.dataset.mv;
          }
          save();
          applyHomeOrder();
          const box = $('spv').parentElement,
            sb = $('sheetBody'),
            y = sb.scrollTop;
          box
            .querySelectorAll('.spvh, #spv, #ordReset')
            .forEach((x, n) => (n ? x.remove() : (x.outerHTML = startPrev())));
          sb.scrollTop = y;
          if (st.ordMoved) {
            const r = $('spv').querySelector(`[data-k="${st.ordMoved}"]`);
            r?.classList.add('moved');
            st.ordMoved = '';
          }
        }));
    seg('navSeg', v => {
      S.nav = v;
    });
    seg('langSeg', v => {
      S.lang = v;
      save();
      st.leaving = true;
      setTimeout(() => location.reload(), 250);
    });
    seg('startSeg', v => {
      S.startTab = v;
    });
    seg('rightSeg', v => {
      S.right = v;
      const n = $('rightSeg').nextElementSibling;
      if (n)
        n.textContent = {
          save: 'Ersparnis gegenüber der nächsten Tankstelle, Anfahrt schon abgezogen.',
          full: `Was ${f0.format(S.liters)} Liter dort kosten.`,
          diff: 'Cent unter oder über dem Durchschnitt.',
        }[v];
    });
    seg('distSeg', v => {
      S.distMode = v;
    });
    seg('minSeg', v => {
      S.minSave = +v;
      setTimeout(umPrev, 0);
    });
    seg('roundSeg', v => {
      S.round = v === 'rt';
      setTimeout(umPrev, 0);
    });
    seg('detSeg', v => {
      S.maxDet = +v;
      setTimeout(umPrev, 0);
    });
    seg('kmSeg', v => {
      S.kmCost = +v;
      setTimeout(umPrev, 0);
    });
    umPrev();
    seg('locSeg', v => {
      S.locMode = v;
    });
    seg('refSeg', v => {
      S.refMin = +v;
    });
    seg('fuelSet', v => {
      S.fuel = v;
      sheet.dataset.reload = '1';
    });
    $('sRad').addEventListener('input', e => {
      S.rad = +e.target.value;
      $('sRadOut').textContent = S.rad + ' km';
      e.target.style.setProperty('--p', ((S.rad - 1) / 49) * 100 + '%');
      sheet.dataset.reload = '1';
      save();
    });
    $('verChk')?.addEventListener('click', () => checkUpdate(true));
    $('sheetBody').addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.k) {
        S[t.dataset.k] = t.checked;
        if (t.dataset.k === 'haptic') hapMode();
        if (t.dataset.k === 'noRecent' && t.checked) S.recent = [];
        if (t.dataset.k === 'compact' || t.dataset.k === 'calm') applyTheme();
        if (t.dataset.k === 'tiles') {
          save();
          render();
        }
        t.closest('.lcard')?.classList.toggle('off', !t.checked);
        if (t.dataset.k === 'at' || t.dataset.k === 'cz') {
          sheet.dataset.reload = '1';
          st.fetchKey = '';
          st.lastFetch = null;
        }
      } else if (t.dataset.card) {
        S.cards = { ...S.cards, [t.dataset.card]: t.checked };
        t.closest('.spr')?.classList.toggle('off', !t.checked);
      } else return;
      save();
      compute();
      render();
    });
    $('sWarn').addEventListener('input', () => {
      S.warnKm = +$('sWarn').value;
      $('sWarnOut').textContent = S.warnKm + ' km';
      $('sWarn').style.setProperty('--p', ((S.warnKm - 20) / 180) * 100 + '%');
      save();
      render();
    });
    const upd = () => {
      const c = parseFloat(String($('sCons').value).replace(',', '.')),
        l = parseFloat(String($('sLit').value).replace(',', '.'));
      if (c > 0 && c < 50) S.cons = c;
      if (l > 0 && l < 300 && l !== S.liters) {
        S.liters = l;
        S.autoL = false;
      }
      const tk = parseFloat(String($('sTank').value).replace(',', '.'));
      if (tk >= 10 && tk <= 250 && tk !== S.tank) {
        S.tank = tk;
        if (S.autoL && levelNow() != null) S.liters = Math.max(5, Math.round(S.tank * (1 - S.level.v)));
      }
      save();
      compute();
      render();
      autoSum();
    };
    autoSum();
    carBar();
    $('costBtn')?.addEventListener('click', () => {
      sheet.dataset.back = 'auto';
      showCost();
    });
    $('discBtn')?.addEventListener('click', () => {
      sheet.dataset.back = 'auto';
      showDisc();
    });
    $('e10Btn')?.addEventListener('click', () => {
      sheet.dataset.back = 'auto';
      showE10();
    });
    $('remBtn')?.addEventListener('click', () => {
      sheet.dataset.back = 'auto';
      showRem();
    });
    $('acBtn')?.addEventListener('click', () => {
      sheet.dataset.back = 'auto';
      showAc();
    });
    $('siriBtn')?.addEventListener('click', () => {
      sheet.dataset.back = 'unterw';
      showSiri();
    });
    $('famBtn')?.addEventListener('click', () => shareFamily());
    $('carBar').addEventListener('click', e => {
      const b = e.target.closest('[data-car]');
      if (b && +b.dataset.car !== S.carI) {
        useCar(+b.dataset.car);
        save();
        haptic();
        carRefresh();
        return;
      }
      if (e.target.closest('#carAdd')) {
        syncCar();
        const n = S.cars.length;
        S.cars.push({ n: `Auto ${n + 1}`, c: n, cons: S.cons, tank: S.tank, liters: S.liters, fuel: S.fuel });
        useCar(n);
        save();
        haptic();
        carRefresh();
        setTimeout(() => {
          $('carName')?.focus();
          $('carName')?.select();
        }, 50);
        return;
      }
      if (e.target.closest('#carDel') && S.cars.length > 1 && confirm(`„${carName()}“ löschen?`)) {
        S.cars.splice(S.carI, 1);
        S.carI = Math.max(0, S.carI - 1);
        const c = S.cars[S.carI];
        for (const k of CARK) if (c[k] !== undefined) S[k] = c[k];
        save();
        carRefresh();
      }
    });
    $('carBar').addEventListener('input', e => {
      if (e.target.id !== 'carName') return;
      S.cars[S.carI].n = e.target.value.trim().slice(0, 24) || 'Mein Auto';
      save();
      const on = $('carBar').querySelector('.carc.on');
      if (on) on.lastChild.textContent = S.cars[S.carI].n;
      renderLevel();
    });
    ['sCons', 'sLit', 'sTank'].forEach(i =>
      $(i).addEventListener('input', () => {
        upd();
        umPrev();
      })
    );
    $('sheetBody')
      .querySelectorAll('[data-st]')
      .forEach(b =>
        b.addEventListener('click', () => {
          const inp = $(b.dataset.st),
            d = +b.dataset.d,
            v = parseFloat(String(inp.value).replace(',', '.')) || 0;
          const nv = Math.min(+inp.max, Math.max(+inp.min, Math.round((v + d) * 10) / 10));
          inp.value = Math.abs(d) < 1 ? nv.toFixed(1) : String(Math.round(nv));
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          b.closest('.stpr').classList.remove('bump');
          void b.offsetWidth;
          b.closest('.stpr').classList.add('bump');
        })
      );
    // Suche in den Einstellungen
    $('sheetBody').addEventListener('input', e => {
      if (e.target.id !== 'setQ') return;
      const q = e.target.value.trim().toLowerCase(),
        m = $('setMain');
      let any = false;
      m.querySelectorAll('.sgrp').forEach(g => {
        let n = 0;
        g.querySelectorAll('.srow').forEach(r => {
          const ok =
            !q || q.split(/\s+/).every(w => r.dataset.q.includes(w) || r.textContent.toLowerCase().includes(w));
          r.hidden = !ok;
          n += ok;
        });
        g.hidden = !n;
        const c = g.previousElementSibling;
        if (c?.classList.contains('scap')) c.hidden = !n;
        any ||= n > 0;
      });
      m.querySelector('.skey')?.toggleAttribute('hidden', !!q);
      $('setQNone').hidden = any;
    });
    $('orteBody').addEventListener('click', e => {
      const a = e.target.closest('[data-oset]'),
        d = e.target.closest('[data-odel]');
      if (a && S.pos) {
        S.places = {
          ...(S.places || {}),
          [a.dataset.oset]: {
            lat: S.pos.lat,
            lng: S.pos.lng,
            label:
              !S.pos.label || /^(Aktueller|Mein) Standort/.test(S.pos.label)
                ? `Standort vom ${new Date().toLocaleDateString(LOC)}`
                : S.pos.label,
          },
        };
        toast(`${a.dataset.oset === 'home' ? 'Zuhause' : 'Arbeit'} gespeichert`);
      } else if (d) {
        const P = { ...(S.places || {}) };
        delete P[d.dataset.odel];
        S.places = P;
      } else if (e.target.closest('#recDel')) {
        S.recent = [];
        toast('Suchverlauf gelöscht');
      } else return;
      save();
      renderSugg?.();
      $('orteBody').innerHTML = orteHTML();
    });
    const sure = (b, txt, fn) => {
      const t = b.querySelector('.lb') || b;
      if (!b.dataset.sure) {
        b.dataset.sure = 1;
        b.dataset.old = t.innerHTML;
        t.innerHTML = `${txt}<small>Zum Bestätigen noch mal tippen</small>`;
        b.classList.add('sure');
        setTimeout(() => {
          if (b.isConnected) {
            delete b.dataset.sure;
            t.innerHTML = b.dataset.old;
            b.classList.remove('sure');
          }
        }, 4000);
        return;
      }
      fn();
    };
    $('bkSave').addEventListener('click', backup);
    $('bkLoad').addEventListener('click', () => $('bkFile').click());
    $('bkFile').addEventListener('change', e => {
      const f = e.target.files?.[0];
      if (f) restore(f);
      e.target.value = '';
    });
    $('histDel').addEventListener('click', e =>
      sure(e.currentTarget, 'Wirklich löschen?', () => {
        HIST = { st: {}, seen: {}, area: [] };
        store('tankradar-hist', HIST);
        toast('Preisverlauf gelöscht');
        render();
      })
    );
    $('setDel').addEventListener('click', e =>
      sure(e.currentTarget, 'Wirklich zurücksetzen?', () => {
        const keep = {
          favs: S.favs,
          places: S.places,
          recent: S.recent,
          onb: S.onb,
          bkAt: S.bkAt,
          pos: S.pos,
          level: S.level,
        };
        S = Object.assign(S, structuredClone(DEF), keep);
        for (const k of Object.keys(S)) if (!(k in DEF) && !(k in keep)) delete S[k];
        save();
        location.reload();
      })
    );
    $('allDel').addEventListener('click', e =>
      sure(e.currentTarget, 'Wirklich alles?', () => {
        for (const k of [
          'tankradar',
          'tankradar-hist',
          'tankradar-log',
          'tankradar-last',
          'tankradar-hours',
          'tankradar-osm',
          'tankradar-osmarea',
        ])
          localStorage.removeItem(k);
        location.reload();
      })
    );
    $('instBtn')?.addEventListener('click', async () => {
      try {
        installEv.prompt();
        await installEv.userChoice;
      } catch {}
      installEv = null;
      showSettings('about');
    });
    $('shareApp').addEventListener('click', shareApp);
    $('privBtn').addEventListener('click', showPrivacy);
    $('srcBtn').addEventListener('click', showSources);
    $('welBtn').addEventListener('click', showWelcome);
    $('suBtn')?.addEventListener('click', () => showSetup(0));
    $('tourBtn')?.addEventListener('click', () => {
      closeSheet();
      setTab('start');
      setTimeout(startTour, 450);
    });
  }

  /* ---------- Backup ---------- */
  function backup() {
    const data = { app: 'tankradar', v: 1, at: new Date().toISOString(), settings: S, hist: HIST, hours: HRS };
    const name = `tankradar-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    try {
      const file = new File([blob], name, { type: 'application/json' });
      if (navigator.canShare?.({ files: [file] })) {
        navigator
          .share({ files: [file], title: 'Tankradar-Backup' })
          .then(bkDone)
          .catch(() => {});
        return;
      }
    } catch {}
    bkDone();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1500);
    toast('Backup gespeichert');
  }
  function bkDone() {
    S.bkAt = Date.now();
    save();
  }
  async function restore(file) {
    try {
      const d = JSON.parse(await file.text());
      if (d?.app !== 'tankradar' || typeof d.settings !== 'object') throw 0;
      if (
        !confirm(
          `Backup vom ${new Date(d.at).toLocaleDateString(LOC)} laden? Deine aktuellen Daten auf diesem Gerät werden ersetzt.`
        )
      )
        return;
      store('tankradar', { ...d.settings, onb: 1 });
      store('tankradar-hist', d.hist || { st: {}, seen: {}, area: [] });
      store('tankradar-hours', d.hours || {});
      localStorage.removeItem('tankradar-last');
      location.reload();
    } catch {
      toast('Diese Datei ist kein Tankradar-Backup');
    }
  }
  async function shareApp() {
    const url = location.origin + location.pathname;
    try {
      if (navigator.share)
        await navigator.share({ title: 'Tankradar', text: 'Günstig tanken in der Nähe – mit Umweg-Rechner:', url });
      else {
        await navigator.clipboard.writeText(url);
        toast('Link kopiert');
      }
    } catch {}
  }

  /* ---------- Willkommen, Datenschutz, Quellen ---------- */
  function showWelcome() {
    sheet.dataset.mode = 'welcome';
    openSheet(
      `<div class="whero"><img src="icon-180.png" alt=""><h2>Willkommen bei Tankradar</h2>
    <p>Die günstigste Tankstelle in deiner Nähe – und ob sich der Umweg lohnt.</p></div>
    <ul class="ob">
      <li><span class="e">⛽️</span><div><b>Live-Preise im Umkreis bis 50 km</b><span>Ganz Deutschland – in Grenznähe auch Österreich und Tschechien</span></div></li>
      <li><span class="e">🧮</span><div><b>Lohnt sich der Umweg?</b><span>Gerechnet mit deinem Verbrauch und dem echten Weg</span></div></li>
      <li><span class="e">🛣️</span><div><b>Tanken auf der Strecke</b><span>Die günstigsten Stopps entlang deiner Route</span></div></li>
      <li><span class="e">🔒</span><div><b>Ohne Konto, ohne Werbung</b><span>Alles bleibt auf deinem Gerät</span></div></li>
    </ul>
    <div class="step"><b>1. Standort</b><p>Damit Tankradar die Tankstellen um dich findet. Dein iPhone fragt gleich nach – tippe auf <b>„Erlauben“</b>.</p><button type="button" class="btn pri lago" id="obLoc">${S.pos?.gps ? '✓ Standort ist freigegeben' : PIN + 'Standort verwenden'}</button></div>
    ${
      KEY0
        ? ''
        : `<div class="step"><b>2. Live-Preise (kostenlos)</b><p>Für echte Preise brauchst du einen kostenlosen Key von Tankerkönig – dauert eine Minute. Bis dahin: Beispielpreise.</p>
      <div class="two"><a class="btn" href="https://onboarding.tankerkoenig.de" target="_blank" rel="noopener">Key holen</a><button type="button" class="btn" id="obKey">${apiKey() ? '✓ Key eingetragen' : 'Key eintragen'}</button></div></div>`
    }
    ${standalone() ? '' : `<div class="step"><b>${KEY0 ? 2 : 3}. Als App installieren</b><p>${isIOS ? (EN ? 'In Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.' : 'In Safari auf <b>Teilen</b> und dann <b>Zum Home-Bildschirm</b> tippen.') : 'Im Browser-Menü <b>App installieren</b> wählen.'} Dann startet Tankradar wie eine echte App.</p></div>`}
    <button type="button" class="btn pri wbtn2" id="obGo">Los geht's</button>
    <p class="note" style="text-align:center">Dein Gerät fragt Preise und Karten direkt bei den Diensten ab. <a href="#" id="obPriv">Datenschutz</a></p>`,
      'Willkommen'
    );
    $('obLoc').addEventListener('click', () => {
      locate();
      $('obLoc').textContent = 'Standort wird gesucht …';
    });
    $('obKey')?.addEventListener('click', () => {
      S.onb = 1;
      save();
      showSettings('key');
      setTimeout(() => $('sKey')?.focus(), 350);
    });
    $('obGo').addEventListener('click', () => {
      S.onb = 1;
      save();
      showSetup(0);
    });
    $('obPriv').addEventListener('click', e => {
      e.preventDefault();
      showPrivacy();
    });
  }

  // Erster Start: vier kurze Fragen, damit die App gleich passt – danach die Einführung
  const SUQ = [
    {
      k: 'theme',
      q: 'Wie soll Tankradar aussehen?',
      o: [
        [
          'light',
          'Hell',
          'Klar und freundlich',
          '#ffcc00',
          '<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
        ],
        [
          'dark',
          'Dunkel',
          'Schont die Augen, nachts ideal',
          '#5856d6',
          '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
        ],
        [
          'auto',
          'Wie mein iPhone',
          'Wechselt automatisch mit dem System',
          '#8e8e93',
          '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M12 6v12" /><path d="M12 6a6 6 0 0 1 0 12" fill="currentColor"/>',
        ],
      ],
    },
    {
      k: 'fuel',
      q: 'Was tankst du?',
      o: [
        [
          'e5',
          'Super 95',
          'Benzin (E5)',
          '#34c759',
          '<path d="M4 20V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14M3 20h12M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/><path d="M6.5 8h5"/>',
        ],
        [
          'e10',
          'E10',
          'Benzin mit 10 % Ethanol',
          '#30b0c7',
          '<path d="M4 20V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14M3 20h12M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/><path d="M6.5 8h5"/>',
        ],
        [
          'diesel',
          'Diesel',
          '',
          '#ff9500',
          '<path d="M4 20V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14M3 20h12M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/><path d="M6.5 8h5"/>',
        ],
      ],
    },
    {
      k: 'liters',
      q: 'Wie viel tankst du meistens?',
      n: 'Damit rechnet Tankradar, ob sich ein Umweg lohnt.',
      slider: true,
    },
    {
      k: 'nav',
      q: 'Womit navigierst du?',
      n: 'Öffnet sich, wenn du auf „Los“ tippst.',
      o: [
        [
          'apple',
          'Apple Karten',
          'Schon auf jedem iPhone',
          '#34c759',
          '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 0v14m6-12v14"/>',
        ],
        [
          'google',
          'Google Maps',
          '',
          '#007aff',
          '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
        ],
      ],
    },
  ];
  function showSetup(i) {
    const Q = SUQ[i];
    sheet.dataset.mode = 'setup';
    const cur = S[Q.k];
    openSheet(
      `<div class="sup" style="--i:${i}">
    <div class="supt">${i ? `<button type="button" class="supb" data-sb aria-label="Zurück">‹</button>` : '<span></span>'}<div class="supd">${SUQ.map((_, j) => `<i class="${j < i ? 'ok' : j === i ? 'on' : ''}"></i>`).join('')}</div><span class="supn">${i + 1} / ${SUQ.length}</span></div>
    <h2>${Q.q}</h2>${Q.n ? `<p class="lead">${Q.n}</p>` : ''}
    ${
      Q.slider
        ? `<div class="sul"><div class="sulv"><button type="button" class="sulb" data-d="-1" aria-label="Weniger">−</button><div class="suln"><b id="suLv">${S.liters}</b><span>Liter</span></div><button type="button" class="sulb" data-d="1" aria-label="Mehr">+</button></div>
      <div class="sulc"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14M3 20h12M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/><path d="M6.5 8h5"/></svg><small id="suLt"></small></div>
      <input type="range" id="suLr" min="5" max="100" step="1" value="${S.liters}" aria-label="Tankmenge in Litern" style="--p:${((S.liters - 5) / 95) * 100}%">
      <div class="sulk"><span>5 l</span><span>100 l</span></div>
      <div class="sulq">${[20, 30, 40, 50, 60]
        .map(v => `<button type="button" data-q="${v}"${v === S.liters ? ' class="on"' : ''}>${v} l</button>`)
        .join('')}</div></div>
      <button type="button" class="btn pri supgo" id="suNext">Weiter</button>`
        : `<div class="supo">${Q.o
            .map(
              ([v, t, d, c, ic]) =>
                `<button type="button" class="supc${String(cur) === String(v) ? ' on' : ''}" data-sv="${v}" style="--c:${c}"><i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ic}</svg></i><span><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span><em aria-hidden="true"></em></button>`
            )
            .join('')}</div>`
    }
    <p class="note" style="text-align:center">Alles lässt sich später in den Einstellungen ändern.</p></div>`,
      'Einrichtung'
    );
    const body = $('sheetBody');
    body.querySelector('[data-sb]')?.addEventListener('click', () => showSetup(i - 1));
    const next = () => {
      if (i + 1 < SUQ.length) showSetup(i + 1);
      else {
        compute();
        render();
        closeSheet(); // startet danach die Einführung
        toast('Fertig – Tankradar ist eingerichtet');
      }
    };
    if (Q.slider) {
      const r = $('suLr');
      let lastV = S.liters;
      const setL = (v, fromRange) => {
        v = Math.max(5, Math.min(100, Math.round(v)));
        S.liters = v;
        S.autoL = false;
        $('suLv').textContent = v;
        $('suLt').textContent =
          v <= 15
            ? 'Nur für zwischendurch'
            : v <= 30
              ? 'Kleinwagen oder halber Tank'
              : v <= 50
                ? 'Typisch für die meisten Autos'
                : v <= 70
                  ? 'Großer Tank – SUV oder Kombi'
                  : 'Transporter oder Wohnmobil';
        if (!fromRange) r.value = v;
        r.style.setProperty('--p', ((v - 5) / 95) * 100 + '%');
        body.querySelectorAll('.sulq button').forEach(b => b.classList.toggle('on', +b.dataset.q === v));
        if (v !== lastV && (v % 5 === 0 || !fromRange)) haptic();
        lastV = v;
      };
      setL(S.liters);
      r.addEventListener('input', () => setL(+r.value, true));
      body.querySelectorAll('.sulb').forEach(b => {
        let t = 0;
        const step = () => setL(S.liters + +b.dataset.d);
        const stop = () => clearInterval(t);
        b.addEventListener('click', step);
        b.addEventListener('pointerdown', () => {
          stop();
          t = setTimeout(() => (t = setInterval(step, 70)), 380);
        });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, stop));
      });
      body.querySelector('.sulq').addEventListener('click', e => {
        const b = e.target.closest('[data-q]');
        if (b) setL(+b.dataset.q);
      });
      $('suNext').addEventListener('click', () => {
        save();
        haptic();
        next();
      });
      return;
    }
    body.querySelectorAll('[data-sv]').forEach(b =>
      b.addEventListener('click', () => {
        const v = b.dataset.sv;
        S[Q.k] = Q.k === 'liters' ? +v : v;
        if (Q.k === 'liters') S.autoL = false;
        if (Q.k === 'theme') applyTheme();
        save();
        haptic();
        body.querySelectorAll('.supc').forEach(x => x.classList.toggle('on', x === b));
        setTimeout(() => {
          if (sheet.dataset.mode === 'setup') next();
        }, 380);
      })
    );
  }
  // Vor der iOS-Abfrage: eigener, schöner Hinweis – iOS selbst zeigt leider immer die Web-Adresse
  const PIN =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5a7 7 0 0 0-7 7c0 5.2 6.1 11.4 6.4 11.7.3.3.9.3 1.2 0 .3-.3 6.4-6.5 6.4-11.7a7 7 0 0 0-7-7Zm0 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z"/></svg>';
  function showLocAsk() {
    sheet.dataset.mode = 'locask';
    openSheet(
      `<div class="lask">
    <div class="laic"><img src="icon-180.png" alt=""><span class="lapin">${PIN}</span></div>
    <h2>Tankradar braucht deinen Standort</h2>
    <p>Damit du sofort die günstigsten Tankstellen um dich herum siehst – unterwegs immer aktuell.</p>
    <ul class="lapt">
      <li><i>🔒</i>Bleibt auf deinem Gerät</li>
      <li><i>⏱️</i>Nur solange die App offen ist</li>
    </ul>
    <button type="button" class="btn pri lago" id="laGo">${PIN}Standort verwenden</button>
    <button type="button" class="btn lano" id="laNo">Lieber einen Ort suchen</button>
    <p class="lahint">Gleich fragt dein iPhone nach – tippe dort auf <b>„Erlauben“</b>. ${isIOS ? 'Damit es nicht jedes Mal fragt: Einstellungen › Apps › Safari › Standort › <b>Erlauben</b>.' : ''}</p>
  </div>`,
      'Standort'
    );
    $('laGo').addEventListener('click', () => {
      S.locAsked = Date.now();
      save();
      closeSheet();
      locate();
    });
    $('laNo').addEventListener('click', () => {
      S.locAsked = Date.now();
      save();
      closeSheet();
      setTimeout(() => $('q').focus(), 350);
      if (S.pos) loadStations();
      else render();
    });
  }
  // Beim Start: Ist der Standort schon erlaubt, direkt loslegen – sonst erst unser eigener Hinweis
  async function startLoc() {
    // Gerade erst geortet (unter 10 Min) oder „Nur auf Tippen“: letzten Standort nehmen, iOS gar nicht erst fragen
    const fresh = S.pos?.gps && S.gpsAt && Date.now() - S.gpsAt < 10 * 60e3;
    if (S.pos && (S.locMode === 'tap' || fresh)) {
      loadStations();
      renderLoc();
      return;
    }
    let state = '';
    try {
      state = (await navigator.permissions?.query({ name: 'geolocation' }))?.state || '';
    } catch {}
    if (state === 'granted' || !navigator.geolocation || (st0go && state !== 'denied')) return locate();
    if (state === 'denied') {
      if (S.pos) loadStations();
      else {
        st.err = 'Kein Zugriff auf deinen Standort – such oben einfach nach einem Ort.';
        st.errAct = 'search';
        render();
      }
      return;
    }
    if (S.locAsked) return locate(); // unseren Hinweis nur einmal zeigen, danach direkt
    if (S.pos) loadStations(); // letzte Position schon mal zeigen
    showLocAsk();
  }
  function showPrivacy() {
    sheet.dataset.mode = 'info';
    const ico = p =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
    const tile = (bg, p) => `<i class="srci" style="background:${bg}">${ico(p)}</i>`;
    const row = (t, name, what) =>
      `<div class="srcr">${t}<span class="srct"><b>${name}</b><small>${what}</small></span></div>`;
    const NO = (p, b, sm) =>
      `<div class="pvn"><i>${ico(p)}<em>${ico('<path d="M5 19 19 5"/>')}</em></i><b>${b}</b><small>${sm}</small></div>`;
    openSheet(
      `<div class="srch"><i class="srcbig pvbig">${ico('<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z"/><path d="M9 12l2 2 4-4"/>')}</i>
      <h2>Datenschutz</h2><p>Deine Daten gehören dir. Tankradar sammelt nichts über dich.</p></div>
    <div class="pvns">
      ${NO('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>', 'Kein Konto', 'Ohne Anmeldung')}
      ${NO('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 15l2.5-6 2.5 6M8 13h3M15 9v6h1.5a2.5 2.5 0 0 0 0-5H15"/>', 'Keine Werbung', 'Nirgends')}
      ${NO('<circle cx="12" cy="12" r="3"/><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/>', 'Kein Tracking', 'Keine Analyse')}
    </div>
    <p class="scap">Auf deinem iPhone</p>
    <div class="srcg">
      ${row(tile('linear-gradient(145deg,#5ac8fa,#007aff)', '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>'), 'Bleibt auf deinem Gerät', 'Einstellungen, Favoriten, Orte und Preisverlauf. Nichts davon geht an einen Server – außer du teilst selbst ein Backup.')}
      ${row(tile('linear-gradient(145deg,#34c759,#1f9e44)', '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'), 'Dein Standort', 'Nur mit deiner Erlaubnis und nur, solange die App offen ist.')}
    </div>
    <p class="scap">Diese Dienste fragt dein Gerät direkt</p>
    <div class="srcg">
      ${row(`<i class="srci srcf srcf-de" aria-hidden="true"></i>`, 'Tankerkönig', 'Preise und Öffnungszeiten in Deutschland')}
      ${row(`<i class="srci srcf srcf-at" aria-hidden="true"></i>`, 'E-Control', 'Preise in Österreich – nur in Grenznähe, abschaltbar')}
      ${row(tile('linear-gradient(145deg,#7ebc6f,#3f8f3a)', '<path d="M9 4 3 6.5v13.5L9 17.5l6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>'), 'OpenStreetMap', 'Ortssuche, Karte im Kartenbereich und Fahrmodus, Ausstattung einer Tankstelle, wenn du sie öffnest')}
      ${row(tile('linear-gradient(145deg,#ff9f0a,#e06a00)', '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8"/>'), 'OSRM', 'Fahrstrecke und Fahrzeit')}
      ${row(tile('linear-gradient(145deg,#636366,#2c2c2e)', '<path d="M9 19c-4 1.5-4-2-6-2.5M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>'), 'GitHub Pages', 'Stellt die App bereit, dazu die Daten für Tschechien')}
    </div>
    <div class="srcn">${ico('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>')}<p><b>Wie bei jeder Website</b>Diese Dienste sehen deine IP-Adresse und die jeweilige Anfrage – mehr nicht.</p></div>
    <button type="button" class="srow pvdel" id="privDel"><i class="srci" style="background:linear-gradient(145deg,#ff6961,#e5322d)">${ico('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>')}</i><span class="srct"><b>Alles löschen</b><small>${S.onb ? 'Einstellungen › Daten & Backup' : 'Oder die Website-Daten im Browser entfernen'}</small></span></button>
    <p class="note pvft">Alle Preise und Öffnungszeiten ohne Gewähr.</p>
    <button type="button" class="btn wbtn2" id="infoBack">Zurück</button>`,
      'Datenschutz'
    );
    $('infoBack').addEventListener('click', () => (S.onb ? showSettings() : showWelcome()));
    $('privDel').addEventListener('click', () => (S.onb ? showSettings('daten') : showWelcome()));
  }
  function showSources() {
    sheet.dataset.mode = 'info';
    const ico = p =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
    const OUT = ico('<path d="M7 17 17 7M9 7h8v8"/>');
    const row = (href, tile, name, what, lic) =>
      `<a class="srcr" href="${href}" target="_blank" rel="noopener">${tile}<span class="srct"><b>${name}</b><small>${what}</small>${lic ? `<em>${lic}</em>` : ''}</span><i class="srco">${OUT}</i></a>`;
    const tile = (bg, p) => `<i class="srci" style="background:${bg}">${ico(p)}</i>`;
    const flag = c => `<i class="srci srcf srcf-${c}" aria-hidden="true"></i>`;
    openSheet(
      `<div class="srch"><i class="srcbig">${ico('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 8h7M9 12h5"/>')}</i>
      <h2>Quellen & Lizenzen</h2><p>Tankradar nutzt offene Daten. Danke an alle, die sie bereitstellen.</p></div>
    <p class="scap">Preise</p>
    <div class="srcg">
      ${row('https://creativecommons.tankerkoenig.de', flag('de'), 'Tankerkönig', 'Preise und Öffnungszeiten in Deutschland, Daten der MTS-K', 'CC BY 4.0')}
      ${row('https://www.e-control.at', flag('at'), 'E-Control', 'Spritpreisrechner für Österreich', '')}
      ${row('https://mf.gov.cz', flag('cz'), 'Finanzministerium ČR', 'Höchstpreise für Tschechien', '')}
      ${row('https://www.openholidaysapi.org', tile('linear-gradient(145deg,#ff375f,#c2183d)', '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'), 'OpenHolidays', 'Schulferien und Feiertage für die Ferien-Warnung', 'ODbL')}
      ${row('https://data.ecb.europa.eu', tile('linear-gradient(145deg,#2f6fd6,#1b3f8f)', '<path d="M17 6.5A6.5 6.5 0 1 0 17 17.5M4 10h9M4 14h9"/>'), 'Europäische Zentralbank', 'Wechselkurs Kronen in Euro', '')}
    </div>
    <p class="scap">Karte & Wege</p>
    <div class="srcg">
      ${row('https://www.openstreetmap.org/copyright', tile('linear-gradient(145deg,#7ebc6f,#3f8f3a)', '<path d="M9 4 3 6.5v13.5L9 17.5l6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>'), 'OpenStreetMap', 'Karte, Ortssuche, Ausstattung und Tankstellen in Tschechien. © OpenStreetMap-Mitwirkende', 'ODbL')}
      ${row('https://project-osrm.org', tile('linear-gradient(145deg,#ff9f0a,#e06a00)', '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8"/>'), 'OSRM', 'Fahrstrecke und Fahrzeit', 'BSD-2')}
      ${row('https://github.com/naptha/tesseract.js', tile('linear-gradient(145deg,#64d2ff,#0a84ff)', '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>'), 'Tesseract.js', 'Texterkennung für den Quittungs-Scan, läuft auf dem Gerät', 'Apache-2.0')}
      ${row('https://leafletjs.com', tile('linear-gradient(145deg,#b1e26b,#5fa52a)', '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19 13 11"/>'), 'Leaflet', 'Kartendarstellung', 'BSD-2')}
    </div>
    <p class="scap">Marken</p>
    <div class="srcg"><div class="srcr">${tile('linear-gradient(145deg,#bf5af2,#7d2fd0)', '<path d="M12 3l2.4 5.6L20 9.3l-4.3 3.9 1.2 5.8L12 16.1 7.1 19l1.2-5.8L4 9.3l5.6-.7z"/>')}<span class="srct"><b>Marken-Logos</b><small>Website-Symbole der Anbieter über Google. Die Marken gehören ihren Inhabern.</small></span></div></div>
    <div class="srcn">${ico('<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z"/><path d="M9 12l2 2 4-4"/>')}<p><b>Privates Projekt</b>Ohne Verbindung zu den genannten Anbietern oder Marken. Alle Angaben ohne Gewähr.</p></div>
    <div class="setbtns"><button type="button" class="btn" id="infoPriv">Datenschutz</button><button type="button" class="btn" id="infoBack">Einstellungen</button></div>`,
      'Quellen'
    );
    $('infoBack').addEventListener('click', showSettings);
    $('infoPriv').addEventListener('click', showPrivacy);
  }

  /* ---------- Öffnungszeiten & Teilen ---------- */
  async function shareText(r) {
    const url = appLink(r);
    const text = `${title(r)}, ${addr(r)}: ${FUEL[S.fuel]} ${f3.format(r.p)} € (Stand ${time(st.at || Date.now())} Uhr)`;
    try {
      if (navigator.share) await navigator.share({ title: title(r), text, url });
      else {
        await navigator.clipboard.writeText(text + ' ' + url);
        toast('In die Zwischenablage kopiert');
      }
    } catch {}
  }
  // Preis als Bild: fertige Preiskarte (1080 × 1350) für WhatsApp & Co.
  const T = x => (EN && window.trEN ? window.trEN(x) : x);
  async function priceCard(r) {
    const W = 1080,
      H = 1350,
      c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const FF = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif';
    try {
      await document.fonts?.ready;
    } catch {}
    const font = (w, px) => {
      g.font = `${w} ${px}px ${FF}`;
    };
    const rr = (x, y, w, h, rad) => {
      g.beginPath();
      if (g.roundRect) g.roundRect(x, y, w, h, rad);
      else {
        g.moveTo(x + rad, y);
        g.arcTo(x + w, y, x + w, y + h, rad);
        g.arcTo(x + w, y + h, x, y + h, rad);
        g.arcTo(x, y + h, x, y, rad);
        g.arcTo(x, y, x + w, y, rad);
        g.closePath();
      }
    };
    const fit = (t, max) => {
      if (g.measureText(t).width <= max) return t;
      while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1);
      return t + '…';
    };
    const best = st.best && r.id === st.best.id,
      cheap = r.p === st.cheap;
    const accent = best || cheap ? '#34c759' : '#0a84ff';
    // Hintergrund
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0c1424');
    bg.addColorStop(1, '#0a0f14');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const glow = (x, y, rad, col) => {
      const q = g.createRadialGradient(x, y, 0, x, y, rad);
      q.addColorStop(0, col);
      q.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = q;
      g.fillRect(0, 0, W, H);
    };
    glow(180, 160, 700, 'rgba(10,132,255,.35)');
    glow(W - 120, H - 260, 760, best || cheap ? 'rgba(52,199,89,.32)' : 'rgba(191,90,242,.28)');
    // Kopf: Tankradar
    const pump = (x, y, sz, col) => {
      g.save();
      g.translate(x, y);
      g.scale(sz / 24, sz / 24);
      g.strokeStyle = col;
      g.fillStyle = col;
      g.lineWidth = 2;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.stroke(new Path2D('M4 21V5.5A2.5 2.5 0 0 1 6.5 3h5A2.5 2.5 0 0 1 14 5.5V21M2.5 21h13'));
      g.stroke(new Path2D('M14 10h1.5a2 2 0 0 1 2 2v4.5a1.5 1.5 0 0 0 3 0V8.2a2 2 0 0 0-.6-1.4L17.5 4.5'));
      g.fillRect(6.5, 6, 5, 4);
      g.restore();
    };
    g.fillStyle = '#0a84ff';
    rr(84, 84, 76, 76, 22);
    g.fill();
    pump(98, 98, 48, '#fff');
    g.fillStyle = '#fff';
    font(800, 52);
    g.textBaseline = 'middle';
    g.fillText('Tankradar', 184, 124);
    g.fillStyle = 'rgba(255,255,255,.6)';
    font(600, 34);
    g.textAlign = 'right';
    const when = new Date(st.at || Date.now());
    g.fillText(
      `${when.toLocaleDateString(LOC, { day: 'numeric', month: 'numeric' })} · ${time(when)}${EN ? '' : ' Uhr'}`,
      W - 84,
      124
    );
    g.textAlign = 'left';
    // Karte
    const o = openInfo(r);
    const sv = r.isRef
      ? ''
      : r.save > 0.005
        ? `${T('spart')} ${eur(r.save)} ${EN ? `on ${f0.format(S.liters)} l` : `bei ${f0.format(S.liters)} l`}`
        : '';
    const ch = 70 + 120 + 170 + 90 + 270 + (sv ? 120 : 0) + (o ? 80 : 0) + 30;
    const cx = 64,
      cw = W - 128,
      cy = Math.round(220 + Math.max(0, (H - 230 - 220 - ch) / 2));
    g.fillStyle = 'rgba(255,255,255,.08)';
    rr(cx, cy, cw, ch, 64);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.14)';
    g.lineWidth = 2;
    rr(cx + 1, cy + 1, cw - 2, ch - 2, 63);
    g.stroke();
    // Abzeichen
    const tag = best ? T('Bester Deal') : cheap ? T('Günstigste im Umkreis') : r.isRef ? T('Nächste Tankstelle') : '';
    let y = cy + 70;
    if (tag) {
      font(800, 34);
      const tw = g.measureText(tag).width + 48;
      g.fillStyle = accent;
      rr(cx + 60, y, tw, 60, 30);
      g.fill();
      g.fillStyle = '#fff';
      g.fillText(tag, cx + 84, y + 31);
    }
    font(700, 34);
    g.fillStyle = 'rgba(255,255,255,.75)';
    g.textAlign = 'right';
    g.fillText(FUEL[S.fuel], cx + cw - 60, y + 31);
    g.textAlign = 'left';
    y += 120;
    // Logo
    const ls = 170,
      lx = cx + 60,
      ly = y;
    const f = logoFile(title(r)),
      d = f ? 'own:' + f : '';
    let img = null;
    if (f && S.logos !== false && !badLogo.has(d))
      img = await new Promise(res => {
        const im = new Image();
        im.onload = () => res(im.naturalWidth >= 32 ? im : null);
        im.onerror = () => res(null);
        im.src = `logos/${encodeURIComponent(f)}.png?v=${LOGOS._v || 1}`;
      });
    g.save();
    rr(lx, ly, ls, ls, 44);
    g.clip();
    if (img) {
      g.fillStyle = '#fff';
      g.fillRect(lx, ly, ls, ls);
      const full = LOGOS.f[f],
        pad = full ? 0 : ls * 0.14;
      const sc = Math.min((ls - 2 * pad) / img.naturalWidth, (ls - 2 * pad) / img.naturalHeight);
      const iw = img.naturalWidth * sc,
        ih = img.naturalHeight * sc;
      if (full) g.drawImage(img, lx, ly, ls, ls);
      else g.drawImage(img, lx + (ls - iw) / 2, ly + (ls - ih) / 2, iw, ih);
    } else {
      const h = hue(title(r));
      const lg = g.createLinearGradient(lx, ly, lx + ls, ly + ls);
      lg.addColorStop(0, `hsl(${h} 70% 55%)`);
      lg.addColorStop(1, `hsl(${(h + 25) % 360} 70% 42%)`);
      g.fillStyle = lg;
      g.fillRect(lx, ly, ls, ls);
      pump(lx + 35, ly + 35, 100, '#fff');
    }
    g.restore();
    // Name & Ort
    const tx = lx + ls + 40,
      tw2 = cx + cw - 60 - tx;
    g.fillStyle = '#fff';
    font(800, 58);
    g.fillText(fit(tname(r), tw2), tx, ly + 52);
    g.fillStyle = 'rgba(255,255,255,.7)';
    font(500, 36);
    g.fillText(fit(addr(r), tw2), tx, ly + 112);
    font(600, 34);
    const dl = distTxt(r) + (r.at ? ' · ' + T('Österreich') : r.cz ? ' · ' + T('Tschechien') : '');
    g.fillStyle = 'rgba(255,255,255,.7)';
    g.fillText(fit(dl, tw2), tx, ly + 160);
    y = ly + ls + 90;
    // großer Preis
    const v = r.p.toFixed(3),
      main = v.slice(0, -1).replace('.', DEC),
      sup = v.slice(-1);
    const pre = r.cz ? T('max.') + ' ' : '';
    g.textBaseline = 'alphabetic';
    let px = cx + 60;
    if (pre) {
      font(700, 56);
      g.fillStyle = 'rgba(255,255,255,.6)';
      g.fillText(pre, px, y + 210);
      px += g.measureText(pre).width + 6;
    }
    font(800, 260);
    g.fillStyle = '#fff';
    g.fillText(main, px - 8, y + 210);
    px += g.measureText(main).width - 4;
    font(800, 120);
    g.fillText(sup, px, y + 100);
    px += g.measureText(sup).width + 20;
    font(700, 90);
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.fillText('€', px, y + 210);
    g.textBaseline = 'middle';
    y += 290;
    // Ersparnis / Status
    if (sv) {
      font(800, 44);
      const w = g.measureText(sv).width + 64;
      g.fillStyle = 'rgba(52,199,89,.2)';
      rr(cx + 60, y, w, 84, 42);
      g.fill();
      g.fillStyle = '#5be07f';
      g.fillText(sv, cx + 92, y + 43);
      y += 120;
    }
    if (o) {
      font(700, 38);
      g.fillStyle = o.s === 'ok' ? '#5be07f' : o.s === 'soon' ? '#ffb340' : '#ff6b60';
      g.fillText(fit(T(o.txt.charAt(0).toUpperCase() + o.txt.slice(1)), cw - 120), cx + 60, y + 30);
    }
    // Fuß
    g.textAlign = 'center';
    g.fillStyle = 'rgba(255,255,255,.55)';
    font(600, 34);
    g.fillText(T('Günstig tanken in der Nähe – mit Tankradar'), W / 2, H - 120);
    font(500, 28);
    g.fillStyle = 'rgba(255,255,255,.38)';
    g.fillText(`pmgamer123.github.io/tankradar · ${T('Alle Preise ohne Gewähr')}`, W / 2, H - 70);
    return new Promise(res => c.toBlob(res, 'image/png'));
  }
  async function share(r) {
    let blob = null;
    try {
      blob = await priceCard(r);
    } catch (e) {
      console.warn(e);
    }
    if (!blob) return shareText(r);
    const file = new File([blob], `tankradar-${lnorm(tname(r)).replace(/ /g, '-') || 'preis'}.png`, {
      type: 'image/png',
    });
    const text = `${tname(r)}: ${FUEL[S.fuel]} ${f3.format(r.p)} € – in Tankradar öffnen: ${appLink(r)}`;
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text });
      } catch {}
      return;
    }
    // Kein Bild-Teilen möglich: Vorschau mit Speichern-Knopf
    const u = URL.createObjectURL(blob);
    sheet.dataset.mode = 'shimg';
    openSheet(
      `<h2>Preis teilen</h2><img class="shimg" src="${u}" alt="Preiskarte"><div class="setbtns"><a class="btn pri" href="${u}" download="${file.name}">Bild speichern</a><button type="button" class="btn" id="shTxt">Als Text teilen</button></div>`,
      'Preis teilen'
    );
    $('shTxt').addEventListener('click', () => shareText(r));
  }

  /* ---------- Tankkarten & Rabatte ---------- */
  const discSub = () =>
    (S.disc || []).length
      ? S.disc.map(d => `${d.n} −${f1.format(d.c)} ct`).join(' · ')
      : 'Eigene Rabatte, z. B. −2 ct bei Aral';
  function showDisc() {
    sheet.dataset.mode = 'disc';
    const L = S.disc || [],
      have = new Set(L.map(d => lnorm(d.n)));
    const cnt = {};
    for (const x of st.stations || []) {
      const t = title(x);
      if (t && t !== 'Tankstelle' && !x.cz) cnt[t] = (cnt[t] || 0) + 1;
    }
    const sug = Object.entries(cnt)
      .sort((a, b) => b[1] - a[1])
      .map(x => x[0])
      .filter(n => !have.has(lnorm(n)))
      .slice(0, 12);
    openSheet(
      `<h2>Tankkarten & Rabatte</h2><p class="lead">Trag ein, wo du günstiger tankst – Tankradar rechnet den Rabatt in alle Preise ein.</p>
    ${
      L.length
        ? `<div class="dlist">${L.map((d, i) => `<div class="dli">${logo(d.n)}<b>${esc(d.n)}</b><div class="dst"><button type="button" data-dm="${i}" aria-label="weniger">−</button><em>−${f1.format(d.c)} ct</em><button type="button" data-dp="${i}" aria-label="mehr">+</button></div><button type="button" class="ddel" data-dd="${i}" aria-label="Entfernen">✕</button></div>`).join('')}</div>`
        : '<div class="pvc dempty"><span>Noch keine Rabatte</span><b>z. B. ADAC, Payback, Tankkarte vom Arbeitgeber</b></div>'
    }
    <p class="sub-lbl">Marke hinzufügen</p>
    ${sug.length ? `<div class="dsug">${sug.map(n => `<button type="button" data-da="${esc(n)}">${logo(n, 'xs')}${esc(n)}</button>`).join('')}</div>` : ''}
    <form class="czf" id="discF"><input id="discQ" type="text" placeholder="Andere Marke, z. B. Aral" autocomplete="off" aria-label="Marke"><button class="btn pri" type="submit">Hinzufügen</button></form>
    <p class="note">Gilt für alle Sorten und auch beim Planen einer Strecke – nur nicht in Tschechien, dort zählt immer der normale Preis ohne Karte. In der Detailansicht steht der Rabatt direkt beim Preis.</p>`,
      'Tankkarten & Rabatte'
    );
    const upd = () => {
      save();
      compute();
      render();
      showDisc();
    };
    const add = n => {
      n = n.trim();
      if (!n) return;
      S.disc = [...(S.disc || []).filter(d => lnorm(d.n) !== lnorm(n)), { n, c: 2 }];
      haptic('ok');
      upd();
    };
    const B = $('sheetBody');
    B.querySelectorAll('[data-da]').forEach(b => b.addEventListener('click', () => add(b.dataset.da)));
    $('discF').addEventListener('submit', e => {
      e.preventDefault();
      add($('discQ').value);
    });
    B.querySelectorAll('[data-dp],[data-dm]').forEach(b =>
      b.addEventListener('click', () => {
        const i = +(b.dataset.dp ?? b.dataset.dm),
          d = S.disc[i];
        d.c = Math.max(0.5, Math.min(30, d.c + (b.dataset.dp != null ? 0.5 : -0.5)));
        upd();
      })
    );
    B.querySelectorAll('[data-dd]').forEach(b =>
      b.addEventListener('click', () => {
        S.disc.splice(+b.dataset.dd, 1);
        upd();
      })
    );
  }

  /* ---------- Familie teilen: Favoriten & Auto per Link ---------- */
  function familyLink() {
    const fav = Object.values(S.favs || {})
      .slice(0, 40)
      .map(f => [
        f.id,
        f.brand || '',
        f.name || '',
        f.street || '',
        f.houseNumber || '',
        f.postCode || '',
        f.place || '',
        +(+f.lat).toFixed(5),
        +(+f.lng).toFixed(5),
        f.at ? 1 : 0,
        f.cz ? 1 : 0,
      ]);
    const car = { cons: S.cons, tank: S.tank, liters: S.liters, fuel: S.fuel, n: carName() };
    const raw = JSON.stringify({ v: 1, fav, car, disc: S.disc || [] });
    const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(raw)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    return `${location.origin}${location.pathname}?fam=${b64}`;
  }
  async function shareFamily() {
    const url = familyLink(),
      text = 'Meine Tankstellen und mein Auto für Tankradar – einfach öffnen und übernehmen:';
    try {
      if (navigator.share) await navigator.share({ title: 'Tankradar', text, url });
      else {
        await navigator.clipboard.writeText(url);
        toast('Link kopiert');
      }
    } catch {}
  }
  {
    const q = new URLSearchParams(location.search),
      fam = q.get('fam');
    if (fam) {
      try {
        const s2 = fam.replace(/-/g, '+').replace(/_/g, '/');
        st.fam = JSON.parse(
          new TextDecoder().decode(
            Uint8Array.from(atob(s2 + '='.repeat((4 - (s2.length % 4)) % 4)), c => c.charCodeAt(0))
          )
        );
      } catch {
        st.fam = null;
      }
      history.replaceState(null, '', location.pathname);
    }
  }
  function famImport() {
    const F = st.fam;
    if (!F || sheet.classList.contains('on') || !S.onb) return;
    st.fam = null;
    const nf = (F.fav || []).filter(x => !S.favs[x[0]]).length;
    sheet.dataset.mode = 'fam';
    openSheet(
      `<div class="famh">${ARI('#ff2d78', '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>')}<h2>Geteilt mit dir</h2><p class="lead">Jemand hat dir Tankstellen und ein Auto für Tankradar geschickt.</p></div>
    <label class="famo"><input type="checkbox" id="famF" ${nf ? 'checked' : 'disabled'}><span><b>${(F.fav || []).length} Favoriten</b><small>${nf ? `${nf} neu – deine bleiben erhalten` : 'hast du schon alle'}</small></span></label>
    ${F.car ? `<label class="famo"><input type="checkbox" id="famC"><span><b>Auto „${esc(F.car.n || 'Auto')}“</b><small>${f1.format(F.car.cons)} l/100 km · ${f0.format(F.car.tank || 50)} l Tank · ${FUEL[F.car.fuel] || ''} – als weiteres Auto</small></span></label>` : ''}
    ${(F.disc || []).length ? `<label class="famo"><input type="checkbox" id="famD" checked><span><b>Rabatte</b><small>${esc(F.disc.map(d => `${d.n} −${f1.format(d.c)} ct`).join(' · '))}</small></span></label>` : ''}
    <div class="setbtns"><button type="button" class="btn pri" id="famOk">Übernehmen</button><button type="button" class="btn" id="famNo">Nein danke</button></div>`,
      'Geteilt mit dir'
    );
    $('famNo').addEventListener('click', closeSheet);
    $('famOk').addEventListener('click', () => {
      if ($('famF')?.checked)
        for (const x of F.fav || [])
          if (!S.favs[x[0]])
            S.favs[x[0]] = {
              id: x[0],
              brand: x[1],
              name: x[2],
              street: x[3],
              houseNumber: x[4],
              postCode: x[5],
              place: x[6],
              lat: x[7],
              lng: x[8],
              at: !!x[9],
              cz: !!x[10],
            };
      if ($('famC')?.checked && F.car) {
        syncCar();
        S.cars.push({
          ...S.cars[S.carI],
          cons: +F.car.cons || S.cons,
          tank: +F.car.tank || S.tank,
          liters: +F.car.liters || S.liters,
          fuel: FUEL[F.car.fuel] ? F.car.fuel : S.fuel,
          level: null,
          n: String(F.car.n || 'Auto').slice(0, 20),
        });
      }
      if ($('famD')?.checked)
        for (const d of F.disc || [])
          if (d && d.n && +d.c > 0 && !(S.disc || []).some(x => lnorm(x.n) === lnorm(d.n)))
            S.disc = [...(S.disc || []), { n: String(d.n).slice(0, 30), c: Math.min(30, +d.c) }];
      save();
      compute();
      render();
      closeSheet();
      haptic('ok');
      toast('Übernommen');
    });
  }

  /* ---------- Ganz oben auf der Startseite: Spartipp (statt Begrüßung) ---------- */
  function renderGreet() {
    const el = $('greet');
    if (!el) return;
    const html = S.tab && S.tab !== 'start' ? '' : tipHTML();
    el.className = 'sptop';
    if (el._h !== html) {
      el.innerHTML = html;
      el._h = html;
    }
    el.hidden = !html;
  }

  /* ---------- Wischgesten in der Liste: links = Favorit, rechts = Route ---------- */
  {
    const L = $('list');
    let sw = null;
    L.addEventListener(
      'touchstart',
      e => {
        const b = e.target.closest('.st');
        if (!b || e.touches.length > 1) return;
        sw = { b, li: b.parentElement, x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, on: false };
      },
      { passive: true }
    );
    L.addEventListener(
      'touchmove',
      e => {
        if (!sw) return;
        const dx = e.touches[0].clientX - sw.x,
          dy = e.touches[0].clientY - sw.y;
        if (!sw.on) {
          if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
            sw = null;
            return;
          }
          if (Math.abs(dx) < 12) return;
          sw.on = true;
          sw.li.classList.add('swp');
          sw.b.style.transition = 'none';
        }
        e.preventDefault();
        sw.dx = dx;
        const r = dx < 0 ? 'l' : 'r',
          a = Math.abs(dx),
          v = Math.sign(dx) * (a < 90 ? a : 90 + (a - 90) * 0.35);
        sw.li.dataset.sw = r;
        sw.li.classList.toggle('arm', a >= 90);
        if (a >= 90 && !sw.armed) {
          sw.armed = true;
          haptic();
        } else if (a < 90) sw.armed = false;
        sw.b.style.transform = `translateX(${v}px)`;
      },
      { passive: false }
    );
    const end = () => {
      if (!sw) return;
      const o = sw;
      sw = null;
      if (!o.on) return;
      o.b.style.transition = '';
      o.b.style.transform = '';
      setTimeout(() => o.li.classList.remove('swp', 'arm'), 320);
      const kill = ev => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      o.b.addEventListener('click', kill, true);
      setTimeout(() => o.b.removeEventListener('click', kill, true), 400);
      if (Math.abs(o.dx) < 90) return;
      const r = findRow(o.b.dataset.id);
      if (!r) return;
      if (o.dx < 0) {
        toggleFav(r);
        toast(S.favs[r.id] ? '★ Zu Favoriten hinzugefügt' : 'Aus Favoriten entfernt');
      } else window.open(navUrl(r), '_blank', 'noopener');
    };
    L.addEventListener('touchend', end);
    L.addEventListener('touchcancel', end);
  }

  /* ---------- Monats-Rückblick ---------- */
  const MONL = EN
    ? [
        'January',
        'February',
        'March',
        'April',
        'May',
        'June',
        'July',
        'August',
        'September',
        'October',
        'November',
        'December',
      ]
    : [
        'Januar',
        'Februar',
        'März',
        'April',
        'Mai',
        'Juni',
        'Juli',
        'August',
        'September',
        'Oktober',
        'November',
        'Dezember',
      ];
  function monthStats(off = 0) {
    const n = new Date(),
      d = new Date(n.getFullYear(), n.getMonth() - off, 1),
      e = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    const fl = (S.fills || []).filter(x => x.t >= +d && x.t < +e);
    const l = fl.reduce((a, x) => a + x.l, 0),
      eurT = fl.reduce((a, x) => a + x.l * x.p, 0),
      sv = fl.reduce((a, x) => a + fillSave(x), 0);
    const best = fl.length ? fl.reduce((a, x) => (x.p < a.p ? x : a)) : null;
    return { d, fl, l, eur: eurT, sv, best, name: MONL[d.getMonth()], y: d.getFullYear() };
  }
  function recapPick() {
    const a = monthStats(0),
      b = monthStats(1);
    return new Date().getDate() <= 7 && b.fl.length ? b : a.fl.length ? a : b.fl.length ? b : null;
  }
  function recapHTML(M) {
    return `<div class="mrc" id="mrc"><div class="mrh"><span>${EN ? 'Your' : 'Dein'} ${M.name}</span><button type="button" class="mrs" id="mrShare">${'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M6 11H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1"/></svg>'}Als Bild teilen</button></div>
    <div class="mrb"><b class="${M.sv >= 0 ? 'gd' : 'bd'}">${M.sv < 0 ? '−' : ''}${eur(Math.abs(M.sv))}</b><small>gespart gegenüber dem Schnitt im Umkreis</small></div>
    <div class="mrt"><div><b>${M.fl.length}×</b><span>getankt</span></div><div><b>${f0.format(M.l)} l</b><span>Sprit</span></div><div><b>${f0.format(M.eur)} €</b><span>bezahlt</span></div></div>
    ${M.best ? `<p class="mrp">${EN ? 'Best price' : 'Bester Preis'}: <b>${f3.format(M.best.p)} €</b> ${EN ? 'at' : 'bei'} ${esc(M.best.n)} ${EN ? 'on' : 'am'} ${new Date(M.best.t).toLocaleDateString(LOC, { day: 'numeric', month: 'long' })}</p>` : ''}</div>`;
  }
  async function recapCard(M) {
    const W = 1080,
      H = 1350,
      c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const FF = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif';
    try {
      await document.fonts?.ready;
    } catch {}
    const font = (w, px) => {
      g.font = `${w} ${px}px ${FF}`;
    };
    const rr = (x, y, w, h, r) => {
      g.beginPath();
      g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
    };
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0c1424');
    bg.addColorStop(1, '#0a0f14');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const glow = (x, y, r, col) => {
      const q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, col);
      q.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = q;
      g.fillRect(0, 0, W, H);
    };
    glow(200, 200, 760, 'rgba(88,86,214,.4)');
    glow(W - 100, H - 200, 800, 'rgba(52,199,89,.32)');
    g.textBaseline = 'middle';
    g.fillStyle = '#0a84ff';
    rr(84, 84, 76, 76, 22);
    g.fill();
    g.save();
    g.translate(98, 98);
    g.scale(2, 2);
    g.strokeStyle = g.fillStyle = '#fff';
    g.lineWidth = 2;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke(new Path2D('M4 21V5.5A2.5 2.5 0 0 1 6.5 3h5A2.5 2.5 0 0 1 14 5.5V21M2.5 21h13'));
    g.stroke(new Path2D('M14 10h1.5a2 2 0 0 1 2 2v4.5a1.5 1.5 0 0 0 3 0V8.2a2 2 0 0 0-.6-1.4L17.5 4.5'));
    g.fillRect(6.5, 6, 5, 4);
    g.restore();
    g.fillStyle = '#fff';
    font(800, 52);
    g.fillText('Tankradar', 184, 124);
    g.fillStyle = 'rgba(255,255,255,.65)';
    font(700, 44);
    g.fillText(`Mein ${M.name} ${M.y}`, 84, 300);
    g.fillStyle = M.sv >= 0 ? '#34c759' : '#ff453a';
    font(800, 200);
    g.fillText(`${M.sv < 0 ? '−' : ''}${eur(Math.abs(M.sv))}`, 76, 470);
    g.fillStyle = 'rgba(255,255,255,.8)';
    font(600, 44);
    g.fillText('gespart beim Tanken', 84, 620);
    const tiles = [
      [`${M.fl.length}×`, 'getankt'],
      [`${f0.format(M.l)} l`, 'Sprit'],
      [`${f0.format(M.eur)} €`, 'bezahlt'],
    ];
    const tw = (W - 168 - 48) / 3;
    tiles.forEach((t, i) => {
      const x = 84 + i * (tw + 24),
        y = 720;
      g.fillStyle = 'rgba(255,255,255,.08)';
      rr(x, y, tw, 220, 44);
      g.fill();
      g.fillStyle = '#fff';
      font(800, 64);
      g.fillText(t[0], x + 40, y + 90);
      g.fillStyle = 'rgba(255,255,255,.6)';
      font(600, 36);
      g.fillText(t[1], x + 40, y + 160);
    });
    if (M.best) {
      g.fillStyle = 'rgba(255,255,255,.08)';
      rr(84, 990, W - 168, 160, 44);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.6)';
      font(600, 34);
      g.fillText('Bester Preis', 128, 1040);
      g.fillStyle = '#fff';
      font(800, 48);
      let t = `${f3.format(M.best.p)} € · ${M.best.n}`;
      while (g.measureText(t).width > W - 256 && t.length > 4) t = t.slice(0, -2);
      g.fillText(t, 128, 1100);
    }
    g.fillStyle = 'rgba(255,255,255,.45)';
    font(600, 32);
    g.fillText((location.host + location.pathname).replace(/\/(index\.html)?$/, ''), 84, H - 90);
    return new Promise(res => c.toBlob(res, 'image/png'));
  }
  async function shareRecap(M) {
    let blob = null;
    try {
      blob = await recapCard(M);
    } catch {}
    if (!blob) return;
    const file = new File([blob], `tankradar-${M.name.toLowerCase()}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: `Mein ${M.name} mit Tankradar` });
      } catch {}
      return;
    }
    const u = URL.createObjectURL(blob);
    sheet.dataset.mode = 'shimg';
    openSheet(
      `<h2>${EN ? 'Your' : 'Dein'} ${M.name}</h2><img class="shimg" src="${u}" alt="Monats-Rückblick"><div class="setbtns"><a class="btn pri" href="${u}" download="${file.name}">Bild speichern</a></div>`,
      'Monats-Rückblick'
    );
  }

  /* ---------- Widget-Ansicht: nur das Wichtigste auf einen Blick ---------- */
  function renderMini() {
    const el = $('mini');
    el.hidden = false;
    const rows = st.rows,
      b = st.best || rows.find(r => r.isRef) || rows[0];
    const cheap = rows.length ? rows.reduce((a, r) => (r.p < a.p ? r : a)) : null,
      near = rows.find(r => r.isRef);
    const alt = [cheap && cheap !== b && ['Günstigste', cheap], near && near !== b && ['Nächste', near]].filter(
      Boolean
    );
    el.innerHTML = `<div class="mtop"><div><b>Tankradar</b><span>${esc(S.pos?.label || 'Standort wird gesucht …')}${st.at ? ` · ${ago(st.at)}` : ''}</span></div><button type="button" class="mref" id="mRef" aria-label="Aktualisieren"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg></button></div>
    ${segH(
      'miniFuel',
      [
        ['e5', 'Super 95'],
        ['e10', 'E10'],
        ['diesel', 'Diesel'],
      ],
      S.fuel
    )}
    ${
      b
        ? `<a class="mbig g" href="${navUrl(b)}" target="_blank" rel="noopener"><span class="mk">${st.best && b === st.best ? 'Bester Deal' : 'Am besten'}</span><div class="mrow">${logo(title(b), 'lg')}<div><b>${esc(tname(b))}</b><small>${distTxt(b)}</small></div></div>
      <div class="mpr"><b>${priceTag(b)}</b>${b.save > 0.005 ? `<em>${isCap(b) ? (czOld() ? 'spart ca.' : 'spart mind.') : 'spart'} ${eur(b.save)}</em>` : ''}</div><span class="mgo">Los ${GOSVG}</span></a>
      ${alt.map(([k, r]) => `<a class="malt g" href="${navUrl(r)}" target="_blank" rel="noopener"><span>${k}</span><b>${esc(tname(r))}</b><em>${priceTag(r)}</em></a>`).join('')}`
        : `<div class="mbig g mld"><span class="spin"></span>${st.loading ? 'Preise werden geladen …' : 'Noch keine Tankstellen'}</div>`
    }
    <button type="button" class="btn mfull" id="mFull">Ganze App öffnen</button>`;
    $('mRef').onclick = () => {
      haptic();
      loadStations(true);
    };
    $('mFull').onclick = () => {
      sessionStorage.setItem('full', 1);
      st.mini = false;
      document.documentElement.classList.remove('mini');
      el.hidden = true;
      render();
    };
    $('miniFuel').onclick = e => {
      const x = e.target.closest('button');
      if (!x) return;
      S.fuel = x.dataset.v;
      save();
      compute();
      render();
    };
  }

  /* ---------- Siri-Kurzbefehl ---------- */
  const GOK = { best: 'Bester Deal', cheap: 'Günstigste', near: 'Nächste' };
  const goLink = k => `${location.origin}${location.pathname}?go=${k}&f=${S.fuel}&l=${S.liters}&r=${S.rad}&n=${S.nav}`;
  function goPick(k) {
    const rows = st.rows || [];
    if (!rows.length) return null;
    if (k === 'cheap') return rows.reduce((a, r) => (r.p < a.p ? r : a), rows[0]);
    if (k === 'near')
      return st.ref || rows.reduce((a, r) => ((r.road ?? r.dist) < (a.road ?? a.dist) ? r : a), rows[0]);
    return st.best || st.ref || rows[0];
  }
  function goCheck() {
    if (
      !st0go ||
      st.locating ||
      st.loading ||
      !S.pos?.gps ||
      !S.gpsAt ||
      Date.now() - S.gpsAt > 10 * 60e3 ||
      !(st.rows || []).length
    )
      return;
    const k = st0go,
      r = goPick(k);
    st0go = null;
    history.replaceState(null, '', location.pathname);
    if (!r) return toast(EN ? 'No station found nearby' : 'Keine Tankstelle in der Nähe gefunden');
    const app =
      S.nav === 'google'
        ? `comgooglemaps://?daddr=${r.lat},${r.lng}&directionsmode=driving`
        : `maps://?daddr=${r.lat},${r.lng}&dirflg=d`;
    const ov = document.createElement('div');
    ov.className = 'goov';
    ov.innerHTML = `<div class="gobx g"><span>${GOK[k]}</span>${logo(title(r))}<b>${esc(tname(r))}</b><em>${price(r.p)} · ${wkm(r)}</em>
      <a class="btn pri" href="${navUrl(r)}" target="_blank" rel="noopener">${EN ? 'Start navigation' : 'Navigation starten'}</a>
      <button type="button" class="btn" data-x>${EN ? 'Stay in the app' : 'In der App bleiben'}</button></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => {
      if (e.target === ov || e.target.closest('[data-x]') || e.target.closest('a')) ov.remove();
    });
    haptic('ok');
    setTimeout(() => {
      if (ov.isConnected) location.href = app;
    }, 900);
  }
  const SIRI = {
    best: [
      'Billig tanken',
      'Zum besten Deal – Anfahrt eingerechnet',
      'linear-gradient(135deg, #34c759, #0a9d4a)',
      '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
    ],
    cheap: [
      'Günstigste Tankstelle',
      'Zum niedrigsten Preis im Umkreis',
      'linear-gradient(135deg, #32c5e0, #0a84ff)',
      '<path d="M12 4v16M6 14l6 6 6-6"/>',
    ],
    near: [
      'Nächste Tankstelle',
      'Auf kürzestem Weg zur nächsten',
      'linear-gradient(135deg, #ff9f0a, #ff5e3a)',
      '<path d="M20 4 4 11l7 2 2 7z"/>',
    ],
  };
  const siIco = (p, w = 2.2) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  function showSiri() {
    sheet.dataset.mode = 'siri';
    const tile = k =>
      `<div class="sit" style="background:${SIRI[k][2]}"><i class="siti">${siIco(SIRI[k][3])}</i><b>„${SIRI[k][0]}“</b><small>${SIRI[k][1]}</small><button type="button" class="sitb" data-cp="${k}">${siIco('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', 2)}<span>Link kopieren</span></button></div>`;
    const stp = (n, ic, t, d) =>
      `<li><i class="sisn">${n}</i><span><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span><i class="sisi">${siIco(ic, 2)}</i></li>`;
    openSheet(
      `<div class="sih"><div class="siorb" aria-hidden="true"><i></i>${siIco('<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', 2.2)}</div>
    <h2>Siri-Kurzbefehl</h2><p>Sag <b>„Hey Siri, billig tanken“</b> – Tankradar sucht und startet sofort die Navigation.</p></div>
    <div class="sits">${tile('best')}<div class="sit2">${tile('cheap')}${tile('near')}</div></div>
    <p class="sub-lbl">In 4 Schritten eingerichtet</p>
    <ol class="sis">${stp(1, '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', 'Oben einen Link kopieren', 'Zum Beispiel „Billig tanken“')}${stp(2, '<rect x="3" y="3" width="8" height="8" rx="2.5"/><rect x="13" y="3" width="8" height="8" rx="2.5"/><rect x="3" y="13" width="8" height="8" rx="2.5"/><path d="M17 13v8M13 17h8"/>', 'Kurzbefehle-App öffnen', 'Oben rechts auf <b>+</b> tippen')}${stp(3, '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>', '„URL öffnen“ hinzufügen', 'In der Suche eingeben, dann den Link einfügen')}${stp(4, '<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', 'Namen geben – fertig', 'Der Name ist das, was du zu Siri sagst')}</ol>
    <div class="sinote">${siIco('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', 2)}<span>Der Link merkt sich <b>${FUEL[S.fuel]}</b>, <b>${f0.format(S.liters)} l</b> und <b>${S.rad} km</b> Umkreis. Änderst du die, kopier ihn neu. Er öffnet Safari – beim ersten Mal fragt Safari nach dem Standort.</span></div>`,
      'Siri-Kurzbefehl'
    );
    $('sheetBody').addEventListener('click', async e => {
      const b = e.target.closest('[data-cp]');
      if (!b) return;
      const u = goLink(b.dataset.cp),
        t = b.querySelector('span');
      try {
        await navigator.clipboard.writeText(u);
        haptic('ok');
        b.classList.add('ok');
        t.textContent = EN ? 'Copied ✓' : 'Kopiert ✓';
        setTimeout(() => {
          b.classList.remove('ok');
          t.textContent = EN ? 'Copy link' : 'Link kopieren';
        }, 1800);
      } catch {
        prompt(EN ? 'Copy this link:' : 'Diesen Link kopieren:', u);
      }
    });
  }

  /* ---------- Auto-Erinnerungen (TÜV, Öl, Reifen) ---------- */
  const REM = {
    tuv: [
      'TÜV',
      '#34c759',
      24,
      '<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z"/><path d="M9 12l2 2 4-4"/>',
    ],
    oil: [
      'Ölwechsel',
      '#ff9500',
      12,
      '<path d="M4 15c0-2 3-3 5-3l3-3h5l2 3v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M20 9s1.5 2 1.5 3a1.5 1.5 0 0 1-3 0c0-1 1.5-3 1.5-3z"/>',
    ],
    tire: [
      'Reifenwechsel',
      '#007aff',
      6,
      '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v5M12 15v5M4 12h5M15 12h5"/>',
    ],
  };
  // Ostersonntag (gregorianisch, Gauß/Meeus)
  function easter(y) {
    const a = y % 19,
      b = Math.floor(y / 100),
      c = y % 100,
      d = Math.floor(b / 4),
      e = b % 4,
      f = Math.floor((b + 8) / 25),
      g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30,
      i = Math.floor(c / 4),
      k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7,
      m = Math.floor((a + 11 * h + 22 * l) / 451),
      x = h + l - 7 * m + 114;
    return new Date(y, Math.floor(x / 31) - 1, (x % 31) + 1);
  }
  // Reifen: zwei Saisons – rund um Ostern Sommerreifen, rund um Halloween Winterreifen („von O bis O“)
  function tireNext() {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    const done = S.rem?.tireDone || '',
      y0 = t.getFullYear(),
      L = [];
    for (const y of [y0 - 1, y0, y0 + 1]) {
      L.push({ k: `${y}s`, d: easter(y), s: 'Sommerreifen', w: 'Ostern' });
      L.push({ k: `${y}w`, d: new Date(y, 9, 31), s: 'Winterreifen', w: 'Halloween' });
    }
    // nächste Saison, die noch nicht erledigt ist – eine verpasste gilt nach 6 Wochen als vorbei
    return L.find(x => x.k > done && (x.d - t) / DAY >= -42);
  }
  // Fälligkeit: TÜV und Öl sind ein Monat (Ende des Monats), Reifen die nächste Saison.
  // Einmal eintragen – danach rechnet die App selbst weiter (TÜV alle 2 Jahre, Öl jedes Jahr).
  // Intervall in Monaten – beim Ölwechsel selbst wählbar
  const remIv = k => (k === 'oil' ? S.rem?.oilIv || REM.oil[2] : REM[k][2]);
  const ivTxt = m =>
    m % 12 ? (m === 18 ? 'alle 1,5 Jahre' : `alle ${m} Monate`) : m === 12 ? 'jedes Jahr' : `alle ${m / 12} Jahre`;
  const remDue = k => {
    const v = S.rem?.[k];
    if (!v) return null;
    if (k === 'tire') return tireNext().d;
    const [y, m] = v.split('-').map(Number),
      iv = remIv(k);
    // Öl: eingetragen wird der LETZTE Ölwechsel – fällig ist er dann nach dem gewählten Abstand
    const m0 = k === 'oil' ? m + iv : m;
    let n = 0,
      due = new Date(y, m0, 0);
    while (Date.now() - due > 90 * DAY && n < 40) due = new Date(y, m0 + iv * ++n, 0);
    return due;
  };
  const remDays = k => {
    const d = remDue(k);
    if (!d) return null;
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return Math.round((d - t) / DAY);
  };
  // Reifen sind nur ein ungefährer Zeitraum – also auch ungefähr sagen
  const remTxt = (n, k) =>
    k === 'tire'
      ? n <= 3
        ? 'jetzt dran'
        : n < 14
          ? 'in ein paar Tagen'
          : n < 63
            ? `in ca. ${Math.round(n / 7)} Wochen`
            : `in ca. ${Math.round(n / 30.4)} Monaten`
      : n < 0
        ? `überfällig seit ${-n} ${-n === 1 ? 'Tag' : 'Tagen'}`
        : n === 0
          ? 'heute fällig'
          : n < 45
            ? `fällig in ${n} ${n === 1 ? 'Tag' : 'Tagen'}`
            : `fällig in ${Math.round(n / 30.4)} Monaten`;
  const remDate = k =>
    k === 'tire'
      ? S.rem?.tire && `${tireNext().s} drauf – rund um ${tireNext().w}`
      : remDue(k)?.toLocaleDateString(EN ? 'en-GB' : 'de-DE', { month: 'long', year: 'numeric' });
  function remDone(k) {
    if (k === 'tire') {
      S.rem = { ...(S.rem || {}), tireDone: tireNext().k };
      save();
      haptic('ok');
      toast(`${EN ? 'Next tyre change' : 'Nächster Reifenwechsel'}: ${tireNext().s} – rund um ${tireNext().w}`);
      return;
    }
    const d = remDue(k) || new Date(),
      base = remDays(k) < -60 ? new Date() : d;
    // Öl: „Erledigt“ heißt, der letzte Ölwechsel war jetzt
    const n = k === 'oil' ? new Date() : new Date(base.getFullYear(), base.getMonth() + remIv(k), base.getDate());
    const p2 = x => String(x).padStart(2, '0');
    S.rem = {
      ...(S.rem || {}),
      [k]: `${n.getFullYear()}-${p2(n.getMonth() + 1)}`,
    };
    save();
    haptic('ok');
    toast(`${REM[k][0]}: ${EN ? 'next' : 'nächster Termin'} ${remDate(k)}`);
  }
  const remIco = k =>
    `<i class="qwi" style="background:${REM[k][1]}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${REM[k][3]}</svg></i>`;

  /* ---------- Mini-Leiste beim Scrollen: bester Preis immer griffbereit ---------- */
  function renderSticky() {
    const el = $('stky'),
      id = $('hero')?.dataset.id,
      r = id && st.rows.length ? findRow(id) : null;
    if (!el) return;
    if (!r || !r.p) {
      el.dataset.id = '';
      el.classList.remove('on');
      el.hidden = true;
      return;
    }
    const key = `${r.id}|${r.p}|${S.nav}`;
    if (el.dataset.k !== key) {
      el.dataset.k = key;
      el.innerHTML = `<button type="button" class="stkm" data-id="${esc(r.id)}">${logo(title(r))}<span><b>${esc(tname(r))}</b><small>${distTxt(r)}</small></span><em>${price(r.p)}</em></button><a class="stgo" href="${navUrl(r)}" target="_blank" rel="noopener">Los</a>`;
    }
    el.dataset.id = r.id;
    el.hidden = false;
    stkVis();
  }
  function stkVis() {
    const el = $('stky'),
      h = $('hero');
    if (!el || el.hidden) return;
    const on =
      (!S.tab || S.tab === 'start') &&
      !sheet.classList.contains('on') &&
      !document.documentElement.classList.contains('mini') &&
      !$('tour') &&
      !document.documentElement.classList.contains('srch') &&
      h.offsetParent !== null &&
      h.getBoundingClientRect().bottom < 30;
    if (on !== el.classList.contains('on')) {
      el.classList.toggle('on', on);
      el.inert = !on;
    }
  }
  addEventListener('scroll', () => requestAnimationFrame(stkVis), { passive: true });
  addEventListener('focusin', () => setTimeout(stkVis));
  addEventListener('focusout', () => setTimeout(stkVis, 50));
  $('stky')?.addEventListener('click', e => {
    const m = e.target.closest('.stkm');
    if (m) {
      haptic();
      showDetail(m.dataset.id);
    } else if (e.target.closest('.stgo')) haptic();
  });

  /* ---------- Kalender-Erinnerung zur günstigen Tankzeit ---------- */
  function calRemind() {
    const a = advice(),
      s0 = new Date(a.now);
    s0.setMinutes(0, 0, 0);
    s0.setHours(a.hr + a.k);
    let e0 = new Date(a.now);
    e0.setMinutes(0, 0, 0);
    e0.setHours(a.hr + a.e);
    if (e0 - s0 < 36e5) e0 = new Date(+s0 + 36e5);
    const p = n => String(n).padStart(2, '0'),
      f = d => `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`,
      esc2 = t =>
        String(t)
          .replace(/([,;\\])/g, '\\$1')
          .replace(/\n/g, '\\n'),
      b = st.best || st.ref;
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Tankradar//DE',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:tankradar-${+s0}@pmgamer123.github.io`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')}`,
      `DTSTART:${f(s0)}`,
      `DTEND:${f(e0)}`,
      `SUMMARY:${esc2('⛽ Jetzt günstig tanken')}`,
      `DESCRIPTION:${esc2(`Jetzt ist die günstigste Tankzeit.${b ? `\nZuletzt am günstigsten: ${tname(b)} – ${f3.format(b.p)} €` : ''}\nhttps://pmgamer123.github.io/tankradar/`)}`,
      'URL:https://pmgamer123.github.io/tankradar/',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc2('Jetzt günstig tanken')}`,
      'TRIGGER:PT0S',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const u = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' })),
      l = document.createElement('a');
    l.href = u;
    l.rel = 'noopener';
    document.body.appendChild(l);
    l.click();
    l.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
    toast(`Termin ${s0.toLocaleDateString(LOC, { weekday: 'short' })} ${s0.getHours()} Uhr – „Hinzufügen“ tippen`);
  }

  /* ---------- Spritspar-Tipps ---------- */
  // [Farbe, Icon, Titel, Text, Ersparnis-Anteil am Verbrauch | null, feste ct/l | null]
  const STIPS = [
    [
      '#007aff',
      '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v5M12 15v5M4 12h5M15 12h5"/>',
      'Reifendruck prüfen',
      '0,2 bar mehr als vom Hersteller angegeben – der Reifen rollt leichter.',
      0.02,
    ],
    [
      '#34c759',
      '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/>',
      'Früh hochschalten',
      'Bei etwa 2.000 Umdrehungen in den nächsten Gang – leise und sparsam.',
      0.05,
    ],
    [
      '#ff9500',
      '<path d="M3 12h13M12 7l5 5-5 5"/><path d="M20 5v14"/>',
      'Vorausschauend rollen',
      'Vor der roten Ampel früh vom Gas gehen: Im Gang rollen verbraucht null Sprit.',
      0.05,
    ],
    [
      '#af52de',
      '<path d="M6 7h12l-1 13H7z"/><path d="M9 7V4h6v3"/>',
      'Ballast raus',
      'Jede 100 kg im Kofferraum kosten rund 0,3 l auf 100 km.',
      { l: 0.3 },
    ],
    [
      '#5856d6',
      '<path d="M3 14h18M5 14l2-5h10l2 5M7 9V6h10v3"/>',
      'Dachbox abbauen',
      'Leere Dachbox oder Fahrradträger kosten auf der Autobahn bis zu 10 %.',
      0.1,
    ],
    [
      '#ff3b30',
      '<circle cx="12" cy="13" r="8"/><path d="M12 13l3-3M12 3v2"/>',
      'Tempo 130 statt 150',
      'Auf der Autobahn etwas langsamer – du bist kaum später da.',
      0.15,
    ],
    [
      '#30b0c7',
      '<path d="M12 3v18M5 7l14 10M19 7 5 17"/>',
      'Klima mit Maß',
      'Die Klimaanlage braucht in der Stadt bis zu 0,5 l auf 100 km – nur wenn nötig.',
      0.04,
    ],
    [
      '#5e5ce6',
      '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
      'Abends tanken',
      'Am Abend ist Sprit meist 5–7 ct/l billiger als am Morgen.',
      null,
      0.06,
    ],
    [
      '#8e8e93',
      '<rect x="6" y="4" width="12" height="16" rx="3"/><path d="M10 9h4"/>',
      'Motor aus bei langem Halt',
      'Ab etwa 20 Sekunden Stillstand lohnt sich Motor aus – z. B. an der Schranke.',
      0.02,
    ],
    [
      '#34c759',
      '<path d="M5 12h14M12 5l7 7-7 7"/>',
      'Direkt losfahren',
      'Nicht im Stand warmlaufen lassen – der Motor wird beim Fahren schneller warm.',
      0.01,
    ],
    [
      '#007aff',
      '<path d="M4 16l4-8 4 5 3-3 5 6"/>',
      'Fenster zu ab 80',
      'Offene Fenster bremsen bei hohem Tempo – dann lieber die Lüftung nutzen.',
      0.02,
    ],
    [
      '#ff9f0a',
      '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
      'Leichtlauf-Öl',
      'Leichtlauf-Motoröl, wenn dein Auto es erlaubt, verringert die Reibung im Motor.',
      0.02,
    ],
    [
      '#5856d6',
      '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
      'Sparsame Reifen',
      'Beim Reifenkauf aufs EU-Label achten: Klasse A rollt deutlich leichter als C.',
      0.03,
    ],
    [
      '#007aff',
      '<circle cx="12" cy="12" r="8"/><path d="M12 12l4-3M8 16h8"/>',
      'Tempomat nutzen',
      'Gleichmäßig fahren spart – der Tempomat hält das Tempo für dich.',
      0.03,
    ],
    [
      '#34c759',
      '<circle cx="13" cy="4.5" r="1.5"/><path d="M10 21l2-6 3 3v3M9 11l3-3 3 3 2 1M12 8l-1 5"/>',
      'Kurze Wege ohne Auto',
      'Unter 2 km lieber laufen oder radeln: Kalt braucht der Motor am meisten.',
      null,
    ],
    [
      '#ff3b30',
      '<path d="M4 20V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14M3 20h12M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/>',
      'Nicht nachdrücken',
      'Nach dem ersten Klick der Zapfpistole aufhören – mehr passt nicht sinnvoll rein.',
      null,
    ],
    [
      '#ffcc00',
      '<path d="M13 3 5 13h6l-1 8 8-10h-6z"/>',
      'Strom sparen',
      'Heckscheibe und Sitzheizung aus, wenn nicht nötig – bis zu 0,2 l auf 100 km.',
      { l: 0.2 },
    ],
    [
      '#8e8e93',
      '<path d="M4 5h16l-6 8v6l-4-2v-4z"/>',
      'Filter wechseln',
      'Ein verstopfter Luftfilter kostet Leistung – bei der Inspektion mitprüfen lassen.',
      0.01,
    ],
    [
      '#30b0c7',
      '<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"/>',
      'Reifen rechtzeitig wechseln',
      'Winterreifen im Sommer haben mehr Rollwiderstand und kosten spürbar Sprit.',
      0.03,
    ],
    [
      '#ff9500',
      '<rect x="3" y="11" width="8" height="5" rx="1.5"/><rect x="13" y="11" width="8" height="5" rx="1.5"/><path d="M5 16v2M9 16v2M15 16v2M19 16v2"/>',
      'Staus umfahren',
      'Stop-and-go kostet viel Sprit – vor der Fahrt kurz die Verkehrslage prüfen.',
      null,
    ],
    [
      '#af52de',
      '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20a6 6 0 0 1 12 0M15 20a4.5 4.5 0 0 1 6-4"/>',
      'Fahrgemeinschaft',
      'Zu zweit zur Arbeit? Teilt ihr die Kosten, zahlt jeder nur die Hälfte.',
      null,
    ],
    [
      '#007aff',
      '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h4"/>',
      'Rabatte eintragen',
      'Tankkarte oder App-Rabatt? In den Einstellungen eintragen – Tankradar rechnet mit.',
      null,
      0.02,
    ],
    [
      '#ff3b30',
      '<path d="M8 3 5 21M16 3l3 18M12 5v3M12 11v3M12 17v3"/>',
      'Nicht an der Autobahn',
      'An der Autobahn ist Sprit oft 30–40 ct/l teurer – lieber kurz abfahren.',
      null,
      0.3,
    ],
    [
      '#34c759',
      '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
      'Freie Tankstellen',
      'Freie Tankstellen sind oft günstiger als die großen Marken.',
      null,
    ],
    [
      '#5e5ce6',
      '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l-3-5"/>',
      'Nicht auf Reserve warten',
      'Mit halbvollem Tank kannst du auf einen guten Preis warten.',
      null,
    ],
    [
      '#ff9f0a',
      '<path d="M4 18 10 12l4 4 6-8"/><path d="M15 8h5v5"/>',
      'Zügig beschleunigen',
      'Zügig Gas geben und früh hochschalten ist sparsamer als lange im kleinen Gang.',
      0.03,
    ],
    [
      '#30b0c7',
      '<path d="M3 19l7-10 4 5 3-3 4 8z"/>',
      'Bergab im Gang rollen',
      'Bergab eingekuppelt rollen: Dann spritzt der Motor gar keinen Sprit ein.',
      0.02,
    ],
    [
      '#8e8e93',
      '<path d="M14.5 5.5a4 4 0 0 0 5 5L12 18l-3 3-3-3 3-3 7.5-7.5a4 4 0 0 1-2-2z"/>',
      'Auto warten lassen',
      'Zündkerzen, Filter und Öl in Ordnung – ein gewartetes Auto verbraucht weniger.',
      0.02,
    ],
    [
      '#007aff',
      '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>',
      'Erst lüften, dann kühlen',
      'Im heißen Auto erst kurz lüften, dann die Klima an – kühlt schneller.',
      null,
    ],
    [
      '#af52de',
      '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
      'Reifendruck bei Gepäck',
      'Voll beladen? Reifendruck auf „beladen“ erhöhen – steht im Tankdeckel.',
      0.01,
    ],
    [
      '#34c759',
      '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19l7-7"/>',
      'Start-Stopp an lassen',
      'Die Start-Stopp-Automatik nicht abschalten – in der Stadt spart sie spürbar.',
      0.03,
    ],
    [
      '#30d158',
      '<path d="M12 21v-7M12 14c-4 0-7-3-7-8 4 0 7 3 7 8zM12 14c0-4 3-7 8-7 0 4-3 7-8 7z"/>',
      'Eco-Modus',
      'Der Eco-Fahrmodus macht das Gaspedal sanfter und schaltet früher.',
      0.03,
    ],
    [
      '#ff9500',
      '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
      'Vor den Ferien tanken',
      'Vor Feiertagen und Ferien steigen die Preise oft – früher tanken.',
      null,
    ],
    [
      '#007aff',
      '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
      'Blick über die Grenze',
      'Nahe der Grenze? In Tschechien und Österreich ist es oft günstiger.',
      null,
    ],
    [
      '#5e5ce6',
      '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
      'Nicht nach 22 Uhr',
      'Spät abends steigen die Preise meist wieder – lieber vorher tanken.',
      null,
    ],
    [
      '#ff3b30',
      '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/><path d="M7 14h1M16 14h1M12 9v1"/>',
      'Niedrige Drehzahl',
      'Hohe Drehzahlen kosten viel Sprit – im höchsten passenden Gang fahren.',
      0.03,
    ],
    [
      '#ff9500',
      '<rect x="3" y="12" width="6" height="5" rx="1.5"/><rect x="15" y="12" width="6" height="5" rx="1.5"/><path d="M10 14.5h4M12 6v4"/>',
      'Abstand halten',
      'Genug Abstand heißt: weniger bremsen und weniger neu beschleunigen.',
      0.03,
    ],
    [
      '#34c759',
      '<rect x="8" y="3" width="8" height="18" rx="3"/><circle cx="12" cy="8" r="1.5"/><circle cx="12" cy="13" r="1.5"/><circle cx="12" cy="18" r="1" fill="currentColor"/>',
      'Grüne Welle',
      'Das Tempo an die Ampeln anpassen – wer nicht anhält, spart Sprit.',
      0.02,
    ],
    [
      '#007aff',
      '<path d="M7 4v16M17 4v16M4 8h6M14 16h6"/>',
      'Preise vergleichen',
      'Schon im Umkreis von wenigen Kilometern liegen oft 5–10 ct/l dazwischen.',
      null,
      0.05,
    ],
    [
      '#af52de',
      '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
      'Zielpreis setzen',
      'Setz dir einen Zielpreis – der Tank-Tipp zeigt dir, wenn er erreicht ist.',
      null,
    ],
    [
      '#ffcc00',
      '<path d="M12 3l2.6 5.6 6 .7-4.5 4 1.3 6L12 16.3 6.6 19.3l1.3-6-4.5-4 6-.7z"/>',
      'Favoriten speichern',
      'Stamm-Tankstellen als Favoriten speichern – dann siehst du ihre Preise sofort.',
      null,
    ],
    [
      '#5856d6',
      '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h6"/>',
      'Wege bündeln',
      'Einkauf, Post und Co. in einer Runde statt in drei einzelnen Fahrten.',
      null,
    ],
    [
      '#8e8e93',
      '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 4v6M5 16l5-3M19 16l-5-3"/>',
      'Spur prüfen lassen',
      'Zieht das Auto zur Seite? Eine falsche Spur kostet Sprit und Reifen.',
      0.01,
    ],
    [
      '#30d158',
      '<path d="M4 20V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14M3 20h12M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/><path d="M7 9h4"/>',
      'E10 prüfen',
      'Fährst du Benzin? Viele Autos vertragen E10 – es ist meist günstiger als Super.',
      null,
    ],
    [
      '#007aff',
      '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
      'Vor langen Fahrten schauen',
      'Vor der Fahrt kurz nachsehen, wo es unterwegs günstig ist.',
      null,
    ],
    [
      '#ff9f0a',
      '<rect x="3" y="8" width="12" height="8" rx="1.5"/><path d="M15 13h6"/><circle cx="8" cy="18" r="2"/>',
      'Mit Anhänger langsamer',
      'Mit Anhänger oder Wohnwagen steigt der Luftwiderstand stark – lieber gemütlich.',
      null,
    ],
    [
      '#30b0c7',
      '<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"/><circle cx="12" cy="12" r="2"/>',
      'Im Winter sparen',
      'Im Winter braucht der kalte Motor mehr – kurze Fahrten möglichst zusammenlegen.',
      null,
    ],
  ];
  // Zufälliger Tipp: erst wenn alle einmal dran waren, geht es von vorn los – nie zweimal derselbe hintereinander
  function tipNext() {
    let bag = (S.tipBag || []).filter(k => k < STIPS.length && k !== st.tipI);
    if (!bag.length) {
      bag = STIPS.map((_, k) => k).filter(k => k !== st.tipI);
      for (let k = bag.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [bag[k], bag[j]] = [bag[j], bag[k]];
      }
    }
    st.tipI = bag.pop();
    S.tipBag = bag;
    save();
  }
  function tipHTML() {
    if (!S.onb) return '';
    if (st.tipI == null || st.tipI >= STIPS.length) tipNext();
    const i = st.tipI,
      [c, ico, t, x, pct, ct] = STIPS[i],
      pr = st.avg || st.cheap || 1.75,
      L = S.liters || 40,
      share = pct && pct.l ? pct.l / (S.cons || 7) : pct,
      sv = ct ? ct * L : share ? share * L * pr : 0;
    return `<div class="qtip g"><i class="qwi" style="background:${c}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ico}</svg></i><span><b><span>${t}</span>${sv >= 0.1 ? `<em class="qts">≈ ${eur(sv).replace(' ', '\u00a0')}</em>` : ''}</b><small>${x}</small></span><span class="qtb"><button type="button" class="qtn" data-tipn aria-label="Nächster Tipp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></span></div>`;
  }

  /* ---------- Deine Top-Tankstellen (aus dem Tankbuch) ---------- */
  function topHTML(fl) {
    if (fl.length < 2) return '';
    const m = {};
    for (const x of fl) {
      const o = (m[x.id || x.n] = m[x.id || x.n] || { n: x.n, c: 0, e: 0, sv: 0 });
      o.c++;
      o.e += x.p * x.l;
      o.sv += (x.avg - x.p) * x.l;
    }
    const L = Object.values(m)
      .sort((a, b) => b.c - a.c || b.e - a.e)
      .slice(0, 3);
    const mx = L[0].c;
    return `<p class="sub-lbl">Deine Top-Tankstellen</p><div class="ftop">${L.map(
      (o, i) =>
        `<div class="ftr"><i class="ftm m${i}" aria-hidden="true">${i + 1}</i>${logo(o.n)}<span><b>${esc(o.n)}</b><small>${o.c}× getankt · ${eur(o.e)}</small><u style="--w:${Math.round((o.c / mx) * 100)}%"></u></span><em class="${o.sv >= 0 ? 'pos' : 'neg'}">${o.sv >= 0 ? '+' : '−'}${eur(Math.abs(o.sv))}<small>${o.sv >= 0 ? 'gespart' : 'mehr bezahlt'}</small></em></div>`
    ).join('')}</div>`;
  }

  /* ---------- Ferien & Feiertage ---------- */
  // Vor Ferienbeginn und langen Wochenenden steigen die Preise oft – kurz vorher ein Hinweis auf der Startseite
  const BL = {
    bw: 'Baden-Württemberg',
    by: 'Bayern',
    be: 'Berlin',
    bb: 'Brandenburg',
    hb: 'Bremen',
    hh: 'Hamburg',
    he: 'Hessen',
    mv: 'Mecklenburg-Vorpommern',
    ni: 'Niedersachsen',
    nw: 'Nordrhein-Westfalen',
    rp: 'Rheinland-Pfalz',
    sl: 'Saarland',
    sn: 'Sachsen',
    st: 'Sachsen-Anhalt',
    sh: 'Schleswig-Holstein',
    th: 'Thüringen',
  };
  // Bundesland aus einer Nominatim-Adresse („DE-SN“) – nur in Deutschland
  function blFrom(a) {
    const c = String(a?.['ISO3166-2-lvl4'] || '').match(/^DE-([A-Z]{2})$/);
    const k = c && c[1].toLowerCase();
    if (k && BL[k] && S.bl !== k) {
      S.bl = k;
      save();
      loadFer();
    }
  }
  let FER = null;
  async function loadFer() {
    if (FER || !S.bl || S.holOff) return renderQuick();
    try {
      FER = await fetch('data/ferien.json?d=' + new Date().toISOString().slice(0, 10)).then(r => r.json());
    } catch {
      FER = null;
    }
    renderQuick();
  }
  const dKey = d =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dOf = k => new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
  const WDF = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  // Nächster Anlass in den kommenden Tagen: { k, t (Titel), s (Untertitel), n (Tage bis dahin) }
  function holNext(now = new Date()) {
    if (!FER || !S.bl || S.holOff) return null;
    const t0 = dOf(dKey(now)),
      days = k => Math.round((dOf(k) - t0) / 864e5),
      when = (k, n) => (n === 1 ? 'morgen' : n === 2 ? 'übermorgen' : WDF[dOf(k).getDay()]);
    const L = [];
    for (const [a, , nm] of FER.school?.[S.bl] || []) {
      const n = days(a);
      // Sommerferien fangen meist am Samstag an – gewarnt wird ab Mittwoch davor
      if (n >= 1 && n <= 3)
        L.push({
          k: 's' + a,
          n,
          t: `Ab ${when(a, n)} ${nm} in ${BL[S.bl]}`,
          s: 'Davor steigen die Preise oft – lieber jetzt tanken.',
        });
    }
    for (const [a, nm, sub] of FER.pub || []) {
      if (sub.length && !sub.includes(S.bl)) continue;
      const n = days(a),
        wd = dOf(a).getDay();
      if (n < 1 || n > 2 || wd === 0 || wd === 6) continue;
      const lw = wd === 1 || wd === 5 ? ' – langes Wochenende' : wd === 4 ? ' – mit Brückentag' : '';
      L.push({
        k: 'p' + a,
        n,
        t: `${n === 1 ? 'Morgen' : 'Übermorgen'} ist ${nm}${lw}`,
        s: 'Davor wird Sprit oft teurer – lieber jetzt tanken.',
      });
    }
    L.sort((a, b) => a.n - b.n);
    return L.find(x => !(S.holX || []).includes(x.k)) || null;
  }
  const HOLI =
    '<i class="qwi" style="background:#ff2d55" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/></svg></i>';
  function holCard() {
    const h = holNext();
    if (!h) return '';
    const c = st.cheap != null && st.rows?.length ? st.rows.find(r => r.p === st.cheap) : null;
    return `<div class="qrem g qhol">${HOLI}<span><b>${esc(h.t)}</b><small>${esc(h.s)}${c ? ` Gerade ab ${(+c.p).toFixed(3).replace('.', DEC)} € bei ${esc(c.brand || tname(c))}.` : ''}</small></span><button type="button" class="pillbtn" data-holx="${h.k}">${EN ? 'OK' : 'Ok'}</button></div>`;
  }
  function renderQuick() {
    if ($('e10Btn')) $('e10Btn').hidden = S.fuel === 'diesel';
    const el = $('quick');
    if (!el) return;
    const due = Object.keys(REM)
      .map(k => [k, remDays(k)])
      .filter(([k, n]) => n != null && n <= (k === 'tire' ? 21 : 30))
      .sort((a, b) => a[1] - b[1]);
    const H = due.map(
      ([k, n]) =>
        `<div class="qrem g${n < 0 ? ' late' : ''}">${remIco(k)}<span>${k === 'tire' ? `<b>${tireNext().s} drauf</b><small>rund um ${tireNext().w} · ${remTxt(n, k)}</small>` : `<b>${REM[k][0]} ${remTxt(n, k).replace('fällig in ', 'in ')}</b><small>${remDate(k)}</small>`}</span><button type="button" class="pillbtn" data-remok="${k}">${EN ? 'Done' : 'Erledigt'}</button></div>`
    );
    el.innerHTML = holCard() + H.join('');
    el.hidden = !el.innerHTML || (S.tab && S.tab !== 'start');
  }
  function showRem() {
    sheet.dataset.mode = 'rem';
    const row = k => {
      const n = remDays(k),
        v = S.rem?.[k],
        cls = n == null ? '' : k === 'tire' ? (n <= 21 ? ' soon' : ' ok') : n < 0 ? ' late' : n <= 30 ? ' soon' : ' ok';
      if (k === 'tire') {
        const x = tireNext(),
          dt = x.d.toLocaleDateString(EN ? 'en-GB' : 'de-DE', { day: 'numeric', month: 'long' });
        return `<div class="remr remtire${cls}">${remIco(k)}<span class="remt"><b>${REM[k][0]}</b><small>${v ? `${x.s} ${remTxt(n, k)}` : 'Ostern & Halloween'}</small>${v ? `<em class="rems2">rund um ${x.w}${x.w === 'Ostern' ? ` · ${dt}` : ''}</em>` : ''}</span><input type="checkbox" switch class="sw" data-remsw="tire" aria-label="Erinnerung Reifenwechsel"${v ? ' checked' : ''}></div>`;
      }
      const every = ivTxt(remIv(k));
      if (v && k !== 'oil') {
        // weitergerechneten (oder alten Tages-)Termin als Monat speichern
        const p2 = x => String(x).padStart(2, '0'),
          d = remDue(k),
          nv = `${d.getFullYear()}-${p2(d.getMonth() + 1)}`;
        if (nv !== v) S.rem = { ...S.rem, [k]: nv };
      }
      return `<div class="remr${cls}">${remIco(k)}<span class="remt"><b>${REM[k][0]}</b><small>${n == null ? (k === 'oil' ? 'Wann war der letzte?' : `Einmal eintragen – dann ${every}`) : remTxt(n).replace('fällig in ', 'in ')}</small>${v ? `<em class="rems2">${k === 'oil' ? `nächster ${remDue(k).toLocaleDateString(EN ? 'en-GB' : 'de-DE', { month: 'long', year: 'numeric' })}` : `dann ${every}`}</em>` : ''}</span>
      <label class="remp${v ? ' set' : ''}"><span>${k === 'oil' && v ? '<small>zuletzt</small>' : ''}${v ? (k === 'oil' ? new Date(...(([y, m]) => [y, m - 1, 1])(v.split('-').map(Number))) : remDue(k)).toLocaleDateString(EN ? 'en-GB' : 'de-DE', { month: 'short', year: 'numeric' }) : k === 'oil' ? 'Letzter' : 'Monat'}</span>${v ? '' : '<i aria-hidden="true">+</i>'}<input id="rem-${k}" data-rem="${k}" type="month" value="${S.rem?.[k] || ''}" aria-label="${k === 'oil' ? 'Letzter Ölwechsel' : `${REM[k][0]}: Termin`}"></label>${v ? `<button type="button" class="rmx" data-remx="${k}" aria-label="${REM[k][0]} entfernen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button>` : ''}${
        k === 'oil'
          ? `<div class="remiv"><span>Wie oft?</span>${segH(
              'oilIv',
              [
                [6, '6 Mon.'],
                [12, '1 Jahr'],
                [18, '1,5 J.'],
                [24, '2 Jahre'],
              ],
              remIv('oil')
            )}</div>`
          : ''
      }</div>`;
    };
    openSheet(
      `<div class="remh"><i class="remhi" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg></i><h2>Erinnerungen</h2><p>Für ${esc(carName())} – kurz vorher erscheint ein Hinweis auf der Startseite.</p></div>
    <div class="rems">${Object.keys(REM).map(row).join('')}</div>
    <div class="rems"><div class="remr remhol">${HOLI}<span class="remt"><b>Ferien & Feiertage</b><small>${S.bl ? `${BL[S.bl]} · automatisch erkannt` : 'Bundesland wird über deinen Standort erkannt'}</small><em class="rems2">Warnt 1–3 Tage vorher, weil Sprit dann oft teurer wird</em></span><input type="checkbox" switch class="sw" data-holsw aria-label="Ferien und Feiertage"${S.holOff ? '' : ' checked'}></div></div>
    <p class="note">Reifen: rund um Ostern Sommerreifen, rund um Halloween Winterreifen – etwa 3 Wochen vorher kommt der Hinweis. Beim TÜV den nächsten Termin eintragen, beim Öl den letzten Wechsel – danach rechnet die App selbst weiter: TÜV alle 2 Jahre, Öl so oft, wie du es oben einstellst.</p>`,
      'Erinnerungen'
    );
    const body = $('sheetBody');
    body.addEventListener('change', e => {
      const hs = e.target.closest('[data-holsw]');
      if (hs) {
        S.holOff = !hs.checked;
        save();
        haptic();
        loadFer();
        return;
      }
      const sw = e.target.closest('[data-remsw]');
      if (sw) {
        S.rem = { ...(S.rem || {}) };
        if (sw.checked) S.rem.tire = 'on';
        else delete S.rem.tire;
        save();
        renderQuick();
        haptic();
        setTimeout(showRem, 250);
        return;
      }
      const i = e.target.closest('[data-rem]');
      if (!i) return;
      // iOS meldet schon beim Drehen am Rad eine Änderung: nur speichern und den Knopf anpassen –
      // neu gezeichnet wird erst, wenn die Auswahl zu ist (sonst klappt sie sofort wieder zu)
      S.rem = { ...(S.rem || {}), [i.dataset.rem]: i.value };
      if (!i.value) delete S.rem[i.dataset.rem];
      save();
      renderQuick();
      const lb = i.closest('.remp');
      if (lb && i.value) {
        const [y, m] = i.value.split('-').map(Number);
        lb.querySelector('span').innerHTML =
          (i.dataset.rem === 'oil' ? '<small>zuletzt</small>' : '') +
          new Date(y, m - 1, 1).toLocaleDateString(EN ? 'en-GB' : 'de-DE', { month: 'short', year: 'numeric' });
        lb.classList.add('set');
        lb.querySelector('i')?.remove();
      }
      i.dataset.dirty = 1;
      if (document.activeElement !== i) setTimeout(showRem, 150);
    });
    body.addEventListener('focusout', e => {
      const i = e.target.closest?.('[data-rem]');
      if (!i || !i.dataset.dirty) return;
      haptic();
      setTimeout(() => {
        if (sheet.dataset.mode === 'rem' && document.activeElement !== i) showRem();
      }, 150);
    });
    body.addEventListener('click', e => {
      const iv = e.target.closest('#oilIv button');
      if (iv) {
        S.rem = { ...(S.rem || {}), oilIv: +iv.dataset.v };
        save();
        renderQuick();
        haptic();
        showRem();
        return;
      }
      const b = e.target.closest('[data-remx]');
      if (!b) return;
      S.rem = { ...(S.rem || {}) };
      delete S.rem[b.dataset.remx];
      save();
      renderQuick();
      haptic();
      showRem();
    });
  }
  const remSub = () => {
    const n = Object.keys(REM).filter(k => S.rem?.[k]);
    if (!n.length) return 'TÜV, Ölwechsel, Reifen';
    const k = n.sort((a, b) => remDays(a) - remDays(b))[0];
    return `${REM[k][0]} ${remTxt(remDays(k), k)}`;
  };

  /* ---------- Lohnt sich E10? ---------- */
  const E10X = 0.015; // E10 braucht laut ADAC bis zu etwa 1,5 % mehr
  function e10Calc() {
    const L = (st.stations || []).filter(x => x.e5 > 0 && x.e10 > 0 && !x.cz && (x.dist ?? 0) <= S.rad);
    if (L.length < 2) return null;
    const p5 = L.reduce((a, x) => a + x.e5, 0) / L.length,
      p10 = L.reduce((a, x) => a + x.e10, 0) / L.length,
      eff = p10 * (1 + E10X),
      d = p5 - eff;
    return {
      n: L.length,
      p5,
      p10,
      d,
      fill: d * S.liters,
      k1: (d * S.cons * 10) / 1,
      yr: (d * S.cons * 120) / 1,
      be: p10 * E10X,
    };
  }
  /* ---------- Autokosten gesamt ---------- */
  // Versicherung, Steuer, Werkstatt & Co. plus Sprit (aus dem Tankbuch oder geschätzt) → pro Monat und pro km
  const AC = [
    ['fuel', 'Sprit', '#ff9500'],
    ['ins', 'Versicherung', '#0a84ff', 'y', 'z. B. 600'],
    ['tax', 'Kfz-Steuer', '#af52de', 'y', 'z. B. 150'],
    ['svc', 'Werkstatt & TÜV', '#34c759', 'y', 'z. B. 500'],
    ['loan', 'Kredit / Leasing', '#ff2d55', 'm', 'z. B. 0'],
    ['misc', 'Parken, Wäsche & Co.', '#8e8e93', 'm', 'z. B. 20'],
  ];
  // Sprit pro Monat: echte Tankungen der letzten 12 Monate (ab 2 Tankungen über 3 Wochen), sonst aus km × Verbrauch
  function acFuel(c) {
    const y0 = Date.now() - 365 * 864e5,
      fl = (S.fills || []).filter(x => x.t >= y0);
    const span = fl.length > 1 ? (Date.now() - Math.min(...fl.map(x => x.t))) / (30.44 * 864e5) : 0;
    if (fl.length > 1 && span >= 0.7) {
      const e = fl.reduce((a, x) => a + x.p * x.l, 0),
        L = fl.reduce((a, x) => a + x.l, 0),
        mo = Math.max(1, span);
      return {
        m: e / mo,
        real: true,
        n: fl.length,
        kmY: c.km || Math.round(((L / mo) * 12 * 100) / (S.cons || 7) / 500) * 500,
      };
    }
    const kmY = c.km || 12000,
      p = st.avg || st.cheap || 1.8;
    return { m: (kmY * (S.cons || 7) * p) / 100 / 12, real: false, kmY };
  }
  function acCalc() {
    const c = S.acost || {},
      f = acFuel(c),
      parts = AC.map(([k, n, col, per]) => [k, n, col, k === 'fuel' ? f.m : (+c[k] || 0) / (per === 'y' ? 12 : 1)]),
      m = parts.reduce((a, x) => a + x[3], 0);
    return {
      parts,
      m,
      f,
      kmY: f.kmY,
      pkm: f.kmY ? (m * 12) / f.kmY : 0,
      set: AC.some(([k]) => k !== 'fuel' && +c[k] > 0),
    };
  }
  const acSub = () => {
    const r = acCalc();
    return r.set
      ? `≈ ${f0.format(r.m)} € im Monat · ${f2.format(r.pkm)} € pro km`
      : 'Versicherung, Steuer, Werkstatt und Sprit';
  };
  function acTop(r) {
    const tot = r.m || 1;
    return `<div class="acbig"><div><b>${f0.format(r.m)} €</b><small>im Monat</small></div><div><b>${f2.format(r.pkm)} €</b><small>pro km</small></div><div><b>${f0.format(r.m * 12)} €</b><small>im Jahr</small></div></div>
    <div class="acbar" role="img" aria-label="Aufteilung der Kosten">${r.parts
      .filter(x => x[3] > 0.5)
      .map(x => `<i style="flex:${x[3]};background:${x[2]}"></i>`)
      .join('')}</div>
    <div class="acleg">${r.parts
      .filter(x => x[3] > 0.5)
      .map(
        x =>
          `<div><i style="background:${x[2]}"></i><span>${x[1]}</span><b>${f0.format(x[3])} €</b><em>${f0.format((x[3] / tot) * 100)} %</em></div>`
      )
      .join('')}</div>
    <p class="acnote">${r.f.real ? `Sprit aus deinem Tankbuch (${r.f.n} Tankungen, letzte 12 Monate).` : `Sprit geschätzt: ${f0.format(r.kmY)} km im Jahr × ${f1.format(S.cons || 7)} l/100 km.`}${r.set ? ` Sprit macht ${f0.format((r.parts[0][3] / tot) * 100)} % deiner Autokosten aus.` : ''}</p>`;
  }
  function showAc() {
    sheet.dataset.mode = 'ac';
    const c = S.acost || {},
      r = acCalc(),
      inp = (k, n, col, per, ph) =>
        `<div class="acin"><i style="background:${col}" aria-hidden="true"></i><label for="ac_${k}">${n}<small>${per === 'y' ? 'pro Jahr' : 'pro Monat'}</small></label><span><input id="ac_${k}" data-ac="${k}" type="text" inputmode="decimal" placeholder="${ph.replace('z. B. ', '')}" value="${c[k] ? f0.format(c[k]).replace(/\./g, '') : ''}"><em>€</em></span></div>`;
    openSheet(
      `<div class="remh"><i class="remhi achi" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h16M7 19V11M12 19V6M17 19v-5"/></svg></i><h2>Was kostet dein Auto?</h2><p>Alles zusammen für ${esc(carName())} – nicht nur der Sprit.</p></div>
    <div class="actop" id="acTop">${acTop(r)}</div>
    <p class="sub-lbl">Deine Kosten</p>
    <div class="set acset">${AC.slice(1)
      .map(x => inp(...x))
      .join('')}
      <div class="acin"><i style="background:#30b0c7" aria-hidden="true"></i><label for="ac_km">Kilometer<small>pro Jahr${r.f.real && !c.km ? ' · aus dem Tankbuch' : ''}</small></label><span><input id="ac_km" data-ac="km" type="text" inputmode="numeric" placeholder="${f0.format(r.kmY).replace(/\./g, '')}" value="${c.km ? String(c.km) : ''}"><em>km</em></span></div>
    </div>
    <p class="note">Werte findest du auf deinen Rechnungen und im Steuerbescheid. Werkstatt & TÜV: grob geschätzt für ein Jahr. Alles bleibt nur auf deinem iPhone.</p>`,
      'Autokosten'
    );
    document.querySelector('.acset').addEventListener('input', e => {
      const i = e.target.closest('[data-ac]');
      if (!i) return;
      const v = parseFloat(String(i.value).replace(/\./g, '').replace(',', '.'));
      S.acost = { ...(S.acost || {}), [i.dataset.ac]: v > 0 ? Math.min(v, 1e6) : 0 };
      if (!(v > 0)) delete S.acost[i.dataset.ac];
      save();
      $('acTop').innerHTML = acTop(acCalc());
      if ($('acSub')) $('acSub').textContent = acSub();
    });
  }
  function showE10() {
    sheet.dataset.mode = 'e10';
    const c = e10Calc(),
      ct = v => `${f1.format(v * 100)} ct`;
    const yes = c && c.d > 0.0005;
    openSheet(
      `<h2>Lohnt sich E10?</h2>
    ${
      !c
        ? '<div class="pvc dempty"><span>Noch keine Preise</span><b>Lade erst Tankstellen mit Super 95 und E10 in deiner Nähe.</b></div>'
        : `<div class="e10v ${yes ? 'y' : 'n'}"><i aria-hidden="true">${yes ? '✓' : '✕'}</i><div><b>${yes ? 'Ja, E10 ist günstiger' : 'Nein, Super 95 ist günstiger'}</b><small>${yes ? `Du sparst ca. <b>${eur(c.yr)}</b> im Jahr` : 'Der Preisunterschied ist kleiner als der Mehrverbrauch'}</small></div></div>
    <div class="lvxs e10t"><div class="lvx"><small>Super 95</small><b>${price(c.p5)}</b><span>Ø hier</span></div><div class="lvx"><small>E10</small><b>${price(c.p10)}</b><span>${ct(c.p5 - c.p10)} billiger</span></div><div class="lvx"><small>Tankfüllung</small><b>${c.fill >= 0 ? '−' : '+'}${eur(Math.abs(c.fill))}</b><span>${f0.format(S.liters)} l mit E10</span></div></div>
    <p class="sub-lbl">So ist gerechnet</p>
    <div class="set e10c"><div><span>E10 braucht etwa</span><b>1,5 % mehr</b></div><div><span>Lohnt sich ab</span><b>${ct(c.be)} Preisunterschied</b></div><div><span>Pro 1.000 km</span><b>${c.k1 >= 0 ? 'spart' : 'kostet'} ${eur(Math.abs(c.k1))}</b></div><div><span>Pro Jahr (12.000 km, ${f1.format(S.cons)} l/100 km)</span><b>${c.yr >= 0 ? 'spart' : 'kostet'} ${eur(Math.abs(c.yr))}</b></div></div>
    ${yes && S.fuel === 'e5' ? '<button type="button" class="btn pri e10go" id="e10Go">Auf E10 umstellen</button>' : ''}`
    }
    <p class="note">Nur tanken, wenn dein Auto E10 verträgt – das steht im Tankdeckel oder in der Bedienungsanleitung. Gerechnet mit dem Schnitt von ${c ? c.n : 0} Tankstellen im Umkreis.</p>`,
      'Lohnt sich E10?'
    );
    $('e10Go')?.addEventListener('click', () => {
      S.fuel = 'e10';
      save();
      compute();
      render();
      haptic('ok');
      toast('Sorte: E10');
      showE10();
    });
  }

  /* ---------- Fahrtkosten-Rechner ---------- */
  function showCost(pre) {
    sheet.dataset.mode = 'cost';
    const P = S.places || {},
      C = S.costQ || { rt: true, n: 1 };
    const quick = [
      P.home && ['home', '🏠 Zuhause'],
      P.work && ['work', '💼 Arbeit'],
      ...(S.costRecent || []).slice(0, 3).map((x, i) => ['r' + i, '🕘 ' + x.label]),
    ].filter(Boolean);
    openSheet(
      `<div class="costh">${ARI('#34c759', '<path d="M4 17h16M6 17l2-6h8l2 6M9 11V8h6v3"/><circle cx="8" cy="19" r="1.5"/><circle cx="16" cy="19" r="1.5"/>')}<div><h2>Fahrtkosten</h2><p>Mit deinem ${esc(carName())} · ${f1.format(S.cons)} l/100 km</p></div></div>
    <form class="costf" id="costF"><input id="costIn" type="search" enterkeyhint="go" placeholder="Wohin? Ort oder Adresse" autocomplete="off" value="${esc(pre || '')}"><button type="submit" class="btn pri">Los</button></form>
    ${quick.length ? `<div class="chips costq">${quick.map(([k, l]) => `<button type="button" class="chip" data-cq="${k}">${esc(l)}</button>`).join('')}</div>` : ''}
    <div class="ocard"><div class="ohd">${ARI('#ff9500', '<path d="M5 19c0-6 14-4 14-12"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/>')}<b>Strecke</b></div>${segH(
      'costRt',
      [
        ['1', 'Hin & zurück'],
        ['0', 'Nur Hinweg'],
      ],
      C.rt ? '1' : '0'
    )}</div>
    <div class="ocard"><div class="ohd">${ARI('#5856d6', '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5a3 3 0 0 1 0 6M18 14c2 .7 3 2.6 3 6"/>')}<b>Kosten teilen durch</b></div>${segH(
      'costN',
      [
        ['1', 'Nur ich'],
        ['2', '2'],
        ['3', '3'],
        ['4', '4'],
      ],
      String(C.n || 1)
    )}</div>
    <div id="costR"></div>`,
      'Fahrtkosten'
    );
    const run = async dest => {
      const box = $('costR');
      if (!S.pos) {
        box.innerHTML = '<p class="hint">Erst brauche ich deinen Standort.</p>';
        return;
      }
      box.innerHTML = '<div class="costres g ld"><span class="spin"></span>Strecke wird berechnet …</div>';
      try {
        if (!dest) {
          const q = $('costIn').value.trim();
          if (!q) {
            box.innerHTML = '';
            return;
          }
          dest = await geocode(q);
        }
        const ctl = new AbortController(),
          tm = setTimeout(() => ctl.abort(), 15000);
        const j = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${S.pos.lng.toFixed(5)},${S.pos.lat.toFixed(5)};${dest.lng.toFixed(5)},${dest.lat.toFixed(5)}?overview=false`,
          { signal: ctl.signal }
        )
          .then(r => r.json())
          .finally(() => clearTimeout(tm));
        if (j.code !== 'Ok' || !j.routes?.length) throw new Error('Für dieses Ziel wurde keine Route gefunden.');
        st.costLast = { dest, km: j.routes[0].distance / 1000, min: j.routes[0].duration / 60 };
        if (!S.costRecent?.some(x => x.label === dest.label)) {
          S.costRecent = [{ lat: dest.lat, lng: dest.lng, label: dest.label }, ...(S.costRecent || [])].slice(0, 5);
          save();
        }
        costDraw();
      } catch (e) {
        box.innerHTML = `<p class="hint">${esc(e.name === 'AbortError' ? 'Die Routenberechnung hat zu lange gedauert.' : e.message || 'Das hat nicht geklappt.')}</p>`;
      }
    };
    $('costF').addEventListener('submit', e => {
      e.preventDefault();
      $('costIn').blur();
      run();
    });
    $('sheetBody')
      .querySelectorAll('[data-cq]')
      .forEach(b =>
        b.addEventListener('click', () => {
          const k = b.dataset.cq,
            d = k[0] === 'r' ? S.costRecent[+k.slice(1)] : P[k];
          $('costIn').value = d.label || '';
          run({ lat: d.lat, lng: d.lng, label: d.label || b.textContent });
        })
      );
    for (const [id, key] of [
      ['costRt', 'rt'],
      ['costN', 'n'],
    ])
      $(id).addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        S.costQ = { ...(S.costQ || { rt: true, n: 1 }), [key]: key === 'rt' ? b.dataset.v === '1' : +b.dataset.v };
        setSeg($(id), b.dataset.v);
        save();
        costDraw();
      });
    if (st.costLast) costDraw();
    else if (pre) run();
  }
  function costDraw() {
    const L = st.costLast,
      box = $('costR');
    if (!L || !box) return;
    const C = S.costQ || { rt: true, n: 1 },
      m = C.rt ? 2 : 1,
      kmT = L.km * m,
      lit = (kmT * S.cons) / 100;
    const p = st.cheap || st.avg || 1.75,
      cost = lit * p,
      wear = S.kmCost ? (kmT * S.kmCost) / 100 : 0,
      tot = cost + wear,
      n = C.n || 1;
    const hm = v =>
      v >= 60
        ? `${Math.floor(v / 60)} h ${String(Math.round(v % 60)).padStart(2, '0')} Min`
        : `${Math.max(1, Math.round(v))} Min`;
    const R = rangeKm(),
      tanks = lit / S.tank;
    box.innerHTML = `<div class="costres g"><span class="cto">${esc(L.dest.label)}${C.rt ? ' · hin & zurück' : ''}</span>
    <b class="cbig">${eur(tot / n)}</b><span class="cper">${n > 1 ? `pro Person · zusammen ${eur(tot)}` : 'für die ganze Fahrt'}</span>
    <div class="ctiles"><div><small>Strecke</small><b>${km(kmT)}</b></div><div><small>Fahrzeit</small><b>${hm(L.min * m)}</b></div><div><small>Sprit</small><b>${f1.format(lit)} l</b></div></div>
    <div class="cbar"><i style="width:${Math.min(100, tanks * 100)}%"></i></div><p class="cbt">${tanks > 1 ? `Etwa ${f1.format(tanks)} Tankfüllungen` : `${f0.format(tanks * 100)} % einer Tankfüllung`}${R != null ? (R >= kmT ? ' · dein Tank reicht' : ` · unterwegs tanken (Reichweite ≈ ${f0.format(R)} km)`) : ''}</p>
    <p class="cnote">Gerechnet mit ${f3.format(p)} € ${FUEL[S.fuel]} (günstigster Preis in deiner Nähe)${wear ? ` und ${S.kmCost} ct Abnutzung pro km` : ''}.</p></div>`;
  }

  /* ---------- Preis-Wecker ---------- */
  if (!S.alarm || typeof S.alarm !== 'object') S.alarm = { on: false };
  if (!S.alarmSeen || typeof S.alarmSeen !== 'object') S.alarmSeen = {};
  const BELL = '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>';
  const alarmTgt = () => S.alarm[S.fuel] || (st.cheap ? Math.floor((st.cheap - 0.02) * 100) / 100 : 1.7);
  function alarmCard() {
    const on = !!S.alarm.on,
      t = alarmTgt(),
      perm = 'Notification' in window ? Notification.permission : 'none';
    const hits = on ? alarmHits() : [];
    return `<section class="card g alc${on ? ' on' : ''}" id="alC"><div class="alh">${ARI(on ? '#ff9500' : '#8e8e93', BELL)}<div class="alt"><b>Preis-Wecker</b><span>${on ? (hits.length ? `<em>${hits.length} ${hits.length === 1 ? 'Tankstelle' : 'Tankstellen'} am Ziel</em>` : `Meldet sich ab ${f3.format(t)} € ${FUEL[S.fuel]}`) : 'Sag Bescheid, wenn es günstig wird'}</span></div>
      <input type="checkbox" class="sw" id="alOn" ${on ? 'checked' : ''} aria-label="Preis-Wecker"></div>
    ${
      on
        ? `<div class="alp"><button type="button" class="alb" data-al="-0.01" aria-label="1 Cent weniger">−</button><div class="alv"><small>Zielpreis · ${FUEL[S.fuel]}</small><b>${price(t)}</b><span>${st.cheap ? (st.cheap <= t ? 'gerade erreicht' : `noch ${f0.format((st.cheap - t) * 100 + 1e-9)} ct bis zum Ziel`) : ''}</span></div><button type="button" class="alb" data-al="0.01" aria-label="1 Cent mehr">+</button></div>
    <p class="aln">${perm === 'granted' ? 'Du bekommst eine Mitteilung, wenn Tankradar beim Aktualisieren' : perm === 'denied' ? 'Mitteilungen sind in den iPhone-Einstellungen aus – Tankradar zeigt es dir dann hier in der App, wenn es' : isIOS && !navigator.standalone ? 'Mitteilungen gehen nur, wenn Tankradar auf dem Home-Bildschirm installiert ist. Bis dahin zeigt Tankradar es dir in der App, wenn es' : 'Tankradar meldet sich, wenn es beim Aktualisieren'} eine Favoriten- oder Umkreis-Tankstelle zu deinem Preis findet.</p>`
        : ''
    }</section>`;
  }
  function alarmHits() {
    const t = S.alarm[S.fuel];
    if (!S.alarm.on || !t) return [];
    const m = new Map();
    for (const r of [...st.rows, ...favRows().filter(x => !x.missing)])
      if (r.p && r.p <= t + 1e-9 && !m.has(String(r.id))) m.set(String(r.id), r);
    return [...m.values()].sort((a, b) => a.p - b.p);
  }
  async function alarmCheck() {
    if (!S.alarm.on || st.demo || st.loading) return;
    const now = Date.now(),
      fresh = alarmHits().filter(r => !(S.alarmSeen[r.id] > now - 8 * 3600e3));
    if (!fresh.length) return;
    for (const r of fresh) S.alarmSeen[r.id] = now;
    for (const k in S.alarmSeen) if (S.alarmSeen[k] < now - 2 * DAY) delete S.alarmSeen[k];
    save();
    const r = fresh[0],
      body = `${tname(r)}: ${FUEL[S.fuel]} für ${f3.format(r.p)} €${fresh.length > 1 ? ` – und ${fresh.length - 1} weitere` : ''}`;
    haptic('ok');
    toast(`🔔 Zielpreis erreicht – ${body}`);
    if ('Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
      try {
        const reg = await navigator.serviceWorker?.ready;
        const o = { body, tag: 'tr-alarm', icon: 'icon-192.png', badge: 'icon-192.png', data: { id: String(r.id) } };
        if (reg?.showNotification) await reg.showNotification('Tankradar · Zielpreis erreicht', o);
        else new Notification('Tankradar · Zielpreis erreicht', o);
      } catch (e) {
        console.warn(e);
      }
    }
  }
  document.addEventListener('change', async e => {
    if (e.target.id !== 'alOn') return;
    S.alarm.on = e.target.checked;
    if (S.alarm.on) {
      if (!S.alarm[S.fuel]) S.alarm[S.fuel] = alarmTgt();
      if ('Notification' in window && Notification.permission === 'default') {
        try {
          await Notification.requestPermission();
        } catch {}
      }
    }
    save();
    compute();
    render();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-al]');
    if (!b) return;
    S.alarm[S.fuel] = Math.round((alarmTgt() + +b.dataset.al) * 1000) / 1000;
    save();
    compute();
    render();
  });

  /* ---------- Geteilter Link: ?st=ID&la=..&lo=.. öffnet die Tankstelle ---------- */
  {
    const q = new URLSearchParams(location.search),
      id = q.get('st');
    if (id) {
      st.openId = { id, lat: +q.get('la'), lng: +q.get('lo'), n: q.get('n') || 'Geteilte Tankstelle', tries: 0 };
      history.replaceState(null, '', location.pathname);
    }
  }
  function openShared() {
    const o = st.openId;
    if (!o || st.loading || !S.pos || sheet.classList.contains('on')) return;
    if (findRow(o.id)) {
      st.openId = null;
      showDetail(o.id);
      return;
    }
    if (o.tries++ || !isFinite(o.lat) || !isFinite(o.lng)) {
      st.openId = null;
      toast('Die geteilte Tankstelle wurde nicht gefunden');
      return;
    }
    goPlace({ lat: o.lat, lng: o.lng, label: o.n });
  }
  navigator.serviceWorker?.addEventListener('message', e => {
    if (e.data?.open) {
      st.openId = { id: e.data.open, tries: 1 };
      openShared();
    }
  });
  const appLink = r =>
    `${location.origin}${location.pathname}?st=${encodeURIComponent(r.id)}&la=${r.lat.toFixed(5)}&lo=${r.lng.toFixed(5)}&n=${encodeURIComponent(tname(r))}`;

  /* ---------- Favoriten-Seite ---------- */
  function renderFavPage() {
    let list = favRows();
    const n = list.length,
      edit = !!st.favEdit && n > 0;
    if (S.favSort === 'dist') list = [...list].sort((a, b) => a.missing - b.missing || a.dist - b.dist);
    const top = `<div class="bk-top"><div><b>Favoriten</b><span>${n ? `${n} gespeichert` : 'Noch keine gespeichert'}</span></div>${n ? `<button type="button" class="pillbtn" id="favEdit">${edit ? 'Fertig' : 'Bearbeiten'}</button>` : ''}</div>`;
    if (!n) {
      $('tFav').innerHTML =
        top +
        alarmCard() +
        `<div class="empty g"><b>So speicherst du Favoriten</b>Öffne eine Tankstelle in der Liste oder auf der Karte und tippe auf den <strong>Stern ☆</strong>. Hier siehst du dann ihre Preise – auch außerhalb deines Umkreises.</div>`;
      return;
    }
    const hid = S.hideNoP && !edit ? list.filter(r => r.missing).length : 0;
    if (hid) list = list.filter(r => !r.missing);
    const ok = list.filter(r => !r.missing),
      b = ok.length ? ok.reduce((a, c) => (c.p < a.p || (c.p === a.p && c.dist < a.dist) ? c : a)) : null;
    const worst = ok.reduce((a, c) => (c.p > a.p ? c : a), b || {});
    // Preis-Rangliste deiner Favoriten
    const rk = [...ok].sort((x, y) => x.p - y.p).slice(0, 6),
      lo = rk[0]?.p,
      hi = rk[rk.length - 1]?.p,
      sp = hi - lo;
    const avgF = ok.length ? ok.reduce((a, r) => a + r.p, 0) / ok.length : null;
    const rank =
      rk.length > 1
        ? `<div class="frank"><p class="frh"><span>Deine Favoriten im Vergleich</span><span>${sp >= 0.001 ? `Spanne ${f0.format(sp * 100)} ct` : 'alle gleich'}</span></p>${rk
            .map((r, i) => {
              const t = sp >= 0.001 ? (r.p - lo) / sp : 0,
                c = t < 0.34 ? '#34c759' : t < 0.67 ? '#ff9f0a' : '#ff453a';
              return `<button type="button" class="frr" data-id="${esc(r.id)}" style="--k:${i}"><span class="frn">${logo(title(r))}<b>${esc(title(r))}</b></span><span class="frb"><i style="--w:${Math.round(18 + t * 82)}%;--c:${c}"></i></span><em>${i ? `+${f0.format((r.p - lo) * 100)} ct` : 'günstigste'}</em></button>`;
            })
            .join('')}</div>`
        : '';
    const stats =
      ok.length > 1
        ? `<div class="fstats"><div><b>${ok.length}</b><small>mit Preis</small></div><div><b>${price(avgF)}</b><small>Ø deiner Favoriten</small></div><div><b>${eur(sp * S.liters)}</b><small>Unterschied bei ${f0.format(S.liters)} l</small></div></div>`
        : '';
    const hero =
      b && !edit
        ? `<section class="card g hero fhero" data-id="${esc(b.id)}"><div class="xhead"><span class="lbl">Jetzt am günstigsten · ${FUEL[S.fuel]}</span></div>
    ${xMain(b)}${xBot(b, ok.length > 1 ? (worst.p - b.p >= 0.001 ? `<span class="xsv">${f0.format((worst.p - b.p) * 100)} ct unter ${esc(title(worst))}</span>` : '<span class="xsv ref">alle gleich teuer</span>') : xSave(b))}${stats}${rank}</section>`
        : '';
    const ctl = edit
      ? '<p class="note" style="margin:12px 4px 0">Tippe auf ⊖, um einen Favoriten zu entfernen.</p>'
      : `<div class="fctl">${segH(
          'favFuel',
          [
            ['e5', 'Super 95'],
            ['e10', 'E10'],
            ['diesel', 'Diesel'],
          ],
          S.fuel
        )}${segH(
          'favSort',
          [
            ['price', 'Preis'],
            ['dist', 'Nähe'],
          ],
          S.favSort || 'price'
        )}</div>`;
    $('tFav').innerHTML =
      top +
      alarmCard() +
      hero +
      ctl +
      `<ul>${list
        .map(r => {
          const inR = !r.missing && st.rows.some(x => x.id === r.id);
          const sv =
            r.missing || r.save == null
              ? ''
              : r.isRef
                ? `<span class="sv ref">nächste</span>`
                : r.save > 0.005
                  ? `<span class="sv good">${isCap(r) ? (czOld() ? 'spart ca.' : 'spart mind.') : 'spart'} ${eur(r.save)}</span>`
                  : `<span class="sv bad">+${eur(-r.save)}</span>`;
          return `<li class="${edit ? 'fe' : ''}">${edit ? `<button type="button" class="rm" data-rm="${esc(r.id)}" aria-label="${esc(tname(r))} entfernen">−</button>` : ''}<button type="button" class="st g" data-id="${esc(r.id)}" ${r.missing ? 'data-missing="1"' : ''}>${logo(title(r))}
      <div class="mid"><div class="nm"><span class="nmt">${esc(title(r))}</span>${flag(r)}</div>${listAddr(r) ? `<div class="ad">${esc(listAddr(r))}</div>` : ''}
      <div class="meta"><span>${wkm(r)}</span>${r.missing && r.last ? `<span>${lastTxt(r)}</span>` : ''}</div>${r.missing ? `<div class="ohrow"><span class="oh ${r.closed ? 'cl' : ''}">${missTxt(r)}</span></div>` : ohSpan(r) ? `<div class="ohrow">${ohSpan(r).replace('· ', '')}</div>` : ''}
      </div>
      <div class="rt"><div class="pr">${r.missing ? missPrice(r) : priceTag(r)}</div>${inR ? sv : r.missing ? '' : `<div class="ftr">${trend(r)}</div>`}</div></button></li>`;
        })
        .join(
          ''
        )}</ul>${hid ? `<p class="note fhid">${hid === 1 ? '1 Favorit' : hid + ' Favoriten'} ohne aktuellen Preis ausgeblendet</p>` : ''}`;
  }
  function showMissingFav(id) {
    if (!S.favs[id]) return;
    const f = favRows().find(x => String(x.id) === String(id)) || S.favs[id];
    sheet.dataset.mode = 'detail';
    sheet.dataset.id = id;
    openSheet(
      `<div class="dh">${logo(title(f), 'lg')}<div><h2>${esc(tname(f))}</h2><p>${esc(addr(f))}</p></div></div><p class="hint">${f.closed ? `Gerade geschlossen – dann gibt es keinen Preis.` : `Gerade kein Preis für ${FUEL[S.fuel]}${st.demo ? ' (Beispielmodus)' : ''}.`}${f.last ? ` Zuletzt gesehen: <b>${price(f.last.v)}</b> (${lastTxt(f).replace('zuletzt ', '')}).` : ''}</p>${f.hrs || hrsOf(f) ? `<div class="dvc" style="margin-top:12px"><h3>Öffnungszeiten</h3><div class="hours">${weekHTML(hrsOf(f))}</div></div>` : ''}<div class="nav"><button type="button" class="btn favbtn on" id="favBtn">★ Favorit – entfernen</button></div>`,
      title(f)
    );
    $('favBtn').addEventListener('click', () => {
      delete S.favs[f.id];
      save();
      render();
      closeSheet();
      toast('Favorit entfernt');
    });
  }

  /* ---------- Tabs ---------- */
  const TABS = ['start', 'map', 'favs'];
  function setTab(v, scroll = true) {
    if (!TABS.includes(v)) v = 'start';
    const from = TABS.indexOf(S.tab);
    S.tab = v;
    save();
    $('tStart').hidden = $('tList').hidden = $('tMore').hidden = v !== 'start';
    $('tCtl').hidden = v === 'favs';
    $('tip').classList.toggle('offtab', v !== 'start');
    $('tFav').hidden = v !== 'favs';
    $('sortRow').hidden = v === 'map';
    $('tMap').hidden = v !== 'map';
    document.body.classList.toggle('mapmode', v === 'map');
    if (v === 'map') mapHide = false;
    $('tabs').style.setProperty('--i', TABS.indexOf(v));
    if (from !== TABS.indexOf(v))
      for (const id of ['tStart', 'tCtl', 'tList', 'tMore', 'tFav']) {
        const el = $(id);
        if (el.hidden || el.parentElement.id === 'tStart') continue;
        el.style.setProperty('--dx', (TABS.indexOf(v) > from ? 30 : -30) + 'px');
        el.classList.remove('tabin');
        void el.offsetWidth;
        el.classList.add('tabin');
      }
    $('tabs')
      .querySelectorAll('button')
      .forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
    if (v !== 'map' && mapSel) selPin(null);
    startWatch();
    if (scroll) scrollTo({ top: 0 });
    render();
  }

  /* ---------- Karte ---------- */
  let map = null,
    mapLayer = null,
    mapKey = '';
  let leaflet = null;
  const loadLeaflet = () =>
    leaflet ||
    (leaflet = new Promise((res, rej) => {
      const c = document.createElement('link');
      c.rel = 'stylesheet';
      c.href = 'vendor/leaflet/leaflet.css';
      document.head.appendChild(c);
      const sc = document.createElement('script');
      sc.src = 'vendor/leaflet/leaflet.js';
      sc.onload = res;
      sc.onerror = () => {
        leaflet = null;
        rej();
      };
      document.head.appendChild(sc);
    }));
  const RTSVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="18" r="2.4" fill="currentColor"/><circle cx="18" cy="6" r="2.4" fill="currentColor"/><path d="M8.4 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  function renderMapBar() {
    const R = st.routeOn && st.route;
    const h = R
      ? `<div class="mrt g"><span class="mrti">${RTSVG}</span><div><b>${esc(R.dest.label)}</b><span>${km(R.total)} · ${dur(R.dur * 1000)} · ${R.list.length} Tankstellen</span></div><button type="button" id="mapRtE" aria-label="Ziel ändern">Ändern</button><button type="button" class="mrtx" id="mapRtX" aria-label="Strecke schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></div>`
      : segH(
          'mapFuel',
          [
            ['e5', 'Super 95'],
            ['e10', 'E10'],
            ['diesel', 'Diesel'],
          ],
          S.fuel
        ) +
        `<button type="button" class="mradb g mrtb" id="mapRtB" aria-label="Tanken auf der Strecke">${RTSVG}</button><button type="button" class="mradb g" id="mapRadB">${S.rad} km</button>`;
    if ($('mapBar')._h !== h) {
      $('mapBar').innerHTML = h;
      $('mapBar')._h = h;
    }
    $('mapRad').value = S.rad;
    $('mapRad').style.setProperty('--p', ((S.rad - 1) / 49) * 100 + '%');
    $('mapRadOut').textContent = S.rad + ' km';
  }
  const heatCol = t => {
    const S3 = [
        [22, 163, 74],
        [202, 138, 4],
        [220, 38, 38],
      ],
      x = Math.max(0, Math.min(1, t)) * 2,
      i = Math.min(1, Math.floor(x)),
      f = x - i;
    return `rgb(${S3[i].map((c, j) => Math.round(c + (S3[i + 1][j] - c) * f)).join(',')})`;
  };
  async function renderMap() {
    renderMapBar();
    try {
      await loadLeaflet();
    } catch {
      $('map').innerHTML =
        '<p class="chempty" style="margin:16px">Die Karte konnte nicht geladen werden. Bist du online?</p>';
      return;
    }
    if (S.tab !== 'map') return;
    if (!map) {
      map = L.map('map', { zoomControl: false, attributionControl: true });
      map.attributionControl.setPosition('topleft');
      map.attributionControl.setPrefix(false);
      map._tl = mkTiles(darkNow()).addTo(map);
      map._tl._dk = darkNow();
      mapLayer = L.layerGroup().addTo(map);
      map.on('dragstart', () => {
        follow = false;
        $('mapLoc').classList.remove('on');
        mapDragged = true;
      });
      map.on('zoomend', declutter);
      map.on('moveend', () => {
        if (!mapDragged || !S.pos) return;
        const c = map.getCenter(),
          d = hav(c.lat, c.lng, S.pos.lat, S.pos.lng);
        $('mapQ').hidden = d < Math.max(2, S.rad * 0.45);
      });
      map.on('click', () => {
        if (st.routeOn) {
          $('mapCard').hidden = true;
          mapSel = null;
          declutter();
          document.querySelectorAll('#map .pin.sel').forEach(e => e.classList.remove('sel'));
          return;
        }
        mapHide = true;
        selPin(null);
      });
    }
    map.invalidateSize();
    mapLayer.clearLayers();
    mapPins = [];
    document.body.classList.toggle('rtmode', !!(st.routeOn && st.route));
    if (st.routeOn && st.route) return renderRouteMap();
    if (!S.pos) {
      map.setView([51.16, 10.45], 6);
      return;
    }
    // Unterwegs nur neu ausrichten, wenn neue Preise für einen neuen Ort geladen wurden – nicht bei jedem Meter
    const fp = S.pos.gps ? st.lastFetch || st.demoAt : null;
    const k = fp ? `gps,${fp.lat},${fp.lng},${S.rad}` : `${S.pos.lat},${S.pos.lng},${S.rad}`;
    if (k !== mapKey || !map._loaded) {
      map.fitBounds(L.latLng(S.pos.lat, S.pos.lng).toBounds(S.rad * 2000), {
        paddingTopLeft: [16, 150],
        paddingBottomRight: [16, 330],
      });
      mapKey = k;
      mapDragged = false;
      $('mapQ').hidden = true;
    }
    L.circle([S.pos.lat, S.pos.lng], {
      radius: S.rad * 1000,
      color: '#007aff',
      weight: 1.5,
      fillOpacity: 0.05,
      interactive: false,
    }).addTo(mapLayer);
    if (!S.pos.gps)
      L.marker([S.pos.lat, S.pos.lng], {
        icon: L.divIcon({ className: 'pinw', html: '<div class="ctr"></div>', iconSize: [0, 0] }),
        interactive: false,
        keyboard: false,
        title: 'Suchort',
      }).addTo(mapLayer);
    // Reichweite: wie weit der Tank noch reicht (Straße ≈ Luftlinie × 1,3)
    const R = rangeKm(),
      rc = me || S.pos;
    if (R != null && S.rangeC !== false && rc) {
      const rr = (R / S.factor) * 1000;
      L.circle([rc.lat, rc.lng], {
        radius: rr,
        color: '#f59e0b',
        weight: 2.5,
        dashArray: '2 8',
        lineCap: 'round',
        fill: false,
        interactive: false,
      }).addTo(mapLayer);
      L.marker([rc.lat + rr / 111320, rc.lng], {
        icon: L.divIcon({
          className: 'pinw',
          html: `<div class="rlab">Reichweite ≈ ${f0.format(R)} km</div>`,
          iconSize: [0, 0],
        }),
        interactive: false,
        keyboard: false,
      }).addTo(mapLayer);
    }
    drawMe();
    // Preis-Farben: grün = günstig, rot = teuer (relativ zu allen im Umkreis)
    const ps = st.rows.map(r => r.p),
      lo = Math.min(...ps),
      hi = Math.max(...ps),
      col = S.mapCol !== false && hi - lo >= 0.005;
    const lg = $('mapLeg');
    const rTxt = R != null && S.rangeC !== false ? `<span class="lr">Reichweite ≈ ${f0.format(R)} km</span>` : '';
    if (lg) {
      lg.hidden = !col && !rTxt;
      lg.innerHTML =
        (col ? `<span>günstig ${price(lo)}</span><i aria-hidden="true"></i><span>${price(hi)} teuer</span>` : '') +
        rTxt;
    }
    // teure zuerst, damit die günstigen oben liegen
    for (const r of [...st.rows].sort((a, b) => b.p - a.p)) {
      const cls = r.p === st.cheap ? 'cheap' : st.best && r.id === st.best.id ? 'best' : r.isOpen ? '' : 'shut';
      const heat =
        col && cls !== 'cheap' && cls !== 'best' ? ` heat" style="--pc:${heatCol((r.p - lo) / (hi - lo))}` : '';
      const html = `<div class="pin ${cls} ${r.id === mapSel ? 'sel' : ''}${heat}" data-id="${esc(r.id)}">${logo(title(r), 'xs')}<span>${price(r.p)}</span>${S.favs[r.id] ? '<b class="fs">★</b>' : ''}</div>`;
      const m = L.marker([r.lat, r.lng], {
        icon: L.divIcon({ className: 'pinw', html, iconSize: [0, 0] }),
        zIndexOffset: cls === 'cheap' || cls === 'best' ? 1000 : 0,
        title: `${title(r)} ${f3.format(r.p)} €${(o => (o ? ' · ' + o.txt : ''))(openInfo(r))}`,
      })
        .on('click', e => {
          L.DomEvent.stopPropagation(e);
          const pp = mapPins.find(q => q.r.id === r.id);
          if (pp?.cl && pp.cl.length > 1 && map.getZoom() < 16) {
            haptic();
            map.flyToBounds(L.latLngBounds(pp.cl.map(q => q.m.getLatLng())).pad(0.35), { maxZoom: 16, duration: 0.6 });
            return;
          }
          selPin(r.id);
        })
        .addTo(mapLayer);
      mapPins.push({ m, r, pri: cls === 'cheap' ? 0 : cls === 'best' ? 1 : S.favs[r.id] ? 2 : 3 });
    }
    declutter();
    if (mapSel && !st.rows.some(r => r.id === mapSel)) mapSel = null;
    if (!mapSel && !mapHide && st.rows.length) selPin((st.best || st.rows[0]).id, true);
    else if (mapSel) selPin(mapSel, true);
    else selPin(null, true);
  }

  // Überlappende Preisschilder werden zu kleinen Punkten – günstige und Favoriten haben Vorrang
  let mapPins = [],
    mapSel = null,
    mapDragged = false;
  function declutter() {
    if (!map || !mapPins.length) return;
    // Überlappende Pins werden zu einem Cluster: der günstigste bleibt sichtbar und zeigt die Anzahl
    const placed = [],
      W = 76,
      H = 30,
      clu = !st.routeOn && S.cluster !== false;
    for (const p of [...mapPins].sort(
      (a, b) => (b.r.id === mapSel) - (a.r.id === mapSel) || a.pri - b.pri || a.r.p - b.r.p
    )) {
      const el = p.m.getElement()?.firstElementChild;
      if (!el) continue;
      const pt = map.latLngToLayerPoint(p.m.getLatLng());
      // echte Breite messen (Logo + Preis), plus Platz für die Anzahl-Blase
      const bw = Math.max(W, (el.querySelector('.cln') ? el.offsetWidth - 26 : el.offsetWidth) + (clu ? 28 : 0)),
        bh = Math.max(H, el.offsetHeight || H);
      const box = [pt.x - bw / 2, pt.y - bh - 8, pt.x + bw / 2, pt.y - 8];
      const host =
        p.r.id === mapSel
          ? null
          : placed.find(
              q =>
                box[0] < q.b[2] + (clu ? 10 : 0) &&
                box[2] > q.b[0] - (clu ? 10 : 0) &&
                box[1] < q.b[3] + (clu ? 8 : 0) &&
                box[3] > q.b[1] - (clu ? 8 : 0)
            );
      p.cl = null;
      if (clu) {
        el.classList.remove('mini');
        el.classList.toggle('clh', !!host);
        if (host) host.p.cl = [...(host.p.cl || [host.p]), p];
      } else {
        el.classList.remove('clh');
        el.classList.toggle('mini', !!host);
      }
      p.m.setZIndexOffset(host ? -100 : p.pri < 2 ? 1000 : p.r.id === mapSel ? 2000 : 0);
      if (!host) placed.push({ b: box, p });
    }
    for (const q of placed) {
      const el = q.p.m.getElement()?.firstElementChild;
      if (!el) continue;
      let bd = el.querySelector('.cln');
      const n = q.p.cl ? q.p.cl.length : 0;
      if (n > 1) {
        if (!bd) {
          bd = document.createElement('b');
          bd.className = 'cln';
          el.appendChild(bd);
        }
        bd.textContent = n;
        el.classList.add('clu');
      } else {
        bd?.remove();
        el.classList.remove('clu');
      }
    }
  }
  let mapHide = false;
  function selPin(id, keep) {
    mapSel = id;
    document.querySelectorAll('#map .pin.sel').forEach(e => e.classList.remove('sel'));
    const c = $('mapCard'),
      list = st.rows,
      i = list.findIndex(x => x.id === id),
      r = list[i];
    $('mapShow').hidden = !!r || !list.length || S.tab !== 'map';
    if (!r) {
      c.hidden = true;
      mapSel = null;
      declutter();
      return;
    }
    if (id) mapHide = false;
    document.querySelector(`#map .pin[data-id="${CSS.escape(String(id))}"]`)?.classList.add('sel');
    const tag =
      st.best && r.id === st.best.id ? 'Bester Deal' : r.p === st.cheap ? 'Günstigste' : r.isRef ? 'Nächste' : '';
    c.innerHTML = `<div class="xhead"><span class="lbl">${tag ? tag + ' · ' : ''}${i + 1} von ${list.length}</span><span class="xnav"><span class="xcap"><button type="button" class="xpv" data-d="-1" aria-label="Vorherige" ${i === 0 ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><i aria-hidden="true"></i><button type="button" class="xpv" data-d="1" aria-label="Nächste" ${i === list.length - 1 ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></span><button type="button" class="xpv x" id="mcX" aria-label="Schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></span></div>
    ${xMain(r).replace('</b>', '<i class="xchev" aria-hidden="true">›</i></b>')}${xBot(r, xSave(r))}`;
    c.hidden = false;
    declutter();
    if (!keep) mapFocus(r);
  }
  // Ausgewählte Tankstelle in den freien Bereich zwischen Leiste oben und Karte unten schieben
  function mapFocus(r) {
    if (!map) return;
    const pt = map.latLngToContainerPoint([r.lat, r.lng]),
      mr = $('map').getBoundingClientRect();
    const y = mr.top + pt.y,
      x = mr.left + pt.x,
      top = 150,
      bot = $('mapCard').getBoundingClientRect().top - 40;
    const dy = y > bot ? y - (top + bot) / 2 : y < top ? y - (top + bot) / 2 : 0,
      dx = x < 30 || x > innerWidth - 30 ? x - innerWidth / 2 : 0;
    if (dx || dy) map.panBy([dx, dy], { animate: true });
  }
  function mapStep(d) {
    if (st.routeOn && st.route) return selRoute(Math.max(0, Math.min(st.route.list.length - 1, (st.rtSel || 0) + d)));
    const list = st.rows,
      i = list.findIndex(x => x.id === mapSel),
      k = Math.max(0, Math.min(list.length - 1, i + d));
    if (k !== i && list[k]) selPin(list[k].id);
  }

  /* ---------- Tanken auf der Strecke: auf der Karte ---------- */
  function showRouteMap() {
    if (!st.route) return;
    st.routeOn = true;
    mapKey = null;
    mapSel = null;
    st.rtSel = 0;
    closeSheet();
    setTimeout(() => {
      if (S.tab !== 'map') setTab('map');
      else renderMap();
    }, 280);
  }
  function renderRouteMap() {
    const R = st.route;
    $('mapShow').hidden = true;
    $('mapQ').hidden = true;
    if ($('mapLeg')) $('mapLeg').hidden = true;
    $('mapRadP').hidden = true;
    L.polyline(R.line, {
      color: '#fff',
      weight: 10,
      opacity: 0.9,
      lineCap: 'round',
      lineJoin: 'round',
      interactive: false,
    }).addTo(mapLayer);
    const pl = L.polyline(R.line, {
      color: '#007aff',
      weight: 5.5,
      opacity: 1,
      lineCap: 'round',
      lineJoin: 'round',
      interactive: false,
    }).addTo(mapLayer);
    // Reichweite auf der Strecke: ab hier wird's knapp
    if (R.R != null && R.R - 15 < R.total) {
      const lim = Math.max(0, R.R - 15),
        i = Math.round((lim / R.total) * (R.line.length - 1));
      L.polyline(R.line.slice(i), {
        color: '#ff9f0a',
        weight: 5.5,
        dashArray: '1 10',
        lineCap: 'round',
        interactive: false,
      }).addTo(mapLayer);
      const p = R.line[i];
      if (p)
        L.marker(p, {
          icon: L.divIcon({
            className: 'pinw',
            html: '<div class="rlab">Tank reicht bis hier</div>',
            iconSize: [0, 0],
          }),
          interactive: false,
          keyboard: false,
        }).addTo(mapLayer);
    }
    const A = R.line[0],
      Z = R.line[R.line.length - 1];
    L.marker(A, {
      icon: L.divIcon({ className: 'pinw', html: '<div class="rpt a"></div>', iconSize: [0, 0] }),
      interactive: false,
      keyboard: false,
    }).addTo(mapLayer);
    L.marker(Z, {
      icon: L.divIcon({
        className: 'pinw',
        html: `<div class="rpt z"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4m0 0h11l-2.5 4L17 12H6" fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg></div>`,
        iconSize: [0, 0],
      }),
      keyboard: false,
      title: R.dest.label,
    }).addTo(mapLayer);
    drawMe();
    R.list.forEach((c, i) => {
      const cls = i === 0 ? 'cheap' : R.bestReach && c === R.bestReach ? 'best' : '';
      const html = `<div class="pin ${cls} ${i === (st.rtSel ?? 0) ? 'sel' : ''}" data-id="${esc(c.id)}"><b class="rk">${i + 1}</b>${logo(title(c), 'xs')}<span>${price(c.p)}</span></div>`;
      const m = L.marker([c.lat, c.lng], {
        icon: L.divIcon({ className: 'pinw', html, iconSize: [0, 0] }),
        zIndexOffset: i === 0 ? 1000 : 0,
        title: `${title(c)} ${f3.format(c.p)} €`,
      })
        .on('click', e => {
          L.DomEvent.stopPropagation(e);
          selRoute(i);
        })
        .addTo(mapLayer);
      mapPins.push({ m, r: c, pri: i });
    });
    const fit = () =>
      map.fitBounds(pl.getBounds(), { paddingTopLeft: [24, 170], paddingBottomRight: [24, 330], animate: false });
    if (mapKey !== 'route') {
      mapKey = 'route';
      // direkt nach dem Schließen des Fensters ist die Karte kurz noch nicht voll hoch
      if (map.getSize().y < 400)
        setTimeout(() => {
          if (!st.routeOn) return;
          map.invalidateSize();
          fit();
          declutter();
        }, 450);
      else fit();
    }
    declutter();
    selRoute(st.rtSel ?? 0, true);
  }
  function selRoute(i, keep) {
    const R = st.route,
      c = R && R.list[i];
    if (!c) return;
    st.rtSel = i;
    mapSel = c.id;
    document.querySelectorAll('#map .pin.sel').forEach(e => e.classList.remove('sel'));
    document.querySelector(`#map .pin[data-id="${CSS.escape(String(c.id))}"]`)?.classList.add('sel');
    const n = R.list.length,
      out = R.R != null && c.rk > R.R - 15;
    const gm = `https://www.google.com/maps/dir/?api=1&origin=${R.o.lat},${R.o.lng}&destination=${R.dest.lat},${R.dest.lng}&waypoints=${c.lat},${c.lng}&travelmode=driving`;
    const tag =
      i === 0 ? 'Beste an der Strecke' : R.bestReach && c === R.bestReach ? 'Beste in Reichweite' : `Platz ${i + 1}`;
    const prog = Math.max(2, Math.min(98, (c.rk / R.total) * 100));
    const nav = (d, l, dis) =>
      `<button type="button" class="xpv" data-d="${d}" aria-label="${l}" ${dis ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'm14.5 6-6 6 6 6' : 'm9.5 6 6 6-6 6'}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    const card = $('mapCard');
    card.innerHTML = `<div class="xhead"><span class="lbl">${tag} · ${i + 1} von ${n}</span><span class="xnav"><span class="xcap">${nav(-1, 'Vorherige', i === 0)}<i aria-hidden="true"></i>${nav(1, 'Nächste', i === n - 1)}</span><button type="button" class="xpv x" id="mcX" aria-label="Schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></span></div>
    <div class="xmain">${logo(title(c), 'lg')}<div class="who"><b>${esc(tname(c))}${c.at ? ' · AT' : c.cz ? ' · CZ' : ''}</b><span>bei km ${f0.format(c.rk)} · ${c.det ? `+${f0.format(Math.round(c.mins))} Min Umweg` : 'direkt an der Strecke'}</span>${out ? '<span class="xoh no">Nicht mehr in Reichweite</span>' : ''}</div></div>
    <div class="rtbar" aria-hidden="true"><i style="width:${prog}%"></i><b style="left:${prog}%"></b><span>Start</span><span>${esc(R.dest.label)}</span></div>
    <div class="xbot"><div class="xl"><div class="xpr">${priceTag(c)}</div>${c.save > 0.005 ? `<span class="xsv">${isCap(c) ? (czOld() ? 'spart ca.' : 'spart mind.') : 'spart'} ${eur(c.save)}</span>` : `<span class="xsv bad">${eur(-c.save)} teurer</span>`}</div><div class="xbtns"><a class="xgo" href="${gm}" target="_blank" rel="noopener">Stopp${GOSVG}</a></div></div>`;
    card.hidden = false;
    declutter();
    if (!keep) mapFocus(c);
  }
  /* ---------- Live-Standort auf der Karte ---------- */
  let me = null,
    meMarker = null,
    meAcc = null,
    watchId = null,
    follow = false;
  function drawMe() {
    if (!map || !me || !window.L) return;
    const ll = [me.lat, me.lng];
    if (!meMarker) {
      meAcc = L.circle(ll, {
        radius: me.acc || 0,
        stroke: false,
        fillColor: '#007aff',
        fillOpacity: 0.12,
        interactive: false,
      }).addTo(map);
      meMarker = L.marker(ll, {
        icon: L.divIcon({ className: 'pinw', html: '<div class="me"></div>', iconSize: [0, 0] }),
        zIndexOffset: 5000,
        interactive: false,
        keyboard: false,
        title: 'Dein Standort',
      }).addTo(map);
    } else {
      meMarker.setLatLng(ll);
      meAcc.setLatLng(ll).setRadius(me.acc || 0);
    }
    if (follow) map.panTo(ll);
  }
  let watchHi = null,
    revAt = null,
    geoDenied = false;
  // Läuft, solange die App sichtbar ist. Auf der Karte genaues GPS, sonst stromsparend.
  function startWatch(userAsked) {
    if (!navigator.geolocation || document.visibilityState !== 'visible' || (!st.geoOk && !userAsked)) return;
    const hi = S.tab === 'map' || driveOn;
    if (watchId != null && watchHi === hi) return;
    stopWatch();
    watchHi = hi;
    watchId = navigator.geolocation.watchPosition(
      p => {
        const pm = me;
        me = {
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          acc: Math.min(p.coords.accuracy || 0, 2000),
          hd: p.coords.heading,
          spd: p.coords.speed,
        };
        if (pm) {
          if (hav(pm.lat, pm.lng, me.lat, me.lng) > 0.04) {
            me.hd2 = bearing(pm.lat, pm.lng, me.lat, me.lng);
            me.hd2t = Date.now();
          } else {
            me.hd2 = pm.hd2;
            me.hd2t = pm.hd2t;
          }
        }
        st.geoOk = true;
        if (!S.gpsAt || Date.now() - S.gpsAt > 60e3) {
          S.gpsAt = Date.now();
          save();
        }
        if (follow === 'once') {
          follow = false;
          map?.flyTo([me.lat, me.lng], Math.max(map.getZoom(), 15));
        }
        drawMe();
        moved();
        if (driveOn) {
          dsTick(p);
          renderDrive();
        }
      },
      e => {
        if (e.code === 1 && !geoDenied) {
          geoDenied = true;
          toast('Kein Standortzugriff – bitte in den iPhone-Einstellungen erlauben');
        }
      },
      { enableHighAccuracy: hi, maximumAge: hi ? 5000 : 30000, timeout: 30000 }
    );
    renderLoc();
  }
  function stopWatch() {
    if (watchId != null) {
      navigator.geolocation.clearWatch(watchId);
      watchId = null;
    }
    renderLoc();
  }
  // Unterwegs: Entfernungen sofort neu, Preise neu laden ab 2 km Strecke (höchstens alle 2 Minuten)
  function moved() {
    if (!me || !S.pos || !S.pos.gps || st.locating) return;
    if ((me.acc || 0) > 1500) return;
    const d = hav(S.pos.lat, S.pos.lng, me.lat, me.lng);
    if (d >= 0.25) {
      if (levelNow() != null && d < 20) {
        S.level.v = Math.max(0, S.level.v - (d * S.factor * S.cons) / 100 / S.tank);
      }
      S.pos.lat = me.lat;
      S.pos.lng = me.lng;
      save();
      for (const x of [...st.stations, ...(st.atAll || [])]) x.dist = hav(S.pos.lat, S.pos.lng, x.lat, x.lng);
    }
    if (!revAt || (hav(revAt.lat, revAt.lng, S.pos.lat, S.pos.lng) > 1 && Date.now() - revAt.t > 30e3)) {
      revAt = { lat: S.pos.lat, lng: S.pos.lng, t: Date.now() };
      reverse(S.pos);
    }
    const lf = st.lastFetch;
    const far = st.demo
      ? !st.demoAt || hav(st.demoAt.lat, st.demoAt.lng, me.lat, me.lng) > 2
      : !lf || hav(lf.lat, lf.lng, S.pos.lat, S.pos.lng) > 2;
    if (far && !st.loading && (st.demo || !lf || Date.now() - lf.t > 2 * 60e3)) {
      st.fetchKey = '';
      st.lastFetch = null;
      loadStations();
      return;
    }
    if (d >= 0.25) {
      st.fetchKey = `${S.pos.lat.toFixed(4)},${S.pos.lng.toFixed(4)}|${apiKey()}`;
      compute();
      render();
    }
  }

  /* ---------- Ereignisse ---------- */
  const segClick = (el, key, cast = v => v) =>
    el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      S[key] = cast(b.dataset.v);
      save();
      compute();
      render();
    });
  segClick($('fuelSeg'), 'fuel');
  segClick($('sortSeg'), 'sort');
  $('ctyRow').addEventListener('click', e => {
    const b = e.target.closest('#ctySeg button');
    if (!b) return;
    S.ctry = b.dataset.v;
    st.shown = 4;
    save();
    render();
  });
  segClick($('spanSeg'), 'span', Number);

  $('rad').addEventListener('input', e => {
    S.rad = +e.target.value;
    save();
    st.shown = 4;
    compute();
    render();
  });
  $('rad').addEventListener('change', () => loadStations());
  $('radChip').addEventListener('click', () => {
    const o = $('radP').hidden;
    $('radP').hidden = !o;
    $('radChip').setAttribute('aria-expanded', o);
  });
  $('open').addEventListener('change', e => {
    S.open = e.target.checked;
    save();
    compute();
    render();
  });
  $('h24').addEventListener('change', e => {
    S.h24 = e.target.checked;
    save();
    compute();
    render();
    if (S.h24) {
      load24();
      if (!st.rows.length) toast('Suche Tankstellen, die rund um die Uhr offen sind …');
    }
  });
  $('btnLoc').addEventListener('click', () => locate());
  $('btnDrive').addEventListener('click', openDrive);
  $('btnBrands').addEventListener('click', showBrands);
  $('lvl').addEventListener('click', e => {
    if (e.target.closest('#btnRoute')) return showRoute();
    if (e.target.closest('#lvCar')) {
      useCar((S.carI + 1) % S.cars.length);
      save();
      haptic();
      compute();
      render();
      toast(`${carName()} ausgewählt`);
      return;
    }
    const b = e.target.closest('#lvlSeg button');
    if (b) setLevel(+b.dataset.v);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && driveOn) closeDrive();
  });
  let dSw = null;
  $('drive').addEventListener('pointerdown', e => {
    $('drive')._touch = Date.now();
    dSw =
      e.target.closest('#dCard') && !e.target.closest('.seg') ? { x: e.clientX, y: e.clientY, t: Date.now() } : null;
  });
  $('drive').addEventListener('pointerup', e => {
    if (!dSw) return;
    const dx = e.clientX - dSw.x,
      dy = e.clientY - dSw.y;
    dSw = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      $('drive')._swiped = Date.now();
      driveStep(dx < 0 ? 1 : -1);
    }
  });
  function driveStep(d) {
    const { top } = driveList();
    if (!top.length) return;
    const i = Math.max(
        0,
        top.findIndex(r => r.id === dSel)
      ),
      k = Math.max(0, Math.min(top.length - 1, i + d));
    if (k === i) return;
    dSel = top[k].id;
    dFollow = true;
    $('dRe').hidden = true;
    dFit = '';
    $('drive')._touch = 0;
    renderDrive();
    const c = $('dCard')?.querySelector('.dmain');
    if (c && motionOK()) {
      c.style.setProperty('--dx', (d > 0 ? 40 : -40) + 'px');
      c.classList.remove('dsw');
      void c.offsetWidth;
      c.classList.add('dsw');
    }
  }
  $('drive').addEventListener('click', e => {
    if (Date.now() - ($('drive')._swiped || 0) < 400 && e.target.closest('#dCard')) {
      e.preventDefault();
      return;
    }
    if (e.target.closest('#driveX')) return closeDrive();
    const f = e.target.closest('#dFuel button');
    if (f) {
      $('drive')._touch = 0;
      S.fuel = f.dataset.v;
      save();
      compute();
      render();
      return;
    }
    const o = e.target.closest('#dSort button');
    if (o) {
      $('drive')._touch = 0;
      S.driveSort = o.dataset.v;
      dSel = null;
      dFit = '';
      save();
      renderDrive();
      return;
    }
    const pv = e.target.closest('.dpv');
    if (pv) {
      driveStep(+pv.dataset.d);
      return;
    }
    if (e.target.closest('#dRe')) {
      dFollow = true;
      dFit = '';
      $('dRe').hidden = true;
      $('drive')._touch = 0;
      renderDrive();
    }
  });

  /* ---------- Auswahl-Schalter: gedrückt halten und ziehen / drüberwischen ----------
     Mit Blase (.th): Blase greifen und schieben. Ohne Blase oder von einem anderen Feld aus: einfach drüberwischen.
     In beiden Fällen wechselt die Auswahl schon während des Ziehens – nach der Fingerposition, Feld für Feld. */
  const segBtns = d => {
    if (!d.seg.isConnected && d.seg.id) {
      const s2 = document.getElementById(d.seg.id);
      if (s2) {
        d.seg = s2;
        d.th = d.th && s2.querySelector(':scope > .th');
      }
    }
    return (d.btns = [...d.seg.querySelectorAll(':scope > button')]);
  };
  const segAt = (btns, x) => {
    let best = 0,
      bd = Infinity;
    btns.forEach((b, i) => {
      const q = b.getBoundingClientRect(),
        dd = x < q.left ? q.left - x : x > q.right ? x - q.right : 0;
      if (dd < bd) {
        bd = dd;
        best = i;
      }
    });
    return best;
  };
  const segLiveOK = d => !d.seg.matches('#langSeg') && !d.seg.closest('#drive');
  function segPick(d, i) {
    if (i === d.live) return;
    d.live = i;
    if (!segLiveOK(d)) return;
    segDrag = null;
    try {
      d.btns[i]?.click();
      if (renderLater) {
        renderLater = false;
        render();
      }
    } finally {
      segDrag = d;
    }
    segBtns(d);
  }
  document.addEventListener('pointerdown', e => {
    if (e.button > 0 || segDrag) return;
    const seg = e.target.closest('.seg, .tabs, .htabs');
    if (!seg) return;
    const th = seg.querySelector(':scope > .th'),
      btns = [...seg.querySelectorAll(':scope > button')];
    if (btns.length < 2) return;
    const cur = btns.findIndex(
        b => b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-selected') === 'true'
      ),
      hit = segAt(btns, e.clientX);
    const base = { seg, btns, x0: e.clientX, y0: e.clientY, i0: cur, live: cur, moved: false, id: e.pointerId };
    if (!th || cur < 0 || hit !== cur) {
      // Drüberwischen: erst ab einer klaren Seitwärtsbewegung, ein normaler Tipp bleibt ein Tipp
      segDrag = { ...base, th: null, scrub: true };
      return;
    }
    const w = th.getBoundingClientRect().width;
    segDrag = { ...base, th, px: cur * w, w };
    try {
      seg.setPointerCapture(e.pointerId);
    } catch {}
    th.classList.add('lift');
    th.style.transition = 'transform .22s cubic-bezier(.3,1.4,.5,1), background .2s, box-shadow .2s';
    th.style.transform = `translateX(${cur * w}px) scale(1.08, 1.14)`;
  });
  // iOS: Seite nicht scrollen lassen, solange gezogen wird
  document.addEventListener(
    'touchmove',
    e => {
      if (segDrag && segDrag.moved) e.preventDefault();
    },
    { passive: false }
  );
  document.addEventListener('pointermove', e => {
    const d = segDrag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x0,
      dy = e.clientY - d.y0;
    if (d.scrub && !d.moved) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        segDrag = null; // senkrecht: der Nutzer will scrollen
        return;
      }
      if (Math.abs(dx) < 8) return;
      try {
        d.seg.setPointerCapture(e.pointerId);
      } catch {}
    }
    if (!d.moved && Math.abs(dx) < 4) return;
    d.moved = true;
    d.lx = e.clientX;
    const btns = segBtns(d),
      near = segAt(btns, e.clientX);
    if (d.th) {
      const max = (btns.length - 1) * d.w;
      let px = d.i0 * d.w + dx;
      // am Rand leicht gummiartig nachgeben
      if (px < 0) px = -Math.sqrt(-px) * 2;
      else if (px > max) px = max + Math.sqrt(px - max) * 2;
      d.px = px;
      // leicht in Zugrichtung strecken, je schneller desto mehr (geglättet)
      const now = performance.now(),
        v = (e.clientX - (d.vx ?? e.clientX)) / Math.max(8, now - (d.lt ?? now));
      d.vx = e.clientX;
      d.lt = now;
      d.v = (d.v || 0) * 0.7 + v * 0.3;
      const k = Math.min(0.1, Math.abs(d.v) * 0.08);
      d.th.style.transition = 'background .2s, box-shadow .2s';
      d.th.style.transform = `translateX(${px}px) scale(${1.08 + k}, ${1.14 - k / 2})`;
      btns.forEach((b, i) => b.classList.toggle('hov', i === near));
    }
    segPick(d, near);
  });
  const segEnd = e => {
    const d = segDrag;
    if (!d || (e.pointerId != null && e.pointerId !== d.id)) return;
    segDrag = null;
    const btns = segBtns(d);
    btns.forEach(b => b.classList.remove('hov'));
    if (d.moved) segNoClick = Date.now();
    const i = d.moved && e.type !== 'pointercancel' ? segAt(btns, d.lx ?? e.clientX) : d.live;
    // Sprache & Co.: erst beim Loslassen umschalten
    if (d.moved && i !== d.i0 && (!segLiveOK(d) || i !== d.live)) {
      d.live = i;
      btns[i]?.click();
    }
    if (d.th) {
      // vom Loslass-Punkt aus weich einrasten – auch wenn die Leiste dabei neu gezeichnet wurde
      const th2 = d.seg.querySelector(':scope > .th');
      if (th2 && th2 !== d.th) {
        th2.style.transition = 'none';
        th2.style.transform = `translateX(${d.px}px)`;
        th2.getBoundingClientRect();
      }
      for (const t of new Set([d.th, th2])) {
        if (!t) continue;
        t.classList.remove('lift');
        t.style.transition = '';
        t.style.transform = '';
      }
    }
    if (renderLater) {
      renderLater = false;
      setTimeout(render, d.moved ? 0 : 450);
    }
  };
  document.addEventListener('pointerup', segEnd);
  document.addEventListener('pointercancel', segEnd);
  // Nach dem Ziehen keinen zusätzlichen Tipp auslösen
  document.addEventListener(
    'click',
    e => {
      if (Date.now() - segNoClick < 350 && e.isTrusted && e.target.closest('.seg, .tabs, .htabs')) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true
  );
  // Suche klappt oben auf, wenn man auf die Standort-Zeile tippt (oder die App das Suchfeld öffnet)
  $('q').addEventListener('focus', () => {
    document.documentElement.classList.add('srch');
    stkVis();
    showSugg(true);
  });
  // Auf der Startseite bleibt die Suche offen, bis man daneben tippt oder einen Ort wählt –
  // das iPhone nimmt dem Feld den Fokus manchmal gleich wieder weg (z. B. wenn die Tastatur nicht aufgeht)
  const srchOn = () =>
    document.documentElement.classList.contains('srch') && !document.body.classList.contains('mapmode');
  function closeSearch() {
    document.documentElement.classList.remove('srch');
    showSugg(false);
    if (document.activeElement === $('q')) $('q').blur();
    stkVis();
  }
  $('q').addEventListener('blur', () =>
    setTimeout(() => {
      if (srchOn()) return;
      showSugg(false);
      if (document.activeElement !== $('q')) document.documentElement.classList.remove('srch');
      stkVis();
    }, 250)
  );
  // Auf der Standort-Zeile liegt ein unsichtbares Eingabefeld: der Finger tippt direkt hinein,
  // dadurch geht auf dem iPhone sicher die Tastatur auf – danach wandert der Fokus ins Suchfeld
  function openSearch() {
    if (srchOn()) return;
    haptic();
    document.documentElement.classList.add('srch');
    showSugg(true);
    $('q').focus();
    stkVis();
  }
  $('locTap').addEventListener('focus', () => {
    openSearch();
    $('q').focus();
    setTimeout(() => document.activeElement === $('locTap') && $('q').focus(), 60);
  });
  $('locLine').addEventListener('click', openSearch);
  $('locLine').addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openSearch();
    }
  });
  $('srchX').addEventListener('click', () => {
    $('q').value = '';
    closeSearch();
  });
  // Tippen auf den abgedunkelten Hintergrund schließt die Suche
  document.querySelector('.sticky').addEventListener('click', e => {
    if (srchOn() && !e.target.closest('form, .sugg')) closeSearch();
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && srchOn()) closeSearch();
  });
  $('sugg').addEventListener('mousedown', e => e.preventDefault());
  $('sugg').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.s) {
      S.places = { ...(S.places || {}), [b.dataset.s]: { lat: S.pos.lat, lng: S.pos.lng, label: S.pos.label } };
      save();
      renderSugg();
      toast(`Als ${b.dataset.s === 'home' ? 'Zuhause' : 'Arbeit'} gespeichert`);
      return;
    }
    const g = b.dataset.g;
    closeSearch();
    if (g === 'gps') return locate();
    if (g === 'route') return showRoute();
    if (g === 'cost') return showCost();
    const p = g[0] === 'r' ? (S.recent || [])[+g.slice(1)] : (S.places || {})[g];
    if (p) goPlace(p, g[0] !== 'r' ? false : true);
  });
  $('btnRef').addEventListener('click', refreshNow);
  $('btnSet').addEventListener('click', showSettings);
  $('ftSrc').addEventListener('click', e => {
    e.preventDefault();
    showSources();
  });
  $('searchForm').addEventListener('submit', e => {
    e.preventDefault();
    search($('q').value);
  });
  $('more').addEventListener('click', () => {
    const all = st.shown < st.rows.length;
    st.shown = all ? st.rows.length : 4;
    render();
    if (all && motionOK() && document.body.animate) fadeKids([...$('list').children].slice(4), 0);
    if (!all) $('list').scrollIntoView({ block: 'nearest', behavior: S.calm ? 'auto' : 'smooth' });
  });
  $('list').addEventListener('click', e => {
    const b = e.target.closest('.st');
    if (b) showDetail(b.dataset.id);
  });
  $('favs').addEventListener('click', e => {
    const b = e.target.closest('.fav');
    if (!b) return;
    if (b.dataset.missing) {
      showMissingFav(b.dataset.id);
      return;
    }
    showDetail(b.dataset.id);
  });
  $('hero').addEventListener('click', e => {
    const hs = e.target.closest('[data-hshare]');
    if (hs) {
      haptic();
      const r = findRow(hs.dataset.hshare);
      if (r) share(r);
      return;
    }
    const ha = e.target.closest('[data-hact]')?.dataset.hact;
    if (ha) {
      if (ha === 'retry') return refreshNow();
      if (ha.startsWith('rad')) {
        S.rad = +ha.slice(3);
        $('rad').value = S.rad;
      } else if (ha === 'amen') S.amen = [];
      else if (ha === 'h24') S.h24 = false;
      else if (ha === 'open') S.open = false;
      if ($('h24')) $('h24').checked = !!S.h24;
      if ($('open')) $('open').checked = S.open !== false;
      save();
      st.shown = 4;
      compute();
      render();
      if (ha.startsWith('rad')) loadStations();
      return;
    }
    if (e.target.closest('a, .htabs')) return;
    const sl = e.target.closest('.hsl');
    const id = sl?.dataset.id || $('hero').dataset.id;
    if (id && st.rows.length) showDetail(id);
  });
  $('hero').addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && $('hero').dataset.id && st.rows.length) {
      e.preventDefault();
      showDetail($('hero').dataset.id);
    }
  });
  $('banner').addEventListener('click', e => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'retry') refreshNow();
    else if (a === 'search') $('q').focus();
  });
  $('scrim').addEventListener('click', closeSheet);
  $('sheetX').addEventListener('click', closeSheet);
  $('tip').addEventListener('click', e => {
    if (e.target.closest('#tipCal')) {
      haptic();
      calRemind();
      return;
    }
    if (!e.target.closest('#tipT')) return;
    const el = $('tip'),
      open = !S.tipOpen;
    S.tipOpen = open;
    save();
    if (!motionOK() || !el.animate) return renderTip();
    const h0 = el.offsetHeight;
    if (open) {
      renderTip();
      grow(el, h0, el.offsetHeight, 560, 'cubic-bezier(0.22, 1, 0.36, 1)');
      fadeKids([...el.children].slice(1), 120, 60, 460);
      el.querySelector('.tchev')?.animate(
        [{ transform: 'rotate(45deg)' }, { transform: 'rotate(-135deg) translate(-2px, -2px)' }],
        { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
    } else {
      el.classList.add('shut');
      const h1 = el.offsetHeight;
      el.classList.remove('shut');
      [...el.children].slice(1).forEach(c =>
        c.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-4px)' }], {
          duration: 240,
          easing: 'ease-in',
          fill: 'forwards',
        })
      );
      el.querySelector('.tchev')?.animate(
        [{ transform: 'rotate(-135deg) translate(-2px, -2px)' }, { transform: 'rotate(45deg)' }],
        { duration: 460, easing: EASE, fill: 'forwards' }
      );
      grow(el, h0, h1, 460, 'cubic-bezier(0.4, 0, 0.2, 1)').onfinish = () => renderTip();
    }
  });
  // Auf- und Zuklappen von <details>: Höhe gleitet, Inhalt blendet weich ein
  document.addEventListener('click', e => {
    const sm = e.target.closest('details > summary');
    if (!sm || !motionOK() || !document.body.animate) return;
    const d = sm.parentElement;
    e.preventDefault();
    if (d._anim) return;
    const h0 = d.offsetHeight;
    if (!d.open) {
      d.open = true;
      d._anim = grow(d, h0, d.offsetHeight);
      fadeKids([...d.children].filter(c => c !== sm));
    } else {
      d.open = false;
      const h1 = d.offsetHeight;
      d.open = true;
      [...d.children]
        .filter(c => c !== sm)
        .forEach(c => c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }));
      d._anim = grow(d, h0, h1, 280);
      d._anim.onfinish = () => {
        d.open = false;
        [...d.children].forEach(c => c.getAnimations().forEach(a => a.cancel()));
        d.style.overflow = '';
        d._anim = null;
      };
      return;
    }
    d._anim.addEventListener('finish', () => (d._anim = null));
  });
  $('sheetBack').addEventListener('click', () => {
    if (sheet.dataset.mode !== 'settings' && sheet.dataset.back) {
      const b = sheet.dataset.back;
      delete sheet.dataset.back;
      if (b === 'fills') showFills();
      else showSettings(b);
      return;
    }
    $('sheetBody').querySelector('.spg:not([hidden]) .sback')?.click();
  });
  sheet.addEventListener(
    'scroll',
    () => {
      if (sheet.dataset.mode === 'settings') $('grab').classList.toggle('ttl', sheet.scrollTop > 46);
    },
    { passive: true }
  );
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && sheet.classList.contains('on')) closeSheet();
  });

  $('greet').addEventListener('click', e => {
    if (e.target.closest('[data-tipn]')) {
      tipNext();
      haptic();
      renderGreet();
    }
  });
  $('quick').addEventListener('click', e => {
    const d = e.target.closest('[data-remok]');
    if (d) {
      remDone(d.dataset.remok);
      renderQuick();
    }
    const hx = e.target.closest('[data-holx]');
    // Ferien-Hinweis weggetippt: dieser Anlass kommt nicht wieder
    if (hx) {
      S.holX = [...(S.holX || []).slice(-20), hx.dataset.holx];
      save();
      haptic();
      renderQuick();
    }
  });
  loadFer();
  $('tFav').addEventListener('click', e => {
    const sb = e.target.closest('#favFuel button');
    if (sb) {
      S.fuel = sb.dataset.v;
      save();
      compute();
      render();
      return;
    }
    const so = e.target.closest('#favSort button');
    if (so) {
      S.favSort = so.dataset.v;
      save();
      renderFavPage();
      return;
    }
    if (e.target.closest('#favEdit')) {
      st.favEdit = !st.favEdit;
      renderFavPage();
      return;
    }
    const rm = e.target.closest('[data-rm]');
    if (rm) {
      const f = S.favs[rm.dataset.rm];
      delete S.favs[rm.dataset.rm];
      save();
      if (!Object.keys(S.favs).length) st.favEdit = false;
      render();
      toast(`${f ? title(f) : 'Favorit'} entfernt`);
      return;
    }
    if (st.favEdit) return;
    if (e.target.closest('.fhero a')) return;
    const fr = e.target.closest('.frr');
    if (fr) {
      showDetail(fr.dataset.id);
      return;
    }
    const h = e.target.closest('.fhero');
    if (h) {
      showDetail(h.dataset.id);
      return;
    }
    const b = e.target.closest('.st');
    if (!b) return;
    if (b.dataset.missing) showMissingFav(b.dataset.id);
    else showDetail(b.dataset.id);
  });
  let mcSw = null;
  $('mapCard').addEventListener('pointerdown', e => {
    mcSw = e.target.closest('.xgo, .xdet, .xpv') ? null : { x: e.clientX, y: e.clientY };
  });
  $('mapCard').addEventListener('pointerup', e => {
    if (!mcSw) return;
    const dx = e.clientX - mcSw.x,
      dy = e.clientY - mcSw.y;
    mcSw = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      $('mapCard')._sw = Date.now();
      mapStep(dx < 0 ? 1 : -1);
    }
  });
  $('mapCard').addEventListener('click', e => {
    if (Date.now() - ($('mapCard')._sw || 0) < 400) {
      e.preventDefault();
      return;
    }
    if (e.target.closest('#mcX')) {
      mapHide = true;
      if (st.routeOn) {
        $('mapCard').hidden = true;
        mapSel = null;
        declutter();
        return;
      }
      selPin(null);
      return;
    }
    const pv = e.target.closest('.xpv[data-d]');
    if (pv) {
      mapStep(+pv.dataset.d);
      return;
    }
    if (e.target.closest('#mcD')) {
      showDetail(mapSel);
      return;
    }
    if (st.routeOn) return;
    if (!e.target.closest('a') && mapSel) showDetail(mapSel);
  });
  $('mapShow').addEventListener('click', () => {
    mapHide = false;
    if (st.rows.length) selPin((st.best || st.rows[0]).id);
  });
  $('mapBar').addEventListener('click', e => {
    const f = e.target.closest('#mapFuel button');
    if (f) {
      S.fuel = f.dataset.v;
      save();
      compute();
      render();
      return;
    }
    if (e.target.closest('#mapRadB')) $('mapRadP').hidden = !$('mapRadP').hidden;
    if (e.target.closest('#mapRtB, #mapRtE')) {
      st.rtM = true;
      showRoute(st.routeOn && st.route ? { label: st.route.dest.label } : undefined);
    }
    if (e.target.closest('#mapRtX')) {
      st.routeOn = false;
      mapKey = null;
      mapSel = null;
      renderMap();
    }
  });
  $('mapRad').addEventListener('input', e => {
    $('rad').value = e.target.value;
    $('rad').dispatchEvent(new Event('input'));
  });
  $('mapRad').addEventListener('change', () => {
    $('rad').dispatchEvent(new Event('change'));
    setTimeout(() => {
      $('mapRadP').hidden = true;
    }, 600);
  });
  $('mapQ').addEventListener('click', () => {
    if (!map) return;
    const c = map.getCenter();
    $('mapQ').hidden = true;
    selPin(null);
    follow = false;
    goPlace({ lat: c.lat, lng: c.lng, label: 'Kartenausschnitt' });
    reverse(S.pos);
  });
  $('mapLoc').addEventListener('click', () => {
    startWatch(true);
    if (!me) {
      follow = 'once';
      toast('Standort wird gesucht …');
      return;
    }
    const near = map && map.getCenter().distanceTo([me.lat, me.lng]) < 30;
    follow = near ? !follow : true;
    $('mapLoc').classList.toggle('on', !!follow);
    map?.flyTo([me.lat, me.lng], Math.max(map.getZoom(), 15));
    if (near) toast(follow ? 'Karte folgt dir' : 'Folgen aus');
  });
  $('tabs').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) setTab(b.dataset.v);
  });
  /* Sheet nach unten wegwischen (überall, wenn oben angekommen) und in den Einstellungen nach rechts zurückwischen */
  let sd = null;
  sheet.addEventListener(
    'touchstart',
    e => {
      const t = e.touches[0];
      sd =
        e.touches.length > 1 || e.target.closest('.seg, input, textarea, select, .nodrag, .leaflet-container')
          ? null
          : { x: t.clientX, y: t.clientY, t: Date.now(), mode: null, grab: !!e.target.closest('#grab') };
    },
    { passive: true }
  );
  sheet.addEventListener(
    'touchmove',
    e => {
      if (!sd) return;
      const t = e.touches[0],
        dx = t.clientX - sd.x,
        dy = t.clientY - sd.y;
      if (!sd.mode) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        const pg = sheet.querySelector('.spg:not([hidden])');
        sd.mode =
          Math.abs(dy) > Math.abs(dx)
            ? (dy > 0 || sd.grab) && (sd.grab || sheet.scrollTop <= 0)
              ? 'v'
              : 'no'
            : dx > 0 && pg && pg.dataset.pg !== 'main'
              ? 'h'
              : 'no';
        sd.pg = pg;
        sheet.style.transition = 'none';
        $('scrim').style.transition = 'none';
      }
      if (sd.mode === 'v') {
        e.preventDefault();
        const d = dy > 0 ? dy : dy / 4,
          k = Math.min(1, Math.max(0, d) / 450);
        sheet.style.transform = `translateY(${d}px)`;
        $('scrim').style.opacity = String(1 - k * 0.9);
        document.body.classList.add('sheetdrag');
        document.body.style.setProperty('--bs', String(0.955 + 0.045 * k));
      } else if (sd.mode === 'h') {
        e.preventDefault();
        const d = Math.max(0, dx);
        sd.pg.style.transform = `translateX(${d}px)`;
        sd.pg.style.opacity = String(1 - Math.min(0.6, d / 400));
      }
    },
    { passive: false }
  );
  const sheetEnd = e => {
    if (!sd) return;
    const t = e.changedTouches[0],
      dx = t.clientX - sd.x,
      dy = t.clientY - sd.y,
      v = dy / Math.max(1, Date.now() - sd.t);
    sheet.style.transition = '';
    $('scrim').style.transition = '';
    $('scrim').style.opacity = '';
    document.body.classList.remove('sheetdrag');
    document.body.style.removeProperty('--bs');
    if (sd.mode === 'v') {
      if (dy > 130 || (dy > 40 && v > 0.45)) closeSheet();
      else sheet.style.transform = '';
    } else if (sd.mode === 'h') {
      const pg = sd.pg;
      pg.style.transition = 'transform .4s cubic-bezier(.32,.72,0,1), opacity .4s';
      if (dx > 90 || (dx > 40 && dx / Math.max(1, Date.now() - sd.t) > 0.45)) pg.querySelector('.sback')?.click();
      pg.style.transform = '';
      pg.style.opacity = '';
      setTimeout(() => {
        pg.style.transition = '';
      }, 420);
    }
    sd = null;
  };
  sheet.addEventListener('touchend', sheetEnd);
  sheet.addEventListener('touchcancel', sheetEnd);

  /* Beim Zurückkehren und alle 10 Minuten neu laden; Tipp jede Minute aktualisieren */
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') {
      stopWatch();
      hiddenAt = Date.now();
      return;
    }
    if (driveOn) {
      keepAwake();
      startWatch(true);
    }
    renderTip();
    const away = hiddenAt ? Date.now() - hiddenAt : 0;
    hiddenAt = 0;
    // Nur nachfragen, wenn iOS den Standort in dieser Sitzung schon freigegeben hat – sonst kein Extra-Fenster
    // Zurück in der App: so oft neu laden, wie in den Einstellungen gewählt (iOS hält die App im Hintergrund an)
    const m = S.refMin ?? 10,
      old = !!(m && st.at && Date.now() - st.at > m * 60e3);
    if (st.geoOk && S.locMode !== 'tap' && (S.pos?.gps || away > 30 * 60e3)) {
      if (old) st.forceNext = true;
      locate(true);
    } else if (old) loadStations(true);
  });
  addEventListener('offline', () => {
    toast('Offline – du siehst die zuletzt geladenen Preise');
    render();
  });
  addEventListener('online', () => {
    render();
    if (S.pos && (st.err || !st.at || Date.now() - st.at > 60e3)) {
      st.lastTry = 0;
      loadStations(true);
    }
  });
  setInterval(() => {
    const m = S.refMin ?? 10;
    if (
      m &&
      document.visibilityState === 'visible' &&
      apiKey() &&
      S.pos &&
      st.at &&
      !st.loading &&
      Date.now() - st.at > m * 60 * 1000 &&
      sheet.dataset.mode !== 'setup'
    )
      loadStations(true);
  }, 20 * 1000);
  setInterval(() => {
    if (document.visibilityState === 'visible') {
      renderTip();
      moved();
    }
  }, 60 * 1000);

  /* ---------- Neue Version erkennen ---------- */
  let updOffered = false;
  async function checkUpdate(manual) {
    if (updOffered || !/^https?:/.test(location.protocol)) {
      if (manual && updOffered) {
        closeSheet();
        document.querySelector('.banner.upd')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
      return;
    }
    try {
      // Die Versionsnummer steht in app.js
      const t = await fetch('app.js?v=' + Date.now(), { cache: 'no-store' }).then(r => (r.ok ? r.text() : ''));
      const v = (t.match(/const APP_VERSION = '([^']+)'/) || [])[1];
      if (v && v !== APP_VERSION) {
        updOffered = true;
        const b = document.createElement('div');
        b.className = 'banner g upd';
        b.setAttribute('role', 'button');
        b.tabIndex = 0;
        b.innerHTML =
          '<i class="updi" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/></svg></i><div class="updt"><b>Update bereit</b><p>Neue Version von Tankradar</p></div><span class="updb"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg><span>Laden</span></span>';
        const go = async () => {
          if (b.classList.contains('busy')) return;
          b.classList.add('busy');
          b.querySelector('.updb span').textContent = 'Lädt …';
          // Neue Version holen, kurz warten bis sie übernimmt, dann die Seite frisch öffnen (ohne weißen Bildschirm)
          try {
            const sw = navigator.serviceWorker,
              r = await sw?.getRegistration();
            if (r)
              await Promise.race([
                new Promise(ok => {
                  sw.addEventListener('controllerchange', ok, { once: true });
                  r.update().catch(ok);
                }),
                new Promise(ok => setTimeout(ok, 2500)),
              ]);
          } catch {}
          location.replace(location.pathname + '?u=' + Date.now());
        };
        b.addEventListener('click', go);
        b.addEventListener('keydown', e => (e.key === 'Enter' || e.key === ' ') && go());
        $('banner').before(b);
        if (manual) {
          closeSheet();
          setTimeout(() => b.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350);
        }
      } else if (manual)
        toast(v ? 'Du hast schon die neueste Version' : 'Gerade keine Verbindung – versuch es gleich noch mal');
    } catch {
      if (manual) toast('Gerade keine Verbindung – versuch es gleich noch mal');
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkUpdate();
  });
  setTimeout(checkUpdate, 4000);

  /* ---------- Start ---------- */
  // Letzte Preise sofort zeigen, während frisch geladen wird
  {
    const last = load('tankradar-last', null);
    if (
      apiKey() &&
      S.pos &&
      last &&
      Array.isArray(last.stations) &&
      hav(last.lat, last.lng, S.pos.lat, S.pos.lng) < 1 &&
      Date.now() - last.at < 12 * H
    ) {
      st.stations = last.stations;
      st.at = new Date(last.at);
      compute();
      // Gerade erst geladen (z. B. Neustart nach Sprachwechsel)? Dann nicht sofort wieder bei Tankerkönig fragen.
      if (Date.now() - last.at < 3 * 60e3 && last.rad) {
        st.fetchedRad = last.rad;
        st.lastFetch = { t: last.at, lat: last.lat, lng: last.lng, key: apiKey() };
        setTimeout(
          () =>
            loadFavPrices()
              .then(() => {
                compute();
                render();
              })
              .catch(() => {}),
          1500
        );
      }
    }
  }
  applyHomeOrder();
  {
    const qt = new URLSearchParams(location.search).get('tab');
    setTab(TABS.includes(qt) ? qt : S.startTab && S.startTab !== 'last' ? S.startTab : S.tab, false);
  }
  if (S.pos) {
    if (st.stations.length) render();
    setTimeout(() => {
      if (st.locating && S.pos) loadStations();
    }, 6000);
  }
  if (S.pos && !navigator.geolocation) loadStations();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost'))
    navigator.serviceWorker.register('sw.js').catch(() => {});
  // Erster Start: erst kurz erklären, dann nach dem Standort fragen
  if (!S.onb) {
    render();
    showWelcome();
  } else startLoc();
  setTimeout(() => {
    const sp = $('splash');
    if (!sp) return;
    sp.classList.add('out');
    setTimeout(() => sp.remove(), 600);
  }, 950);
  if (S.onb && (new URLSearchParams(location.search).has('mini') || (S.mini && !sessionStorage.getItem('full')))) {
    st.mini = true;
    document.documentElement.classList.add('mini');
    renderMini();
  }
}
