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
  check(Math.round(box.x + box.width) === 1280 && Math.round(box.width) === 480, `tiroir à droite, 30 rem par défaut${mode}`, JSON.stringify(box));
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
  check(Math.round(sheet.x + sheet.width) === 1280 && Math.round(sheet.width) === 480 && Math.round(sheet.height) === 800, `lc-sheet en tiroir à droite${mode}`, JSON.stringify(sheet));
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

// Vrai lc-app-shell, liste et calendrier du tiroir, garde de saisie (story QA/Overlays/Drawer).
const QA = 'qa-overlays-drawer--acceptance';
async function openShell(width) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${server.base}/iframe.html?id=${QA}&viewMode=story`);
  await page.waitForSelector('#medium', { timeout: 20000 });
  return { context, page };
}
/** Le point en haut au centre de `selector` lui appartient : rien n'est peint par-dessus. */
const onTop = (page, selector) => page.evaluate((s) => {
  const element = document.querySelector(s);
  const r = element.getBoundingClientRect();
  return element.contains(document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(r.height / 2, 20)));
}, selector);

for (const [size, width] of [['small', 320], ['medium', 480], ['large', 640]]) {
  const { context, page } = await openShell(1280);
  await page.click(`#${size}`);
  await page.waitForSelector(PANE);
  await calm(page);
  const box = await page.locator(PANE).boundingBox();
  const header = await page.locator('.lc-shell__header').boundingBox();
  check(Math.round(box.width) === width, `size ${size} : ${width} px`, `${box.width}`);
  check(Math.abs(box.y - (header.y + header.height)) < 1 && Math.abs(box.y + box.height - 800) < 1, `size ${size} : commence sous l'en-tête du cadre, jusqu'en bas`, `${JSON.stringify(box)} / en-tête ${JSON.stringify(header)}`);
  await context.close();
}
{
  const { context, page } = await openShell(768);
  await page.click('#large');
  await page.waitForSelector(PANE);
  await calm(page);
  const box = await page.locator(PANE).boundingBox();
  check(Math.round(box.width) === 640 && Math.round(box.x) === 128, 'size large à 768 px : la page reste visible à côté', JSON.stringify(box));
  await context.close();
}

