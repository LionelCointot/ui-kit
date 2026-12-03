// Acceptation navigateur de docs/specs/2026-12-carte-cliquable.md (lc-card + a[lcCardLink] ; Chromium, Storybook statique dist/storybook ; STORYBOOK_DIR pour une autre construction).
//   node tools/qa/card-link-browser.mjs
//   CA-2 (clic partout dans la carte) · CA-3 (survol, pointeur fin) · CA-4 (mouvement réduit, focus clavier) · CA-6 (axe, clair et sombre) · CA-8 (story « Cartes cliquables »)
// Harnais : story QA/Layout/Linked card (id qa-layout-linked-card--acceptance, packages/angular/layout/src/stories/card-link.acceptance.qa.stories.ts) : button#before[lcButton], lc-card#linked (a[lcCardLink][href="#opened"]), lc-card#plain.
// Story du produit lue (écrite par le développeur) : layout-card--linked-cards, nommée « Cartes cliquables » (export LinkedCards de card.stories.ts) : grille de lc-card à a[lcCardLink] et au moins une lc-card sans lien.
// Valeurs attendues : jetons --lc-lift-* et --lc-sys-color-focus-ring lus dans le navigateur par un élément témoin, jamais recopiés.
// Écrit AVANT le code (T0) : rouge attendu tant que LcCardLinkDirective manque. Code de sortie 1 au moindre échec. Limite : Chromium seul.
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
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

const HARNESS = 'qa-layout-linked-card--acceptance';
const PRODUCT = 'layout-card--linked-cards';

async function open(opts, id = HARNESS, theme = 'default') {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage(); page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`);
  await page.waitForSelector('lc-card a[lcCardLink]', { state: 'attached', timeout: 15000 }); // en attente du code : la directive n'existe pas encore
  await calm(page, 100);
  return { page, ctx };
}
const settle = (page) => page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))));
const read = (page, sel) => page.locator(sel).evaluate((el) => {
  const s = getComputedStyle(el); const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;box-shadow:var(--lc-lift-shadow);transform:translateY(var(--lc-lift-offset))'; document.body.append(probe);
  const t = getComputedStyle(probe); const out = { transform: s.transform, shadow: s.boxShadow, bg: s.backgroundColor, tokenShadow: t.boxShadow, tokenTransform: t.transform }; probe.remove(); return out;
});

// ---------- CA-2 : clic partout, y compris près des coins intérieurs ----------
await sec('CA-2', async () => {
  const { page, ctx } = await open({ viewport: { width: 1000, height: 700 } });
  const b = await page.locator('lc-card#linked').boundingBox();
  const pts = { centre: [b.width / 2, b.height / 2], 'haut gauche': [8, 8], 'haut droit': [b.width - 8, 8], 'bas gauche': [8, b.height - 8], 'bas droit': [b.width - 8, b.height - 8] };
  for (const [name, [dx, dy]] of Object.entries(pts)) {
    await page.evaluate(() => { history.replaceState(null, '', '#'); });
    const x = b.x + dx, y = b.y + dy;
    const hit = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e?.closest('a[lcCardLink]') ? 'ancre' : `${e?.tagName}.${e?.className}`; }, [x, y]);
    check(`CA-2 ${name} : le point appartient à l'ancre (elementFromPoint)`, hit === 'ancre', hit);
    await page.mouse.click(x, y);
    const hash = await page.evaluate(() => location.hash);
    check(`CA-2 ${name} : le clic navigue vers href (#opened)`, hash === '#opened', hash);
  }
  check('CA-2 aucune erreur de page', page.errors.length === 0, page.errors.join(' | '));
  await ctx.close();
});

// ---------- CA-3 : survol, pointeur fin ----------
await sec('CA-3', async () => {
  const { page, ctx } = await open({ viewport: { width: 1000, height: 700 } });
  check('CA-3 pointeur fin', await page.evaluate(() => matchMedia('(pointer: fine)').matches), 'le contexte n\'a pas de pointeur fin');
  const rest = await read(page, '#linked'); const plainRest = await read(page, '#plain');
  check('CA-3 au repos : aucun décalage', rest.transform === 'none' || rest.transform === 'matrix(1, 0, 0, 1, 0, 0)', rest.transform);
  await page.locator('#linked').hover(); await settle(page);
  const hover = await read(page, '#linked');
  check('CA-3 survol : transform = déplacement --lc-lift-offset', hover.transform === hover.tokenTransform && hover.tokenTransform !== 'none', JSON.stringify({ t: hover.transform, token: hover.tokenTransform }));
  check('CA-3 survol : box-shadow contient l\'ombre --lc-lift-shadow et garde le filet inset', hover.shadow.includes(hover.tokenShadow) && hover.shadow.includes('inset') && hover.shadow !== rest.shadow, JSON.stringify({ rest: rest.shadow, hover: hover.shadow, token: hover.tokenShadow }));
  check('CA-3 survol : le fond change', hover.bg !== rest.bg, `${rest.bg} → ${hover.bg}`);
  await page.locator('#plain').hover(); await settle(page);
  const plain = await read(page, '#plain');
  check('CA-3 carte sans lien survolée : transform, ombre et fond inchangés', plain.transform === plainRest.transform && plain.shadow === plainRest.shadow && plain.bg === plainRest.bg, JSON.stringify({ rest: plainRest, hover: plain }));
  const left = await read(page, '#linked'); await settle(page);
  check('CA-3 survol quitté : la carte à lien revient au repos', (await read(page, '#linked')).transform === rest.transform, JSON.stringify(left));
  await ctx.close();
});

