// Thème en relief (spec docs/specs/2026-12-theme-relief-surfaces.md) : jetons, refus de `none`, liste réglable, replis à plat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { checkContrast, contrastRatio, fromDtcg, renderThemeCss, resolveTheme, validateTheme } from './index.js';

const theme = (overrides) => ({ name: 'essai', extends: 'default', overrides });
const valid = (overrides) => validateTheme(theme(overrides)).valid;
const SHADOW = 'inset 3px 3px 7px rgba(92, 84, 68, 0.3)';
const GRADIENT = 'linear-gradient(145deg, rgba(255, 255, 255, 0.4), rgba(92, 84, 68, 0.07))';

test('CA-3 : les jetons sys.relief.* acceptent une valeur et refusent `none`', () => {
  for (const [name, value] of [['raised', SHADOW], ['pressed', SHADOW], ['face', GRADIENT], ['pressed-tint', GRADIENT], ['groove', 'rgba(255, 255, 255, 0.9)']]) {
    assert.equal(valid({ [`relief.${name}`]: value }), true, name);
    assert.equal(valid({ [`relief.${name}`]: 'none' }), false, `${name} : none`);
  }
});

test('les jetons de composant du relief sont réglables', () => {
  assert.equal(valid({
    'badge.shadow': '2px 2px 5px rgba(0, 0, 0, 0.3)', 'table.shadow': 'none', 'table.header-background': '#eae8e3',
    'nav-item.indicator-shadow': 'inset 3px 0 0 #34506a', 'segmented-control.pill-bg': '#34506a', 'segmented-control.pill-fg': '#ffffff',
    'segmented-control.selected-outline': '#7b7972', 'data-table.card-shadow': SHADOW, 'data-table.card-gap': '16px',
    'data-table.card-radius': '16px', 'data-table.card-line-color': 'rgba(0, 0, 0, 0)', 'combobox.option-active-ring': '#256abf',
  }), true);
});

test('l\'en-tête a son propre enfoncement, sans `none`', () => {
  assert.equal(valid({ 'shell.header-relief-pressed': SHADOW }), true);
  assert.equal(valid({ 'shell.header-relief-pressed': 'none' }), false);
});

test('pill-shadow est un seul drop-shadow : ni inset, ni étalement, ni liste, ni none', () => {
  assert.equal(valid({ 'segmented-control.pill-shadow': '2px 3px 4px rgba(92, 84, 68, 0.3)' }), true);
  for (const value of ['inset 0 1px 2px #000000', '0 1px 2px 3px #000000', '0 1px 2px #000000, 0 2px 4px #000000', 'none']) {
    assert.equal(valid({ 'segmented-control.pill-shadow': value }), false, value);
  }
});

test('CA-7 : un thème qui règle un sys.relief.* reçoit son bloc à plat', () => {
  const components = {
    'badge.shadow': SHADOW, 'table.shadow': SHADOW, 'data-table.card-shadow': SHADOW, 'data-table.card-line-color': '#000000',
    'message-composer.shadow': SHADOW, 'segmented-control.pill-shadow': '2px 3px 4px rgba(0, 0, 0, 0.3)',
    'shell.header-relief-pressed': SHADOW,
  };
  const css = renderThemeCss(theme({ 'relief.raised': SHADOW, 'shadow.1': SHADOW, 'nav-item.indicator-shadow': 'inset 3px 0 0 #34506a', ...components }));
  const flat = css.slice(css.indexOf('@media (prefers-contrast: more), (forced-colors: active), print'));
  for (const name of ['raised', 'pressed', 'face', 'pressed-tint', 'groove']) assert.match(flat, new RegExp(`--lc-sys-relief-${name}: initial;`));
  for (const path of Object.keys(components)) assert.match(flat, new RegExp(`--lc-${path.replaceAll('.', '-')}: initial;`), path);
  // Le trait de la rubrique choisie reste : seul l'enfoncement (`sys.relief.pressed`) se met à plat.
  assert.doesNotMatch(flat, /indicator-shadow/);
  assert.match(flat, /--lc-sys-shadow-1: 0 0 transparent;/);
  assert.match(flat, /--lc-sys-color-line: var\(--lc-sys-color-border-strong\);/);
});

test('CA-7 : un composant non réglé par le thème n’est pas remis à zéro', () => {
  assert.doesNotMatch(renderThemeCss(theme({ 'relief.raised': SHADOW })), /--lc-table-shadow/);
});

test('CA-1 : sans relief, ni variable ni bloc', () => {
  const css = renderThemeCss(theme({ 'color.primary': '#34506a' }));
  assert.doesNotMatch(css, /relief/);
  assert.doesNotMatch(css, /forced-colors/);
});

/** Thème d'exemple → `{ définition }` que lit le cœur de thème. */
const example = async (file, base) => ({ ...fromDtcg(JSON.parse(await readFile(new URL(`../test-fixtures/${file}.tokens.json`, import.meta.url), 'utf8')), { name: 'essai', extends: base }), name: 'essai', extends: base });

test('CA-2 et CA-6 : les thèmes d\'exemple sont valides et lisibles, en clair et en sombre', async () => {
  for (const [file, base] of [['relief-clair', 'default'], ['relief-sombre', 'dark']]) {
    const definition = await example(file, base);
    assert.deepEqual(validateTheme(definition).errors, [], file);
    const resolved = resolveTheme(definition);
    assert.deepEqual(checkContrast(resolved).filter((pair) => !pair.pass), [], file);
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
    'nav-item.indicator-bar': '#34506a', 'tabbar.active-background': '#dae3eb', 'tabbar.active-color': '#26394a', 'tabbar.indicator-shadow': SHADOW,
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

test('cadre flottant : dans les thèmes d\'exemple, l\'onglet et la rubrique choisis, le champ de l\'en-tête et la barre d\'accent restent lisibles sans ombre', async () => {
  for (const [file, base] of [['relief-clair', 'default'], ['relief-sombre', 'dark']]) {
    const { overrides } = await example(file, base);
    for (const [front, back, min] of [['tabbar.active-color', 'tabbar.active-background', 4.5], ['nav-item.indicator-bar', 'tabbar.active-background', 3], ['shell.header-color', 'shell.header-field-background', 4.5]]) {
      const ratio = contrastRatio(overrides[front], overrides[back]);
      assert.ok(ratio >= min, `${file} : ${front} sur ${back} = ${ratio.toFixed(2)}`);
    }
  }
});
