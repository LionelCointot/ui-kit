// Acceptation navigateur T2 de docs/specs/2026-12-textes-longs-et-alignement.md : CA-5 (en-tête de carte), CA-4 (carte cliquable, carte repliable), CA-13 (rangée de lc-grid). Passe 2 en fin de fichier : CA-11 (lc-data-table, lc-tree-table), CA-12 (lc-table en cartes, lc-activity-feed), harnais QA/Textes longs tableaux (data/src/stories/textes-longs-tableaux.acceptance.qa.stories.ts). Chromium seul ; Storybook statique (STORYBOOK_DIR ou dist/storybook).
//   node tools/qa/textes-longs-browser.mjs
// Harnais : QA/Layout/Card long texts (qa-layout-card-long-texts--acceptance et --row, card-long-texts.acceptance.qa.stories.ts).
// Stories du produit lues (écrites par le développeur, nommées « Textes longs ») : layout-card--long-texts (au moins un lc-card-header, chacun avec ses textes coupés) et layout-grid--long-texts (lc-card en rangées de même hauteur).
// Écrit AVANT le code : rouge attendu. Valeurs attendues : la spec (1 ligne, centres à 2 px, hauteurs à 1 px), jamais copiées du code.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';
import { launch } from './launch.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { base } = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'), { base: null });
const browser = await launch();
let failures = 0;
const check = (name, ok, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${name}${ok ? '' : ` : ${detail}`}`); };
const sec = async (label, fn) => { try { await fn(); } catch (e) { check(`${label} : exception`, false, String(e.message).split('\n')[0]); } };
const ACCEPTANCE = 'qa-layout-card-long-texts--acceptance';
const PASS1 = 'qa-textes-longs--acceptance';

async function open(id, viewport, opts = {}, wait = 'lc-card') {
  const ctx = await browser.newContext({ viewport, ...opts });
  const page = await ctx.newPage();
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`);
  await page.waitForSelector(wait, { state: 'attached', timeout: 8000 });
  await calm(page, 150);
  return { page, ctx };
}

/** Une ligne : hauteur du texte (Range) au plus 1,2 × la hauteur de ligne (spec 9.2) ; débordement : coupé. */
const lineState = (el) => {
  const cs = getComputedStyle(el);
  const range = document.createRange();
  range.selectNodeContents(el);
  const r = range.getBoundingClientRect();
  const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
  return { oneLine: r.height <= line * 1.2, cut: el.scrollWidth > el.clientWidth, cy: (el.getBoundingClientRect().top + el.getBoundingClientRect().bottom) / 2 };
};
/** Texte qui défile : `text-indent` négatif (lcTruncate) ; repos : 0. */
const indent = (page, sel) => page.locator(sel).evaluateAll((els) => els.length ? -parseFloat(getComputedStyle(els[0]).textIndent) || 0 : NaN);
const scrolls = (page, sel) => page.waitForFunction((s) => -parseFloat(getComputedStyle(document.querySelector(s)).textIndent) > 5, sel, { timeout: 3000 }).then(() => true, () => false);
const rests = (page, sel) => page.waitForFunction((s) => (-parseFloat(getComputedStyle(document.querySelector(s)).textIndent) || 0) === 0, sel, { timeout: 6000 }).then(() => true, () => false);

// ---------- CA-5 : titre, sous-titre sur une ligne, coupés ; actions sur la ligne du titre ----------
for (const width of [360, 1280]) {
  await sec(`CA-5 ${width}`, async () => {
    const { page, ctx } = await open(ACCEPTANCE, { width, height: 800 });
    const cuts = await page.locator('#head lc-card-header .lc-truncate').evaluateAll((els) => els.map((el) => `${el.tagName}|${el.textContent}`));
    check(`CA-5 ${width} px : le titre et le sous-titre portent lcTruncate (2 textes coupés)`, cuts.length === 2, JSON.stringify(cuts));
    if (cuts.length === 2) {
      for (const [i, name] of [[0, 'titre'], [1, 'sous-titre']]) {
        const s = await page.locator('#head lc-card-header .lc-truncate').nth(i).evaluate(lineState);
        check(`CA-5 ${width} px : ${name} sur une ligne, coupé`, s.oneLine && s.cut, JSON.stringify(s));
      }
      const t = await page.locator('#head lc-card-header .lc-truncate').nth(0).evaluate((el) => { const r = el.getBoundingClientRect(); return (r.top + r.bottom) / 2; });
      const a = await page.locator('#head [lcCardActions]').evaluate((el) => { const r = el.getBoundingClientRect(), c = el.closest('lc-card').getBoundingClientRect(); return { cy: (r.top + r.bottom) / 2, inside: r.left >= c.left && r.right <= c.right && r.width > 0 }; });
      check(`CA-5 ${width} px : l'action est dans la carte, centre à moins de 2 px de celui du titre`, a.inside && Math.abs(a.cy - t) < 2, `titre ${t}, action ${JSON.stringify(a)}`);
    }
    await ctx.close();
  });
}