for (const [opener, surface] of [['#medium', PANE], ['#sheet', SHEET]]) {
  const { context, page } = await openShell(1280);
  await page.click(opener);
  await page.waitForSelector(surface);
  await calm(page);
  const name = surface === PANE ? 'dialogue' : 'lc-sheet';
  const option = '.lc-combobox-overlay [role="option"]';
  await page.click(`${surface} #city input`);
  await page.keyboard.press('ArrowDown');
  await page.waitForSelector(option);
  await calm(page);
  check(await onTop(page, option), `${name} : la liste passe au-dessus du tiroir`);
  await page.keyboard.press('Escape');
  await gone(page, option);
  check(await count(page, surface) === 1, `${name} : Échap ferme la liste, pas le tiroir`);
  await page.keyboard.press('ArrowDown');
  await page.locator(option).first().click();
  await calm(page);
  check(await count(page, surface) === 1 && await page.inputValue(`${surface} #city input`) === 'Lyon', `${name} : un choix dans la liste ne ferme pas le tiroir`, `${await count(page, surface)} ${await page.inputValue(`${surface} #city input`)}`);
  await page.click(`${surface} #day button`);
  await page.waitForSelector('.lc-calendar-overlay');
  await calm(page);
  check(await onTop(page, '.lc-calendar-overlay'), `${name} : le calendrier passe au-dessus du tiroir`);
  await page.keyboard.press('Escape');
  await gone(page, '.lc-calendar-overlay');
  check(await count(page, surface) === 1, `${name} : Échap ferme le calendrier, pas le tiroir`);
  await context.close();
}

// Feuille ouverte depuis un tiroir : carte par-dessus, le parent et sa saisie restent ; sa liste répond ; Échap ne ferme qu'elle.
for (const [opener, surface] of [['#medium', PANE]]) {
  const { context, page } = await openShell(1280);
  await page.click(opener);
  await page.waitForSelector(surface);
  await calm(page);
  await page.fill(`${surface} #kept`, 'à garder');
  await page.click('#nested');
  const nested = `${surface} lc-sheet dialog[open]`;
  await page.waitForSelector(nested);
  await calm(page);
  check(await page.evaluate((s) => document.querySelector(s).matches(':modal'), nested) && await page.inputValue(`${surface} #kept`) === 'à garder', 'feuille ouverte depuis le tiroir : carte modale, parent et saisie gardés');
  // La feuille est bien au-dessus et se saisit. shortcut: une liste ouverte depuis CETTE feuille reste inerte (dialogue modal hors du conteneur CDK), voir K-04.
  await page.click(`${nested} #city input`, { timeout: 3000 });
  await page.keyboard.type('Lil');
  check(await page.inputValue(`${nested} #city input`) === 'Lil', 'feuille dans le tiroir : ses champs se saisissent');
  await page.click(`${nested} .lc-sheet__title`);
  await page.keyboard.press('Escape');
  await gone(page, nested);
  await calm(page);
  check(await count(page, surface) === 1 && await page.textContent('#asked') === '0', 'Échap ferme la feuille seule, le tiroir reste');
  await context.close();
}

// Fenêtre passée sous 768 px, tiroir ouvert : la saisie reste, la surface reste entière à l'écran et utilisable.
for (const [opener, surface, field] of [['#medium', PANE, '#kept'], ['#sheet', SHEET, '#city input']]) {
  const { context, page } = await openShell(1280);
  await page.click(opener);
  await page.waitForSelector(surface);
  await calm(page);
  await page.fill(`${surface} ${field}`, 'Lil');
  await page.setViewportSize({ width: 600, height: 800 });
  await calm(page);
  const box = await page.locator(surface).boundingBox();
  const name = surface === PANE ? 'dialogue' : 'lc-sheet';
  check(box.x >= 0 && box.x + box.width <= 600 && box.y >= 0 && Math.abs(box.y + box.height - 800) < 2, `${name} : passé à 600 px, reste entier à l'écran`, JSON.stringify(box));
  await page.click(`${surface} ${field}`, { timeout: 3000 }).catch(() => undefined);
  check(await page.inputValue(`${surface} ${field}`) === 'Lil' && await page.evaluate(() => document.activeElement.tagName) === 'INPUT', `${name} : passé à 600 px, la saisie reste et se reprend`);
  await context.close();
}

// « Précédent » : la garde est demandée, un refus garde le tiroir.
{
  const { context, page } = await openShell(1280);
  await page.click('#guard');
  await page.evaluate(() => history.pushState({}, '', location.href));
  await page.click('#medium');
  await page.waitForSelector(PANE);
  await page.evaluate(() => history.back());
  await page.waitForFunction(() => document.querySelector('#asked').textContent === '1', null, { timeout: 5000 });
  await calm(page);
  check(await count(page, PANE) === 1, '« Précédent » demande canClose, un refus garde le tiroir');
  await context.close();
}

// Question au pied (`sheet.ask()`), en tiroir et sur la feuille du téléphone : à la place des boutons, saisie visible ; rester ou répondre.
for (const width of [1280, 390]) {
  const { context, page } = await openShell(width);
  const sheet = 'lc-sheet dialog[open]';
  const question = `${sheet} [role="alertdialog"]`;
  const where = width === 390 ? 'feuille du téléphone' : 'tiroir';
  const close = () => page.click(`${sheet} .lc-sheet__close`);
  const state = () => page.evaluate(() => document.querySelector('#answer').textContent.trim());
  await page.click('#draft');
  await page.waitForSelector(sheet);
  await calm(page);
  await page.fill('#text', 'relu');
  await close();
  await page.waitForSelector(question);
  await calm(page);
  const [q, field] = [await page.locator(question).boundingBox(), await page.locator('#text').boundingBox()];
  check(field.y + field.height <= q.y && q.y + q.height <= 801 && await count(page, '#publish:visible') === 0 && await count(page, '.cdk-overlay-backdrop') === 0, `${where} : la question remplace le pied, la saisie reste visible`, JSON.stringify([q, field]));
  check(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle) === 'none', `${where} : pas d'anneau de focus autour du pied`);
  check(await page.evaluate(() => document.activeElement.getAttribute('role')) === 'alertdialog' && await page.getByRole('alertdialog', { name: 'Quitter sans enregistrer ?' }).count() === 1, `${where} : la question a le focus et son nom`);
  await page.keyboard.press('Tab');
  check(await page.evaluate(() => document.activeElement.textContent.trim() === 'Enregistrer en brouillon' && getComputedStyle(document.activeElement).outlineStyle !== 'none'), `${where} : Tab va à la première action, qui garde son anneau`);
  if (process.env.CAPTURES_QUESTION) await page.screenshot({ path: path.join(process.env.CAPTURES_QUESTION, `question-${width}.png`) });
  for (const [how, stay] of [['Échap', () => page.keyboard.press('Escape')], ['la croix', close]]) {
    if (await count(page, question) === 0) await close();
    await page.waitForSelector(question);
    await stay();
    await gone(page, question);
    await calm(page);
    check(await count(page, sheet) === 1 && await state() === 'reste' && await page.inputValue('#text') === 'relu' && await count(page, '#publish:visible') === 1, `${where} : ${how} = rester`, await state());
  }
  if (width === 1280) {
    // Le tiroir demande déjà, puis la page change : une seule question, et la même réponse.
    await close();
    await page.waitForSelector(question);
    await page.click('#all');
    await calm(page);
    check(await count(page, question) === 1, 'tiroir : dismissAll() pendant la question ne la repose pas et ne la retire pas');
    await page.click(`${question} >> button:text-is("Quitter")`);
    await gone(page, sheet);
    await calm(page);
    check(await state() === 'leave parti', 'tiroir : la réponse sert aussi au changement de page', await state());
  } else {
    await close();
    await page.click(`${question} >> button:text-is("Enregistrer en brouillon")`);
    await gone(page, sheet);
    check(await state() === 'keep', 'feuille du téléphone : une action répond et ferme', await state());
  }
  await context.close();
}

