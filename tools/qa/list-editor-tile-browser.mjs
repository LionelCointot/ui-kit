// Acceptation navigateur de docs/specs/2026-12-liste-retrait-et-tuile.md (Chromium, Storybook statique dist/storybook ; STORYBOOK_DIR pour une autre construction).
//   node tools/qa/list-editor-tile-browser.mjs
//   CA-6 (glisser à la souris, départ sur le libellé) · CA-6b (390 px : départ dans l'espace vide, entre commandes, marge ; les commandes gardent leur effet) · CA-7 (commandes : aucun glisser) · CA-8 (toucher, CDP : défilement puis appui long) · CA-11 (curseurs, renommage) · CA-12 (axe, clair et sombre) · CA-14 (ligne épinglée : place de la poignée, alignement des commandes).
// Story exigée (Forms/List editor) : `name: 'Removable'`, id `forms-list-editor--removable`, que le développeur crée :
//   - un lc-list-editor `removable`, ariaLabel renseigné, SEUL contenu de la page (la fenêtre défile, pas de conteneur à hauteur fixe) ;
//   - args (contrôles) pilotables par l'URL (`&args=touchDragDelay:200`) : `removable` (vrai par défaut), `touchDragDelay` (nombre, défaut du composant : 300) ;
//   - 12 lignes ordinaires `item-1` … `item-12` (libellé « Élément 1 » …, aucune locked ni busy) puis une ligne `p` « Autre » `pinned` en dernier : plus haut que 600 px à 390 px de large ;
//   - l'application applique `move` (déplace l'élément à `index`) et `remove` (le retire de `items`) ;
//   - deux <output> visibles dans la page, hors de la liste : `#qa-moves` dont le texte est la suite des `move` reçus, `id@index` séparés par « ; » (ex. « item-2@3 »),
//     et `#qa-removes` (ids reçus de `remove`, séparés par « ; »), vides au départ.
// Écrit AVANT le code (T0) : rouge attendu tant que la story, la corbeille et le glisser par la tuile manquent. Code de sortie 1 au moindre échec. Limite : Chromium seul.
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';
import { launch } from './launch.mjs';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook');
const axeSource = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');
const server = await staticServer(dir, { base: null });
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (name, ok, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${name}${ok ? '' : ` : ${detail}`}`); };
const sec = async (label, fn) => { try { await fn(); } catch (e) { check(`${label} : exception`, false, String(e.message).split('\n')[0]); } };

const STORY = 'forms-list-editor--removable';
const ROW = 'lc-list-editor .lc-list-editor__row';

async function open(opts, { args = '', theme = 'default' } = {}) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage(); page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(`${base}/iframe.html?id=${STORY}&viewMode=story&globals=theme:${theme}${args ? `&args=${args}` : ''}`);
  await page.waitForSelector(ROW, { state: 'attached', timeout: 15000 }); // attend le rendu de la story
  await calm(page, 100);
  return { page, ctx };
}
/** Centre (viewport) d'un élément de la ligne `id`. */
const center = (page, id, sel) => page.evaluate(([i, s]) => { const r = document.querySelector(`.lc-list-editor__row[data-id="${i}"] ${s}`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, [id, sel]);
const rowH = (page) => page.evaluate(() => { const r = [...document.querySelectorAll('.lc-list-editor__row')]; return r[1].getBoundingClientRect().top - r[0].getBoundingClientRect().top; });
const text = (page, sel) => page.evaluate((s) => document.querySelector(s)?.textContent.trim() ?? null, sel);
/** Le CDK attend la fin de son repli (~1,5 × la durée) avant d'émettre `dropped` : on attend la disparition de l'aperçu. */
const settled = async (page) => { await page.waitForSelector('.cdk-drag-preview', { state: 'detached', timeout: 5000 }); await calm(page, 100); };
/** Attend la fin réelle d'un défilement (inertie comprise) : scrollY identique sur 15 images de suite. */
const still = (page) => page.evaluate(async () => { let last = -1; let n = 0; const end = performance.now() + 8000; while (n < 15 && performance.now() < end) { await new Promise((r) => requestAnimationFrame(r)); n = scrollY === last ? n + 1 : 0; last = scrollY; } return n >= 15; });
const preview = (page) => page.evaluate(() => !!document.querySelector('.cdk-drag-preview'));
const order = (page) => page.evaluate(() => [...document.querySelectorAll('.lc-list-editor__row .lc-list-editor__name')].map((n) => n.textContent.trim()));

// CA-6 : souris, départ au milieu du libellé, deux lignes plus bas.
await sec('CA-6', async () => {
  const { page, ctx } = await open({ viewport: { width: 1280, height: 900 } });
  check('CA-6 précondition : une corbeille par ligne ordinaire (removable)', (await page.locator('button[aria-label^="Retirer"]').count()) >= 12);
  const h = await rowH(page); const from = await center(page, 'item-2', '.lc-list-editor__name');
  await page.mouse.move(from.x, from.y); await page.mouse.down();
  await page.mouse.move(from.x, from.y + h, { steps: 8 }); await page.mouse.move(from.x, from.y + 2 * h, { steps: 8 });
  check('CA-6 pendant le glisser : un aperçu CDK est présent', await preview(page));
  await page.mouse.up(); await settled(page);
  check('CA-6 move émis une fois avec le bon index (item-2@3)', (await text(page, '#qa-moves')) === 'item-2@3', await text(page, '#qa-moves'));
  check('CA-6 l\'ordre affiché suit (Élément 2 en 4e place)', (await order(page))[3] === 'Élément 2', (await order(page)).join(','));
  check('CA-6 aucune erreur de page', page.errors.length === 0, page.errors.join(' | '));
  await ctx.close();
});

// CA-6b : à 390 px, le glisser part de tout point de la tuile hors commande ; le libellé reste du texte et chaque commande garde son effet.
await sec('CA-6b', async () => {
  const { page, ctx } = await open({ viewport: { width: 390, height: 900 } });
  const id = 'item-6';
  /** Trois points de la ligne, calculés sur le DOM : droite de la dernière commande, entre deux commandes consécutives, marge à 4 px du bord. */
  const points = await page.evaluate((i) => {
    const row = document.querySelector(`.lc-list-editor__row[data-id="${i}"]`); const rr = row.getBoundingClientRect();
    const cmds = [...row.querySelectorAll('.lc-list-editor__actions button')].map((b) => b.getBoundingClientRect()).sort((a, b) => a.left - b.left);
    const last = cmds.at(-1); const gap = cmds.map((c, k) => (k ? { l: cmds[k - 1].right, r: c.left, y: c.top + c.height / 2 } : null)).filter((g) => g && g.r - g.l >= 2)[0];
    const hit = (x, y) => { const e = document.elementFromPoint(x, y); return !e?.closest('button, input, [role="switch"]'); };
    const out = { right: { x: (last.right + rr.right) / 2, y: last.top + last.height / 2 }, between: gap && { x: (gap.l + gap.r) / 2, y: gap.y }, margin: { x: rr.left + 4, y: rr.top + rr.height / 2 } };
    for (const k of Object.keys(out)) if (out[k]) out[k].free = hit(out[k].x, out[k].y);
    out.rightGap = rr.right - last.right;
    return out;
  }, id);
  check('CA-6b précondition : de la place libre à droite de la dernière commande (≥ 2 px) et entre deux commandes', points.rightGap >= 2 && !!points.between, JSON.stringify(points));
  for (const [name, p] of Object.entries({ 'espace vide à droite de la dernière commande': points.right, 'entre deux commandes': points.between, 'marge de la tuile à 4 px du bord': points.margin })) {
    if (!p) { check(`CA-6b ${name} : point introuvable`, false); continue; }
    check(`CA-6b ${name} : le point n'est sur aucune commande`, p.free, JSON.stringify(p));
    await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x, p.y + 60, { steps: 10 });
    check(`CA-6b ${name} : le glisser part (aperçu présent)`, await preview(page));
    await page.mouse.up(); await settled(page);
  }
  check('CA-6b le libellé reste lisible par textContent', (await text(page, `.lc-list-editor__row[data-id="${id}"] .lc-list-editor__name`)) === 'Élément 6', await text(page, `.lc-list-editor__row[data-id="${id}"] .lc-list-editor__name`));
  const clickAt = async (rowId, sel) => { const c = await center(page, rowId, sel); await page.mouse.click(c.x, c.y); };
  await clickAt(id, '[data-command="rename"]'); await calm(page, 100);
  check('CA-6b clic sur renommer : le champ s\'ouvre', (await page.locator(`.lc-list-editor__row[data-id="${id}"] .lc-list-editor__edit-input`).count()) === 1);
  await page.keyboard.press('Escape'); await calm(page, 100);
  await page.evaluate(() => { const sw = document.querySelector('.lc-list-editor__row[data-id="item-7"] [data-command="toggle"]'); window.__flips = 0; new MutationObserver((m) => { window.__flips += m.length; }).observe(sw, { attributes: true, attributeFilter: ['aria-checked'] }); });
  await clickAt('item-7', '[data-command="toggle"]'); await calm(page, 200);
  check('CA-6b clic sur l\'interrupteur : il bascule (aria-checked change)', (await page.evaluate(() => window.__flips)) >= 1, String(await page.evaluate(() => window.__flips)));
  await clickAt('item-8', 'button[aria-label^="Retirer"]'); await calm(page, 100);
  check('CA-6b clic sur la corbeille : remove émis (item-8)', (await text(page, '#qa-removes')) === 'item-8', await text(page, '#qa-removes'));
  check('CA-6b aucune erreur de page', page.errors.length === 0, page.errors.join(' | '));
  await ctx.close();
});

