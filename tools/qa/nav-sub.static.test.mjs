// CA-18 (statique) de docs/specs/2026-12-sous-rubriques-du-menu.md : a) aucune valeur littérale dans les feuilles du menu ; b) aucun import d'`overlay` ni de `layout`, aucun `lcNavItem` dans les gabarits internes ;
// c) libellés en français et en anglais ; d) README (entrées, types, classes). Lancer : node --test tools/qa/nav-sub.static.test.mjs
// a) : par règles (corps des blocs, `var(--…)` neutralisé) ; ne lit pas les conditions `@media`. Feuilles du menu (nav-item : règles de la flèche seulement, le reste est antérieur), et dans `ui-angular.css` les règles des classes du menu.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '../..');
const nav = join(root, 'packages/angular/navigation/src');
const read = (...p) => readFileSync(join(root, ...p), 'utf8');

const rules = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
const literals = (body) => body.replace(/var\(--[\w-]+/g, 'var(').match(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|(?<![\w.-])\d*\.?\d+(?:px|rem|em|ms|s)\b/g) ?? [];

test('CA-18a : feuilles du menu sans couleur, durée ni longueur littérale', () => {
  const sheets = [
    ...[['nav-arrow', /./], ['nav-item', /arrow|has-sub/], ['nav-list', /./]].map(([n, only]) => ({ file: `nav-list/${n}.component.css`, css: readFileSync(join(nav, 'nav-list', `${n}.component.css`), 'utf8'), only })),
    { file: 'styles/ui-angular.css', css: read('packages/angular/styles/ui-angular.css'), only: /lc-nav-panel|lc-nav-sub-item|lc-nav-item__arrow|lc-nav-list(--level|__)/ },
  ];
  let checked = 0;
  for (const { file, css, only } of sheets) {
    for (const { selector, body } of rules(css).filter((r) => only.test(r.selector))) {
      checked += 1;
      assert.deepEqual(literals(body), [], `${file} : ${selector}`);
    }
  }
  assert.ok(checked > 30, `${checked} règles lues`);
});

test('CA-18b : navigation/src n\'importe ni overlay ni layout (hors stories et tests) ; les gabarits internes ne rendent aucun lcNavItem', () => {
  const sources = readdirSync(nav, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && /\.ts$/.test(f.name) && !/\.(spec|stories)\.ts$|\.stories\./.test(f.name)).map((f) => join(f.parentPath, f.name));
  assert.ok(sources.length > 10);
  for (const file of sources) {
    const text = readFileSync(file, 'utf8');
    assert.doesNotMatch(text, /ui-angular\/(overlay|layout)|\.\.\/\.\.\/(overlay|layout)\//, file);
    for (const [, tpl] of text.matchAll(/template:\s*`([\s\S]*?)`/g)) {
      if (!/nav-list\/(nav-list|nav-arrow)\./.test(file.replace(/\\/g, '/')) && !/nav-sub\.ts$/.test(file)) continue;
      assert.doesNotMatch(tpl.replace(/<!--[\s\S]*?-->/g, ''), /lcNavItem/i, `${file} : gabarit interne`);
    }
  }
});

test('CA-18c : navSubItemsOf et navBackFrom existent en français et en anglais', () => {
  const labels = read('packages/angular/src/lib/core/labels.ts');
  for (const key of ['navSubItemsOf', 'navBackFrom']) assert.equal([...labels.matchAll(new RegExp(`^\\s+${key}: \\(name\\) =>`, 'gm'))].length, 2, key);
});

test('CA-18d : le README de navigation décrit les entrées, les types et les noms de classes', () => {
  const readme = readFileSync(join(nav, 'nav-list/README.md'), 'utf8');
  const names = ['subItems', 'subNav', 'subItemTemplate', 'LcNavSubItem', 'LcNavSubItemContext', 'lc-nav-item__arrow', 'lc-nav-panel', 'lc-nav-panel--icons', 'lc-nav-panel__title', 'lc-nav-sub-item', 'lc-nav-sub-item--open', 'lc-nav-sub-item--active', 'lc-nav-sub-item--ancestor', 'lc-nav-sub-item__arrow', 'lc-nav-list--level', 'lc-nav-list__level', 'lc-nav-list__back', 'lc-nav-list__sub-list', 'lc-nav-sub-item__enter'];
  for (const n of names) assert.ok(readme.includes(n), `README : « ${n} » absent`);
});
