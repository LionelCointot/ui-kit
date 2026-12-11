// Acceptation de T8 (docs/specs/2026-12-effets-et-decor.md) : CA-27 à CA-30 (décisions 25 et 26). Écrite à partir de la spec seule, avant le code.
// Les valeurs attendues viennent de la spec (rayons du thème, teinte et flou de la famille des contenus lus dans la source du thème « Verre », `-solid` lu chez le navigateur).
// Tout ce que la spec ne fige pas (noms de jetons, sélecteurs du pied projeté, jeton de rayon de chaque composant) est dans NAMES : un seul endroit à ajuster.
import { calm } from '../wait.mjs';
import { CADRE, INVENTORY, close as closeEntry, reveal, solidOf } from './t5.mjs';
import { VARIANTS, alphaOf, openVerre, overrideCss, press, verreSheet, verreSource } from './verre.mjs';

const NAMES = {
  // Éléments (page de test : `thread-composer` est le fil avec saisie, T8).
  frame: '[data-qa="thread-composer"]', // cadre du fil de messages (l'hôte)
  foot: '[data-qa="thread-composer"] .lc-message-thread__foot', // pied du fil (`[lcThreadComposer]` projeté), dans le cadre
  box: '[data-qa="thread-composer"] .lc-message-composer__box', // boîte de saisie posée dans le pied du fil
  boxAlone: '[data-qa="composer-alone"] .lc-message-composer__box', // boîte de saisie hors d'un fil
  pill: '.lc-tabbar__indicator', // pastille active de la barre d'onglets (téléphone)
  sheet: '[data-qa="sheet"] .lc-sheet__dialog[open]', // feuille ouverte (téléphone : feuille du bas)
  container: '[data-qa="data-table"]', // hôte de lc-data-table (data-lc-material="content") : le verre des cartes
  row: '[data-qa="data-table"] tbody tr', // une ligne, qui est une carte à 390 px (le mode cartes n'est pas une classe : `@media (max-width: 767.98px)`)
  cell: '[data-qa="data-table"] tbody tr > td',
  // Jetons (provisoires). Chemins sans `sys.` pour `sys`, complets pour les jetons de composant (convention de `renderThemeCss`).
  threadRadius: 'message-thread.radius',
  composerRadius: 'message-composer.radius',
  edgeBorder: (family) => `material.${family}.edge-border`,
  pageBarBackground: 'shell.page-bar-background',
  pageBarColor: 'shell.page-bar-color',
  headerBackground: 'shell.header-background',
  headerColor: 'shell.header-color',
  // Quel `sys.radius.<taille>` règle chaque coin (provisoire pour la feuille et la boîte de saisie) et valeur d'aujourd'hui (thème par défaut : inchangée, sauf le cadre du fil, 0 -> lg). La pastille est concentrique à la barre (e4625c4) : rayon `lg` de la barre moins le bord (1px) et la marge (space-1, 4px), jamais négatif, d'où `pill: 'lg'` et `concentric`.
  radiusOf: { frame: 'lg', box: 'lg', pill: 'lg', sheet: '2xl' },
  today: { frame: '12px', box: '12px', pill: '7px', sheet: '24px' },
};

const RADII = { 'radius.sm': '3px', 'radius.md': '5px', 'radius.lg': '7px', 'radius.xl': '11px', 'radius.2xl': '13px' };
const radiusOf = (what) => RADII[`radius.${NAMES.radiusOf[what]}`];
const concentric = (radius) => `${Math.max(0, parseFloat(radius) - 1 - 4)}px`;
const DEFAULT = '/* thème par défaut : aucune feuille de thème */';
const PHONE = { width: 390, height: 844 };

