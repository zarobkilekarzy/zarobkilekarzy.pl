/**
 * <zl-select> — lista wyboru nad natywnym <select> (ui/Select.astro; README → „Lista wyboru”).
 *
 * Natywny select zostaje w środku i jest jedynym źródłem prawdy: formularze, `select.value`, `selectedIndex`
 * i zdarzenia `input`/`change` działają jak dotąd, więc skrypty stron nie wiedzą o nakładce. Skrypt dokłada
 * nad nim przycisk (ikona, wartość, strzałka) i listę w natywnym `popover="auto"` (Esc i klik obok zamykają),
 * a sam select chowa przez `visibility: hidden` — zostaje w tej samej komórce siatki i dalej wyznacza szerokość
 * pola (najdłuższa opcja), więc po wczytaniu skryptu nic się nie przesuwa.
 *
 * - Wyszukiwanie: pole nad listą (bez polskich znaków, `fold`), gdy opcji jest co najmniej SEARCH_MIN albo
 *   `data-search="true"`; `data-search="false"` wyłącza. Słowa spoza etykiety: `data-keywords` na <option>.
 * - Ikony z <option>: `data-icon` (ikona ze sprite'a, `src/icons.ts`) albo `data-img` (adres obrazka)
 *   z `data-img-kind` = `flag` | `logo` | `plain`.
 * - Grupy <optgroup> → nagłówki grup; `disabled` na opcji → pozycja wyszarzona i pomijana.
 * - Skrypt strony może zmienić `select.value` / `selectedIndex` albo podmienić opcje (innerHTML) — przycisk
 *   i lista nadążają same; `select.focus()` przenosi fokus na przycisk.
 * - Klawiatura: na przycisku ↓/↑ otwierają, litera otwiera i wpisuje ją w pole szukania (bez pola: skok do
 *   pozycji); w liście ↑/↓, PgUp/PgDn, Home/End, Enter wybiera, Esc zamyka. Na dotyku pole szukania nie
 *   dostaje fokusu samo (klawiatura zasłoniłaby listę).
 */
import { fold } from '@/lib/format';

/** od tylu opcji lista dostaje pole szukania */
const SEARCH_MIN = 15;

const TEXT = {
  pl: { search: 'Szukaj', placeholder: 'Szukaj…', empty: 'Brak wyników' },
  en: { search: 'Search', placeholder: 'Search…', empty: 'No results' },
};

const SVG = 'http://www.w3.org/2000/svg';
const VALUE = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!;
const INDEX = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex')!;
const coarse = matchMedia('(pointer: coarse)');
let count = 0;

function spriteIcon(name: string, cls: string, size: number) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', cls);
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG, 'use');
  use.setAttribute('href', `#i-${name}`);
  svg.append(use);
  return svg;
}

/** ikona opcji: ze sprite'a albo obrazek (flaga, logo) — zawsze dekoracja, nazwa stoi obok */
function iconOf(o: HTMLOptionElement): Element | null {
  const { icon, img, imgKind = 'plain' } = o.dataset;
  if (icon) return spriteIcon(icon, 'zsel__ico', 18);
  if (!img) return null;
  const el = document.createElement('img');
  el.className = `zsel__img zsel__img--${imgKind}`;
  el.src = img;
  el.alt = '';
  el.decoding = 'async';
  return el;
}

class ZlSelect extends HTMLElement {
  private select!: HTMLSelectElement;
  private btn!: HTMLButtonElement;
  private face!: HTMLSpanElement;
  private pop!: HTMLDivElement;
  private searchBox!: HTMLDivElement;
  private input!: HTMLInputElement;
  private list!: HTMLDivElement;
  private empty!: HTMLParagraphElement;
  private text = TEXT.pl;
  private uid = '';
  private ready = false;
  /** opcje listy w kolejności, z tekstem do wyszukiwania */
  private items: { el: HTMLElement; hay: string }[] = [];
  private active: HTMLElement | null = null;
  /** lista do przebudowy (zmieniły się opcje) */
  private dirty = true;
  private searchable = false;
  /** znak wpisany na zamkniętym przycisku — trafia do pola szukania albo skacze do pozycji */
  private seed = '';
  private typed = '';
  private typedAt = 0;

