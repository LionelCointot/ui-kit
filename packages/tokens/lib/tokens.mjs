// Construction des thèmes avec Style Dictionary 5 (format DTCG, ADR-0001) ; les contrôles sont dans check.mjs.
import StyleDictionary from 'style-dictionary';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDtcg } from '../theme/dtcg.js';
import { materialCss } from '../theme/material.js';
import { isSafeCssValue } from '../theme/values.js';

export const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(PACKAGE_ROOT, 'src');
export const BASE_THEMES = ['default', 'dark'];

function sources(baseTheme, themeFile) {
  return [
    `${SRC}/ref/**/*.tokens.json`,
    `${SRC}/sys/${baseTheme}.tokens.json`,
    `${SRC}/components/**/*.tokens.json`,
    ...(themeFile ? [path.resolve(themeFile)] : []),
  ];
}

function createDictionary(baseTheme, themeFile, files = [], buildPath = 'dist/') {
  if (!BASE_THEMES.includes(baseTheme)) {
    throw new Error(`Thème de base inconnu : « ${baseTheme} » (attendu : ${BASE_THEMES.join(', ')}).`);
  }
  return new StyleDictionary({
    source: sources(baseTheme, themeFile),
    usesDtcg: true,
    log: { verbosity: 'silent', warnings: 'disabled', errors: { brokenReferences: 'throw' } },
    platforms: {
      css: { transforms: ['name/kebab'], prefix: 'lc', buildPath, files },
    },
  });
}

/** Écrit un fichier CSS de variables pour les jetons retenus par `filter`. */
export async function buildCss({ baseTheme, themeFile, selector, buildPath, destination, filter }) {
  const dictionary = createDictionary(baseTheme, themeFile, [
    { destination, format: 'css/variables', filter, options: { selector, outputReferences: true } },
  ], buildPath.endsWith('/') ? buildPath : `${buildPath}/`);
  await dictionary.buildAllPlatforms();
}

// Déclaration d'une variable écrite par Style Dictionary, avec son éventuel commentaire de description.
const DECLARATION = /^ {2}(--[\w-]+): (.*?);(?: \/\*\*.*\*\/)?$/;

/**
 * Complète la feuille d'un thème produit écrite par `buildCss` : valeurs contrôlées par isSafeCssValue (comme `renderThemeCss`),
 * puis matière et décor du thème (variables dérivées, report, replis, surfaces pleines) par le même cœur qu'à l'exécution.
 * Tout est calculé avant d'écrire : en cas d'erreur, aucun fichier n'est touché par cette étape.
 */
export async function addMaterial({ baseTheme, themeFile, selector, buildPath, destination }) {
  const file = path.join(buildPath, destination);
  const css = await readFile(file, 'utf8');
  for (const line of css.split('\n')) {
    if (!line.startsWith('  --')) continue;
    const declaration = DECLARATION.exec(line);
    if (!declaration) throw new Error(`Déclaration non reconnue dans la feuille produite : « ${line.trim()} ».`);
    if (!isSafeCssValue(declaration[2])) throw new Error(`Valeur refusée pour ${declaration[1]}.`);
  }
  const { overrides } = fromDtcg(JSON.parse(await readFile(themeFile, 'utf8')), { name: 'build', extends: baseTheme });
  const background = (await resolvedTokens(baseTheme, themeFile)).get('sys.color.background');
  const material = materialCss(overrides, background, selector);
  // Les lignes entrent dans le bloc principal, les replis le suivent ; `buildCss` n'écrit qu'une seule règle, d'où le dernier « } ».
  const end = css.lastIndexOf('}');
  await writeFile(file, `${css.slice(0, end)}${material.lines.map((line) => `${line}\n`).join('')}${css.slice(end)}${material.after}`);
}

/** Jetons résolus à plat : « sys.color.primary » → valeur finale. */
export async function resolvedTokens(baseTheme, themeFile) {
  const dictionary = createDictionary(baseTheme, themeFile);
  const tree = await dictionary.exportPlatform('css');
  const flat = new Map();
  const walk = (node, trail) => {
    if (node && typeof node === 'object' && '$value' in node) {
      flat.set(trail.join('.'), node.$value);
      return;
    }
    for (const [key, child] of Object.entries(node ?? {})) {
      if (!key.startsWith('$')) walk(child, [...trail, key]);
    }
  };
  walk(tree, []);
  return flat;
}

// Un token `emitWhenSet` n'est émis en CSS que si un fichier de thème le règle (spec 2026-12-effets-et-decor, CA-1).
export const isSystemToken = (token) => token.path[0] === 'sys' && !token.$extensions?.lc?.emitWhenSet;
export const isBaseToken = (token) => token.path[0] !== 'sys';

/**
 * Jetons d'un thème produit : tous les jetons sémantiques de la base choisie (surcharges du produit appliquées)
 * et tout autre jeton déclaré par le fichier du produit. Un thème dérivé de « dark » reste ainsi sombre même
 * pour les jetons qu'il ne surcharge pas (sinon ils retomberaient sur les valeurs de `:root`, claires).
 */
export const productThemeFilter = (themeFile) => (token) =>
  isSystemToken(token) || path.resolve(token.filePath) === path.resolve(themeFile);
