// Cadre flottant (`shell.gap`, docs/specs/2026-12-theme-relief-surfaces.md § 7) en navigateur réel : écart et plaques, défilement coupé net, menu replié, rubrique choisie, en-tête coloré, recherche au téléphone,
// replis (contraste, couleurs forcées, impression), focus et ancres jamais sous une plaque, écran bas, droite à gauche, en-tête sans couleur ; et le même cadre sans thème : rien n'est posé.
//   node tools/qa/shell-gap-browser.mjs      Storybook statique (STORYBOOK_DIR ou dist/storybook), story « QA/Navigation/Floating frame ».
//   SANS=<propriété> : retire ce réglage du thème (ex. SANS=--lc-shell-gap) ; la partie qui en dépend doit alors échouer.
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { withColouredHeader } from './coloured-header.mjs';
import { calm } from './wait.mjs';
import { launch } from './launch.mjs';
import { PAINTED } from './painted.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const work = await mkdtemp(path.join(os.tmpdir(), 'lc-shell-gap-'));
const sheet = async (mode, family = 'relief') => {
  const out = path.join(work, `${family}-${mode}.css`), file = path.join(work, `${family}-${mode}.tokens.json`);
  const source = JSON.parse(await readFile(path.join(root, 'packages', 'tokens', 'test-fixtures', `${family}-${mode}.tokens.json`), 'utf8'));
  await writeFile(file, JSON.stringify(family === 'relief' ? withColouredHeader(source, mode) : source));
  execFileSync('node', ['packages/tokens/bin/lc-tokens.mjs', 'build', '--theme', file, '--name', 'relief', '--out', out, '--extends', mode === 'sombre' ? 'dark' : 'default'], { cwd: root, stdio: 'pipe' });
  const css = await readFile(out, 'utf8');
  return process.env.SANS ? css.replace(new RegExp(`^\\s*${process.env.SANS}:.*$`, 'gm'), '') : css;
};
const THEMES = { clair: await sheet('clair'), sombre: await sheet('sombre'), verre: await sheet('clair', 'verre') };
await rm(work, { recursive: true });

const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`}`); };
/** Écart nul entre deux couleurs calculées, `rgb()` ou `color(srgb …)` (sortie de `color-mix()`), à un cran près. */
const same = (a, b) => { const [x, y] = [a, b].map((c) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => (c.startsWith('color(') ? v * 255 : +v))); return x.length === 3 && x.every((v, i) => Math.abs(v - y[i]) <= 1); };
const near = (a, b, t = 0.6) => Math.abs(a - b) <= t;

async function open({ mode = 'clair', theme = mode === 'sombre' ? 'dark' : 'default', css = THEMES[mode], width = 1440, height = 900, query = '', reducedMotion = 'reduce', ...context } = {}) {
  const page = await (await browser.newContext({ viewport: { width, height }, reducedMotion, ...context })).newPage();
  await page.addInitScript(PAINTED);
  await page.goto(`${server.base}/iframe.html?id=qa-navigation-floating-frame--frame&viewMode=story&globals=theme:${theme}&${query}`);
  await page.waitForSelector('#storybook-root h1', { timeout: 20000 });
  if (css) { await page.addStyleTag({ content: css }); await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'relief')); }
  await calm(page, 300);
  await page.evaluate(() => {
    window.box = (e) => { const el = typeof e === 'string' ? document.querySelector(e) : e; const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; };
    window.css = (e, prop, pseudo) => getComputedStyle(typeof e === 'string' ? document.querySelector(e) : e, pseudo)[prop];
    window.P = (prop, value) => { const e = document.createElement('i'); e.style[prop] = value; document.body.append(e); const v = getComputedStyle(e)[prop]; e.remove(); return v; };
    window.color = (value) => P('color', value);
  });
  return page;
}
const run = async (name, fn) => { try { await fn(); } catch (e) { check(false, `${name} : exception`, String(e.message).split('\n')[0]); } finally { await Promise.all(browser.contexts().map((c) => c.close())); } };