  connectedCallback() {
    if (this.ready) return;
    const select = this.querySelector<HTMLSelectElement>(':scope > select');
    if (!select) return;
    this.ready = true;
    this.select = select;
    this.uid = `zsel-${++count}`;
    this.text = (this.closest('[lang]')?.getAttribute('lang') ?? 'pl').startsWith('en') ? TEXT.en : TEXT.pl;
    this.build();
    this.patch();
    this.sync();
    this.classList.add('is-ready');
  }

  /** przycisk i lista obok natywnego selecta */
  private build() {
    const { uid, text } = this;
    const name = this.labelText();

    this.btn = document.createElement('button');
    this.btn.type = 'button';
    this.btn.className = 'zsel__btn';
    this.btn.setAttribute('aria-haspopup', 'listbox');
    this.btn.setAttribute('aria-expanded', 'false');
    this.btn.setAttribute('aria-controls', `${uid}-list`);
    this.btn.setAttribute('popovertarget', `${uid}-pop`);
    this.btn.style.setProperty('anchor-name', `--${uid}`);
    // nazwa dla czytnika: „Kraj 2: Niemcy” — etykieta pola + widoczna wartość
    if (name) {
      const sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = `${name}: `;
      this.btn.append(sr);
    }
    this.face = document.createElement('span');
    this.face.className = 'zsel__face';
    const chev = document.createElementNS(SVG, 'svg');
    chev.setAttribute('class', 'zsel__chev');
    chev.setAttribute('width', '10');
    chev.setAttribute('height', '6');
    chev.setAttribute('viewBox', '0 0 10 6');
    chev.setAttribute('aria-hidden', 'true');
    chev.innerHTML = '<path d="m1 1 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5"/>';
    this.btn.append(this.face, chev);

    this.pop = document.createElement('div');
    this.pop.className = 'zsel__pop';
    this.pop.id = `${uid}-pop`;
    this.pop.setAttribute('popover', 'auto');
    this.pop.style.setProperty('position-anchor', `--${uid}`);

    this.searchBox = document.createElement('div');
    this.searchBox.className = 'zsel__search';
    this.searchBox.append(spriteIcon('search', 'zsel__ico', 16));
    this.input = document.createElement('input');
    this.input.type = 'text';
    this.input.className = 'zsel__input';
    this.input.placeholder = text.placeholder;
    this.input.autocomplete = 'off';
    this.input.spellcheck = false;
    this.input.setAttribute('role', 'combobox');
    this.input.setAttribute('aria-autocomplete', 'list');
    this.input.setAttribute('aria-expanded', 'true');
    this.input.setAttribute('aria-controls', `${uid}-list`);
    this.input.setAttribute('aria-label', name ? `${text.search}: ${name}` : text.search);
    this.input.setAttribute('enterkeyhint', 'done');
    this.searchBox.append(this.input);

    this.list = document.createElement('div');
    this.list.className = 'zsel__list';
    this.list.id = `${uid}-list`;
    this.list.tabIndex = -1;
    this.list.setAttribute('role', 'listbox');
    if (name) this.list.setAttribute('aria-label', name);

    this.empty = document.createElement('p');
    this.empty.className = 'zsel__empty';
    this.empty.setAttribute('role', 'status');

    this.pop.append(this.searchBox, this.list, this.empty);
    this.append(this.btn, this.pop);

    this.btn.addEventListener('keydown', (e) => this.onButtonKey(e));
    this.pop.addEventListener('beforetoggle', (e) => { if ((e as ToggleEvent).newState === 'open') this.prepare(); });
    this.pop.addEventListener('toggle', (e) => this.onToggle((e as ToggleEvent).newState === 'open'));
    // fokus poza listą (Tab, klik w inne pole) zamyka ją; klik obok bez fokusu zamyka sam popover
    this.pop.addEventListener('focusout', (e) => {
      const to = e.relatedTarget as Node | null;
      if (to && !this.pop.contains(to)) this.close(false);
    });
    // pole szukania to część nakładki, nie formularza strony — jego zdarzenia nie wychodzą wyżej
    this.input.addEventListener('input', (e) => { e.stopPropagation(); this.filter(this.input.value); });
    this.input.addEventListener('change', (e) => e.stopPropagation());
    this.input.addEventListener('keydown', (e) => this.onListKey(e));
    this.list.addEventListener('keydown', (e) => this.onListKey(e));
    // mysz: podświetlenie pod kursorem, klik wybiera; mousedown nie zabiera fokusu polu szukania
    this.list.addEventListener('mousedown', (e) => e.preventDefault());
    this.list.addEventListener('pointermove', (e) => {
      const el = this.optionAt(e.target);
      if (el && el !== this.active && !this.isDisabled(el)) this.setActive(el, false);
    });
    this.list.addEventListener('click', (e) => {
      const el = this.optionAt(e.target);
      // preventDefault: lista stoi w <label> — klik nie ma przejść na ukryty select
      e.preventDefault();
      if (el) this.choose(el);
    });

    // etykieta pola: klik w jej tekst przenosi fokus na przycisk (ukryty select fokusu nie przyjmie)
    for (const label of this.select.labels ?? []) {
      label.addEventListener('click', (e) => {
        if (this.contains(e.target as Node)) return;
        e.preventDefault();
        this.btn.focus();
      });
    }
    this.select.form?.addEventListener('reset', () => setTimeout(() => this.sync()));
    this.select.addEventListener('change', () => this.sync());
    new MutationObserver(() => {
      this.dirty = true;
      this.sync();
      if (this.isOpen()) { this.render(); this.filter(this.input.value); }
    }).observe(this.select, { childList: true, subtree: true, characterData: true, attributes: true });
  }

