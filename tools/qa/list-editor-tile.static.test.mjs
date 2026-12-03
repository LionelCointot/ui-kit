// docs/specs/2026-12-liste-retrait-et-tuile.md : CA-9 (constante dans la liste blanche du contrôle des valeurs en dur), CA-13 (story « Removable », catalogue).
// Écrit AVANT le code : rouge tant que la constante, l'entrée de liste blanche et la story manquent. `npm run catalogue:check` (fraîcheur) se lance à part.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '../..');
const forms = join(root, 'packages/angular/forms/src');
const read = (file) => readFileSync(join(root, file), 'utf8');

test('CA-9 LC_LIST_EDITOR_TOUCH_DRAG_DELAY = 300 est déclarée, et inscrite en « permanent » dans la liste blanche de motion.static.test.mjs', () => {
  const dir = join(forms, 'list-editor');
  const file = readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.endsWith('.spec.ts')).find((f) => /const LC_LIST_EDITOR_TOUCH_DRAG_DELAY\s*=\s*300\b/.test(readFileSync(join(dir, f), 'utf8')));
  assert.ok(file, 'aucune constante LC_LIST_EDITOR_TOUCH_DRAG_DELAY = 300 dans forms/src/list-editor');
  const entry = read('packages/tokens/lib/motion.static.test.mjs').split('\n').find((l) => l.includes('LC_LIST_EDITOR_TOUCH_DRAG_DELAY'));
  assert.ok(entry, 'aucune entrée de liste blanche pour LC_LIST_EDITOR_TOUCH_DRAG_DELAY');
  assert.ok(entry.includes(`forms/src/list-editor/${file}`) && entry.includes("tache: 'permanent'"), `entrée à corriger (fichier ${file}, permanent) : ${entry.trim()}`);
});

test('CA-13 story « Removable » dans Forms/List editor, et removable / remove dans le catalogue', () => {
  assert.match(read('packages/angular/forms/src/stories/list-editor.stories.ts'), /export const Removable\b[\s\S]*?name:\s*'Removable'|name:\s*'Removable'/);
  const line = read('packages/angular/CATALOGUE.md').split('\n').find((l) => l.startsWith('| `lc-list-editor`')) ?? '';
  assert.match(line, /\bremovable\b/);
  assert.match(line, /\bremove\b/);
  assert.match(line, /\btouchDragDelay\b/);
});
