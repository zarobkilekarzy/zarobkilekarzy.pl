/** Prawa pacjenta (PL i EN): kotwice otwierają odpowiedzi, „Wyślij tę odpowiedź”, wydruk z rozwiniętymi odpowiedziami. */
import { hashId } from './anchors';
import { copyText, flashLabel } from './clipboard';

const TEXT = document.documentElement.lang.startsWith('en')
  ? { copied: 'Link copied — paste it into a message', failed: 'Copy the address from the browser bar' }
  : { copied: 'Link skopiowany — wklej go w wiadomości', failed: 'Skopiuj adres z paska przeglądarki' };

// Kotwica do odpowiedzi lub sytuacji otwiera ją (także przy wejściu z linku od kogoś)
const openTarget = (hash: string) => {
  if (!hash || hash.length < 2) return;
  const el = document.getElementById(hashId(hash));
  if (!el) return;
  const details = el instanceof HTMLDetailsElement ? el : el.querySelector('details');
  if (details) details.open = true;
};
openTarget(location.hash);
window.addEventListener('hashchange', () => openTarget(location.hash));
document.addEventListener('click', (e) => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
  if (link && !link.hasAttribute('data-share')) openTarget(link.hash);
});

// „Wyślij tę odpowiedź”: arkusz udostępniania na telefonie, w innym razie kopia linku
document.addEventListener('click', async (e) => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[data-share]');
  if (!link) return;
  e.preventDefault();
  const href = new URL(link.hash, location.href).href;
  history.replaceState(null, '', link.hash);
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title: link.dataset.share, url: href }); } catch { /* anulowane */ }
    return;
  }
  const label = link.querySelector<HTMLElement>('[data-share-label]');
  const ok = await copyText(href);
  if (label) flashLabel(label, ok ? TEXT.copied : TEXT.failed);
});

// Wydruk strony: wszystkie odpowiedzi rozwinięte, po wydruku stan jak przed nim
let opened: HTMLDetailsElement[] = [];
window.addEventListener('beforeprint', () => {
  opened = [...document.querySelectorAll<HTMLDetailsElement>('.pp details:not([open])')];
  opened.forEach((d) => { d.open = true; });
});
window.addEventListener('afterprint', () => {
  opened.forEach((d) => { d.open = false; });
  opened = [];
});
