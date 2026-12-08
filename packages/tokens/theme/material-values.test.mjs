// T1 de docs/specs/2026-12-effets-et-decor.md : analyseurs de valeurs (color, backdrop, gradient), refus des caractères et motifs dangereux.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { themeSchema } from './index.js';
import { isValidValue } from './values.js';

const ok = (type, value, bounds) => assert.equal(isValidValue(type, value, new Set(), bounds), true, value);
const ko = (type, value, bounds) => assert.equal(isValidValue(type, value, new Set(), bounds), false, JSON.stringify(value));

test('tout token backdrop du schéma a des bornes min et max (sinon aucun plafond)', () => {
  const backdrops = themeSchema.filter((entry) => entry.type === 'backdrop');
  assert.ok(backdrops.length > 0);
  for (const entry of backdrops) {
    assert.equal(typeof entry.min, 'object', entry.path);
    assert.equal(typeof entry.max, 'object', entry.path);
    assert.equal(typeof entry.max.blur, 'number', entry.path);
  }
});

test('alpha minimal d\'une couleur : 0,15 accepté, 0,149 refusé', () => {
  ok('color', 'rgba(0, 0, 0, 0.15)', { min: 0.15 });
  ko('color', 'rgba(0, 0, 0, 0.149)', { min: 0.15 });
});

test('backdrop : bornes du schéma', () => {
  const entry = themeSchema.find((e) => e.type === 'backdrop');
  ok('backdrop', 'blur(20px) saturate(1.5)', entry);
  ko('backdrop', 'blur(999px)', entry);
});

test('gradient : arrêt à 101 % refusé, double espace refusé, url( et fonction inconnue refusés', () => {
  ok('gradient', 'linear-gradient(90deg, #fff 0%, #000 100%)');
  ko('gradient', 'linear-gradient(90deg, #fff 0%, #000 101%)');
  ko('gradient', 'linear-gradient(90deg,  #fff 0%, #000 100%)');
  ko('gradient', 'linear-gradient(90deg, #fffurl(x) 0%, #000 100%)');
  ko('gradient', 'linear-gradient(90deg, evil(1) 0%, #000 100%)');
});

test('espaces exotiques refusés dans gradient, backdrop et color', () => {
  for (const space of [' ', ' ', '\v', '\n']) {
    ko('gradient', `linear-gradient(90deg,${space}#fff, #000)`);
    ko('gradient', `linear-gradient(90deg, rgba(0,${space}0, 0) 0%, #000 100%)`);
    ko('backdrop', `blur(4px)${space}saturate(1.5)`);
    ko('color', `rgba(0,${space}0, 0, 0.5)`);
  }
});

test('1 180 parenthèses ouvrantes : refus rapide', () => {
  const start = performance.now();
  ko('gradient', `linear-gradient(${'('.repeat(1180)}`);
  ko('backdrop', 'blur('.repeat(190));
  assert.ok(performance.now() - start < 200);
});
