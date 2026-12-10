// T12 (docs/specs/2026-12-effets-et-decor.md) : la zone sûre de l'iPhone se règle sur ce qui touche le bord de l'écran, pas dans la pilule du pied flottant.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const composer = strip(readFileSync('packages/angular/forms/src/message-composer/message-composer.component.css', 'utf8'));
const thread = strip(readFileSync('packages/angular/feedback/src/message-thread/message-thread.component.css', 'utf8'));
const rule = (css, selector) => {
  const start = css.indexOf(`${selector} {`);
  assert.ok(start >= 0, `règle introuvable : ${selector}`);
  return css.slice(start, css.indexOf('}', start));
};

test('boîte de saisie : la zone sûre passe par --lc-message-composer-safe-bottom, jamais en dur', () => {
  const uses = composer.match(/env\(safe-area-inset-bottom[^)]*\)/g) ?? [];
  assert.ok(uses.length >= 2, 'barre et boîte compacte');
  for (const m of composer.matchAll(/[^;{]*env\(safe-area-inset-bottom[^;]*;/g)) {
    assert.match(m[0], /var\(--lc-message-composer-safe-bottom,\s*env\(safe-area-inset-bottom, 0px\)\)/, m[0]);
  }
});

test('pied flottant : remonte de la zone sûre, journal réserve la place, boîte sans zone sûre', () => {
  const foot = rule(thread, ':host(.lc-message-thread--floating) .lc-message-thread__foot');
  assert.match(foot, /inset-block-end:\s*calc\(var\(--_foot-offset\) \+ var\(--_foot-safe\)\)/);
  assert.match(foot, /--lc-message-composer-safe-bottom:\s*0px/);
  assert.match(rule(thread, ':host(.lc-message-thread--floating) .lc-message-thread__inner'), /var\(--_foot-safe\)/);
});

test('pied flottant : un seul écart réglable (foot-offset), même valeur pour le pied et la réserve du journal', () => {
  assert.match(thread, /--_foot-offset:\s*var\(--lc-message-thread-foot-offset,\s*var\(--lc-message-thread-thread-padding,\s*var\(--lc-sys-space-4\)\)\)/);
  assert.match(rule(thread, ':host(.lc-message-thread--floating) .lc-message-thread__foot'), /inset-block-end:\s*calc\(var\(--_foot-offset\) \+ var\(--_foot-safe\)\)/);
  assert.match(rule(thread, ':host(.lc-message-thread--floating) .lc-message-thread__inner'), /var\(--_foot-size, 0px\) \+ var\(--_foot-offset\) \+ var\(--lc-sys-space-section\)/);
});

test('pied flottant : part de la zone sûre qu\'il recouvre réglable (foot-safe-area-overlap), défaut 0, jamais négative, même valeur pour le journal', () => {
  assert.match(thread, /--_foot-safe:\s*max\(0px, calc\(env\(safe-area-inset-bottom, 0px\) - var\(--lc-message-thread-foot-safe-area-overlap, 0px\)\)\);/);
  assert.match(rule(thread, ':host(.lc-message-thread--floating) .lc-message-thread__inner'), /var\(--_foot-offset\) \+ var\(--lc-sys-space-section\) \+ var\(--_foot-safe\)/);
});
