// Portée de couleurs de l'en-tête (spec 2026-12-cadre-couleurs-d-entete) : CA-11 (statique), CA-12, contrôle de la story de CA-13.
// CE QUE LE TEST ATTEND DU CODE (contrat, le développeur ne le change pas, il le signale) :
//  - bloc de portée dans packages/angular/styles/ui-angular.css, entre deux lignes de commentaire `/* lc-scope:start */` et `/* lc-scope:end */` (une fois chacune) ;
//  - dans ce bloc : aucune couleur littérale (hexadécimal, rgb()/hsl()/…, nom de couleur) ; aucun `%` hors des cinq déclarations `--_mix-<nom>: <n>%` ;
//    chaque sélecteur de règle (at-rules `@media` comprises) est fait de groupes `:where(…)` seulement, éventuellement reliés par des combinateurs (spécificité nulle) ;
//  - forces des mélanges : constante `SCOPE_MIX` exportée par packages/tokens/lib/scope-mix.mjs, `{ sunken: 12, muted: 15, subtle: 30, border: 25, 'border-strong': 65 }` ;
//    le bloc déclare `--_mix-sunken`, `--_mix-muted`, `--_mix-subtle`, `--_mix-border`, `--_mix-border-strong` à ces valeurs en `%` ;
//  - jetons de composant (liste fermée : tout jeton `$type: "color"` de packages/tokens/src/components/input.tokens.json) : pour chacun, le bloc déclare `--lc-input-<nom>:`
//    et un alias de la valeur de la page `--_page-input-<nom>` ;
//  - JSDoc de `lc-app-shell` (app-shell.component.ts) et packages/angular/CATALOGUE.md citent `--lc-shell-header-color`, `--lc-shell-header-accent`, `--lc-shell-header-on-accent` ;
//  - story : packages/angular/layout/src/stories/app-shell.stories.ts contient `name: 'Themed header'` et, dans son code, les quatre propriétés `--lc-shell-header-*`, `lcInput`, `lc-avatar`, `lcPageHeader` ;
//    l'axe se lance par `node tools/qa/storybook-browser.mjs axe app-shell--themed-header` (Storybook statique construit), clair et sombre.
//   node --test tools/qa/cadre-couleurs.static.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (...segments) => readFileSync(path.join(root, ...segments), 'utf8');
const css = read('packages', 'angular', 'styles', 'ui-angular.css');
const withoutComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '');

/** Bloc de portée sans commentaires ; échoue si les repères manquent ou ne sont pas uniques. */
function scopeBlock() {
  assert.equal(css.split('/* lc-scope:start */').length, 2, 'repère `/* lc-scope:start */` absent ou en double dans ui-angular.css');
  assert.equal(css.split('/* lc-scope:end */').length, 2, 'repère `/* lc-scope:end */` absent ou en double dans ui-angular.css');
  const block = css.slice(css.indexOf('/* lc-scope:start */'), css.indexOf('/* lc-scope:end */'));
  assert.ok(block.length > 0, 'repères dans le désordre');
  return withoutComments(block);
}

/** Sélecteurs de toutes les règles (at-rules parcourues), le texte d'un bloc `{…}` étant lu par accolades équilibrées. */
function selectors(text) {
  const found = [];
  let rest = text;
  for (;;) {
    const open = rest.indexOf('{');
    if (open < 0) return found;
    const prelude = rest.slice(rest.lastIndexOf(';', open) + 1, open).trim();
    let depth = 0;
    let close = open;
    for (; close < rest.length; close++) { if (rest[close] === '{') depth++; else if (rest[close] === '}' && --depth === 0) break; }
    if (prelude.startsWith('@')) found.push(...selectors(rest.slice(open + 1, close)));
    else found.push(...splitList(prelude));
    rest = rest.slice(close + 1);
  }
}
const splitList = (list) => {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    if ('([' .includes(list[i])) depth++;
    else if (')]'.includes(list[i])) depth--;
    else if (list[i] === ',' && depth === 0) { out.push(list.slice(start, i).trim()); start = i + 1; }
  }
  return [...out, list.slice(start).trim()].filter(Boolean);
};
/** Spécificité nulle : une fois retirés les groupes `:where(…)` (parenthèses équilibrées), il ne reste que des espaces, combinateurs ou `*`. */
const fullyWhere = (selector) => {
  let out = '';
  for (let i = 0; i < selector.length;) {
    if (selector.startsWith(':where(', i)) {
      let depth = 0;
      i += ':where'.length;
      do { if (selector[i] === '(') depth++; else if (selector[i] === ')') depth--; i++; } while (depth > 0 && i < selector.length);
    } else out += selector[i++];
  }
  return /^[\s>+~*]*$/.test(out) && selector.includes(':where(');
};

