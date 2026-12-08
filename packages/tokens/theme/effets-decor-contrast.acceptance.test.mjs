// Acceptation CA-10, CA-11 et CA-19 (partie sombre de CA-10) de la spec 2026-12-effets-et-decor, § 5.3 « Contrôle de contraste » et § 10, tâche T3.
// Écrit à partir de la spec seule. Les ratios attendus viennent de la formule WCAG ci-dessous, sans importer contrast.js.
// Hypothèses sur la sortie de `lc-tokens check` (la spec ne fixe pas son format) :
// - échec : code de sortie 1 ; une issue `contrast-translucent` apparaît dans stdout ou stderr ; une ligne nomme la paire et porte le ratio « N.NN:1 » ;
// - succès : code 0 ; le rapport (stdout, lignes « OK  N.NN:1 (min …) … ») contient la paire évaluée, donc un jumeau qui passe ne passe pas à vide ;
// - CA-11 : le ratio attendu est celui de la paire visée, ou, pour les paires de l'en-tête (`shellHeaderPairs`, texte et texte atténué), le plus faible des deux.
// Les valeurs de repli (couleurs de la base, échantillon `sys.color.background`) sont posées explicitement : les ratios ne dépendent pas de la base.
// T6 : « Verre » clair et sombre passent `check` (fin du fichier).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { validateTheme } from './index.js';

const CLI = path.join(import.meta.dirname, '..', 'bin', 'lc-tokens.mjs');

