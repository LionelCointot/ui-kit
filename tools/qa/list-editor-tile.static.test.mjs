// docs/specs/2026-12-liste-retrait-et-tuile.md : CA-13 (story « Removable », catalogue). `npm run catalogue:check` (fraîcheur) se lance à part.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '../..');
const read = (file) => readFileSync(join(root, file), 'utf8');

test('CA-13 story « Removable » dans Forms/List editor, et removable / remove dans le catalogue', () => {
  assert.match(read('packages/angular/forms/src/stories/list-editor.stories.ts'), /export const Removable\b[\s\S]*?name:\s*'Removable'|name:\s*'Removable'/);
  const line = read('packages/angular/CATALOGUE.md').split('\n').find((l) => l.startsWith('| `lc-list-editor`')) ?? '';
  assert.match(line, /\bremovable\b/);
  assert.match(line, /\bremove\b/);
  assert.match(line, /\btouchDragDelay\b/);
});
