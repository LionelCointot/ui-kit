// docs/specs/2026-12-carte-cliquable.md, CA-7 et CA-8 (statique), écrit avant le code : rouge tant que la directive n'est pas exportée par `layout`.
// Imports entre points d'entrée : `entrypoint-imports.test.mjs` couvre déjà `layout` ; catalogue : `npm run catalogue:check`.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '../..');
const layout = join(root, 'packages/angular/layout/src');
const uncomment = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

test('CA-7 layout exporte LcCardLinkDirective (sélecteur a[lcCardLink]) et lc-card projette l\'ancre', () => {
  const api = uncomment(readFileSync(join(layout, 'public-api.ts'), 'utf8'));
  assert.match(api, /card-link\.directive/, 'public-api.ts n\'exporte pas card-link.directive');
  const file = join(layout, 'card/card-link.directive.ts');
  assert.ok(existsSync(file), 'card/card-link.directive.ts n\'existe pas');
  assert.match(readFileSync(file, 'utf8'), /selector:\s*['"]a\[lcCardLink\]['"]/);
  assert.match(readFileSync(join(layout, 'card/card.component.ts'), 'utf8'), /select="a\[lcCardLink\]"/);
});

test('CA-7 la directive n\'importe aucun autre point d\'entrée', () => {
  const file = join(layout, 'card/card-link.directive.ts');
  assert.ok(existsSync(file), 'card/card-link.directive.ts n\'existe pas');
  assert.doesNotMatch(uncomment(readFileSync(file, 'utf8')), /@lionelcointot\/ui-angular\/[\w-]+/);
});

test('CA-8 card.stories.ts porte la story « Cartes cliquables » (export LinkedCards)', () => {
  const src = readFileSync(join(layout, 'stories/card.stories.ts'), 'utf8');
  assert.match(src, /export const LinkedCards\b/);
  assert.match(src, /name:\s*['"]Cartes cliquables['"]/);
});
