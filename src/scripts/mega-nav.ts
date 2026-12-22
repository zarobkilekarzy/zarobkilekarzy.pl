/**
 * Jumbo menu polskiego nagłówka (site/MegaNav): przyciski z panelami, przyciemnienie strony pod panelem.
 * Dołączany w BaseLayout na końcu <body>, nie w komponencie — Safari maluje pierwszą klatkę na pierwszym
 * <script> w treści, a skrypt w środku nagłówka urywał go przed przyciskami narzędzi.
 * Dział z własną stroną to link i przycisk obok siebie: mysz otwiera panel najechaniem, a kliknięcie w nazwę prowadzi na
 * stronę działu; dotykiem pierwsze stuknięcie otwiera panel, drugie prowadzi na stronę; z klawiatury link i przycisk osobno.
 * Na stronach bez jumbo menu (angielskie) nic nie robi.
 */
const nav = document.querySelector<HTMLElement>('[data-mnav]');

if (nav) {
  const buttons = [...nav.querySelectorAll<HTMLButtonElement>('[data-mnav-btn]')];
  const scrim = nav.querySelector<HTMLElement>('[data-mnav-scrim]')!;
  const panelOf = (b: HTMLButtonElement) => document.getElementById(b.getAttribute('aria-controls')!)!;
  /** cała pozycja menu: link z przyciskiem albo sam przycisk (Tematy, Narzędzia) */
  const itemOf = (b: HTMLButtonElement) => b.closest<HTMLElement>('[data-mnav-item]') ?? b;
  const linkOf = (b: HTMLButtonElement) => itemOf(b).querySelector<HTMLAnchorElement>('[data-mnav-go]');
  const isMouse = (e: PointerEvent) => e.pointerType === 'mouse';

  let timer: number | undefined;
  const later = (fn: () => void, ms: number) => {
    clearTimeout(timer);
    timer = window.setTimeout(fn, ms);
  };
  // Panel otwarty najechaniem: pierwsze kliknięcie w jego przycisk zostawia go otwartym. Najechanie otwiera po 140 ms,
  // a kliknięcie przychodzi zwykle później — bez tego zamykałoby panel, który użytkownik właśnie chciał otworzyć.
  let byHover: HTMLButtonElement | null = null;
  // Panel otwarty z klawiatury: przyciemnienie pojawia się pod nieruchomym kursorem, a to nie jest zjazd z menu
  let byKey = false;

  const open = (b: HTMLButtonElement | null, hover = false) => {
    for (const x of buttons) {
      const on = x === b;
      x.setAttribute('aria-expanded', String(on));
      panelOf(x).hidden = !on;
    }
    nav.classList.toggle('is-open', !!b);
    scrim.hidden = !b;
    byHover = b && hover ? b : null;
    byKey = false;
  };
  const current = () => buttons.find((b) => b.getAttribute('aria-expanded') === 'true') ?? null;

  // Po kliknięciu w dział kursor na nowej stronie nadal stoi na tej samej pozycji, a przeglądarka zgłasza to jako najechanie.
  // Panel zasłoniłby stronę, którą czytelnik właśnie otworzył, więc czeka, aż kursor zjedzie z pozycji.
  const CLICKED = 'zl-mnav-clicked';
  let held: HTMLButtonElement | null = null;
  try {
    if (sessionStorage.getItem(CLICKED) === location.pathname) held = buttons.find((b) => linkOf(b)?.pathname === location.pathname) ?? null;
    sessionStorage.removeItem(CLICKED);
  } catch { /* bez pamięci sesji panel po prostu się otworzy */ }
  // ruch poza pozycją, nie `pointerleave`: gdy kursor nie drgnął od wczytania strony, przeglądarka nie zgłasza zjechania
  if (held) {
    const item = itemOf(held);
    const release = (e: PointerEvent) => {
      if (item.contains(e.target as Node)) return;
      held = null;
      document.removeEventListener('pointermove', release);
    };
    document.addEventListener('pointermove', release);
  }

  for (const b of buttons) {
    const item = itemOf(b);
    const link = linkOf(b);
    let touch = false;
    link?.addEventListener('pointerdown', (e) => { touch = !isMouse(e); });
    link?.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      clearTimeout(timer);
      // detail 0 = Enter na klawiaturze: zawsze prowadzi na stronę działu
      if (touch && e.detail && current() !== b) {
        e.preventDefault();
        open(b);
        return;
      }
      if (touch || !e.detail) return;
      try { sessionStorage.setItem(CLICKED, link.pathname); } catch { /* jak wyżej */ }
    });
    b.addEventListener('click', (e) => {
      clearTimeout(timer);
      if (current() === b && byHover === b) {
        byHover = null;
        return;
      }
      open(current() === b ? null : b);
      byKey = !e.detail;
    });
    // kursor: najechanie otwiera po krótkiej chwili (bez migotania przy przejeżdżaniu nad paskiem)
    item.addEventListener('pointerenter', (e) => {
      if (isMouse(e) && held !== b) later(() => open(b, true), current() ? 0 : 140);
    });
    // powrót kursora na panel (np. po zjechaniu na przyciemnienie) odwołuje zamknięcie
    panelOf(b).addEventListener('pointerenter', (e) => {
      if (isMouse(e)) clearTimeout(timer);
    });
  }
  nav.addEventListener('pointerleave', (e) => {
    if (isMouse(e)) later(() => open(null), 260);
  });
  nav.addEventListener('pointerenter', () => clearTimeout(timer));
  // przyciemnienie leży w <nav>, więc zjazd kursorem na stronę to wejście na nie, nie wyjście z menu
  scrim.addEventListener('pointerenter', (e) => {
    if (isMouse(e) && !byKey) later(() => open(null), 260);
  });
  scrim.addEventListener('click', () => open(null));
  // fokus poza menu (Tab za ostatni link panelu) zamyka panel
  nav.addEventListener('focusout', (e) => {
    // bez nowego fokusu (klik w tło panelu) nic nie robimy; klik poza menu zamyka je niżej
    if (e.relatedTarget && !nav.contains(e.relatedTarget as Node)) open(null);
  });
  // Esc zamyka panel; fokus wraca na przycisk tylko wtedy, gdy był w menu (nie zabiera go innej warstwie)
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    const b = current();
    if (!b) return;
    const inside = nav.contains(document.activeElement);
    open(null);
    if (inside) b.focus();
  });
  document.addEventListener('click', (e) => {
    if (!nav.contains(e.target as Node)) open(null);
  });
  document.addEventListener('zl:search-open', () => open(null));
  // powrót przyciskiem „wstecz” pokazuje stronę z pamięci — bez panelu otwartego przed przejściem
  window.addEventListener('pagehide', () => {
    clearTimeout(timer);
    open(null);
  });
}
