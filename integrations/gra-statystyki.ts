/**
 * Statystyki gry „Następny, proszę”: ten sam skrypt Cloudflare Web Analytics co na stronach serwisu
 * (src/components/site/Analytics.astro). Gra leży w public/ jako gotowe pliki, więc Astro jej nie renderuje;
 * skrypt dopisujemy po buildzie do strony gry i do stron misji (ramek), dzięki czemu widać też,
 * ile razy uruchomiono każdą misję. Bez CF_WEB_ANALYTICS_TOKEN pliki zostają bez zmian.
 * `spa: false`: widoki gry po „#” to nie osobne odsłony.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import type { AstroIntegration } from 'astro';

export default function gameAnalytics(): AstroIntegration {
  return {
    name: 'zl-gra-statystyki',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const token = process.env.CF_WEB_ANALYTICS_TOKEN;
        if (!token) return;
        if (!/^[0-9a-f]+$/i.test(token)) throw new Error('CF_WEB_ANALYTICS_TOKEN: nieoczekiwany format');
        const beacon = `<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token, spa: false })}'></script>`;
        const game = new URL('nastepny-prosze/', dir);
        const missions = (await readdir(new URL('misje/', game))).filter((name) => name.endsWith('.html'));
        for (const file of [new URL('index.html', game), ...missions.map((name) => new URL(`misje/${name}`, game))]) {
          const html = await readFile(file, 'utf8');
          const end = html.lastIndexOf('</body>');
          if (end < 0) throw new Error(`${file.pathname}: brak </body>, nie ma gdzie dopisać statystyk`);
          await writeFile(file, html.slice(0, end) + beacon + html.slice(end));
        }
        logger.info(`statystyki dopisane do gry i ${missions.length} misji`);
      },
    },
  };
}
