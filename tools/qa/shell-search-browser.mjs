// `lc-shell-search` (docs/specs/2026-12-effets-et-decor.md, T12) sur le rendu réel, sous 768 px : l'appui sur la loupe ouvre le champ, le reste de la barre s'efface,
// Annuler et Échap ferment, vident le champ et rendent le focus à la loupe ; sur grand écran la loupe et Annuler n'existent pas.
//   node tools/qa/shell-search-browser.mjs     Storybook statique (STORYBOOK_DIR ou dist/storybook) ; BASE=http://… pour un Storybook déjà lancé
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';
import { calm } from './wait.mjs';
import { withColouredHeader } from './coloured-header.mjs';
import { fromDtcg, renderThemeCss } from '../../packages/tokens/theme/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const STORY = 'layout-app-shell--collapsible-search';

async function open(width, story = STORY) {
  const context = await browser.newContext({ viewport: { width, height: 700 }, hasTouch: width < 768 });
  const page = await context.newPage();
  await page.goto(`${base}/iframe.html?id=${story}&viewMode=story`);
  await page.waitForSelector('lc-shell-search', { timeout: 20000 });
  await calm(page);
  return { context, page };
}
/** Visible et cliquable : affiché, visibilité, opacité, événements de pointeur. */
const shown = (page, selector) => page.evaluate((sel) => {
  const e = document.querySelector(sel);
  if (!e) return false;
  const s = getComputedStyle(e);
  return s.display !== 'none' && s.visibility === 'visible' && parseFloat(s.opacity) > 0.99 && s.pointerEvents !== 'none';
}, selector);
const active = (page) => page.evaluate(() => document.activeElement?.className ?? '');
const settle = async (page) => { await calm(page); await page.waitForTimeout(100); };

// Téléphone.
for (const closer of ['Annuler', 'Échap']) {
  const { context, page } = await open(390);
  check(await shown(page, '.lc-shell-search__toggle') && !(await shown(page, '.lc-shell-search__field')), `${closer} : replié, seule la loupe est dans la barre`);
  const headerHeight = await page.evaluate(() => document.querySelector('.lc-shell__header').getBoundingClientRect().height);
  await page.click('.lc-shell-search__toggle'); await settle(page);
  check(await shown(page, '.lc-shell-search__field') && await shown(page, '.lc-shell-search__cancel'), `${closer} : ouvert, le champ et Annuler sont là`);
  check(!(await shown(page, '.lc-shell__header-content > strong')) && !(await shown(page, '.lc-shell__header-content > lc-avatar')) && !(await shown(page, '.lc-shell-search__toggle')), `${closer} : ouvert, le reste de la barre et la loupe sont effacés (hors clavier et toucher)`);
  check((await page.evaluate(() => document.querySelector('.lc-shell__header').getBoundingClientRect().height)) === headerHeight, `${closer} : la hauteur de la barre ne change pas`);
  check(await page.evaluate(() => document.activeElement?.tagName === 'INPUT'), `${closer} : le focus est dans le champ`, await active(page));
  await page.keyboard.type('fuite');
  if (closer === 'Annuler') await page.click('.lc-shell-search__cancel'); else await page.keyboard.press('Escape');
  await settle(page);
  check(!(await shown(page, '.lc-shell-search__field')) && await shown(page, '.lc-shell-search__toggle') && await shown(page, '.lc-shell__header-content > strong'), `${closer} : fermé, la barre est revenue`);
  check((await page.inputValue('lc-shell-search input')) === '', `${closer} : le champ est vidé`);
  check((await active(page)).includes('lc-shell-search__toggle'), `${closer} : le focus est rendu à la loupe`, await active(page));
  await context.close();
}