// CA-7 : appuyer sur une commande puis bouger : aucun glisser. Le champ de renommage est ouvert par un clic sur le crayon d'item-5.
await sec('CA-7', async () => {
  const { page, ctx } = await open({ viewport: { width: 1280, height: 900 } });
  const cases = [['interrupteur', 'item-3', '[data-command="toggle"]'], ['renommage', 'item-3', '[data-command="rename"]'], ['corbeille', 'item-3', 'button[aria-label^="Retirer"]']];
  for (const [name, id, sel] of cases) {
    const p = await center(page, id, sel);
    await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x, p.y + 60, { steps: 10 });
    check(`CA-7 ${name} : aucun aperçu pendant le mouvement`, !(await preview(page)));
    await page.mouse.up(); await page.mouse.move(0, 0); await calm(page, 100);
    check(`CA-7 ${name} : aucun move`, (await text(page, '#qa-moves')) === '', await text(page, '#qa-moves'));
    check(`CA-7 ${name} : rien n'est retiré`, (await text(page, '#qa-removes')) === '', await text(page, '#qa-removes'));
  }
  await page.locator('.lc-list-editor__row[data-id="item-5"] [data-command="rename"]').click();
  await page.waitForSelector('.lc-list-editor__row[data-id="item-5"] .lc-list-editor__edit-input'); // le champ est rendu après le clic : sans attente, la mesure tombait parfois sur un champ absent
  const p = await center(page, 'item-5', '.lc-list-editor__edit-input');
  await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x, p.y + 60, { steps: 10 });
  check('CA-7 champ de renommage ouvert : aucun aperçu', !(await preview(page)));
  await page.mouse.up(); await calm(page, 100);
  check('CA-7 champ de renommage ouvert : aucun move', (await text(page, '#qa-moves')) === '', await text(page, '#qa-moves'));
  await ctx.close();
});

