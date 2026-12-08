// T10 (docs/specs/2026-12-effets-et-decor.md, décision 28) : le cadre du fil de messages se règle par des jetons de thème.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PACKAGE_ROOT } from './tokens.mjs';
import { renderThemeCss } from '../theme/index.js';

const CLI = path.join(PACKAGE_ROOT, 'bin', 'lc-tokens.mjs');
const token = (value, type) => ({ $value: value, $type: type });
/** Thème sans cadre : fond transparent, flou aucun, bordure aucune, rayon 0, pas de filet au pied. */
const UNFRAMED = {
  'message-thread': {
    background: token('rgba(0, 0, 0, 0)', 'color'),
    backdrop: token('none', 'backdrop'),
    layers: token('none', 'gradient'),
    'border-width': token('0', 'dimension'),
    radius: token('0', 'dimension'),
    'foot-border-width': token('0', 'dimension'),
  },
};

function run(command, theme) {
  const directory = mkdtempSync(path.join(tmpdir(), 'lc-tokens-fil-'));
  try {
    const file = path.join(directory, 'p.tokens.json');
    const out = path.join(directory, 'p.css');
    writeFileSync(file, JSON.stringify(theme));
    const result = spawnSync(process.execPath, [CLI, command, '--theme', file, '--name', 'demo', '--out', out], { encoding: 'utf8' });
    let css = null;
    try { css = readFileSync(out, 'utf8'); } catch { /* aucun CSS écrit */ }
    return { status: result.status, stderr: result.stderr, css };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test('fil sans cadre : un thème .tokens.json règle fond, flou, bordure, rayon et filet', () => {
  const built = run('build', UNFRAMED);
  assert.equal(built.status, 0, built.stderr);
  for (const line of ['--lc-message-thread-background: rgba(0, 0, 0, 0);', '--lc-message-thread-backdrop: none;', '--lc-message-thread-layers: none;', '--lc-message-thread-border-width: 0;', '--lc-message-thread-radius: 0;', '--lc-message-thread-foot-border-width: 0;']) {
    assert.ok(built.css.includes(line), line);
  }
});

test('fil encadré : couleur de bordure et flou réglés, sans rien d\'autre émis', () => {
  const css = renderThemeCss({ name: 'demo', extends: 'default', overrides: { 'message-thread.backdrop': 'blur(8px)', 'message-thread.border-color': 'rgb(1, 2, 3)', 'message-thread.border-width': '1px' } });
  for (const line of ['--lc-message-thread-backdrop: blur(8px);', '--lc-message-thread-border-color: rgb(1, 2, 3);', '--lc-message-thread-border-width: 1px;']) assert.ok(css.includes(line), line);
  assert.doesNotMatch(css, /message-thread-(background|foot-border-width|radius)/);
});

test('sans réglage : aucun jeton du cadre émis, le composant garde son repli (rendu T8)', () => {
  assert.doesNotMatch(renderThemeCss({ name: 'demo', extends: 'default', overrides: {} }), /--lc-message-thread-/);
});

test('un flou hors grammaire ou une bordure qui n\'est pas une longueur est refusé', () => {
  assert.notEqual(run('check', { 'message-thread': { backdrop: token('url(x)', 'backdrop') } }).status, 0);
  assert.notEqual(run('check', { 'message-thread': { layers: token('url(x)', 'gradient') } }).status, 0);
  assert.notEqual(run('check', { 'message-thread': { 'border-width': token('thin', 'dimension') } }).status, 0);
});