// Perte de focus : la recherche ouverte se ferme comme Annuler, sans voler le focus.
{
  const { context, page } = await open(390);
  const openWithText = async () => { await page.click('.lc-shell-search__toggle'); await settle(page); await page.keyboard.type('fuite'); };
  const isOpen = () => shown(page, '.lc-shell-search__field');
  await openWithText();
  await page.keyboard.press('Tab');
  check(await isOpen() && (await active(page)).includes('lc-shell-search__cancel'), 'focus perdu : du champ à Annuler (à l\'intérieur) ne ferme pas', await active(page));
  await page.keyboard.press('Shift+Tab');
  check(await isOpen() && await page.evaluate(() => document.activeElement?.tagName === 'INPUT'), 'focus perdu : retour de Annuler au champ, toujours ouvert');
  await page.evaluate(() => { const b = document.createElement('button'); b.id = 'qa-ailleurs'; document.body.append(b); });
  await page.evaluate(() => { document.hasFocus = () => false; document.getElementById('qa-ailleurs').focus(); });
  await settle(page);
  check(await isOpen() && (await page.inputValue('lc-shell-search input')) === 'fuite', 'focus perdu : fenêtre qui perd la main (document.hasFocus() faux), toujours ouverte, texte gardé');
  await page.evaluate(() => { delete document.hasFocus; document.querySelector('lc-shell-search input').focus(); });
  await page.evaluate(() => document.getElementById('qa-ailleurs').focus());
  await settle(page);
  check(!(await isOpen()) && await shown(page, '.lc-shell-search__toggle'), 'focus perdu : focus vers un autre élément de la page, fermée');
  check((await page.inputValue('lc-shell-search input')) === '', 'focus perdu : le champ est vidé');
  check(await page.evaluate(() => document.activeElement?.id === 'qa-ailleurs'), 'focus perdu : le focus reste où il est, pas rendu à la loupe', await active(page));
  await openWithText();
  await page.evaluate(() => document.querySelector('lc-shell-search input').blur());
  await settle(page);
  check(!(await isOpen()) && (await page.inputValue('lc-shell-search input')) === '' && !(await active(page)).includes('lc-shell-search__toggle'), 'focus perdu : clavier replié (aucune cible), fermée et vidée, focus non rendu à la loupe', await active(page));
  await page.click('.lc-shell-search__toggle'); await settle(page);
  check(await isOpen() && await page.evaluate(() => document.activeElement?.tagName === 'INPUT'), 'focus perdu : la loupe rouvre normalement ensuite');
  await context.close();
}

// Ordinateur : le champ reste dans la barre, ni loupe ni Annuler.
{
  const { context, page } = await open(1280);
  check(await shown(page, '.lc-shell-search__field') && !(await shown(page, '.lc-shell-search__toggle')) && !(await shown(page, '.lc-shell-search__cancel')), 'ordinateur : le champ est dans la barre, sans loupe ni Annuler');
  await context.close();
}

// `collapse="always"` : la loupe seule à toutes les largeurs ; à partir de 768 px, rien d'autre ne bouge à l'ouverture.
{
  const { context, page } = await open(1440, 'layout-app-shell--always-collapsed-search');
  const boxes = () => page.evaluate(() => Object.fromEntries(['.lc-shell__header-content > strong', '.lc-shell__header-content > lc-avatar', '.lc-shell-search__toggle', '.lc-shell-search__field'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [s.split(' ').pop(), [r.left, r.right, r.width]]; })));
  check(await shown(page, '.lc-shell-search__toggle') && !(await shown(page, '.lc-shell-search__field')), 'toutes largeurs : repliée sur ordinateur, seule la loupe est dans la barre');
  const rest = await boxes();
  await page.click('.lc-shell-search__toggle'); await settle(page);
  const wide = await boxes();
  const end = rest['.lc-shell-search__toggle'][1];
  check(await shown(page, '.lc-shell-search__field') && await shown(page, '.lc-shell-search__cancel') && await shown(page, '.lc-shell__header-content > strong') && await shown(page, '.lc-shell__header-content > lc-avatar'), 'toutes largeurs : ouverte, champ et croix, le reste de la barre reste');
  check(wide['.lc-shell-search__field'][1] === end && wide['.lc-shell-search__field'][2] === 448 && wide.strong[0] === rest.strong[0] && wide['lc-avatar'][0] === rest['lc-avatar'][0], 'toutes largeurs : 28rem vers le début de la ligne, rien ne bouge', JSON.stringify({ rest, wide }));
  await page.keyboard.press('Escape'); await settle(page);
  check(!(await shown(page, '.lc-shell-search__field')) && (await active(page)).includes('lc-shell-search__toggle'), 'toutes largeurs : Échap referme et rend le focus à la loupe', await active(page));
  // Icône du champ exactement sur celle de la loupe.
  await page.click('.lc-shell-search__toggle'); await settle(page);
  const icons = await page.evaluate(() => ['.lc-shell-search__toggle lc-icon', '.lc-shell-search [lcPrefix]'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }));
  check(icons[0].every((value, i) => Math.abs(value - icons[1][i]) < 0.5), 'toutes largeurs : icône du champ sur celle de la loupe', JSON.stringify(icons));
  // Échap ferme aussi depuis la croix.
  await page.focus('.lc-shell-search__cancel'); await page.keyboard.press('Escape'); await settle(page);
  check(!(await shown(page, '.lc-shell-search__field')), 'toutes largeurs : Échap referme depuis la croix');
  // Élément précédent étiré : aucune place, le champ garde 12rem.
  await page.evaluate(() => { document.querySelector('.lc-shell__header-content > strong').style.flex = '1'; });
  await page.click('.lc-shell-search__toggle'); await settle(page);
  check((await boxes())['.lc-shell-search__field'][2] === 192, 'toutes largeurs : sans place libre, 12rem au moins', JSON.stringify(await boxes()));
  await context.close();
}