  /**
   * Zmiana wartości ze skryptu strony (`select.value = …`, `selectedIndex`) nie wysyła zdarzeń — przechwytujemy
   * ją na tym jednym selekcie, żeby przycisk pokazywał to samo. `focus()` idzie na przycisk.
   */
  private patch() {
    const sync = () => this.sync();
    Object.defineProperties(this.select, {
      value: { configurable: true, get(this: HTMLSelectElement) { return VALUE.get!.call(this); }, set(this: HTMLSelectElement, v: string) { VALUE.set!.call(this, v); sync(); } },
      selectedIndex: { configurable: true, get(this: HTMLSelectElement) { return INDEX.get!.call(this); }, set(this: HTMLSelectElement, v: number) { INDEX.set!.call(this, v); sync(); } },
    });
    this.select.focus = (options?: FocusOptions) => this.btn.focus(options);
  }

  /** etykieta pola: aria-label, aria-labelledby albo tekst <label> bez samego pola */
  private labelText() {
    const s = this.select;
    const aria = s.getAttribute('aria-label');
    if (aria) return aria.trim();
    const by = s.getAttribute('aria-labelledby');
    const raw = by
      ? by.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ')
      : (() => {
        const label = s.labels?.[0];
        if (!label) return '';
        const copy = label.cloneNode(true) as HTMLElement;
        copy.querySelectorAll('zl-select, select').forEach((n) => n.remove());
        return copy.textContent ?? '';
      })();
    return raw.replace(/\s+/g, ' ').trim().replace(/:$/, '');
  }

  /** przycisk i stan listy zgodne z natywnym selectem */
  private sync() {
    if (!this.ready) return;
    const o = this.select.selectedOptions[0];
    const face: Node[] = [];
    if (o) {
      const icon = iconOf(o);
      if (icon) face.push(icon);
      const t = document.createElement('span');
      t.className = 'zsel__text';
      t.textContent = o.label;
      face.push(t);
    }
    this.face.replaceChildren(...face);
    this.btn.disabled = this.select.disabled;
    if (!this.dirty) {
      const i = INDEX.get!.call(this.select);
      for (const { el } of this.items) el.setAttribute('aria-selected', String(Number(el.dataset.i) === i));
    }
  }

  private render() {
    const frag = document.createDocumentFragment();
    this.items = [];
    let n = 0;
    const option = (o: HTMLOptionElement) => {
      const el = document.createElement('div');
      el.className = 'zsel__opt';
      el.id = `${this.uid}-o${o.index}`;
      el.dataset.i = String(o.index);
      el.setAttribute('role', 'option');
      el.setAttribute('aria-selected', String(o.selected));
      if (o.disabled) el.setAttribute('aria-disabled', 'true');
      else n++;
      const icon = iconOf(o);
      if (icon) el.append(icon);
      const t = document.createElement('span');
      t.className = 'zsel__text';
      t.textContent = o.label;
      el.append(t, spriteIcon('check', 'zsel__check', 16));
      this.items.push({ el, hay: fold(`${o.label} ${o.dataset.keywords ?? ''}`) });
      return el;
    };
    for (const child of this.select.children) {
      if (child instanceof HTMLOptGroupElement) {
        const group = document.createElement('div');
        const head = document.createElement('div');
        head.className = 'zsel__ghead';
        head.id = `${this.uid}-g${frag.childNodes.length}`;
        head.setAttribute('role', 'presentation');
        head.textContent = child.label;
        group.setAttribute('role', 'group');
        group.setAttribute('aria-labelledby', head.id);
        group.append(head);
        for (const o of child.children) if (o instanceof HTMLOptionElement && !o.hidden) group.append(option(o));
        frag.append(group);
      } else if (child instanceof HTMLOptionElement && !child.hidden) {
        frag.append(option(child));
      }
    }
    this.list.replaceChildren(frag);
    const mode = this.dataset.search;
    this.searchable = mode === 'true' || (mode !== 'false' && n >= SEARCH_MIN);
    this.searchBox.hidden = !this.searchable;
    this.dirty = false;
  }

