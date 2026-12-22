/**
 * Jumbo menu polskiego nagłówka (site/MegaNav): przyciski z panelami, przyciemnienie strony pod panelem.
 * Dołączany w BaseLayout na końcu <body>, nie w komponencie — Safari maluje pierwszą klatkę na pierwszym
 * <script> w treści, a skrypt w środku nagłówka urywał go przed przyciskami narzędzi.
 * Na stronach bez jumbo menu (angielskie) nic nie robi.
 */
const nav = document.querySelector<HTMLElement>('[data-mnav]');

if (nav) {
  const buttons = [...nav.querySelectorAll<HTMLButtonElement>('[data-mnav-btn]')];
  const scrim = nav.querySelector<HTMLElement>('[data-mnav-scrim]')!;
  const panelOf = (b: HTMLButtonElement) => document.getElementById(b.getAttribute('aria-controls')!)!;
  const isMouse = (e: PointerEvent) => e.pointerType === 'mouse';

  let timer: number | undefined;
  const later = (fn: () => void, ms: number) => {
    clearTimeout(timer);
    timer = window.setTimeout(fn, ms);
  };
  // Panel otwarty najechaniem: pierwsze kliknięcie w jego przycisk zostawia go otwartym. Najechanie otwiera po 140 ms,
  // a kliknięcie przychodzi zwykle później — bez tego zamykałoby panel, który użytkownik właśnie chciał otworzyć.
  let byHover: HTMLButtonElement | null = null;

  const open = (b: HTMLButtonElement | null, hover = false) => {
    for (const x of buttons) {
      const on = x === b;
      x.setAttribute('aria-expanded', String(on));
      panelOf(x).hidden = !on;
    }
    nav.classList.toggle('is-open', !!b);
    scrim.hidden = !b;
    byHover = b && hover ? b : null;
  };
  const current = () => buttons.find((b) => b.getAttribute('aria-expanded') === 'true') ?? null;

  for (const b of buttons) {
    b.addEventListener('click', () => {
      clearTimeout(timer);
      if (current() === b && byHover === b) {
        byHover = null;
        return;
      }
      open(current() === b ? null : b);
    });
    // kursor: najechanie otwiera po krótkiej chwili (bez migotania przy przejeżdżaniu nad paskiem)
    b.addEventListener('pointerenter', (e) => {
      if (isMouse(e)) later(() => open(b, true), current() ? 0 : 140);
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
    if (isMouse(e)) later(() => open(null), 260);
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
}