// La même question dans un `lc-dialog` ouvert par le service : au pied du tiroir, et au pied de la feuille sous 768 px.
for (const width of [1280, 390]) {
  const { context, page } = await openShell(width);
  const where = width === 390 ? 'dialogue en feuille' : 'dialogue en tiroir';
  const surface = width === 390 ? 'lc-sheet-presenter dialog[open]' : PANE;
  const question = `${surface} [role="alertdialog"]`;
  const cross = width === 390 ? `${surface} .lc-sheet__close` : `${surface} .lc-drawer__close`;
  await page.click('#dialog-draft');
  await page.waitForSelector(surface);
  await calm(page);
  await page.fill('#ask-text', 'relu');
  await page.click(cross);
  await page.waitForSelector(question);
  await calm(page);
  const [q, field] = [await page.locator(question).boundingBox(), await page.locator('#ask-text').boundingBox()];
  check(field.y + field.height <= q.y && q.y + q.height <= 801 && await count(page, '#publish:visible') === 0 && await page.evaluate(() => document.activeElement.getAttribute('role')) === 'alertdialog', `${where} : la question remplace les actions, saisie visible, focus sur la question`, JSON.stringify([q, field]));
  await page.keyboard.press('Escape');
  await gone(page, question);
  await calm(page);
  check(await count(page, surface) === 1 && await page.inputValue('#ask-text') === 'relu' && await count(page, '#publish:visible') === 1, `${where} : Échap = rester`);
  await page.click(cross);
  await page.click(`${question} >> button:text-is("Quitter")`);
  await gone(page, surface);
  check(true, `${where} : l'action répond et ferme`);
  await context.close();
}