await run('sans réglage', async () => {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await open({ css: '', width, height });
    const r = await page.evaluate(() => ({
      header: box('.lc-shell__header'), band: css('.lc-shell__header', 'inlineSize', '::before'), plate: css('.lc-shell__header', 'inlineSize', '::after'), border: css('.lc-shell__header', 'borderBottomWidth'), nav: box('.lc-shell__nav'),
      navBorder: css('.lc-shell__nav', 'borderInlineEndWidth'), radius: css('.lc-shell__nav', 'borderTopLeftRadius'), shadow: css('.lc-shell__nav', 'boxShadow'), bodySize: css('.lc-shell__body', 'backgroundSize'), z: css('.lc-shell__nav', 'zIndex'),
      tabbar: css('.lc-tabbar', 'borderTopWidth'), strip: css('lc-app-tabbar', 'blockSize', '::before'), scrollPadding: [css(document.documentElement, 'scrollPaddingTop'), css(document.documentElement, 'scrollPaddingBottom')], flat: css('#qa-flat', 'boxShadow'),
    }));
    check(r.header.h === 61 && r.band === '0px' && r.plate === '0px' && r.border === '1px' && r.navBorder === '1px' && r.radius === '0px' && r.scrollPadding.every((v) => /^(0px|auto)$/.test(v)) && r.flat === 'none' && /^(0px|min\(100%, 0px\))/.test(r.bodySize),
      `sans réglage, ${width} px : en-tête de 61 px, filets, ni bande, ni plaque, ni marge de défilement, ni relief`, r);
    if (width > 767) check(r.nav.x === 0 && r.nav.y === 61 && r.nav.b === 900 && r.z === '1' && r.shadow === 'none', 'sans réglage : menu au bord, sous l\'en-tête', r);
    else check(r.tabbar === '1px' && r.strip === '0px', 'sans réglage : barre du bas avec son filet, sans bande', r);
  }
});

for (const mode of ['clair', 'sombre']) await run(`écart ${mode}`, async () => {
  const page = await open({ mode, query: 'detail' });
  const r = await page.evaluate(() => {
    const plate = (e, p) => ({ width: parseFloat(css(e, 'inlineSize', p)), top: parseFloat(css(e, 'top', p)), left: parseFloat(css(e, 'left', p)), radius: css(e, 'borderTopLeftRadius', p), shadow: css(e, 'boxShadow', p) });
    return { header: box('.lc-shell__header'), plate: plate('.lc-shell__header', '::after'), nav: box('.lc-shell__nav'), aside: box('.lc-shell__aside'), bar: box('.lc-shell__page-bar'), menu: box('.lc-shell__header > button'),
      radii: ['.lc-shell__nav', '.lc-shell__aside'].map((s) => css(s, 'borderTopLeftRadius')), shadows: ['.lc-shell__nav', '.lc-shell__aside'].map((s) => css(s, 'boxShadow')),
      lines: [css('.lc-shell__header', 'borderBottomWidth'), css('.lc-shell__nav', 'borderInlineEndWidth'), css('.lc-shell__page-bar', 'borderBottomWidth'), css('.lc-shell__aside', 'borderInlineStartWidth')], over: document.documentElement.scrollWidth - innerWidth };
  });
  check(r.header.h === 92 && r.plate.left === 16 && r.plate.top === 16 && r.plate.width === 1408, `[${mode}] ordinateur : plaque de l'en-tête à 16 px des bords`, r);
  check(r.nav.x === 16 && r.nav.y === 92 && r.nav.b === 884 && r.nav.w === 240 && r.aside.r === 1424 && r.bar.x === 256 && r.bar.y === 92, `[${mode}] menu et volet à 16 px des bords et de l'en-tête`, r);
  check([r.plate.radius, ...r.radii].every((v) => v === '20px') && [r.plate.shadow, ...r.shadows].every((v) => v !== 'none'), `[${mode}] plaques : même rayon, une ombre`, r);
  check(r.lines.every((v) => v === '0px') && r.over === 0, `[${mode}] aucun filet de séparation, aucun débordement`, r);
});

