// docs/specs/2026-12-pied-de-tableau-visible.md, CA-9 (export du point d'entrée data) et CA-10 (story « Sticky footer » de Data/Table). Écrit AVANT le code : rouge tant que la directive et la story manquent.
// Les autres volets de CA-9 : entrypoint-imports.test.mjs (aucun import nouveau entre points d'entrée), `npm run catalogue:check`, `npm run tokens:build`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '../..');
const read = (file) => readFileSync(join(root, 'packages/angular/data/src', file), 'utf8');

test('CA-9 LcTableFooterDirective est exportée par le point d\'entrée data (directement ou par un fichier ré-exporté)', () => {
  const api = read('public-api.ts');
  const files = [...api.matchAll(/export \* from '\.\/([^']+)'/g)].map((m) => `${m[1]}.ts`);
  assert.ok(files.some((f) => /export class LcTableFooterDirective\b/.test(read(f))), 'aucun fichier exporté par public-api.ts ne déclare LcTableFooterDirective');
});

test('CA-10 la story « Sticky footer » existe dans Data/Table et emploie lcTableFooter, stickyFooter et cards', () => {
  const src = read('stories/table.stories.ts');
  const story = src.match(/name:\s*'Sticky footer'[\s\S]*?(?=\n(?:export const|const meta)|$)/)?.[0] ?? '';
  assert.ok(story, "aucune story name: 'Sticky footer'");
  for (const needle of ['lcTableFooter', 'stickyFooter', 'cards']) assert.ok(story.includes(needle), `la story n'emploie pas ${needle}`);
});
