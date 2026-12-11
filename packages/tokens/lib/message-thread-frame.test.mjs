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

// Décision 30 (CA-33) : pied flottant sans panneau, ombre et flou de la boîte de saisie.
const NO_PANEL = {
  'message-thread': {
    'foot-background': token('rgba(0, 0, 0, 0)', 'color'),
    'foot-padding': token('0', 'dimension'),
    'foot-backdrop': token('none', 'backdrop'),
    'foot-layers': token('none', 'gradient'),
  },
  'message-composer': {
    'border-color': token('rgba(60, 80, 106, 0.2)', 'color'),
    shadow: token('0 8px 24px rgba(11, 11, 11, 0.12)', 'shadow'),
    backdrop: token('blur(12px)', 'backdrop'),
  },
};

test('sans panneau : un thème règle fond, marge, flou et liseré du pied, ombre et flou de la boîte', () => {
  const built = run('build', NO_PANEL);
  assert.equal(built.status, 0, built.stderr);
  for (const line of ['--lc-message-thread-foot-background: rgba(0, 0, 0, 0);', '--lc-message-thread-foot-padding: 0;', '--lc-message-thread-foot-backdrop: none;', '--lc-message-thread-foot-layers: none;', '--lc-message-composer-border-color: rgba(60, 80, 106, 0.2);', '--lc-message-composer-shadow: 0 8px 24px rgba(11, 11, 11, 0.12);', '--lc-message-composer-backdrop: blur(12px);']) {
    assert.ok(built.css.includes(line), line);
  }
});

test('flous du pied et de la boîte : repli sans flou en transparence réduite (comme les familles)', () => {
  const css = renderThemeCss({ name: 'demo', extends: 'default', overrides: { 'message-thread.backdrop': 'blur(8px)', 'message-thread.foot-backdrop': 'blur(8px)', 'message-composer.backdrop': 'blur(8px)' } });
  const repli = css.slice(css.indexOf('@media (prefers-reduced-transparency'));
  assert.match(repli, /--lc-message-thread-backdrop: none;/);
  assert.match(repli, /--lc-message-thread-foot-backdrop: none;/);
  assert.match(repli, /--lc-message-composer-backdrop: none;/);
  assert.doesNotMatch(renderThemeCss({ name: 'demo', extends: 'default', overrides: {} }), /foot-(background|padding|backdrop|layers)|message-composer-(shadow|backdrop)/);
});

test('sans panneau : une ombre ou un liseré hors grammaire est refusé', () => {
  assert.notEqual(run('check', { 'message-composer': { shadow: token('url(x)', 'shadow') } }).status, 0);
  assert.notEqual(run('check', { 'message-thread': { 'foot-padding': token('big', 'dimension') } }).status, 0);
});

test('foot-offset : un thème peut le régler, une valeur hors grammaire est refusée', () => {
  assert.equal(run('check', { 'message-thread': { 'foot-offset': token('8px', 'dimension') } }).status, 0);
  assert.notEqual(run('check', { 'message-thread': { 'foot-offset': token('big', 'dimension') } }).status, 0);
});

test('coin de queue des bulles : un thème peut le régler', () => {
  assert.equal(run('check', { 'message-thread': { 'bubble-radius-tail': token('6px', 'dimension') } }).status, 0);
});

test('rayon du menu : un thème peut le régler ; celui des éléments se calcule (menu.item-radius n\'existe plus)', () => {
  assert.equal(run('check', { menu: { radius: token('16px', 'dimension') } }).status, 0);
  assert.doesNotMatch(readFileSync(path.join(PACKAGE_ROOT, 'theme', 'data.generated.js'), 'utf8'), /menu-item-radius/);
});

test('rayons du tableau, de la carte de choix et de la boîte de dialogue : un thème peut les régler', () => {
  assert.equal(run('check', { table: { radius: token('16px', 'dimension') }, 'choice-card': { radius: token('16px', 'dimension') }, dialog: { radius: token('24px', 'dimension') } }).status, 0);
});

test('rayons de la carte, de la carte de chiffres et des bulles : un thème peut les régler', () => {
  assert.equal(run('check', { card: { radius: token('16px', 'dimension') }, 'kpi-card': { radius: token('16px', 'dimension') }, 'message-thread': { 'bubble-radius': token('16px', 'dimension') } }).status, 0);
});

test('sys.safe-area.overlap : un thème peut le régler (une seule valeur pour la barre d\'onglets et le pied du fil), une valeur hors grammaire est refusée', () => {
  const sys = (value) => ({ sys: { 'safe-area': { overlap: token(value, 'dimension') } } });
  const built = run('build', sys('16px'));
  assert.equal(built.status, 0, built.stderr);
  assert.match(built.css, /--lc-sys-safe-area-overlap:\s*16px;/);
  assert.notEqual(run('check', sys('big')).status, 0);
});

test('les jetons de composant des zones sûres n\'existent plus : tabbar.safe-area-overlap, message-thread.foot-safe-area-overlap', () => {
  const data = readFileSync(path.join(PACKAGE_ROOT, 'theme', 'data.generated.js'), 'utf8');
  assert.doesNotMatch(data, /tabbar-safe-area-overlap|foot-safe-area-overlap/);
});

test('composants : les jetons du pied et de la saisie sont lus avec le repli du rendu actuel', () => {
  const css = (p) => readFileSync(path.join(PACKAGE_ROOT, '..', 'angular', p), 'utf8');
  const thread = css('feedback/src/message-thread/message-thread.component.css');
  assert.match(thread, /--_foot-padding: var\(--lc-message-thread-foot-padding, var\(--lc-sys-space-tight\)\)/);
  assert.match(thread, /--_foot-fill: var\(--lc-message-thread-foot-background, var\(--lc-sys-material-chrome-bar-fill/);
  assert.match(thread, /--_foot-backdrop: var\(--lc-message-thread-foot-backdrop, var\(--lc-sys-material-chrome-backdrop/);
  assert.match(thread, /calc\(min\(var\(--lc-message-composer-radius, var\(--lc-sys-radius-lg\)\), [^;]*\) \+ var\(--_foot-padding\)\)/);
  assert.match(css('forms/src/message-composer/message-composer.component.css'), /box-shadow: var\(--lc-message-composer-shadow, none\)/);
  assert.match(css('styles/ui-angular.css'), /backdrop-filter: var\(--lc-message-composer-backdrop, var\(--lc-sys-material-content-backdrop, none\)\)/);
});

test('tabbar : offset et radius se règlent par thème (la pastille suit le rayon), indicator-radius n\'existe plus, une valeur hors grammaire est refusée', () => {
  assert.equal(run('check', { tabbar: { offset: token('8px', 'dimension'), radius: token('12px', 'dimension') } }).status, 0);
  assert.doesNotMatch(readFileSync(path.join(PACKAGE_ROOT, 'theme', 'data.generated.js'), 'utf8'), /tabbar-indicator-radius/);
  assert.notEqual(run('check', { tabbar: { offset: token('big', 'dimension') } }).status, 0);
});