await run('téléphone', async () => {
  const page = await open({ width: 390, height: 844 });
  const read = () => page.evaluate(() => ({ header: box('.lc-shell__header'), plate: [css('.lc-shell__header', 'top', '::after'), css('.lc-shell__header', 'left', '::after')], tabbar: box('.lc-tabbar'), nav: box('.lc-shell__nav'), line: css('.lc-tabbar', 'borderTopWidth'), h1: box('h1'),
    strip: { h: parseFloat(css('lc-app-tabbar', 'blockSize', '::before')), bottom: css('lc-app-tabbar', 'bottom', '::before'), color: css('lc-app-tabbar', 'backgroundImage', '::before') }, ground: color('var(--lc-sys-color-surface-sunken)'), scrollBottom: css(document.documentElement, 'scrollPaddingBottom') }));
  let r = await read();
  check(r.header.h === 76 && r.plate.join() === '8px,16px' && r.tabbar.x === 16 && r.tabbar.r === 374 && r.tabbar.b === 836 && r.line === '0px', 'téléphone : 16 px sur les côtés, 8 px en haut et en bas, barre du bas sans filet', r);
  check(r.strip.bottom === '0px' && r.strip.h > 8 && 844 - r.strip.h > r.tabbar.y && r.strip.color.includes(r.ground), 'téléphone : bande au fond de la page derrière la barre du bas', r);
  await page.locator('.lc-tabbar button').last().click();
  await calm(page, 300);
  r = await read();
  check(r.nav.x === 16 && r.nav.y === 8 && r.nav.b === 836 && r.nav.w === 272, 'téléphone : tiroir sur la même grille', r);
  const d = await page.evaluate(() => {
    document.documentElement.style.setProperty('--lc-sys-material-layer-edge-border', 'rgb(1, 2, 3)'); // le trait des couches, partagé avec les menus et les feuilles
    return { outline: [css('.lc-shell__nav', 'outlineWidth'), css('.lc-shell__nav', 'outlineColor')], shadow: css('.lc-shell__nav', 'boxShadow'), layer: P('boxShadow', 'var(--lc-sys-shadow-4)'), item: css('.lc-nav-list__indicator', 'boxShadow', '::after'), sunk: P('boxShadow', 'var(--lc-sys-relief-pressed)'), bar: css('.lc-nav-list__indicator', 'backgroundColor', '::before') };
  });
  check(d.outline.join() === '1px,rgb(1, 2, 3)' && d.shadow === d.layer && !d.shadow.includes('inset') && d.sunk.includes('inset') && d.item.endsWith(d.sunk) && d.bar !== 'rgba(0, 0, 0, 0)', 'téléphone : tiroir au-dessus de la page : ombre de couche, trait fin des couches, rubrique choisie creusée', d);
});

await run('défilement', async () => {
  const page = await open({ query: 'long', height: 620 });
  const shot = async () => (await page.screenshot({ clip: { x: 600, y: 77, width: 700, height: 15 } })).toString('base64');
  const before = await shot();
  await page.evaluate(() => scrollTo(0, 333));
  await calm(page, 300);
  check(before === (await shot()), 'défilement : rien ne passe sous la plaque de l\'en-tête, le contenu est coupé net à 16 px dessous');
  const r = await page.evaluate(() => {
    const nav = document.querySelector('.lc-shell__nav');
    nav.scrollTo(0, 1e5);
    const clipped = []; // un ancêtre qui rogne couperait l'ombre
    for (let e = nav.parentElement; e && e !== document.body; e = e.parentElement) if (css(e, 'overflowX') !== 'visible' || css(e, 'overflowY') !== 'visible') clipped.push(e.className);
    return { nav: box(nav), last: box([...nav.querySelectorAll('a')].at(-1)), scrolls: nav.scrollHeight > nav.clientHeight, clipped, layer: [css(nav, 'zIndex'), css('.lc-shell__header', 'zIndex')] };
  });
  check(r.scrolls && r.last.b <= r.nav.b && r.nav.b === 604 && !r.clipped.length && r.layer[0] === r.layer[1], 'menu trop haut : il défile dans sa plaque, son ombre n\'est pas rognée', r);
});

