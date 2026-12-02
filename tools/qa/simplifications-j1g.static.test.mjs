// Tests statiques de J1g (docs/specs/2026-12-simplifications-j1g.md, §9, tâche T0). Valeurs attendues : la spec, pas le code.
// ROUGES SUR MAIN, ATTENDU : ce sont les critères de structure (CA-1, CA-2, CA-4, CA-5), qui passent au vert avec T1 à T4 ; ce n'est pas une régression.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const kit = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SKIP_DIRS = new Set(['node_modules', 'dist', '.angular', '.qa-logs', 'storybook-static']);
const walk = (dir, keep) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const file = path.join(dir, e.name);
  return e.isDirectory() ? (SKIP_DIRS.has(e.name) ? [] : walk(file, keep)) : keep(e.name) ? [file] : [];
});
const rel = (file) => path.relative(kit, file);
const noComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

test('[CA-2, rouge sur main] LcNumericInputBase, LcCodeSelectBase et LcCodedItem ne sont plus exportés (public-api et .d.ts du build)', () => {
  const symbols = /\b(?:LcNumericInputBase|LcCodeSelectBase|LcCodedItem)\b/;
  const api = walk(path.join(kit, 'packages', 'angular'), (n) => n === 'public-api.ts');
  assert.ok(api.length > 0);
  const dist = path.join(kit, 'dist', 'ui-angular');
  assert.ok(existsSync(dist), 'dist/ui-angular absent : construire le kit d\'abord (npm run build)');
  const types = walk(dist, (n) => n.endsWith('.d.ts'));
  assert.ok(types.length > 0, 'aucun .d.ts dans dist/ui-angular');
  const found = [...api, ...types].filter((f) => symbols.test(noComments(readFileSync(f, 'utf8')))).map(rel);
  assert.deepEqual(found, []);
});

test('[CA-1, rouge sur main] date-input et date-range-input ne déclarent ni toggle, ni close, ni overlayRef', () => {
  // Une déclaration : membre introduit par un modificateur (un appel `this.close(…)` ou un gabarit `x.toggle()` n'en est pas une).
  const declaration = /^\s*(?:(?:private|protected|public|readonly|async)\s+)+(toggle|close|overlayRef)\b\s*[(:=?;]/gm;
  const found = ['date-input.component.ts', 'date-range-input.component.ts'].flatMap((name) => {
    const file = path.join(kit, 'packages', 'angular', 'forms', 'src', 'date-input', name);
    return [...noComments(readFileSync(file, 'utf8')).matchAll(declaration)].map((m) => `${name} : ${m[1]}`);
  });
  assert.deepEqual(found, []);
});

test('[CA-4, rouge sur main] dialog.component.css : chaque déclaration commune (titre, actions, :empty) est dans un seul bloc', () => {
  const css = noComments(readFileSync(path.join(kit, 'packages', 'angular', 'overlay', 'src', 'dialog', 'dialog.component.css'), 'utf8'));
  const groups = { titre: /__title\b/, actions: /__actions\b(?!:)/, vide: /__actions:empty/ };
  const seen = {};
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const list = selectors.split(',').map((s) => s.trim());
    for (const [group, re] of Object.entries(groups)) {
      if (!list.some((s) => re.test(s))) continue;
      for (const declaration of body.split(';').map((d) => d.replace(/\s+/g, ' ').trim()).filter(Boolean)) ((seen[group] ??= {})[declaration] ??= []).push(list.join(', '));
    }
  }
  assert.ok(Object.keys(seen).length === 3, 'titre, actions et :empty doivent tous exister dans le CSS');
  const repeated = Object.entries(seen).flatMap(([group, declarations]) => Object.entries(declarations).filter(([, blocks]) => blocks.length > 1).map(([d, blocks]) => `${group} : « ${d} » dans ${blocks.length} blocs (${blocks.join(' | ')})`));
  assert.deepEqual(repeated, []);
});

test('[CA-5, rouge sur main] aucun `provide: LC_DATE_PICKER` dans les *.stories.ts hors .storybook/story-helpers.ts, qui porte withDatePicker', () => {
  const helpers = path.join(kit, '.storybook', 'story-helpers.ts');
  const stories = [...walk(path.join(kit, 'packages'), (n) => n.endsWith('.stories.ts')), ...walk(path.join(kit, '.storybook'), (n) => n.endsWith('.stories.ts'))];
  assert.ok(stories.length > 0);
  const found = stories.filter((f) => /provide:\s*LC_DATE_PICKER\b/.test(noComments(readFileSync(f, 'utf8')))).map(rel);
  assert.deepEqual(found, []);
  assert.match(readFileSync(helpers, 'utf8'), /\bwithDatePicker\b/);
});