// Le champ reçoit le focus pendant l'événement `click` lui-même, thème par défaut compris : Safari iOS n'ouvre le clavier qu'à cette condition (ici : la condition, pas le clavier).
for (const reducedMotion of ['no-preference', 'reduce']) {
  const { context, page } = await open(390);
  await page.emulateMedia({ reducedMotion });
  await page.evaluate(() => addEventListener('click', () => { window.focused = document.activeElement?.tagName; }));
  await page.tap('.lc-shell-search__toggle');
  check((await page.evaluate(() => window.focused)) === 'INPUT', `CA-53 focus dans l'appui (${reducedMotion})`, await active(page));
  await settle(page);
  await page.tap('.lc-shell-search__cancel'); await settle(page);
  check(!(await shown(page, 'lc-shell-search input')), `CA-53 refermé, le champ est de nouveau hors du clavier (${reducedMotion})`);
  await context.close();
}

const globalSheet = (await Promise.all(['motion.css', 'ui-angular.css'].map((file) => readFile(path.join(root, 'packages', 'angular', 'styles', file), 'utf8')))).join('\n').replace(/^@import .*$/gm, '');

// En-tête sans plaque (`shell.header-fade`, docs/specs/2026-12-theme-relief-surfaces.md § 18), sous les thèmes Relief d'exemple.
for (const [name, base_] of [['relief-clair', 'default'], ['relief-sombre', 'dark']]) {
  const source = JSON.parse(await readFile(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8'));
  delete source.shell['content-background']; // variable de composant (test-fixtures/README.md)
  const css = renderThemeCss({ ...fromDtcg(source, { name, extends: base_ }), name, extends: base_ });
  const frame = async (width, query = '', options = {}) => {
    const context = await browser.newContext({ viewport: { width, height: 700 }, hasTouch: width < 768, reducedMotion: 'reduce', ...options });
    const page = await context.newPage();
    await page.goto(`${base}/iframe.html?id=qa-navigation-floating-frame--frame&viewMode=story&globals=theme:${base_}&profile&${query}`);
    await page.waitForSelector('#storybook-root h1', { timeout: 20000 });
    await page.addStyleTag({ content: css });
    await page.evaluate((theme) => document.documentElement.setAttribute('data-theme', theme), name);
    await page.evaluate(() => {
      window.box = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, w: r.width, h: r.height }; };
      window.style = (s, p, pseudo) => getComputedStyle(document.querySelector(s), pseudo)[p];
      window.shadowOf = (v) => { const e = document.createElement('i'); e.style.boxShadow = v; document.body.append(e); const out = getComputedStyle(e).boxShadow; e.remove(); return out; };
      window.contrast = (e) => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); const rgb = (v) => { c.clearRect(0, 0, 1, 1); c.fillStyle = v; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); }; const l = (v) => { const [r, g, b] = rgb(v).map((x) => { const y = x / 255; return y <= 0.03928 ? y / 12.92 : ((y + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }; const [a, b] = [l(e[0]), l(e[1])].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05); };
    });
    await calm(page, 300);
    return { context, page };
  };
  const t = (label) => `[${name}] ${label}`;
  const toggle = '.lc-shell-search__toggle', layers = `${toggle} > .lc-press-layers`;

  {
    const { context, page } = await frame(390);
    const rest = await page.evaluate(([toggle, layers]) => ({
      plate: style('.lc-shell__header', 'content', '::after'), ground: style('.lc-shell__header', 'backgroundColor'), veil: style('.lc-shell__header', 'backgroundImage', '::before'), reach: parseFloat(style('.lc-shell__header', 'height', '::before')) - box('.lc-shell__header').h,
      flat: [style('#qa-flat > .lc-press-layers', 'boxShadow', '::before'), shadowOf('var(--lc-sys-relief-raised)')], radius: parseFloat(style('#qa-flat', 'borderTopLeftRadius')), toggle: box(toggle), avatar: box('#qa-profile'), up: style(layers, 'opacity', '::before'), text: contrast([style('#qa-flat', 'color'), style('#qa-flat', 'backgroundColor')]),
    }), [toggle, layers]);
    check(rest.plate === 'none' && rest.ground === 'rgba(0, 0, 0, 0)' && rest.veil.includes('gradient') && rest.reach === 16, t('CA-51 ni plaque ni fond, un voile qui dépasse l\'en-tête de 16 px'), JSON.stringify(rest));
    check(rest.flat[0] === rest.flat[1] && rest.flat[0] !== 'none' && rest.radius >= 22 && rest.text >= 4.5, t('CA-51 bouton plat : pastille sortie, relief de la page, texte lisible'), JSON.stringify(rest));
    check(rest.toggle.w === 44 && rest.toggle.h === 44 && rest.up === '1' && rest.avatar.x - rest.toggle.r > 0 && rest.avatar.x - rest.toggle.r < 16, t('CA-52 loupe ronde de 44 px, sortie, contre l\'avatar'), JSON.stringify(rest));
    await page.tap(toggle); await settle(page);
    const wide = await page.evaluate(([toggle, layers]) => ({ toggle: box(toggle), field: box('.lc-shell-search__field'), input: box('lc-shell-search input'), cross: box('.lc-shell-search__cancel'), text: style('.lc-shell-search__cancel-text', 'display'), name: document.querySelector('.lc-shell-search__cancel').getAttribute('aria-label'), avatar: box('#qa-profile'), down: style(layers, 'opacity', '::after'), sunk: style(layers, 'boxShadow', '::after'), hint: contrast([getComputedStyle(document.querySelector('lc-shell-search input'), '::placeholder').color, style(toggle, 'backgroundColor')]) }), [toggle, layers]);
    check(wide.toggle.x === 24 && wide.toggle.r === rest.toggle.r && wide.field.x === 24 && wide.input.w === wide.toggle.w && wide.toggle.h === 44, t('CA-52 ouverte : la loupe va du début de la barre à sa place, le champ la couvre'), JSON.stringify(wide));
    check(wide.down === '1' && wide.sunk.includes('inset') && wide.hint >= 4.5, t('CA-52 ouverte : creusée, texte grisé lisible'), JSON.stringify(wide));
    check(await shown(page, '#qa-profile') && wide.avatar.x === rest.avatar.x && !(await shown(page, '#qa-flat')) && wide.cross.w === 44 && wide.cross.h === 44 && wide.text === 'none' && wide.name === 'Annuler', t('CA-52 l\'avatar reste, le bouton voisin s\'efface, une croix de 44 px nommée Annuler'), JSON.stringify(wide));
    await page.keyboard.type('fuite'); await page.tap('.lc-shell-search__cancel'); await settle(page);
    check((await page.evaluate((s) => box(s).w, toggle)) === 44 && (await page.inputValue('lc-shell-search input')) === '' && await shown(page, '#qa-flat') && (await active(page)).includes('lc-shell-search__toggle'), t('CA-52 la croix ferme, vide et rend le focus à la loupe'));
    await page.evaluate(() => scrollTo(0, 400)); await settle(page);
    const down = await page.evaluate((s) => ({ title: box('.lc-shell__title'), flat: style('#qa-flat', 'display'), toggle: box(s), avatar: box('#qa-profile') }), toggle);
    check(await shown(page, '.lc-shell__title') && down.title.x < 40 && down.flat === 'none' && down.toggle.x === rest.toggle.x && down.avatar.x === rest.avatar.x && await shown(page, '#qa-profile'), t('CA-55 page défilée : titre au début, loupe et avatar à leur place'), JSON.stringify(down));
    await page.tap(toggle); await settle(page);
    check((await page.evaluate((s) => box(s).x, toggle)) === 24 && !(await shown(page, '.lc-shell__title')) && await page.evaluate(() => document.activeElement?.tagName === 'INPUT'), t('CA-55 page défilée : la recherche s\'ouvre et passe sur le titre'), JSON.stringify(await page.evaluate((s) => ({ x: box(s).x, title: style('.lc-shell__title', 'opacity'), focus: document.activeElement?.tagName, y: scrollY }), toggle)));
    await context.close();
  }
  // Bouton d'icône de l'application (une cloche et son compteur) : il reste à sa place au défilement, le titre se tronque.
  // De droite à gauche, le tiroir fermé fait déborder la page de 1 px (dans tous les thèmes, avant ce changement) : tolérance d'un pixel.
  for (const [width, query] of [[320, 'bell'], [390, 'bell'], [320, 'bell&heading=Un+titre+de+page+bien+trop+long+pour+la+barre'], [390, 'bell&rtl']]) {
    const { context, page } = await frame(width, query);
    // Dans une application, la feuille globale peut venir après celles des composants ; dans Storybook, elle vient avant. On contrôle l'ordre défavorable.
    await page.addStyleTag({ content: globalSheet }); await calm(page, 200);
    const read = () => page.evaluate((s) => ({ bell: box('#qa-bell'), toggle: box(s), avatar: box('#qa-profile'), title: box('.lc-shell__title'), cut: ((e) => e.scrollWidth > e.clientWidth)(document.querySelector('.lc-shell__title')), wide: document.documentElement.scrollWidth }), toggle);
    const gap = (r) => query.includes('rtl') ? r.bell.x - r.toggle.r : r.toggle.x - r.bell.r;
    const same = (a, b) => gap(a) >= 0 && gap(a) < 16 && a.toggle.y === 16 && ['bell', 'toggle', 'avatar'].every((k) => Math.abs(a[k].x - b[k].x) < 0.5 && Math.abs(a[k].y - b[k].y) < 0.5 && Math.abs(a[k].w - b[k].w) < 0.5);
    const rest = await read();
    await page.evaluate(() => scrollTo(0, 400)); await settle(page);
    const down = await read(), rtl = query.includes('rtl'), slack = rtl ? 1.5 : 0.5, u = (label) => t(`CA-55 ${width} px, ${query} : ${label}`);
    check(same(rest, down) && await shown(page, '#qa-bell') && await shown(page, toggle) && await shown(page, '#qa-profile') && !(await shown(page, '#qa-flat')), u('défilé, cloche, loupe et avatar gardent leur place, le bouton de texte cède'), JSON.stringify({ rest, down }));
    check(await shown(page, '.lc-shell__title') && (rtl ? down.title.x >= down.bell.r : down.title.r <= down.bell.x) && down.title.w >= 48 && down.cut === query.includes('heading') && down.wide <= width + slack, u('le titre tient avant les boutons, tronqué s\'il le faut'), JSON.stringify(down));
    // `click()` du navigateur : celui de Playwright fait défiler la page pour amener la cible, ce que ces contrôles mesurent.
    const press = async (s) => { await page.evaluate((q) => document.querySelector(q).click(), s); await settle(page); };
    await press(toggle);
    const open_ = await read();
    check(!(await shown(page, '#qa-bell')) && !(await shown(page, '.lc-shell__title')) && await shown(page, '#qa-profile') && Math.abs(open_.avatar.x - rest.avatar.x) < slack && Math.abs(rtl ? open_.toggle.r - (width - 24) : open_.toggle.x - 24) < slack, u('recherche ouverte : elle couvre le titre et la cloche, l\'avatar reste'), JSON.stringify(open_));
    await press('.lc-shell-search__cancel');
    check(await page.evaluate(() => scrollY) === 400 && same(rest, await read()) && await shown(page, '#qa-bell') && await shown(page, '.lc-shell__title'), u('refermée, tout revient et la page n\'a pas bougé'), JSON.stringify([await read(), await page.evaluate(() => ({ y: scrollY, hidden: document.querySelector('.lc-shell__header-content').className, bell: [style('#qa-bell', 'visibility'), style('#qa-bell', 'opacity')], title: style('.lc-shell__title', 'opacity') }))]));
    await context.close();
  }
  // Bouton de menu (pas de barre d'onglets) et plusieurs boutons d'icône : rien ne sort de l'écran, le titre prend ce qui reste.
  for (const [width, query] of [[320, 'menu&bell&extra=1'], [390, 'menu&bell&extra=2'], [390, 'bell&extra=2']]) {
    const { context, page } = await frame(width, query);
    await page.addStyleTag({ content: globalSheet });
    await page.evaluate(() => scrollTo(0, 400)); await settle(page);
    const r = await page.evaluate((s) => ({ wide: document.documentElement.scrollWidth, title: box('.lc-shell__title'), extra: [...document.querySelectorAll('.qa-extra')].map((e) => e.getBoundingClientRect()).map((e) => [e.left, e.width]), bell: box('#qa-bell'), toggle: box(s), avatar: box('#qa-profile') }), toggle);
    check(r.wide <= width && r.avatar.r <= width - 24 + 0.5 && r.avatar.w === 40 && r.toggle.w === 44 && r.extra.every(([, w]) => w === 44) && r.title.r <= r.extra[0][0], t(`CA-55 ${width} px, ${query} : défilé, aucun débordement`), JSON.stringify(r));
    await context.close();
  }
  {
    const { context, page } = await frame(390, 'rtl');
    await page.tap(toggle); await settle(page);
    const r = await page.evaluate((s) => ({ toggle: box(s), avatar: box('#qa-profile') }), toggle);
    check(r.toggle.r === 366 && r.avatar.r < r.toggle.x, t('CA-52 de droite à gauche : elle s\'élargit vers la droite'), JSON.stringify(r));
    await context.close();
  }
  {
    const { context, page } = await frame(1280);
    const r = await page.evaluate(() => ({ field: box('lc-shell-search input'), radius: parseFloat(style('lc-shell-search input', 'borderTopLeftRadius')), shadow: style('lc-shell-search input', 'boxShadow') }));
    check(await shown(page, '.lc-shell-search__field') && !(await shown(page, toggle)) && r.radius >= 22 && r.shadow.includes('inset') && r.field.w > 200, t('CA-54 ordinateur : champ toujours ouvert, creusé, en pastille'), JSON.stringify(r));
    await context.close();
  }
  {
    const { context, page } = await frame(390, 'detail&actions&title=Projet');
    const r = await page.evaluate(() => ({ plate: style('.lc-shell__page-bar--top', 'content', '::after'), ground: style('.lc-shell__page-bar--top', 'backgroundColor'), title: box('h1.lc-page-header__title'), back: parseFloat(style('.lc-shell__bar-back', 'borderTopLeftRadius')), shadow: [style('.lc-shell__bar-back > .lc-press-layers', 'boxShadow', '::before'), shadowOf('var(--lc-sys-relief-raised)')] }));
    check(r.plate === 'none' && r.ground === 'rgba(0, 0, 0, 0)' && Math.abs(r.title.x + r.title.w / 2 - 195) <= 1 && r.back >= 22 && r.shadow[0] === r.shadow[1], t('CA-56 barre haute de page : sans plaque, titre au centre, retour en pastille sortie'), JSON.stringify(r));
    await context.close();
  }
  for (const [label, options, media] of [['contraste élevé', { contrast: 'more' }], ['couleurs forcées', { forcedColors: 'active' }], ['impression', {}, 'print']]) {
    const { context, page } = await frame(390, '', options);
    if (media) { await page.emulateMedia({ media }); await calm(page, 200); }
    const r = await page.evaluate((s) => ['#qa-flat', s].map((e) => [style(e, 'borderTopWidth'), style(e, 'borderTopStyle'), style(e, 'borderTopColor'), style(`${e} > .lc-press-layers`, 'boxShadow', '::before')]), toggle);
    check(r.every(([w, s, c, shadow]) => w === '1px' && s === 'solid' && !/^rgba.*, 0\)$|\/ 0\)$/.test(c) && shadow === 'none'), t(`CA-51 ${label} : bord visible sans ombre`), JSON.stringify(r));
    await context.close();
  }
}

