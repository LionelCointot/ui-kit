// T12 (docs/specs/2026-12-effets-et-decor.md, DESIGN.md « Coins concentriques ») : rayon intérieur = rayon extérieur − marge, rayon borné pour une boîte qui grandit, zone sûre comptée une fois par la barre d'onglets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const read = (p) => strip(readFileSync(`packages/angular/${p}`, 'utf8'));
const composer = read('forms/src/message-composer/message-composer.component.css');
const thread = read('feedback/src/message-thread/message-thread.component.css');

test('boîte de saisie : rayon borné à la moitié de la hauteur d\'une ligne, même formule dans le pied flottant', () => {
  const half = /calc\(var\(--lc-sys-control-height-md\) \/ 2 \+ var\(--lc-sys-space-1\) \+ var\(--lc-message-composer-border-width, var\(--lc-sys-border-width-thin\)\)\)/;
  assert.match(composer, /border-radius: min\(var\(--lc-message-composer-radius, var\(--lc-sys-radius-lg\)\), calc\(/);
  assert.match(composer, half);
  assert.match(thread, /border-radius: calc\(min\(var\(--lc-message-composer-radius, var\(--lc-sys-radius-lg\)\), /);
  assert.match(thread, half);
});
