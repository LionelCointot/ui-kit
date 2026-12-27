// lc-kpi-card horizontale (docs/specs/2026-12-duree-des-toasts-et-retour-de-page.md, CA-6), Chromium et WebKit, Storybook statique dist/storybook (STORYBOOK_DIR).
//   node tools/qa/kpi-horizontal-browser.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './launch.mjs';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'), { base: null });
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

for (const width of [360, 1280]) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${server.base}/iframe.html?id=qa-data-kpi-card-horizontale--horizontal&viewMode=story`);
  await page.waitForSelector('#vertical');
  await calm(page);
  const boxes = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('lc-kpi-card')].map((card) => {
    const box = (selector) => { const r = card.querySelector(selector)?.getBoundingClientRect(); return r && { top: r.top, bottom: r.bottom, middle: (r.top + r.bottom) / 2 }; };
    return [card.id, { label: box('.lc-kpi-card__label'), value: box('.lc-kpi-card__value, lc-skeleton') }];
  })));
  for (const [id, { label, value }] of Object.entries(boxes)) {
    const detail = JSON.stringify({ label, value });
    if (id.startsWith('centred')) check(Math.abs(label.middle - value.middle) < 2, `CA-6 ${width} px ${id} : libellé centré sur le chiffre`, detail);
    else if (id.startsWith('footer')) check(label.middle < value.middle - 2, `CA-6 ${width} px ${id} : libellé en haut, au-dessus du pied`, detail);
    else check(label.bottom <= value.top, `CA-6 ${width} px ${id} : libellé au-dessus du chiffre`, detail);
  }
  await context.close();
}

await browser.close();
server.close();
process.exit(failures ? 1 : 0);
