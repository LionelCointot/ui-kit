// Tests unitaires du mélange et de l'admission des jetons d'en-tête (le contrat de bout en bout est dans portee-couleurs.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { mixToward } from '../theme/check-theme.js';
import { checkTheme, validateThemeFile } from './check.mjs';

test('mixToward : interpolation sRGB vers le fond, arrondie au canal', () => {
  assert.equal(mixToward('#ffffff', '#000000', 15), '#d9d9d9'); // 255 × 0,85 = 216,75
  assert.equal(mixToward('#101828', '#101828', 15), '#101828');
  assert.equal(mixToward('rgba(0, 0, 0, 0.5)', '#ffffff', 15), null); // translucide : ignoré
});

const withTheme = async (values, run) => {
  const directory = mkdtempSync(path.join(tmpdir(), 'lc-tokens-shell-'));
  try {
    const file = path.join(directory, 't.tokens.json');
    writeFileSync(file, JSON.stringify({ shell: Object.fromEntries(Object.entries(values).map(([name, value]) => [name, { $value: value, $type: name === 'header-fade' ? 'dimension' : 'color' }])) }));
    return await run(file);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
};

test('validateThemeFile : nom de couleur et couleur translucide refusés, avec le jeton nommé', async () => {
  for (const value of ['red', 'rgba(0, 0, 0, 0.5)', '#ffffff80']) {
    const issues = await withTheme({ 'header-accent': value }, (file) => validateThemeFile('default', file));
    assert.equal(issues.length, 1, value);
    assert.match(issues[0].message, /shell\.header-accent.*couleur opaque attendue/, value);
  }
});

// Base « default » : primary-container #cde2fb, on-primary-container #0d366b (9,03:1). L'absent prend la valeur de la page, comme le CSS.
const accentLine = async (values) => (await withTheme({ 'header-color': '#101828', 'header-background': '#ffffff', ...values }, (file) => checkTheme('default', file)))
  .report.find((line) => line.foregroundPath === 'shell.header-on-accent');

test('accent seul : contrôlé contre le texte sur accent de la page', async () => {
  assert.equal((await accentLine({ 'header-accent': '#000000' })).ok, false); // 1,76:1
  assert.equal((await accentLine({ 'header-accent': '#ffffff' })).ok, true); // 11,95:1
});

test('texte sur accent seul : contrôlé contre l accent de la page', async () => {
  assert.equal((await accentLine({ 'header-on-accent': '#ffffff' })).ok, false); // 1,32:1
  assert.equal((await accentLine({ 'header-on-accent': '#0d366b' })).ok, true); // 9,03:1
});

test('ni accent ni texte sur accent : pas de ligne', async () => {
  assert.equal(await accentLine({}), undefined);
});

test('en-tête sombre translucide à texte clair posé par le thème : accepté au CLI (décision 167)', async () => {
  const file = path.join(mkdtempSync(path.join(tmpdir(), 'lc-tokens-hdr-')), 't.tokens.json');
  writeFileSync(file, JSON.stringify({
    sys: { color: { 'on-surface': { $value: '#111111' } }, material: { chrome: { 'header-fill': { $value: 'rgba(8, 12, 24, 0.95)' } } } },
    shell: { 'header-color': { $value: '#ffffff', $type: 'color' } },
  }));
  try {
    const { errors } = await checkTheme('default', file);
    assert.deepEqual(errors, []);
  } finally {
    rmSync(path.dirname(file), { recursive: true, force: true });
  }
});

test('shell.content-background : admis en littéral, transparence comprise ; un nom de couleur est refusé', async () => {
  for (const value of ['rgba(0, 0, 0, 0)', '#eef1f4']) {
    assert.deepEqual(await withTheme({ 'content-background': value }, (file) => validateThemeFile('default', file)), [], value);
  }
  const issues = await withTheme({ 'content-background': 'red' }, (file) => validateThemeFile('default', file));
  assert.equal(issues.length, 1);
  assert.match(issues[0].message, /shell\.content-background/);
});

// En-tête sans plaque (`shell.header-fade`) : ni son fond ni sa teinte ne sont peints. Le texte se lit sur la zone de contenu, et sur la surface des boutons.
const floating = async (values) => (await withTheme({ 'header-color': '#ffffff', 'header-background': '#101828', ...values }, (file) => checkTheme('default', file))).report.filter((line) => line.foregroundPath.startsWith('shell.header-color'));

test('header-fade au-dessus de 0 : header-color est comparé à la page, pas au fond qui n\'est plus peint', async () => {
  const plate = await floating({});
  assert.deepEqual(plate.map((line) => [line.backgroundPath, line.ok]), [['shell.header-background', true], ['shell.header-background', true]]);
  assert.deepEqual((await floating({ 'header-fade': '0px' })).map((line) => line.backgroundPath), plate.map((line) => line.backgroundPath));
  const lost = await floating({ 'header-fade': '16px' });
  assert.ok(lost.length > 0 && lost.every((line) => !line.ok && line.backgroundPath !== 'shell.header-background'), JSON.stringify(lost));
  assert.ok((await floating({ 'header-fade': '16px', 'header-color': '#0b0b0b', 'header-background': '#ffffff' })).every((line) => line.ok));
});

test('header-fade : le fond du contenu réglé par le thème est celui qui compte, transparence composée sur la page', async () => {
  const ground = async (value) => (await floating({ 'header-fade': '16px', 'content-background': value })).find((line) => line.backgroundPath === 'shell.content-background');
  assert.equal((await ground('#101828')).ok, true);
  assert.equal((await ground('rgba(0, 0, 0, 0)')).ok, false);
});
