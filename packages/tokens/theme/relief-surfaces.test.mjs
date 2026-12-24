// Thème en relief (spec docs/specs/2026-12-theme-relief-surfaces.md) : jetons, refus de `none`, liste réglable, replis à plat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { checkContrast, contrastRatio, fromDtcg, renderThemeCss, resolveTheme, themeContrastIssues, validateTheme } from './index.js';
import { fillSolid } from './material.js';

const theme = (overrides) => ({ name: 'essai', extends: 'default', overrides });
const css = (overrides) => renderThemeCss(theme(overrides));
const valid = (overrides) => validateTheme(theme(overrides)).valid;
const SHADOW = 'inset 3px 3px 7px rgba(92, 84, 68, 0.3)';
const GRADIENT = 'linear-gradient(145deg, rgba(255, 255, 255, 0.4), rgba(92, 84, 68, 0.07))';

/** Thème d'exemple → `{ définition }` que lit le cœur de thème. */
const example = async (file, base) => ({ ...fromDtcg(JSON.parse(await readFile(new URL(`../test-fixtures/${file}.tokens.json`, import.meta.url), 'utf8')), { name: 'essai', extends: base }), name: 'essai', extends: base });

test('CA-3 : les jetons sys.relief.* acceptent une valeur et refusent `none`', () => {
  for (const [name, value] of [['raised', SHADOW], ['pressed', SHADOW], ['face', GRADIENT], ['pressed-tint', GRADIENT], ['groove', 'rgba(255, 255, 255, 0.9)'], ['raised-edge', 'rgba(255, 255, 255, 0.35)'], ['pressed-edge', 'rgba(0, 0, 0, 0)'],
    ['solid-face', GRADIENT], ['solid-raised', SHADOW], ['solid-pressed', SHADOW], ['solid-pressed-face', GRADIENT]]) {
    assert.equal(valid({ [`relief.${name}`]: value }), true, name);
    assert.equal(valid({ [`relief.${name}`]: 'none' }), false, `${name} : none`);
  }
});

test('les jetons de composant du relief sont réglables', () => {
  assert.equal(valid({
    'badge.shadow': '2px 2px 5px rgba(0, 0, 0, 0.3)', 'table.shadow': 'none', 'table.line-color': '#eae8e3', 'data-table.funnel-shadow': 'none', 'table.header-background': '#eae8e3',
    'nav-item.indicator-shadow': 'inset 3px 0 0 #34506a', 'segmented-control.pill-bg': '#34506a', 'segmented-control.pill-fg': '#ffffff',
    'segmented-control.selected-outline': '#7b7972', 'data-table.card-shadow': SHADOW, 'data-table.card-gap': '16px',
    'data-table.card-radius': '16px', 'data-table.card-line-color': 'rgba(0, 0, 0, 0)', 'data-table.card-background': '#eae8e3',
    'data-table.card-frame-shadow': 'none', 'data-table.card-frame-background': 'rgba(0, 0, 0, 0)', 'data-table.card-frame-line-color': 'rgba(0, 0, 0, 0)', 'combobox.option-active-ring': '#256abf',
    'data-table.chip-background': '#eae8e3', 'toggletip.shadow': SHADOW, 'sheet.shadow': SHADOW, 'select.shadow': SHADOW,
  }), true);
});

test('l\'en-tête a son propre enfoncement, sans `none`', () => {
  assert.equal(valid({ 'shell.header-relief-pressed': SHADOW }), true);
  assert.equal(valid({ 'shell.header-relief-pressed': 'none' }), false);
});

test('la liste déroulante a son ombre, sans `none` : elle entre dans une liste avec l\'anneau d\'erreur', () => {
  assert.equal(valid({ 'select.shadow': 'none' }), false);
});

const FIELD = 'inset 5px 5px 10px rgba(0, 0, 0, 0.8), inset -2px -2px 5px rgba(255, 255, 255, 0.14)';

test('champs : ombre et fond propres, sans `none` ; un fond réglé s\'arrête au bord intérieur, sinon il dépasse sous un trait transparent', () => {
  assert.equal(valid({ 'input.shadow': FIELD, 'input.background': '#171b1f', 'message-composer.background': '#171b1f' }), true);
  assert.equal(valid({ 'input.shadow': 'none' }), false);
  for (const overrides of [{ 'input.shadow': FIELD }, { 'input.background': '#171b1f' }]) assert.match(css(overrides), /--lc-input-background-clip: padding-box;/);
  assert.doesNotMatch(css({ 'relief.pressed': SHADOW, 'relief.pressed-edge': 'rgba(0, 0, 0, 0)' }), /--lc-input-(?:background|shadow)/, 'jetons absents : rien ne change');
});

