// Tiroir non modal (provideLcDialogDefaults, fiche K-04) : sans voile, page utilisable, focus non piégé, un seul à la fois, confirmation au centre,
// feuille du bas inchangée sous 768 px. CAPTURES=<dossier> : captures à 1280 px, clair et sombre.
//   node tools/qa/drawer-browser.mjs        Storybook statique (STORYBOOK_DIR ou dist/storybook)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';
import { calm } from './wait.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

async function open(width, reducedMotion = 'no-preference', globals = '') {
  const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${server.base}/iframe.html?id=overlays-dialog-side-panel--non-modal-drawer&viewMode=story${globals}`);
  await page.waitForSelector('#drawer-open', { timeout: 20000 });
  return { context, page, errors };
}
const count = (page, selector) => page.locator(selector).count();
const PANE = '.lc-drawer-panel--floating';
const SHEET = 'lc-sheet dialog[open]';
const gone = (page, selector, n = 0) => page.waitForFunction(([s, n]) => document.querySelectorAll(s).length === n, [selector, n], { timeout: 5000 });

for (const reducedMotion of ['no-preference', 'reduce']) {
  const mode = reducedMotion === 'reduce' ? ' (mouvement réduit)' : '';
  const { context, page, errors } = await open(1280, reducedMotion);
  await page.click('#drawer-open');
  await page.waitForSelector(`${PANE} [role="dialog"]`);
  await calm(page);
  const box = await page.locator(PANE).boundingBox();
  check(Math.round(box.x + box.width) === 1280 && Math.round(box.width) === 320, `tiroir à droite, de la largeur du volet overlay${mode}`, JSON.stringify(box));
  check(await count(page, '.cdk-overlay-backdrop') === 0, `aucun voile${mode}`);
  check(await page.evaluate(() => !document.querySelector('[role="dialog"]').hasAttribute('aria-modal') && !document.querySelector('#storybook-root').closest('[aria-hidden="true"]') && document.querySelector('[role="dialog"]').contains(document.activeElement)), `dialog sans aria-modal, page lisible, focus dans le tiroir${mode}`);
  await page.click('#page-note');
  await page.keyboard.type('relu');
  check(await page.inputValue('#page-note') === 'relu' && await count(page, PANE) === 1, `la page se saisit, toucher à côté ne ferme pas${mode}`);
  await page.evaluate(() => (document.body.style.minHeight = '3000px'));
  await page.mouse.move(200, 500);
  await page.mouse.wheel(0, 300);
  check(await page.waitForFunction(() => window.scrollY > 0, null, { timeout: 5000 }).then(() => true, () => false), `la page défile derrière le tiroir${mode}`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('#drawer-next');
  await page.waitForFunction(() => document.querySelector('.lc-drawer__title')?.textContent.includes('tâche') && document.querySelectorAll('.lc-drawer-panel--floating').length === 1);
  check(true, `un seul tiroir à la fois${mode}`);
  await page.keyboard.press('Escape');
  await gone(page, PANE);
  check(await page.evaluate(() => document.activeElement?.id) === 'drawer-next', `Échap ferme et rend le focus au déclencheur${mode}`, await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80)));

  await page.click('#drawer-sheet');
  await page.waitForSelector(`${SHEET}[data-lc-drawer="end"]`);
  await calm(page);
  const sheet = await page.locator(SHEET).boundingBox();
  check(Math.round(sheet.x + sheet.width) === 1280 && Math.round(sheet.width) === 320 && Math.round(sheet.height) === 800, `lc-sheet en tiroir à droite${mode}`, JSON.stringify(sheet));
  await page.click('#page-note');
  check(await page.evaluate(() => document.activeElement.id) === 'page-note' && await count(page, SHEET) === 1, `lc-sheet : page utilisable, sans voile${mode}`);
  await page.click('#drawer-open');
  await gone(page, SHEET);
  await page.waitForSelector(PANE);
  check(true, `le dialogue remplace la feuille en tiroir${mode}`);
  await page.click('#drawer-delete');
  await page.waitForSelector('[role="alertdialog"]');
  await calm(page);
  const card = await page.locator('.lc-dialog-panel').boundingBox();
  check(await count(page, '.lc-dialog-backdrop') === 1 && Math.abs(card.x + card.width / 2 - 640) < 2, `la confirmation est au centre, avec son voile${mode}`, JSON.stringify(card));
  check(errors.length === 0, `sans erreur de page${mode}`, errors.join(' ; '));
  await context.close();
}

{
  const { context, page } = await open(390);
  await page.click('#drawer-open');
  await page.waitForSelector('lc-sheet-presenter dialog[open]');
  check(await count(page, PANE) === 0 && await page.evaluate(() => document.querySelector('lc-sheet-presenter dialog').matches(':modal')), 'sous 768 px : feuille du bas modale, inchangée');
  await context.close();
}

if (process.env.CAPTURES) {
  for (const theme of ['light', 'dark']) {
    const { context, page } = await open(1280, 'reduce', `&globals=theme:${theme === 'light' ? 'default' : 'dark'}`);
    await page.click('#drawer-open');
    await page.waitForSelector(PANE);
    await calm(page);
    await page.screenshot({ path: path.join(process.env.CAPTURES, `tiroir-1280-${theme === 'light' ? 'clair' : 'sombre'}.png`) });
    await context.close();
  }
}

await browser.close();
server.close();
process.exit(failures > 0 ? 1 : 0);
