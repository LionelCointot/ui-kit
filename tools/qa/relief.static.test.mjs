// docs/specs/2026-12-relief.md, CA-8 (statique) : chaque jeton du §5.2 a un lecteur, aucune couleur ni taille en dur dans les feuilles de lc-card et lc-kpi-card.
// Les surcharges calculées (jetons de lc-kpi-card, card.line-color) sont prouvées en navigateur : tools/qa/relief-browser.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { resolvedTokens } from '../../packages/tokens/lib/tokens.mjs';

const root = resolve(import.meta.dirname, '../..');
const css = (file) => readFileSync(join(root, 'packages/angular', file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const card = css('layout/src/card/card.component.css');
const kpi = css('data/src/kpi-card/kpi-card.component.css');
const shell = css('layout/src/app-shell/app-shell.component.css');
const tables = [css('data/src/table/table.component.css'), css('data/src/data-table/data-table.component.css')];
const tokenJson = ['card', 'shell'].map((n) => readFileSync(join(root, `packages/tokens/src/components/${n}.tokens.json`), 'utf8')).join('');

test('CA-8 : les jetons de composant du §5.2 existent dans les deux thèmes et sont lus par leur feuille', async () => {
  for (const theme of ['default', 'dark']) {
    const tokens = await resolvedTokens(theme);
    for (const name of ['sys.color.line', 'sys.radius.xl', 'card.line-color', 'shell.content-background']) assert.ok(tokens.has(name), `${theme} : ${name} absent`);
  }
  assert.match(card, /--lc-card-line-color/, 'lc-card ne lit pas --lc-card-line-color');
  assert.match(shell, /--lc-shell-content-background/, 'lc-app-shell ne lit pas --lc-shell-content-background');
});

test('CA-8 : sys.color.line et sys.radius.xl ont un lecteur (feuille ou alias de jeton de composant)', () => {
  const read = (name, alias) => [card, kpi, shell].some((c) => c.includes(`--lc-sys-${name}`)) || tokenJson.includes(`{sys.${alias}}`);
  assert.ok(read('color-line', 'color.line'), 'sys.color.line sans lecteur');
  assert.ok(read('radius-xl', 'radius.xl'), 'sys.radius.xl sans lecteur');
});

test('CA-8 : lc-kpi-card lit chacun de ses jetons de style, avec repli sur sys', () => {
  for (const name of ['shadow', 'border-color', 'radius', 'background', 'color', 'label-color', 'label-weight', 'value-weight', 'value-letter-spacing']) {
    assert.match(kpi, new RegExp(`var\\(--lc-kpi-card-${name}\\s*,`), `--lc-kpi-card-${name} non lu avec repli`);
  }
});

// Un color-mix( dont chaque terme est un var(--lc-…) (repli éventuel : un autre var(--lc-…)) n'est pas une couleur en dur : on retire son seul « color-mix( ».
// Tout le reste (hex, rgb, nom de couleur, terme littéral, y compris dans un repli de var) reste refusé.
export const withoutTokenMixes = (code) => {
  let out = '';
  for (let i = 0; i < code.length; ) {
    const at = code.indexOf('color-mix(', i);
    if (at < 0) return out + code.slice(i);
    let depth = 0, end = at + 9;
    for (; end < code.length; end++) {
      if (code[end] === '(') depth++;
      else if (code[end] === ')' && --depth === 0) break;
    }
    let args = code.slice(at + 10, end);
    for (let prev = ''; prev !== args; ) { prev = args; args = args.replace(/var\(--lc-[\w-]+\s*\)/g, 'T').replace(/var\(--lc-[\w-]+\s*,\s*T\s*\)/g, 'T'); }
    const ok = /^\s*in\s+[\w-]+(\s+(shorter|longer|increasing|decreasing)\s+hue)?\s*,\s*T(\s+(T|\d+%))?\s*,\s*T(\s+(T|\d+%))?\s*$/.test(args);
    out += code.slice(i, at) + (ok ? '' : 'color-mix(') + code.slice(at + 10, end + 1);
    i = end + 1;
  }
  return out;
};

test('CA-8 : le filtre accepte un color-mix de jetons et refuse tout littéral, même dans un color-mix', () => {
  const colour = /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|color-mix)\(/i;
  const ok = 'background: color-mix(in oklab, var(--lc-a, var(--lc-sys-b)), var(--lc-sys-c) var(--lc-lift-surface-mix));';
  assert.doesNotMatch(withoutTokenMixes(ok), colour);
  for (const bad of [
    'color-mix(in oklab, var(--lc-a), #fff 8%)',
    'color-mix(in oklab, var(--lc-a), rgb(0 0 0) 8%)',
    'color-mix(in oklab, var(--lc-a), oklch(0.2 0 0))',
    'color-mix(in oklab, var(--lc-a), red 8%)',
    'color-mix(in oklab, var(--lc-a, #fff), var(--lc-b))',
    'color-mix(in oklab, var(--lc-a, red), var(--lc-b))',
    'color-mix(in oklab, var(--color-a), var(--lc-b))',
  ]) assert.match(withoutTokenMixes(bad), colour, bad);
});

test('CA-8 : aucune couleur ni taille en dur dans lc-card et lc-kpi-card (le filet 1px et la cible 44px exceptés)', () => {
  for (const [name, sheet] of [['card', card], ['kpi-card', kpi]]) {
    const code = withoutTokenMixes(sheet.replace(/@(media|container)[^{]*/g, ''));
    assert.doesNotMatch(code, /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|color-mix)\(/i, `${name} : couleur en dur`);
    assert.doesNotMatch(code, /(?<![\w.-])(?!1px\b|44px\b)\d*\.?\d+(px|rem|em)\b/, `${name} : taille en dur`);
  }
});

test('relief des tableaux : table.line-color et table.shadow existent dans les deux thèmes, sont lus avec repli et sans valeur en dur', async () => {
  for (const theme of ['default', 'dark']) {
    const tokens = await resolvedTokens(theme);
    for (const name of ['table.line-color', 'table.shadow']) assert.ok(tokens.has(name), `${theme} : ${name} absent`);
  }
  for (const sheet of tables) {
    for (const name of ['header-color', 'header-weight', 'header-border-color']) assert.match(sheet, new RegExp(`var\\(--lc-table-${name}\\s*,\\s*var\\(--lc-sys-`), `--lc-table-${name} non lu avec repli sur sys`);
    assert.match(sheet, /var\(--lc-table-line-color\s*,\s*var\(--lc-sys-color-border\)\)/, 'jeton table.line-color non lu avec repli sur sys.color.border');
    assert.match(sheet, /box-shadow:\s*var\(--lc-table-shadow\s*,\s*none\)/, 'jeton table.shadow non lu avec repli none');
  }
});
