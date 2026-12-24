// Thème en relief (spec docs/specs/2026-12-theme-relief-surfaces.md) : jetons, refus de `none`, liste réglable, replis à plat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderThemeCss, validateTheme } from './index.js';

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

test('pill-shadow est un seul drop-shadow : ni inset, ni étalement, ni liste, ni none', () => {
  assert.equal(valid({ 'segmented-control.pill-shadow': '2px 3px 4px rgba(92, 84, 68, 0.3)' }), true);
  for (const value of ['inset 0 1px 2px #000000', '0 1px 2px 3px #000000', '0 1px 2px #000000, 0 2px 4px #000000', 'none']) {
    assert.equal(valid({ 'segmented-control.pill-shadow': value }), false, value);
  }
});

test('CA-7 : un thème qui règle un sys.relief.* reçoit son bloc à plat', () => {
  const css = renderThemeCss(theme({ 'relief.raised': SHADOW, 'badge.shadow': SHADOW }));
  const flat = css.slice(css.indexOf('@media (prefers-contrast: more), (forced-colors: active), print'));
  for (const name of ['raised', 'pressed', 'face', 'pressed-tint', 'groove']) assert.match(flat, new RegExp(`--lc-sys-relief-${name}: initial;`));
  assert.match(flat, /--lc-badge-shadow: initial;/);
  assert.doesNotMatch(flat, /--lc-table-shadow/);
  assert.match(flat, /--lc-sys-color-line: var\(--lc-sys-color-border-strong\);/);
});

test('CA-1 : sans relief, ni variable ni bloc', () => {
  const css = renderThemeCss(theme({ 'color.primary': '#34506a' }));
  assert.doesNotMatch(css, /relief/);
  assert.doesNotMatch(css, /forced-colors/);
});
