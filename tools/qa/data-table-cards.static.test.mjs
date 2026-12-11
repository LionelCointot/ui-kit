// `lc-data-table` en cartes (spec 2026-12-effets-et-decor, T12) : colonne `show: 'table'` masquée en cartes, `::before` vide d'une cellule `show: 'cards'` retiré.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const dir = join(resolve(import.meta.dirname, '../..'), 'packages/angular/data/src/data-table');
const css = readFileSync(join(dir, 'data-table.component.css'), 'utf8');
const phone = css.slice(css.indexOf('@media (max-width: 767.98px)'));

test('en cartes, une cellule `show` à `table` est masquée', () => {
  assert.match(phone, /td\.lc-data-table__table-only\s*\{\s*display:\s*none/);
});

test('en cartes, une cellule sans étiquette (titre, `show` à `cards`) n\'a pas de ::before', () => {
  assert.match(phone, /td\.lc-data-table__card-only::before[\s\S]*?content:\s*none/);
});
