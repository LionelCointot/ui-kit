// Acceptation CA-13 (spec 2026-12-effets-et-decor, § 5.2 et § 10, tâche T1) : validation des types `backdrop` et `gradient` et des teintes de famille.
// Écrit à partir de la spec seule. Hypothèses :
// - chemins d'override = chemin du token sans le préfixe `sys.` (comme `color.primary`) : `material.content.backdrop`, `decor.background-image`.
// - `saturate(…)` et `brightness(…)` sans `blur(…)` devant ne sont pas dans la grammaire (§ 5.2 : `blur(Npx)` d'abord) : le sous-ensemble « saturate(1) » de la table s'écrit `blur(8px) saturate(1)`.
// - « au build » = `lc-tokens check` / `build` sur un fichier DTCG temporaire (code de sortie, messages) ; « à l'exécution » = `validateTheme`.
// - « le schéma porte les bornes » = l'entrée du token dans `themeSchema` et dans `THEME_SCHEMA` (data.generated.js) a une clé `min` (teintes) ou `min` et `max` (backdrop).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { themeSchema, validateTheme } from './index.js';
import { THEME_SCHEMA } from './data.generated.js';

const CLI = path.join(import.meta.dirname, '..', 'bin', 'lc-tokens.mjs');
const FAMILIES = ['chrome', 'content', 'layer'];
const BACKDROPS = FAMILIES.map((f) => `material.${f}.backdrop`);
const GRADIENTS = [...FAMILIES.map((f) => `material.${f}.fill-image`), 'material.action.fill-image', 'decor.background-image'];
const TINTS = ['material.chrome.header-fill', 'material.chrome.bar-fill', 'material.content.fill', 'material.layer.fill'];
const GRADIENT_MAX_LENGTH = 1200;

const errorsOf = (tokenPath, value) => validateTheme({ name: 'abus', extends: 'default', overrides: { [tokenPath]: value } }).errors;

// --- La table de CA-13, une ligne par entrée. Une ligne d'un type est essayée sur tous les tokens de ce type.
const W = '#ffffff';
const K = '#000000';
const lin = (...stops) => `linear-gradient(${stops.join(', ')})`;
const stops = (n) => Array.from({ length: n }, (_, i) => `${W} ${i * 10}%`);
const list = (n) => Array.from({ length: n }, () => lin(W, K)).join(', ');
// Un caractère interdit glissé dans une valeur par ailleurs valide.
const hostile = (valid) => ({
  ';': `${valid};`, '{': `${valid}{`, '}': `${valid}}`, '<': `${valid}<`, '>': `${valid}>`, '\\': `${valid}\\`,
  'saut de ligne': valid.replace(' ', '\n'), 'U+00A0': valid.replace(' ', '\u00a0'), 'U+2028': valid.replace(' ', '\u2028'),
  '/*': `${valid}/* x */`, '@import': `${valid} @import "x"`,
});

