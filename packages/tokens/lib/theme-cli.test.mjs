// Parité entre le CLI lc-tokens et le module `@lionelcointot/ui-tokens/theme` (critères d'acceptation 2 et 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DATA_FILE, buildThemeData, renderThemeData } from './theme-data.mjs';
import { PACKAGE_ROOT, addMaterial, resolvedTokens } from './tokens.mjs';
import { renderThemeCss, toDtcg, validateTheme, fromDtcg, checkContrast, resolveTheme } from '../theme/index.js';

const CLI = path.join(PACKAGE_ROOT, 'bin', 'lc-tokens.mjs');

function withDirectory(action) {
  const directory = mkdtempSync(path.join(tmpdir(), 'lc-tokens-theme-'));
  try {
    return action(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function runCli(args) {
  const result = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

/** « --lc-sys-x: valeur; » → Map, commentaires retirés. */
function parseVariables(css) {
  const variables = new Map();
  for (const [, name, value] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(--lc-sys-[\w-]+):\s*([^;]+);/g)) variables.set(name, value.trim());
  return variables;
}

/** Remplace les `var(--lc-ref-…)` par la valeur finale du token de référence (et les alias de `--lc-sys-space-2`, `--lc-sys-motion-offset` et `--lc-sys-space-tight`, par la sienne ; `--lc-sys-space-default` et `-section`, par celle de `-4` et `-8`). */
async function inlineReferences(variables, baseTheme) {
  const references = new Map();
  for (const [tokenPath, value] of await resolvedTokens(baseTheme)) {
    if (tokenPath.startsWith('ref.') || ['sys.space.2', 'sys.space.4', 'sys.space.8'].includes(tokenPath)) references.set(`--lc-${tokenPath.replaceAll('.', '-')}`, String(value));
  }
  return new Map([...variables].map(([name, value]) => [name, value.replace(/var\((--lc-(?:ref-[\w-]+|sys-space-[248]))\)/g, (_, ref) => references.get(ref))]));
}

test('les données générées du thème sont à jour (npm run build les régénère)', async () => {
  assert.equal(await readFile(DATA_FILE, 'utf8'), renderThemeData(await buildThemeData()));
});

for (const base of ['default', 'dark']) {
  test(`critère 2 : le DTCG exporté se compile avec lc-tokens build et donne les variables de renderThemeCss (base ${base})`, async () => {
    const definition = {
      name: 'exporte', extends: base,
      overrides: {
        ...(base === 'dark' ? { 'color.primary': '#5fcbc2', 'color.on-primary': '#0b0b0b' } : { 'color.primary': '#0b5f5a', 'color.on-primary': '#ffffff' }),
        'color.backdrop': 'rgba(0, 0, 0, 0.5)',
        'radius.md': '12px', 'space.4': '1.25rem', 'state.hover-opacity': '0.1',
        'font.family.base': 'Segoe UI, Arial, sans-serif', 'shadow.2': '0 2px 6px rgba(11, 11, 11, 0.08), 0 1px 2px #0b0b0b0f',
      },
    };
    const cliCss = withDirectory((directory) => {
      const file = path.join(directory, 'exporte.tokens.json');
      const out = path.join(directory, 'exporte.css');
      writeFileSync(file, JSON.stringify(toDtcg(definition)));
      const result = runCli(['build', '--theme', file, '--name', 'exporte', '--extends', base, '--out', out]);
      assert.equal(result.status, 0, result.stderr);
      return readFileSync(out, 'utf8');
    });
    assert.match(cliCss, /\[data-theme="exporte"\]/);
    const expected = parseVariables(renderThemeCss(definition));
    const actual = await inlineReferences(parseVariables(cliCss), base);
    assert.deepEqual([...actual.keys()].sort(), [...expected.keys()].sort());
    for (const [name, value] of expected) assert.equal(actual.get(name), value, name);
  });
}

test('critère 3 et parité : un même thème donne les mêmes erreurs dans le CLI et le module', () => {
  const overrides = { 'color.primary': 'red;}body{display:none', 'color.primay': '#fff', 'z.dropdown': '5', 'radius.md': 'url(x)' };
  const dtcg = {
    sys: {
      color: { primary: { $value: overrides['color.primary'] }, primay: { $value: '#fff' } },
      z: { dropdown: { $value: '5' } },
      radius: { md: { $value: 'url(x)' } },
    },
  };
  const expected = validateTheme(fromDtcg(dtcg, { name: 'x', extends: 'default' }), { identity: false }).errors.map((error) => error.message);
  assert.equal(expected.length, 4);
  withDirectory((directory) => {
    const file = path.join(directory, 'invalide.tokens.json');
    writeFileSync(file, JSON.stringify(dtcg));
    for (const command of ['check', 'build']) {
      const result = runCli([command, '--theme', file, '--name', 'invalide', '--out', path.join(directory, 'x.css')]);
      assert.equal(result.status, 1);
      assert.deepEqual(result.stderr.trim().split('\n').map((line) => line.replace(/^Erreur : /, '')), expected);
      assert.deepEqual(readdirSync(directory), ['invalide.tokens.json'], 'aucun CSS écrit pour un thème refusé');
    }
  });
});

test('le CLI refuse les références DTCG et les jetons hors sys', () => {
  withDirectory((directory) => {
    const file = path.join(directory, 'ref.tokens.json');
    writeFileSync(file, JSON.stringify({ sys: { color: { primary: { $value: '{ref.color.blue.500}' } } } }));
    assert.equal(runCli(['check', '--theme', file]).status, 1);
  });
});

test('le CLI et le module calculent les mêmes ratios de contraste', async () => {
  const definition = { name: 'x', extends: 'default', overrides: { 'color.primary': '#0b5f5a', 'color.on-primary': '#ffffff' } };
  const fromModule = checkContrast(resolveTheme(definition)).map(({ fg, bg, ratio }) => `${fg}/${bg} ${ratio.toFixed(2)}`);
  withDirectory((directory) => {
    const file = path.join(directory, 'p.tokens.json');
    writeFileSync(file, JSON.stringify(toDtcg(definition)));
    const { stdout, status } = runCli(['check', '--theme', file]);
    assert.equal(status, 0);
    const fromCli = [...stdout.matchAll(/(?:OK|KO)\s+([\d.]+):1 \(min [\d.]+\) sys\.(\S+) \/ sys\.(\S+)/g)].map(([, ratio, fg, bg]) => `${fg}/${bg} ${ratio}`);
    assert.deepEqual(fromCli, fromModule);
  });
});

test('le CLI refuse une couleur de composant illisible, et admet les thèmes d\'exemple', () => {
  withDirectory((directory) => {
    const file = path.join(directory, 'champ.tokens.json');
    writeFileSync(file, JSON.stringify({ input: { background: { $value: '#333333', $type: 'color' } }, 'nav-item': { 'badge-background': { $value: 'rgba(0, 0, 0, 0.9)', $type: 'color' } } }));
    for (const command of ['check', 'build']) {
      const { status, stdout, stderr } = runCli([command, '--theme', file, '--name', 'champ', '--out', path.join(directory, 'x.css')]);
      assert.equal(status, 1, command);
      assert.match(stdout + stderr, /contrast-insufficient : sys\.color\.on-surface \(#0b0b0b\) sur input\.background \(#333333\)/);
      assert.doesNotMatch(stdout + stderr, /nav-item\.badge-background/, 'translucide : ignoré');
    }
  });
  const fixtures = path.join(PACKAGE_ROOT, 'test-fixtures');
  for (const file of readdirSync(fixtures).filter((name) => name.endsWith('.tokens.json'))) {
    const { status, stderr } = runCli(['check', '--theme', path.join(fixtures, file), '--extends', file.includes('sombre') ? 'dark' : 'default']);
    assert.equal(status, 0, `${file} : ${stderr}`);
  }
});

test('le CLI refuse un nom de thème réservé', () => {
  withDirectory((directory) => {
    const file = path.join(directory, 'p.tokens.json');
    writeFileSync(file, JSON.stringify({ sys: {} }));
    const result = runCli(['build', '--theme', file, '--name', 'dark', '--out', path.join(directory, 'x.css')]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /nom du thème/);
  });
});

test('fond de page transparent avec matière (décision 16) : renderThemeCss et lc-tokens build réussissent, valeurs composées identiques', () => {
  const definition = { name: 'verre', extends: 'default', overrides: { 'color.background': 'rgba(238, 240, 244, 0.5)', 'material.layer.fill': 'rgba(255, 255, 255, 0.6)' } };
  assert.equal(validateTheme(definition).valid, true);
  const expected = 'rgba(251, 251, 252, 0.8)';
  assert.ok(renderThemeCss(definition).includes(`--lc-sys-material-layer-fill-solid: ${expected};`));
  withDirectory((directory) => {
    const file = path.join(directory, 'verre.tokens.json');
    const out = path.join(directory, 'verre.css');
    writeFileSync(file, JSON.stringify(toDtcg(definition)));
    const result = runCli(['build', '--theme', file, '--name', 'verre', '--out', out]);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(readFileSync(out, 'utf8').includes(`--lc-sys-material-layer-fill-solid: ${expected};`));
  });
});

test('un build qui échoue n\'écrit aucun fichier', () => {
  withDirectory((directory) => {
    const file = path.join(directory, 'faux.tokens.json');
    const out = path.join(directory, 'faux.css');
    writeFileSync(file, JSON.stringify(toDtcg({ name: 'faux', extends: 'default', overrides: { 'material.layer.fill': 'rgba(255, 255, 255, 0.6)' } })).replace('rgba(255, 255, 255, 0.6)', 'rouge'));
    assert.notEqual(runCli(['build', '--theme', file, '--name', 'faux', '--out', out]).status, 0);
    assert.deepEqual(readdirSync(directory), ['faux.tokens.json']);
  });
});

test('--out est un dossier : le message nomme --out', () => {
  withDirectory((directory) => {
    const file = path.join(directory, 'p.tokens.json');
    writeFileSync(file, JSON.stringify({ sys: {} }));
    const result = runCli(['build', '--theme', file, '--name', 'ok', '--out', directory]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /--out doit être un fichier/);
  });
});

test('addMaterial : une déclaration non reconnue dans la feuille produite est refusée avec la ligne nommée', async () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'lc-tokens-decl-'));
  try {
    writeFileSync(path.join(directory, 'x.css'), '[data-theme="x"] {\n  --lc-sys-a 1px;\n}\n');
    await assert.rejects(addMaterial({ baseTheme: 'default', themeFile: 'inutile', selector: '[data-theme="x"]', buildPath: directory, destination: 'x.css' }), /Déclaration non reconnue.*--lc-sys-a 1px;/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
