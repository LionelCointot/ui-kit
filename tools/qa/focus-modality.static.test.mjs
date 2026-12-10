// Contour de focus au clavier seulement (docs/specs/2026-12-effets-et-decor.md, écart T12) : aucune feuille ne dessine de contour sur `:focus` seul (il s'affiche aussi après un clic),
// la règle globale existe dans la feuille de ui-angular, et tout contour posé sur un parent (`:has(:focus-visible)`) ou un descendant du focus y est nommé.
// Le comportement est prouvé en navigateur : tools/qa/focus-modality-browser.mjs.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '../..');
const lib = join(root, 'packages/angular');
const files = (dir) => readdirSync(dir, { withFileTypes: true, recursive: true }).filter((e) => e.isFile() && e.name.endsWith('.css') && !e.parentPath.includes('node_modules')).map((e) => join(e.parentPath, e.name));
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const rules = (css) => [...strip(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));
const draws = (body) => /(?:^|[;\s])outline\s*:\s*(?!none\b|0\b)\S/.test(body) || /(?:^|[;\s])outline-style\s*:\s*(?!none\b)\S/.test(body);
const all = files(lib).flatMap((f) => rules(readFileSync(f, 'utf8')).map((r) => ({ ...r, file: f.slice(root.length + 1) })));
const globalCss = readFileSync(join(lib, 'styles/ui-angular.css'), 'utf8');
const gate = strip(globalCss).slice(strip(globalCss).indexOf('[data-lc-modality'));

test('aucune règle ne dessine un contour sur :focus seul', () => {
  const bad = all.filter((r) => draws(r.body)).flatMap((r) => r.selector.split(',').map((s) => s.trim()).filter((s) => /:focus(?![-\w])/.test(s)).map((s) => `${r.file} : ${s}`));
  assert.deepEqual(bad, [], 'un contour sur :focus s\'affiche après un clic ; utiliser :focus-visible');
});

test('la règle globale retire les contours après un clic ou un appui, et les posés sur un parent ou un descendant y sont nommés', () => {
  assert.match(gate, /\[data-lc-modality='mouse'\][\s\S]*\[data-lc-modality='touch'\][\s\S]*outline:\s*none\s*!important/, 'règle `data-lc-modality` absente de ui-angular.css');
  const named = [];
  for (const r of all) {
    if (!draws(r.body) || r.body.includes('Highlight')) continue;
    for (const s of r.selector.split(',').map((x) => x.trim())) {
      const parent = /^(.*?):has\(:focus-visible\)/.exec(s)?.[1];
      const child = /:focus-visible\)?\s+([.\w-][^\s:]*)\s*$/.exec(s)?.[1];
      if (parent) named.push([`${r.file} : ${s}`, parent.split(/\s+/).pop()]);
      const within = /^(.*?):focus-within$/.exec(s)?.[1];
      if (within) named.push([`${r.file} : ${s}`, within.split(/\s+/).pop()]);
      if (child) named.push([`${r.file} : ${s}`, child]);
    }
  }
  // Cadres de champs : l'hôte de chaque composant qui charge field-frame.css doit être nommé (la feuille ne le connaît pas : `:host(:focus-within)`).
  for (const f of readdirSync(lib, { withFileTypes: true, recursive: true }).filter((e) => e.isFile() && e.name.endsWith('.component.ts') && !e.parentPath.includes('node_modules'))) {
    const ts = readFileSync(join(f.parentPath, f.name), 'utf8');
    const tag = /selector:\s*'(lc-[\w-]+)'/.exec(ts)?.[1];
    if (tag && ts.includes('field-frame.css')) named.push([`${f.name} (field-frame.css)`, tag]);
  }
  assert.ok(named.length >= 6, 'les cas connus (carte de choix, pastille d\'icône, piste d\'interrupteur, cadres de champs) ne sont plus repérés : revoir ce test');
  assert.deepEqual(named.filter(([, target]) => !gate.includes(target)).map(([where]) => where), [], 'contour sur un parent ou un descendant du focus absent de la règle globale');
});

test('au toucher seulement, champs de texte et cadres de champ perdent aussi leur contour (la souris garde le sien)', () => {
  const touch = rules(globalCss).find((r) => r.selector.startsWith(":root[data-lc-modality='touch']"));
  assert.ok(touch && /outline:\s*none\s*!important/.test(touch.body), 'règle `touch` absente de ui-angular.css');
  for (const name of ['textarea', '[contenteditable]', 'input:not(', 'lc-password-input', '.lc-combobox__frame', '.lc-message-composer__box']) assert.ok(touch.selector.includes(name), `${name} absent de la règle touch`);
  assert.doesNotMatch(touch.selector, /mouse/, 'la souris garde le contour des champs de texte');
});

test('provideLcUiKit pose la modalité (sans lui, :focus-visible du navigateur reste seul)', () => {
  assert.match(readFileSync(join(lib, 'src/lib/core/provide-ui-kit.ts'), 'utf8'), /provideLcInputModality\(\)/);
});

// Listes recopiées : `:read-write` ne les remplace pas (il retirerait le contour d'un champ en lecture seule), donc les copies sont comparées.
const balanced = (text, from) => { let depth = 0; for (let i = from; i < text.length; i++) { if (text[i] === '(') depth++; else if (text[i] === ')' && --depth === 0) return text.slice(from, i + 1); } return ''; };
const types = (text) => [...text.matchAll(/\[type='([a-z]+)'\]/g)].map((m) => m[1]).sort().join(',');

test('types de champs de texte : les quatre copies (TEXT_ENTRY et trois dans ui-angular.css) excluent les mêmes types', () => {
  const css = strip(globalCss);
  const copies = [...css.matchAll(/input:not\(/g)].map((m) => balanced(css, m.index + 'input:not'.length));
  const ts = readFileSync(join(lib, 'src/lib/core/input-modality.ts'), 'utf8');
  const entry = /const TEXT_ENTRY = "([^"]+)"/.exec(ts)?.[1];
  assert.ok(entry, 'TEXT_ENTRY introuvable');
  assert.equal(copies.length, 3, 'trois copies attendues dans ui-angular.css');
  for (const copy of copies) assert.equal(types(copy), types(entry), `copie différente : ${copy.slice(0, 60)}…`);
  assert.ok(types(entry).split(',').length >= 9);
});

test('cadres de champ : les deux listes de la règle globale nomment les mêmes éléments', () => {
  const lists = [...strip(globalCss).matchAll(/:is\((lc-password-input[^)]*)\)/g)].map((m) => m[1].split(',').map((s) => s.trim()).sort().join(','));
  assert.equal(lists.length, 2);
  assert.equal(lists[0], lists[1]);
});

test('le détecteur d\'info-bulle lit LC_MODALITY_ATTRIBUTE, pas le nom en dur', () => {
  const tip = readFileSync(join(lib, 'overlay/src/tooltip/tooltip.directive.ts'), 'utf8');
  assert.match(tip, /LC_MODALITY_ATTRIBUTE/);
  assert.doesNotMatch(tip, /lcModality|data-lc-modality/);
});