// CA-8 : toucher réel (CDP). Délai réduit à 200 ms par l'URL.
await sec('CA-8', async () => {
  const { page, ctx } = await open({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }, { args: 'touchDragDelay:200' });
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const tall = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, vh: innerHeight }));
  check('CA-8 précondition : la page défile', tall.h > tall.vh + 100, JSON.stringify(tall));
  let p = await center(page, 'item-4', '.lc-list-editor__name');
  await touch('touchStart', p.x, p.y);
  for (let i = 1; i <= 10; i++) await touch('touchMove', p.x, p.y - i * 30);
  const during = await preview(page);
  await touch('touchEnd', p.x, p.y - 300); await page.waitForTimeout(300);
  check('CA-8 glisser vers le haut dès le contact : la page défile (scrollY > 0)', (await page.evaluate(() => scrollY)) > 0, String(await page.evaluate(() => scrollY)));
  check('CA-8 glisser immédiat : aucun aperçu, aucun move', !during && !(await preview(page)) && (await text(page, '#qa-moves')) === '', `${during} ${await text(page, '#qa-moves')}`);
  await still(page); // l'inertie du balayage peut encore faire défiler la page : on l'attend avant de remettre en haut
  await page.evaluate(() => scrollTo(0, 0));
  check('CA-8 précondition : la page est en haut et immobile avant le second geste', (await still(page)) && (await page.evaluate(() => scrollY)) === 0, String(await page.evaluate(() => scrollY)));
  await calm(page, 100);
  const h = await rowH(page); p = await center(page, 'item-4', '.lc-list-editor__name');
  await touch('touchStart', p.x, p.y); await page.waitForTimeout(450); // plus que le délai de 200 ms, sans bouger
  const held = await page.evaluate(() => scrollY); // base : un reste d'inertie du balayage précédent peut avoir bougé la page avant le glisser
  for (let i = 1; i <= 10; i++) await touch('touchMove', p.x, p.y + (i * 2 * h) / 10);
  check('CA-8 appui tenu puis glisser : l\'aperçu est présent', await preview(page));
  check('CA-8 la page n\'a pas défilé pendant le glisser tenu (scrollY inchangé depuis l\'appui)', (await page.evaluate(() => scrollY)) === held, `${held} -> ${await page.evaluate(() => scrollY)}`);
  await touch('touchEnd', p.x, p.y + 2 * h); await settled(page);
  check('CA-8 move émis à la pose (item-4@5)', (await text(page, '#qa-moves')) === 'item-4@5', await text(page, '#qa-moves'));
  await ctx.close();
});