await run('replié', async () => {
  const page = await open({ reducedMotion: 'no-preference' });
  const at = () => page.evaluate(() => ({ nav: box('.lc-shell__nav').w, menu: box('.lc-shell__header > button').cx, icons: [...document.querySelectorAll('a.lc-nav-item lc-icon')].slice(0, 5).map((e) => box(e).cx) }));
  const open0 = await at();
  await page.evaluate(() => { window.xs = new Set(); const t = () => { document.querySelectorAll('a.lc-nav-item > lc-icon').forEach((e) => xs.add(Math.round(box(e).cx * 10) / 10)); requestAnimationFrame(t); }; t(); });
  await page.locator('.lc-shell__header > button').click();
  await calm(page, 400);
  const folded = await at();
  const xs = await page.evaluate(() => [...xs]);
  check(folded.nav === 60 && [...open0.icons, ...folded.icons].every((x) => near(x, open0.menu)), 'menu replié à 60 px : icônes sous le bouton du menu, dépliées comme repliées', { open0, folded });
  check(xs.every((x) => near(x, open0.menu)), 'repli animé : les icônes ne bougent pas', xs);
});

for (const mode of ['clair', 'sombre']) await run(`choisie ${mode}`, async () => {
  const page = await open({ mode });
  const r = await page.evaluate(() => {
    const e = document.querySelector('.lc-nav-list__indicator'), item = box('a.lc-nav-item--active');
    const pseudo = (p) => ({ h: parseFloat(css(e, 'height', p)), top: parseFloat(css(e, 'top', p)), bottom: parseFloat(css(e, 'bottom', p)), margin: parseFloat(css(e, 'marginTop', p)), bg: css(e, 'backgroundColor', p), shadow: css(e, 'boxShadow', p), radius: css(e, 'borderTopLeftRadius', p) });
    return { ind: box(e), item, bar: pseudo('::before'), hollow: pseudo('::after'), wanted: color('var(--lc-nav-item-indicator-bar)'), bg: css(e, 'backgroundColor'), page: css('.lc-shell__nav', 'backgroundColor') };
  });
  check(near(r.ind.y + r.hollow.h, r.item.b) && r.hollow.shadow.includes('inset') && r.hollow.radius !== '0px', `[${mode}] rubrique choisie : creux entier, posé sur la zone visible du fond glissant`, r);
  check(r.bar.bg === r.wanted && r.wanted !== 'rgba(0, 0, 0, 0)' && r.bar.h === 20 && near(r.ind.y + r.bar.top + r.bar.margin + 10, r.item.cy) && r.bg !== r.page, `[${mode}] rubrique choisie : barre d'accent droite, centrée, sur un fond teinté`, r);
  const phone = await open({ mode, width: 390, height: 844 });
  const t = await phone.evaluate(() => ({ bar: css('.lc-tabbar__indicator', 'backgroundColor', '::after'), h: css('.lc-tabbar__indicator', 'height', '::after'), bg: css('.lc-tabbar__indicator', 'backgroundColor'), nav: css('.lc-tabbar', 'backgroundColor'), shadow: css('.lc-tabbar__indicator', 'boxShadow') }));
  check(t.bar === r.wanted && t.h === '3px' && t.bg !== t.nav && t.shadow.includes('inset'), `[${mode}] onglet choisi : creux, fond et barre d'accent`, t);
});

