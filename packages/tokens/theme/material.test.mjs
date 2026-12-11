// Acceptation CA-9, CA-17 et CA-26 (côté feuille) de docs/specs/2026-12-effets-et-decor.md, tâche T2. Écrit à partir de la spec seule.
// Hypothèses (à confirmer par le développeur, rien n'est lu dans l'implémentation) :
// - `fillSolid(source, background)` est exportée par `theme/material.js` (§ 5.1 : « theme/material.js [proposition : chemin] ») et rend `rgb(r, g, b)` (forme de CA-9) ;
//   le test direct l'importe à la demande : son absence ne fait échouer que ces cas. Les cas observables passent par `renderThemeCss` et `lc-tokens build`, indépendants du nom.
// - un fichier de thème est comparé par déclarations « contexte | sélecteurs | propriété : valeur », en espaces normalisés, pour les seules propriétés
//   `--lc-sys-material-*`, `--lc-sys-decor-*` et les tokens de composant (ni `--lc-sys-*` ni `--lc-ref-*`, que le build écrit avec des références).
// - report : `--lc-card-background` et `--lc-kpi-card-background` → famille `content` ; `--lc-calendar-background` → `layer` ; `--lc-shell-header-background` → `header-fill` ;
//   `--lc-shell-nav-background` → `bar-fill` ; valeur `var(--lc-sys-material-<teinte>)`. La liste complète appartient au cœur : seule la forme est contrôlée au-delà de ces cinq.
// - `-layers` : `linear-gradient(<edge> 0 1px, transparent 1px)` puis `fill-image`, séparés par `, `. Un thème n'a un bloc de repli que pour une famille dont la teinte est transparente.
// Non couvert ici : « le report gagne dans le navigateur » (valeur calculée, feuille chargée après lc-tokens.css) : page Storybook et suite navigateur, T6 ; ici seulement la preuve statique de spécificité.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { renderThemeCss, toDtcg } from './index.js';

const PACKAGE = path.join(import.meta.dirname, '..');
const CLI = path.join(PACKAGE, 'bin', 'lc-tokens.mjs');
const MEDIA = '@media (prefers-reduced-transparency: reduce), (prefers-contrast: more), print';
const SUPPORTS = '@supports not (backdrop-filter: blur(1px))';
const SOLID_ATTR = '[data-lc-surfaces="solid"]';
const SOLID_LIGHT = 'rgb(248, 249, 251)'; // rgba(255,255,255,0.6) sur #eef1f4 (CA-9)
const SOLID_DARK = 'rgb(163, 163, 171)'; // rgba(255,255,255,0.6) sur #1a1a2e (CA-9)
const WHITE_60 = 'rgba(255, 255, 255, 0.6)';
const EDGE = 'rgba(255, 255, 255, 0.5)';
const FILL_IMAGE = 'linear-gradient(180deg, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0) 100%)';

// content : transparent, flou, reflet et dégradé ; layer : opaque, flou seul ; chrome : non réglé.
const MIXED = {
  name: 'verre', extends: 'default',
  overrides: {
    'color.background': '#eef1f4',
    'material.content.fill': WHITE_60, 'material.content.backdrop': 'blur(18px) saturate(1.5)',
    'material.content.edge': EDGE, 'material.content.fill-image': FILL_IMAGE,
    'material.layer.fill': '#fcfcfd', 'material.layer.backdrop': 'blur(24px)',
    'material.action.fill-image': 'linear-gradient(135deg, #0b5f5a 0%, #0e7a73 100%)',
    'decor.background-image': 'radial-gradient(circle at 30% 20%, #dbe7f0 0%, #eef1f4 100%)',
  },
};
// les quatre teintes transparentes, sans flou
const TINTS = {
  name: 'teintes', extends: 'default',
  overrides: {
    'color.background': '#eef1f4', 'color.on-surface-muted': '#262626', // assez sombre pour l'en-tête composé sur on-surface (D167)
    'material.chrome.header-fill': WHITE_60, 'material.chrome.bar-fill': WHITE_60,
    'material.content.fill': WHITE_60, 'material.layer.fill': WHITE_60,
  },
};
const PLAIN = { name: 'plat', extends: 'default', overrides: { 'color.primary': '#0b5f5a', 'color.on-primary': '#ffffff' } };

const css = (definition) => renderThemeCss(definition);

