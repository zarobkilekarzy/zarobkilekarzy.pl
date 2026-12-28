/**
 * Napisy skryptów działających w przeglądarce (kotwice, zaznaczenie, kopiowanie). Język strony
 * czytamy z <html lang> — ustawia go BaseLayout z adresu (src/i18n/locales.ts).
 */
import type { Lang, Locale } from './locales';

/** Język treści; strony hiszpańskie mają szkielet po angielsku, stąd osobne `pageLocale()`. */
const pageLang = (): Lang => {
  const { lang } = document.documentElement;
  return lang.startsWith('es') ? 'es' : lang.startsWith('en') ? 'en' : 'pl';
};

export const pageLocale = (): Locale => (pageLang() === 'pl' ? 'pl' : 'en');

const strings = {
  pl: {
    sectionLink: 'Kopiuj link do tej sekcji',
    sectionCopied: 'Skopiowano link',
    sectionInBar: 'Link jest w pasku adresu',
    sectionCopiedAnnounce: 'Link do sekcji skopiowany',
    sectionInBarAnnounce: 'Link do sekcji jest w pasku adresu',
    copyLink: 'Kopiuj link',
    copied: 'Skopiowano ✓',
    failed: 'Nie udało się',
    quoteCopiedAnnounce: 'Link do zaznaczonego fragmentu skopiowany',
    quoteFailedAnnounce: 'Nie udało się skopiować linku',
  },
  en: {
    sectionLink: 'Copy a link to this section',
    sectionCopied: 'Link copied',
    sectionInBar: 'The link is in the address bar',
    sectionCopiedAnnounce: 'Link to the section copied',
    sectionInBarAnnounce: 'The link to the section is in the address bar',
    copyLink: 'Copy link',
    copied: 'Copied ✓',
    failed: 'Could not copy',
    quoteCopiedAnnounce: 'Link to the selected passage copied',
    quoteFailedAnnounce: 'Could not copy the link',
  },
  es: {
    sectionLink: 'Copiar el enlace a esta sección',
    sectionCopied: 'Enlace copiado',
    sectionInBar: 'El enlace está en la barra de direcciones',
    sectionCopiedAnnounce: 'Enlace a la sección copiado',
    sectionInBarAnnounce: 'El enlace a la sección está en la barra de direcciones',
    copyLink: 'Copiar enlace',
    copied: 'Copiado ✓',
    failed: 'No se pudo copiar',
    quoteCopiedAnnounce: 'Enlace al fragmento seleccionado copiado',
    quoteFailedAnnounce: 'No se pudo copiar el enlace',
  },
} satisfies Record<Lang, Record<string, string>>;

export const clientUi = () => strings[pageLang()];