for (const mode of ['clair', 'sombre']) await run(`en-tête ${mode}`, async () => {
  const page = await open({ mode });
  const read = () => page.evaluate(() => {
    const resolve = (v) => { const e = document.createElement('i'); e.style.boxShadow = v; document.querySelector('.lc-shell__header').append(e); const s = getComputedStyle(e).boxShadow; e.remove(); return s; };
    return { raised: resolve('var(--lc-shell-header-relief-raised)'), pageRaised: P('boxShadow', 'var(--lc-sys-relief-raised)'),
      menu: painted(document.querySelector('.lc-shell__header > button')).shadow, flat: painted(document.querySelector('#qa-flat')).shadow, face: painted(document.querySelector('#qa-flat')).image, solid: painted(document.querySelector('#qa-solid')).shadow, input: css('.lc-shell__header input', 'backgroundColor'), field: color('var(--lc-shell-header-field-background)'), header: color('var(--lc-shell-header-background)'), line: css('.lc-shell__header input', 'borderTopColor'),
      hollow: [...document.querySelectorAll('.lc-shell__header input, .lc-shell__header .lc-form-field__control')].map((e) => css(e, 'boxShadow')).join(' ') };
  });
  const r = await read();
  check(r.raised !== 'none' && r.raised !== r.pageRaised && r.menu === r.raised && r.flat === r.raised && r.face.includes('gradient'), `[${mode}] boutons plats de l'en-tête : relief tiré de sa couleur`, r);
  check(r.solid.includes(r.raised) && !r.solid.includes(r.pageRaised), `[${mode}] bouton plein de l'en-tête : relief de l'en-tête, plus de halo de la page`, r);
  const solid = await page.evaluate(() => {
    document.documentElement.style.setProperty('--lc-sys-relief-solid-raised', '0 0 9px rgb(255, 0, 0)'); // ombre des surfaces pleines, calculée pour le fond de la page
    const e = document.createElement('i'); e.style.boxShadow = 'var(--lc-sys-relief-solid-raised)';
    document.querySelector('.lc-shell__header').append(e); const inside = getComputedStyle(e).boxShadow;
    document.querySelector('.lc-shell__main').append(e); const outside = getComputedStyle(e).boxShadow;
    e.remove(); document.documentElement.style.removeProperty('--lc-sys-relief-solid-raised');
    return { inside, outside };
  });
  check(solid.inside === r.raised && solid.outside.includes('rgb(255, 0, 0)'), `[${mode}] relief des surfaces pleines : celui de l'en-tête dans l'en-tête, celui de la page ailleurs`, solid);
  check(same(r.input, r.field) && !same(r.field, r.header) && r.hollow.includes('inset') && /^rgba.*, 0\)$|\/ 0\)$/.test(r.line), `[${mode}] champ de recherche de l'en-tête : creusé, sur son propre fond, sans contour`, r);
  await page.hover('#qa-flat');
  await calm(page, 300);
  const hover = await read();
  check(hover.face.includes('gradient') && hover.flat === r.raised, `[${mode}] survol : le bouton garde sa face et son relief`, hover);
  await page.mouse.down();
  await calm(page, 300);
  const down = await read();
  check(down.flat.includes('inset') && down.flat !== hover.flat && down.face === 'none', `[${mode}] appui : le bouton s'enfonce`, down);
  await page.mouse.up();
});

await run('recherche', async () => {
  const page = await open({ width: 390, height: 844 });
  await page.locator('lc-shell-search button').first().click();
  await calm(page, 400);
  const r = await page.evaluate(() => ({ field: box('lc-shell-search lc-form-field'), cancel: box('.lc-shell-search__cancel'), shadow: css('.lc-shell-search__cancel', 'boxShadow') }));
  check(r.field.y === 16 && r.field.x >= 24 && r.cancel.r <= 366.5 && r.cancel.r >= 365 && r.field.r <= r.cancel.x + 0.5 && r.cancel.b <= 60.5 && r.shadow === 'none', 'téléphone : recherche ouverte dans la plaque, à la place du contenu', r);
});

