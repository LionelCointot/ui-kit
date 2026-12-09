// docs/specs/2026-12-grille-d-espacement.md, T1 : CA-1 (échelle émise), CA-2 (rôles tight, default, section), CA-5 (thème hors grille refusé),
// et CA-3 (aucun écart hors échelle dans packages/angular) avec le même contrôle que `lc-tokens spacing`.
// CA-3 est « attendu en échec jusqu'à T2 » : le test est marqué `todo` (node:test), il compte les emplois restants, les écrit, et ne fait pas échouer la suite.
// T2 terminé : retirer l'option `todo` ci-dessous, CA-3 devient un vrai test.
import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { checkSpacingPaths } from '../../packages/tokens/lib/spacing.mjs';
import { resolvedTokens } from '../../packages/tokens/lib/tokens.mjs';
import { renderThemeCss, validateTheme } from '../../packages/tokens/theme/index.js';

const root = resolve(import.meta.dirname, '../..');
const SCALE = ['0', '4px', '8px', '16px', '24px', '32px', '48px', '64px'];
const REMOVED = ['3', '5', '10'];

for (const base of ['default', 'dark']) {
  test(`CA-1 : ref.space et sys.space n'émettent que l'échelle, sans les crans 3, 5 et 10 (${base})`, async () => {
    const tokens = await resolvedTokens(base);
    for (const family of ['ref', 'sys']) {
      const spaces = [...tokens].filter(([path]) => path.startsWith(`${family}.space.`));
      assert.ok(spaces.length >= 8, family);
      for (const [path, value] of spaces) assert.ok(SCALE.includes(String(value)), `${path} = ${value} hors échelle`);
      for (const step of REMOVED) assert.equal(tokens.has(`${family}.space.${step}`), false, `${family}.space.${step} existe encore`);
    }
  });

  test(`CA-2 : tight, default et section valent 8, 16 et 32 px (${base})`, async () => {
    const tokens = await resolvedTokens(base);
    assert.deepEqual(['tight', 'default', 'section'].map((role) => String(tokens.get(`sys.space.${role}`))), ['8px', '16px', '32px']);
  });
}

test('CA-2 : un thème qui règle un rôle change sa valeur', () => {
  const css = renderThemeCss({ name: 'espaces', extends: 'default', overrides: { 'space.tight': '4px', 'space.section': '48px' } });
  assert.match(css, /--lc-sys-space-tight:\s*4px/);
  assert.match(css, /--lc-sys-space-section:\s*48px/);
});

test('CA-5 : un thème dont un espacement n\'est pas multiple de 4 px est refusé', () => {
  const errors = (value) => validateTheme({ name: 'espaces', extends: 'default', overrides: { 'space.default': value } }).errors;
  for (const value of ['10px', '6px', '0.7rem']) assert.equal(errors(value)[0]?.code, 'off-grid', value);
  for (const value of ['0', '12px', '1.25rem']) assert.deepEqual(errors(value), [], value);
});

test('CA-3 : aucun écart hors échelle dans packages/angular (attendu en échec jusqu\'à T2)', { todo: 'T2 : composants du kit à passer sur l\'échelle' }, async (t) => {
  const { errors, files } = await checkSpacingPaths([join(root, 'packages/angular')]);
  const remaining = {};
  for (const line of errors) {
    const key = /--lc-sys-space-(\d+) n'existe pas/.exec(line)?.[1] ?? /\((\d+(?:\.\d+)?) px\) hors échelle/.exec(line)?.[1] ?? 'autre';
    const label = /n'existe pas/.test(line) ? `space-${key}` : `${key}px en dur`;
    remaining[label] = (remaining[label] ?? 0) + 1;
  }
  t.diagnostic(`CA-3 : ${errors.length} emploi(s) restant(s) dans ${files} fichiers, par cran : ${JSON.stringify(remaining)}`);
  assert.equal(errors.length, 0, `${errors.length} écart(s) hors échelle, le premier : ${errors[0]}`);
});
