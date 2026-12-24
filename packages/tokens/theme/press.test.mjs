// Appui propre au thème (docs/specs/2026-12-theme-relief-surfaces.md, § 15) : jetons, variables dérivées, repli à plat, thèmes d'exemple.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fromDtcg, renderThemeCss, validateTheme } from './index.js';
import { MOTION_SCHEMA } from './data.generated.js';

const theme = (overrides) => ({ name: 'essai', extends: 'default', overrides });
const valid = (overrides) => validateTheme(theme(overrides)).valid;
const css = (overrides) => renderThemeCss(theme(overrides));
const SHADOW = 'inset 0 0 12px rgba(255, 255, 255, 0.7)';
const FLAT = '@media (prefers-contrast: more), (forced-colors: active), print';
const RELIEF_LAYER = { '--lc-sys-relief-layer': "''", '--lc-sys-relief-isolation': 'isolate', '--lc-sys-relief-host-shadow': '0 0 transparent', '--lc-sys-relief-chosen-press': '1', '--lc-sys-relief-layer-overflow': 'visible' };
const GLOW_LAYER = { '--lc-sys-material-press-layer': "''", '--lc-sys-material-press-isolation': 'isolate' };
const example = async (file, base) => fromDtcg(JSON.parse(await readFile(new URL(`../test-fixtures/${file}.tokens.json`, import.meta.url), 'utf8')), { name: 'essai', extends: base }).overrides;

test('CA-34 : un thème règle la durée d\'enfoncement, de remontée, la courbe et l\'échelle de l\'appui', () => {
  assert.equal(valid({ 'press.in-duration': '100ms', 'press.out-duration': '250ms', 'press.easing': 'cubic-bezier(0.215, 0.61, 0.355, 1)', 'button.press-scale': '1' }), true);
  assert.deepEqual(MOTION_SCHEMA.filter(({ path }) => path.startsWith('press.')).map(({ path }) => path), ['press.in-duration', 'press.out-duration', 'press.easing']);
});

test('CA-34 : la lumière d\'appui est une ombre, sans `none` (elle entre dans une liste)', () => {
  assert.equal(valid({ 'material.press.glow': SHADOW }), true);
  assert.equal(valid({ 'material.press.glow': 'none' }), false);
});

test('CA-34 : les couches d\'appui n\'existent que sous un thème qui règle un relief ou une lumière, et disparaissent à plat', () => {
  for (const [overrides, expected, absent] of [[{ 'relief.raised': SHADOW }, RELIEF_LAYER, GLOW_LAYER], [{ 'material.press.glow': SHADOW }, GLOW_LAYER, RELIEF_LAYER]]) {
    const text = css(overrides);
    const at = text.indexOf(FLAT);
    assert.notEqual(at, -1, 'bloc à plat');
    for (const [name, value] of Object.entries(expected)) {
      assert.ok(text.slice(0, at).includes(`${name}: ${value};`), name);
      assert.ok(text.slice(at).includes(`${name}: initial;`), `${name} à plat`);
    }
    for (const name of Object.keys(absent)) assert.ok(!text.slice(0, at).includes(name), name);
  }
  assert.doesNotMatch(css({ 'color.primary': '#123456' }), /-(?:relief|press)-/);
  // Un thème plat qui ne règle que ses petits contrôles (`relief.control-*`) n'a pas de couches non plus.
  for (const name of Object.keys(RELIEF_LAYER)) assert.ok(!css({ 'relief.control-raised': SHADOW }).includes(name), name);
});

test('CA-35 : thèmes d\'exemple, chacun sa matière ; les rebonds restent ceux du kit', async () => {
  const REBOUNDS = /^(?:easing|duration|motion|switch|menu|popover|dialog|overlay|sheet|drawer|toast|stepper|segmented-control\.indicator|tabs\.indicator|nav-item\.indicator-(?:front|back))/;
  for (const [mode, base] of [['clair', 'default'], ['sombre', 'dark']]) {
    const [relief, verre] = [await example(`relief-${mode}`, base), await example(`verre-${mode}`, base)];
    assert.deepEqual([relief['press.in-duration'], relief['press.out-duration'], relief['press.easing'], relief['button.press-scale']], ['100ms', '250ms', 'cubic-bezier(0.215, 0.61, 0.355, 1)', '1'], `relief-${mode}`);
    assert.deepEqual([verre['press.in-duration'], verre['press.out-duration'], verre['press.easing'], verre['button.press-scale']], ['100ms', '220ms', 'cubic-bezier(0.2, 0, 0, 1)', undefined], `verre-${mode}`);
    assert.ok(verre['material.press.glow'], `verre-${mode} : lumière`);
    for (const overrides of [relief, verre]) assert.deepEqual(Object.keys(overrides).filter((path) => MOTION_SCHEMA.some((entry) => entry.path === path && ['duration', 'cubicBezier', 'number'].includes(entry.type)) && REBOUNDS.test(path)), [], mode);
  }
});