/** Feuille du thème de test réduit aux surcharges `set` (aucune matière si `only` est vide). Un jeton inconnu du cœur lève une erreur qui le dit. */
const themed = (set, only = []) => {
  try { return overrideCss({ only, set }); } catch (error) { throw new Error(`jeton inconnu du cœur de thème parmi ${Object.keys(set).join(', ')} (${String(error.message).split('\n')[0]})`); }
};
const guard = (check) => async (name, run) => { try { await run(); } catch (error) { check(false, `${name} : le scénario n'a pas pu s'exécuter`, String(error.message).split('\n')[0]); } };

const style = (page, selector, props) => page.evaluate(({ s, p }) => { const el = document.querySelector(s); if (!el) return null; const c = getComputedStyle(el); return Object.fromEntries(p.map((k) => [k, c.getPropertyValue(k)])); }, { s: selector, p: props });
const corners = async (page, selector) => {
  const c = await style(page, selector, ['top-left', 'top-right', 'bottom-left', 'bottom-right'].map((k) => `border-${k}-radius`));
  return c && Object.fromEntries(Object.entries(c).map(([k, v]) => [k.replace(/^border-|-radius$/g, ''), v]));
};
const colorOf = (page, name) => page.evaluate((n) => { const probe = document.createElement('div'); probe.style.backgroundColor = `var(${n})`; document.body.append(probe); const v = getComputedStyle(probe).backgroundColor; probe.remove(); return v; }, name);
const setSurfaces = (page, on) => page.evaluate((v) => (v ? document.documentElement.setAttribute('data-lc-surfaces', 'solid') : document.documentElement.removeAttribute('data-lc-surfaces')), on);