// ---------- CA-4 : carte cliquable ----------
await sec('CA-4 carte cliquable', async () => {
  const T = '#linked lc-card-header .lc-truncate';
  const { page, ctx } = await open(ACCEPTANCE, { width: 1000, height: 900 });
  check('CA-4 pointeur fin', await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches), 'contexte sans pointeur fin');
  check('CA-4 carte cliquable : la zone est l\'hôte lc-card--linked', await page.locator('#linked').evaluate((el) => el.classList.contains('lc-card--linked') && el.hasAttribute('data-lc-truncate-zone')), 'data-lc-truncate-zone absent');
  check('CA-4 carte cliquable : le titre est coupé (lcTruncate)', (await page.locator(T).count()) >= 1, 'aucun .lc-truncate dans l\'en-tête');
  if (await page.locator(T).count() < 1) { await ctx.close(); return; }
  await page.locator('#linked').scrollIntoViewIfNeeded();
  const card = await page.locator('#linked').boundingBox();
  const title = await page.locator(T).first().boundingBox();
  const far = { x: card.x + 12, y: card.y + card.height - 12 }; // coin bas gauche : loin du titre
  check('CA-4 le point de survol est hors du titre', far.y > title.y + title.height, JSON.stringify({ far, title }));
  await page.mouse.move(0, 0);
  await page.mouse.move(far.x, far.y);
  check('CA-4 survol d\'un point de la carte hors du titre : le titre défile', await scrolls(page, T), `text-indent ${await indent(page, T)}`);
  await page.mouse.click(far.x, far.y);
  check('CA-4 clic réel dans la carte : suit le lien (#opened)', await page.evaluate(() => location.hash) === '#opened', await page.evaluate(() => location.hash));
  await page.mouse.move(0, 0);
  check('CA-4 sortie : le titre revient à 0', await rests(page, T), `text-indent ${await indent(page, T)}`);
  await page.evaluate(() => { history.replaceState(null, '', '#'); document.querySelector('#head [lcCardActions]').focus(); }); // dernier élément focalisable avant la carte liée
  await page.keyboard.press('Tab');
  check('CA-4 Tab : le lien de la carte a le focus', await page.evaluate(() => document.activeElement?.matches('#linked a[lcCardLink]')), await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 60)));
  check('CA-4 focus clavier du lien : le titre défile', await scrolls(page, T), `text-indent ${await indent(page, T)}`);
  await ctx.close();
});

// ---------- CA-4 : carte repliable ----------
await sec('CA-4 carte repliable', async () => {
  const T = '#fold .lc-card-header__toggle .lc-truncate';
  const BTN = '#fold .lc-card-header__toggle';
  const { page, ctx } = await open(ACCEPTANCE, { width: 1000, height: 900 });
  check('CA-4 carte repliable : le titre du bouton est coupé (lcTruncate)', (await page.locator(T).count()) === 1, 'aucun .lc-truncate dans le bouton');
  if ((await page.locator(T).count()) !== 1) { await ctx.close(); return; }
  await page.locator(BTN).scrollIntoViewIfNeeded();
  const chevron = await page.locator(`${BTN} .lc-card-header__chevron`).boundingBox();
  await page.mouse.move(0, 0);
  await page.mouse.move(chevron.x + chevron.width / 2, chevron.y + chevron.height / 2);
  check('CA-4 survol du bouton (sur le chevron, hors du texte) : le titre défile', await scrolls(page, T), `text-indent ${await indent(page, T)}`);
  const before = await page.locator(BTN).getAttribute('aria-expanded');
  await page.mouse.click(chevron.x + chevron.width / 2, chevron.y + chevron.height / 2);
  const flipped = await page.waitForFunction(([sel, was]) => document.querySelector(sel).getAttribute('aria-expanded') !== was, [BTN, before], { timeout: 3000 }).then(() => true, () => false);
  check('CA-4 clic réel sur le bouton : la carte se replie ou se déplie', flipped, `aria-expanded ${before}`);
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.activeElement?.blur());
  check('CA-4 sortie : le titre revient à 0', await rests(page, T), `text-indent ${await indent(page, T)}`);
  await page.locator(BTN).focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  check('CA-4 focus clavier du bouton : le titre défile', await scrolls(page, T), `text-indent ${await indent(page, T)}`);
  await ctx.close();
});

