/**
 * Motyw, w jakim strona jest teraz wyświetlana: wybór z przełącznika (<html data-theme>), a bez niego ustawienie systemu —
 * ta sama reguła co w styles/tokens.css. Dla skryptów, które dobierają obraz do motywu.
 */
const system = matchMedia('(prefers-color-scheme: dark)');

export const isDarkTheme = (): boolean => {
  const own = document.documentElement.dataset.theme;
  return own ? own === 'dark' : system.matches;
};

/** Wywołuje `run` po każdej zmianie motywu (przełącznik albo system). */
export function onThemeChange(run: () => void) {
  new MutationObserver(run).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  system.addEventListener('change', run);
}
