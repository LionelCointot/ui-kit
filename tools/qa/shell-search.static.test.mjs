// `lc-shell-search` (spec 2026-12-effets-et-decor, T12) : le champ se dévoile sans déformer son texte, et le reste de la barre s'efface.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '../..');
const read = (file) => readFileSync(join(root, file), 'utf8');
const css = read('packages/angular/layout/src/app-shell/shell-search.component.css');
const global = read('packages/angular/styles/ui-angular.css');

test('le champ s\'élargit par clip-path et opacity, jamais par transform (le texte ne s\'écrase pas)', () => {
  assert.match(css, /clip-path:\s*(?:var\(--_float-none, )?inset\(/);
  for (const [, selector] of css.matchAll(/([^{};]*)\{[^{}]*\bscale:/g)) assert.match(selector, /__cross/, selector); // seule la croix d'un thème sans plaque grossit, jamais un texte
  assert.doesNotMatch(css, /transform:\s*(?!var)/);
});

test('le mode replié n\'existe que sous la borne canonique de 768 px', () => {
  assert.match(css, /@media \(max-width: 767\.98px\)/);
  assert.doesNotMatch(css, /47\.99em/);
});

test('le reste de la barre s\'efface quand une recherche est ouverte (visibility, pointer-events : hors clavier et toucher)', () => {
  assert.match(global, /\.lc-shell__header:has\(\.lc-shell-search--open\)[\s\S]*?visibility:\s*hidden[\s\S]*?pointer-events:\s*none/);
});

test('aucune durée ni courbe en dur : celles du kit', () => {
  assert.doesNotMatch(css, /\bease|cubic-bezier|[1-9]\d*m?s\s/);
  assert.match(css, /var\(--lc-sys-duration-enter\)/);
});

test('la règle de transition de l\'en-tête exige un `lc-shell-search` dans la barre (téléphone sans recherche : transitions des boutons intactes)', () => {
  const rules = [...global.matchAll(/([^{}]*)\{\s*transition:[^}]*\}/g)].map((m) => m[1]).filter((selector) => /lc-shell__header/.test(selector) && !/\.lc-avatar\)\)::(before|after)/.test(selector)); // couches d'appui de l'avatar : des pseudo-éléments à lui
  assert.ok(rules.length >= 1);
  for (const selector of rules) assert.match(selector, /:has\(\.lc-shell-search\)|:has\(\.lc-shell-search--open\)/, selector);
  assert.doesNotMatch(global, /(^|\n)\s*\.lc-shell__header > button,/);
});

test('la liste des transitions d\'un bouton est écrite une fois (`--lc-button-transition`) et relue ailleurs', () => {
  const button = read('packages/angular/src/lib/button/button.component.css');
  assert.match(button, /--lc-button-transition:/);
  assert.match(global, /var\(--lc-button-transition/);
  assert.match(css, /var\(--lc-button-transition\)/);
  assert.doesNotMatch(global + css, /--lc-button-press-duration/);
});

test('API réduite à `open` et `collapse` : ni `label` ni `cancel`, libellés du kit', () => {
  const ts = read('packages/angular/layout/src/app-shell/shell-search.component.ts');
  assert.deepEqual(ts.match(/\w+(?= = input(\.required)?[<(])/g), ['collapse']);
  assert.match(ts, /labels\.search/);
  assert.match(ts, /labels\.cancel/);
});
