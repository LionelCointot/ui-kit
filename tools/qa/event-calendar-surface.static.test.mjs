// Ce qui est collé dans lc-event-calendar prend le fond de la surface qui le porte : la carte le dit, le calendrier le lit.
// Lancer : node --test tools/qa/event-calendar-surface.static.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const angular = join(resolve(import.meta.dirname, '../..'), 'packages/angular');
const css = (file) => readFileSync(join(angular, file), 'utf8');

test('lc-card dit sa surface, la grille d’heures la lit, avec la page en repli', () => {
  assert.match(css('layout/src/card/card.component.css'), /--lc-surface-background:[^;]*var\(--lc-card-background,/);
  const hours = css('calendar/src/event-calendar/hours-view.component.css');
  assert.match(hours, /var\(--lc-surface-background, var\(--lc-sys-color-background\)\)/);
  assert.doesNotMatch(hours, /--lc-card-background/);
});

test('une heure descend à 2rem à la souris, pour que 8 h à 19 h tiennent dans la hauteur par défaut', () => {
  assert.match(css('calendar/src/event-calendar/hours-view.component.css'), /--lc-event-calendar-hour-height, 2rem\)/);
});

test('dialogue, panneau latéral et feuille disent aussi leur surface, et la carte la suit au survol', () => {
  const dialog = css('overlay/src/dialog/dialog.component.css');
  assert.equal(dialog.match(/--lc-surface-background:/g)?.length, 4); // dialogue, en feuille (héritée), panneau latéral, tiroir non modal
  assert.match(css('overlay/src/sheet/sheet.component.css'), /--lc-surface-background:/);
  assert.equal(css('layout/src/card/card.component.css').match(/--lc-surface-background:/g)?.length, 2);
});

test('un seul gabarit de barre et de « + n » pour le mois et la bande', () => {
  for (const view of ['month-view', 'hours-view']) {
    const code = css(`calendar/src/event-calendar/${view}.component.ts`);
    assert.match(code, /<lc-calendar-bars/);
    assert.doesNotMatch(code, /lc-event-calendar__more"/);
  }
});
