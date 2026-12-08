// T2 : cas du cœur de matière non couverts par material.test.mjs (chrome à deux teintes, sélecteur composé, refus).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fillSolid, materialCss } from './material.js';
import { parseRgba } from './contrast.js';

const WHITE_60 = 'rgba(255, 255, 255, 0.6)';

test('chrome à deux teintes : une seule transparente replie toute la famille, -solid pour elle seule', () => {
  const { lines, after } = materialCss({ 'material.chrome.header-fill': WHITE_60, 'material.chrome.bar-fill': '#ffffff' }, '#eef1f4', ':root');
  assert.ok(lines.includes('  --lc-sys-material-chrome-header-fill-solid: rgb(248, 249, 251);'));
  assert.ok(!lines.some((line) => line.includes('bar-fill-solid')));
  assert.match(after, /--lc-sys-material-chrome-header-fill: rgb\(248, 249, 251\);\n\s+--lc-sys-material-chrome-backdrop: none;/);
  assert.doesNotMatch(after, /chrome-bar-fill:/);
});

test('un jeton de composant posé par le thème gagne sur le report', () => {
  const { lines } = materialCss({ 'material.content.fill': WHITE_60, 'card.background': '#ffffff' }, '#eef1f4', ':root');
  assert.ok(!lines.some((line) => line.startsWith('  --lc-card-background')));
  assert.ok(lines.some((line) => line.startsWith('  --lc-kpi-card-background')));
});

test('liste de sélecteurs : chaque sélecteur reçoit l\'attribut, une virgule dans :is() ne coupe pas', () => {
  const { after } = materialCss({ 'material.layer.fill': WHITE_60 }, '#eef1f4', ':root, :is(a, b)[data-theme="x"]');
  assert.ok(after.includes(':root[data-lc-surfaces="solid"], :is(a, b)[data-theme="x"][data-lc-surfaces="solid"] {'));
});

test('un reflet d\'alpha 0 ne produit pas de couche', () => {
  assert.deepEqual(materialCss({ 'material.chrome.edge': 'rgba(255, 255, 255, 0)' }, '#eef1f4', ':root').lines, []);
});

test('fillSolid refuse un fond translucide ; parseRgba lit l\'alpha', () => {
  assert.throws(() => fillSolid(WHITE_60, WHITE_60), /fond opaque/);
  assert.deepEqual(parseRgba('#ffffff80').map((n, i) => (i === 3 ? Math.round(n * 100) : n)), [255, 255, 255, 50]);
  assert.equal(parseRgba('rgba(1, 2, 3, 2)'), null);
});
