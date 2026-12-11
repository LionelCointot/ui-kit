// Contrôle navigateur : en-tête de carte à 360 px avec trois actions, le titre garde au moins 8rem (story layout-card--long-texts, #three-actions). Chromium seul ; STORYBOOK_DIR pour une autre construction.
//   node tools/qa/card-header-actions-browser.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';
import { launch } from './launch.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { base } = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'), { base: null });
const browser = await launch();
const page = await (await browser.newContext({ viewport: { width: 360, height: 800 } })).newPage();
await page.goto(`${base}/iframe.html?id=layout-card--long-texts&viewMode=story`);
await page.waitForSelector('#three-actions lc-card-header', { state: 'attached', timeout: 8000 });
await calm(page, 150);
const m = await page.locator('#three-actions').evaluate((card) => {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const text = card.querySelector('.lc-card-header__text').getBoundingClientRect();
  const actions = card.querySelector('.lc-card-header__actions').getBoundingClientRect();
  const sub = card.querySelector('.lc-card-header__subtitle')?.getBoundingClientRect();
  const body = card.querySelector('p').getBoundingClientRect();
  // La boîte des actions a la hauteur d'une ligne de titre ; ses boutons plus hauts débordent d'autant de chaque côté.
  const btns = [...card.querySelectorAll('[lcCardActions]')].map((b) => b.getBoundingClientRect());
  const top = Math.min(...btns.map((b) => b.top)), bottom = Math.max(...btns.map((b) => b.bottom));
  return { textRem: text.width / rem, actionsRight: actions.right, cardRight: card.getBoundingClientRect().right, clearAbove: !sub || top >= sub.bottom, clearBelow: bottom <= body.top };
});
const ok = m.textRem >= 8 - 0.05 && m.actionsRight <= m.cardRight && m.clearAbove && m.clearBelow;
console.log(`${ok ? 'OK ' : 'KO '} 360 px, trois actions : titre ${m.textRem.toFixed(2)} rem (min 8), actions dans la carte, sans chevaucher le sous-titre (${m.clearAbove}) ni le contenu (${m.clearBelow})`);
await browser.close();
process.exit(ok ? 0 : 1);
