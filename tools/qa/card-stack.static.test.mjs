// Statique de docs/specs/2026-12-pile-et-liste-triable.md §9 : une carte de pile n'a pas `lcReveal` (la pile est propriétaire de transform et opacity, ADR 0011).
// Lancer : node --test tools/qa/card-stack.static.test.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const angular = resolve(import.meta.dirname, '../../packages/angular');
const files = readdirSync(angular, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && /\.(ts|html)$/.test(f.name) && !/node_modules|dist/.test(f.parentPath))
  .map((f) => join(f.parentPath, f.name));

test('aucune balise ne porte à la fois lcCardStackItem et lcReveal', () => {
  const both = /<[^<>]*(lcCardStackItem[^<>]*\blcReveal|\blcReveal[^<>]*lcCardStackItem)/;
  assert.deepEqual(files.filter((f) => both.test(readFileSync(f, 'utf8'))), []);
});

test('la directive lcCardStackItem n\'a pas lcReveal parmi ses directives d\'hôte', () => {
  const source = readFileSync(join(angular, 'layout/src/card-stack/card-stack-item.directive.ts'), 'utf8');
  assert.doesNotMatch(source, /LcRevealDirective|hostDirectives/);
});

test('layout n\'exporte de card-stack.logic que restBlockSize', () => {
  const api = readFileSync(join(angular, 'layout/src/public-api.ts'), 'utf8');
  assert.match(api, /export \{ restBlockSize \} from '\.\/card-stack\/card-stack\.logic'/);
  assert.doesNotMatch(api, /export \*[^\n]*card-stack\.logic/);
});