// Croix d'effacement sur un en-tête coloré : lue sur les pixels, la feuille ne dit pas ce que le navigateur peint. Elle doit garder 3:1, et effacer sur toute sa cible de 24 px.
for (const [name, base_, mode] of [['relief-clair', 'default', 'clair'], ['relief-sombre', 'dark', 'sombre']]) {
  const source = withColouredHeader(JSON.parse(await readFile(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8')), mode);
  delete source.shell['content-background'];
  const context = await browser.newContext({ viewport: { width: 390, height: 700 }, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${base}/iframe.html?id=${STORY}&viewMode=story&globals=theme:${base_}`);
  await page.waitForSelector('lc-shell-search', { timeout: 20000 });
  await page.addStyleTag({ content: renderThemeCss({ ...fromDtcg(source, { name, extends: base_ }), name, extends: base_ }) });
  await page.evaluate((theme) => document.documentElement.setAttribute('data-theme', theme), name);
  await calm(page, 300);
  await page.tap('.lc-shell-search__toggle'); await settle(page);
  await page.keyboard.type('fuite');
  const input = await page.locator('lc-shell-search input').boundingBox();
  const clip = { x: Math.round(input.x + input.width - 44), y: Math.round(input.y + input.height / 2 - 12), width: 36, height: 24 };
  const png = (await page.screenshot({ clip, caret: 'hide' })).toString('base64');
  const cross = await page.evaluate(async (data) => {
    const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode();
    const canvas = new OffscreenCanvas(image.width, image.height), c = canvas.getContext('2d'); c.drawImage(image, 0, 0);
    const d = c.getImageData(0, 0, image.width, image.height).data;
    const light = (i) => { const [r, g, b] = [d[i], d[i + 1], d[i + 2]].map((x) => { const y = x / 255; return y <= 0.03928 ? y / 12.92 : ((y + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const count = new Map(); for (let i = 0; i < d.length; i += 4) { const k = [d[i], d[i + 1], d[i + 2]].join(); count.set(k, { n: (count.get(k)?.n ?? 0) + 1, i }); }
    const ground = light([...count.values()].sort((a, b) => b.n - a.n)[0].i);
    const ratio = (i) => { const [a, b] = [light(i), ground].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05); };
    let best = 1; const xs = [], ys = [];
    for (let i = 0; i < d.length; i += 4) { const r = ratio(i); best = Math.max(best, r); if (r > 1.4) { xs.push((i / 4) % image.width); ys.push(Math.floor(i / 4 / image.width)); } }
    return { best, x: (Math.min(...xs) + Math.max(...xs) + 1) / 2, y: (Math.min(...ys) + Math.max(...ys) + 1) / 2, w: Math.max(...xs) - Math.min(...xs) + 1, h: Math.max(...ys) - Math.min(...ys) + 1 };
  }, png);
  check(cross.best >= 3 && cross.w <= 16 && cross.h <= 16, `[${name}] croix d'effacement lisible sur un en-tête coloré`, JSON.stringify(cross));
  const cleared = [];
  for (const [dx, dy] of [[0, 0], [-10, 0], [10, 0], [0, -10], [0, 10]]) {
    await page.fill('lc-shell-search input', 'fuite');
    await page.mouse.click(clip.x + cross.x + dx, clip.y + cross.y + dy);
    cleared.push(await page.inputValue('lc-shell-search input') === '' && await shown(page, '.lc-shell-search__field'));
  }
  check(cleared.every(Boolean), `[${name}] croix d'effacement : cible de 24 px, le champ reste ouvert`, JSON.stringify(cleared));
  await context.close();
}

// Le style de l'en-tête ne l'emporte pas sur une classe de l'application, et `rounded` reste lu.
{
  const context = await browser.newContext({ viewport: { width: 390, height: 700 } });
  const page = await context.newPage();
  await page.goto(`${base}/iframe.html?id=qa-navigation-floating-frame--frame&viewMode=story&globals=theme:default&profile`);
  await page.waitForSelector('#storybook-root h1', { timeout: 20000 });
  const radius = () => page.evaluate(() => getComputedStyle(document.querySelector('#qa-flat')).borderTopLeftRadius);
  const rest = await radius();
  await page.evaluate(() => { document.querySelector('#qa-flat').classList.remove('lc-button--rounded-medium'); document.querySelector('#qa-flat').classList.add('lc-button--rounded-large'); });
  const large = await radius();
  await page.addStyleTag({ content: '.app-square { border-radius: 0 }' });
  await page.evaluate(() => document.querySelector('#qa-flat').classList.add('app-square'));
  const square = await radius();
  check(square === '0px' && rest !== '0px' && large !== rest, "bouton plat de l'en-tête : une classe de l'application règle ses coins, sinon `rounded`", JSON.stringify({ rest, large, square }));
  await context.close();
}

await browser.close();
server.close();
process.exit(failures ? 1 : 0);
