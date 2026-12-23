/*
 * Nakładka świąteczna zarobkilekarzy.pl — samodzielna: kod strony o niej nie wie, a ona tylko dokłada elementy.
 * Dokłada: śnieg na boxach, świerkową girlandę z lampkami pod nagłówkiem, lampki w kropkowych grafikach,
 * Mikołaja przy mapach i globusach, laskę cukrową na jednym boxie, śnieg za treścią przez kilkanaście sekund
 * po wejściu i przełącznik ❄. Nic nie rusza się bez końca: stała animacja na cały ekran zatrzymywała Firefoksa,
 * gdy rysuje bez karty graficznej (2–6 klatek na sekundę; 23.12.2026), a lampki trzymały cały rdzeń procesora.
 * Włącza ją wpis w src/data/nakladki.ts (daty; BaseLayout dodaje swieta.css w <head> i ten skrypt na końcu <body>).
 * Wyłączenie: usuń wpis albo cały katalog public/swieta/. Czytelnik wyłącza ją przyciskiem ❄ (localStorage).
 * Bez animacji przy „ogranicz ruch”; nic przy wysokim kontraście, wymuszonych kolorach i na wydruku.
 */
(() => {
  const CFG = {
    caps: '.card, .pcard, .callout, .aside, .tool, .glossary', // boxy, na których leży śnieg
    skip: '.aside--warn',  // bez śniegu na ramkach ostrzegawczych („Stan sprawy”, zarzuty)
    text: '.prose',        // kolumna tekstu artykułu — za nią śnieg nie pada
    maxCaps: 16,      // najwyżej tyle czap na stronę
    minWidth: 160,    // węższe boxy bez śniegu
    span: 132,        // px — jeden łuk girlandy (2 żarówki na łuk)
    dots: 'svg.dg use.dg__on', // kropki motywu „siatka” (ozdobne, nie wykresy danych)
    dotShare: 0.14,   // tyle kropek w każdej grafice staje się lampkami
    flakes: 24,       // najwyżej tyle płatków śniegu; każdy spada raz
    santa: 'figure.pm-map, a.wp__globe, .wg-box', // Mikołaj w prawym dolnym rogu map i globusów
    key: 'zl-swieta', // localStorage: 'off' = wyłączone przez czytelnika
  };

  const root = document.documentElement;
  if (root.classList.contains('xm')) return;
  if (location.pathname.startsWith('/mobywatel/')) return;
  const mq = (q) => matchMedia(q).matches;
  if (mq('(forced-colors: active)') || mq('(prefers-contrast: more)')) return;
  const en = (root.lang || '').startsWith('en');

  // CSS zwykle stoi już w <head>; bez niego skrypt dociąga go sam i czeka, żeby elementy nie mignęły bez stylów
  const me = document.currentScript;
  let cssReady = Promise.resolve();
  if (!document.querySelector('link[href*="swieta.css"]') && me && me.src) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = me.src.replace(/\.js(\?.*)?$/, '.css$1');
    cssReady = new Promise((ok) => { css.onload = ok; });
    document.head.append(css);
  }

  let off = false;
  try { off = localStorage.getItem(CFG.key) === 'off'; } catch { /* tryb prywatny */ }
  root.classList.add('xm');
  root.classList.toggle('xm-off', off);

  const f = (n) => Math.round(n * 10) / 10;
  const rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // gładka krzywa przez punkty (Catmull-Rom → Bézier)
  const smooth = (p) => {
    let d = '';
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += ` C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
    }
    return d;
  };

  /* ---------- śnieg na boxach ---------- */
  const O = 4;   // nawis za krawędź boxu z każdej strony
  const H = 27;  // wysokość rysunku
  const B = 17;  // linia górnej krawędzi boxu w rysunku

  function capSvg(w, seed, id) {
    const r = rng(seed);
    const W = w + 2 * O;
    const top = [[0, B + 3], [2.5, B - 1.5]];
    let x = 8 + r() * 10;
    while (x < W - 10) {
      const edge = Math.min(x, W - x);
      const env = Math.min(1, 0.5 + edge / 80); // przy rogach cieniej
      top.push([x, B - (6 + r() * 7) * env]);
      x += 18 + r() * 24;
    }
    top.push([W - 2.5, B - 1.5], [W, B + 3]);
    // sople śniegu zwisające za krawędź
    const drips = [];
    const n = 1 + Math.floor(W / 240);
    for (let i = 0; i < n; i++) drips.push(18 + r() * (W - 36));
    drips.sort((a, b) => b - a);
    let bottom = ` C${f(W - 1)} ${B + 1} ${f(W - 4)} ${B} ${f(W - 7)} ${B}`;
    let last = W - 7;
    for (const dx of drips) {
      const hw = 4.5 + r() * 5.5, dep = 3 + r() * 4.5;
      if (dx + hw > last - 2 || dx - hw < 9) continue;
      bottom += ` L${f(dx + hw)} ${B} C${f(dx + hw)} ${f(B + dep * 1.35)} ${f(dx - hw)} ${f(B + dep * 1.35)} ${f(dx - hw)} ${B}`;
      last = dx - hw;
    }
    bottom += ` L7 ${B} C4 ${B} 1 ${B + 1} 0 ${B + 3} Z`;
    const d = `M${top[0][0]} ${top[0][1]}` + smooth(top) + bottom;
    return `<svg viewBox="0 0 ${f(W)} ${H}" width="${f(W)}" height="${H}" focusable="false">`
      + `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="var(--xm-snow)"/><stop offset="1" stop-color="var(--xm-snow-2)"/></linearGradient></defs>`
      + `<path d="${d}" fill="url(#${id})" stroke="var(--xm-edge)" stroke-width="1" stroke-linejoin="round"/></svg>`;
  }

  function caps() {
    const all = [...document.querySelectorAll(CFG.caps)];
    const picked = all.filter((el) => el.offsetWidth >= CFG.minWidth && !el.matches(CFG.skip) && !all.some((p) => p !== el && p.contains(el)))
      .slice(0, CFG.maxCaps);
    const draw = (el) => {
      const cap = el.querySelector(':scope > .xm-cap');
      const w = el.offsetWidth;
      if (!cap || !w || cap.dataset.w === String(w)) return;
      cap.dataset.w = String(w);
      cap.innerHTML = capSvg(w, Number(cap.dataset.seed), `xm-g${cap.dataset.seed}`);
    };
    const ro = new ResizeObserver((list) => list.forEach((e) => draw(e.target)));
    picked.forEach((el, i) => {
      if (getComputedStyle(el).position === 'static') el.classList.add('xm-rel');
      const cap = document.createElement('span');
      cap.className = 'xm-cap';
      cap.setAttribute('aria-hidden', 'true');
      cap.dataset.seed = String(i * 7919 + 101);
      el.append(cap);
      draw(el);
      ro.observe(el);
    });
  }

  /* ---------- girlanda pod nagłówkiem: świerk + lampki ---------- */
  function lights(header) {
    const box = document.createElement('div');
    box.className = 'xm-lights';
    box.setAttribute('aria-hidden', 'true');
    header.append(box);
    const r = rng(2026);
    const tilt = Array.from({ length: 64 }, () => f((r() - 0.5) * 16));
    let lastW = 0;
    const draw = () => {
      const W = header.clientWidth;
      if (!W || W === lastW) return;
      lastW = W;
      const g = rng(1224);
      const n = Math.max(3, Math.round(W / CFG.span));
      const step = W / n, y0 = 7, sag = 6;
      let core = `M0 ${y0}`;
      const needles = ['', '', ''];
      let bulbs = '';
      let k = 0;
      for (let i = 0; i < n; i++) {
        const x0 = i * step, cx = x0 + step / 2, x1 = x0 + step, cy = y0 + 2 * sag;
        core += ` Q${f(cx)} ${cy} ${f(x1)} ${y0}`;
        const at = (t) => [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y0];
        // igły: krótkie kreski na obie strony gałązki, w trzech odcieniach zieleni
        const samples = Math.ceil(step / 2.4);
        for (let j = 0; j < samples; j++) {
          const t = j / samples;
          const [px, py] = at(t);
          const ang = Math.atan2(2 * (1 - t) * (cy - y0) + 2 * t * (y0 - cy), 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx));
          for (let m = 0; m < 3; m++) {
            const side = m % 2 ? 1 : -1;
            const a2 = ang + side * (0.55 + g() * 0.85) + (g() - 0.5) * 0.3;
            const len = 4.5 + g() * 3.2;
            needles[Math.floor(g() * 3)] += `M${f(px)} ${f(py)}l${f(Math.cos(a2) * len)} ${f(Math.sin(a2) * len)}`;
          }
        }
        for (const t of [0.3, 0.7]) {
          const [bx, by] = at(t);
          bulbs += `<span class="xm-bulb xm-c${(k % 4) + 1}" style="left:${f(bx)}px;top:${f(by + 1)}px;--tilt:${tilt[k % tilt.length]}deg"></span>`;
          k++;
        }
      }
      box.innerHTML = `<svg class="xm-wire" viewBox="0 0 ${W} 34" width="${W}" height="34" focusable="false">`
        + `<path class="xm-core" d="${core}"/>`
        + needles.map((d, i) => `<path class="xm-n${i + 1}" d="${d}"/>`).join('')
        + `</svg>${bulbs}`;
    };
    draw();
    new ResizeObserver(draw).observe(header);
  }

  /* ---------- lampki w kropkowych grafikach ---------- */
  function dotLights() {
    document.querySelectorAll('svg.dg').forEach((svg, gi) => {
      const on = [...svg.querySelectorAll(CFG.dots.replace('svg.dg ', ':scope '))];
      const r = rng(311 + gi * 17);
      let k = 0;
      on.forEach((dot) => {
        if (r() > CFG.dotShare) return;
        dot.classList.add('xm-dl', ['xm-c1', 'xm-c4', 'xm-cg', 'xm-c3'][k % 4]);
        k++;
      });
    });
  }

  /* ---------- Mikołaj z kropek (macha ręką) ---------- */
  // R czerwień, W biel, S twarz, K czerń, Y klamra; dwie klatki ręki: a = opuszczona, b = uniesiona
  const SANTA = [
    '.......W.......',
    '......RRR......',
    '.....RRRRR.....',
    '....RRRRRRR....',
    '...WWWWWWWWW...',
    '...SSSSSSSSS...',
    '...SKSSSSSKS...',
    '..WSSSSRSSSSW..',
    '..WWWWSSSWWWW..',
    '..WWWWWWWWWWW..',
    '.RRWWWWWWWWWRR.',
    'RRRRWWWWWWWRRRR',
    'RR.RRRWWWRRR.RR',
    'WW.RRRRRRRRR.WW',
    '...KKKKYKKKK...',
    '...RRRRRRRRR...',
    '...WWWWWWWWW...',
    '....RRR.RRR....',
    '...KKKK.KKKK...',
  ];
  // klatka „b”: prawa ręka uniesiona (wiersze 6–13); komórki różne od klatki „a” migają na zmianę
  const SANTA_B = {
    6: '...SKSSSSSKS..W',
    7: '..WSSSSRSSSSW.R',
    8: '..WWWWSSSWWWWR.',
    9: '..WWWWWWWWWWWR.',
    11: 'RRRRWWWWWWWRR..',
    12: 'RR.RRRWWWRRR...',
    13: 'WW.RRRRRRRRR...',
  };

  function santaSvg() {
    const cell = 5, rad = 2.05;
    const dot = (x, y, c) => `<circle cx="${x * cell + 2.5}" cy="${y * cell + 2.5}" r="${rad}" class="xm-s${c}"/>`;
    let body = '', armA = '', armB = '';
    SANTA.forEach((row, y) => [...row].forEach((a, x) => {
      const b = (SANTA_B[y] || row)[x];
      if (a === b) { if (a !== '.') body += dot(x, y, a); return; }
      if (a !== '.') armA += dot(x, y, a);
      if (b !== '.') armB += dot(x, y, b);
    }));
    return `<svg viewBox="0 0 ${15 * cell} ${SANTA.length * cell}" width="${15 * cell}" height="${SANTA.length * cell}" focusable="false">`
      + `<g>${body}</g><g class="xm-arm-a">${armA}</g><g class="xm-arm-b">${armB}</g></svg>`;
  }

  function santa() {
    const svg = santaSvg();
    document.querySelectorAll(CFG.santa).forEach((host) => {
      if (host.querySelector(':scope > .xm-santa')) return;
      if (getComputedStyle(host).position === 'static') host.classList.add('xm-rel');
      const el = document.createElement('span');
      el.className = host.offsetWidth < 480 ? 'xm-santa xm-santa--sm' : 'xm-santa';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = svg;
      host.append(el);
    });
  }

  /* ---------- laska cukrowa zawieszona na rogu jednego boxu ---------- */
  function cane() {
    const caps = [...document.querySelectorAll('.xm-cap')].map((c) => c.parentElement);
    const host = caps.find((el) => {
      const a = el.getBoundingClientRect();
      if (innerWidth - a.right < 22) return false;
      return !caps.some((o) => {
        if (o === el) return false;
        const b = o.getBoundingClientRect();
        return b.left >= a.right - 1 && b.left - a.right < 26 && b.top < a.top + 60 && b.bottom > a.top;
      });
    });
    if (!host) return;
    const el = document.createElement('span');
    el.className = 'xm-cane';
    el.setAttribute('aria-hidden', 'true');
    const d = 'M14 50V15a6.5 6.5 0 0 0-13 0v3';
    el.innerHTML = `<svg viewBox="-2 0 22 52" width="22" height="52" focusable="false">`
      + `<path d="${d}" class="xm-cane-edge"/><path d="${d}" class="xm-cane-white"/><path d="${d}" class="xm-cane-red"/></svg>`;
    host.append(el);
  }

  /* ---------- śnieg za treścią: pada raz po wejściu i znika ---------- */
  // Małe, osobne płatki zamiast warstw na cały ekran: przeglądarka przerysowuje tylko miejsce wokół płatka
  function snow() {
    if (mq('(prefers-reduced-motion: reduce)')) return;
    // w artykule śnieg pada tylko po bokach kolumny tekstu
    const text = document.querySelector(CFG.text);
    const r = text && text.getBoundingClientRect();
    const lanes = (r ? [[0, r.left - 16], [r.right + 16, innerWidth]] : [[0, innerWidth]]).filter(([a, b]) => b - a >= 40);
    const width = lanes.reduce((sum, [a, b]) => sum + b - a, 0);
    const n = Math.min(CFG.flakes, Math.round((width * innerHeight) / 32000));
    if (!n) return;
    const s = document.createElement('div');
    s.className = 'xm-snow';
    s.setAttribute('aria-hidden', 'true');
    const rnd = rng(97);
    for (let k = 0; k < n; k++) {
      let x = ((k + rnd()) / n) * width; // równomiernie na całą szerokość pasów
      const lane = lanes.find(([a, b]) => { if (x <= b - a) return true; x -= b - a; return false; }) || lanes[0];
      const size = f(2.5 + rnd() * 3);
      const el = document.createElement('i');
      // większe płatki spadają szybciej; pierwsze są od razu w połowie drogi, ostatni znika po ok. 15 s
      el.style.cssText = `left:${f(lane[0] + x)}px;width:${size}px;height:${size}px;--dur:${f(12.5 - size)}s;--dl:${f(-5 + rnd() * 10)}s;--dx:${f((rnd() - 0.5) * 60)}px`;
      s.append(el);
    }
    s.addEventListener('animationend', (e) => {
      if (e.target === s) return;
      e.target.remove();
      if (!s.childElementCount) s.remove();
    });
    // po zmianie szerokości okna płatki mogłyby wejść za tekst
    if (text) addEventListener('resize', () => s.remove(), { once: true });
    document.body.prepend(s);
  }

  /* ---------- przełącznik ❄ ---------- */
  const FLAKE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" focusable="false">'
    + '<path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5"/>'
    + '<path d="M9.5 3.8 12 6.2l2.5-2.4M9.5 20.2 12 17.8l2.5 2.4M3.6 10.3l3.3-.9-.8-3.4M20.4 13.7l-3.3.9.8 3.4M3.6 13.7l3.3.9-.8 3.4M20.4 10.3l-3.3-.9.8-3.4"/>'
    + '<path class="xm-slash" d="M4 20 20 4"/></svg>';

  function toggle(header) {
    const label = en ? 'Holiday decorations' : 'Dekoracje świąteczne';
    const buttons = [];
    const make = (labelled) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = labelled ? 'xm-toggle xm-toggle--labelled' : 'xm-toggle';
      if (labelled) b.innerHTML = `${FLAKE}<span>${label}</span>`;
      else { b.innerHTML = FLAKE; b.setAttribute('aria-label', label); b.title = label; }
      b.addEventListener('click', () => {
        const nowOff = !root.classList.contains('xm-off');
        root.classList.toggle('xm-off', nowOff);
        try { nowOff ? localStorage.setItem(CFG.key, 'off') : localStorage.removeItem(CFG.key); } catch { /* bez zapisu */ }
        sync();
      });
      buttons.push(b);
      return b;
    };
    const sync = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(!root.classList.contains('xm-off'))));
    // w nagłówku obok trybu nocnego; na telefonie (tam nagłówek jest pełny) — w menu, obok „Większy tekst”
    const group = header.querySelector('.display') || header.querySelector('.header__tools');
    if (group) group.append(make(false));
    const prefs = header.querySelector('.mobile-menu__prefs');
    if (prefs) prefs.append(make(true));
    sync();
  }

  const start = () => {
    const header = document.querySelector('[data-header]') || document.querySelector('body > header');
    if (header) { lights(header); toggle(header); }
    caps();
    cane();
    dotLights();
    santa();
    snow();
  };
  cssReady.then(() => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
  });
})();