// --- Formule WCAG 2.x indépendante : luminance relative, ratio, composition arrondie au canal (CA-9).
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hexOf = (rgb) => `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
const channel = (c) => ((c / 255) <= 0.04045 ? c / 255 / 12.92 : (((c / 255) + 0.055) / 1.055) ** 2.4);
const luminance = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const ratio = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const over = ([r, g, b, alpha], below) => [r, g, b].map((c, i) => Math.round(c * alpha + below[i] * (1 - alpha)));
const gray = (g) => [g, g, g];
const rgba = ([r, g, b], a) => `rgba(${r}, ${g}, ${b}, ${a})`;
const mixToward = (color, background, percent) => color.map((c, i) => Math.round(c * (1 - percent / 100) + background[i] * (percent / 100)));

// --- Exécution du CLI sur un thème : les jetons `shell.*` sont hors de `sys` dans un fichier DTCG.
function check(base, overrides) {
  const sys = {};
  const shell = {};
  for (const [tokenPath, value] of Object.entries(overrides)) {
    if (tokenPath.startsWith('shell.')) { shell[tokenPath.slice(6)] = { $value: value, $type: 'color' }; continue; }
    const segments = tokenPath.split('.');
    const leaf = segments.pop();
    segments.reduce((node, segment) => (node[segment] ??= {}), sys)[leaf] = { $value: value };
  }
  const directory = mkdtempSync(path.join(tmpdir(), 'lc-contrast-'));
  try {
    const file = path.join(directory, 'theme.tokens.json');
    writeFileSync(file, JSON.stringify({ sys, ...(Object.keys(shell).length ? { shell } : {}) }));
    const result = spawnSync(process.execPath, [CLI, 'check', '--theme', file, '--extends', base], { encoding: 'utf8' });
    return { status: result.status, output: `${result.stdout}\n${result.stderr}`, stdout: result.stdout };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

/** Le thème est accepté par le schéma (sans les jetons `shell.*`) : sinon le test ne prouverait rien du contraste. */
function assertSchemaValid(base, overrides) {
  const sysOverrides = Object.fromEntries(Object.entries(overrides).filter(([tokenPath]) => !tokenPath.startsWith('shell.')));
  const { valid, errors } = validateTheme({ name: 'contraste', extends: base, overrides: sysOverrides });
  assert.ok(valid, errors.map((error) => error.message).join(' | '));
}

/** Ratios « N.NN:1 » des lignes de la sortie qui contiennent tous les mots donnés. */
const ratiosOf = (output, needles) => output.split('\n').filter((line) => needles.every((needle) => line.includes(needle)))
  .flatMap((line) => [...line.matchAll(/(\d+(?:\.\d+)?):1/g)].map((match) => Number(match[1])));
const reports = (output, needles, expected) => ratiosOf(output, needles).some((value) => Math.abs(value - expected) <= 0.02);

// --- CA-10 et CA-19 : texte atténué sur une teinte translucide, composée sur chaque échantillon du décor.
const LIGHT_BASE = { 'color.background': '#f9f9f7', 'color.on-surface': '#0b0b0b', 'color.border-strong': '#898781', 'color.focus-ring': '#2a78d6', 'color.on-primary': '#ffffff' };
const DARK_BASE = { 'color.background': '#0d0d0d', 'color.on-surface': '#f0efec', 'color.border-strong': '#898781', 'color.focus-ring': '#6da7ec', 'color.on-primary': '#0b0b0b' };

const TRANSLUCENT = [
  // [libellé, base, valeurs de base, teinte de contenu, texte atténué, arrêt qui échoue, arrêt jumeau]
  ['CA-10 clair', 'default', LIGHT_BASE, [255, 255, 255, 0.4], '#5b6670', '#1a1a2e', '#eef1f4'],
  ['CA-19 sombre', 'dark', DARK_BASE, [0, 0, 0, 0.4], '#c3c2b7', '#eef1f4', '#1a1a2e'],
];
const translucentTheme = (values, tint, muted, stop, otherStop) => ({
  ...values,
  'color.on-surface-muted': muted,
  'material.content.fill': rgba(tint.slice(0, 3), tint[3]),
  'decor.background-image': `linear-gradient(${otherStop} 0%, ${stop} 100%)`,
});

for (const [label, base, values, tint, muted, badStop, goodStop] of TRANSLUCENT) {
  describe(`${label} : on-surface-muted sur content.fill composé sur l'échantillon du décor`, () => {
    const expectedOn = (stop) => ratio(rgbOf(muted), over(tint, rgbOf(stop)));

    test(`${label} : le thème avec l'arrêt ${badStop} est refusé, issue contrast-translucent, ratio < 2`, () => {
      const expected = expectedOn(badStop);
      assert.ok(expected < 2, `prémisse : ratio attendu ${expected.toFixed(2)} < 2`);
      const overrides = translucentTheme(values, tint, muted, badStop, badStop);
      assertSchemaValid(base, overrides);
      const { status, output } = check(base, overrides);
      assert.notEqual(status, 0, output);
      assert.match(output, /contrast-translucent/);
      assert.ok(reports(output, ['on-surface-muted', 'content'], expected), `ratio ${expected.toFixed(2)}:1 attendu pour on-surface-muted sur content.fill :\n${output}`);
    });

    test(`${label} : le jumeau avec l'arrêt ${goodStop} passe, et la paire a bien été évaluée`, () => {
      const expected = expectedOn(goodStop);
      assert.ok(expected >= 4.5, `prémisse : ratio attendu ${expected.toFixed(2)} ≥ 4,5`);
      const overrides = translucentTheme(values, tint, muted, goodStop, goodStop);
      assertSchemaValid(base, overrides);
      const { status, output, stdout } = check(base, overrides);
      assert.equal(status, 0, output);
      assert.doesNotMatch(output, /KO |contrast-translucent/);
      assert.ok(reports(stdout, ['on-surface-muted', 'content'], expected), `ligne de rapport « ${expected.toFixed(2)}:1 » attendue pour on-surface-muted sur content.fill :\n${stdout}`);
    });
  });
}

// --- CA-11 : une paire, deux thèmes de part et d'autre du seuil. `t` est le paramètre que la recherche a fait varier (constantes trouvées par balayage, bornées par les prémisses ci-dessous).
const WHITE = [255, 255, 255];
const BG = rgbOf(LIGHT_BASE['color.background']);
const ON_SURFACE = rgbOf(LIGHT_BASE['color.on-surface']);
const MUTED = '#52514e';
const decor = (t) => `linear-gradient(#f9f9f7 0%, ${hexOf(gray(t))} 100%)`;

