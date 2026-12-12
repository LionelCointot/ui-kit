// Défilement d'un texte coupé (docs/specs/2026-12-defilement-du-texte.md, CA-5, CA-6, CA-9) : jetons système et de composant, valeurs de base, validation d'un thème.
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BASE_VALUES, MOTION_SCHEMA } from './data.generated.js';
import { validateTheme } from './index.js';

const check = (overrides) => validateTheme({ name: 'x', extends: 'default', overrides }, { identity: false });
const PATHS = ['text-scroll.mode', 'text-scroll.speed', 'text-scroll.pause', 'page-header.title-scroll-mode', 'page-header.title-scroll-speed', 'page-header.title-scroll-pause', 'truncate.mode', 'truncate.speed', 'truncate.pause', 'truncate.trigger'];

describe('jetons de défilement du texte', () => {
  test('CA-9 : un thème peut régler chacun des dix jetons (le schéma les connaît)', () => {
    for (const path of PATHS) assert.ok(MOTION_SCHEMA.some((entry) => entry.path === path), `${path} absent du schéma`);
  });

  test('CA-6 : valeurs par défaut du thème de base : 40 px/s, 1,5 s, aller-retour', () => {
    assert.deepEqual([BASE_VALUES.default['text-scroll.speed'], BASE_VALUES.default['text-scroll.pause'], BASE_VALUES.default['text-scroll.mode']], ['40', '1500ms', 'back-and-forth']);
  });

  test('CA-9 : valeurs acceptées pour chaque type', () => {
    for (const path of PATHS) {
      const value = path.endsWith('mode') ? 'loop' : path.endsWith('trigger') ? 'visible' : path.endsWith('speed') ? '60' : '2s';
      assert.deepEqual(check({ [path]: value }), { valid: true, errors: [] }, `${path} = ${value}`);
    }
  });

  test('CA-12 : le déclencheur par défaut est auto ; auto, hover et visible sont acceptés', () => {
    assert.equal(JSON.parse(readFileSync(new URL('../src/components/motion.tokens.json', import.meta.url), 'utf8')).truncate.trigger.$value, 'auto');
    for (const value of ['auto', 'hover', 'visible']) assert.deepEqual(check({ 'truncate.trigger': value }), { valid: true, errors: [] });
  });

  test('CA-9 : un mode inconnu, une vitesse avec unité ou une pause en pixels sont refusés', () => {
    for (const [path, value] of [['truncate.mode', 'zigzag'], ['text-scroll.mode', ''], ['truncate.speed', '40px'], ['page-header.title-scroll-pause', '10px'], ['truncate.trigger', 'always'], ['truncate.trigger', '']]) {
      const { valid, errors } = check({ [path]: value });
      assert.equal(valid, false, `${path} = ${value} est accepté`);
      assert.deepEqual(errors.map((e) => [e.path, e.code]), [[path, 'invalid-value']]);
    }
  });
});
