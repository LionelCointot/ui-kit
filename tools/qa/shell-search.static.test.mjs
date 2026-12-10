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
  assert.match(css, /clip-path:\s*inset\(/);
  assert.doesNotMatch(css, /scale/);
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