await run('replis', async () => {
  const outline = () => ['.lc-shell__nav', '.lc-shell__aside'].map((s) => [css(s, 'outlineWidth'), css(s, 'outlineStyle')].join(' ')).concat([css('.lc-shell__header', 'outlineWidth', '::after'), css('.lc-shell__header', 'outlineStyle', '::after')].join(' '));
  for (const [name, options, media] of [['contraste élevé', { contrast: 'more' }], ['couleurs forcées', { forcedColors: 'active' }], ['impression', {}, 'print']]) {
    const page = await open({ query: 'detail', ...options });
    if (media) { await page.emulateMedia({ media }); await calm(page, 200); }
    const r = await page.evaluate(outline);
    check(r.every((v) => v === '1px solid'), `${name} : les plaques ont un bord visible`, r);
    check(!/^rgba.*, 0\)$|\/ 0\)$/.test(await page.evaluate(() => css('.lc-shell__header input', 'borderTopColor'))), `${name} : le champ de l'en-tête retrouve son contour`);
    if (options.forcedColors) {
      const f = await page.evaluate(() => ({ header: css('.lc-shell__header', 'borderTopWidth'), item: css('.lc-nav-list__indicator', 'outlineStyle'), plate: css('.lc-shell__header', 'backgroundImage', '::after') }));
      check(f.header === '0px' && f.plate === 'none', 'couleurs forcées : un seul cadre pour l\'en-tête, sans dégradé', f);
    }
    const phone = await open({ width: 390, height: 844, ...options });
    if (media) { await phone.emulateMedia({ media }); await calm(phone, 200); }
    check((await phone.evaluate(() => css('.lc-tabbar', 'outlineWidth') === '1px' && css('.lc-tabbar__indicator', 'backgroundColor', '::after') !== 'rgba(0, 0, 0, 0)')), `${name} : barre du bas bordée, onglet choisi reconnaissable`);
  }
  const page = await open({ query: 'detail' });
  const r = await page.evaluate(outline);
  check(r.every((v) => v.startsWith('0px')), 'sans repli : les plaques n\'ont pas de bord', r);
});

await run('clavier', async () => {
  for (const [width, height] of [[1440, 420], [390, 600]]) {
    const page = await open({ width, height, query: 'long' });
    await page.keyboard.press('Tab');
    await calm(page, 200);
    const skip = await page.evaluate(() => { const b = box(document.activeElement); return { cls: document.activeElement.className, top: document.elementFromPoint(b.cx, b.cy) === document.activeElement }; });
    check(skip.cls.includes('skip') && skip.top, `${width} px : lien d'évitement en premier, par-dessus la plaque`, skip);
    const order = [], hidden = [];
    for (let i = 0; i < 70; i++) {
      await page.keyboard.press('Tab');
      const f = await page.evaluate(() => {
        const e = document.activeElement, b = box(e), zone = e.closest('.lc-shell__header') ? 'header' : e.closest('.lc-shell__nav') ? 'nav' : e.closest('.lc-tabbar') ? 'tabbar' : e.closest('main') ? 'main' : 'autre';
        const points = [[b.x + 2, b.y + 2], [b.r - 2, b.y + 2], [b.x + 2, b.b - 2], [b.r - 2, b.b - 2], [b.cx, b.cy]];
        return { zone, text: e.textContent.trim().slice(0, 25) || e.tagName, seen: points.some(([x, y]) => { const t = document.elementFromPoint(x, y); return t && (e.contains(t) || t.contains(e)) && !(zone === 'main' && t.closest('.lc-shell__header, .lc-tabbar')); }), covered: zone === 'main' && points.some(([x, y]) => document.elementFromPoint(x, y)?.closest('.lc-shell__header, .lc-tabbar')) };
      });
      if (order.at(-1) !== f.zone) order.push(f.zone);
      if (f.zone !== 'autre' && (!f.seen || f.covered)) hidden.push(f.text);
    }
    check(!hidden.length, `${width} × ${height} : 70 tabulations, aucun élément sous une plaque`, hidden);
    check(order[0] === 'header' && order.indexOf('main') > order.indexOf('nav') - 1 && order.indexOf('header') < order.indexOf('main'), `${width} px : ordre de lecture en-tête, menu, page`, order);
  }
  const page = await open();
  await page.locator('#to-anchor').click();
  await calm(page, 300);
  const top = await page.evaluate(() => box('#anchor').y);
  check(top >= 92 && top <= 110, 'ancre : la cible s\'arrête sous la plaque de l\'en-tête', String(top));
});