// ---------- CA-13 : deux cartes d'une rangée, même hauteur ----------
for (const width of [360, 1280]) {
  await sec(`CA-13 ${width}`, async () => {
    const { page, ctx } = await open('qa-layout-card-long-texts--row', { width, height: 800 });
    const m = await page.evaluate(() => {
      const r = (id) => document.getElementById(id).getBoundingClientRect();
      const a = r('c1'), b = r('c2');
      return { sameRow: Math.abs(a.top - b.top) < 1 && b.left > a.left, h1: a.height, h2: b.height, inner1: document.querySelector('#c1 .lc-card__content').getBoundingClientRect().height, inner2: document.querySelector('#c2 .lc-card__content').getBoundingClientRect().height };
    });
    check(`CA-13 ${width} px : témoin, les cartes sont dans la même rangée et leurs contenus diffèrent`, m.sameRow && m.inner2 > m.inner1 + 30, JSON.stringify(m));
    check(`CA-13 ${width} px : même hauteur à 1 px près`, Math.abs(m.h1 - m.h2) <= 1, `${m.h1} contre ${m.h2}`);
    await ctx.close();
  });
}

// ---------- Passe 1 : badge, kpi, segmenté, liste de description, navigation (harnais QA/Textes longs) ----------
const cutInfo = (page, sel) => page.locator(sel).evaluateAll((els, fn) => els.map((el) => new Function('el', `return (${fn})(el)`)(el)), lineState.toString());
const oneLineCut = (infos) => infos.length > 0 && infos.every((s) => s.oneLine && s.cut);

await sec('CA-9 badge', async () => {
  const { page, ctx } = await open(PASS1, { width: 1280, height: 900 }, {}, '#b-flat');
  for (const id of ['b-flat', 'b-solid', 'b-status']) {
    const infos = await cutInfo(page, `#${id} .lc-truncate`);
    check(`CA-9 ${id} : le texte est coupé sur une ligne (lcTruncate)`, infos.length === 1 && oneLineCut(infos), JSON.stringify(infos));
    const m = await page.locator(`#${id}`).evaluate((el) => ({ right: el.getBoundingClientRect().right, box: el.parentElement.getBoundingClientRect().right }));
    check(`CA-9 ${id} : le bord droit ne dépasse pas celui de sa boîte de 6 rem`, m.right <= m.box + 0.5, JSON.stringify(m));
  }
  await ctx.close();
});

for (const width of [360, 1280]) {
  await sec(`CA-8 ${width}`, async () => {
    const { page, ctx } = await open(PASS1, { width, height: 900 }, {}, '#k');
    await page.waitForFunction(() => document.querySelector('#k .lc-kpi-card__value')?.textContent.includes('euros'));
    check(`CA-8 ${width} px : libellé et détail coupés sur une ligne`, oneLineCut(await cutInfo(page, '#k .lc-kpi-card__label .lc-truncate, #k .lc-kpi-card__label.lc-truncate')) && oneLineCut(await cutInfo(page, '#k .lc-kpi-card__hint .lc-truncate, #k .lc-kpi-card__hint.lc-truncate')), 'libellé ou détail non coupé');
    const v = await page.evaluate(() => {
      const val = (id) => document.querySelector(`#${id} .lc-kpi-card__value`);
      const el = val('k'); const range = document.createRange(); range.selectNodeContents(el);
      const r = range.getBoundingClientRect(); const card = document.getElementById('k').getBoundingClientRect();
      return { text: el.textContent, cut: el.scrollWidth > el.clientWidth + 1, inside: r.right <= card.right + 0.5 && r.left >= card.left - 0.5, font: getComputedStyle(el).fontSize, ref: getComputedStyle(val('kref')).fontSize, truncated: !!el.closest('.lc-truncate') || !!el.querySelector('.lc-truncate') };
    });
    check(`CA-8 ${width} px : la valeur garde tous ses caractères, à sa taille de police`, v.text === '1 234 567 890 euros' && !v.cut && v.inside && !v.truncated && v.font === v.ref, JSON.stringify(v));
    await ctx.close();
  });
}

await sec('CA-10 segmenté', async () => {
  const { page, ctx } = await open(PASS1, { width: 360, height: 900 }, {}, '#seg');
  check('CA-10 segmenté : chaque libellé est coupé sur une ligne', oneLineCut(await cutInfo(page, '#seg button[role="radio"] .lc-truncate')) && (await page.locator('#seg .lc-truncate').count()) === 3, 'libellés non coupés');
  const w = await page.locator('#seg button[role="radio"]').evaluateAll((b) => b.map((x) => x.getBoundingClientRect().width));
  check('CA-10 segmenté : segments de largeur égale (1 px)', w.length === 3 && Math.max(...w) - Math.min(...w) <= 1, JSON.stringify(w));
  await ctx.close();
});

