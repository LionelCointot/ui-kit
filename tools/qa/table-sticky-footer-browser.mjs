// Acceptation navigateur de docs/specs/2026-12-pied-de-tableau-visible.md (Chromium, Storybook statique dist/storybook ; STORYBOOK_DIR pour une autre construction).
//   node tools/qa/table-sticky-footer-browser.mjs
//   CA-2 (position sticky ou non) · CA-3 (tableau) · CA-4 (cartes, 390 px) · CA-5 (--lc-shell-tabbar-space, puis vrai lc-app-shell) · CA-6 (fond transparent, jeton, bords) · CA-10b (marges de page dans la story du shell) · CA-8 (axe, clair et sombre).
// Stories exigées (Data/Table) :
//   'Sticky footer' (id data-table--sticky-footer) : un lc-table avec cards, stickyFooter et un ng-template[lcTableFooter] (texte « Total »), 30 lignes au départ ; args (contrôles) cards (vrai), stickyHeader (faux), stickyFooter (vrai),
//     pilotables par l'URL (`&args=cards:false;stickyHeader:true`) ; le tableau est le seul contenu de la page (la fenêtre défile).
//   'Sticky footer in shell' (id data-table--sticky-footer-in-shell) : le même tableau (cards, stickyFooter, 30 lignes) dans un vrai lc-app-shell avec au moins 3 entrées principales (barre d'onglets sous 768 px).
// Valeurs attendues : hauteur de fenêtre fixée par la suite, géométrie lue sur le DOM, jeton de fond posé par la suite.
// Écrit AVANT le code (T0) : rouge attendu tant que lcTableFooter, stickyFooter et les stories manquent. Code de sortie 1 au moindre échec. Limite : Chromium seul.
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
const near = (a, b, eps = 1) => Math.abs(a - b) <= eps;
const sec = async (label, fn) => { try { await fn(); } catch (e) { check(`${label} : exception`, false, String(e.message).split('\n')[0]); } };

const STORY = 'data-table--sticky-footer';
const SHELL = 'data-table--sticky-footer-in-shell';
const FOOTER = 'lc-table .lc-table__footer';

async function open(opts, { id = STORY, args = '', theme = 'default', wait = FOOTER } = {}) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage(); page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}${args ? `&args=${args}` : ''}`);
  await page.waitForSelector(wait, { state: 'attached', timeout: 15000 }); // en attente du code : lcTableFooter et la story n'existent pas encore
  await calm(page, 100);
  return { page, ctx };
}

/** Géométrie du pied, de la boîte qui défile et de la fenêtre, plus ce que `elementFromPoint` rend au centre du pied. */
const geo = (page) => page.evaluate(() => {
  const f = document.querySelector('lc-table .lc-table__footer'); const s = document.querySelector('lc-table .lc-table__scroll'); const t = document.querySelector('lc-table');
  const fr = f.getBoundingClientRect(); const sr = s.getBoundingClientRect(); const tr = t.getBoundingClientRect();
  const hit = document.elementFromPoint(fr.left + fr.width / 2, fr.top + fr.height / 2);
  return { vh: innerHeight, fTop: fr.top, fBottom: fr.bottom, fH: fr.height, sBottom: sr.bottom, tTop: tr.top, tBottom: tr.bottom, hitInFooter: !!hit && f.contains(hit), pos: getComputedStyle(f).position };
});
/** Pose une entretoise de 150 vh avant et après le tableau : il peut être entièrement hors de la vue des deux côtés. */
const pad = (page) => page.evaluate(() => {
  const t = document.querySelector('lc-table');
  for (const where of ['beforebegin', 'afterend']) { const d = document.createElement('div'); d.className = 'qa-pad'; d.style.cssText = 'block-size:150vh'; t.insertAdjacentElement(where, d); }
});
const scrollToTable = (page, offset) => page.evaluate((o) => { const t = document.querySelector('lc-table'); scrollTo(0, t.getBoundingClientRect().top + scrollY + o); return new Promise((f) => requestAnimationFrame(() => f())); }, offset);

/** CA-3 / CA-4 : la même séquence de défilement, en tableau comme en cartes. */
async function sequence(label, opts, args) {
  const { page, ctx } = await open(opts, { args });
  await pad(page);
  const tall = await page.evaluate(() => { const t = document.querySelector('lc-table').getBoundingClientRect(); return { h: t.height, vh: innerHeight, rows: document.querySelectorAll('lc-table tbody tr').length }; });
  check(`${label} précondition : le tableau est plus haut que la fenêtre (${tall.rows} lignes)`, tall.h > tall.vh + 100, JSON.stringify(tall));
  await scrollToTable(page, 60); // haut du tableau au-dessus de la fenêtre, bas en dessous
  let g = await geo(page);
  check(`${label} défilé à mi-hauteur : le bas du pied est au bas de la fenêtre (± 1 px)`, near(g.fBottom, g.vh), JSON.stringify(g));
  check(`${label} défilé à mi-hauteur : le pied recouvre les lignes (elementFromPoint au centre)`, g.hitInFooter, JSON.stringify(g));
  check(`${label} le pied est collant (position: sticky)`, g.pos === 'sticky', g.pos);
  await scrollToTable(page, 0);
  await page.evaluate(() => { const t = document.querySelector('lc-table').getBoundingClientRect(); scrollTo(0, scrollY + t.bottom - innerHeight + 4); });
  g = await geo(page);
  check(`${label} bas du tableau à l'écran : le pied est à sa place sous la boîte, sans la recouvrir`, g.fTop >= g.sBottom - 1 && g.fBottom <= g.vh + 1 && g.fBottom <= g.tBottom + 1, JSON.stringify(g));
  await page.evaluate(() => { const t = document.querySelector('lc-table').getBoundingClientRect(); scrollTo(0, scrollY + t.bottom + 50); });
  g = await geo(page);
  check(`${label} tableau entièrement au-dessus de la vue : le pied aussi`, g.tBottom < 0 && g.fBottom < 0, JSON.stringify(g));
  await page.evaluate(() => scrollTo(0, 0));
  g = await geo(page);
  check(`${label} tableau entièrement sous la vue : le pied aussi`, g.tTop > g.vh && g.fTop >= g.vh, JSON.stringify(g));
  check(`${label} aucune erreur de page`, page.errors.length === 0, page.errors.join(' | '));
  await ctx.close();
}

