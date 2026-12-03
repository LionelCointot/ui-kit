// Menu latéral qui reste en place (`navSticky` de lc-app-shell, spec 2026-12-cadre-menu-en-place) : CA-1b, CA-2a/b, CA-3, CA-4a/b, CA-5a/c/d, CA-6. Chromium (WebKit : non prouvé).
// Harnais : tools/qa/cadre-menu/ (paramètres d'URL de structure : contrat en tête de src/main.ts). Mouvement réduit, mesures après la fin des animations.
// Avant le code (T1) les suites qui attendent le collage échouent sur la mesure ; la construction du harnais, elle, réussit.
//   node tools/qa/cadre-menu-browser.mjs [--browser chromium|webkit]   (`npm run build` doit avoir produit dist/ui-angular et packages/tokens/dist)
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';
import { calm } from './wait.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.join(here, 'cadre-menu');
const TOL = 1; // px

try {
  execFileSync('npx', ['ng', 'build'], { cwd: app, stdio: 'pipe', encoding: 'utf8' });
} catch (error) {
  console.log(`KO  construction du harnais (dist/ui-angular et packages/tokens/dist à jour ? \`npm run build\`) : ${`${error.stdout}${error.stderr}`.split('\n').filter((l) => /error|erreur/i.test(l)).slice(0, 3).join(' | ')}`);
  process.exit(1);
}

const server = await staticServer(path.join(app, 'dist', 'browser'), { spa: true, base: null });
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const near = (a, b) => Math.abs(a - b) <= TOL;
const fmt = (o) => JSON.stringify(o);

/** Ouvre le harnais (`query` : paramètres d'URL), mouvement réduit, une fois le cadre rendu et les animations finies. */
async function open(query, width = 1280, height = 720) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${base}/${query}`);
  await page.waitForSelector('header.lc-shell__header', { state: 'attached' });
  await settle(page);
  return { context, page };
}
/** Fin des animations, puis deux images (un ResizeObserver écrit à la prochaine). */
const settle = async (page) => { await calm(page, 250); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); };
const scrollTo = async (page, y) => { await page.evaluate((v) => window.scrollTo(0, v), y); await settle(page); };
/** Rectangles utiles (haut, bas, largeur) en px de la fenêtre. */
const measure = (page) => page.evaluate(() => {
  const r = (e) => { const b = e?.getBoundingClientRect(); return b && { top: b.top, bottom: b.bottom, left: b.left, right: b.right, width: b.width, height: b.height }; };
  const nav = document.querySelector('nav.lc-shell__nav');
  const rows = nav ? [...nav.querySelectorAll('li.qa-row')] : [];
  return {
    scrollY: window.scrollY, innerHeight: window.innerHeight, innerWidth: window.innerWidth,
    header: r(document.querySelector('header.lc-shell__header')), nav: r(nav), first: r(rows[0]), last: r(rows.at(-1)),
    position: nav && getComputedStyle(nav).position, hasStyle: nav?.hasAttribute('style'), headerDisplay: getComputedStyle(document.querySelector('header.lc-shell__header')).display,
    scrollHeight: nav?.scrollHeight, clientHeight: nav?.clientHeight,
  };
});
const inside = (inner, outer) => inner && outer && inner.top >= outer.top - TOL && inner.bottom <= outer.bottom + TOL;
const inViewport = (rect, m) => rect.top >= -TOL && rect.bottom <= m.innerHeight + TOL;

// CA-1b : sans navSticky, 1 280 px, le menu est dans le flux.
{
  const { context, page } = await open('?rows=10');
  const m = await measure(page);
  check(m.position === 'static', 'CA-1b sans navSticky, 1280 px : le nav a position: static', m.position);
  await context.close();
}

/** Mesures communes de CA-2 pour un harnais déjà ouvert : défilement de 2 000 px, haut au bas de l'en-tête, bas au bas de la fenêtre, première rubrique dans le nav et dans la fenêtre. */
async function ca2(page, label, tag = 'CA-2a') {
  await scrollTo(page, 2000);
  const m = await measure(page);
  check(m.scrollY === 2000, `${tag} précondition ${label} : scrollY vaut 2000 après scrollTo`, `scrollY=${m.scrollY}`);
  check(near(m.nav.top, m.header.bottom), `${tag} ${label} : le haut du nav est au bas de l'en-tête (±1 px)`, fmt({ nav: m.nav.top, header: m.header.bottom }));
  check(near(m.nav.bottom, m.innerHeight), `${tag} ${label} : le bas du nav est au bas de la fenêtre (±1 px)`, fmt({ nav: m.nav.bottom, innerHeight: m.innerHeight }));
  check(inside(m.first, m.nav) && inViewport(m.first, m), `${tag} ${label} : la première rubrique est dans le nav et dans la fenêtre`, fmt({ first: m.first, nav: m.nav }));
  return m;
}

