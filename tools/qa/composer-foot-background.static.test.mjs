// Décision du 2026-12-11 (annule celle du matin, 1439422) : sous une matière translucide, la boîte de saisie du pied du fil est du verre givré (fond de la matière, flou du thème), comme hors du fil.
// Le report de la matière pose --lc-message-composer-background sur la racine (la teinte, ou son repli plein en transparence réduite, contraste plus fort, sans flou) : il passe avant -solid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync('packages/angular/styles/ui-angular.css', 'utf8');
const rule = css.match(/\.lc-message-thread__foot \.lc-message-composer__box\.lc-message-composer__box \{([^}]*)\}/);

test('boîte dans le pied du fil : --lc-message-composer-background d\'abord, puis content-fill-solid (repli plein)', () => {
  assert.ok(rule, 'règle introuvable');
  assert.match(rule[1], /background-color:\s*var\(--lc-message-composer-background,\s*var\(--lc-sys-material-content-fill-solid,/);
});

test('boîte dans le pied du fil : le flou du thème (jeton de la boîte, puis flou des contenus), none sans matière', () => {
  assert.match(rule[1], /backdrop-filter:\s*var\(--lc-message-composer-backdrop,\s*var\(--lc-sys-material-content-backdrop,\s*none\)\)/);
});