export async function t8(browser, check, engine) {
  const section = guard(check);

  // CA-27 : rayons réglés par le thème. `want` : valeur attendue de chaque coin (cadre du fil, boîte de saisie, pastille, haut de la feuille).
  const radiiRun = async (label, css, want) => {
    const all = (name, got, expected, pick = (c) => c) => check(got !== null && Object.values(pick(got)).every((v) => v === expected), `CA-27 ${label} : ${name} a des coins de ${expected}`, JSON.stringify(got));
    const desktop = await openVerre(browser, { css });
    try {
      for (const [what, selector, name] of [['frame', NAMES.frame, 'le cadre du fil de messages'], ['box', NAMES.box, 'la boîte de saisie']]) all(name, await corners(desktop.page, selector), want[what]);
    } finally { await desktop.close(); }
    const phone = await openVerre(browser, { css, viewport: PHONE });
    try {
      await press(phone.page, '[data-qa="open-sheet"]');
      await phone.page.waitForSelector(NAMES.sheet, { timeout: 5000 });
      await calm(phone.page);
      all('le haut de la feuille (téléphone)', await corners(phone.page, NAMES.sheet), want.sheet, (c) => ({ 'top-left': c['top-left'], 'top-right': c['top-right'] }));
    } finally { await phone.close(); }
    const tabs = await openVerre(browser, { css, viewport: PHONE, story: CADRE });
    try {
      await tabs.page.waitForSelector(`${NAMES.pill}:not(.lc-tabbar__indicator--hidden)`, { timeout: 5000 });
      await calm(tabs.page);
      all('la pastille active de la barre d\'onglets (téléphone)', await corners(tabs.page, NAMES.pill), want.pill);
    } finally { await tabs.close(); }
  };
  await section('CA-27 thème par défaut', () => radiiRun('thème par défaut', DEFAULT, NAMES.today));
  await section('CA-27 sys.radius réglé', () => radiiRun('sys.radius réglé', themed(RADII), { frame: radiusOf('frame'), box: radiusOf('box'), pill: concentric(radiusOf('pill')), sheet: radiusOf('sheet') }));
  await section('CA-27 jetons de composant réglés', () => radiiRun(`${NAMES.threadRadius} et ${NAMES.composerRadius} réglés`, themed({ ...RADII, [NAMES.threadRadius]: '21px', [NAMES.composerRadius]: '17px' }), { frame: '21px', box: '17px', pill: concentric(radiusOf('pill')), sheet: radiusOf('sheet') }));

  // CA-28 : la boîte de saisie et le pied du fil ont la matière des contenus ; « surfaces pleines » ; le pied reste dans le cadre arrondi.
  for (const variant of VARIANTS) {
    await section(`CA-28 Verre ${variant}`, async () => {
      const content = verreSource(variant).material.content;
      const label = `CA-28 Verre ${variant}`;
      const { page, close } = await openVerre(browser, { css: verreSheet(variant) });
      try {
        const fill = await colorOf(page, '--lc-sys-material-content-fill');
        const solid = await solidOf(page, 'content-fill');
        check(solid.defined, `${label} précondition : --lc-sys-material-content-fill-solid est émise`, 'variable absente');
        const glass = { 'le pied du fil': NAMES.foot, 'la boîte de saisie hors fil': NAMES.boxAlone };
        const nested = { 'la boîte de saisie dans le pied': NAMES.box };
        check(content.backdrop?.$value !== undefined && alphaOf(fill) < 1, `${label} précondition : la famille des contenus a un flou et une teinte transparente`, `${content.backdrop?.$value} ${fill}`);
        for (const [name, selector] of Object.entries(glass)) {
          const s = await style(page, selector, ['backdrop-filter', 'background-color']);
          check(s !== null, `${label} : ${name} présent (${selector})`, 'élément introuvable');
          if (s) check(s['backdrop-filter'] === content.backdrop.$value && s['background-color'] === fill, `${label} : ${name} a le flou ${content.backdrop.$value} et la teinte des contenus`, JSON.stringify(s));
        }
        for (const [name, selector] of Object.entries(nested)) {
          const s = await style(page, selector, ['backdrop-filter', 'background-color']);
          check(s !== null, `${label} : ${name} présente (${selector})`, 'élément introuvable');
          if (s) check(s['backdrop-filter'] === content.backdrop.$value && s['background-color'] === fill, `${label} : ${name} est du verre givré (flou ${content.backdrop.$value}, teinte des contenus), pas de fond plein`, `${JSON.stringify(s)} (attendu ${content.backdrop.$value} et ${fill})`);
        }
        const surfaces = { ...glass, ...nested };
        const geometry = await page.evaluate(({ frame, foot }) => {
          const f = document.querySelector(frame); const o = document.querySelector(foot);
          if (!f || !o) return null;
          const fr = f.getBoundingClientRect(); const or = o.getBoundingClientRect(); const cf = getComputedStyle(f); const co = getComputedStyle(o);
          return { inside: or.left >= fr.left - 1 && or.right <= fr.right + 1 && or.top >= fr.top - 1 && or.bottom <= fr.bottom + 1, gap: fr.bottom - or.bottom, clips: [cf.overflowX, cf.overflowY].every((v) => v === 'hidden' || v === 'clip'), frameBottom: [cf.borderBottomLeftRadius, cf.borderBottomRightRadius], footBottom: [co.borderBottomLeftRadius, co.borderBottomRightRadius] };
        }, { frame: NAMES.frame, foot: NAMES.foot });
        check(geometry !== null, `${label} : le pied du fil est mesurable`, `${NAMES.foot} introuvable`);
        if (geometry) {
          check(geometry.inside && geometry.gap <= 2, `${label} : le pied est à l'intérieur du cadre du fil, sans rien dessous`, JSON.stringify(geometry));
          check(geometry.frameBottom.every((v) => parseFloat(v) > 0), `${label} : le cadre du fil garde ses coins arrondis en bas`, JSON.stringify(geometry.frameBottom));
          check(geometry.clips || geometry.footBottom.join() === geometry.frameBottom.join(), `${label} : aucune bande à angles droits sous le fil (le cadre rogne le pied ou le pied suit ses coins)`, JSON.stringify(geometry));
        }
        await setSurfaces(page, true);
        for (const [name, selector] of Object.entries(surfaces)) {
          const s = await style(page, selector, ['backdrop-filter', 'background-color']);
          check(s !== null && s['backdrop-filter'] === 'none' && s['background-color'] === solid.value, `${label}, surfaces pleines : ${name} a le fond -solid et backdrop-filter none`, `${JSON.stringify(s)} (attendu ${solid.value})`);
        }
      } finally { await close(); }
    });
  }

  // CA-31 : fil sans cadre (jetons en variables sur un conteneur) et saisie flottante.
  for (const variant of VARIANTS) {
    await section(`CA-31 Verre ${variant}`, async () => {
      const label = `CA-31 Verre ${variant}`;
      const chrome = verreSource(variant).material.chrome.backdrop.$value;
      const { page, close } = await openVerre(browser, { css: verreSheet(variant) });
      try {
        const T = '[data-qa="thread-floating"]'; const FOOT = `${T} .lc-message-thread__foot`; const LOG = `${T} .lc-message-thread__log`; const BOX = `${FOOT} .lc-message-composer__box`;
        const frame = await style(page, T, ['background-color', 'backdrop-filter', 'border-top-width', 'border-bottom-width', 'border-left-width', 'border-right-width', 'border-top-left-radius', 'border-bottom-right-radius']);
        check(frame !== null && alphaOf(frame['background-color']) === 0 && frame['backdrop-filter'] === 'none' && ['top', 'bottom', 'left', 'right'].every((k) => frame[`border-${k}-width`] === '0px') && frame['border-top-left-radius'] === '0px' && frame['border-bottom-right-radius'] === '0px', `${label} : le fil n'a ni fond, ni flou, ni bordure, ni rayon`, JSON.stringify(frame));
        const log = await style(page, LOG, ['background-color', 'backdrop-filter', 'border-top-width']);
        check(log !== null && alphaOf(log['background-color']) === 0 && log['backdrop-filter'] === 'none' && log['border-top-width'] === '0px', `${label} : le journal n'a ni fond, ni flou, ni bordure`, JSON.stringify(log));
        const foot = await style(page, FOOT, ['position', 'backdrop-filter', 'border-top-width', 'bottom']);
        check(foot !== null && foot.position === 'absolute' && foot['backdrop-filter'] === chrome && foot['border-top-width'] === '0px', `${label} : le pied est en position absolue, au flou des barres (${chrome}), sans filet`, JSON.stringify(foot));
        const box = await style(page, BOX, ['backdrop-filter', 'background-color']);
        const boxFill = await colorOf(page, '--lc-sys-material-content-fill');
        // Le fil lit son propre flou (`message-thread.backdrop`, ici `none`) pour les contenus qu'il porte : la boîte garde la teinte des contenus, le flou vient du pied (famille des barres, vérifié plus haut).
        check(box !== null && box['backdrop-filter'] === 'none' && box['background-color'] === boxFill, `${label} : la boîte dans le pied a la teinte des contenus (translucide), le flou du fil (none) ; le givre vient du pied`, `${JSON.stringify(box)} (attendu none et ${boxFill})`);
        const scroll = (mode) => page.evaluate(({ log, foot, mode }) => {
          const l = document.querySelector(log); const f = document.querySelector(foot);
          f.scrollIntoView({ block: 'end' });
          l.scrollTop = mode === 'end' ? l.scrollHeight : 0;
          const fr = f.getBoundingClientRect(); const messages = [...l.querySelectorAll('.lc-message-thread__message')].map((m) => m.getBoundingClientRect());
          return { overflow: l.scrollHeight > l.clientHeight, footTop: fr.top, lastBottom: Math.max(...messages.map((r) => r.bottom)), under: messages.some((r) => r.bottom > fr.top && r.top < fr.bottom), covers: f.contains(document.elementFromPoint(fr.left + fr.width / 2, fr.top + fr.height / 2)) };
        }, { log: LOG, foot: FOOT, mode });
        const end = await scroll('end'); await calm(page);
        const endAgain = await scroll('end');
        check(endAgain.overflow, `${label} précondition : le journal défile`, JSON.stringify(endAgain));
        check(endAgain.lastBottom <= endAgain.footTop + 0.5, `${label} : en fin de défilement, le bas du dernier message est au-dessus du haut du pied`, JSON.stringify({ end, endAgain }));
        const top = await scroll('top');
        check(top.under && top.covers, `${label} : pendant le défilement, un message passe sous le pied, qui le recouvre`, JSON.stringify(top));
        await setSurfaces(page, true);
        const full = await style(page, FOOT, ['backdrop-filter', 'background-color']);
        check(full !== null && full['backdrop-filter'] === 'none' && alphaOf(full['background-color']) === 1, `${label}, surfaces pleines : le pied flottant est plein, sans flou`, JSON.stringify(full));
        const solidBox = await style(page, BOX, ['backdrop-filter', 'background-color']);
        check(solidBox !== null && solidBox['backdrop-filter'] === 'none' && alphaOf(solidBox['background-color']) === 1, `${label}, surfaces pleines : la boîte dans le pied est pleine, sans flou`, JSON.stringify(solidBox));
      } finally { await close(); }
    });
  }

  // CA-29 : cartes de lc-data-table à 390 px sous « Verre ».
  await section('CA-29', async () => {
    const css = verreSheet('clair');
    const phone = await openVerre(browser, { css, viewport: PHONE });
    try {
      const { page } = phone;
      const display = await style(page, NAMES.row, ['display']);
      check(display !== null && display.display !== 'table-row', 'CA-29 précondition : à 390 px, une ligne de lc-data-table est une carte (elle n\'est plus une ligne de tableau)', JSON.stringify(display));
      const fill = await colorOf(page, '--lc-sys-material-content-fill');
      const solid = await colorOf(page, '--lc-sys-material-content-fill-solid');
      const read = () => page.evaluate(({ row, cell }) => ({ rows: [...document.querySelectorAll(row)].map((e) => getComputedStyle(e).backgroundColor), cells: [...document.querySelectorAll(cell)].map((e) => getComputedStyle(e).backgroundColor) }), { row: NAMES.row, cell: NAMES.cell });
      const glass = await read();
      check(glass.rows.length > 0 && glass.cells.length > 0 && alphaOf(fill) < 1, 'CA-29 précondition : des cartes et des cellules, teinte des contenus transparente', JSON.stringify({ rows: glass.rows.length, cells: glass.cells.length, fill }));
      check(glass.cells.length > 0 && glass.cells.every((c) => alphaOf(c) === 0), 'CA-29 : les cellules des cartes ont un fond transparent', [...new Set(glass.cells)].join(' ; '));
      check(glass.rows.length > 0 && glass.rows.every((c) => alphaOf(c) === 0), 'CA-29 : les lignes en cartes ont un fond transparent', [...new Set(glass.rows)].join(' ; '));
      const box = await style(page, NAMES.container, ['background-color', 'backdrop-filter']);
      check(box !== null && box['background-color'] === fill && box['backdrop-filter'] === verreSource('clair').material.content.backdrop.$value, 'CA-29 : le verre est celui du conteneur, d\'une seule teinte (flou et teinte des contenus)', `${JSON.stringify(box)} (attendu ${fill})`);
      await setSurfaces(page, true);
      const full = await read();
      const boxFull = await style(page, NAMES.container, ['background-color', 'backdrop-filter']);
      check(full.rows.every((c) => alphaOf(c) === 0) && boxFull?.['background-color'] === solid && boxFull?.['backdrop-filter'] === 'none', 'CA-29, surfaces pleines : le conteneur des cartes a le fond -solid, sans flou', `${JSON.stringify(boxFull)} (attendu ${solid})`);
    } finally { await phone.close(); }
    const desktop = await openVerre(browser, { css });
    try {
      const solid = await colorOf(desktop.page, '--lc-sys-material-content-fill-solid');
      const cells = await desktop.page.evaluate(() => [...document.querySelectorAll('[data-qa="data-table"] tbody td')].map((e) => getComputedStyle(e).backgroundColor));
      check(cells.length > 0 && cells.every((c) => c === solid), 'CA-29 : à 1280 px, les cellules du tableau de données restent au fond -solid (CA-24)', `${[...new Set(cells)].join(' ; ')} (attendu ${solid})`);
    } finally { await desktop.close(); }
  });

  // CA-30 : contour des couches, barre de page et en-tête réglés par le thème seul ; sans ces jetons, rien ne change.
  const LAYERS = ['dialogue', 'menu', 'feuille'].map((name) => INVENTORY.find((e) => e.name === name));
  const EDGE = 'rgb(11, 22, 33)';
  const HEADER = { bg: 'rgb(10, 20, 30)', color: 'rgb(240, 250, 240)' };
  const BAR = { bg: 'rgb(40, 50, 60)', color: 'rgb(250, 240, 230)' };
  const borders = (page, selector) => page.evaluate((s) => { const c = getComputedStyle(document.querySelector(s)); return ['top', 'right', 'bottom', 'left'].filter((k) => parseFloat(c.getPropertyValue(`border-${k}-width`)) > 0).map((k) => c.getPropertyValue(`border-${k}-color`)); }, selector);
  const survey = async (css) => {
    const out = {};
    const desktop = await openVerre(browser, { css });
    try {
      out.header = await style(desktop.page, '.lc-shell__header', ['background-color', 'color']);
      for (const layer of LAYERS) { await reveal(desktop.page, layer); out[layer.name] = await borders(desktop.page, layer.candidates[0]); await closeEntry(layer, desktop.page); }
    } finally { await desktop.close(); }
    const cadre = await openVerre(browser, { css, story: CADRE });
    try {
      out.pageBar = await style(cadre.page, '.lc-shell__page-bar', ['background-color', 'color']);
      out.headerInCadre = await style(cadre.page, '.lc-shell__header', ['background-color', 'color']);
    } finally { await cadre.close(); }
    return out;
  };
  await section('CA-30 jetons réglés', async () => {
    const set = {
      [NAMES.edgeBorder('layer')]: EDGE, [NAMES.pageBarBackground]: BAR.bg, [NAMES.pageBarColor]: BAR.color, [NAMES.headerBackground]: HEADER.bg, [NAMES.headerColor]: HEADER.color,
    };
    const got = await survey(themed(set, []));
    for (const layer of LAYERS) check(got[layer.name].length > 0 && got[layer.name].every((c) => c === EDGE), `CA-30 : le contour de ${layer.name} a la couleur de ${NAMES.edgeBorder('layer')}`, `${got[layer.name].join(' ; ')} (attendu ${EDGE})`);
    for (const [where, e] of [['page', got.header], ['cadre', got.headerInCadre]]) check(e?.['background-color'] === HEADER.bg && e?.color === HEADER.color, `CA-30 : l'en-tête (${where}) a ${NAMES.headerBackground} et ${NAMES.headerColor}`, JSON.stringify(e));
    check(got.pageBar?.['background-color'] === BAR.bg && got.pageBar?.color === BAR.color, `CA-30 : la barre de page a ${NAMES.pageBarBackground} et ${NAMES.pageBarColor}, distincts de ceux de l'en-tête`, JSON.stringify(got.pageBar));
  });
  await section('CA-30 sans ces jetons', async () => {
    const without = await survey(DEFAULT);
    const empty = await survey(themed({}, []));
    check(Object.keys(without).length === 6 && Object.values(without).every(Boolean), 'CA-30 précondition : tous les relevés existent sans thème', JSON.stringify(without));
    check(JSON.stringify(without) === JSON.stringify(empty), 'CA-30 : un thème sans ces jetons ne change aucune valeur calculée (contours, en-tête, barre de page)', JSON.stringify([without, empty]));
  });
}