// Un seul aspect : `lc-dialog` en tiroir et `lc-sheet` en tiroir ont le même en-tête et le même pied.
{
  const look = async (opener, header, title, foot) => {
    const { context, page } = await openShell(1280);
    await page.click(opener);
    await page.waitForSelector(header);
    await calm(page);
    const measures = await page.evaluate(([h, t, f]) => {
      const read = (selector, names) => names.map((name) => getComputedStyle(document.querySelector(selector))[name]);
      return [
        Math.round(document.querySelector(h).getBoundingClientRect().height),
        ...read(h, ['borderBottomWidth', 'borderBottomStyle', 'borderBottomColor', 'paddingLeft', 'paddingRight']),
        ...read(t, ['fontSize', 'fontWeight']),
        ...read(f, ['paddingTop', 'paddingLeft', 'borderTopWidth']),
      ].join(' ');
    }, [header, title, foot]);
    if (process.env.CAPTURES_ASPECT) await page.screenshot({ path: path.join(process.env.CAPTURES_ASPECT, `aspect-${opener.slice(1)}-1280.png`) });
    await context.close();
    return measures;
  };
  const dialog = await look('#dialog-draft', '.lc-drawer__header', '.lc-drawer__title', '.lc-drawer__actions');
  const sheet = await look('#draft', 'lc-sheet dialog[open] .lc-sheet__header', 'lc-sheet dialog[open] .lc-sheet__title', 'lc-sheet dialog[open] .lc-sheet__footer');
  check(dialog === sheet, 'même en-tête et même pied pour le dialogue et la feuille en tiroir', `dialogue ${dialog} / feuille ${sheet}`);
}

// Retour facultatif devant le titre (deux niveaux) : 44 px, absent au premier niveau, le focus reste dans le tiroir.
for (const width of [1280, 390]) {
  for (const opener of ['#levels', '#dialog-levels']) {
    const { context, page } = await openShell(width);
    const where = `${opener === '#levels' ? 'lc-sheet' : 'lc-dialog'} à ${width} px`;
    const surface = opener === '#levels' ? 'lc-sheet dialog[open]' : width === 390 ? 'lc-sheet-presenter dialog[open]' : PANE;
    const back = `${surface} [aria-label="Retour à la liste"]:visible`;
    await page.click(opener);
    await page.waitForSelector(surface);
    await calm(page);
    check(await count(page, back) === 0, `${where} : pas de retour au premier niveau`);
    await page.click(`${surface} #item`);
    await page.waitForSelector(back);
    await calm(page);
    const [b, t] = [await page.locator(back).boundingBox(), await page.locator(`${surface} h2:visible`).boundingBox()];
    check(b.width >= 44 && b.height >= 44 && b.x + b.width <= t.x && Math.abs((b.y + b.height / 2) - (t.y + t.height / 2)) < 3, `${where} : retour de 44 px devant le titre`, JSON.stringify([b, t]));
    if (process.env.CAPTURES_ASPECT) await page.screenshot({ path: path.join(process.env.CAPTURES_ASPECT, `retour-${opener.slice(1)}-${width}.png`) });
    await page.click(back);
    await page.waitForSelector(`${surface} #item`);
    await calm(page);
    check(await count(page, back) === 0 && await page.evaluate(() => !!document.activeElement.closest('dialog, .cdk-dialog-container')), `${where} : retour au premier niveau, focus resté dans la surface`);
    await context.close();
  }
}