await sec('CA-6 liste de description', async () => {
  const { page, ctx } = await open(PASS1, { width: 360, height: 900 }, {}, '#dl .lc-description-list__row');
  const rows = await page.locator('#dl .lc-description-list__row').evaluateAll((rs) => rs.map((row) => {
    const mid = (el) => { const r = el.getBoundingClientRect(); return (r.top + r.bottom) / 2; };
    const value = row.querySelector('dd.lc-description-list__value .lc-truncate:not(.lc-description-list__detail)') ?? row.querySelector('dd.lc-description-list__value');
    const range = document.createRange(); range.selectNodeContents(value);
    const vr = range.getBoundingClientRect();
    const other = row.querySelector('.lc-description-list__action button, .lc-badge');
    return { h: row.getBoundingClientRect().height, vMid: (vr.top + vr.bottom) / 2, oMid: other ? mid(other) : null, wrapped: row.querySelector('dd.lc-description-list__value .lc-truncate') === null };
  }));
  check('CA-6 4 rangées lues', rows.length === 4, String(rows.length));
  if (rows.length === 4) {
    check('CA-6 terme, valeur et détail coupés sur une ligne (rangée 0)', oneLineCut(await page.locator('#dl .lc-description-list__row').nth(0).locator('.lc-truncate').evaluateAll((els, fn) => els.map((el) => new Function('el', `return (${fn})(el)`)(el)), lineState.toString())) && (await page.locator('#dl .lc-description-list__row').nth(0).locator('.lc-truncate').count()) === 3, 'trois textes coupés attendus');
    check('CA-6 l\'action est centrée sur la ligne de la valeur (écart < 2 px)', rows[1].oMid !== null && Math.abs(rows[1].oMid - rows[1].vMid) < 2, JSON.stringify(rows[1]));
    check('CA-6 la pastille est centrée sur la ligne de la valeur (écart < 2 px)', rows[2].oMid !== null && Math.abs(rows[2].oMid - rows[2].vMid) < 2, JSON.stringify(rows[2]));
    check('CA-6 une rangée avec action a la hauteur d\'une rangée sans action (1 px)', Math.abs(rows[1].h - rows[0].h) <= 1, `${rows[1].h} contre ${rows[0].h}`);
    const wrapLines = await page.locator('#dl .lc-description-list__row').nth(3).locator('dd.lc-description-list__value').evaluate((el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight || '20'); });
    check('CA-7 wrap : la valeur passe à la ligne (plus d\'une ligne, non coupée)', rows[3].wrapped && wrapLines > 1.5, `${wrapLines} lignes, wrapped ${rows[3].wrapped}`);
  }
  await ctx.close();
});

await sec('CA-10 et CA-4 navigation', async () => {
  const { page, ctx } = await open(PASS1, { width: 1000, height: 900 }, {}, '#n-long');
  check('CA-4 pointeur fin', await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches), 'contexte sans pointeur fin');
  check('CA-10 libellé d\'entrée coupé sur une ligne', oneLineCut(await cutInfo(page, '#n-long .lc-nav-item__label .lc-truncate, #n-long .lc-nav-item__label.lc-truncate')), 'libellé non coupé');
  check('CA-10 titre de groupe coupé sur une ligne', oneLineCut(await cutInfo(page, '#g-long .lc-nav-group__label .lc-truncate, #g-long .lc-nav-group__label.lc-truncate')), 'titre non coupé');
  const badges = await page.locator('#n-long .lc-nav-item__badge, #n-short .lc-nav-item__badge').evaluateAll((b) => b.map((x) => x.getBoundingClientRect().width));
  check('CA-10 la pastille garde la même largeur avec un libellé long et court', badges.length === 2 && Math.abs(badges[0] - badges[1]) <= 0.5, JSON.stringify(badges));
  const T = '#n-long .lc-nav-item__label .lc-truncate, #n-long .lc-nav-item__label.lc-truncate';
  await page.locator('#n-long').scrollIntoViewIfNeeded();
  const icon = await page.locator('#n-long .lc-nav-item__icon').boundingBox();
  await page.mouse.move(0, 0);
  await page.mouse.move(icon.x + icon.width / 2, icon.y + icon.height / 2);
  check('CA-4 survol de l\'icône de l\'entrée (hors du texte) : le libellé défile', await scrolls(page, T), `text-indent ${await indent(page, T)}`);
  await page.mouse.click(icon.x + icon.width / 2, icon.y + icon.height / 2);
  check('CA-4 clic réel sur l\'entrée : suit le lien (#page)', await page.evaluate(() => location.hash) === '#page', await page.evaluate(() => location.hash));
  await page.mouse.move(0, 0);
  check('CA-4 sortie : le libellé revient à 0', await rests(page, T), `text-indent ${await indent(page, T)}`);
  await page.evaluate(() => { history.replaceState(null, '', '#'); [...document.querySelectorAll('#dl button')].at(-1).focus(); }); // dernier élément focalisable avant la navigation
  await page.keyboard.press('Tab');
  check('CA-4 Tab : l\'entrée a le focus', await page.evaluate(() => document.activeElement?.id) === 'n-long', await page.evaluate(() => document.activeElement?.id));
  check('CA-4 focus clavier de l\'entrée : le libellé défile', await scrolls(page, T), `text-indent ${await indent(page, T)}`);
  const G = '#g-fold .lc-nav-group__label .lc-truncate, #g-fold .lc-nav-group__label.lc-truncate';
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  check('CA-4 Tab : le bouton du groupe repliable a le focus', await page.evaluate(() => document.activeElement?.matches('#g-fold .lc-nav-group__toggle')), await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 60)));
  check('CA-4 focus clavier du bouton de groupe : le titre défile', await scrolls(page, G), `text-indent ${await indent(page, G)}`);
  await ctx.close();
});

