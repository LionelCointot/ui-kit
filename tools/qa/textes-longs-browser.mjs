// Acceptation navigateur T2 de docs/specs/2026-12-textes-longs-et-alignement.md : CA-5 (en-tête de carte), CA-4 (carte cliquable, carte repliable), CA-13 (rangée de lc-grid). Chromium seul ; Storybook statique (STORYBOOK_DIR ou dist/storybook).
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
  return { oneLine: r.height <= line * 1.2, cut: el.scrollWidth > el.clientWidth, cy: (el.getBoundingClientRect().top + el.getBoundingClientRect().bottom) / 2, inCard: el.closest('lc-card').contains(el) };
};
/** Texte qui défile : `text-indent` négatif (lcTruncate) ; repos : 0. */
const indent = (page, sel) => page.locator(sel).evaluate((el) => -parseFloat(getComputedStyle(el).textIndent) || 0);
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
  await page.evaluate(() => { history.replaceState(null, '', '#'); document.querySelector('#before').focus(); });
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
  const chevron = await page.locator(`${BTN} .lc-card-header__chevron`).boundingBox();
  await page.mouse.move(0, 0);
  await page.mouse.move(chevron.x + chevron.width / 2, chevron.y + chevron.height / 2);
  check('CA-4 survol du bouton (sur le chevron, hors du texte) : le titre défile', await scrolls(page, T), `text-indent ${await indent(page, T)}`);
  const before = await page.locator(BTN).getAttribute('aria-expanded');
  await page.mouse.click(chevron.x + chevron.width / 2, chevron.y + chevron.height / 2);
  check('CA-4 clic réel sur le bouton : la carte se replie ou se déplie', (await page.locator(BTN).getAttribute('aria-expanded')) !== before, `aria-expanded ${before}`);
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

// ---------- Stories du produit « Textes longs » ----------
for (const width of [360, 1280]) {
  await sec(`story carte ${width}`, async () => {
    const { page, ctx } = await open('layout-card--long-texts', { width, height: 800 }, {}, 'lc-card-header');
    const r = await page.locator('lc-card-header').evaluateAll((hs) => hs.map((h) => ({ cuts: h.querySelectorAll('.lc-truncate').length, wide: h.getBoundingClientRect().right <= document.documentElement.clientWidth })));
    check(`story « Textes longs » de lc-card-header ${width} px : chaque en-tête a un texte coupé et tient dans l'écran`, r.length > 0 && r.every((x) => x.cuts >= 1 && x.wide), JSON.stringify(r));
    await ctx.close();
  });
  await sec(`story grille ${width}`, async () => {
    const { page, ctx } = await open('layout-grid--long-texts', { width, height: 800 });
    const rows = await page.evaluate(() => {
      const byTop = new Map();
      for (const c of document.querySelectorAll('lc-grid lc-card')) { const r = c.getBoundingClientRect(); const k = Math.round(r.top); (byTop.get(k) ?? byTop.set(k, []).get(k)).push(r.height); }
      return [...byTop.values()];
    });
    check(`story « Textes longs » de lc-grid ${width} px : au moins une rangée de 2 cartes, hauteurs égales à 1 px près`, rows.some((r) => r.length >= 2) && rows.every((r) => Math.max(...r) - Math.min(...r) <= 1), JSON.stringify(rows));
    await ctx.close();
  });
}

await browser.close();
process.exit(failures ? 1 : 0);