test('champs : à plat, ils retrouvent le fond, le bord et l\'absence de creux du kit', () => {
  const sheet = css({ 'relief.pressed': SHADOW, 'input.shadow': FIELD, 'input.background': '#171b1f', 'message-composer.background': '#171b1f' });
  const flat = sheet.slice(sheet.indexOf('@media (prefers-contrast: more), (forced-colors: active), print'));
  for (const name of ['input-shadow', 'input-background-clip']) assert.ok(flat.includes(`--lc-${name}: initial;`), name);
  for (const name of ['input-background', 'message-composer-background']) assert.ok(flat.includes(`--lc-${name}: var(--lc-sys-color-surface-raised);`), name);
});

test('thème d\'exemple sombre : champs nettement creusés, textes lisibles sur leur fond ; le clair ne change pas', async () => {
  const dark = (await example('relief-sombre', 'dark')).overrides;
  assert.equal(dark['input.shadow'], FIELD);
  assert.equal(dark['message-composer.shadow'], FIELD);
  assert.equal(dark['input.background'], '#171b1f');
  assert.equal(dark['message-composer.background'], '#171b1f');
  const light = (await example('relief-clair', 'default')).overrides;
  assert.deepEqual(Object.keys(light).filter((path) => path.startsWith('input.') || path === 'message-composer.background'), []);
  const values = resolveTheme(await example('relief-sombre', 'dark'));
  for (const [name, minimum] of [['on-surface', 4.5], ['on-surface-muted', 4.5], ['on-surface-subtle', 4.5], ['error', 3], ['focus-ring', 3]]) {
    const ratio = contrastRatio(values[`--lc-sys-color-${name}`], '#171b1f');
    assert.ok(ratio >= minimum, `${name} : ${ratio}`);
  }
});

const REPORTED = { 'raised-edge': ['calendar-title-border', 'table-line-color'], 'pressed-edge': ['input-border', 'message-composer-border-color'] };

test('bords par rôle : reportés sur les jetons que le kit déclare toujours, un rôle à la fois, trait franc quand le rôle se retire', () => {
  for (const [role, variables] of Object.entries(REPORTED)) {
    const css = renderThemeCss(theme({ [`relief.${role}`]: '#123456' }));
    for (const name of variables) assert.ok(css.includes(`--lc-${name}: var(--lc-sys-relief-${role}, var(--lc-sys-color-border-strong));`), name);
    for (const name of Object.values(REPORTED).flat().filter((other) => !variables.includes(other))) assert.doesNotMatch(css, new RegExp(`--lc-${name}:`), `${role} : ${name}`);
  }
  assert.doesNotMatch(renderThemeCss(theme({ 'relief.raised': SHADOW, 'relief.pressed': SHADOW })), /relief-\w+-edge:(?! initial)|--lc-(?:input-border|calendar-title-border|table-line-color|message-composer-border-color):/, 'sans bord réglé, aucun composant ne change de trait');
});

