// docs/specs/2026-12-depot-de-fichier-en-ligne.md, contrôles statiques de T0 : CA-13 (pas d'innerHTML), CA-14 (aucune chaîne visible en dur dans le gabarit), CA-21 (imports, feuille sans valeur en dur, export).
// Écrits avant le code : rouges tant que packages/angular/forms/src/file-slot/ n'existe pas. `tools/qa/entrypoint-imports.test.mjs` couvre déjà les imports entre points d'entrée en général.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '../..');
const slotDir = join(root, 'packages/angular/forms/src/file-slot');
const sources = () => {
  assert.ok(existsSync(slotDir), 'packages/angular/forms/src/file-slot/ n\'existe pas');
  const files = readdirSync(slotDir).filter((f) => !/\.(spec|stories)\.ts$/.test(f) && /\.(ts|css|html)$/.test(f)).map((f) => [f, readFileSync(join(slotDir, f), 'utf8')]);
  assert.ok(files.some(([n]) => n === 'file-slot.component.ts'), 'file-slot.component.ts n\'existe pas'); // sans quoi les contrôles passeraient à vide
  return files;
};
const uncomment = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

test('CA-13 aucune source de file-slot/ ne contient innerHTML (ni outerHTML, ni bypassSecurityTrust)', () => {
  for (const [name, code] of sources()) assert.doesNotMatch(uncomment(code), /innerHTML|outerHTML|bypassSecurityTrust/, name);
});

test('CA-21 file-slot/ n\'importe ni file-upload/ ni un autre point d\'entrée', () => {
  for (const [name, code] of sources().filter(([n]) => n.endsWith('.ts'))) {
    const c = uncomment(code);
    assert.doesNotMatch(c, /from\s*['"][^'"]*file-upload/, name);
    assert.doesNotMatch(c, /@lionelcointot\/ui-angular\/[\w-]+/, name);
  }
});

test('CA-21 le point d\'entrée forms exporte le composant et le type LcFileRefusal', () => {
  const api = uncomment(readFileSync(join(root, 'packages/angular/forms/src/public-api.ts'), 'utf8'));
  assert.match(api, /file-slot\/file-slot\.component/);
  assert.match(api, /export\s+type\s*\{[^}]*\bLcFileRefusal\b[^}]*\}\s*from\s*['"]\.\/shared\/file-filter['"]/);
});

/** Fin du bloc dont l'accolade ouvrante est en i. */
const literals = (code) => [
  ...(code.match(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/gi) ?? []),
  ...(code.match(/(?<![\w.-])(?!0px\b)\d*\.?\d+(?:px|rem|em|ms|s)\b/g) ?? []),
];

test('CA-21 feuille de style : aucune couleur, taille ni durée en dur ; seul littéral admis, la condition @container (768px)', () => {
  const css = sources().filter(([n]) => n.endsWith('.css')).map(([, c]) => uncomment(c)).join('\n');
  assert.ok(css.length > 0, 'aucune feuille .css dans file-slot/ (styleUrl)');
  let rest = css;
  const preludes = [];
  for (let m; (m = /@container[^{]*\{/.exec(rest));) { preludes.push(m[0]); rest = rest.slice(0, m.index) + rest.slice(m.index + m[0].length - 1, m.index + m[0].length - 1) + rest.slice(m.index + m[0].length); }
  assert.ok(preludes.length > 0, 'aucune requête @container');
  for (const p of preludes) assert.deepEqual(literals(p.replace(/\b768px\b/g, '')), [], p);
  assert.deepEqual(literals(rest), []);
});

test('CA-14 le gabarit ne contient aucune chaîne visible en dur (texte, aria-label, title, placeholder, alt)', () => {
  const files = sources();
  const ts = files.find(([n]) => n === 'file-slot.component.ts')?.[1];
  assert.ok(ts, 'file-slot.component.ts absent');
  const url = /templateUrl:\s*['"]([^'"]+)['"]/.exec(ts)?.[1];
  const tpl = url ? readFileSync(join(slotDir, url), 'utf8') : /template:\s*`([^`]*)`/.exec(ts)?.[1];
  assert.ok(tpl, 'gabarit introuvable');
  assert.doesNotMatch(tpl, /\s(?:aria-label|title|placeholder|alt)="[^"{]+"/, 'attribut visible écrit en dur');
  const text = tpl
    .replace(/@(?:if|else\s+if|else|for|empty|switch|case|default)\b[^{]*\{/g, '')
    .replace(/@let\b[^;]*;/g, '')
    .replace(/\{\{[\s\S]*?\}\}/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[{}]/g, '');
  assert.equal(text.replace(/[\s·,]/g, ''), '', `texte en dur dans le gabarit : « ${text.trim()} »`);
});