// CA-2a, 2b
{
  const { context, page } = await open('?sticky&rows=10&page=4000');
  const before = await measure(page);
  check(near(before.nav.bottom, before.innerHeight) && near(before.nav.top, before.header.bottom), 'CA-2b menu court, sans défilement : le nav va du bas de l\'en-tête au bas de la fenêtre (±1 px)', fmt({ nav: before.nav, header: before.header.bottom, innerHeight: before.innerHeight }));
  await ca2(page, '10 rubriques');
  await context.close();
}
{
  const { context, page } = await open('?sticky&rows=10&page=100');
  const m = await measure(page);
  check(near(m.nav.bottom, m.innerHeight) && near(m.nav.top, m.header.bottom), 'CA-2b menu court, page plus courte que la fenêtre : le nav va jusqu\'au bas de la fenêtre (±1 px)', fmt({ nav: m.nav, innerHeight: m.innerHeight }));
  await context.close();
}

// CA-3 : menu plus haut que la fenêtre, il défile seul.
{
  const { context, page } = await open('?sticky&rows=60&page=4000');
  await scrollTo(page, 2000);
  let m = await measure(page);
  check(m.scrollHeight > m.clientHeight, 'CA-3 précondition : nav.scrollHeight > nav.clientHeight', fmt({ scrollHeight: m.scrollHeight, clientHeight: m.clientHeight }));
  await page.evaluate(() => { const n = document.querySelector('nav.lc-shell__nav'); n.scrollTop = n.scrollHeight; });
  await settle(page);
  m = await measure(page);
  check(m.scrollY === 2000, 'CA-3 le défilement du menu ne fait pas défiler la page (scrollY vaut toujours 2000)', `scrollY=${m.scrollY}`);
  check(inside(m.last, m.nav) && inViewport(m.last, m), 'CA-3 la dernière rubrique est dans le nav (±1 px) et dans la fenêtre', fmt({ last: m.last, nav: m.nav, innerHeight: m.innerHeight }));
  await context.close();
}

// CA-4a : en-tête sur deux lignes à 1 024 px ; la hauteur est celle de l'en-tête rendu.
{
  const ref = await open('?sticky&rows=10', 1024);
  const h0 = (await measure(ref.page)).header.height;
  await ref.context.close();
  const { context, page } = await open('?sticky&rows=10&wide-header', 1024);
  const m0 = await measure(page);
  check(m0.header.height >= 1.5 * h0, 'CA-4a précondition : en-tête >= 1,5 fois la hauteur sans ?wide-header', fmt({ wide: m0.header.height, sans: h0 }));
  await ca2(page, 'en-tête sur deux lignes', 'CA-4a');
  await context.close();
}
// CA-4b : même chose après avoir réduit la fenêtre de 1 280 à 1 024 px sans recharger.
{
  const { context, page } = await open('?sticky&rows=10&wide-header', 1280);
  const h1280 = (await measure(page)).header.height;
  await page.setViewportSize({ width: 1024, height: 720 });
  await settle(page);
  const m0 = await measure(page);
  check(m0.header.height >= 1.5 * h1280, 'CA-4b précondition : l\'en-tête est passé de une à deux lignes (>= 1,5 fois)', fmt({ a1024: m0.header.height, a1280: h1280 }));
  await ca2(page, 'fenêtre ramenée à 1024 px sans rechargement', 'CA-4b');
  await context.close();
}