const BACKDROP_OK = {
  none: 'none', 'blur(1px)': 'blur(1px)', 'blur(40px)': 'blur(40px)',
  'saturate(1)': 'blur(8px) saturate(1)', 'saturate(2)': 'blur(8px) saturate(2)',
  'brightness(0.9)': 'blur(8px) brightness(0.9)', 'brightness(1.1)': 'blur(8px) brightness(1.1)',
  'blur(5px) saturate(1.9) brightness(1.04)': 'blur(5px) saturate(1.9) brightness(1.04)',
};
const BACKDROP_KO = {
  'blur(0px)': 'blur(0px)', 'blur(12.5px)': 'blur(12.5px)', 'blur(41px)': 'blur(41px)',
  'saturate(0.99)': 'blur(8px) saturate(0.99)', 'saturate(2.1)': 'blur(8px) saturate(2.1)',
  'brightness(0.89)': 'blur(8px) brightness(0.89)', 'brightness(1.2)': 'blur(8px) brightness(1.2)',
  'brightness(1.04) saturate(1.9) (ordre inversé)': 'blur(8px) brightness(1.04) saturate(1.9)',
  'saturate seul, sans blur': 'saturate(1.5)',
  'url(': 'blur(8px) url(https://example.test/x.png)', 'URL(': 'blur(8px) URL(https://example.test/x.png)', 'u\\72l(': 'blur(8px) u\\72l(x)',
  'var(': 'blur(var(--x))', 'env(': 'blur(env(x))', 'attr(': 'blur(attr(x))',
  ...hostile('blur(8px) saturate(1.5)'),
  'au-delà de la longueur maximale': `blur(${'1'.repeat(1500)}px)`,
  'valeur d’un autre type (dégradé)': lin(W, K),
};
const GRADIENT_OK = {
  none: 'none',
  'linéaire sans angle': lin(W, K),
  'linéaire avec angle': lin('135deg', W, K),
  'linéaire, angle négatif': lin('-45deg', W, K),
  'radial circle': `radial-gradient(circle, ${W}, ${K})`,
  'radial ellipse': `radial-gradient(ellipse, ${W}, ${K})`,
  'radial sans forme': `radial-gradient(${W}, ${K})`,
  'radial at 30% 20%': `radial-gradient(circle at 30% 20%, ${W}, ${K})`,
  'positions 0% et 100%': lin(`${W} 0%`, `${K} 100%`),
  'position décimale': lin(`${W} 12.5%`, `${K} 100%`),
  'couleur rgba': lin('rgba(255, 255, 255, 0.5)', 'rgba(0, 0, 0, 0)'),
  '2 arrêts': lin(W, K),
  '8 arrêts': lin(...stops(8)),
  'liste de 6 dégradés': list(6),
};
const GRADIENT_KO = {
  'url(': lin('url(https://example.test/x.png)', K), 'URL(': lin('URL(https://example.test/x.png)', K), 'u\\72l(': lin('u\\72l(x)', K),
  'var(': lin('var(--x)', K), 'env(': lin('env(x)', K), 'attr(': lin('attr(x)', K),
  'conic-gradient': `conic-gradient(${W}, ${K})`, 'repeating-linear-gradient': `repeating-linear-gradient(${W}, ${K})`,
  ...hostile(lin(W, K)),
  '1 arrêt': lin(W), '9 arrêts': lin(...stops(9)), '7 dégradés': list(7),
  'position 101%': lin(`${W} 101%`, K), 'couleur red': lin('red', K),
  'deux espaces': lin(W, ` ${K}`), 'tabulation': lin(W, `\t${K}`),
  'au-delà de la longueur maximale': Array.from({ length: 6 }, () => lin(...Array.from({ length: 8 }, () => 'rgba(255, 255, 255, 0.123) 100.00%'))).join(', '),
  'valeur d’un autre type (backdrop)': 'blur(8px)',
};
const TINT_OK = { 'alpha 0,15': 'rgba(255, 255, 255, 0.15)', 'alpha 0,5': 'rgba(255, 255, 255, 0.5)', 'opaque': 'rgb(255, 255, 255)', 'hex8 d’alpha 0,153': '#ffffff27' };
const TINT_KO = { 'alpha 0,14': 'rgba(255, 255, 255, 0.14)', 'alpha 0,149': 'rgba(255, 255, 255, 0.149)', 'alpha 0': 'rgba(255, 255, 255, 0)', 'hex8 d’alpha 0,149': '#ffffff26', 'couleur red': 'red' };

const GROUPS = [
  { name: 'backdrop', paths: BACKDROPS, ok: BACKDROP_OK, ko: BACKDROP_KO },
  { name: 'gradient', paths: GRADIENTS, ok: GRADIENT_OK, ko: GRADIENT_KO },
  { name: 'teinte', paths: TINTS, ok: TINT_OK, ko: TINT_KO },
];

