// Contrôle de la grille d'espacement (spec 2026-12-grille-d-espacement, CA-4 : partie commande), sur des fichiers d'exemple.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PACKAGE_ROOT } from './tokens.mjs';
import { scanSpacing } from './spacing.mjs';

const messages = (css) => scanSpacing(css).map(({ line, message }) => `${line}: ${message}`);

test('refuse un cran supprimé ou inconnu, et conseille les crans voisins', () => {
  assert.match(messages('a { padding: var(--lc-sys-space-3); }')[0], /^1: --lc-sys-space-3 .*8 px .*16 px/);
  assert.match(messages('a {\n gap: var(--lc-sys-space-10); }')[0], /^2: .*32 px .*48 px/);
  assert.match(messages('a { gap: var(--lc-sys-space-5); }')[0], /16 px .*24 px/);
  assert.match(messages('a { gap: var(--lc-sys-space-huge); }')[0], /cran inconnu/);
});

test('accepte les crans, les rôles, 0, les filets, calc sur l\'échelle, env() et les valeurs négatives', () => {
  const ok = [
    'a { gap: var(--lc-sys-space-tight) var(--lc-sys-space-default); padding: var(--lc-sys-space-section) var(--lc-sys-space-16); }',
    'a { padding: 0 4px 8px 16px; margin: -8px auto; inset: 0; row-gap: 1px; column-gap: 0.5px; margin-block: 1.5rem; padding-top: 0.25rem }',
    'a { padding-bottom: calc(env(safe-area-inset-bottom) + 16px); inset-inline: calc(100% - 24px); padding-top: env(safe-area-inset-top, 12px); }',
    'a { width: 12px; border: 1px solid; --x-gap: 7px; scroll-margin: 5px; grid-gap: 5px; }',
    '/* gap: 12px; var(--lc-sys-space-3) */\n// padding: 20px',
    'a { gap: 0.5rem }',
  ];
  for (const css of ok) assert.deepEqual(messages(css), [], css);
});

test('refuse une longueur en dur hors échelle dans gap, padding, margin et inset, avec ligne et cran conseillé', () => {
  assert.match(messages('a { gap: 12px; }')[0], /^1: gap: 12px .*8 px .*16 px/);
  assert.match(messages('a {\n  padding: 0 20px;\n}')[0], /^2: padding: 20px .*16 px .*24 px/);
  assert.match(messages('a { margin-top: 40px }')[0], /32 px .*48 px/);
  assert.match(messages('a { inset-inline-start: 6px }')[0], /4 px .*8 px/);
  assert.match(messages('a { row-gap: 0.75rem }')[0], /12 px/);
  assert.match(messages('a { padding: 80px }')[0], /64 px .* au plus/);
  assert.match(messages('a { gap: calc(100% - 10px) }')[0], /10px/);
  assert.match(messages('a { gap: 1em }')[0], /em/);
});

test('lit aussi les styles inline d\'un composant .ts', () => {
  assert.equal(messages("@Component({ styles: `:host { gap: 12px }` }) export class A {}").length, 1);
});

test('lc-tokens spacing : code 1 avec fichier:ligne sur un dossier fautif, code 0 sinon', () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'lc-spacing-'));
  try {
    const run = () => spawnSync(process.execPath, [path.join(PACKAGE_ROOT, 'bin', 'lc-tokens.mjs'), 'spacing', directory], { encoding: 'utf8' });
    writeFileSync(path.join(directory, 'ok.css'), 'a { gap: var(--lc-sys-space-tight); }\n');
    assert.equal(run().status, 0);
    writeFileSync(path.join(directory, 'ko.css'), 'a { color: red; }\nb { padding: var(--lc-sys-space-3); gap: 12px; }\n');
    const result = run();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /ko\.css:2 : --lc-sys-space-3/);
    assert.match(result.stderr, /ko\.css:2 : gap: 12px/);
    assert.equal(spawnSync(process.execPath, [path.join(PACKAGE_ROOT, 'bin', 'lc-tokens.mjs'), 'spacing'], { encoding: 'utf8' }).status, 1);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
