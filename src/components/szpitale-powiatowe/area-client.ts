/** Zachowanie mapy trzech powiatów (<zl-area-map>, AreaMap.astro): przełączniki szpitali, wybór miejscowości, przybliżanie. */
import { select } from 'd3-selection';
import { zoom as d3zoom, zoomIdentity, zoomTransform, type ZoomTransform } from 'd3-zoom';
import { plural } from '@/lib/format';
import { kindOf, nearestOf, SHAPE, tally, timesOf, TO, TOWNS, type Open, type Place } from './area';

const MAX_ZOOM = 5;
/** zasięg trafienia w punkt, px ekranu */
const REACH = { mouse: 14, touch: 24 };
const places = (n: number) => `${n} ${plural(n, ['miejscowość', 'miejscowości', 'miejscowości'])}`;

class AreaMap extends HTMLElement {
  private ready = false;

  connectedCallback() {
    if (this.ready) return;
    this.ready = true;
    const $ = <T extends Element>(q: string) => this.querySelector<T>(q)!;
    const data: Place[] = JSON.parse($('[data-places]').textContent!);
    const [x0, y0, w, h] = this.dataset.box!.split(' ').map(Number) as [number, number, number, number];
    const svg = $<SVGSVGElement>('.map > svg');
    const base = $<HTMLElement>('[data-base]');
    const names = $<HTMLElement>('[data-names]');
    const townNames = [...names.children] as HTMLElement[];
    const dots = [...svg.querySelectorAll<SVGPathElement>('.pt')];
    const towns = [...svg.querySelectorAll<SVGGElement>('.town')];
    const townAt = towns.map((t) => t.dataset.at!.split(' ').map(Number) as [number, number]);
    const boxes = [...this.querySelectorAll<HTMLInputElement>('[data-town]')];
    const pick = $<HTMLSelectElement>('select');
    const card = $<HTMLElement>('[data-card]');
    const line = $<SVGPathElement>('[data-line]');
    const status = $<HTMLElement>('[data-status]');
    const zoomIn = $<HTMLButtonElement>('[data-zoom="in"]');
    const zoomOut = $<HTMLButtonElement>('[data-zoom="out"]');
    // przeglądarka może po odświeżeniu przywrócić wybór z listy
    let chosen = pick.value === '' ? -1 : Number(pick.value);
    let hovered = -1;
    let width = svg.clientWidth;

    const openNow = () => boxes.map((b) => b.checked) as Open;

    /** linia i wyróżnienie: najechana miejscowość, a bez niej wybrana */
    const mark = () => {
      const i = hovered >= 0 ? hovered : chosen;
      dots.forEach((d, j) => d.classList.toggle('is-on', j === i));
      if (i < 0) { line.removeAttribute('d'); return; }
      const [tx, ty] = townAt[nearestOf(data[i]!, openNow()).to]!;
      line.setAttribute('d', `M${data[i]![1]} ${data[i]![2]}L${tx} ${ty}`);
    };

    const showCard = () => {
      card.replaceChildren();
      if (chosen < 0) return;
      const p = data[chosen]!;
      const open = openNow();
      const near = nearestOf(p, open);
      const dl = document.createElement('dl');
      timesOf(p).forEach((t, i) => {
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = TO[i]!;
        dd.textContent = `${Math.round(t)} min`;
        dt.className = dd.className = !open[i] ? 'shut' : i === near.to ? 'near' : '';
        dl.append(dt, dd);
      });
      const note = document.createElement('p');
      const extra = Math.round(near.extra);
      note.textContent = near.extra <= 0 ? `${p[0]}: bez zmiany.` : `${p[0]}: ${extra < 1 ? 'niecałą minutę' : `o ${extra} min`} dłużej niż do najbliższego z\u00a0trzech.`;
      card.append(dl, note);
    };

    const recolor = () => {
      const open = openNow();
      data.forEach((p, i) => {
        const k = kindOf(nearestOf(p, open).extra);
        dots[i]!.setAttribute('d', SHAPE[k]);
        dots[i]!.classList.remove('same', 'mid', 'far');
        dots[i]!.classList.add(k);
      });
      towns.forEach((t, i) => t.classList.toggle('off', !open[i]));
      const sum = tally(data, open);
      for (const key of ['same', 'upTo15', 'more'] as const) $(`[data-n="${key}"]`).textContent = places(sum[key]);
      const running = TOWNS.filter((_, i) => open[i]);
      status.textContent = running.length === 3 ? 'W tym wariancie działają wszystkie trzy szpitale.' : `${running.length === 1 ? 'Działa' : 'Działają'}: ${running.join(' i ')}. Najwięcej: o\u00a0${sum.max}\u00a0min dłużej.${running.length === 1 ? ' Żeby go wyłączyć, włącz najpierw inny.' : ''}`;
      svg.setAttribute('aria-label', `Mapa powiatów sanockiego, leskiego i bieszczadzkiego. Wariant: ${running.length === 1 ? 'działa' : 'działają'} ${running.join(', ')}. Z ${data.length} miejscowości ${sum.same} nie ma dalej ani o minutę, ${sum.upTo15} ma do 15 minut dłużej, a ${sum.more} ponad 15 minut dłużej.`);
      // ostatniego działającego szpitala nie da się wyłączyć
      boxes.forEach((b) => { b.disabled = b.checked && running.length === 1; });
      mark();
      showCard();
    };

    /** podpisy miejscowości po przybliżeniu: tylko te, które się zmieszczą */
    const label = (t: ZoomTransform) => {
      const px = (p: [number, number]): [number, number] => [t.applyX(((p[0] - x0) / w) * width), t.applyY(((p[1] - y0) / w) * width)];
      townNames.forEach((n, i) => { const [x, y] = px(townAt[i]!); n.style.left = `${x}px`; n.style.top = `${y}px`; });
      names.querySelectorAll('.village').forEach((n) => n.remove());
      if (t.k < 1.9) return;
      const height = (width * h) / w;
      const taken = townAt.map((p) => { const [x, y] = px(p); return [x - 75, y - 20, x + 75, y + 36]; });
      data.forEach((p) => {
        const [x, y] = px([p[1], p[2]]);
        const half = p[0].length * 3.4 + 3;
        if (x - half < 0 || x + half > width || y < 0 || y > height - 24) return;
        const box = [x - half, y + 6, x + half, y + 24];
        if (taken.some((b) => box[0]! < b[2]! && box[2]! > b[0]! && box[1]! < b[3]! && box[3]! > b[1]!)) return;
        taken.push(box);
        const span = document.createElement('span');
        span.className = 'village';
        span.textContent = p[0];
        span.style.left = `${x}px`;
        span.style.top = `${y}px`;
        names.append(span);
      });
    };

    const paint = (t: ZoomTransform) => {
      if (!width) return;   // mapa jeszcze ukryta: narysuje ją ResizeObserver, gdy dostanie szerokość
      const unit = w / width;
      svg.setAttribute('viewBox', `${x0 - (t.x / t.k) * unit} ${y0 - (t.y / t.k) * unit} ${w / t.k} ${h / t.k}`);
      base.style.transform = `translate(${t.x}px, ${t.y}px) scale(${t.k})`;
      // punkty rosną wolniej niż mapa; na wąskim ekranie są trochę mniejsze
      const s = ((unit / t.k) * Math.min(1.5, t.k ** 0.35) * (width < 420 ? 0.8 : 1)).toFixed(3);
      const st = (unit / t.k).toFixed(3);
      dots.forEach((d, i) => d.setAttribute('transform', `translate(${data[i]![1]} ${data[i]![2]}) scale(${s})`));
      towns.forEach((g, i) => g.setAttribute('transform', `translate(${townAt[i]!.join(' ')}) scale(${st})`));
      zoomIn.disabled = t.k >= MAX_ZOOM;
      zoomOut.disabled = t.k <= 1;
      label(t);
    };

    // Gesty jak w innych mapach: jeden palec i samo kółko przewijają stronę.
    const gesture = $<HTMLElement>('[data-gesture]');
    let hide = 0;
    const hint = (text: string) => {
      gesture.textContent = text;
      gesture.classList.add('is-on');
      clearTimeout(hide);
      hide = window.setTimeout(() => gesture.classList.remove('is-on'), 1200);
    };
    const behavior = d3zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, MAX_ZOOM])
      .filter((e: MouseEvent | TouchEvent) => {
        if (e.type === 'wheel') {
          if (e.ctrlKey || e.metaKey) return true;
          hint(/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ + kółko przybliża mapę' : 'Ctrl + kółko przybliża mapę');
          return false;
        }
        if ('touches' in e) return e.touches.length >= 2;
        return !e.button && !e.ctrlKey;
      })
      .on('zoom', (e: { transform: ZoomTransform }) => paint(e.transform));
    const sel = select(svg);
    const extent = () => behavior.extent([[0, 0], [width, (width * h) / w]]).translateExtent([[0, 0], [width, (width * h) / w]]);
    extent();
    sel.call(behavior);
    zoomIn.addEventListener('click', () => sel.call(behavior.scaleBy, 1.6));
    zoomOut.addEventListener('click', () => sel.call(behavior.scaleBy, 1 / 1.6));
    new ResizeObserver(() => {
      const next = svg.clientWidth;
      if (!next || next === width) return;
      const t = zoomTransform(svg);
      const r = width ? next / width : 1;
      width = next;
      extent();
      sel.call(behavior.transform, zoomIdentity.translate(t.x * r, t.y * r).scale(t.k));
    }).observe(svg);

    const hit = (e: MouseEvent, reach: number) => {
      const r = svg.getBoundingClientRect();
      const t = zoomTransform(svg);
      const x = x0 + (t.invertX(e.clientX - r.left) / width) * w;
      const y = y0 + (t.invertY(e.clientY - r.top) / width) * w;
      let best = -1;
      let d = (reach * w) / width / t.k;
      data.forEach((p, i) => { const q = Math.hypot(p[1] - x, p[2] - y); if (q < d) { d = q; best = i; } });
      return best;
    };
    const choose = (i: number) => {
      chosen = i;
      pick.value = i < 0 ? '' : String(i);
      mark();
      showCard();
    };
    let touch = false;
    svg.addEventListener('pointerdown', (e) => { touch = e.pointerType === 'touch'; });
    svg.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const i = hit(e, REACH.mouse);
      svg.style.cursor = i >= 0 ? 'pointer' : '';
      if (i !== hovered) { hovered = i; mark(); }
    });
    svg.addEventListener('pointerleave', () => { hovered = -1; mark(); });
    svg.addEventListener('click', (e) => { hovered = -1; choose(hit(e, touch ? REACH.touch : REACH.mouse)); });
    pick.addEventListener('change', () => {
      choose(pick.value === '' ? -1 : Number(pick.value));
      // przybliżona mapa przesuwa się do wybranej miejscowości
      if (chosen >= 0 && zoomTransform(svg).k > 1) sel.call(behavior.translateTo, ((data[chosen]![1] - x0) / w) * width, ((data[chosen]![2] - y0) / w) * width);
    });
    boxes.forEach((b) => b.addEventListener('change', recolor));

    this.querySelectorAll<HTMLElement>('[data-js]').forEach((n) => { n.hidden = false; });
    paint(zoomIdentity);
    recolor();
  }
}

export function defineAreaMap() {
  if (!customElements.get('zl-area-map')) customElements.define('zl-area-map', AreaMap);
}
