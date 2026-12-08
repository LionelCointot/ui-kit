// T1 de docs/specs/2026-12-effets-et-decor.md : un token « émis seulement si réglé » n'ajoute aucune variable CSS à un thème sans matière.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { baseValues, resolveTheme, themeSchema } from './index.js';
import { buildCss, productThemeFilter } from '../lib/tokens.mjs';

const MATERIAL = themeSchema.filter((entry) => /^(material|decor)\./.test(entry.path));

test('les tokens de matière et de décor portent le marqueur et ne sont dans aucune base', () => {
  assert.equal(MATERIAL.length, 16);
  for (const entry of MATERIAL) assert.equal(entry.emitWhenSet, true, entry.path);
  for (const base of ['default', 'dark']) {
    assert.deepEqual(Object.keys(baseValues(base)).filter((p) => /^(material|decor)\./.test(p)), []);
    assert.deepEqual(Object.keys(resolveTheme({ extends: base, overrides: {} })).filter((v) => /-(material|decor)-/.test(v)), []);
  }
});

test('un fichier de thème n\'émet que les tokens de matière qu\'il règle', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'lc-material-'));
  const themeFile = path.join(dir, 'verre.tokens.json');
  await writeFile(themeFile, JSON.stringify({ sys: { material: { content: { fill: { $value: 'rgba(255, 255, 255, 0.5)' } } } } }));
  await buildCss({ baseTheme: 'default', themeFile, selector: '[data-theme="verre"]', buildPath: dir, destination: 'verre.css', filter: productThemeFilter(themeFile) });
  const css = await readFile(path.join(dir, 'verre.css'), 'utf8');
  assert.deepEqual(css.match(/--lc-sys-(?:material|decor)-[\w-]+/g), ['--lc-sys-material-content-fill']);
});