await run('droite à gauche', async () => {
  const page = await open({ query: 'rtl' });
  const r = await page.evaluate(() => ({ nav: box('.lc-shell__nav'), icon: box('a.lc-nav-item--active lc-icon').cx, menu: box('.lc-shell__header > button').cx, bar: parseFloat(css('.lc-nav-list__indicator', 'right', '::before')) }));
  check(r.nav.r === 1424 && near(r.icon, r.menu) && r.bar === 4, 'droite à gauche : menu, icônes et barre d\'accent en miroir', r);
  const phone = await open({ query: 'rtl', width: 390, height: 844 });
  const d = await phone.evaluate(() => box('.lc-shell__nav'));
  check(d.x >= 390, 'droite à gauche : tiroir rangé hors du bord droit', d);
});

// La barre de page remplace l'en-tête au téléphone : même hauteur, titre (et sous-titre) au milieu, dans tous les thèmes ; elle ne grandit que de ce que demande son texte (deux lignes, texte agrandi).
const BAR_THEMES = { défaut: { css: '' }, sombre: { css: '', theme: 'dark' }, verre: { css: THEMES.verre }, 'relief clair': {}, 'relief sombre': { mode: 'sombre' } };
for (const [name, options] of Object.entries(BAR_THEMES)) await run(`barre de page ${name}`, async () => {
  const phone = { ...options, width: 390, height: 844 };
  const header = await (await open(phone)).evaluate(() => box('.lc-shell__header').h);
  const long = 'title=Rapport de la semaine passée';
  for (const [label, query, wraps] of [['titre seul', 'detail'], ['sous-titre', 'detail&subtitle'], ['actions', 'detail&actions'], ['sous-titre et actions', 'detail&subtitle&actions'], ['titre trop long', `detail&subtitle&actions&${long}`],
    ['titre sur deux lignes', `detail&actions&${long}`, true], ['deux lignes et sous-titre', `detail&subtitle&actions&${long}`, true], ['droite à gauche', 'detail&subtitle&actions&rtl']]) {
    const page = await open({ ...phone, query });
    if (wraps) await page.addStyleTag({ content: '.lc-page-header__title, .lc-page-header__title * { white-space: normal !important; }' });
    for (const text of ['100%', '125%', '200%']) {
      await page.evaluate((v) => { document.documentElement.style.fontSize = v; }, text);
      await calm(page, 200);
      const r = await page.evaluate(() => {
        const bar = box('.lc-shell__page-bar'), style = getComputedStyle(document.querySelector('.lc-shell__page-bar')), title = box('h1.lc-page-header__title');
        const at = (s) => (document.querySelector(s) ? box(s) : null);
        const subtitle = at('.lc-page-header__subtitle'), back = at('.lc-shell__bar-back'), actions = at('.lc-page-header__actions'), last = subtitle ?? title;
        const top = bar.y + parseFloat(style.paddingTop), bottom = bar.b - parseFloat(style.paddingBottom) - parseFloat(style.borderBottomWidth);
        const apart = (a, b) => !a || !b || a.r <= b.x + 0.5 || b.r <= a.x + 0.5;
        return { bar: bar.h, wanted: Math.max(parseFloat(style.minHeight), last.b - title.y + bar.h - (bottom - top)), middle: (top + bottom) / 2, text: (title.y + last.b) / 2, across: [title.cx, subtitle?.cx ?? title.cx, bar.cx], inside: title.y >= top - 0.5 && last.b <= bottom + 0.5, stacked: !subtitle || (subtitle.y >= title.b - 0.5 && subtitle.y <= title.b + 2),
          sides: [back, actions].every((e) => !e || Math.abs(e.cy - (top + bottom) / 2) <= 0.6), apart: apart(back, title) && apart(actions, title) && apart(back, subtitle) && apart(actions, subtitle), over: document.querySelector('.lc-shell__page-bar').scrollWidth - document.querySelector('.lc-shell__page-bar').clientWidth };
      });
      check((wraps || text !== '100%' ? near(r.bar, r.wanted) : near(r.bar, header)) && (!wraps || r.bar > header) && near(r.text, r.middle, 1) && near(r.across[0], r.across[2]) && near(r.across[1], r.across[2]) && r.inside && r.stacked && r.sides && r.apart && r.over <= 0,
        `[${name}] téléphone, ${label}, texte à ${text} : ${wraps || text !== '100%' ? 'barre à la hauteur de son texte' : 'barre de la hauteur de l\'en-tête'}, titre au milieu`, { header, ...r });
    }
    await page.close();
  }
});

