// Critères CA-6 à CA-9 de docs/specs/2026-12-etape-indisponible-et-selecteur-de-theme.md : `lc-tokens build --selector`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PACKAGE_ROOT } from './tokens.mjs';
import { toDtcg } from '../theme/index.js';

const CLI = path.join(PACKAGE_ROOT, 'bin', 'lc-tokens.mjs');

/** Thème valide en dossier temporaire ; `run(args)` lance le CLI avec --theme et --out déjà posés. */
function withTheme(action) {
  const directory = mkdtempSync(path.join(tmpdir(), 'lc-tokens-selector-'));
  try {
    const theme = path.join(directory, 't.tokens.json');
    const out = path.join(directory, 't.css');
    writeFileSync(theme, JSON.stringify(toDtcg({ name: 'essai', extends: 'default', overrides: { 'color.primary': '#0b5f5a', 'color.on-primary': '#ffffff' } })));
    const run = (args) => {
      const r = spawnSync(process.execPath, [CLI, 'build', '--theme', theme, '--out', out, ...args], { encoding: 'utf8' });
      return { status: r.status, output: r.stdout + r.stderr };
    };
    return action({ run, out });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test('CA-6 : --selector remplace [data-theme="…"], sans --name', () => withTheme(({ run, out }) => {
  const result = run(['--selector', 'html[data-theme]']);
  assert.equal(result.status, 0, result.output);
  const css = readFileSync(out, 'utf8');
  assert.match(css, /^html\[data-theme\] \{/m);
  assert.doesNotMatch(css, /\[data-theme="/);
}));

test('CA-7 : sans --selector, [data-theme="<nom>"] et --name exigé', () => withTheme(({ run, out }) => {
  assert.equal(run(['--name', 'essai']).status, 0);
  assert.match(readFileSync(out, 'utf8'), /\[data-theme="essai"\] \{/);
  rmSync(out);
  assert.equal(run([]).status, 1);
  assert.equal(existsSync(out), false);
}));

for (const selector of ['', 'a{', 'a;b', 'a}']) {
  test(`CA-8 : --selector ${JSON.stringify(selector)} refusé`, () => withTheme(({ run, out }) => {
    const result = run(['--name', 'essai', '--selector', selector]);
    assert.equal(result.status, 1);
    assert.match(result.output, /--selector/);
    assert.doesNotMatch(result.output, /Usage/); // refus du sélecteur, pas de l'usage
    assert.equal(existsSync(out), false);
  }));
}

test('CA-9 : l\'aide cite --selector', () => {
  const result = spawnSync(process.execPath, [CLI], { encoding: 'utf8' });
  assert.match(result.stdout + result.stderr, /--selector/);
});
