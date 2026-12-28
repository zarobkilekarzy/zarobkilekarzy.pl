/*
 * Nakładka noworoczna zarobkilekarzy.pl — samodzielna: kod strony o niej nie wie, a ona tylko dokłada elementy.
 * Dokłada: serpentyny pod nagłówkiem z odliczaniem do północy (potem sam nowy rok), konfetti leżące na boxach,
 * serpentynę na rogu jednego boxu, fajerwerk z kropek przy mapach i globusach, konfetti za treścią przez
 * kilkanaście sekund po wejściu, rzadkie przygaszone fajerwerki w wolnych miejscach tła i przełącznik.
 * Nic nie rusza się ciągle ani na cały ekran (powód: README → „Nakładki sezonowe”).
 * Bez lampek, gwiazdek i okrągłych zawieszek: wyglądały na choinkę (uwaga usera, 28.12.2026).
 * Włącza ją wpis w src/data/nakladki.ts (daty; BaseLayout dodaje nowy-rok.css w <head> i ten skrypt na końcu <body>).
 * Wyłączenie: usuń wpis. Czytelnik wyłącza ją przyciskiem w nagłówku (localStorage, ten sam klucz co święta:
 * kto wyłączył dekoracje świąteczne, nie zobaczy też noworocznych).
 * Bez animacji przy „ogranicz ruch”; nic przy wysokim kontraście, wymuszonych kolorach i na wydruku.
 */
