// Spec 2026-12-textes-longs-et-alignement, CA-14 / §9.4 : chaque composant de §5.4 a une story nommée « Textes longs ».
// Pour une tâche suivante (T3 à T6b), ajouter sa ligne ci-dessous : [libellé, fichier des stories du composant].
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '../..');
const COMPOSANTS = [
  ['lc-card-header', 'packages/angular/layout/src/stories/card.stories.ts'], // T2
  ['lc-grid + lc-card', 'packages/angular/layout/src/stories/grid.stories.ts'], // T2
  ['lc-badge', 'packages/angular/feedback/src/stories/badge.stories.ts'], // T3
  ['lc-kpi-card', 'packages/angular/data/src/stories/kpi-card.stories.ts'], // T3
  ['lc-segmented-control', 'packages/angular/forms/src/stories/segmented-control.stories.ts'], // T3
  ['lc-description-list', 'packages/angular/data/src/stories/description-list.stories.ts'], // T4
  ['lcNavItem', 'packages/angular/navigation/src/stories/nav-item.stories.ts'], // T5
  ['lcNavGroup', 'packages/angular/navigation/src/stories/nav-group.stories.ts'], // T5
  ['lc-data-table', 'packages/angular/data/src/stories/data-table.stories.ts'], // T6a, id data-data-table--long-texts
  ['lc-table', 'packages/angular/data/src/stories/table.stories.ts'], // T6b, id data-table--long-texts
  ['lc-tree-table', 'packages/angular/data/src/stories/tree-table.stories.ts'], // T6b, id data-tree-table--long-texts
  ['lc-activity-feed', 'packages/angular/data/src/stories/activity-feed.stories.ts'], // T6b, id data-activity-feed--long-texts
];
const uncomment = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

for (const [label, file] of COMPOSANTS) {
  test(`CA-14 ${label} : story « Textes longs » dans ${file}`, () => {
    const source = uncomment(readFileSync(resolve(root, file), 'utf8'));
    assert.match(source, /export const \w+\s*:\s*Story\s*=\s*\{\s*name:\s*['"]Textes longs['"]/, `aucune story « Textes longs » dans ${file}`);
  });
}
