// T8 (docs/specs/2026-12-effets-et-decor.md, décision 26) : jetons de la barre de page, contour des couches et rayons de composants réglés par le thème.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PACKAGE_ROOT } from './tokens.mjs';
import { renderThemeCss } from '../theme/index.js';

const CLI = path.join(PACKAGE_ROOT, 'bin', 'lc-tokens.mjs');
const group = (name, values, type = 'color') => ({ [name]: Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { $value: value, $type: type }])) });

function run(command, theme) {
  const directory = mkdtempSync(path.join(tmpdir(), 'lc-tokens-barre-'));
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

test('barre de page : texte lisible sur son fond, transparence du fond admise, jetons émis', () => {
  const theme = { shell: group('shell', { 'page-bar-color': '#1a1a2e', 'page-bar-background': 'rgba(255, 255, 255, 0.5)' }).shell };
  const built = run('build', theme);
  assert.equal(built.status, 0, built.stderr);
  assert.match(built.css, /--lc-shell-page-bar-color:\s*#1a1a2e;/);
  assert.match(built.css, /--lc-shell-page-bar-background:\s*rgba\(255, 255, 255, 0\.5\);/);
});

test('barre de page : texte illisible sur son fond (composé sur le fond de page) : échec nommant la paire', () => {
  const theme = { shell: group('shell', { 'page-bar-color': '#777777', 'page-bar-background': '#888888' }).shell };
  for (const command of ['check', 'build']) {
    const result = run(command, theme);
    assert.equal(result.status, 1, command);
    assert.match(result.stderr, /shell\.page-bar-color/);
  }
});

test('barre de page : le texte doit être opaque, une référence est refusée', () => {
  assert.equal(run('check', { shell: group('shell', { 'page-bar-color': 'rgba(0, 0, 0, 0.5)' }).shell }).status, 1);
  assert.equal(run('check', { shell: group('shell', { 'page-bar-background': '{sys.color.surface}' }).shell }).status, 1);
});

test('exécution : le cœur accepte contour des couches, rayons de composants et couleurs de la barre de page', () => {
  const css = renderThemeCss({
    name: 'demo', extends: 'default',
    overrides: { 'material.layer.edge-border': 'rgb(1, 2, 3)', 'message-thread.radius': '21px', 'message-composer.radius': '17px', 'shell.page-bar-color': 'rgb(4, 5, 6)', 'shell.page-bar-background': 'rgb(7, 8, 9)' },
  });
  for (const line of ['--lc-sys-material-layer-edge-border: rgb(1, 2, 3);', '--lc-message-thread-radius: 21px;', '--lc-message-composer-radius: 17px;', '--lc-shell-page-bar-color: rgb(4, 5, 6);', '--lc-shell-page-bar-background: rgb(7, 8, 9);']) {
    assert.ok(css.includes(line), line);
  }
  assert.doesNotMatch(renderThemeCss({ name: 'demo', extends: 'default', overrides: {} }), /edge-border|page-bar|message-(thread|composer)-radius/);
});

// Titre compact de `lcPageHeader` : rôle Title du kit (`sys.font.size.lg`, celui des titres de carte), jamais plus petit qu'un titre de carte ; plus de jeton de thème.
test('titre de page compact : taille du rôle Title (celle des titres de carte), aucun jeton page-header.title-size', () => {
  const angular = (file) => readFileSync(path.join(PACKAGE_ROOT, '..', 'angular', file), 'utf8');
  assert.match(angular('styles/ui-angular.css'), /\.lc-page-header__title \{[^}]*font-size: var\(--lc-sys-font-size-lg\);/);
  assert.match(angular('layout/src/card/card-header.component.css'), /\.lc-card-header__title \{[^}]*font-size: var\(--lc-sys-font-size-lg\);/);
  assert.doesNotMatch(readFileSync(path.join(PACKAGE_ROOT, 'theme', 'data.generated.js'), 'utf8'), /page-header-title-size/);
});