const PAIRS = [
  {
    name: 'on-primary sur un arrêt de action.fill-image', minimum: 4.5, needles: ['on-primary', 'action'], fail: 120, pass: 116,
    theme: (t) => ({ 'material.action.fill-image': `linear-gradient(#1c5cab 0%, ${hexOf(gray(t))} 100%)` }),
    ratio: (t) => ratio(WHITE, gray(t)),
  },
  {
    name: 'focus-ring sur une teinte composée', minimum: 3, needles: ['focus-ring', 'content'], fail: 175, pass: 180,
    theme: (t) => ({ 'material.content.fill': rgba(gray(t), 0.5), 'color.border-strong': '#3a3a38' }),
    ratio: (t) => ratio(rgbOf(LIGHT_BASE['color.focus-ring']), over([...gray(t), 0.5], BG)),
  },
  {
    name: 'border-strong sur une teinte composée', minimum: 3, needles: ['border-strong', 'content'], fail: 218, pass: 222,
    theme: (t) => ({ 'material.content.fill': rgba(gray(t), 0.5) }),
    ratio: (t) => ratio(rgbOf(LIGHT_BASE['color.border-strong']), over([...gray(t), 0.5], BG)),
  },
  {
    name: 'on-surface directement sur un échantillon de décor', minimum: 4.5, needles: ['on-surface'], fail: 135, pass: 143,
    theme: (t) => ({ 'decor.background-image': decor(t), 'color.on-surface': '#262626', 'color.on-surface-muted': '#0b0b0b' }),
    ratio: (t) => ratio(rgbOf('#262626'), gray(t)),
  },
  {
    name: 'on-surface-muted directement sur un échantillon de décor', minimum: 4.5, needles: ['on-surface-muted'], fail: 190, pass: 200,
    theme: (t) => ({ 'decor.background-image': decor(t), 'color.on-surface-muted': MUTED }),
    ratio: (t) => ratio(rgbOf(MUTED), gray(t)),
  },
  {
    name: 'layer.fill composé sur on-surface, on-surface dessus', minimum: 4.5, needles: ['on-surface', 'layer'], fail: 0.44, pass: 0.46,
    theme: (t) => ({ 'material.layer.fill': rgba(WHITE, t) }),
    ratio: (t) => ratio(ON_SURFACE, over([...WHITE, t], ON_SURFACE)),
  },
  {
    name: 'chrome.bar-fill composé sur on-surface, on-surface dessus', minimum: 4.5, needles: ['on-surface', 'bar-fill'], fail: 0.44, pass: 0.46,
    theme: (t) => ({ 'material.chrome.bar-fill': rgba(WHITE, t) }),
    ratio: (t) => ratio(ON_SURFACE, over([...WHITE, t], ON_SURFACE)),
  },
  {
    // D167 : l'en-tête sans `shell.header-background` est peint par `header-fill` ; pire cas = composé sur on-surface (le texte qui défile dessous), textes de l'en-tête dessus.
    name: 'les textes de l\'en-tête sur chrome.header-fill composé sur on-surface', minimum: 4.5, needles: ['shell.header-color'], fail: 42, pass: 39,
    theme: (t) => ({ 'material.chrome.header-fill': rgba(WHITE, 0.7), 'shell.header-color': hexOf(gray(t)), 'color.focus-ring': '#000000' }),
    // Texte et texte atténué (15 % de la teinte sans alpha mélangé au texte, comme la portée), sur la teinte composée sur on-surface puis sur le fond : le plus faible compte.
    ratio: (t) => Math.min(...[over([...WHITE, 0.7], ON_SURFACE), over([...WHITE, 0.7], BG)].flatMap((surface) => [ratio(gray(t), surface), ratio(mixToward(gray(t), WHITE, 15), surface)])),
    premise: (t) => assert.ok(ratio(mixToward(gray(t), WHITE, 15), over([...WHITE, 0.7], BG)) >= 4.5, 'sur le fond de page seul, les textes passeraient : c\'est bien le pire cas sur on-surface qui décide'),
  },
  {
    name: 'content.fill composé sur layer.fill composé sur un échantillon', minimum: 4.5, needles: ['content', 'layer'], fail: 0.32, pass: 0.3,
    theme: (t) => ({ 'material.layer.fill': rgba(gray(155), 0.8), 'material.content.fill': rgba(gray(0), t), 'color.on-surface-muted': '#0b0b0b', 'color.focus-ring': '#000000', 'color.border-strong': '#000000' }),
    ratio: (t) => ratio(ON_SURFACE, over([0, 0, 0, t], over([155, 155, 155, 0.8], BG))),
  },
];

