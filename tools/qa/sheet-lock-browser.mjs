// Blocage du défilement derrière une feuille (spec 2026-12-corrections-audit-j1e, O4) : CA-7 (molette, Page suivante, Espace laissent scrollY inchangé, rétabli à la fermeture),
// CA-8 (deux feuilles empilées : fermer celle du dessus laisse le blocage, fermer celle du dessous par le retour du navigateur le rétablit),
// CA-9 (téléphone : `ref.close()` dans la même tâche que l'ouverture ne laisse ni promesse en attente ni feuille orpheline), CA-17 (rejeu avec `reducedMotion: 'reduce'`).
//   node tools/qa/sheet-lock-browser.mjs        Storybook statique (STORYBOOK_DIR ou dist/storybook) ; BASE=http://… pour un Storybook déjà lancé
// Story : QA/Overlays/Sheet lock (`qa-overlays-sheet-lock--acceptance`), contrat en tête de son fichier. Le toucher réel d'iOS n'est pas prouvable ici (limite écrite dans la spec).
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
const STORY = 'qa-overlays-sheet-lock--acceptance';
const Y0 = 300;

async function open(width, reducedMotion) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/iframe.html?id=${STORY}&viewMode=story`);
  await page.waitForSelector('#open-a', { timeout: 20000 });
  await page.evaluate((y) => window.scrollTo(0, y), Y0);
  await page.waitForFunction((y) => window.scrollY === y, Y0);
  return { context, page, errors };
}
const scrollY = (page) => page.evaluate(() => window.scrollY);
const openDialogs = (page) => page.evaluate(() => document.querySelectorAll('lc-sheet dialog[open]').length);
/** Laisse passer quelques images (rendu et défilement lancés par le geste) : un défilement qui aurait lieu a commencé. */
const frames = (page, n = 10) => page.evaluate((n) => new Promise((resolve) => { let i = 0; const f = () => (++i >= n ? resolve() : requestAnimationFrame(f)); f(); }), n);
const waitOpen = async (page, count) => { await page.waitForFunction((n) => document.querySelectorAll('lc-sheet dialog[open]').length === n, count, { timeout: 5000 }); await calm(page); };

for (const reducedMotion of ['no-preference', 'reduce']) {
  const mode = reducedMotion === 'reduce' ? ' (mouvement réduit)' : '';

  // CA-7 : à 600 puis 900 px, la molette (au-dessus du fond puis de la feuille), Page suivante et Espace ne font pas défiler le document ; à la fermeture, scrollY est resté, une molette le fait changer.
  for (const width of [600, 900]) {
    const { context, page, errors } = await open(width, reducedMotion);
    await page.click('#open-a');
    await waitOpen(page, 1);
    const box = await page.locator('lc-sheet dialog[open]').boundingBox();
    const spots = { fond: [8, 8], feuille: [box.x + box.width / 2, box.y + box.height - 8] };
    for (const [where, [x, y]] of Object.entries(spots)) {
      await page.mouse.move(x, y);
      await page.mouse.wheel(0, 400);
      await frames(page);
      check((await scrollY(page)) === Y0, `CA-7 ${width} px${mode} : molette au-dessus ${where === 'fond' ? 'du fond' : 'de la feuille'}, scrollY inchangé`, `scrollY = ${await scrollY(page)}`);
    }
    await page.evaluate(() => document.getElementById('focus-target').focus());
    for (const key of ['PageDown', 'Space']) {
      await page.keyboard.press(key);
      await frames(page);
      check((await scrollY(page)) === Y0, `CA-7 ${width} px${mode} : touche ${key === 'Space' ? 'Espace' : 'Page suivante'}, scrollY inchangé`, `scrollY = ${await scrollY(page)}`);
    }
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelectorAll('lc-sheet dialog[open]').length === 0, null, { timeout: 5000 });
    await calm(page);
    check((await scrollY(page)) === Y0, `CA-7 ${width} px${mode} : après la fermeture, scrollY a la même valeur`, `scrollY = ${await scrollY(page)}`);
    await page.mouse.move(box.x + box.width / 2, 100);
    await page.mouse.wheel(0, 400);
    const moved = await page.waitForFunction((y) => window.scrollY !== y, Y0, { timeout: 5000 }).then(() => true, () => false);
    check(moved, `CA-7 ${width} px${mode} : après la fermeture, une molette fait changer scrollY`, `scrollY = ${await scrollY(page)}`);
    check(errors.length === 0, `CA-7 ${width} px${mode} : sans erreur de page`, errors.join(' ; '));
    await context.close();
  }

  // CA-8 : deux feuilles empilées ; fermer celle du dessus laisse le blocage, fermer celle du dessous (retour du navigateur) le rétablit.
  {
    const { context, page } = await open(900, reducedMotion);
    await page.click('#open-a');
    await waitOpen(page, 1);
    await page.click('#open-b');
    await waitOpen(page, 2);
    await page.click('#close-b');
    await page.waitForFunction(() => document.querySelectorAll('lc-sheet dialog[open]').length === 1, null, { timeout: 5000 });
    await calm(page);
    await page.mouse.move(8, 8);
    await page.mouse.wheel(0, 400);
    await frames(page);
    check((await scrollY(page)) === Y0, `CA-8${mode} : la feuille du dessus fermée, la feuille du dessous bloque encore le défilement`, `scrollY = ${await scrollY(page)}`);
    await page.evaluate(() => history.back());
    await page.waitForFunction(() => document.querySelectorAll('lc-sheet dialog[open]').length === 0, null, { timeout: 5000 });
    await calm(page);
    check((await scrollY(page)) === Y0, `CA-8${mode} : après le retour du navigateur, scrollY a la même valeur`, `scrollY = ${await scrollY(page)}`);
    await page.mouse.wheel(0, 400);
    const moved = await page.waitForFunction((y) => window.scrollY !== y, Y0, { timeout: 5000 }).then(() => true, () => false);
    check(moved, `CA-8${mode} : les deux feuilles fermées, une molette fait changer scrollY`, `scrollY = ${await scrollY(page)}`);
    await context.close();
  }

  // CA-9 : téléphone, `ref.close()` dans la même tâche que l'ouverture : `closed` se résout, plus aucun lc-sheet-presenter.
  {
    const { context, page, errors } = await open(390, reducedMotion);
    await page.click('#close-same-task');
    const resolved = await page.waitForFunction(() => window.__qa?.results.length > 0, null, { timeout: 5000 }).then(() => true, () => false);
    check(resolved, `CA-9${mode} : la promesse closed se résout et l'appelant reprend la main`, 'closed ne se résout pas');
    const left = await page.evaluate(() => document.querySelectorAll('lc-sheet-presenter').length);
    check(left === 0, `CA-9${mode} : le document ne contient plus aucun lc-sheet-presenter`, `${left} restant(s)`);
    check(errors.length === 0, `CA-9${mode} : sans erreur de page`, errors.join(' ; '));
    await context.close();
  }
}

await browser.close();
server.close();
process.exit(failures > 0 ? 1 : 0);