// ---------- Stories du produit « Textes longs » (écrites par le développeur) ----------
const PRODUCT = [['layout-card--long-texts', 'lc-card-header'], ['layout-grid--long-texts', 'lc-card'], ['feedback-badge--long-texts', 'lc-badge'], ['data-kpi-card--long-texts', 'lc-kpi-card'], ['forms-segmented-control--long-texts', 'lc-segmented-control'], ['data-description-list--long-texts', 'lc-description-list'], ['navigation-nav-item--long-texts', '[lcNavItem]'], ['navigation-nav-group--long-texts', 'lc-nav-group']];
for (const [id, tag] of PRODUCT) {
  for (const width of [360, 1280]) {
    await sec(`story ${id} ${width}`, async () => {
      const { page, ctx } = await open(id, { width, height: 800 }, {}, tag);
      await calm(page, 300);
      const m = await page.evaluate((tag) => ({ cuts: document.querySelectorAll(`${tag} .lc-truncate, ${tag}.lc-truncate`).length, count: document.querySelectorAll(tag).length, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }), tag);
      check(`story « Textes longs » ${id} ${width} px : textes coupés dans ${tag}, aucun débordement de page`, m.count > 0 && (tag === 'lc-card' || m.cuts > 0) && !m.overflow, JSON.stringify(m));
      if (id === 'layout-grid--long-texts') {
        const rows = await page.evaluate(() => { const by = new Map(); for (const c of document.querySelectorAll('lc-grid lc-card')) { const r = c.getBoundingClientRect(); const k = Math.round(r.top); (by.get(k) ?? by.set(k, []).get(k)).push(r.height); } return [...by.values()]; });
        check(`story « Textes longs » de lc-grid ${width} px : une rangée de 2 cartes au moins, hauteurs égales à 1 px`, rows.some((r) => r.length >= 2) && rows.every((r) => Math.max(...r) - Math.min(...r) <= 1), JSON.stringify(rows));
      }
      await ctx.close();
    });
  }
}

// ---------- Passe 2 : tableaux (CA-11, CA-12) ; harnais QA/Textes longs tableaux ----------
const PASS2 = 'qa-textes-longs-tableaux--acceptance';
const wrapsMore = (el) => { const r = document.createRange(); r.selectNodeContents(el); const cs = getComputedStyle(el); const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2; return r.getBoundingClientRect().height > line * 1.5; };
const oneLineOf = (el) => { const r = document.createRange(); r.selectNodeContents(el); const cs = getComputedStyle(el); const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2; return r.getBoundingClientRect().height <= line * 1.2; };