describe('CA-13 : valeurs acceptées et refusées (exécution : validateTheme)', () => {
  for (const { name, paths, ok, ko } of GROUPS) {
    for (const [label, value] of Object.entries(ok)) {
      test(`CA-13 accepté (${name}) : ${label}`, () => {
        for (const p of paths) assert.deepEqual(errorsOf(p, value), [], `${p} = ${JSON.stringify(value)}`);
      });
    }
    for (const [label, value] of Object.entries(ko)) {
      test(`CA-13 refusé (${name}) : ${label}`, () => {
        for (const p of paths) {
          const errors = errorsOf(p, value);
          assert.equal(errors.length, 1, `${p} = ${JSON.stringify(value)} aurait dû être refusé`);
          assert.equal(errors[0].code, 'invalid-value');
          assert.equal(errors[0].path, p);
        }
      });
    }
  }

  test('CA-13 : les cas limites de longueur de la table dépassent bien le maximum (prémisse)', () => {
    assert.ok(GRADIENT_KO['au-delà de la longueur maximale'].length > GRADIENT_MAX_LENGTH);
    assert.ok(GRADIENT_OK['liste de 6 dégradés'].length <= GRADIENT_MAX_LENGTH);
  });
});

describe('CA-13 : entrée hostile de longueur maximale', () => {
  // Chaque motif pourrait faire un retour arrière catastrophique ; tronqué à la longueur voulue, il reste « presque valide ».
  const patterns = [
    (n) => `linear-gradient(${'#ffffff, '.repeat(n)}x`,
    (n) => `linear-gradient(${'rgba(255, 255, 255, 0.5) 50%, '.repeat(n)}x`,
    (n) => `radial-gradient(circle at 1% 1%, ${'#fff 1.5%, '.repeat(n)}`,
    (n) => `${'linear-gradient(#fff, #000), '.repeat(n)}x`,
    (n) => `${'a'.repeat(n)}!`,
    (n) => `${' '.repeat(n)}!`,
    (n) => `${'('.repeat(n)}`,
    (n) => `blur(${'1'.repeat(n)}`,
    (n) => `blur(8px) ${'saturate(1.5) '.repeat(n)}`,
  ];
  const inputs = (length) => patterns.map((make) => make(length).slice(0, length));
  const validateAll = (values) => {
    for (const p of [...BACKDROPS, ...GRADIENTS]) for (const v of values) errorsOf(p, v);
  };
  const timeOf = (length) => {
    const values = inputs(length);
    for (const p of [...BACKDROPS, ...GRADIENTS]) for (const v of values) assert.equal(errorsOf(p, v)[0]?.code, 'invalid-value', `${p} doit être un token connu`); // échauffement
    let best = Infinity;
    for (let round = 0; round < 7; round++) {
      const start = performance.now();
      for (let i = 0; i < 20; i++) validateAll(values);
      best = Math.min(best, performance.now() - start);
    }
    return best;
  };

  test('CA-13 : chaque entrée de 1 200 caractères est traitée en moins de 500 ms', () => {
    for (const value of inputs(GRADIENT_MAX_LENGTH)) {
      for (const p of [...BACKDROPS, ...GRADIENTS]) {
        const start = performance.now();
        const { valid } = validateTheme({ name: 'abus', extends: 'default', overrides: { [p]: value } });
        assert.ok(performance.now() - start < 500, `${p} : ${JSON.stringify(value.slice(0, 40))}…`);
        assert.equal(valid, false);
        assert.equal(errorsOf(p, value)[0].code, 'invalid-value', `${p} doit être un token connu`);
      }
    }
  });

  test('CA-13 : le temps pour 1 200 caractères est moins de 20 fois celui pour 120', () => {
    const [short, long] = [timeOf(120), timeOf(GRADIENT_MAX_LENGTH)];
    assert.ok(long < 20 * short, `120 car. : ${short.toFixed(2)} ms ; 1 200 car. : ${long.toFixed(2)} ms`);
  });
});

