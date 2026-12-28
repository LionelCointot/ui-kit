// Toasts au-dessus de ce qui est ancré en bas (fiche K-05, story QA/Feedback/Toast anchors), une seule à la fois au téléphone, texte et action, et libellés de la barre
// d'onglets à 200 % (story QA/Layout/App shell tab bar). CAPTURES=<dossier> : captures.
//   node tools/qa/toast-anchors-browser.mjs        Storybook statique (STORYBOOK_DIR ou dist/storybook)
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
const shot = (page, name) => process.env.CAPTURES && page.screenshot({ path: path.join(process.env.CAPTURES, `${name}.png`) });

async function open(width, story = 'qa-feedback-toast-anchors--acceptance', query = '') {
  const context = await browser.newContext({ viewport: { width, height: 740 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${server.base}/iframe.html?id=${story}&viewMode=story${query}`);
  await page.waitForSelector('#storybook-root button', { state: 'attached', timeout: 20000 });
  await calm(page);
  return { context, page };
}
/** La dernière toast est au-dessus de `selector`, à l'écran, et `selector` se touche. */
async function above(page, selector, label) {
  await calm(page);
  await page.waitForTimeout(100);
  const measures = await page.evaluate((s) => {
    const toast = [...document.querySelectorAll('.lc-toast')].at(-1);
    const target = document.querySelector(s);
    const [t, b] = [toast.getBoundingClientRect(), target.getBoundingClientRect()];
    const at = (r) => document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { toastBottom: t.bottom, targetTop: b.top, seen: toast.contains(at(t)), reachable: target.contains(at(b)) };
  }, selector);
  check(measures.toastBottom <= measures.targetTop && measures.seen && measures.reachable, label, JSON.stringify(measures));
}
const bottomGap = (page) => page.evaluate(() => Math.round(innerHeight - document.querySelector('.lc-toast').getBoundingClientRect().bottom));

for (const width of [1280, 360]) {
  const { context, page } = await open(width);
  await page.click('#toast');
  await page.waitForSelector('.lc-toast');
  await calm(page);
  const rest = await bottomGap(page);
  await page.click('#composer');
  await above(page, 'lc-message-composer', `${width} px : au-dessus de la saisie de message`);
  await shot(page, `toast-saisie-${width}`);
  await page.click('#composer');
  await page.waitForTimeout(150);
  check(await bottomGap(page) === rest, `${width} px : la saisie partie, la toast redescend`, `${await bottomGap(page)} / ${rest}`);
  await page.click('#action');
  await above(page, '#page-action', `${width} px : au-dessus de l'action de page ancrée`);
  await context.close();
}

// Pied d'un tiroir : `lc-sheet` au bureau (tiroir) et au téléphone (feuille, avec sa sortie de toasts).
for (const width of [1280, 360]) {
  const { context, page } = await open(width);
  await page.click('#sheet');
  await page.waitForSelector('#sheet-publish');
  await calm(page);
  await page.click('#sheet-toast');
  await page.waitForSelector('.lc-toast');
  await above(page, '#sheet-publish', `${width} px : au-dessus du pied d'un lc-sheet`);
  await shot(page, `toast-feuille-${width}`);
  await context.close();
}
{
  const { context, page } = await open(1280);
  await page.click('#dialog');
  await page.waitForSelector('#dialog-publish');
  await calm(page);
  await page.click('#toast');
  await page.waitForSelector('.lc-toast');
  await above(page, '#dialog-publish', '1280 px : au-dessus du pied d’un lc-dialog en tiroir, et visible par-dessus lui');
  await shot(page, 'toast-tiroir-dialogue-1280');
  await context.close();
}

// Une seule à la fois au téléphone ; l'action garde sa place, les suivantes attendent ; texte large, action dessous.
for (const width of [360, 390]) {
  const { context, page } = await open(width);
  await page.click('#toast');
  await page.click('#toast');
  await page.waitForTimeout(400);
  check(await page.locator('.lc-toast').count() === 1, `${width} px : une seule toast`);
  await page.click('#long');
  await page.click('#toast');
  await page.waitForTimeout(400);
  check(await page.locator('.lc-toast').count() === 1 && (await page.textContent('.lc-toast')).includes('Voir la demande'), `${width} px : la toast à action reste, la suivante attend`);
  const layout = await page.evaluate(() => {
    const message = document.querySelector('.lc-toast__message');
    const action = document.querySelector('.lc-toast__action').getBoundingClientRect();
    const m = message.getBoundingClientRect();
    return { lines: Math.round(m.height / parseFloat(getComputedStyle(message).lineHeight)), under: action.top >= m.bottom - 1, beside: action.left >= m.right - 1, width: m.width };
  });
  check(layout.lines === 1 && (layout.under || layout.beside), `${width} px : le texte garde la place, l'action à côté ou dessous`, JSON.stringify(layout));
  await shot(page, `toast-action-${width}`);
  await page.click('.lc-toast__close');
  await page.waitForTimeout(400);
  check(await page.locator('.lc-toast').count() === 1 && (await page.textContent('.lc-toast')).includes('Enregistré'), `${width} px : puis la suivante`);
  await context.close();
}

// Barre d'onglets : la toast au-dessus ; à 200 %, aucun libellé coupé et la barre grandit.
for (const [size, name] of [[16, '100'], [32, '200']]) {
  for (const width of [360, 390]) {
    const { context, page } = await open(width, 'qa-layout-app-shell-tab-bar--tab-bar', '&fr');
    await page.evaluate((px) => (document.documentElement.style.fontSize = `${px}px`), size);
    await page.waitForTimeout(600);
    const tabs = await page.evaluate(() => {
      const bar = document.querySelector('.lc-tabbar').getBoundingClientRect();
      return { bar: Math.round(bar.height), labels: [...document.querySelectorAll('.lc-tabbar__label')].map((label) => {
        const r = label.getBoundingClientRect();
        return { text: label.textContent.trim(), whole: label.scrollWidth <= label.clientWidth + 1 && r.top >= bar.top && r.bottom <= bar.bottom + 0.5 };
      }) };
    });
    check(tabs.labels.every((label) => label.whole) && (size === 16 ? tabs.bar === 66 : tabs.bar > 66), `barre d'onglets à ${width} px, texte à ${name} % : libellés entiers`, JSON.stringify(tabs));
    await shot(page, `onglets-${width}-${name}`);
    if (size === 16) {
      await page.click('#qa-toast');
      await page.waitForSelector('.lc-toast');
      await above(page, '.lc-tabbar', `${width} px : au-dessus de la barre d'onglets`);
    }
    await context.close();
  }
}

await browser.close();
server.close();
process.exit(failures > 0 ? 1 : 0);