for (const width of [1280, 360]) {
  const mode = width === 1280 ? 'bureau' : 'cartes';
  await sec(`CA-11 lc-data-table ${mode}`, async () => {
    const { page, ctx } = await open(PASS2, { width, height: 900 }, {}, '#dt tbody tr td');
    const td = (k) => `#dt tbody tr:first-child td:nth-child(${k})`;
    for (const [k, name] of [[1, 'objet (largeur 12rem)'], [2, 'note (10rem)'], [4, 'colonne sans largeur']]) {
      const infos = await cutInfo(page, `${td(k)} .lc-truncate`);
      check(`CA-11 ${mode} : cellule texte « ${name} » coupée sur une ligne (lcTruncate)`, infos.length === 1 && oneLineCut(infos), JSON.stringify(infos));
    }
    check(`CA-11 ${mode} : colonne wrap: true, aucun lcTruncate et le texte passe à la ligne`, (await page.locator(`${td(3)} .lc-truncate`).count()) === 0 && await page.locator(td(3)).evaluate(wrapsMore), 'texte non passé à la ligne ou coupé');
    check(`CA-11 ${mode} : le modèle lcCell n'est pas enveloppé par lcTruncate (ni la cellule ni un ancêtre du modèle)`, await page.locator(`${td(5)} .tplbox`).evaluate((el) => !el.closest('.lc-truncate') && !el.parentElement.classList.contains('lc-truncate')), 'modèle sous un .lc-truncate');
    const t = await page.locator(td(5)).evaluate((cell) => { const box = cell.querySelector('.tplbox'), c = cell.getBoundingClientRect(), b = box.getBoundingClientRect(), bd = cell.querySelector('lc-badge'); return { inside: b.right <= c.right + 0.5, badgeW: bd.getBoundingClientRect().width, badgeScroll: bd.scrollWidth }; });
    check(`CA-11 ${mode} : contenu du modèle contenu dans sa cellule, pastille intacte`, t.inside && t.badgeW >= t.badgeScroll - 1, JSON.stringify(t));
    check(`CA-11 ${mode} : texte du modèle coupé sur une ligne par l'application (lcTruncate)`, oneLineCut(await cutInfo(page, `${td(5)} .tpltext`)), 'texte du modèle non coupé');
    if (width === 1280) check('CA-11 bureau : en-tête de colonne long passe à la ligne', await page.locator('#dt thead th:nth-child(6)').evaluate(wrapsMore), 'en-tête sur une ligne');
    check(`CA-15 ${mode} : le texte entier reste dans textContent de la cellule`, (await page.locator(td(1)).textContent()).includes('Assemblée générale extraordinaire de la copropriété Les Tilleuls, résolution sur le ravalement des façades'), 'texte tronqué dans le DOM');
    await ctx.close();
  });
}

await sec('CA-11 jeton de largeur minimale', async () => {
  const { page, ctx } = await open(PASS2, { width: 1280, height: 900 }, {}, '#dtmin tbody tr td');
  const m = await page.evaluate(() => {
    const table = document.querySelector('#dtmin table');
    const token = getComputedStyle(table).getPropertyValue('--lc-data-table-column-min-width').trim();
    const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;inline-size:var(--lc-data-table-column-min-width,0px)'; table.parentElement.append(probe);
    const px = probe.getBoundingClientRect().width; probe.remove();
    return { token, px, widths: [...table.querySelectorAll('thead th')].map((th) => Math.round(th.getBoundingClientRect().width * 10) / 10) };
  });
  check('CA-11 le jeton --lc-data-table-column-min-width est défini (valeur positive) sur le tableau', m.token !== '' && m.px > 0, JSON.stringify(m));
  check('CA-11 six colonnes sans width ni minWidth dans 20 rem : aucune sous le jeton', m.px > 0 && m.widths.length === 6 && m.widths.every((w) => w >= m.px - 0.5), JSON.stringify(m));
  await ctx.close();
});

await sec('CA-11 lc-tree-table', async () => {
  const { page, ctx } = await open(PASS2, { width: 360, height: 900 }, {}, '#tt tbody tr td');
  const cells = await page.locator('#tt tbody tr td').evaluateAll((tds, fn) => tds.map((td) => new Function('el', `return (${fn})(el)`)(td.querySelector('.lc-tree-table__content') ?? td)), oneLineOf.toString());
  check('CA-11 lc-tree-table : chacune des cellules (3 lignes × 3 colonnes) reste sur une ligne', cells.length === 9 && cells.every(Boolean), JSON.stringify(cells));
  check('CA-11 lc-tree-table : le modèle lcCell n\'est pas enveloppé par lcTruncate', await page.locator('#tt .tplbox').first().evaluate((el) => !el.closest('.lc-truncate')), 'modèle sous un .lc-truncate');
  const zones = await page.locator('#tt tbody tr').evaluateAll((trs) => trs.map((tr) => tr.hasAttribute('data-lc-truncate-zone')));
  check('CA-12 lc-tree-table : chaque ligne porte data-lc-truncate-zone (CA-4)', zones.length === 3 && zones.every(Boolean), JSON.stringify(zones));
  await ctx.close();
});

