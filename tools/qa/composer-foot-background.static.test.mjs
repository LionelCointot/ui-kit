// Décision du 2026-12-11 : sous une matière translucide, la boîte de saisie du pied du fil a le fond plein (-solid) des contenus (on y tape du texte). Le report de la matière pose --lc-message-composer-background sur la racine : s'il passait avant -solid, il rendrait la boîte translucide.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('boîte dans le pied du fil : content-fill-solid d\'abord, puis --lc-message-composer-background', () => {
  const css = readFileSync('packages/angular/styles/ui-angular.css', 'utf8');
  const rule = css.match(/\.lc-message-thread__foot \.lc-message-composer__box\.lc-message-composer__box \{([^}]*)\}/);
  assert.ok(rule, 'règle introuvable');
  assert.match(rule[1], /background-color:\s*var\(--lc-sys-material-content-fill-solid,\s*var\(--lc-message-composer-background,/);
});
