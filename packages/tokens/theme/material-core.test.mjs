// T2 : cas du cœur de matière non couverts par material.test.mjs (chrome à deux teintes, sélecteur composé, refus).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
  const { lines } = materialCss({ 'material.chrome.header-fill': WHITE_60, 'material.chrome.bar-fill': WHITE_60, 'shell.header-background': '#ffffff' }, '#eef1f4', ':root');
  assert.ok(!lines.some((line) => line.startsWith('  --lc-shell-header-background')));
  assert.ok(lines.some((line) => line.startsWith('  --lc-shell-nav-background')));
});

test('liste de sélecteurs : chaque sélecteur reçoit l\'attribut, une virgule dans :is() ne coupe pas', () => {
  const { after } = materialCss({ 'material.layer.fill': WHITE_60 }, '#eef1f4', ':root, :is(a, b)[data-theme="x"]');
  assert.ok(after.includes(':root[data-lc-surfaces="solid"], :is(a, b)[data-theme="x"][data-lc-surfaces="solid"] {'));
});

test('un reflet d\'alpha 0 ne produit pas de couche', () => {
  assert.deepEqual(materialCss({ 'material.chrome.edge': 'rgba(255, 255, 255, 0)' }, '#eef1f4', ':root').lines, []);
});

test('fillSolid : fond transparent permis (source-over), opaque inchangé, alpha 0 des deux côtés', () => {
  assert.equal(fillSolid(WHITE_60, 'rgba(0, 0, 0, 0.5)'), 'rgba(191, 191, 191, 0.8)');
  assert.equal(fillSolid('rgba(255, 255, 255, 0.5)', 'rgba(0, 0, 0, 0)'), 'rgba(255, 255, 255, 0.5)');
  assert.equal(fillSolid(WHITE_60, '#000000'), 'rgb(153, 153, 153)');
  assert.equal(fillSolid('rgba(1, 2, 3, 0)', 'rgba(9, 9, 9, 0)'), 'rgba(0, 0, 0, 0)');
  assert.throws(() => fillSolid('rouge', '#000000'), /illisible/);
});

test('materialCss et la validation du kit acceptent un fond de page transparent', () => {
  const { lines, after } = materialCss({ 'material.layer.fill': WHITE_60 }, 'rgba(238, 240, 244, 0.5)', ':root');
  assert.ok(lines.includes('  --lc-sys-material-layer-fill-solid: rgba(251, 251, 252, 0.8);'));
  assert.match(after, /--lc-sys-material-layer-fill: rgba\(251, 251, 252, 0.8\);/);
});

test('parseRgba lit l\'alpha', () => {
  assert.deepEqual(parseRgba('#ffffff80').map((n, i) => (i === 3 ? Math.round(n * 100) : n)), [255, 255, 255, 50]);
  assert.equal(parseRgba('rgba(1, 2, 3, 2)'), null);
});

test('shell.header-background posé : pas de -solid pour la teinte de l\'en-tête (la portée mélangerait vers une couleur non peinte)', () => {
  const { lines, after } = materialCss({ 'material.chrome.header-fill': WHITE_60, 'material.chrome.bar-fill': WHITE_60, 'shell.header-background': '#ffffff' }, '#eef1f4', ':root');
  assert.ok(!lines.some((line) => line.includes('chrome-header-fill-solid')));
  assert.ok(lines.some((line) => line.includes('chrome-bar-fill-solid')));
  assert.match(after, /--lc-sys-material-chrome-header-fill: rgb\(/);
});

test('material.js ne nomme aucun jeton de composant de flou : il parcourt les jetons de type backdrop du schéma', () => {
  const source = readFileSync(new URL('./material.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.doesNotMatch(source, /(message-thread|message-composer)\.[a-z-]*backdrop/);
  assert.match(source, /type === 'backdrop'/);
  const { after } = materialCss({ 'message-thread.backdrop': 'blur(8px)' }, '#ffffff', ':root');
  assert.match(after, /--lc-message-thread-backdrop: none;/);
});
