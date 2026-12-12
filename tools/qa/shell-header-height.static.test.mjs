// L'en-tête et la barre de page se remplacent sur téléphone : leur hauteur minimale compte la bordure, sinon la page saute d'un pixel au changement.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const css = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../packages/angular/layout/src/app-shell/app-shell.component.css'), 'utf8');
const MIN_HEIGHT = 'min-height: calc(var(--lc-sys-control-height-md) + var(--lc-sys-space-4) + var(--lc-sys-border-width-thin));';

for (const selector of ['.lc-shell__header', '.lc-shell__page-bar']) {
  test(`${selector} : min-height = contrôle md + espace 4 + bordure fine`, () => {
    const block = css.match(new RegExp(`^${selector} \\{[^}]*\\}`, 'm'))?.[0] ?? '';
    assert.ok(block.includes(MIN_HEIGHT), block);
  });
}
