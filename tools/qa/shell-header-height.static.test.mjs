// `--_line` est la bordure fine, nulle quand le cadre flotte (`shell.gap`) ; l'écart en haut et en bas de la plaque s'y ajoute, le même pour l'en-tête et pour la barre qui le remplace.
// L'en-tête et la barre de page se remplacent sur téléphone : leur hauteur minimale compte la bordure (en border-box), sinon la page saute d'un pixel au changement. Garde bon marché de la barre de page, que la preuve en navigateur (page-header-browser.mjs) ne mesure pas.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const css = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../packages/angular/layout/src/app-shell/app-shell.component.css'), 'utf8');
const LINE = '--_line: max(0px, calc(var(--lc-sys-border-width-thin) - var(--_gap)));';
const BASE = 'min-height: calc(var(--lc-sys-control-height-md) + var(--lc-sys-space-4) + var(--_line)';
const PLATE = `${BASE} + 2 * var(--lc-shell-gap-block));`;

for (const [selector, minHeight] of [['.lc-shell__header', PLATE], ['.lc-shell__page-bar', `${BASE});`], ['.lc-shell__page-bar--top', PLATE]]) {
  test(`${selector} : border-box, min-height = contrôle md + espace 4 + bordure fine`, () => {
    assert.ok(css.includes(LINE));
    const block = css.match(new RegExp(`^${selector} \\{[^}]*\\}`, 'm'))?.[0] ?? '';
    if (!selector.endsWith('--top')) assert.ok(block.includes('box-sizing: border-box;'), block); // `--top` est aussi `.lc-shell__page-bar`
    assert.ok(block.includes(minHeight), block);
  });
}
