// `lc-shell-search` (docs/specs/2026-12-effets-et-decor.md, T12) sur le rendu réel, sous 768 px : l'appui sur la loupe ouvre le champ, le reste de la barre s'efface,
// Annuler et Échap ferment, vident le champ et rendent le focus à la loupe ; sur grand écran la loupe et Annuler n'existent pas.
//   node tools/qa/shell-search-browser.mjs     Storybook statique (STORYBOOK_DIR ou dist/storybook) ; BASE=http://… pour un Storybook déjà lancé
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';
import { calm } from './wait.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const STORY = 'layout-app-shell--collapsible-search';

async function open(width) {
  const context = await browser.newContext({ viewport: { width, height: 700 }, hasTouch: width < 768 });
  const page = await context.newPage();
  await page.goto(`${base}/iframe.html?id=${STORY}&viewMode=story`);
  await page.waitForSelector('lc-shell-search', { timeout: 20000 });
  await calm(page);
  return { context, page };
}
/** Visible et cliquable : affiché, visibilité, opacité, événements de pointeur. */
const shown = (page, selector) => page.evaluate((sel) => {
  const e = document.querySelector(sel);
  if (!e) return false;
  const s = getComputedStyle(e);
  return s.display !== 'none' && s.visibility === 'visible' && parseFloat(s.opacity) > 0.99 && s.pointerEvents !== 'none';
}, selector);
const active = (page) => page.evaluate(() => document.activeElement?.className ?? '');
const settle = async (page) => { await calm(page); await page.waitForTimeout(100); };

// Téléphone.
for (const closer of ['Annuler', 'Échap']) {
  const { context, page } = await open(390);
  check(await shown(page, '.lc-shell-search__toggle') && !(await shown(page, '.lc-shell-search__field')), `${closer} : replié, seule la loupe est dans la barre`);
  const headerHeight = await page.evaluate(() => document.querySelector('.lc-shell__header').getBoundingClientRect().height);
  await page.click('.lc-shell-search__toggle'); await settle(page);
  check(await shown(page, '.lc-shell-search__field') && await shown(page, '.lc-shell-search__cancel'), `${closer} : ouvert, le champ et Annuler sont là`);
  check(!(await shown(page, '.lc-shell__header-content > strong')) && !(await shown(page, '.lc-shell__header-content > lc-avatar')) && !(await shown(page, '.lc-shell-search__toggle')), `${closer} : ouvert, le reste de la barre et la loupe sont effacés (hors clavier et toucher)`);
  check((await page.evaluate(() => document.querySelector('.lc-shell__header').getBoundingClientRect().height)) === headerHeight, `${closer} : la hauteur de la barre ne change pas`);
  check(await page.evaluate(() => document.activeElement?.tagName === 'INPUT'), `${closer} : le focus est dans le champ`, await active(page));
  await page.keyboard.type('fuite');
  if (closer === 'Annuler') await page.click('.lc-shell-search__cancel'); else await page.keyboard.press('Escape');
  await settle(page);
  check(!(await shown(page, '.lc-shell-search__field')) && await shown(page, '.lc-shell-search__toggle') && await shown(page, '.lc-shell__header-content > strong'), `${closer} : fermé, la barre est revenue`);
  check((await page.inputValue('lc-shell-search input')) === '', `${closer} : le champ est vidé`);
  check((await active(page)).includes('lc-shell-search__toggle'), `${closer} : le focus est rendu à la loupe`, await active(page));
  await context.close();
}

// Ordinateur : le champ reste dans la barre, ni loupe ni Annuler.
{
  const { context, page } = await open(1280);
  check(await shown(page, '.lc-shell-search__field') && !(await shown(page, '.lc-shell-search__toggle')) && !(await shown(page, '.lc-shell-search__cancel')), 'ordinateur : le champ est dans la barre, sans loupe ni Annuler');
  await context.close();
}

await browser.close();
server.close();
process.exit(failures ? 1 : 0);
