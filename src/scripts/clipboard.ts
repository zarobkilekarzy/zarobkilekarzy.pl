/** Schowek i komunikat dla czytników ekranu — wspólne dla kotwic nagłówków i linków do zaznaczenia. */

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false; // brak uprawnień albo kontekst niezabezpieczony
  }
}

const flashing = new WeakMap<HTMLElement, { label: string; timer: number }>();

/** Chwilowy napis na przycisku („Skopiowano”); kolejne kliknięcie przedłuża go, a wraca zawsze napis pierwotny. */
export function flashLabel(el: HTMLElement, text: string, ms = 2000, cls?: string) {
  const before = flashing.get(el);
  if (before) clearTimeout(before.timer);
  const label = before?.label ?? el.textContent ?? '';
  el.textContent = text;
  if (cls) el.classList.add(cls);
  const timer = window.setTimeout(() => {
    el.textContent = label;
    if (cls) el.classList.remove(cls);
    flashing.delete(el);
  }, ms);
  flashing.set(el, { label, timer });
}

let region: HTMLElement | undefined;

/** Grzeczny komunikat (role="status") — jeden wspólny region, tworzony przy pierwszym użyciu. */
export function announce(message: string) {
  if (!region) {
    region = document.createElement('div');
    region.className = 'sr-only';
    region.setAttribute('role', 'status');
    document.body.append(region);
  }
  const el = region;
  el.textContent = '';
  requestAnimationFrame(() => { el.textContent = message; });
}