function buildWithCli(definition, extra = []) {
  const directory = mkdtempSync(path.join(tmpdir(), 'lc-material-'));
  try {
    const file = path.join(directory, 'theme.tokens.json');
    const out = path.join(directory, 'theme.css');
    writeFileSync(file, JSON.stringify(toDtcg(definition)));
    const args = extra.length ? extra : ['--name', definition.name];
    const result = spawnSync(process.execPath, [CLI, 'build', '--theme', file, ...args, '--extends', definition.extends, '--out', out], { encoding: 'utf8' });
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    return readFileSync(out, 'utf8');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

/** Règles à plat : { context, selectors, decls: Map } ; les at-rules (@media, @supports) donnent le contexte, espaces normalisés. */
function parseRules(source) {
  const rules = [];
  const walk = (text, context) => {
    let i = 0;
    for (;;) {
      const open = text.indexOf('{', i);
      if (open < 0) return;
      const prelude = text.slice(i, open).trim().replace(/\s+/g, ' ');
      let depth = 1;
      let j = open + 1;
      while (depth > 0 && j < text.length) depth += text[j] === '{' ? 1 : text[j] === '}' ? -1 : 0, j++;
      const body = text.slice(open + 1, j - 1);
      if (prelude.startsWith('@')) walk(body, prelude);
      else {
        const decls = new Map(body.split(';').map((d) => d.trim()).filter(Boolean).map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]));
        rules.push({ context, selectors: prelude.split(/\s*,\s*/), decls });
      }
      i = j;
    }
  };
  walk(source.replace(/\/\*[\s\S]*?\*\//g, ''), '');
  return rules;
}

const OWN = /^--lc-sys-(?:material|decor)-|^--lc-(?!sys-|ref-)/;
/** Déclarations propres à la matière, une chaîne par déclaration, triées. */
const facts = (rules) => rules.flatMap((r) => [...r.decls].filter(([p]) => OWN.test(p)).map(([p, v]) => `${r.context || '-'} | ${r.selectors.join(', ')} | ${p}: ${v}`)).sort();
const find = (rules, context, selectors) => rules.find((r) => r.context === context && r.selectors.join(', ') === selectors);
const props = (rule) => Object.fromEntries(rule?.decls ?? []);

describe('CA-9 composition « source sur fond » (valeurs de la spec)', () => {
  test('CA-9 la teinte transparente est composée sur le fond : variable -solid, thème clair', () => {
    assert.equal(props(find(parseRules(css(MIXED)), '', '[data-theme="verre"]'))['--lc-sys-material-content-fill-solid'], SOLID_LIGHT);
  });

  test('CA-9 thème sombre : rgba(255,255,255,0.6) sur #1a1a2e donne rgb(163, 163, 171)', () => {
    const dark = { name: 'verre-sombre', extends: 'dark', overrides: { 'color.background': '#1a1a2e', 'material.content.fill': WHITE_60 } };
    assert.equal(props(find(parseRules(css(dark)), '', '[data-theme="verre-sombre"]'))['--lc-sys-material-content-fill-solid'], SOLID_DARK);
  });

  test('CA-9 chacune des quatre teintes transparentes a sa variable -solid ; une teinte opaque n\'en a pas', () => {
    const main = props(find(parseRules(css(TINTS)), '', '[data-theme="teintes"]'));
    for (const tint of ['chrome-header-fill', 'chrome-bar-fill', 'content-fill', 'layer-fill']) assert.equal(main[`--lc-sys-material-${tint}-solid`], SOLID_LIGHT, tint);
    const opaque = props(find(parseRules(css(MIXED)), '', '[data-theme="verre"]'));
    assert.equal(opaque['--lc-sys-material-layer-fill-solid'], undefined);
  });

  test('CA-9 fillSolid : valeurs de la spec, alpha 0 = le fond, alpha 1 = la source, arrondi à l\'entier', async () => {
    const { fillSolid } = await import('./material.js');
    assert.equal(fillSolid('rgba(255, 255, 255, 0.6)', '#eef1f4'), 'rgb(248, 249, 251)');
    assert.equal(fillSolid('rgba(255, 255, 255, 0.6)', '#1a1a2e'), 'rgb(163, 163, 171)');
    assert.equal(fillSolid('rgba(255, 255, 255, 0)', '#eef1f4'), 'rgb(238, 241, 244)');
    assert.equal(fillSolid('rgba(255, 255, 255, 1)', '#eef1f4'), 'rgb(255, 255, 255)');
    assert.equal(fillSolid('rgba(0, 0, 0, 0.5)', '#ffffff'), 'rgb(128, 128, 128)'); // 127,5 arrondi à 128
  });
});

describe('CA-17 renderThemeCss et lc-tokens build', () => {
  for (const definition of [MIXED, TINTS]) {
    test(`CA-17 parité (${definition.name}) : mêmes variables de matière, -solid, -layers, report et blocs de repli`, () => {
      const exec = facts(parseRules(css(definition)));
      const build = facts(parseRules(buildWithCli(definition)));
      assert.deepEqual(build, exec);
      assert.ok(exec.some((f) => f.includes('--lc-sys-material-') && f.endsWith(`-fill-solid: ${SOLID_LIGHT}`)), 'aucun -solid émis');
      assert.ok(exec.some((f) => f.startsWith(`${MEDIA} |`)), 'aucun bloc de repli émis');
    });
  }

  test('CA-17 variables dérivées : -solid pour la teinte transparente, -layers = reflet puis dégradé, rien pour une famille non réglée ou opaque', () => {
    const main = props(find(parseRules(css(MIXED)), '', '[data-theme="verre"]'));
    assert.equal(main['--lc-sys-material-content-fill'], WHITE_60);
    assert.equal(main['--lc-sys-material-content-backdrop'], 'blur(18px) saturate(1.5)');
    assert.equal(main['--lc-sys-material-content-layers'], `linear-gradient(${EDGE} 0 1px, transparent 1px), ${FILL_IMAGE}`);
    assert.equal(main['--lc-sys-material-layer-fill'], '#fcfcfd');
    assert.equal(main['--lc-sys-material-layer-layers'], undefined, 'ni edge ni fill-image réglés');
    assert.equal(main['--lc-sys-decor-background-image'], MIXED.overrides['decor.background-image']);
    assert.deepEqual(Object.keys(main).filter((p) => /-material-chrome-/.test(p)), [], 'famille non réglée');
    const edgeOnly = props(find(parseRules(css({ ...MIXED, overrides: { 'material.content.fill': WHITE_60, 'material.content.edge': EDGE } })), '', '[data-theme="verre"]'));
    assert.equal(edgeOnly['--lc-sys-material-content-layers'], `linear-gradient(${EDGE} 0 1px, transparent 1px)`);
    const imageOnly = props(find(parseRules(css({ ...MIXED, overrides: { 'material.content.fill': WHITE_60, 'material.content.fill-image': FILL_IMAGE } })), '', '[data-theme="verre"]'));
    assert.equal(imageOnly['--lc-sys-material-content-layers'], FILL_IMAGE);
  });

  test('CA-17 report : la teinte réglée est reportée sur les tokens de composant, dans le sélecteur du thème', () => {
    for (const [name, build] of [['renderThemeCss', css], ['lc-tokens build', buildWithCli]]) {
      const main = props(find(parseRules(build(TINTS)), '', '[data-theme="teintes"]'));
      assert.equal(main['--lc-shell-header-background'], 'var(--lc-sys-material-chrome-header-fill)', name);
      assert.equal(main['--lc-shell-nav-background'], 'var(--lc-sys-material-chrome-bar-fill)', name);
      assert.equal(main['--lc-card-background'], 'var(--lc-sys-material-content-fill)', name);
      assert.equal(main['--lc-kpi-card-background'], 'var(--lc-sys-material-content-fill)', name);
      assert.equal(main['--lc-calendar-background'], 'var(--lc-sys-material-layer-fill)', name);
    }
    const mixed = props(find(parseRules(css(MIXED)), '', '[data-theme="verre"]'));
    assert.equal(mixed['--lc-card-background'], 'var(--lc-sys-material-content-fill)');
    assert.equal(mixed['--lc-calendar-background'], 'var(--lc-sys-material-layer-fill)');
    assert.equal(mixed['--lc-shell-header-background'], undefined, 'chrome non réglé : pas de report');
    assert.equal(mixed['--lc-shell-nav-background'], undefined);
  });

  test('CA-17 blocs de repli : seulement pour la famille transparente, dans le sélecteur du thème, après le bloc principal', () => {
    for (const [name, build] of [['renderThemeCss', css], ['lc-tokens build', buildWithCli]]) {
      const rules = parseRules(build(MIXED));
      const media = find(rules, MEDIA, '[data-theme="verre"]');
      assert.deepEqual(props(media), { '--lc-sys-material-content-fill': SOLID_LIGHT, '--lc-sys-material-content-backdrop': 'none', '--lc-sys-material-content-layers': 'none' }, name);
      const supports = find(rules, SUPPORTS, '[data-theme="verre"]');
      assert.deepEqual(props(supports), { '--lc-sys-material-content-fill': SOLID_LIGHT, '--lc-sys-material-content-layers': 'none' }, name);
      const main = rules.indexOf(find(rules, '', '[data-theme="verre"]'));
      assert.ok(main >= 0 && main < rules.indexOf(media) && main < rules.indexOf(supports), `${name} : le bloc principal précède les replis`);
      assert.equal(rules.filter((r) => r.context).length, 2, `${name} : aucun repli pour la famille opaque (layer) ni non réglée (chrome)`);
    }
  });

  test('CA-17 une teinte opaque n\'a ni -solid ni repli, même floutée', () => {
    const opaque = { name: 'opaque', extends: 'default', overrides: { 'material.content.fill': '#ffffff', 'material.content.backdrop': 'blur(10px)' } };
    for (const build of [css, buildWithCli]) {
      const rules = parseRules(build(opaque));
      assert.equal(props(find(rules, '', '[data-theme="opaque"]'))['--lc-sys-material-content-fill-solid'], undefined);
      assert.equal(rules.filter((r) => r.context || r.selectors.some((s) => s.includes(SOLID_ATTR))).length, 0);
    }
  });

  test('CA-17 le sélecteur du build est repris en entier dans les replis', () => {
    const list = ':root, [data-theme="verre"]';
    const rules = parseRules(buildWithCli(MIXED, ['--selector', list]));
    for (const context of ['', MEDIA, SUPPORTS]) assert.ok(find(rules, context, list), `${context || 'bloc principal'} : sélecteur complet`);
    assert.ok(props(find(rules, '', list))['--lc-card-background'], 'report dans le sélecteur du thème');
  });

  test('CA-17 un thème sans matière n\'émet aucune variable de matière ni de décor, aucun repli, aucun report', () => {
    for (const out of [css(PLAIN), buildWithCli(PLAIN)]) {
      assert.doesNotMatch(out, /--lc-sys-(?:material|decor)-/);
      assert.doesNotMatch(out, /@media|@supports|data-lc-surfaces/);
      assert.deepEqual(facts(parseRules(out)), []);
    }
  });

  test('CA-17 isSafeCssValue est appliqué au build comme à l\'exécution (preuve statique : une valeur valide ne peut pas la faire échouer)', () => {
    const sources = readdirSync(path.join(PACKAGE, 'lib')).filter((f) => f.endsWith('.mjs') && !/\.test\.mjs$/.test(f)).map((f) => readFileSync(path.join(PACKAGE, 'lib', f), 'utf8'));
    const core = readFileSync(path.join(PACKAGE, 'theme', 'material.js'), 'utf8');
    assert.ok(/isSafeCssValue/.test(core) || sources.some((s) => /isSafeCssValue/.test(s)), 'isSafeCssValue absent du code qui écrit la feuille au build');
  });

  test('CA-17 ordre de chargement : lc-tokens.css déclare les tokens reportés au même niveau de spécificité que le thème, le thème chargé après gagne', () => {
    const main = props(find(parseRules(css(TINTS)), '', '[data-theme="teintes"]'));
    const reported = Object.keys(main).filter((p) => /^--lc-(?!sys-|ref-)/.test(p));
    assert.ok(reported.length >= 5, 'aucun report à comparer');
    const base = parseRules(readFileSync(path.join(PACKAGE, 'dist', 'css', 'lc-tokens.css'), 'utf8'));
    for (const prop of reported) {
      const declaring = base.filter((r) => r.decls.has(prop)).flatMap((r) => r.selectors);
      assert.ok(declaring.length > 0, prop);
      // :root et [data-theme="x"] valent tous deux (0,1,0) : à égalité, la dernière feuille chargée l'emporte.
      assert.ok(declaring.every((s) => /^(?::root|\[data-theme="[\w-]+"\])$/.test(s)), `${prop} : ${declaring.join(' ; ')}`);
    }
  });
});

describe('CA-26 surfaces pleines à la demande (feuille)', () => {
  const list = ':root, [data-theme="verre"]';
  const suffixed = list.split(', ').map((s) => `${s}${SOLID_ATTR}`).join(', ');

  test('CA-26 mêmes déclarations que le bloc @media, sous chaque sélecteur du thème suffixé', () => {
    for (const [name, out] of [['renderThemeCss', css(MIXED)], ['lc-tokens build', buildWithCli(MIXED)], ['liste de sélecteurs', buildWithCli(MIXED, ['--selector', list])]]) {
      const rules = parseRules(out);
      const selectors = name === 'liste de sélecteurs' ? list : '[data-theme="verre"]';
      const media = props(find(rules, MEDIA, selectors));
      assert.ok(Object.keys(media).length > 0, `${name} : bloc @media absent`);
      const solid = find(rules, '', name === 'liste de sélecteurs' ? suffixed : `[data-theme="verre"]${SOLID_ATTR}`);
      assert.deepEqual(props(solid), media, name);
    }
  });

  test('CA-26 rien sans thème de matière', () => {
    for (const out of [css(PLAIN), buildWithCli(PLAIN)]) assert.doesNotMatch(out, /data-lc-surfaces/);
  });
});