// CA-11 : curseurs à pointeur fin, ligne en renommage.
await sec('CA-11', async () => {
  const { page, ctx } = await open({ viewport: { width: 1280, height: 900 } });
  // Curseur de ce que le pointeur touche au centre du libellé : indépendant du mécanisme (poignée sur __main ou couche de saisie).
  const cursor = (id) => page.evaluate((i) => { const row = document.querySelector(`.lc-list-editor__row[data-id="${i}"]`); row.scrollIntoView({ block: 'center' }); const n = row.querySelector('.lc-list-editor__name'); const r = (n ?? row).getBoundingClientRect(); /* en renommage il n'y a plus de libellé : marge de la tuile */ const x = n ? r.left + r.width / 2 : r.left + 4; const y = n ? r.top + r.height / 2 : r.top + 4; return getComputedStyle(document.elementFromPoint(x, y)).cursor; }, id);
  check('CA-11 pointeur fin : curseur grab sous le libellé d\'une ligne mobile', (await page.evaluate(() => matchMedia('(pointer: fine)').matches)) && (await cursor('item-1')) === 'grab', await cursor('item-1'));
  const pinned = await cursor('p');
  check('CA-11 ligne pinned : curseur par défaut', pinned === 'auto' || pinned === 'default', pinned);
  await page.locator('.lc-list-editor__row[data-id="item-2"] [data-command="rename"]').click();
  await page.waitForSelector('.lc-list-editor__row[data-id="item-2"] .lc-list-editor__edit-input'); await calm(page, 100); // le champ est là : la ligne a fini de se redessiner (sans la couche de saisie)
  const renaming = await cursor('item-2');
  check('CA-11 ligne en renommage : curseur par défaut', renaming === 'auto' || renaming === 'default', renaming);
  const r = await page.evaluate(() => { const b = document.querySelector('.lc-list-editor__row[data-id="item-2"]').getBoundingClientRect(); return { x: b.left + 4, y: b.top + 4 }; });
  await page.mouse.move(r.x, r.y); await page.mouse.down(); await page.mouse.move(r.x, r.y + 100, { steps: 10 });
  check('CA-11 aucun glisser depuis une ligne en renommage (pas d\'aperçu)', !(await preview(page)));
  await page.mouse.up(); await calm(page, 100);
  check('CA-11 aucun move depuis une ligne en renommage', (await text(page, '#qa-moves')) === '', await text(page, '#qa-moves'));
  await ctx.close();
});

