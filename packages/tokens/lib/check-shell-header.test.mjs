// Tests unitaires du mélange et de l'admission des jetons d'en-tête (le contrat de bout en bout est dans portee-couleurs.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { mixToward, validateThemeFile } from './check.mjs';

test('mixToward : interpolation sRGB vers le fond, arrondie au canal', () => {
  assert.equal(mixToward('#ffffff', '#000000', 15), '#d9d9d9'); // 255 × 0,85 = 216,75
  assert.equal(mixToward('#101828', '#101828', 15), '#101828');
  assert.equal(mixToward('rgba(0, 0, 0, 0.5)', '#ffffff', 15), null); // translucide : ignoré
});

test('validateThemeFile : couleur littérale admise, nom de couleur et référence refusés', async () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'lc-tokens-shell-'));
  try {
    const check = async (value) => {
      const file = path.join(directory, 't.tokens.json');
      writeFileSync(file, JSON.stringify({ shell: { 'header-accent': { $value: value, $type: 'color' } } }));
      return validateThemeFile('default', file);
    };
    assert.deepEqual(await check('#f59e0b'), []);
    assert.equal((await check('red')).length, 1);
    assert.equal((await check('{sys.color.primary}')).length, 1);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