(() => {
  const CFG = {
    year: '2027',
    midnight: Date.UTC(2026, 11, 31, 23), // 1.01.2027, 0:00 w Warszawie
    sky: { sizes: [220, 150], first: 5, gap: [16, 30], last: 2.6 }, // fajerwerk w tle: bok w px (mniejszy, gdy na większy brak miejsca), sekundy do pierwszego, przerwy, długość
    boxes: '.card, .pcard, .callout, .aside, .tool, .glossary', // boxy, na których leży konfetti
    skip: '.aside--warn',  // nie na ramkach ostrzegawczych („Stan sprawy”, zarzuty)
    text: '.prose',        // kolumna tekstu artykułu — za nią konfetti nie spada
    maxBoxes: 16,     // najwyżej tyle boxów na stronę
    minWidth: 160,    // węższe boxy bez konfetti
    pieces: 24,       // najwyżej tyle spadających kawałków; każdy spada raz
    firework: 'figure.pm-map, a.wp__globe, .wg-box', // fajerwerk w prawym dolnym rogu map i globusów
    key: 'zl-swieta', // localStorage: 'off' = wyłączone przez czytelnika
  };

  const root = document.documentElement;
  if (root.classList.contains('ny')) return;
  if (location.pathname.startsWith('/mobywatel/')) return;
  const mq = (q) => matchMedia(q).matches;
  if (mq('(forced-colors: active)') || mq('(prefers-contrast: more)')) return;
  const en = !(root.lang || 'pl').startsWith('pl'); // także /es/: menu jest tam po angielsku
  const still = mq('(prefers-reduced-motion: reduce)');

  let off = false;
  try { off = localStorage.getItem(CFG.key) === 'off'; } catch { /* tryb prywatny */ }
  root.classList.add('ny');
  root.classList.toggle('ny-off', off);

  const f = (n) => Math.round(n * 10) / 10;
  const rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const add = (host, cls, html) => {
    const el = document.createElement('span');
    el.className = cls;
    el.setAttribute('aria-hidden', 'true');
    if (html) el.innerHTML = html;
    host.append(el);
    return el;
  };
  const anchor = (el) => { if (getComputedStyle(el).position === 'static') el.classList.add('ny-rel'); };

  /* ---------- konfetti na górnej krawędzi boxów ---------- */
  const H = 14; // wysokość rysunku; dolna krawędź = krawędź boxu

  function confettiSvg(w, seed) {
    const r = rng(seed);
    let out = '', x = 8 + r() * 14;
    while (x < w - 10) {
      // garstki po 2–5 kawałków, między nimi przerwy
      const n = 2 + Math.floor(r() * 4);
      for (let i = 0; i < n && x < w - 8; i++) {
        const c = 1 + Math.floor(r() * 4);
        const up = i % 3 === 1 ? 2.5 + r() * 2.5 : 0; // co trzeci leży na sąsiadach
        if (r() < 0.35) {
          const rad = 1.7 + r() * 0.8;
          out += `<circle cx="${f(x)}" cy="${f(H - rad - up)}" r="${f(rad)}" class="ny-p${c}"/>`;
        } else {
          const a = r() * 50 - 25, pw = 5 + r() * 3, ph = 2.4 + r();
          const lift = Math.abs(Math.sin((a * Math.PI) / 180)) * pw / 2 + ph / 2;
          out += `<rect x="${f(-pw / 2)}" y="${f(-ph / 2)}" width="${f(pw)}" height="${f(ph)}" class="ny-p${c}" transform="translate(${f(x)} ${f(H - lift - up)}) rotate(${f(a)})"/>`;
        }
        x += 4 + r() * 5;
      }
      x += 22 + r() * 46;
    }
    return `<svg viewBox="0 0 ${f(w)} ${H}" width="${f(w)}" height="${H}" focusable="false">${out}</svg>`;
  }

  function boxes() {
    const all = [...document.querySelectorAll(CFG.boxes)];
    const picked = all.filter((el) => el.offsetWidth >= CFG.minWidth && !el.matches(CFG.skip) && !all.some((p) => p !== el && p.contains(el)))
      .slice(0, CFG.maxBoxes);
    const draw = (el) => {
      const top = el.querySelector(':scope > .ny-top');
      const w = el.offsetWidth;
      if (!top || !w || top.dataset.w === String(w)) return;
      top.dataset.w = String(w);
      top.innerHTML = confettiSvg(w, Number(top.dataset.seed));
    };
    const ro = new ResizeObserver((list) => list.forEach((e) => draw(e.target)));
    picked.forEach((el, i) => {
      anchor(el);
      add(el, 'ny-top').dataset.seed = String(i * 7919 + 27);
      draw(el);
      ro.observe(el);
    });
    return picked;
  }

  /* ---------- serpentyna zwisająca z rogu jednego boxu ---------- */
  function streamer(hosts) {
    const host = hosts.find((el) => {
      const a = el.getBoundingClientRect();
      if (innerWidth - a.right < 22) return false;
      return !hosts.some((o) => {
        if (o === el) return false;
        const b = o.getBoundingClientRect();
        return b.left >= a.right - 1 && b.left - a.right < 26 && b.top < a.top + 90 && b.bottom > a.top;
      });
    });
    if (!host) return;
    // sprężynka: przód zwoju jaśniejszy, tył ciemniejszy
    const turns = 6, step = 11, x0 = 4, x1 = 16;
    let front = '', back = '';
    for (let i = 0; i < turns; i++) {
      const y = 6 + i * step;
      front += `M${x0} ${y}Q${(x0 + x1) / 2} ${y + 9} ${x1} ${y + 4}`;
      if (i < turns - 1) back += `M${x1} ${y + 4}Q${(x0 + x1) / 2} ${y + 3} ${x0} ${y + step}`;
    }
    add(host, 'ny-streamer', `<svg viewBox="0 0 20 78" width="20" height="78" focusable="false"><path d="${back}" class="ny-st-back"/><path d="${front}" class="ny-st-front"/></svg>`);
  }

  /* ---------- serpentyny pod nagłówkiem i licznik roku ---------- */
  // Wstążka skręcona wokół osi: fala z jaśniejszym przodem i ciemniejszym tyłem
  function ribbon(W, y0, wave, amp, phase, cls) {
    let front = '', back = '';
    for (let x = -phase, up = true; x < W; x += wave / 2, up = !up) {
      const seg = `M${f(x)} ${f(y0 + (up ? amp : -amp))}C${f(x + wave * 0.2)} ${f(y0 + (up ? amp : -amp))} ${f(x + wave * 0.3)} ${f(y0 + (up ? -amp : amp))} ${f(x + wave / 2)} ${f(y0 + (up ? -amp : amp))}`;
      if (up) front += seg; else back += seg;
    }
    return `<g class="${cls}"><path class="ny-back" d="${back}"/><path class="ny-front" d="${front}"/></g>`;
  }

  function party(header) {
    const box = document.createElement('div');
    box.className = 'ny-party';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<div class="ny-ribbons"></div><div class="ny-year"></div>';
    header.append(box);
    const ribbons = box.firstChild;
    let lastW = 0;
    const draw = () => {
      const W = header.clientWidth;
      if (!W || W === lastW) return;
      lastW = W;
      ribbons.innerHTML = `<svg viewBox="0 0 ${W} 24" width="${W}" height="24" focusable="false">`
        + ribbon(W, 12, 46, 5.5, 10, 'ny-r1') + ribbon(W, 12, 74, 8, 30, 'ny-r2') + '</svg>';
    };
    draw();
    new ResizeObserver(draw).observe(header);
    countdown(box.lastChild);
  }

  // Spokojnie: zmiana co minutę, sekundy dopiero w ostatniej godzinie; o północy zostaje sam nowy rok
  function countdown(el) {
    const two = (n) => String(n).padStart(2, '0');
    let waited = false;
    const tick = () => {
      const left = Math.ceil((CFG.midnight - Date.now()) / 1000);
      if (left <= 0) {
        el.className = waited && !still ? 'ny-year ny-year--done ny-year--now' : 'ny-year ny-year--done';
        el.innerHTML = [...CFG.year].map((d) => `<b>${d}</b>`).join('');
        return;
      }
      waited = true;
      const d = Math.floor(left / 86400), h = Math.floor(left / 3600) % 24, m = Math.floor(left / 60) % 60;
      const time = left < 3600 ? `${two(m)}:${two(left % 60)}` : `${d ? `${d} d ` : ''}${h} h ${two(m)} min`;
      el.textContent = `${CFG.year} ${en ? 'in' : 'za'} ${time}`;
      // do pełnej minuty (w ostatniej godzinie: do pełnej sekundy)
      setTimeout(tick, left < 3600 ? 1000 - (Date.now() % 1000) : (left % 60 + 1) * 1000);
    };
    tick();
  }

  /* ---------- fajerwerk z kropek: wybucha raz, gdy mapa wejdzie na ekran, potem stoi ---------- */
  // Tylko złoto: niebieskie kropki na mapie wyglądałyby jak placówki. Dwa nierówne wybuchy z opadającymi
  // iskrami, bo jeden symetryczny wyglądał jak płatek śniegu
  function fireworkSvg() {
    const burst = (cx, cy, radius, rays, turn, i) => {
      const steps = [0.3, 0.5, 0.68, 0.84, 1];
      let out = '';
      for (let k = 0; k < rays; k++) {
        const a = turn + (k * 2 * Math.PI) / rays, reach = radius * (k % 2 ? 0.82 : 1);
        steps.forEach((t, n) => {
          const x = cx + Math.cos(a) * reach * t, y = cy + Math.sin(a) * reach * t * 0.9 + radius * 0.42 * t * t;
          out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f((2.3 - n * 0.33) * (radius < 20 ? 0.7 : 1))}" class="ny-p${n < 2 ? 1 : 3}"/>`;
        });
      }
      return `<g class="ny-ring" style="--i:${i};transform-origin:${cx}px ${cy}px">${out}</g>`;
    };
    let trail = '';
    for (let i = 0; i < 5; i++) trail += `<circle cx="${f(47 - i * i * 0.35)}" cy="${72 + i * 5}" r="${f(1.5 - i * 0.2)}" class="ny-p3"/>`;
    return `<svg viewBox="0 0 80 95" width="80" height="95" focusable="false"><g class="ny-trail">${trail}</g>`
      + burst(48, 30, 30, 11, 0.2, 0) + burst(15, 60, 14, 8, 0.5, 4) + '</svg>';
  }

  function fireworks() {
    const svg = fireworkSvg();
    const seen = new IntersectionObserver((list) => list.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-lit');
      seen.unobserve(e.target);
    }), { threshold: 0.6 });
    document.querySelectorAll(CFG.firework).forEach((host) => {
      anchor(host);
      const el = add(host, host.offsetWidth < 480 ? 'ny-fire ny-fire--sm' : 'ny-fire', svg);
      if (!still) { el.classList.add('ny-fire--wait'); seen.observe(el); }
    });
  }

  /* ---------- konfetti za treścią: spada raz po wejściu i znika ---------- */
  // Małe, osobne kawałki zamiast warstw na cały ekran: przeglądarka przerysowuje tylko miejsce wokół nich
  function fall() {
    if (still) return;
    // w artykule tylko po bokach kolumny tekstu
    const text = document.querySelector(CFG.text);
    const r = text && text.getBoundingClientRect();
    const lanes = (r ? [[0, r.left - 16], [r.right + 16, innerWidth]] : [[0, innerWidth]]).filter(([a, b]) => b - a >= 40);
    const width = lanes.reduce((sum, [a, b]) => sum + b - a, 0);
    const n = Math.min(CFG.pieces, Math.round((width * innerHeight) / 32000));
    if (!n) return;
    const s = document.createElement('div');
    s.className = 'ny-fall';
    s.setAttribute('aria-hidden', 'true');
    const rnd = rng(97);
    for (let k = 0; k < n; k++) {
      let x = ((k + rnd()) / n) * width; // równomiernie na całą szerokość pasów
      const lane = lanes.find(([a, b]) => { if (x <= b - a) return true; x -= b - a; return false; }) || lanes[0];
      const el = document.createElement('i');
      el.className = `ny-c${(k % 3) + 1}`;
      // pierwsze kawałki są od razu w połowie drogi, ostatni znika po ok. 15 s
      el.style.cssText = `left:${f(lane[0] + x)}px;width:${f(5 + rnd() * 3)}px;height:${f(2.5 + rnd() * 1.5)}px;--dur:${f(8 + rnd() * 2.5)}s;--dl:${f(-4 + rnd() * 8)}s;--dx:${f((rnd() - 0.5) * 90)}px;--rot:${Math.round((rnd() - 0.5) * 1400)}deg`;
      s.append(el);
    }
    s.addEventListener('animationend', (e) => {
      if (e.target === s) return;
      e.target.remove();
      if (!s.childElementCount) s.remove();
    });
    // po zmianie szerokości okna kawałki mogłyby wejść za tekst
    if (text) addEventListener('resize', () => s.remove(), { once: true });
    document.body.prepend(s);
  }

  /* ---------- fajerwerki w tle: jeden na kilkanaście–trzydzieści sekund, w wolnym miejscu ekranu ---------- */
  // Mały canvas żyje tylko na czas wybuchu, a między wybuchami nic się nie rysuje. Gdy przeglądarka nie nadąża
  // (rysowanie bez karty graficznej), kolejnych już nie ma
  function sky() {
    if (still) return;
    const { sizes, first, gap, last } = CFG.sky;
    const busy = 'a, button, p, li, h1, h2, h3, h4, h5, h6, dt, dd, label, summary, figure, table, img, picture, svg, canvas, video, iframe, input, select, textarea, header';
    // element zajmuje miejsce, gdy sam albo któryś przodek ma treść lub tło, które by fajerwerk zasłoniło
    const taken = (el, seen) => {
      if (!el || el === document.body || el === root) return !el;
      if (!seen.has(el)) {
        const st = getComputedStyle(el);
        seen.set(el, el.matches(busy) || st.backgroundImage !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(st.backgroundColor)
          || [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || taken(el.parentElement, seen));
      }
      return seen.get(el);
    };
    // rzędy punktów co ok. 12 px, gęściej niż wiersze tekstu
    const free = ([x, y, size], seen) => {
      for (let i = 0; i < 95; i++) {
        if (taken(document.elementFromPoint(x + size * (0.04 + 0.23 * (i % 5)), y + size * (0.02 + 0.053 * ((Math.floor(i / 5) * 7) % 19))), seen)) return false;
      }
      return true;
    };
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 30));
    // siatka możliwych miejsc w losowej kolejności, najpierw większe; po kilka milisekund naraz, żeby nie zatrzymać strony
    function find(done) {
      const spots = [], seen = new Map(), top = scrollY;
      // zdjęcia pod treścią przepuszczają kursor, więc elementFromPoint ich nie widzi
      const images = [...document.querySelectorAll('img, video, canvas')].map((el) => el.getBoundingClientRect())
        .filter((r) => r.width > 40 && r.bottom > 0 && r.top < innerHeight);
      const clear = (x, y, size) => !images.some((r) => r.left < x + size && r.right > x && r.top < y + size && r.bottom > y);
      for (const size of sizes) {
        const at = [];
        for (let x = 4; x <= document.documentElement.clientWidth - size; x += 36)
          for (let y = 90; y <= innerHeight - size; y += 48) if (clear(x, y, size)) at.push([x, y, size, Math.random()]);
        spots.push(...at.sort((a, b) => a[3] - b[3]));
      }
      const step = () => {
        const t = performance.now();
        if (scrollY !== top) { done(null); return; } // czytelnik przewija: miejsca się przesunęły
        while (spots.length && performance.now() - t < 4) {
          const at = spots.shift();
          if (free(at, seen)) { done(at); return; }
        }
        if (spots.length) idle(step); else done(null);
      };
      idle(step);
    }
    const next = () => setTimeout(launch, (gap[0] + Math.random() * (gap[1] - gap[0])) * 1000);

    function launch() {
      if (document.hidden || root.classList.contains('ny-off')) next();
      else find((at) => (at ? burst(at) : next()));
    }

    function burst(at) {
      const size = at[2];
      const probe = document.createElement('i');
      const color = (n) => { probe.style.color = `var(--ny-c${n})`; return getComputedStyle(probe).color; };
      const cv = document.createElement('canvas');
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      cv.className = 'ny-sky';
      cv.setAttribute('aria-hidden', 'true');
      cv.width = cv.height = size * dpr;
      cv.style.cssText = `left:${f(at[0] + scrollX)}px;top:${f(at[1] + scrollY)}px;width:${size}px;height:${size}px`;
      cv.append(probe);
      document.body.append(cv);
      const colors = Math.random() < 0.5 ? [color(1), color(3)] : [color(4), color(2)];
      const g = cv.getContext('2d');
      g.scale(dpr, dpr);
      const rays = 18 + 2 * Math.floor(Math.random() * 4), turn = Math.random() * 6.3;
      const reach = Array.from({ length: rays }, () => size * (0.3 + Math.random() * 0.12));
      const t0 = performance.now();
      let frames = 0;
      const frame = (now) => {
        const t = Math.max(0, (now - t0) / 1000);
        frames++;
        g.clearRect(0, 0, size, size);
        if (t >= last || root.classList.contains('ny-off')) {
          cv.remove();
          if (frames / Math.max(t, 0.1) >= 20) next();
          return;
        }
        const cx = size / 2, cy = size * 0.42, rise = 0.6;
        if (t < rise) {
          // wznosząca się iskra
          const p = 1 - (1 - t / rise) ** 2;
          for (let i = 0; i < 5; i++) {
            g.globalAlpha = 0.7 * (1 - i / 5);
            g.fillStyle = colors[0];
            g.beginPath(); g.arc(cx, size - (size - cy) * p + i * 6, 1.6 - i * 0.2, 0, 6.3); g.fill();
          }
        } else {
          // kropki rozchodzą się, zwalniają, opadają i gasną
          const b = (t - rise) / (last - rise), fade = Math.min(1, b * 8) * (1 - b) ** 1.1;
          for (let k = 0; k < rays * 1.5; k++) {
            // dwie powłoki: zewnętrzna i rzadsza wewnętrzna
            const inner = k >= rays, a = turn + ((inner ? k * 2 + 0.5 : k) * 2 * Math.PI) / rays;
            const far = inner ? size * 0.2 : reach[k];
            for (let i = 0; i < 5; i++) {
              const q = Math.max(0, b - i * 0.035), out = (1 - (1 - q) ** 3) * far;
              g.globalAlpha = fade * (1 - i * 0.18);
              g.fillStyle = colors[inner ? 0 : k % 2];
              g.beginPath();
              g.arc(cx + Math.cos(a) * out, cy + Math.sin(a) * out + size * 0.21 * q * q, (inner ? 1.7 : 2.3) - i * 0.3, 0, 6.3);
              g.fill();
            }
          }
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }
    setTimeout(launch, first * 1000);
  }

  /* ---------- przełącznik ---------- */
  const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" focusable="false">'
    + '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M5.6 5.6l3.2 3.2M15.2 15.2l3.2 3.2M5.6 18.4l3.2-3.2M15.2 8.8l3.2-3.2"/>'
    + '<path class="ny-slash" d="M4 20 20 4"/></svg>';

  function toggle(header) {
    const label = en ? 'New Year decorations' : 'Dekoracje noworoczne';
    const buttons = [];
    const sync = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(!root.classList.contains('ny-off'))));
    const make = (labelled) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = labelled ? 'ny-toggle ny-toggle--labelled' : 'ny-toggle';
      if (labelled) b.innerHTML = `${ICON}<span>${label}</span>`;
      else { b.innerHTML = ICON; b.setAttribute('aria-label', label); b.title = label; }
      b.addEventListener('click', () => {
        const nowOff = root.classList.toggle('ny-off');
        try { nowOff ? localStorage.setItem(CFG.key, 'off') : localStorage.removeItem(CFG.key); } catch { /* bez zapisu */ }
        sync();
      });
      buttons.push(b);
      return b;
    };
    // w nagłówku obok trybu nocnego; na telefonie (tam nagłówek jest pełny) — w menu, obok „Większy tekst”
    const group = header.querySelector('.display') || header.querySelector('.header__tools');
    if (group) group.append(make(false));
    const prefs = header.querySelector('.mobile-menu__prefs');
    if (prefs) prefs.append(make(true));
    sync();
  }

  const start = () => {
    const header = document.querySelector('[data-header]') || document.querySelector('body > header');
    if (header) { party(header); toggle(header); }
    streamer(boxes());
    fireworks();
    fall();
    sky();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
