// CA-1 et CA-2 (docs/specs/2026-12-retouches-barre-filtres-segmente.md), Chromium et WebKit, Storybook statique (STORYBOOK_DIR ou dist/storybook) :
// à 390 px, la barre d'onglets de `lc-app-shell` est hors de l'écran tant qu'un champ de saisie a le focus, dans l'écran sinon.
//   node tools/qa/tabbar-typing-browser.mjs [--browser chromium|webkit]
// Story : QA/Layout/App shell tab bar. Le clavier logiciel d'un vrai téléphone n'est pas simulé : seul le focus l'est.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

const context = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, reducedMotion: 'reduce' });
const page = await context.newPage();
await page.goto(`${server.base}/iframe.html?id=qa-layout-app-shell-tab-bar--tab-bar&viewMode=story`);
await page.waitForSelector('lc-app-tabbar .lc-tabbar__tab');

/** Haut de la barre sous le bas de la fenêtre : hors de l'écran. */
const state = () => page.evaluate(() => {
  const bar = document.querySelector('lc-app-tabbar');
  const top = bar.querySelector('.lc-tabbar').getBoundingClientRect().top;
  return { offscreen: top >= window.innerHeight, inert: bar.hasAttribute('inert') };
});
const settle = () => page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running'));

let s = await state();
check(!s.offscreen && !s.inert, 'CA-1 au repos : barre dans l\'écran', JSON.stringify(s));
await page.focus('#qa-field');
await settle();
s = await state();
check(s.offscreen && s.inert, 'CA-1 champ de saisie en focus : barre hors de l\'écran et inert', JSON.stringify(s));
await page.evaluate(() => document.activeElement.blur());
await settle();
s = await state();
check(!s.offscreen && !s.inert, 'CA-1 focus perdu : barre revenue', JSON.stringify(s));
await page.focus('#qa-check');
await settle();
s = await state();
check(!s.offscreen && !s.inert, 'CA-2 case à cocher en focus : la barre reste', JSON.stringify(s));

await browser.close();
server?.close();
process.exit(failures ? 1 : 0);
