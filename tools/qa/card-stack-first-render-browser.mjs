// CA-19 [J1e] : `lc-card-stack` à côté de `lc-card` non repliables ne déclenche aucune transition au premier rendu (spec 2026-12-corrections-audit-j1e, O9).
//   node tools/qa/card-stack-first-render-browser.mjs      Storybook statique (STORYBOOK_DIR ou dist/storybook)
// Story : QA/Layout/Card stack first render (`#before`, `#stack`, `#after`).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

for (const reducedMotion of ['no-preference', 'reduce']) {
  const context = await browser.newContext({ viewport: { width: 1100, height: 900 }, reducedMotion });
  const page = await context.newPage();
  // Posé avant tout script de la page : capte les transitions dès le premier rendu.
  await page.addInitScript(() => {
    window.__runs = [];
    document.addEventListener('transitionrun', (e) => {
      const card = e.target.closest?.('lc-card');
      if (card) window.__runs.push(`${card.id}:${e.target.className}:${e.propertyName}`);
    }, true);
  });
  await page.goto(`${server.base}/iframe.html?id=qa-layout-card-stack-first-render--page&viewMode=story`);
  await page.waitForSelector('#stack.lc-card-stack--ready', { timeout: 20000 });
  await page.waitForTimeout(600);
  const runs = await page.evaluate(() => window.__runs);
  const height = await page.$eval('#stack', (el) => el.getBoundingClientRect().height);
  check(runs.length === 0, `CA-19 [J1e] premier rendu (${reducedMotion}) : aucun transitionrun sur les cartes sœurs ni leur corps`, JSON.stringify(runs));
  const m = await page.$eval('#stack', (el) => {
    const hs = [...el.querySelectorAll('a[href]')].slice(0, 3).map((a) => a.getBoundingClientRect().height);
    return { gap: parseFloat(getComputedStyle(el).rowGap), block: parseFloat(el.style.getPropertyValue('--lc-card-stack-block-size')), sum: hs.reduce((a, b) => a + b, 0), n: hs.length };
  });
  check(m.n === 3 && m.gap > 0 && Math.abs(m.block - (m.sum + 2 * m.gap)) < 1, `CA-19 [J1e] premier rendu (${reducedMotion}) : hauteur et espacement mesurés = 3 cartes + 2 écarts`, JSON.stringify(m));
  check(height > 0, `CA-19 [J1e] premier rendu (${reducedMotion}) : la pile garde une hauteur mesurée`, `hauteur ${height}`);
  await context.close();
}

await browser.close();
server?.close();
process.exit(failures > 0 ? 1 : 0);