await sec('CA-12 lc-table en cartes', async () => {
  const { page, ctx } = await open(PASS2, { width: 360, height: 900 }, {}, '#tc .lc-table__card-toggle');
  const m = await page.locator('#tc tbody tr').first().evaluate((tr) => {
    const title = tr.querySelector('.title'), toggle = tr.querySelector('.lc-table__card-toggle'), action = tr.querySelector('.lc-table__card-action'), act = tr.querySelector('button.act');
    const range = document.createRange(); range.selectNodeContents(title);
    const rr = range.getBoundingClientRect(), cs = getComputedStyle(title), line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
    let clip = false;
    for (let el = title; el && el !== toggle.parentElement; el = el.parentElement) if (/hidden|clip/.test(getComputedStyle(el).overflowX) && el.clientWidth < rr.width - 1) clip = true;
    const row = tr.getBoundingClientRect(), a = act.getBoundingClientRect(), t = toggle.getBoundingClientRect();
    return { oneLine: rr.height <= line * 1.2, clip, actionVisible: a.width > 0 && a.right <= row.right + 0.5 && a.left >= t.right - 0.5, shrink: getComputedStyle(action).flexShrink, grow: getComputedStyle(action).flexGrow, zone: toggle.hasAttribute('data-lc-truncate-zone') };
  });
  check('CA-12 lc-table cartes : le titre tient sur une ligne et est coupé (clippé par la carte)', m.oneLine && m.clip, JSON.stringify(m));
  check('CA-12 lc-table cartes : l\'action reste visible dans la carte, à droite du bouton', m.actionVisible, JSON.stringify(m));
  check('CA-12 lc-table cartes : l\'action est flex: none (ni rétrécie ni étirée)', m.shrink === '0' && m.grow === '0', JSON.stringify(m));
  check('CA-12 lc-table cartes : le bouton de la carte porte data-lc-truncate-zone (CA-4)', m.zone, JSON.stringify(m));
  await ctx.close();
});

await sec('CA-12 lc-activity-feed', async () => {
  const { page, ctx } = await open(PASS2, { width: 360, height: 900 }, {}, '#af .lc-activity-item__heading');
  check('CA-12 lc-activity-feed : le titre est coupé sur une ligne (lcTruncate)', oneLineCut(await cutInfo(page, '#af .lc-activity-item__heading .lc-truncate, #af .lc-activity-item__heading.lc-truncate')), 'titre non coupé');
  const d = await page.locator('#af .lc-activity-item__date').evaluate((el) => ({ shrink: getComputedStyle(el).flexShrink, grow: getComputedStyle(el).flexGrow, inside: el.getBoundingClientRect().right <= el.closest('#af').getBoundingClientRect().right + 0.5 }));
  check('CA-12 lc-activity-feed : l\'heure est flex: none et reste dans le fil', d.shrink === '0' && d.grow === '0' && d.inside, JSON.stringify(d));
  check('CA-12 lc-activity-feed : le texte d\'événement passe à la ligne (non coupé)', await page.locator('#af .payload').evaluate(wrapsMore), 'texte d\'événement sur une ligne');
  await ctx.close();
});

// ---------- Stories du produit « Textes longs » de la passe 2 (écrites par le développeur) ----------
const PRODUCT2 = [['data-data-table--long-texts', 'lc-data-table'], ['data-table--long-texts', 'lc-table'], ['data-tree-table--long-texts', 'lc-tree-table'], ['data-activity-feed--long-texts', '[lcActivityFeed]']];
for (const [id, tag] of PRODUCT2) {
  for (const width of [360, 1280]) {
    await sec(`story ${id} ${width}`, async () => {
      const { page, ctx } = await open(id, { width, height: 800 }, {}, tag);
      await calm(page, 300);
      const m = await page.evaluate((tag) => ({ count: document.querySelectorAll(tag).length, cuts: document.querySelectorAll('.lc-truncate').length, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }), tag);
      check(`story « Textes longs » ${id} ${width} px : composant présent, textes coupés (lcTruncate) sauf lc-tree-table, aucun débordement de page`, m.count > 0 && (id === 'data-tree-table--long-texts' || m.cuts > 0) && !m.overflow, JSON.stringify(m));
      await ctx.close();
    });
  }
}