test('CA-12 : chaque sélecteur du bloc de portée est entièrement sous :where() (spécificité nulle)', () => {
  const found = selectors(scopeBlock());
  assert.ok(found.length > 0, 'aucune règle dans le bloc de portée');
  assert.deepEqual(found.filter((selector) => !fullyWhere(selector)), []);
});

test('CA-12 : aucune couleur en dur dans le bloc de portée', () => {
  const block = scopeBlock();
  assert.doesNotMatch(block, /#[0-9a-f]{3,8}\b/i);
  assert.doesNotMatch(block, /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/);
  assert.doesNotMatch(block, /\b(?:white|black|red|green|blue|gray|grey|yellow|orange|purple|pink|silver|navy|teal|aqua|maroon)\b/i);
});

test('CA-12 : aucun pourcentage en dur hors des cinq forces --_mix-*', () => {
  const lines = scopeBlock().split(/[;{}]/).map((line) => line.trim()).filter((line) => line.includes('%'));
  assert.deepEqual(lines.filter((line) => !/^--_mix-(?:sunken|muted|subtle|border|border-strong):\s*\d+%$/.test(line)), []);
});

test('CA-12 : les cinq forces du CSS sont égales à la constante SCOPE_MIX de l\'outil', async () => {
  const { SCOPE_MIX } = await import(pathToFileURL(path.join(root, 'packages', 'tokens', 'lib', 'scope-mix.mjs')));
  assert.deepEqual(Object.keys(SCOPE_MIX).sort(), ['border', 'border-strong', 'muted', 'subtle', 'sunken']);
  const block = scopeBlock();
  for (const [name, percent] of Object.entries(SCOPE_MIX)) {
    assert.match(block, new RegExp(`--_mix-${name}:\\s*${percent}%`), `--_mix-${name}: ${percent}%`);
  }
});

test('CA-11 : chaque jeton de couleur de input.tokens.json est redéclaré dans la portée, avec son alias de la page', () => {
  const tokens = JSON.parse(read('packages', 'tokens', 'src', 'components', 'input.tokens.json')).input;
  const colors = Object.entries(tokens).filter(([, token]) => token.$type === 'color').map(([name]) => name);
  assert.deepEqual(colors.sort(), ['background', 'border', 'border-invalid'], 'la liste fermée de la spec a changé : mettre à jour la spec et la portée');
  const block = scopeBlock();
  for (const name of colors) {
    assert.match(block, new RegExp(`--lc-input-${name}\\s*:`), `--lc-input-${name} redéclaré dans la portée`);
    assert.match(block, new RegExp(`--_page-input-${name}\\s*:`), `alias --_page-input-${name}`);
  }
});

test('CA-12 : les trois propriétés nouvelles sont dans la JSDoc de lc-app-shell et dans le catalogue', () => {
  const component = read('packages', 'angular', 'layout', 'src', 'app-shell', 'app-shell.component.ts');
  const catalogue = read('packages', 'angular', 'CATALOGUE.md');
  for (const property of ['--lc-shell-header-color', '--lc-shell-header-accent', '--lc-shell-header-on-accent']) {
    assert.ok(component.includes(property), `${property} dans la JSDoc`);
    assert.ok(catalogue.includes(property), `${property} dans le catalogue`);
  }
});

test('CA-13 : la story « Themed header » existe dans app-shell.stories.ts avec les éléments attendus', () => {
  const stories = read('packages', 'angular', 'layout', 'src', 'stories', 'app-shell.stories.ts');
  assert.match(stories, /name:\s*'Themed header'/);
  for (const needle of ['--lc-shell-header-background', '--lc-shell-header-color', '--lc-shell-header-accent', '--lc-shell-header-on-accent', 'lcInput', 'lc-avatar', 'lcPageHeader']) {
    assert.ok(stories.includes(needle), `${needle} dans les stories du shell`);
  }
});
