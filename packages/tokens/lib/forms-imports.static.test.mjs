// CA-6 (docs/specs/2026-12-cartes-et-icones.md) : `forms` n'importe aucun autre point d'entrée secondaire du kit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { PACKAGE_ROOT } from './tokens.mjs';

const dir = path.resolve(PACKAGE_ROOT, '..', 'angular', 'forms', 'src');
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /(?<!\.stories|\.spec)\.ts$/.test(e.name) ?[path.join(d, e.name)] : []));

test('CA-6 : forms ne dépend que du point d\'entrée principal', () => {
  const files = walk(dir);
  const offenders = files.filter((file) => /from\s+'@lionelcointot\/ui-angular\/(?!forms)/.test(readFileSync(file, 'utf8')));
  assert.ok(files.length > 20, `fichiers lus : ${files.length}`);
  assert.deepEqual(offenders.map((file) => path.relative(dir, file)), []);
});