describe('CA-11 : chaque paire du critère, de part et d\'autre du seuil', () => {
  for (const pair of PAIRS) {
    const build = (t) => ({ ...LIGHT_BASE, 'color.on-surface-muted': MUTED, ...pair.theme(t) });

    test(`CA-11 : ${pair.name} : juste sous ${pair.minimum}:1, refusé`, () => {
      const expected = pair.ratio(pair.fail);
      assert.ok(expected >= pair.minimum - 0.3 && expected < pair.minimum, `prémisse : ${expected.toFixed(3)} dans [${pair.minimum - 0.3} ; ${pair.minimum}[`);
      pair.premise?.(pair.fail);
      const overrides = build(pair.fail);
      assertSchemaValid('default', overrides);
      const { status, output } = check('default', overrides);
      assert.notEqual(status, 0, output);
      assert.ok(reports(output, pair.needles, expected), `ratio ${expected.toFixed(2)}:1 attendu pour ${pair.name} :\n${output}`);
    });

    test(`CA-11 : ${pair.name} : juste au-dessus de ${pair.minimum}:1, accepté et évalué`, () => {
      const expected = pair.ratio(pair.pass);
      assert.ok(expected >= pair.minimum && expected <= pair.minimum + 0.3, `prémisse : ${expected.toFixed(3)} dans [${pair.minimum} ; ${pair.minimum + 0.3}]`);
      pair.premise?.(pair.pass);
      const overrides = build(pair.pass);
      assertSchemaValid('default', overrides);
      const { status, output, stdout } = check('default', overrides);
      assert.equal(status, 0, output);
      assert.ok(reports(stdout, pair.needles, expected), `ligne de rapport « ${expected.toFixed(2)}:1 » attendue pour ${pair.name} :\n${stdout}`);
    });
  }
});

describe('CA-11 : shell.header-background réglé, chrome.header-fill n\'est pas lu', () => {
  // header-fill white 50 % composé sur on-surface : le texte atténué de #101828 y ferait moins de 4,5:1 (prémisse), mais c'est shell.header-background qui peint l'en-tête.
  const base = { ...LIGHT_BASE, 'color.on-surface-muted': MUTED, 'material.chrome.header-fill': rgba(WHITE, 0.5), 'shell.header-color': '#101828', 'color.focus-ring': '#000000' };
  const muted = ratio(mixToward(rgbOf('#101828'), WHITE, 15), over([...WHITE, 0.5], ON_SURFACE));

  test('CA-11 : sans shell.header-background, le texte atténué est refusé sur header-fill (prémisse du cas suivant)', () => {
    assert.ok(muted < 4.5, `prémisse : ${muted.toFixed(2)} < 4,5`);
    assert.notEqual(check('default', base).status, 0);
  });

  test('CA-11 : avec shell.header-background, header-fill est sauté : accepté, aucune ligne de header-fill', () => {
    const overrides = { ...base, 'shell.header-background': '#ffffff' };
    assertSchemaValid('default', overrides);
    const { status, output } = check('default', overrides);
    assert.equal(status, 0, output);
    assert.doesNotMatch(output, /header-fill/);
  });
});