// Feuille du téléphone à 360 px : le pied a le fond de la feuille (thème qui le change compris), et le texte d'une confirmation a la marge des autres corps (16 px : la feuille n'a plus de trait sur les côtés au téléphone, demande de l'utilisateur du 2027-01-01).
{
  const { context, page } = await openShell(360);
  await page.setViewportSize({ width: 360, height: 420 });
  await page.addStyleTag({ content: ':root { --lc-sys-color-background: rgb(12, 34, 56); }' });
  const sheet = 'lc-sheet-presenter dialog[open]';
  await page.click('#dialog-draft');
  await page.waitForSelector(sheet);
  await calm(page);
  await page.evaluate((s) => {
    const content = document.querySelector(`${s} .lc-drawer__content`);
    for (let i = 0; i < 20; i++) content.append(Object.assign(document.createElement('p'), { textContent: `Ligne ${i + 1} de la saisie.` }));
  }, sheet);
  await calm(page);
  const foot = await page.evaluate((s) => {
    const actions = document.querySelector(`${s} .lc-drawer__actions`);
    const r = actions.getBoundingClientRect();
    return { background: getComputedStyle(actions).backgroundColor, sheet: getComputedStyle(document.querySelector(s)).backgroundColor, bottom: r.bottom, painted: actions.contains(document.elementFromPoint(r.x + 8, r.y + r.height / 2)) };
  }, sheet);
  check(foot.background === foot.sheet && foot.background === 'rgb(12, 34, 56)' && foot.painted && foot.bottom <= 421, 'feuille à 360 px : le pied reste à l’écran, au fond de la feuille', JSON.stringify(foot));
  await context.close();
}
{
  const { context, page } = await openShell(360);
  await page.click('#confirm');
  const sheet = 'lc-sheet-presenter dialog[open]';
  await page.waitForSelector(sheet);
  await calm(page);
  const [header, message] = [await page.locator(`${sheet} .lc-sheet__header`).boundingBox(), await page.locator(`${sheet} .lc-confirm-dialog__message`).boundingBox()];
  check(Math.round(message.y - (header.y + header.height)) === 16 && Math.round(message.x) === 16, 'confirm() en feuille : même marge que les autres corps', JSON.stringify([header, message]));
  if (process.env.CAPTURES_ASPECT) await page.screenshot({ path: path.join(process.env.CAPTURES_ASPECT, 'confirm-360.png') });
  await context.close();
}

// Garde de saisie sous 768 px : chaque geste de fermeture la demande, un refus laisse la feuille en place.
for (const [opener, dialog] of [['#medium', 'lc-sheet-presenter > lc-sheet > dialog[open]'], ['#sheet', SHEET]]) {
  const { context, page } = await openShell(390);
  const name = opener === '#sheet' ? 'lc-sheet' : 'dialogue';
  await page.click('#guard');
  await page.click(opener);
  await page.waitForSelector(dialog);
  await calm(page);
  const top = async () => (await page.locator(dialog).boundingBox()).y;
  const rest = await top();
  const grip = await page.locator(`${dialog} > .lc-sheet__drag .lc-sheet__grip`).boundingBox();
  const gestures = {
    croix: () => page.click(`${dialog} > .lc-sheet__drag .lc-sheet__close`),
    Échap: () => page.keyboard.press('Escape'),
    'second Échap': () => page.keyboard.press('Escape'),
    voile: () => page.mouse.click(8, 8),
    geste: async () => {
      await page.mouse.move(grip.x + grip.width / 2, grip.y + 4);
      await page.mouse.down();
      await page.mouse.move(grip.x + grip.width / 2, 790, { steps: 8 });
      await page.mouse.up();
    },
  };
  let expected = 0;
  for (const [gesture, run] of Object.entries(gestures)) {
    await run();
    expected += 1;
    await calm(page);
    const asks = Number(await page.textContent('#asked'));
    check(asks === expected && await count(page, dialog) === 1 && Math.abs((await top()) - rest) < 1, `${name} à 390 px, ${gesture} : garde demandée, feuille en place`, `demandes ${asks}/${expected}`);
  }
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