// ---------- Passe 2, lcTruncateGroup (5.5, écart du 2026-12-12) : survol réel, passage tactile, tri, mouvement réduit sur la story `lc-data-table` ----------
// Story du produit « Textes longs » (data-data-table--long-texts). Elle n'a aucune colonne triable : le tri se prouve sur QA/Textes longs tableaux « Sortable » (même mécanisme, mêmes textes).
const LONGTABLE = 'data-data-table--long-texts';
const SORTABLE = 'qa-textes-longs-tableaux--sortable';
const CELL = 'lc-data-table tbody tr:first-child td:first-child .lc-truncate';
/** Compte les `animate` posés sur chaque `.lc-truncate` (un passage = une animation) : `window.__passes(el)`. */
const countPasses = () => {
  const counts = new WeakMap(); const original = Element.prototype.animate;
  Element.prototype.animate = function (...args) { if (this.classList.contains('lc-truncate')) counts.set(this, (counts.get(this) ?? 0) + 1); return original.apply(this, args); };
  window.__passes = (el) => counts.get(el) ?? 0;
};
async function openGroup(id, opts) {
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript(countPasses);
  const page = await ctx.newPage();
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`);
  await page.waitForSelector('lc-data-table tbody tr td', { state: 'attached', timeout: 8000 });
  await calm(page, 300);
  return { page, ctx };
}
/** Pour chaque texte coupé du tableau : [débordant, nombre de passages]. */
const passes = (page) => page.evaluate(() => [...document.querySelectorAll('lc-data-table tbody .lc-truncate')].map((el) => [el.scrollWidth > el.clientWidth + 1, window.__passes(el), el.textContent.trim().slice(0, 3)]));
const waitPass = (page) => page.waitForFunction((s) => window.__passes(document.querySelector(s)) >= 1, CELL, { timeout: 3000 }).then(() => true, () => false);

await sec('5.5 ordinateur : survol réel d\'une cellule coupée de lc-data-table', async () => {
  const { page, ctx } = await openGroup(LONGTABLE, { viewport: { width: 1280, height: 800 } });
  check('5.5 pointeur fin', await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches), 'contexte sans pointeur fin');
  const box = await page.locator(CELL).boundingBox();
  check('5.5 la cellule est coupée', await page.locator(CELL).evaluate((el) => el.scrollWidth > el.clientWidth + 1), 'texte qui tient');
  await page.mouse.move(0, 0);
  check('5.5 sans survol : la cellule est au repos', await indent(page, CELL) === 0, `text-indent ${await indent(page, CELL)}`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  check('5.5 survol réel de la ligne : la cellule coupée défile', await scrolls(page, CELL), `text-indent ${await indent(page, CELL)}`);
  await page.mouse.move(0, 0);
  check('5.5 sortie : la cellule revient à 0 et s\'arrête', await rests(page, CELL), `text-indent ${await indent(page, CELL)}`);
  check('5.5 bureau : le survol lance une seule animation (aucun passage tactile)', await page.evaluate((s) => window.__passes(document.querySelector(s)), CELL) === 1, 'nombre d\'animations ≠ 1');
  await ctx.close();
});

await sec('5.5 tactile : une carte qui entre à l\'écran fait un passage (story du produit)', async () => {
  const { page, ctx } = await openGroup(LONGTABLE, { viewport: { width: 360, height: 800 }, hasTouch: true });
  check('5.5 tactile : sans survol', !(await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)), 'contexte avec pointeur fin');
  check('5.5 tactile : la première carte est à l\'écran', await page.locator(CELL).evaluate((el) => el.getBoundingClientRect().top < innerHeight), 'carte hors écran');
  check('5.5 tactile : le texte coupé de la carte visible fait un passage', await waitPass(page), `passages ${JSON.stringify(await passes(page))}`);
  await ctx.close();
});

await sec('5.5 tactile : un seul passage par texte, avant et après un tri', async () => {
  const { page, ctx } = await openGroup(SORTABLE, { viewport: { width: 360, height: 800 }, hasTouch: true });
  const first = () => page.locator('lc-data-table tbody tr:first-child td:first-child .lc-truncate').textContent();
  const before = await passes(page);
  const cut = (all) => all.filter(([over]) => over);
  check('5.5 tri : chaque texte coupé à l\'écran a fait un seul passage à l\'entrée', cut(before).length >= 3 && cut(before).every(([, n]) => n === 1), JSON.stringify(before));
  check('5.5 tri : le tableau commence par la ligne 1', (await first()).trim().startsWith('1 '), await first());
  await page.selectOption('.lc-data-table__sort-select', 'rank:desc');
  await calm(page, 300);
  await page.waitForTimeout(1500);
  check('5.5 tri : le tableau commence par la ligne 6 (tri effectué)', (await first()).trim().startsWith('6 '), await first());
  const after = await passes(page);
  check('5.5 tri : après le tri, chaque texte coupé n\'a fait qu\'un seul passage (ni rejeu, ni double)', cut(after).length >= 3 && cut(after).every(([, n]) => n === 1), JSON.stringify(after));
  await ctx.close();
});

await sec('5.5 « réduire les animations » sans survol : les cellules passent à la ligne (décision 7)', async () => {
  const { page, ctx } = await openGroup(LONGTABLE, { viewport: { width: 360, height: 800 }, hasTouch: true, reducedMotion: 'reduce' });
  check('5.5 mouvement réduit : la cellule passe à la ligne', await page.locator(CELL).evaluate(wrapsMore), 'cellule sur une ligne');
  await page.waitForTimeout(1000);
  check('5.5 mouvement réduit : aucune animation lancée', await page.evaluate((s) => window.__passes(document.querySelector(s)), CELL) === 0, 'animation lancée');
  await ctx.close();
});

await browser.close();
process.exit(failures ? 1 : 0);
