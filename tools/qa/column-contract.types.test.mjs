// Test statique J1f-1, CA-5 : le volet de types du contrat de colonne (`LcColumnBase`, `@ts-expect-error` sur `key` et `label`), vérifié par `tsc`
// sur `tools/qa/types/column-contract.fixture.ts`. Hors Vitest : un `@ts-expect-error` inutile avant T2 y casserait la compilation de tous les tests.
// Demande `npm run build` (les points d'entrée sont lus dans `dist/ui-angular`).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

test('CA-5 [J1f-1] un même tableau de colonnes se type pour lc-table et lc-data-table ; `key` et `label` sont refusés', () => {
  try {
    execFileSync(path.join(root, 'node_modules', '.bin', 'tsc'), ['-p', 'tools/qa/types/tsconfig.json', '--noEmit'], { cwd: root, encoding: 'utf8', stdio: 'pipe' });
  } catch (e) {
    assert.fail(`tsc : ${e.stdout || e.message}`);
  }
});