// Le champ d'une barre de page d'ordinateur suit le bord des creux (`relief.pressed-edge`) : sans contour en relief, le contour de la barre dans les autres thèmes et les replis.
await run('champ de la barre de page', async () => {
  const clear = (c) => /^rgba.*, 0\)$|\/ 0\)$/.test(c);
  const read = (page) => page.evaluate(() => {
    const strong = document.createElement('i'); strong.style.color = 'var(--lc-sys-color-border-strong)'; document.querySelector('.lc-shell__page-bar').append(strong);
    const r = { border: css('#qa-bar-field', 'borderTopColor'), width: css('#qa-bar-field', 'borderTopWidth'), shadow: css('#qa-bar-field', 'boxShadow'), outline: css('#qa-bar-field', 'outlineStyle'), strong: getComputedStyle(strong).color };
    strong.remove(); return r;
  });
  for (const mode of ['clair', 'sombre']) {
    const page = await open({ mode, query: 'detail&field' });
    const r = await read(page);
    check(clear(r.border) && r.shadow.includes('inset'), `[${mode}] champ de la barre de page d'ordinateur : creusé, sans contour`, r);
    await page.focus('#qa-bar-field');
    await calm(page, 200);
    const focused = await read(page);
    check(r.outline === 'none' && focused.outline === 'solid', `[${mode}] champ de la barre de page : le focus se voit`, focused);
  }
  for (const [name, options, media] of [['contraste élevé', { contrast: 'more' }], ['couleurs forcées', { forcedColors: 'active' }], ['impression', {}, 'print'], ['sans relief', { css: THEMES.clair.replace(/^\s*--lc-(sys-relief|input)-.*$/gm, '') }]]) {
    const page = await open({ query: 'detail&field', ...options });
    if (media) { await page.emulateMedia({ media }); await calm(page, 200); }
    const r = await read(page);
    check(!clear(r.border) && r.width !== '0px' && (options.forcedColors || same(r.border, r.strong)), `${name} : le champ de la barre de page garde son contour`, r);
  }
});

await run('en-tête sans couleur', async () => {
  const css = THEMES.clair.replace(/^\s*--lc-shell-header-.*$/gm, '').replace(/^\s*--lc-shell-page-bar-.*$/gm, '');
  const page = await open({ css });
  const r = await page.evaluate(() => ({ plate: css('.lc-shell__header', 'backgroundColor', '::after'), surface: color('var(--lc-sys-color-surface)'), shadow: css('.lc-shell__header', 'boxShadow', '::after'), text: css('.lc-shell__header', 'color'), on: color('var(--lc-sys-color-on-surface)'), flat: painted(document.querySelector('#qa-flat')).shadow, solid: painted(document.querySelector('#qa-solid')).shadow }));
  check(r.plate === r.surface && r.shadow !== 'none' && r.text === r.on && r.flat === 'none' && r.solid !== 'none', 'en-tête sans couleur : plaque de la couleur des cartes, relief de la page', r);
});

await browser.close();
server.close();
console.log(failures ? `${failures} échec(s)` : 'Cadre flottant : tout est vert.');
process.exit(failures ? 1 : 0);
