// CA-7 (spec 2026-12-cadre-menu-en-place) : les lignes de `app-shell.component.css` ajoutées depuis `main` n'ont ni couleur littérale ni taille en dur ;
// l'entrée `navSticky` est documentée dans le composant, et reprise par le catalogue. Avant le code, le test échoue : aucune règle `lc-shell__nav--sticky` n'existe.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CSS = 'packages/angular/layout/src/app-shell/app-shell.component.css';
const read = (file) => readFileSync(path.join(root, file), 'utf8');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });

/** Lignes ajoutées au fichier depuis le point de départ de la branche, commentaires retirés. */
const addedLines = () => {
  const base = git('merge-base', 'main', 'HEAD').trim();
  return git('diff', '--unified=0', base, '--', CSS).split('\n')
    .filter((l) => l.startsWith('+') && !l.startsWith('+++')).map((l) => l.slice(1))
    .map((l) => l.replace(/\/\*.*?\*\//g, '')).filter((l) => !/^\s*(\/\*|\*)/.test(l) && l.trim() !== '');
};

test('CA-7 le menu en place a sa règle, sur la classe lc-shell__nav--sticky', () => {
  const css = read(CSS);
  assert.match(css, /\.lc-shell__nav--sticky\s*\{[^}]*position:\s*sticky/);
  assert.match(css, /\.lc-shell__nav--sticky\s*\{[^}]*align-self:\s*flex-start/);
});

test('CA-7 aucune couleur littérale dans les lignes ajoutées', () => {
  const colors = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(|\b(?:red|green|blue|white|black|gr[ae]y|orange|yellow|purple|pink|transparent)\b/i;
  const bad = addedLines().filter((l) => colors.test(l));
  assert.deepEqual(bad, []);
});

test('CA-7 aucune taille en dur dans les lignes ajoutées (jetons ou unités de fenêtre seulement)', () => {
  const sizes = /(?<![\w.-])-?(?:\d*\.)?[1-9]\d*(?:px|rem|em|pt|pc|cm|mm|in|ch)\b/i;
  const bad = addedLines().filter((l) => sizes.test(l));
  assert.deepEqual(bad, []);
});

test('CA-7 navSticky est documenté (avec la limite de l\'overflow d\'un ancêtre) et repris par le catalogue', () => {
  const ts = read('packages/angular/layout/src/app-shell/app-shell.component.ts');
  const doc = /\/\*\*((?:(?!\*\/)[^])*)\*\/\s*readonly navSticky\b/.exec(ts);
  assert.ok(doc, 'commentaire /** … */ au-dessus de `readonly navSticky`');
  assert.match(doc[1], /overflow/);
  assert.match(read('packages/angular/CATALOGUE.md'), /navSticky/);
});