  /** przed otwarciem: świeża lista, puste pole szukania (albo wpisany znak), aktywna = wybrana */
  private prepare() {
    if (this.dirty) this.render();
    const seed = this.seed;
    this.seed = '';
    this.input.value = this.searchable ? seed : '';
    this.filter(this.input.value);
    if (!this.searchable && seed) this.typeahead(seed);
  }

  private onToggle(open: boolean) {
    this.btn.setAttribute('aria-expanded', String(open));
    if (open) {
      const typing = this.input.value !== '';
      const target = this.searchable && (typing || !coarse.matches) ? this.input : this.list;
      target.focus({ preventScroll: true });
      if (target === this.input) this.input.setSelectionRange(this.input.value.length, this.input.value.length);
      this.fit();
      this.reveal();
      return;
    }
    const focus = document.activeElement;
    if (this.isConnected && (!focus || focus === document.body || this.pop.contains(focus))) this.btn.focus({ preventScroll: true });
  }

  private isOpen() {
    return this.pop.matches(':popover-open');
  }

  private open(seed = '') {
    if (this.btn.disabled || this.isOpen()) return;
    this.seed = seed;
    this.pop.showPopover();
  }

  private close(focusButton: boolean) {
    if (this.isOpen()) this.pop.hidePopover();
    if (focusButton && this.isConnected) this.btn.focus({ preventScroll: true });
  }

