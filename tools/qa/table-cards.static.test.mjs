// docs/specs/2026-12-cartes-repliables-dans-le-tableau.md, CA-47 (statique, section 9) : aucune couleur, taille ni durée en dur dans les feuilles des cartes de lc-table (le seuil 50rem de la requête de conteneur excepté),
// la requête porte le nom du conteneur, et la classe `lc-form-field__label` que la feuille globale vise existe toujours. `tools/qa/entrypoint-imports.test.mjs` couvre les imports entre points d'entrée.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '../..');
const read = (file) => readFileSync(join(root, 'packages/angular', file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
// Les feuilles des cartes de lc-table : table.component.css et, une fois les styles sortis, table-cards.css (absente = ignorée).
const sheet = (file) => (existsSync(join(root, 'packages/angular', file)) ? read(file) : '');
const sheets = { 'table.component.css': sheet('data/src/table/table.component.css'), 'table-cards.css': sheet('data/src/table/table-cards.css') };
const global = read('styles/ui-angular.css');

/** Fin du bloc dont l'accolade ouvrante est en i. */
const close = (s, i) => { let depth = 0; for (let j = i; j < s.length; j++) { if (s[j] === '{') depth++; else if (s[j] === '}' && --depth === 0) return j + 1; } return s.length; };
/** Les blocs `@container lc-table (...) { ... }` d'une feuille, préambule compris. */
const containers = (css) => { const out = []; for (const m of css.matchAll(/@container\s+lc-table\b[^{]*\{/g)) out.push(css.slice(m.index, close(css, m.index + m[0].length - 1))); return out; };
/** Les règles simples (sans bloc imbriqué) dont le sélecteur nomme lc-table, hors blocs @container déjà pris. */
const rules = (css) => [...css.matchAll(/([^{}@]*lc-table[^{}]*)\{([^{}]*)\}/g)].map((m) => m[0]);
const body = (chunk) => chunk.replace(/@(media|container)[^{]*/g, '');
const literals = (code) => [
  ...(code.match(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/gi) ?? []),
  ...(code.match(/(?<![\w.-])(?!0px\b|1px\b|44px\b)\d*\.?\d+(?:px|rem|em|ms|s)\b/g) ?? []),
];

/** Section 9 : la requête nomme le conteneur lc-table et son seul littéral est 50rem. */
const assertPrelude = (block) => {
  const prelude = block.slice(0, block.indexOf('{'));
  assert.match(prelude, /^@container\s+lc-table\b/, prelude);
  assert.match(prelude, /\b50rem\b/, prelude);
  assert.deepEqual(literals(prelude.replace(/\b50rem\b/g, '')), [], prelude);
};

test('CA-47 feuilles des cartes de lc-table : aucune couleur, taille ni durée en dur (0px, 1px et le repli 44px de la cible tactile exceptés)', () => {
  for (const [name, css] of Object.entries(sheets)) assert.deepEqual(literals(body(css)), [], name);
});

test('CA-47 feuilles des cartes de lc-table : chaque requête de conteneur porte le nom lc-table et le seuil 50rem, et il y en a au moins une', () => {
  const blocks = Object.values(sheets).flatMap(containers);
  assert.ok(blocks.length > 0, 'aucun @container lc-table dans table.component.css ni table-cards.css');
  for (const block of blocks) assertPrelude(block);
});

test('CA-47 ui-angular.css : les règles des cartes de lc-table (libellé masqué en tableau, contour d\'erreur) existent, sont dans une requête nommée lc-table, sans valeur en dur', () => {
  const blocks = containers(global);
  assert.ok(blocks.length > 0, 'aucun @container lc-table dans ui-angular.css : le libellé masqué en tableau et le contour d\'erreur n\'y sont pas');
  for (const block of blocks) assertPrelude(block);
  const all = [...blocks, ...rules(global)].join('\n');
  assert.match(all, /lc-form-field__label/, 'le libellé de lc-form-field n\'est pas masqué en tableau par la feuille globale');
  assert.match(all, /aria-invalid/, 'aucune règle :has([aria-invalid]) du contour d\'erreur');
  assert.deepEqual(literals([...blocks, ...rules(global)].map(body).join('\n')), []);
});

test('CA-47 la classe lc-form-field__label, que la feuille globale vise, est toujours définie par lc-form-field', () => {
  assert.match(readFileSync(join(root, 'packages/angular/forms/src/form-field/form-field.component.ts'), 'utf8'), /class="lc-form-field__label"/);
  assert.match(read('forms/src/form-field/form-field.component.css'), /\.lc-form-field__label\b/);
});
