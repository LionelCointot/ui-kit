// CT-CA-6 (statique) : `lcMarquee` est interne au kit, aucun point d'entrée ne l'exporte.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../packages/angular');
const publicApis = (dir) => readdirSync(dir).flatMap((name) => {
  const file = path.join(dir, name);
  if (name === 'node_modules' || name === 'dist') return [];
  if (statSync(file).isDirectory()) return publicApis(file);
  return name === 'public-api.ts' ? [file] : [];
});

test('CT-CA-6 : lcMarquee n\'apparaît dans aucun public-api.ts', () => {
  const files = publicApis(root);
  assert.ok(files.length >= 9, `${files.length} public-api.ts trouvés`);
  for (const file of files) assert.doesNotMatch(readFileSync(file, 'utf8'), /marquee/i, file);
});