await sec('CA-3', () => sequence('CA-3 tableau', { viewport: { width: 1280, height: 600 } }, 'cards:false'));
await sec('CA-4', () => sequence('CA-4 cartes 390 px', { viewport: { width: 390, height: 600 } }, 'cards:true'));

// CA-3 avec stickyHeader : la boîte défile en dedans, le pied reste dehors, sous elle.
await sec('CA-3 stickyHeader', async () => {
  const { page, ctx } = await open({ viewport: { width: 1280, height: 600 } }, { args: 'cards:false;stickyHeader:true' });
  await scrollToTable(page, -20);
  const before = await geo(page);
  const inner = await page.evaluate(() => { const s = document.querySelector('lc-table .lc-table__scroll'); const p = s.scrollHeight > s.clientHeight; s.scrollTop = s.scrollHeight; return p; });
  const after = await geo(page);
  check('CA-3 stickyHeader précondition : la boîte déborde (elle défile en dedans)', inner);
  check('CA-3 stickyHeader : le pied est sous la boîte et ne bouge pas quand la boîte défile', before.fTop >= before.sBottom - 1 && near(before.fTop, after.fTop, 0.5), JSON.stringify({ before, after }));
  const inside = await page.evaluate(() => document.querySelector('lc-table .lc-table__scroll').contains(document.querySelector('lc-table .lc-table__footer')));
  check('CA-3 stickyHeader : le pied n\'est pas dans la boîte qui défile', !inside);
  await ctx.close();
});

// CA-2 : sans stickyFooter le pied n'est pas collant.
await sec('CA-2', async () => {
  const { page, ctx } = await open({ viewport: { width: 1280, height: 600 } }, { args: 'stickyFooter:false' });
  const pos = await page.evaluate(() => getComputedStyle(document.querySelector('lc-table .lc-table__footer')).position);
  check('CA-2 sans stickyFooter, position n\'est pas sticky', pos !== 'sticky', pos);
  await ctx.close();
});

