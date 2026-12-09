// Le fond posé par l'intégrateur (--lc-message-composer-background) prime sur le fond opaque de la boîte dans le pied du fil.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('boîte dans le pied du fil : --lc-message-composer-background d\'abord, puis content-fill-solid', () => {
  const css = readFileSync('packages/angular/styles/ui-angular.css', 'utf8');
  const rule = css.match(/\.lc-message-thread__foot \.lc-message-composer__box\.lc-message-composer__box \{([^}]*)\}/);
  assert.ok(rule, 'règle introuvable');
  assert.match(rule[1], /background-color:\s*var\(--lc-message-composer-background,\s*var\(--lc-sys-material-content-fill-solid/);
});
