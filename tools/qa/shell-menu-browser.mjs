// Menu de `lc-app-shell`, Chromium et WebKit, Storybook statique (STORYBOOK_DIR ou dist/storybook) :
// en mouvement réduit, « Plus » met le focus dans le menu ; texte à 200 %, un menu réglé en px s'élargit avec le texte.
//   node tools/qa/shell-menu-browser.mjs [--browser chromium|webkit]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

async function open(viewport, options = {}) {
  const context = await browser.newContext({ viewport, ...options });
  const page = await context.newPage();
  await page.goto(`${server.base}/iframe.html?id=qa-layout-app-shell-tab-bar--tab-bar&viewMode=story`);
  await page.waitForSelector('.lc-shell__nav', { state: 'attached' });
  return page;
}

for (const reducedMotion of ['no-preference', 'reduce']) {
  const page = await open({ width: 390, height: 800 }, { hasTouch: true, reducedMotion });
  await page.locator('lc-app-tabbar .lc-tabbar__tab').last().click();
  const inMenu = await page.waitForFunction(() => !!document.activeElement.closest('nav.lc-shell__nav'), null, { timeout: 2000 }).then(() => true, () => false);
  check(inMenu, `« Plus » met le focus dans le menu (${reducedMotion})`);
}

const desktop = await open({ width: 1280, height: 800 });
const width = () => desktop.evaluate(() => document.querySelector('.lc-shell__nav').getBoundingClientRect().width);
await desktop.addStyleTag({ content: ':root { --lc-shell-nav-width: 240px; } .lc-shell__nav { transition: none !important; }' });
const normal = await width();
check(normal === 240, 'taille normale : la largeur du thème', `${normal}`);
await desktop.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
const large = await width();
check(large === 480, 'texte à 200 % : le menu double avec le texte', `${large}`);
await desktop.setViewportSize({ width: 1024, height: 800 });
const capped = await width();
check(capped <= 1024 * 0.4 + 1 && capped >= 240, 'texte à 200 %, 1024 px : au plus 40 % de la fenêtre', `${capped}`);

await browser.close();
server?.close();
process.exit(failures ? 1 : 0);
