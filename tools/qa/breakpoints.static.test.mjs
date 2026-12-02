// Test statique J1f-1, O6 / CA-6 : les ruptures de largeur de viewport du kit ne dépendent plus de la taille de police du navigateur.
// Une requête de largeur ne s'écrit ni en `em` ni en `rem` ; dans les familles 768 px et 600 px, seules les formes canoniques sont admises.
// Les `@container` (ex. `lc-grid`) ne sont pas des ruptures de viewport. Les autres seuils en px (479,98 ; 640 ; 840 ; 1024) ne sont pas concernés.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'packages', 'angular');
const SKIP_DIRS = new Set(['node_modules', 'dist', '.angular']);
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const file = path.join(dir, e.name);
  if (e.isDirectory()) return SKIP_DIRS.has(e.name) ? [] : walk(file);
  return /\.(css|ts)$/.test(e.name) && !/\.spec\.ts$/.test(e.name) ? [file] : [];
});
const files = walk(root);
const read = (rel) => readFileSync(path.join(root, rel), 'utf8');

const CANONICAL = new Set(['(max-width: 767.98px)', '(min-width: 768px)', '(max-width: 599.98px)', '(min-width: 600px)']);
const QUERY = /\(\s*(?:min|max)-width\s*:\s*[\d.]+\s*[a-z]*\s*\)/g;
/** Requêtes de largeur d'une ligne `@media`, d'un `matchMedia(` ou d'un `BreakpointObserver` ; les lignes `@container` sont ignorées. */
const queries = (text) => text.split('\n').flatMap((line, i) => (/@container/.test(line) ? [] : [...line.matchAll(QUERY)].map((m) => ({ line: i + 1, query: m[0] }))));
const px = (query) => /^\(\s*(?:min|max)-width\s*:\s*([\d.]+)px\s*\)$/.exec(query)?.[1];
const inFamily = (query) => { const v = Number(px(query)); return (v >= 599 && v < 601) || (v >= 767 && v < 769); };

test('CA-6 [J1f-1] aucune requête de largeur du kit n\'est en em ou en rem', () => {
  const bad = files.flatMap((file) => queries(readFileSync(file, 'utf8')).filter(({ query }) => px(query) === undefined).map(({ line, query }) => `${path.relative(root, file)}:${line} ${query}`));
  assert.ok(files.length > 100, `${files.length} fichiers balayés`);
  assert.deepEqual(bad, []);
});

test('CA-6 [J1f-1] les seuils des familles 768 px et 600 px s\'écrivent sous leur forme canonique (767.98px / 768px, 599.98px / 600px)', () => {
  const bad = files.flatMap((file) => queries(readFileSync(file, 'utf8')).filter(({ query }) => px(query) !== undefined && inFamily(query) && !CANONICAL.has(query)).map(({ line, query }) => `${path.relative(root, file)}:${line} ${query}`));
  assert.deepEqual(bad, []);
});

test('CA-6 [J1f-1] les copies TypeScript du seuil téléphone sont égales entre elles', () => {
  const literal = (rel, re) => { const m = re.exec(read(rel)); assert.ok(m, `${rel} : littéral introuvable`); return m[1]; };
  const phone = literal('layout/src/phone-query.ts', /LC_PHONE_QUERY\s*=\s*'([^']+)'/);
  assert.equal(phone, '(max-width: 767.98px)');
  assert.equal(literal('data/src/data-table/data-table.component.ts', /NARROW\s*=\s*'([^']+)'/), phone);
  const card = literal('overlay/src/sheet/sheet.component.ts', /CARD\s*=\s*'([^']+)'/);
  assert.equal(card, '(min-width: 768px)');
  assert.equal(literal('overlay/src/dialog/sheet-presenter.ts', /matchMedia\('([^']+)'\)/), card);
});

test('CA-6 [J1f-1] le seuil de lc-table (600 px) est le même en TypeScript et dans sa feuille de styles', () => {
  const ts = /matchMedia\('([^']+)'\)/.exec(read('data/src/table/table-shared.ts'))?.[1];
  const css = /@media\s*(\(max-width:[^)]*\))/.exec(read('data/src/table/table.component.css'))?.[1];
  assert.equal(ts, '(max-width: 599.98px)');
  assert.equal(css, ts);
});