// CA-14 : la place vide de la poignée d'une ligne épinglée (`__handle-gap`) tient la largeur d'un bouton à 390 px, disparaît dès 768 px ; les commandes restent alignées à droite.
await sec('CA-14', async () => {
  for (const [width, gapShown] of [[390, true], [1280, false]]) {
    const { page, ctx } = await open({ viewport: { width, height: 900 } });
    const m = await page.evaluate(() => {
      const right = (row) => [...row.querySelectorAll('.lc-list-editor__actions button')].at(-1).getBoundingClientRect().right;
      const gap = document.querySelector('.lc-list-editor__row[data-id="p"] .lc-list-editor__handle-gap');
      const rows = (id) => document.querySelector(`.lc-list-editor__row[data-id="${id}"]`);
      return { has: !!gap, boxes: gap?.getClientRects().length, display: gap && getComputedStyle(gap).display, w: gap?.getBoundingClientRect().width, handle: rows('item-1').querySelector('[data-command="handle"]').getBoundingClientRect().width, pinnedRight: right(rows('p')), otherRight: right(rows('item-1')) };
    });
    check(`CA-14 ${width} px : la ligne épinglée a sa place de poignée`, m.has, JSON.stringify(m));
    if (gapShown) check('CA-14 390 px : la place a la largeur du bouton de poignée (± 1 px)', Math.abs(m.w - m.handle) <= 1 && m.w > 0, `${m.w} vs ${m.handle}`);
    else {
      check('CA-14 1280 px : la place n\'a pas de boîte (display: none)', m.display === 'none' && m.boxes === 0, JSON.stringify(m));
      check('CA-14 1280 px : dernier bouton de la ligne épinglée aligné sur les autres lignes (± 1 px)', Math.abs(m.pinnedRight - m.otherRight) <= 1, `${m.pinnedRight} vs ${m.otherRight}`);
    }
    await ctx.close();
  }
});

// CA-12 : axe sur la story, en clair et en sombre.
for (const theme of ['default', 'dark']) {
  await sec(`CA-12 ${theme}`, async () => {
    const { page, ctx } = await open({ viewport: { width: 1280, height: 800 } }, { theme });
    const res = await page.evaluate(async (src) => { (0, eval)(src); const run = await window.axe.run(document.querySelector('#storybook-root'), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] }, resultTypes: ['violations'] }); return run.violations.map((x) => ({ id: x.id, impact: x.impact, n: x.nodes.length, t: x.nodes[0]?.target?.join(' ') })); }, axeSource);
    check(`CA-12 axe ${theme.padEnd(7)} story « Removable »`, res.length === 0 && page.errors.length === 0, JSON.stringify({ res, errors: page.errors }));
    await ctx.close();
  });
}

await browser.close();
await server.close?.();
process.exit(failures ? 1 : 0);
