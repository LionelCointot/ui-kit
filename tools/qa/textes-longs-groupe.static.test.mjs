// Spec 2026-12-textes-longs-et-alignement, 5.5 (décision 10) : lc-data-table ne pose aucune directive lcTruncate (12 000 instances), seulement la classe lc-truncate sous un lcTruncateGroup.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';

const file = resolve(import.meta.dirname, '../../packages/angular/data/src/data-table/data-table.component.html');
const html = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');

test('CA-16 le gabarit de lc-data-table ne contient aucune directive lcTruncate', () => {
  assert.doesNotMatch(html, /\blcTruncate(?!Group)\b/, 'lcTruncate trouvé dans data-table.component.html');
});

test('CA-16 le tableau de lc-data-table porte lcTruncateGroup', () => {
  assert.match(html, /<table[^>]*\blcTruncateGroup\b/, 'lcTruncateGroup absent de la balise <table>');
});

test('CA-11 les textes des cellules de lc-data-table portent la classe lc-truncate', () => {
  assert.match(html, /class="[^"]*\blc-truncate\b/, 'aucune classe lc-truncate dans le gabarit');
});
