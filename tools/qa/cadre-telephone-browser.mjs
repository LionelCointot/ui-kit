// CT-CA-8 (docs/specs/2026-12-cadre-telephone.md, K7), Chromium et WebKit, Storybook statique (STORYBOOK_DIR ou dist/storybook) :
// `lc-sheet fullHeight`, `button[lcNavItem]` dans `lc-nav-list` (replié / déplié), `lc-theme-toggle labelled` dans une navigation repliée.
//   node tools/qa/cadre-telephone-browser.mjs [--browser chromium|webkit]
// Stories : QA/Overlays/Sheet full height et QA/Navigation/Nav button and theme. Valeurs attendues : le token `--lc-sheet-max-height` lu dans le navigateur.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const section = async (n, fn) => { try { await fn(); } catch (error) { check(false, `bloc ${n} interrompu`, error.message.split('\n')[0]); } };
const near = (a, b, eps = 1) => Math.abs(a - b) <= eps;

async function open(id, viewport, extra = {}) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce', ...extra });
  await context.addInitScript(() => localStorage.setItem('lc-theme-choice', 'light'));
  const page = await context.newPage();
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`);
  return { page, context };
}

// ---------- CT-CA-8 : lc-sheet fullHeight ----------
const SHEET = 'qa-overlays-sheet-full-height--acceptance';
/** Hauteur du dialogue ouvert par `button`, puis fermeture ; `max` = valeur calculée de `--lc-sheet-max-height` (sonde posée dans la page). */
async function sheetHeight(page, button) {
  await page.click(button);
  await page.waitForSelector('dialog[open]');
  await page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running'));
  const height = await page.evaluate(() => document.querySelector('dialog[open]').getBoundingClientRect().height);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  return height;
}
const maxHeight = (page) => page.evaluate(() => {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;inline-size:1px;block-size:var(--lc-sheet-max-height)';
  document.body.append(probe);
  const h = probe.getBoundingClientRect().height;
  probe.remove();
  return h;
});

await section(1, async () => {
  const { page, context } = await open(SHEET, { width: 390, height: 800 }, { hasTouch: true });
  await page.waitForSelector('#open-full');
  const max = await maxHeight(page);
  const full = await sheetHeight(page, '#open-full');
  const auto = await sheetHeight(page, '#open-auto');
  check(max > 0 && near(full, max), 'CT-CA-8 lc-sheet fullHeight, téléphone : la hauteur du dialogue vaut --lc-sheet-max-height', `dialogue=${full} max=${max}`);
  check(auto < max - 20, 'CT-CA-8 lc-sheet sans fullHeight, téléphone : la hauteur est celle du contenu (témoin)', `dialogue=${auto} max=${max}`);
  await context.close();
});

await section(2, async () => {
  const { page, context } = await open(SHEET, { width: 1280, height: 800 });
  await page.waitForSelector('#open-full');
  const max = await maxHeight(page);
  const full = await sheetHeight(page, '#open-full');
  const auto = await sheetHeight(page, '#open-auto');
  check(near(full, auto) && full < max - 20, 'CT-CA-8 lc-sheet fullHeight, au-dessus de la largeur de la carte : la hauteur reste celle du contenu', `plein=${full} auto=${auto} max=${max}`);
  await context.close();
});

// ---------- CT-CA-8 : button[lcNavItem] et lc-theme-toggle labelled dans lc-nav-list ----------
const NAV = 'qa-navigation-nav-button-and-theme--acceptance';
/** Libellé visible : ni rogné (`clip-path`) ni réduit à 1 px. */
const labelState = (page, selector) => page.evaluate((s) => {
  const el = document.querySelector(s);
  const label = el.querySelector('.lc-nav-item__label, .lc-theme-toggle__label');
  const r = label.getBoundingClientRect();
  const icon = el.querySelector('lc-icon').getBoundingClientRect();
  return { visible: r.width > 8 && getComputedStyle(label).clipPath === 'none', text: label.textContent.trim(), icon: icon.width > 0 && icon.height > 0, title: el.getAttribute('title') ?? el.querySelector('button')?.getAttribute('title') };
}, selector);
const THEME = 'lc-theme-toggle';

await section(3, async () => {
  const { page, context } = await open(NAV, { width: 1100, height: 800 });
  await page.waitForSelector('#act');
  const act = await labelState(page, '#act');
  check(act.visible && act.icon && act.text === 'Se déconnecter', 'CT-CA-8 button[lcNavItem] déplié : icône et libellé visibles', JSON.stringify(act));
  const tog = await labelState(page, THEME);
  check(tog.visible && tog.icon && tog.text.length > 0, 'CT-CA-8 lc-theme-toggle labelled déplié : icône et libellé visibles', JSON.stringify(tog));
  await page.click('#collapse');
  await page.waitForSelector('lc-nav-list.lc-nav-list--collapsed');
  const actC = await labelState(page, '#act');
  check(!actC.visible && actC.icon && actC.title === 'Se déconnecter', 'CT-CA-8 button[lcNavItem] replié : icône seule, libellé masqué, info-bulle = libellé', JSON.stringify(actC));
  const togC = await labelState(page, THEME);
  check(!togC.visible && togC.icon && !!togC.title && togC.title.length > 0, 'CT-CA-8 lc-theme-toggle labelled replié : libellé masqué visuellement, info-bulle présente', JSON.stringify(togC));
  check(await page.evaluate(() => document.querySelector('lc-theme-toggle .lc-theme-toggle__label').textContent.trim().length > 0), 'CT-CA-8 lc-theme-toggle labelled replié : le libellé reste dans le DOM (lu par les lecteurs d\'écran)');
  const before = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  await page.click(`${THEME} button`);
  await page.waitForFunction((b) => document.documentElement.getAttribute('data-theme') !== b, before, { timeout: 5000 }).then(
    async () => check(true, 'CT-CA-8 lc-theme-toggle labelled replié : un clic change le thème'),
    async () => check(false, 'CT-CA-8 lc-theme-toggle labelled replié : un clic change le thème', `data-theme reste ${before}`),
  );
  await context.close();
});

await browser.close();
server?.close();
process.exit(failures > 0 ? 1 : 0);