test('un jeton de bord posé par le thème gagne sur le rôle', () => {
  const css = renderThemeCss(theme({ 'relief.raised-edge': '#123456', 'relief.pressed-edge': '#123456', 'table.line-color': '#abcdef', 'message-composer.border-color': '#fedcba' }));
  assert.match(css, /--lc-table-line-color: #abcdef;/);
  assert.match(css, /--lc-message-composer-border-color: #fedcba;/);
  assert.doesNotMatch(css, /--lc-(?:table-line-color|message-composer-border-color): var\(--lc-sys-relief/);
});

test('ce qui flotte : le trait fin du thème redevient franc à plat, sous un thème en relief seulement', () => {
  const edge = { 'material.layer.edge-border': '#7e7c78' };
  assert.match(renderThemeCss(theme({ ...edge, 'relief.raised': SHADOW })), /--lc-sys-material-layer-edge-border: var\(--lc-sys-color-border-strong\);/);
  assert.doesNotMatch(renderThemeCss(theme(edge)), /edge-border: var/);
});

test('pill-shadow est un seul drop-shadow : ni inset, ni étalement, ni liste, ni none', () => {
  assert.equal(valid({ 'segmented-control.pill-shadow': '2px 3px 4px rgba(92, 84, 68, 0.3)' }), true);
  for (const value of ['inset 0 1px 2px #000000', '0 1px 2px 3px #000000', '0 1px 2px #000000, 0 2px 4px #000000', 'none']) {
    assert.equal(valid({ 'segmented-control.pill-shadow': value }), false, value);
  }
});

test('CA-7 : un thème qui règle un sys.relief.* reçoit son bloc à plat', () => {
  const components = {
    'badge.shadow': SHADOW, 'table.shadow': SHADOW, 'data-table.funnel-shadow': SHADOW, 'data-table.card-shadow': SHADOW, 'data-table.card-line-color': '#000000',
    'data-table.card-background': '#eae8e3', 'data-table.card-frame-shadow': 'none', 'data-table.card-frame-background': 'rgba(0, 0, 0, 0)',
    'data-table.card-frame-line-color': 'rgba(0, 0, 0, 0)', 'message-composer.shadow': SHADOW, 'select.shadow': SHADOW, 'segmented-control.pill-shadow': '2px 3px 4px rgba(0, 0, 0, 0.3)',
    'shell.header-relief-pressed': SHADOW, 'kpi-card.solid-shadow': SHADOW,
  };
  const css = renderThemeCss(theme({ 'relief.raised': SHADOW, 'shadow.1': SHADOW, 'nav-item.indicator-shadow': 'inset 3px 0 0 #34506a', 'table.line-color': '#eae8e3', ...components }));
  const flat = css.slice(css.indexOf('@media (prefers-contrast: more), (forced-colors: active), print'));
  for (const name of ['raised', 'pressed', 'face', 'pressed-tint', 'groove', 'raised-edge', 'pressed-edge', 'solid-face', 'solid-raised', 'solid-pressed', 'solid-pressed-face', 'solid-border-width', 'solid-pressed-opacity']) assert.match(flat, new RegExp(`--lc-sys-relief-${name}: initial;`));
  for (const path of Object.keys(components)) assert.match(flat, new RegExp(`--lc-${path.replaceAll('.', '-')}: initial;`), path);
  // Le trait de la rubrique choisie reste : seul l'enfoncement (`sys.relief.pressed`) se met à plat.
  assert.doesNotMatch(flat, /indicator-shadow/);
  assert.match(flat, /--lc-sys-shadow-1: 0 0 transparent;/);
  assert.match(flat, /--lc-sys-color-line: var\(--lc-sys-color-border-strong\);/);
  assert.match(flat, /--lc-table-line-color: var\(--lc-sys-color-border-strong\);/);
});

test('CA-7 : un composant non réglé par le thème n’est pas remis à zéro', () => {
  assert.doesNotMatch(renderThemeCss(theme({ 'relief.raised': SHADOW })), /--lc-table-/);
});

test('cartes du tableau : un thème qui efface leur cadre en lève le rognage, les autres non', () => {
  for (const [name, value] of [['shadow', 'none'], ['background', 'rgba(0, 0, 0, 0)'], ['line-color', 'rgba(0, 0, 0, 0)']]) {
    assert.match(renderThemeCss(theme({ [`data-table.card-frame-${name}`]: value })), /--lc-data-table-card-frame-overflow: visible;/, name);
  }
  assert.doesNotMatch(renderThemeCss(theme({ 'relief.raised': SHADOW, 'data-table.card-shadow': SHADOW })), /card-frame/);
});

test('thèmes d\'exemple : pas de relief dans un relief, ombre sans contour, entonnoirs à plat, fond de carte gardé', async () => {
  for (const [file, base] of [['relief-clair', 'default'], ['relief-sombre', 'dark']]) {
    const { overrides } = await example(file, base);
    assert.equal(overrides['data-table.card-frame-shadow'], 'none', file);
    for (const name of ['background', 'line-color']) assert.equal(overrides[`data-table.card-frame-${name}`], 'rgba(0, 0, 0, 0)', `${file} : ${name}`);
    assert.equal(overrides['data-table.funnel-shadow'], 'none', file);
    assert.equal(overrides['table.line-color'], undefined, `${file} : le tableau a le bord de ce qui sort`);
    assert.equal(overrides['data-table.card-background'], overrides['color.surface-raised'], file);
  }
});

test('thème sombre d\'exemple : une arête claire en haut à gauche détache cartes et tableaux du fond', async () => {
  const { overrides } = await example('relief-sombre', 'dark');
  for (const path of ['shadow.1', 'shadow.2', 'table.shadow', 'data-table.card-shadow']) {
    // Décalage vers le haut et la gauche, sans flou : la lumière du thème, et 1 px net.
    const edge = /^-1px -1px 0 (rgba\([^)]+\)),/.exec(overrides[path]);
    assert.ok(edge, path);
    const ratio = contrastRatio(fillSolid(edge[1], overrides['color.background']), overrides['color.background']);
    assert.ok(ratio >= 1.4, `${path} : arête à ${ratio.toFixed(2)} du fond`);
  }
});

test('thèmes d\'exemple : ce qui sort a le filet des tuiles, ce qui est creux n\'a pas de trait, ce qui flotte a une ombre sombre et un trait fin', async () => {
  for (const [file, base] of [['relief-clair', 'default'], ['relief-sombre', 'dark']]) {
    const { overrides } = await example(file, base);
    assert.equal(overrides['relief.raised-edge'], overrides['color.line'], file);
    assert.equal(overrides['relief.pressed-edge'], 'rgba(0, 0, 0, 0)', file);
    assert.equal(overrides['data-table.chip-background'], overrides['color.surface-raised'], file);
    // Une seule couche, vers le bas à droite, sans lumière claire.
    for (const path of ['toggletip.shadow', 'shadow.3', 'shadow.4', 'sheet.shadow']) assert.match(overrides[path], /^[1-9]\d*px [1-9]\d*px \d+px rgba\((?:\d|[1-6]\d), (?:\d|[1-6]\d), (?:\d|[1-6]\d), [\d.]+\)$/, `${file} : ${path}`);
    assert.equal(overrides['sheet.shadow'], overrides['shadow.4'], `${file} : fenêtre sur fond assombri`);
    const ratio = contrastRatio(overrides['material.layer.edge-border'], overrides['color.surface-raised']);
    assert.ok(ratio >= 3, `${file} : trait fin à ${ratio.toFixed(2)} de la surface`);
  }
});

test('CA-1 : sans relief, ni variable ni bloc', () => {
  const css = renderThemeCss(theme({ 'color.primary': '#34506a' }));
  assert.doesNotMatch(css, /relief/);
  assert.doesNotMatch(css, /forced-colors/);
});

test('CA-10 : la face d\'une surface pleine est un voile, un arrêt plus opaque que 0,5 est refusé', () => {
  for (const name of ['solid-face', 'solid-pressed-face']) {
    assert.equal(valid({ [`relief.${name}`]: 'linear-gradient(135deg, rgba(255, 255, 255, 0.5), #00000080)' }), false, '#00000080 vaut un peu plus de 0,5');
    assert.equal(valid({ [`relief.${name}`]: 'linear-gradient(135deg, rgba(255, 255, 255, 0.5), #0000007f)' }), true);
    for (const stop of ['#3c5873', '#fff', 'rgb(60, 88, 115)', 'rgba(60, 88, 115, 0.6)']) assert.equal(valid({ [`relief.${name}`]: `linear-gradient(135deg, ${stop}, rgba(0, 0, 0, 0.1))` }), false, stop);
  }
  // La face des surfaces claires n'est pas bornée.
  assert.equal(valid({ 'relief.face': 'linear-gradient(135deg, #ffffff, #eeeeee)' }), true);
});

test('CA-12 : `solid-raised` retire la bordure du bouton plein, `solid-pressed` sa teinte d\'appui', () => {
  assert.match(css({ 'relief.solid-raised': SHADOW }), /--lc-sys-relief-solid-border-width: 0px;/);
  assert.match(css({ 'relief.solid-pressed': SHADOW }), /--lc-sys-relief-solid-pressed-opacity: 0;/);
  assert.doesNotMatch(css({ 'color.primary': '#34506a' }), /solid-/);
  const [main] = css({ 'relief.raised': SHADOW }).split('@media');
  assert.doesNotMatch(main, /solid-/);
});

test('CA-14 : un voile qui rend un texte illisible est refusé, au repos, au survol et à l\'appui', () => {
  const failing = (overrides) => themeContrastIssues(theme(overrides)).map(({ message }) => message).join('\n');
  assert.match(failing({ 'relief.solid-face': 'linear-gradient(135deg, rgba(255, 255, 255, 0.45), rgba(0, 0, 0, 0.1))' }), /on-primary.*solid-face/);
  assert.match(failing({ 'relief.solid-pressed-face': 'linear-gradient(135deg, rgba(0, 0, 0, 0.1), rgba(255, 255, 255, 0.45))' }), /on-primary.*solid-pressed-face à l'appui/);
  // Lisible au repos (4,84), pas sous la teinte de survol (4,17).
  assert.match(failing({ 'color.primary': '#6b6b6b', 'relief.solid-face': 'linear-gradient(135deg, rgba(255, 255, 255, 0.04), rgba(0, 0, 0, 0.1))' }), /on-primary.*solid-face au survol/);
});

test('CA-2 et CA-6 : les thèmes d\'exemple sont valides et lisibles, en clair et en sombre', async () => {
  for (const [file, base] of [['relief-clair', 'default'], ['relief-sombre', 'dark']]) {
    const definition = await example(file, base);
    assert.deepEqual(validateTheme(definition).errors, [], file);
    const resolved = resolveTheme(definition);
    assert.deepEqual(checkContrast(resolved).filter((pair) => !pair.pass), [], file);
    assert.deepEqual(themeContrastIssues(definition), [], file);
    for (const token of ['solid-face', 'solid-raised', 'solid-pressed', 'solid-pressed-face']) assert.ok(definition.overrides[`relief.${token}`], `${file} : ${token}`);
    assert.ok(definition.overrides['kpi-card.solid-shadow'], file);
    const color = (name) => resolved[`--lc-sys-color-${name}`];
    for (const ground of ['background', 'surface-sunken']) {
      for (const [name, min] of [['border-strong', 3], ['focus-ring', 3], ['primary', 3], ['error', 4.5], ['on-surface-subtle', 4.5]]) {
        const ratio = contrastRatio(color(name), color(ground));
        assert.ok(ratio >= min, `${file} : ${name} sur ${ground} = ${ratio.toFixed(2)}`);
      }
    }
  }
});

test('cadre flottant : ses jetons sont réglables, le relief de l\'en-tête refuse `none`', () => {
  assert.equal(valid({
    'shell.gap': '16px', 'shell.plate-radius': '20px', 'shell.plate-shadow': SHADOW, 'shell.header-plate-shadow': SHADOW, 'shell.header-fill-image': GRADIENT, 'shell.nav-width': '240px', 'shell.nav-collapsed-width': '60px',
    'shell.header-relief-raised': SHADOW, 'shell.header-relief-face': GRADIENT, 'shell.header-field-background': '#244059', 'shell.header-field-border': 'rgba(0, 0, 0, 0)',
    'nav-item.badge-background': '#e2dfd9', 'nav-item.indicator-bar': '#34506a', 'tabbar.active-background': '#dae3eb', 'tabbar.active-color': '#26394a', 'tabbar.indicator-shadow': SHADOW,
  }), true);
  for (const name of ['shell.header-relief-raised', 'shell.header-relief-face', 'nav-item.indicator-shadow']) assert.equal(valid({ [name]: 'none' }), false, name);
});

test('cadre flottant : ombres, dégradés et contour effacé de l\'en-tête reviennent à leur repli dans le bloc à plat ; l\'écart et la barre d\'accent restent', () => {
  const flatOf = { 'shell.plate-shadow': SHADOW, 'shell.header-plate-shadow': SHADOW, 'shell.header-fill-image': GRADIENT, 'shell.header-relief-raised': SHADOW, 'shell.header-relief-face': GRADIENT, 'shell.header-field-border': 'rgba(0, 0, 0, 0)', 'tabbar.indicator-shadow': SHADOW };
  const css = renderThemeCss(theme({ 'relief.raised': SHADOW, 'shell.gap': '16px', 'nav-item.indicator-bar': '#34506a', ...flatOf }));
  const flat = css.slice(css.indexOf('@media (prefers-contrast: more), (forced-colors: active), print'));
  for (const path of Object.keys(flatOf)) assert.match(flat, new RegExp(`--lc-${path.replaceAll('.', '-')}: initial;`), path);
  assert.doesNotMatch(flat, /--lc-shell-gap|indicator-bar/);
});

test('rubrique choisie : un thème en relief sans ombre propre reçoit une ombre neutre, sinon la liste avec `relief.pressed` serait invalide', () => {
  assert.match(renderThemeCss(theme({ 'relief.pressed': SHADOW })), /--lc-nav-item-indicator-shadow: 0 0 transparent;/);
  assert.doesNotMatch(renderThemeCss(theme({ 'relief.pressed': SHADOW, 'nav-item.indicator-shadow': SHADOW })), /indicator-shadow: 0 0 transparent/);
  assert.doesNotMatch(renderThemeCss(theme({ 'color.primary': '#34506a' })), /indicator-shadow/);
});

test('cadre flottant : dans les thèmes d\'exemple, l\'onglet et la rubrique choisis, la barre d\'accent et l\'avatar de l\'en-tête restent lisibles sans ombre', async () => {
  for (const [file, base] of [['relief-clair', 'default'], ['relief-sombre', 'dark']]) {
    const { overrides } = await example(file, base);
    for (const [front, back, min] of [['tabbar.active-color', 'tabbar.active-background', 4.5], ['nav-item.indicator-bar', 'tabbar.active-background', 3], ['shell.header-on-accent', 'shell.header-accent', 4.5]]) {
      const ratio = contrastRatio(overrides[front], overrides[back]);
      assert.ok(ratio >= min, `${file} : ${front} sur ${back} = ${ratio.toFixed(2)}`);
    }
  }
});

test('CA-43 : dans les thèmes d\'exemple, le compteur du menu a le fond de l\'étiquette neutre', async () => {
  for (const [file, base] of [['relief-clair', 'default'], ['relief-sombre', 'dark']]) {
    const { overrides } = await example(file, base);
    assert.equal(overrides['nav-item.badge-background'], overrides['badge.status-neutral-bg'] ?? overrides['color.surface-sunken'], file);
  }
});

test('CA-27 : petits contrôles, bascules émises avec leurs jetons et retirées dans les trois replis', () => {
  const css = renderThemeCss(theme({ 'relief.control-pressed': SHADOW, 'relief.control-raised': SHADOW, 'relief.control-solid-pressed': SHADOW, 'relief.control-edge': '#7e7c78' }));
  const flat = css.slice(css.indexOf('@media (prefers-contrast: more), (forced-colors: active), print'));
  for (const name of ['lc-control-drawn', 'lc-control-hollow']) {
    assert.ok(css.includes(`--${name}: ;`), `${name} déclarée, vide`);
    assert.ok(flat.includes(`--${name}: initial;`), `${name} retirée à plat`);
  }
  for (const name of ['control-pressed', 'control-raised', 'control-solid-pressed', 'control-edge']) assert.ok(flat.includes(`--lc-sys-relief-${name}: initial;`), name);
  for (const name of ['control-pressed', 'control-raised', 'control-solid-pressed']) assert.equal(valid({ [`relief.${name}`]: 'none' }), false, `${name} : none`);
});

test('CA-27 : le trait seul dessine la case à plat, sans creux ni le reste du relief ; sans lui, rien', () => {
  const css = renderThemeCss(theme({ 'relief.control-edge': '#5f6469' }));
  assert.match(css, /--lc-control-drawn: ;/);
  assert.doesNotMatch(css, /--lc-control-hollow|--lc-color-line|--lc-nav-item-indicator-shadow|--lc-sys-relief-raised/);
  assert.doesNotMatch(renderThemeCss(theme({ 'relief.raised': SHADOW, 'relief.pressed': SHADOW })), /--lc-control-/);
});

test('CA-39 : une étiquette creusée arrête son fond au bord intérieur ; ombre portée ou aucune : rien de plus ; à plat, tout revient', () => {
  const HOLLOW = 'inset 1px 1px 3px rgba(60, 50, 24, 0.34), inset -1px -1px 2px rgba(255, 255, 255, 0.75)';
  const sheet = css({ 'relief.pressed': SHADOW, 'badge.shadow': HOLLOW });
  const at = sheet.indexOf('@media (prefers-contrast: more), (forced-colors: active), print');
  assert.match(sheet.slice(0, at), /--lc-badge-background-clip: padding-box;/);
  for (const name of ['badge-shadow', 'badge-background-clip', 'badge-solid-shadow']) assert.ok(sheet.slice(at).includes(`--lc-${name}: initial;`), name);
  for (const overrides of [{ 'relief.pressed': SHADOW }, { 'badge.shadow': '2px 2px 5px rgba(0, 0, 0, 0.3)' }]) assert.doesNotMatch(css(overrides), /badge-(background-clip|solid-shadow)/);
  // Sur une couleur pleine, l'arête claire d'un creux de page ferait un halo : le creux des petits contrôles pleins, s'il est réglé.
  assert.doesNotMatch(sheet.slice(0, at), /badge-solid-shadow/);
  assert.match(css({ 'badge.shadow': HOLLOW, 'relief.pressed': SHADOW, 'relief.control-solid-pressed': SHADOW }), /--lc-badge-solid-shadow: var\(--lc-sys-relief-control-solid-pressed\);/);
});

test('CA-39 : les thèmes d’exemple creusent un peu les étiquettes ; le thème verre n’y touche pas', async () => {
  const read = async (file) => JSON.parse(await readFile(new URL(`../test-fixtures/${file}.tokens.json`, import.meta.url), 'utf8')).badge?.shadow?.$value;
  assert.equal(await read('relief-clair'), 'inset 1px 1px 3px rgba(60, 50, 24, 0.34), inset -1px -1px 2px rgba(255, 255, 255, 0.75)');
  assert.equal(await read('relief-sombre'), 'inset 1px 1px 3px rgba(0, 0, 0, 0.6), inset -1px -1px 2px rgba(255, 255, 255, 0.1)');
  for (const file of ['verre-clair', 'verre-sombre']) assert.equal(await read(file), undefined);
});

test('CA-45 : les cinq jetons des icônes sont facultatifs, écrits tels quels et retirés à plat, même sans autre relief', async () => {
  const ICON = { 'icon.light': 'rgba(255, 255, 255, 0.95)', 'icon.shade': '#3c3218', 'icon.solid-light': 'rgba(255, 255, 255, 0.22)', 'icon.solid-shade': 'rgba(0, 0, 0, 0.45)', 'icon.stroke-width': '2.5px' };
  assert.equal(valid(ICON), true);
  assert.equal(valid({ 'icon.light': 'none' }), false);
  assert.equal(valid({ 'icon.stroke-width': 'thick' }), false);
  const sheet = css(ICON), at = sheet.indexOf('@media (prefers-contrast: more), (forced-colors: active), print');
  for (const [path, value] of Object.entries(ICON)) {
    const name = `--lc-${path.replaceAll('.', '-')}`;
    assert.ok(sheet.slice(0, at).includes(`${name}: ${value};`), path);
    assert.ok(sheet.slice(at).includes(`${name}: initial;`), `${path} à plat`);
  }
  assert.doesNotMatch(css({ 'relief.raised': SHADOW }), /--lc-icon-/);
  for (const [file, set] of [['relief-clair', true], ['relief-sombre', true], ['verre-clair', false], ['verre-sombre', false]]) {
    const { icon } = JSON.parse(await readFile(new URL(`../test-fixtures/${file}.tokens.json`, import.meta.url), 'utf8'));
    assert.equal(Object.keys(icon ?? {}).length, set ? 5 : 0, file);
  }
});

test('CA-50 : `shell.header-fade` au-dessus de 0 déclare l\'interrupteur vide de l\'en-tête sans plaque, qui reste à plat ; à 0 ou absent, rien', () => {
  const css = renderThemeCss(theme({ 'relief.raised': SHADOW, 'shell.header-fade': '16px' }));
  assert.match(css, /--lc-shell-header-fade: 16px;/);
  assert.match(css, /--lc-shell-header-floating: ;/);
  assert.doesNotMatch(css, /--lc-shell-header-floating: initial/);
  for (const overrides of [{ 'relief.raised': SHADOW }, { 'relief.raised': SHADOW, 'shell.header-fade': '0px' }]) assert.doesNotMatch(renderThemeCss(theme(overrides)), /header-floating/);
});

test('CA-50 : les thèmes Relief d\'exemple n\'ont ni plaque ni couleur d\'en-tête, et leur avatar prend la couleur primaire', async () => {
  for (const [file, base] of [['relief-clair', 'default'], ['relief-sombre', 'dark']]) {
    const { overrides } = await example(file, base);
    assert.deepEqual(Object.keys(overrides).filter((path) => path.startsWith('shell.header-')), ['shell.header-fade', 'shell.header-accent', 'shell.header-on-accent'], file);
    assert.equal(overrides['shell.header-accent'], overrides['color.primary'], file);
  }
});
