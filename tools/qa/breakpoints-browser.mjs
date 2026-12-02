// Acceptation navigateur de J1f-1, O6 / CA-6 (Chromium seul : `Page.setFontSizes` est une commande CDP) : les ruptures de largeur ne dépendent pas de la taille de police du navigateur.
//   node tools/qa/breakpoints-browser.mjs        Storybook statique (STORYBOOK_DIR ou dist/storybook)
// À 20 px de police par défaut et 800 px de large, 48em vaudrait 960 px : sur main, `lc-data-table` passe en cartes et le dialogue en feuille. Attendu : ni l'un ni l'autre (800 px > 768 px).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

/** Page à 800 px de large dont la taille de police par défaut du navigateur est `fontPx` ; le réglage CDP est posé avant la navigation. */
async function open(fontPx, story, ready) {
  const context = await browser.newContext({ viewport: { width: 800, height: 900 } });
  const page = await context.newPage();
  await (await context.newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: fontPx, fixed: fontPx } });
  await page.goto(`${server.base}/iframe.html?id=${story}&viewMode=story`);
  await page.waitForSelector(ready, { timeout: 20000 });
  const rootPx = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
  return { context, page, rootPx };
}

for (const fontPx of [16, 20]) {
  const table = await open(fontPx, 'data-data-table--playground', 'lc-data-table tbody tr');
  check(table.rootPx === `${fontPx}px`, `CA-6 [J1f-1] ${fontPx} px : la police par défaut du navigateur est bien réglée (témoin)`, table.rootPx);
  const funnels = await table.page.locator('lc-data-table .lc-data-table__funnel').count();
  check(funnels > 0, `CA-6 [J1f-1] ${fontPx} px de police, 800 px de large : lc-data-table n'est pas en cartes (entonnoirs de filtre présents)`, `${funnels} entonnoir(s)`);
  await table.context.close();

  const dialog = await open(fontPx, 'qa-overlays-motion-v2--overlays', '#qa-open-dialog');
  await dialog.page.click('#qa-open-dialog');
  await dialog.page.waitForSelector('[role="dialog"]', { timeout: 5000 }).catch(() => {});
  await dialog.page.waitForTimeout(800);
  const shown = await dialog.page.evaluate(() => ({ sheets: document.querySelectorAll('lc-sheet').length, cards: document.querySelectorAll('.cdk-overlay-container .lc-dialog-panel').length }));
  check(shown.sheets === 0 && shown.cards === 1, `CA-6 [J1f-1] ${fontPx} px de police, 800 px de large : un dialogue s'ouvre en carte, pas en feuille`, JSON.stringify(shown));
  await dialog.context.close();
}

await browser.close();
server.close();
console.log(failures ? `${failures} échec(s)` : 'tout est vert');
process.exit(failures > 0 ? 1 : 0);