  private choose(el: HTMLElement) {
    if (this.isDisabled(el)) return;
    const i = Number(el.dataset.i);
    // najpierw zamknięcie — skrypt strony, który na `change` przerysuje pole i przeniesie fokus, ma ostatnie słowo
    this.close(true);
    if (i === INDEX.get!.call(this.select)) return;
    INDEX.set!.call(this.select, i);
    this.sync();
    this.select.dispatchEvent(new Event('input', { bubbles: true }));
    this.select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  private filter(query: string) {
    const terms = fold(query).split(/\s+/).filter(Boolean);
    let first: HTMLElement | null = null;
    let shown = 0;
    for (const { el, hay } of this.items) {
      const hit = terms.every((t) => hay.includes(t));
      el.hidden = !hit;
      if (!hit) continue;
      shown++;
      if (!first && !this.isDisabled(el)) first = el;
    }
    for (const g of this.list.querySelectorAll<HTMLElement>(':scope > [role="group"]')) {
      g.hidden = !g.querySelector('[role="option"]:not([hidden])');
    }
    this.empty.textContent = shown ? '' : this.text.empty;
    const selected = this.items.find(({ el }) => !el.hidden && el.getAttribute('aria-selected') === 'true')?.el;
    this.setActive(terms.length ? first : (selected ?? first), false);
  }

  private setActive(el: HTMLElement | null, scroll = true) {
    this.active?.classList.remove('is-active');
    this.active = el;
    for (const host of [this.input, this.list]) {
      if (el) host.setAttribute('aria-activedescendant', el.id);
      else host.removeAttribute('aria-activedescendant');
    }
    if (!el) return;
    el.classList.add('is-active');
    if (scroll) this.reveal();
  }

  /** wysokość listy = pełne pozycje w miejscu, które zostawia max-height okienka (mierzone, bo zależą od rozmiaru
   *  tekstu i nagłówków grup); przy liście skróconej wyszukiwaniem — wielokrotność wiersza */
  private fit() {
    const l = this.list;
    l.style.maxHeight = '';
    const max = parseFloat(getComputedStyle(this.pop).maxHeight);
    const items = [...l.querySelectorAll<HTMLElement>('.zsel__ghead, .zsel__opt')].filter((el) => el.offsetHeight > 0);
    if (!Number.isFinite(max) || !items.length) return;
    const room = max - (this.pop.offsetHeight - l.clientHeight); // bez pola szukania i ramek
    let height = 0;
    if (l.scrollHeight > room) {
      for (const el of items) if (el.offsetTop + el.offsetHeight <= room) height = el.offsetTop + el.offsetHeight;
    } else {
      const row = Math.min(...items.filter((el) => el.classList.contains('zsel__opt')).map((el) => el.offsetHeight));
      if (Number.isFinite(row)) height = Math.max(1, Math.floor(room / row)) * row;
    }
    if (height) l.style.maxHeight = `${height}px`;
  }

  /** aktywna pozycja w polu widzenia listy (bez przewijania strony — lista stoi w warstwie popovera);
   *  przewija tylko do początków wierszy, zgodnie z przyciąganiem w CSS */
  private reveal() {
    const el = this.active;
    if (!el) return;
    const l = this.list;
    const bottom = el.offsetTop + el.offsetHeight;
    // pierwsza pozycja grupy odsłania też nagłówek grupy
    const head = el.previousElementSibling?.classList.contains('zsel__ghead') ? el.previousElementSibling as HTMLElement : null;
    const from = head ? head.offsetTop : el.offsetTop;
    if (from < l.scrollTop) l.scrollTop = from;
    else if (bottom > l.scrollTop + l.clientHeight) {
      const min = bottom - l.clientHeight;
      const stop = [...l.querySelectorAll<HTMLElement>('.zsel__ghead, .zsel__opt')]
        .find((s) => s.offsetHeight > 0 && s.offsetTop >= min);
      l.scrollTop = stop ? stop.offsetTop : min;
    }
  }

  private enabled() {
    return this.items.map(({ el }) => el).filter((el) => !el.hidden && !this.isDisabled(el));
  }

  private move(delta: number) {
    const all = this.enabled();
    if (!all.length) return;
    const at = this.active ? all.indexOf(this.active) : -1;
    let i: number;
    if (delta === Infinity) i = all.length - 1;
    else if (delta === -Infinity) i = 0;
    else if (at < 0) i = delta > 0 ? 0 : all.length - 1;
    else i = Math.min(all.length - 1, Math.max(0, at + delta));
    this.setActive(all[i]);
  }

  /** skok do pozycji zaczynającej się od wpisanych liter (lista bez pola szukania) */
  private typeahead(char: string) {
    const now = Date.now();
    const recent = now - this.typedAt < 700;
    // ta sama litera kilka razy z rzędu przechodzi po kolejnych pozycjach na tę literę
    this.typed = recent && this.typed !== char ? this.typed + char : char;
    this.typedAt = now;
    const want = fold(this.typed);
    const all = this.enabled();
    const at = this.active ? all.indexOf(this.active) : -1;
    const start = want.length === 1 ? at + 1 : Math.max(at, 0);
    const order = [...all.slice(start), ...all.slice(0, start)];
    const hit = order.find((el) => fold(el.textContent ?? '').startsWith(want));
    if (hit) this.setActive(hit);
  }

  private onButtonKey(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.open();
    } else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      this.open(e.key);
    }
  }

  private onListKey(e: KeyboardEvent) {
    const inInput = e.target === this.input;
    switch (e.key) {
      case 'ArrowDown': this.move(1); break;
      case 'ArrowUp':
        if (e.altKey && this.active) this.choose(this.active);
        else this.move(-1);
        break;
      case 'PageDown': this.move(10); break;
      case 'PageUp': this.move(-10); break;
      case 'Home': case 'End':
        if (inInput) return;
        this.move(e.key === 'Home' ? -Infinity : Infinity);
        break;
      case 'Enter':
        // Enter w polu szukania nie wysyła formularza strony
        if (this.active) this.choose(this.active);
        break;
      case 'Escape':
        e.stopPropagation();
        this.close(true);
        break;
      case ' ':
        if (inInput) return;
        if (this.active) this.choose(this.active);
        break;
      case 'Tab':
        return;
      default:
        if (!inInput && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) this.typeahead(e.key);
        else return;
    }
    e.preventDefault();
  }

  private optionAt(target: EventTarget | null) {
    return (target as Element | null)?.closest<HTMLElement>('[role="option"]') ?? null;
  }

  private isDisabled(el: HTMLElement) {
    return el.getAttribute('aria-disabled') === 'true';
  }
}

if (!customElements.get('zl-select')) customElements.define('zl-select', ZlSelect);
