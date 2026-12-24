// Captures de stories par thème et comparaison au pixel (CA-1 de docs/specs/2026-12-theme-relief-surfaces.md). Hors de `npm run qa`.
//   node tools/qa/themes-pixels.mjs shoot <storybook construit> <dossier de sortie> <theme[,theme…]> [--css fichier.css]…
//     `default`, `dark` : thèmes du kit ; tout autre nom : un thème dont la feuille est donnée par --css (lc-tokens build).
//   node tools/qa/themes-pixels.mjs compare <dossier avant> <dossier après>   code 1 si un pixel diffère ou si une capture manque.
// Comparer : construire Storybook avant le changement (`npx ng run ui-angular:build-storybook --output-dir=<a>`), puis après.
import { mkdir, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { launch } from './launch.mjs';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';

export const STORIES = [
  'buttons-button--variants', 'buttons-button--states', 'buttons-button--pressed', 'forms-switch--states',
  'forms-segmented-control--playground', 'forms-segmented-control--with-icons', 'forms-form-field--complete-form',
  'forms-combobox--states', 'forms-message-composer--playground', 'feedback-badge--by-kind', 'data-data-table--playground',
  'data-data-table--active-filters', 'data-table--playground', 'data-table--groups-and-totals', 'data-filter-bar--active',
  'qa-data-table-cards--acceptance', 'data-kpi-card--relief', 'data-kpi-card--filled', 'data-kpi-card--row', 'layout-card--linked-cards', 'layout-card--card-grid',
  'forms-password-input--states', 'forms-date-input--calendar-states', 'data-data-table--phone',
  'data-data-table--always-chips', 'data-filter-bar--phone', 'data-filter-bar--above-tiles', 'data-table-collapsible-cards--collapsible-cards',
  'forms-choice-card--playground', 'forms-choice-card--disabled', 'forms-file-upload--empty', 'forms-date-range-input--closed-empty', 'overlays-dialog-side-panel--opens-at-start',
  'navigation-nav-item--playground', 'navigation-nav-item--active-chosen-by-the-application', 'navigation-nav-list--playground', 'navigation-nav-list--three-levels', 'navigation-nav-list--collapsed',
  'layout-app-shell--playground', 'layout-app-shell--sticky-navigation', 'layout-app-shell--collapsible-search', 'layout-app-shell--page-header', 'layout-app-shell--themed-header',
  'forms-checkbox--states', 'forms-choice-card--invalid', 'forms-slider--states', 'forms-slider--marks', 'feedback-progress-bar--values', 'navigation-stepper--playground', 'navigation-stepper--with-error', 'forms-icon-picker--playground',
  'forms-list-editor--playground', 'data-table--selection-and-tones', 'forms-file-upload--uploading',
  'layout-page--with-actions-and-toolbar', 'qa-layout-app-shell-tab-bar--tab-bar', 'qa-thèmes-effets-et-décor--cadre',
];
const VIEWPORTS = { 1440: { width: 1440, height: 900 }, 390: { width: 390, height: 844 } };

async function shoot(storybook, out, themes, sheets) {
  const css = (await Promise.all(sheets.map((file) => readFile(file, 'utf8')))).join('\n');
  await mkdir(out, { recursive: true });
  const server = await staticServer(storybook, { base: null });
  const browser = await launch();
  let failed = 0;
  for (const [width, viewport] of Object.entries(VIEWPORTS)) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    const page = await context.newPage();
    // Heure fixe : les stories datées (calendrier, « aujourd'hui ») rendent pareil d'un jour à l'autre.
    await page.clock.setFixedTime(new Date('2026-12-15T10:00:00Z'));
    for (const theme of themes) {
      const base = theme === 'dark' ? 'dark' : 'default';
      for (const id of STORIES) {
        try {
          await page.goto(`${server.base}/iframe.html?id=${id}&viewMode=story&globals=theme:${base}`);
          await page.waitForSelector('body.sb-show-main #storybook-root > *', { timeout: 20000 });
          if (css) await page.addStyleTag({ content: css });
          if (theme !== base) await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme);
          await page.evaluate(() => document.fonts.ready);
          await calm(page, 400);
          await page.screenshot({ path: path.join(out, `${theme}__${width}__${id}.png`), fullPage: true, animations: 'disabled', caret: 'hide' });
        } catch (error) {
          failed++;
          console.log(`KO ${theme} ${width} ${id} : ${String(error.message).split('\n')[0]}`);
        }
      }
    }
    await context.close();
  }
  await browser.close();
  server.close();
  console.log(`${Object.keys(VIEWPORTS).length * themes.length * STORIES.length - failed} captures dans ${out}, ${failed} échec(s)`);
  process.exit(failed ? 1 : 0);
}

async function compare(before, after) {
  const [a, b] = await Promise.all([before, after].map(async (dir) => (await readdir(dir)).filter((f) => f.endsWith('.png'))));
  const browser = await launch();
  const page = await browser.newPage();
  let different = 0;
  for (const name of new Set([...a, ...b])) {
    if (!a.includes(name) || !b.includes(name)) { different++; console.log(`KO ${name} : absente d'un côté`); continue; }
    const [one, two] = await Promise.all([before, after].map((dir) => readFile(path.join(dir, name))));
    if (one.equals(two)) continue;
    const pixels = await page.evaluate(async (sources) => {
      const [x, y] = await Promise.all(sources.map(async (src) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        const canvas = new OffscreenCanvas(image.width, image.height);
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height);
      }));
      if (x.width !== y.width || x.height !== y.height) return -1;
      let count = 0;
      for (let i = 0; i < x.data.length; i += 4) {
        if (x.data[i] !== y.data[i] || x.data[i + 1] !== y.data[i + 1] || x.data[i + 2] !== y.data[i + 2]) count++;
      }
      return count;
    }, [one, two].map((buffer) => `data:image/png;base64,${buffer.toString('base64')}`));
    if (pixels === 0) continue;
    different++;
    console.log(`KO ${name} : ${pixels < 0 ? 'tailles différentes' : `${pixels} pixels`}`);
  }
  await browser.close();
  console.log(`${new Set([...a, ...b]).size} captures comparées, ${different} différente(s)`);
  process.exit(different ? 1 : 0);
}

const [command, ...args] = process.argv.slice(2);
const sheets = [];
for (let i = args.indexOf('--css'); i >= 0; i = args.indexOf('--css')) sheets.push(args.splice(i, 2)[1]);
if (command === 'shoot' && args.length === 3) await shoot(args[0], args[1], args[2].split(','), sheets);
else if (command === 'compare' && args.length === 2) await compare(args[0], args[1]);
else { console.log('usage : shoot <storybook> <sortie> <themes> [--css f]… | compare <avant> <après>'); process.exit(2); }
