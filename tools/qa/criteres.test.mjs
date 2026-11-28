// Extracteur des critères (tools/qa/criteres.mjs) : ordre des arguments, gabarits, chaînes et commentaires piégeux, liste figée à jour.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collect, extract } from './criteres.mjs';

test('étiquette en 2e argument (ok, label) ou en 1er (name, ok), selon la définition', () => {
  assert.deepEqual(extract("const check = (ok, label) => 0;\ncheck(a === 1, 'CA-1 un');"), { fixes: ['CA-1 un'], dynamiques: [] });
  assert.deepEqual(extract("const check = (name, ok) => 0;\ncheck('CA-2 deux', f(a, b));"), { fixes: ['CA-2 deux'], dynamiques: [] });
});
test('gabarits normalisés, expressions marquées, doublons fusionnés', () => {
  const r = extract("const check = (ok, label) => 0;\ncheck(1, `CA-3 ${id} à ${w.x({a:1})} px`); check(1, `CA-3 ${id2} à ${w} px`); check(1, lab); check(1, 'x'); check(1, 'x');");
  assert.deepEqual(r.fixes, ['x']);
  assert.deepEqual(r.dynamiques, ['<expr> lab', 'CA-3 ${…} à ${…} px']);
});
test('chaînes, commentaires et regex contenant check( ou des guillemets sont ignorés', () => {
  const r = extract("const check = (ok, label) => 0;\n// check(1, 'non')\nconst s = \"check(1, 'non')\"; const re = /check\\(1, 'non'\\)'/; /* check(1,'non') */ check(1, 'oui, (avec virgule)');");
  assert.deepEqual(r.fixes, ['oui, (avec virgule)']);
});
test('ligne OK / KO écrite en direct', () => {
  assert.deepEqual(extract("console.log(`${ok ? 'OK ' : 'KO '} CA-6 ${id} à ${w} px`);").dynamiques, ['CA-6 ${…} à ${…} px']);
  assert.deepEqual(extract("console.log(`${ok ? 'OK ' : 'KO '} ${name}`);"), { fixes: [], dynamiques: [] });
});
test('criteres.json est à jour', () => {
  assert.deepEqual(JSON.parse(readFileSync(new URL('./criteres.json', import.meta.url), 'utf8')), collect());
});