// ---------- CA-4 : mouvement réduit et focus clavier ----------
const isIdentity = (t) => t === 'none' || t === 'matrix(1, 0, 0, 1, 0, 0)';
await sec('CA-4 survol réduit', async () => {
  const { page, ctx } = await open({ viewport: { width: 1000, height: 700 }, reducedMotion: 'reduce' });
  await page.locator('#linked').hover(); await settle(page);
  check('CA-4 mouvement réduit : aucun transform au survol', isIdentity((await read(page, '#linked')).transform), (await read(page, '#linked')).transform);
  await ctx.close();
});
for (const reduced of [false, true]) {
  await sec(`CA-4 focus ${reduced ? 'réduit' : 'normal'}`, async () => {
    const { page, ctx } = await open({ viewport: { width: 1000, height: 700 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await page.locator('#before').focus(); await page.mouse.move(2, 2);
    await page.keyboard.press('Tab'); await settle(page);
    const f = await page.evaluate(() => {
      const a = document.querySelector('#linked a[lcCardLink]'); const host = document.querySelector('#linked'); const s = getComputedStyle(a);
      const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;color:var(--lc-sys-color-focus-ring)'; document.body.append(probe); const ring = getComputedStyle(probe).color; probe.remove();
      const ra = a.getBoundingClientRect(), rh = host.getBoundingClientRect();
      return { focused: document.activeElement === a, style: s.outlineStyle, width: parseFloat(s.outlineWidth), color: s.outlineColor, ring, dl: ra.left - rh.left, dt: ra.top - rh.top, dw: ra.width - rh.width, dh: ra.height - rh.height, transform: getComputedStyle(host).transform };
    });
    const t = `CA-4 ${reduced ? 'mouvement réduit' : 'mouvement normal'}`;
    check(`${t} : Tab depuis le bouton met le focus sur l'ancre`, f.focused);
    check(`${t} : anneau du kit (outline non nul, couleur --lc-sys-color-focus-ring)`, f.style !== 'none' && f.width > 0 && f.color === f.ring, JSON.stringify(f));
    check(`${t} : l'ancre couvre l'hôte (± 1 px)`, [f.dl, f.dt, f.dw, f.dh].every((d) => near(d, 0)), JSON.stringify(f));
    check(`${t} : focus clavier sans soulèvement`, isIdentity(f.transform), f.transform);
    await ctx.close();
  });
}

// ---------- CA-6 : axe sur la story des cartes cliquables ; CA-8 : story ----------
await sec('CA-8 index', async () => {
  const index = await (await fetch(`${base}/index.json`)).json();
  const entry = index.entries?.[PRODUCT];
  check('CA-8 la story layout-card--linked-cards existe, nommée « Cartes cliquables »', entry?.name === 'Cartes cliquables', JSON.stringify(entry?.name));
});
for (const theme of ['default', 'dark']) {
  await sec(`CA-6 ${theme}`, async () => {
    const { page, ctx } = await open({ viewport: { width: 1000, height: 800 } }, PRODUCT, theme);
    const res = await page.evaluate(async (src) => { (0, eval)(src); const run = await window.axe.run(document.querySelector('#storybook-root'), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] }, resultTypes: ['violations'] }); return run.violations.map((x) => ({ id: x.id, impact: x.impact, n: x.nodes.length, t: x.nodes[0]?.target?.join(' ') })); }, axeSource);
    check(`CA-6 axe ${theme.padEnd(7)} story « Cartes cliquables »`, res.length === 0 && page.errors.length === 0, JSON.stringify({ res, errors: page.errors }));
    if (theme === 'default') {
      const n = await page.evaluate(() => ({ linked: document.querySelectorAll('lc-card a[lcCardLink]').length, plain: [...document.querySelectorAll('lc-card')].filter((c) => !c.querySelector('a[lcCardLink]')).length }));
      check('CA-8 la story montre une grille de cartes à lien (au moins 3) et une carte sans lien', n.linked >= 3 && n.plain >= 1, JSON.stringify(n));
    }
    await ctx.close();
  });
}

await browser.close();
server.close?.();
process.exit(failures > 0 ? 1 : 0);