// CA-5a : tiroir, navSticky sans effet (position fixed, même rectangle, tiroir ouvert).
{
  const rects = {};
  for (const [name, w, query] of [['390 px', 390, ''], ['navMode=drawer', 1280, '&navMode=drawer']]) {
    for (const sticky of [false, true]) {
      const { context, page } = await open(`?rows=10${query}${sticky ? '&sticky' : ''}`, w);
      await page.click('button.lc-shell__menu');
      await settle(page);
      const m = await measure(page);
      rects[`${name} ${sticky}`] = { position: m.position, rect: { top: m.nav.top, bottom: m.nav.bottom, left: m.nav.left, width: m.nav.width } };
      await context.close();
    }
    const [off, on] = [rects[`${name} false`], rects[`${name} true`]];
    check(off.position === 'fixed' && on.position === 'fixed', `CA-5a ${name} : position fixed avec et sans navSticky`, fmt({ off: off.position, on: on.position }));
    check(fmt(off.rect) === fmt(on.rect), `CA-5a ${name} : même rectangle du nav, tiroir ouvert, avec et sans navSticky`, fmt({ off: off.rect, on: on.rect }));
  }
}

// CA-5c : menu réduit.
{
  const plain = await open('?rows=10&collapsed');
  const collapsedWidth = (await measure(plain.page)).nav.width;
  await plain.context.close();
  const full = await open('?rows=10');
  const fullWidth = (await measure(full.page)).nav.width;
  await full.context.close();
  const { context, page } = await open('?sticky&collapsed&rows=10');
  const m = await measure(page);
  check(collapsedWidth < fullWidth && near(m.nav.width, collapsedWidth), 'CA-5c menu réduit et navSticky : la largeur du nav est la largeur réduite', fmt({ sticky: m.nav.width, collapsedWidth, fullWidth }));
  await ca2(page, 'menu réduit', 'CA-5c');
  await context.close();
}

// CA-5d : téléphone, navMode="side", sous-page dont la barre de page remplace l'en-tête (headerAway) : le menu colle en haut de la fenêtre.
{
  const { context, page } = await open('?sticky&navMode=side&bar&sub&rows=10&page=4000', 390, 800);
  await scrollTo(page, 2000);
  const m = await measure(page);
  check(m.scrollY === 2000 && m.headerDisplay === 'none', 'CA-5d précondition : défilé de 2000 px, en-tête du cadre masqué (headerAway)', fmt({ scrollY: m.scrollY, headerDisplay: m.headerDisplay }));
  check(m.position === 'sticky' && near(m.nav.top, 0), 'CA-5d en-tête masqué : le haut du nav est en haut de la fenêtre (±1 px)', fmt({ position: m.position, top: m.nav.top }));
  await context.close();
}

// CA-6 : bascules à chaud de l'entrée puis de la largeur, sans état résiduel.
{
  const { context, page } = await open('?sticky&rows=10&page=4000', 1280);
  const setSticky = async (v) => { await page.evaluate((x) => window.__qa.setSticky(x), v); await settle(page); };
  const step = async (label, expected) => {
    const m = await measure(page);
    check(m.position === expected && m.hasStyle === false, `CA-6 ${label} : position ${expected}, aucun attribut style sur le nav`, fmt({ position: m.position, style: m.hasStyle }));
  };
  await step('départ, navSticky vrai à 1280 px', 'sticky');
  await setSticky(false); await step('navSticky faux', 'static');
  await setSticky(true); await step('navSticky vrai de nouveau', 'sticky');
  await page.setViewportSize({ width: 800, height: 720 }); await settle(page); await step('fenêtre à 800 px (tiroir)', 'fixed');
  await page.setViewportSize({ width: 1280, height: 720 }); await settle(page); await step('fenêtre revenue à 1280 px', 'sticky');
  await ca2(page, 'après les bascules', 'CA-6');
  await context.close();
}

await browser.close();
server.close();
console.log(failures === 0 ? 'cadre-menu : tout est OK' : `cadre-menu : ${failures} KO`);
process.exit(failures === 0 ? 0 : 1);