// CA-5 : décalage du bas.
await sec('CA-5 variable', async () => {
  const { page, ctx } = await open({ viewport: { width: 390, height: 600 } }, { args: 'cards:true' });
  await page.evaluate(() => document.documentElement.style.setProperty('--lc-shell-tabbar-space', '80px'));
  await pad(page);
  await scrollToTable(page, 60);
  const g = await geo(page);
  check('CA-5 --lc-shell-tabbar-space: 80px sur :root, le bas du pied collé est à 80 px du bas de la fenêtre (± 1 px)', near(g.fBottom, g.vh - 80), JSON.stringify(g));
  await ctx.close();
});
await sec('CA-5 shell', async () => {
  const { page, ctx } = await open({ viewport: { width: 390, height: 700 } }, { id: SHELL, wait: `${FOOTER}, lc-app-tabbar .lc-tabbar__tab` });
  await page.waitForSelector('lc-app-tabbar .lc-tabbar', { timeout: 15000 });
  await scrollToTable(page, 60);
  const r = await page.evaluate(() => {
    const f = document.querySelector('lc-table .lc-table__footer').getBoundingClientRect(); const bar = document.querySelector('lc-app-tabbar .lc-tabbar').getBoundingClientRect();
    const hit = document.elementFromPoint(f.left + f.width / 2, f.top + f.height / 2); const barHit = document.elementFromPoint(bar.left + bar.width / 2, bar.top + bar.height / 2);
    return { fTop: f.top, fBottom: f.bottom, fH: f.height, barTop: bar.top, barH: bar.height, hitInFooter: !!hit?.closest('.lc-table__footer'), barHitInBar: !!barHit?.closest('lc-app-tabbar') };
  });
  check('CA-5 dans un vrai lc-app-shell : le pied collé est au-dessus de la barre d\'onglets, non vide', r.barH > 0 && r.fH > 0 && r.fBottom <= r.barTop + 1 && r.fTop >= 0, JSON.stringify(r));
  check('CA-5 dans un vrai lc-app-shell : le pied n\'est pas recouvert (centre) et la barre non plus', r.hitInFooter && r.barHitInBar, JSON.stringify(r));
  await ctx.close();
});

// CA-6 (v3) : fond transparent sans jeton, jeton suivi, bords du pied = bords du tableau.
await sec('CA-6', async () => {
  const { page, ctx } = await open({ viewport: { width: 1280, height: 600 } });
  const bg = () => page.evaluate(() => getComputedStyle(document.querySelector('lc-table .lc-table__footer')).backgroundColor);
  const transparent = (c) => c === 'rgba(0, 0, 0, 0)' || c === 'transparent';
  check('CA-6 sans jeton : fond du pied transparent', transparent(await bg()), await bg());
  await page.evaluate(() => document.documentElement.style.setProperty('--lc-table-footer-background', 'rgb(1, 2, 3)'));
  check('CA-6 --lc-table-footer-background posé : le fond le suit', (await bg()) === 'rgb(1, 2, 3)', await bg());
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 600 });
    const e = await page.evaluate(() => { const f = document.querySelector('lc-table .lc-table__footer').getBoundingClientRect(); const s = document.querySelector('lc-table .lc-table__scroll').getBoundingClientRect(); return { fl: f.left, fr: f.right, sl: s.left, sr: s.right }; });
    check(`CA-6 à ${w} px : bords gauche et droit du pied = ceux du tableau (± 1 px)`, near(e.fl, e.sl) && near(e.fr, e.sr), JSON.stringify(e));
  }
  await ctx.close();
});

// CA-10b : story du shell à 390 px, la bande du total et les cartes à au moins 16 px des bords de l'écran.
await sec('CA-10b', async () => {
  const { page, ctx } = await open({ viewport: { width: 390, height: 700 } }, { id: SHELL });
  const r = await page.evaluate(() => {
    const boxes = [document.querySelector('lc-table .lc-table__footer'), ...document.querySelectorAll('lc-table tbody tr')].map((el) => { const b = el.getBoundingClientRect(); return { l: b.left, r: innerWidth - b.right, w: b.width }; });
    return { n: boxes.length, min: Math.min(...boxes.map((b) => Math.min(b.l, b.r))) };
  });
  check('CA-10b à 390 px : la bande du total et les cartes sont à au moins 16 px des bords de l\'écran', r.n > 1 && r.min >= 16 - 0.5, JSON.stringify(r));
  await ctx.close();
});

// CA-8 : axe sur la story, en clair et en sombre.
for (const theme of ['default', 'dark']) {
  await sec(`CA-8 ${theme}`, async () => {
    const { page, ctx } = await open({ viewport: { width: 1280, height: 800 } }, { theme });
    const res = await page.evaluate(async (src) => { (0, eval)(src); const run = await window.axe.run(document.querySelector('#storybook-root'), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] }, resultTypes: ['violations'] }); return run.violations.map((x) => ({ id: x.id, impact: x.impact, n: x.nodes.length, t: x.nodes[0]?.target?.join(' ') })); }, axeSource);
    check(`CA-8 axe ${theme.padEnd(7)} story « Sticky footer »`, res.length === 0 && page.errors.length === 0, JSON.stringify({ res, errors: page.errors }));
    await ctx.close();
  });
}

await browser.close();
await server.close?.();
process.exit(failures ? 1 : 0);
