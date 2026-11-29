// CA-6 (docs/specs/2026-12-cartes-et-icones.md) : `forms` n'importe aucun autre point d'entrée secondaire du kit.
// Ce test vit ici parce que les specs Angular tournent sans les types Node (pas de `node:fs`) ; les autres tests statiques du kit
// (CSS, mouvement) sont déjà dans `packages/tokens/lib` et se lancent par `npm test --workspace @lionelcointot/ui-tokens`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { PACKAGE_ROOT } from './tokens.mjs';

const dir = path.resolve(PACKAGE_ROOT, '..', 'angular', 'forms', 'src');
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /(?<!\.stories|\.spec)\.ts$/.test(e.name) ?[path.join(d, e.name)] : []));

test('CA-6 : forms ne dépend que du point d\'entrée principal', () => {
  const files = walk(dir);
  const bare = /["']@lionelcointot\/ui-angular\/(?!forms)/; // import, export from et import('…'), guillemets simples ou doubles
  const relative = /["'](\.\.\/)+[\w./-]*["']/g;
  const leavesForms = (file) => (readFileSync(file, 'utf8').match(relative) ?? []).some((spec) => {
    const target = path.resolve(path.dirname(file), spec.slice(1, -1));
    return path.relative(dir, target).startsWith('..');
  });
  const offenders = files.filter((file) => bare.test(readFileSync(file, 'utf8')) || leavesForms(file));
  assert.ok(files.length > 20, `fichiers lus : ${files.length}`);
  assert.deepEqual(offenders.map((file) => path.relative(dir, file)), []);
});