// --- Relecture de T5 (décision 21) : le texte atténué de l'en-tête est mélangé à la couleur pleine affichée (`-solid` = teinte composée sur le fond), pas à la teinte sans alpha.
// En-tête noir à 80 % sur #f9f9f7 : la couleur pleine affichée est rgb(50, 50, 49) ; texte gris `t`, atténué = 15 % de la cible mélangé au texte. 170 : 4,45:1 (refusé) ; 173 : 4,61:1 (accepté), mais 4,18:1 si la cible était la teinte sans alpha (noir).
describe('CA-11 : le texte atténué de l\'en-tête suit la couleur pleine affichée', () => {
  const TINT = [0, 0, 0, 0.8];
  const solid = over(TINT, BG);
  const mutedRatio = (t, target) => ratio(mixToward(gray(t), target, 15), solid);
  const build = (t) => ({ ...LIGHT_BASE, 'color.on-surface-muted': MUTED, 'material.chrome.header-fill': rgba(TINT, TINT[3]), 'shell.header-color': hexOf(gray(t)), 'color.focus-ring': '#000000' });

  test('juste sous 4,5:1 sur la couleur pleine affichée : refusé, ratio rapporté', () => {
    const expected = mutedRatio(170, solid);
    assert.ok(expected >= 4.2 && expected < 4.5, `prémisse : ${expected.toFixed(3)}`);
    assert.ok(mutedRatio(170, TINT.slice(0, 3)) < 4.5, 'prémisse : refusé aussi avec l\'ancienne cible');
    assertSchemaValid('default', build(170));
    const { status, output } = check('default', build(170));
    assert.notEqual(status, 0, output);
    assert.ok(reports(output, ['header-color-muted', '#f9f9f7'], expected), `ratio ${expected.toFixed(2)}:1 attendu :\n${output}`);
  });

  test('juste au-dessus de 4,5:1 sur la couleur pleine affichée (l\'ancienne cible, sans alpha, le refuserait) : accepté et évalué', () => {
    const expected = mutedRatio(173, solid);
    assert.ok(expected >= 4.5 && expected <= 4.8, `prémisse : ${expected.toFixed(3)}`);
    assert.ok(mutedRatio(173, TINT.slice(0, 3)) < 4.5, 'prémisse : l\'ancienne cible, la teinte sans alpha, refuserait ce thème');
    assertSchemaValid('default', build(173));
    const { status, output, stdout } = check('default', build(173));
    assert.equal(status, 0, output);
    assert.ok(reports(stdout, ['header-color-muted', '#f9f9f7'], expected), `ligne de rapport « ${expected.toFixed(2)}:1 » attendue :\n${stdout}`);
  });
});

// --- CA-10 (fin) : les thèmes « Verre » clair et sombre passent `lc-tokens check` ; la sortie montre des paires de contraste composées (le contrôle n'a pas passé à vide).
describe('CA-10 : les thèmes « Verre » passent le contrôle de contraste', () => {
  for (const [name, base] of [['verre-clair', 'default'], ['verre-sombre', 'dark']]) {
    test(`${name} (--extends ${base}) : code 0, paires évaluées sur content.fill et layer.fill`, () => {
      const file = path.join(import.meta.dirname, '..', 'test-fixtures', `${name}.tokens.json`);
      const result = spawnSync(process.execPath, [CLI, 'check', '--theme', file, '--extends', base], { encoding: 'utf8' });
      assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
      assert.doesNotMatch(`${result.stdout}${result.stderr}`, /KO |contrast-translucent/);
      for (const surface of ['content', 'layer']) {
        const ratios = ratiosOf(result.stdout, ['on-surface-muted', surface]);
        assert.ok(ratios.length > 0 && ratios.every((r) => r >= 4.5), `lignes on-surface-muted sur ${surface} attendues, toutes ≥ 4,5:1 :\n${result.stdout}`);
      }
    });
  }
});