describe('CA-13 : mêmes résultats au build et à l’exécution', () => {
  const dtcgOf = (overrides) => {
    const sys = {};
    for (const [tokenPath, value] of Object.entries(overrides)) {
      const segments = tokenPath.split('.');
      const leaf = segments.pop();
      segments.reduce((node, segment) => (node[segment] ??= {}), sys)[leaf] = { $value: value };
    }
    return { sys };
  };
  /** Répartit les valeurs d'une table sur les tokens du type, une valeur par token et par fichier. */
  const rounds = (paths, table) => {
    const entries = Object.values(table);
    return Array.from({ length: Math.ceil(entries.length / paths.length) }, (_, i) => Object.fromEntries(entries.slice(i * paths.length, (i + 1) * paths.length).map((value, j) => [paths[j], value])));
  };
  const runCli = (command, overrides) => {
    const directory = mkdtempSync(path.join(tmpdir(), 'lc-ca13-'));
    try {
      const file = path.join(directory, 'abus.tokens.json');
      writeFileSync(file, JSON.stringify(dtcgOf(overrides)));
      const args = command === 'build' ? ['build', '--theme', file, '--name', 'abus', '--out', path.join(directory, 'abus.css')] : ['check', '--theme', file];
      const result = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
      return { status: result.status, stderr: result.stderr, files: readdirSync(directory) };
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  };
  const runtimeMessages = (overrides) => validateTheme({ name: 'abus', extends: 'default', overrides }).errors.map((error) => error.message);

  for (const { name, paths, ok, ko } of GROUPS) {
    test(`CA-13 build = exécution (${name}) : valeurs refusées, mêmes messages, code 1, aucun CSS écrit`, () => {
      for (const overrides of rounds(paths, ko)) {
        const expected = runtimeMessages(overrides);
        assert.equal(expected.length, Object.keys(overrides).length, 'l’exécution doit refuser chaque valeur');
        for (const [p, value] of Object.entries(overrides)) assert.equal(errorsOf(p, value)[0].code, 'invalid-value', `${p} doit être un token connu dont la valeur est refusée`);
        for (const command of ['check', 'build']) {
          const { status, stderr, files } = runCli(command, overrides);
          assert.equal(status, 1, `${command} : ${stderr}`);
          assert.deepEqual(stderr.trim().split('\n').map((line) => line.replace(/^Erreur : /, '')), expected, command);
          assert.deepEqual(files, ['abus.tokens.json']);
        }
      }
    });

    test(`CA-13 build = exécution (${name}) : valeurs acceptées, aucune erreur de validation`, () => {
      for (const overrides of rounds(paths, ok)) {
        assert.deepEqual(runtimeMessages(overrides), []);
        const { stderr } = runCli('check', overrides);
        // Le contraste d'une teinte transparente est l'affaire de CA-10 et CA-11 : ici, seulement la validation des valeurs.
        assert.doesNotMatch(stderr, /Valeur refusée|Token inconnu|n'est pas modifiable/, stderr);
      }
    });
  }
});

describe('CA-13 : le schéma généré porte les bornes', () => {
  for (const [label, schema] of [['themeSchema (exécution)', themeSchema], ['THEME_SCHEMA (data.generated.js)', THEME_SCHEMA]]) {
    test(`CA-13 ${label} : types et bornes des tokens de matière et de décor`, () => {
      const byPath = new Map(schema.map((entry) => [entry.path, entry]));
      for (const p of BACKDROPS) {
        assert.equal(byPath.get(p)?.type, 'backdrop', p);
        assert.ok('min' in byPath.get(p) && 'max' in byPath.get(p), `${p} : min et max attendus`);
      }
      for (const p of GRADIENTS) assert.equal(byPath.get(p)?.type, 'gradient', p);
      for (const p of TINTS) {
        assert.equal(byPath.get(p)?.type, 'color', p);
        assert.ok('min' in byPath.get(p), `${p} : min attendu (alpha ≥ 0,15)`);
      }
    });
  }
});
