// Contrôles d'un thème produit pour le CLI et le build : mêmes validation et contraste que le module navigateur.
import { readFile } from 'node:fs/promises';
import { baseContrastLines, checkComponentContrast, checkMaterialContrast, contrastMessage, mixToward } from '../theme/check-theme.js';
import { contrastRatio, cssVarOf, fromDtcg, parseColor, validateTheme } from '../theme/index.js';
import { parseRgba } from '../theme/contrast.js';
import { fillSolid } from '../theme/material.js';
import { isValidValue } from '../theme/values.js';
import { SCOPE_MIX } from './scope-mix.mjs';
import { resolvedTokens } from './tokens.mjs';

/** Jetons de couleur de l'en-tête de `lc-app-shell` qu'un thème peut poser, en littéraux (ADR 0014). */
const SHELL_HEADER_TOKENS = ['shell.header-background', 'shell.header-color', 'shell.header-accent', 'shell.header-on-accent', 'shell.header-field-background', 'shell.page-bar-color'];
/** Zone de contenu et fond de la barre de page de `lc-app-shell` : couleur littérale, transparence admise (un thème verre met la zone de contenu à `rgba(0, 0, 0, 0)` pour laisser voir le décor). */
const SHELL_TRANSLUCENT_TOKENS = ['shell.content-background', 'shell.page-bar-background'];
const MIN_TEXT_CONTRAST = 4.5;

/** Jetons `sys` résolus par Style Dictionary, au format « variable CSS → valeur » attendu par checkContrast. */
function systemVars(tokens) {
  return Object.fromEntries([...tokens].filter(([tokenPath]) => tokenPath.startsWith('sys.')).map(([tokenPath, value]) => [cssVarOf(tokenPath.slice(4)), String(value)]));
}

const readDefinition = async (baseTheme, themeFile) => fromDtcg(JSON.parse(await readFile(themeFile, 'utf8')), { name: 'check', extends: baseTheme });

/** Erreurs de validation d'un thème produit déjà lu (même règles que `validateTheme` dans le navigateur). */
function validateDefinition(definition) {
  // Les jetons d'en-tête ne sont pas des surcharges de `sys` : admis ici, en littéraux, sans passer par le schéma du navigateur.
  const shellEntries = Object.entries(definition.overrides).filter(([tokenPath]) => SHELL_HEADER_TOKENS.includes(tokenPath));
  const overrides = Object.fromEntries(Object.entries(definition.overrides).filter(([tokenPath]) => !SHELL_HEADER_TOKENS.includes(tokenPath) && !SHELL_TRANSLUCENT_TOKENS.includes(tokenPath)));
  const contentIssues = SHELL_TRANSLUCENT_TOKENS.filter((tokenPath) => definition.overrides[tokenPath] !== undefined && !isValidValue('color', definition.overrides[tokenPath], new Set()))
    .map((tokenPath) => ({ path: tokenPath, code: 'invalid-value', message: `Valeur refusée pour « ${tokenPath} » (couleur littérale attendue : ni référence, ni nom de couleur).` }));
  const shellIssues = shellEntries.filter(([, value]) => !isValidValue('color', value, new Set()) || !parseColor(value))
    .map(([tokenPath]) => ({ path: tokenPath, code: 'invalid-value', message: `Valeur refusée pour « ${tokenPath} » (couleur opaque attendue, en littéral : ni référence, ni transparence).` }));
  return [...validateTheme({ ...definition, overrides }, { identity: false }).errors, ...shellIssues, ...contentIssues];
}

/** Erreurs de validation d'un fichier DTCG de thème produit. */
export async function validateThemeFile(baseTheme, themeFile) {
  return validateDefinition(await readDefinition(baseTheme, themeFile));
}

/** En-tête sans plaque (`shell.header-fade` au-dessus de 0) : ni `shell.header-background` ni la teinte `header-fill` ne sont peints. */
const withoutPlate = (resolved) => parseFloat(resolved.get('shell.header-fade') ?? '0') > 0;

/** Ce qu'il y a alors derrière son texte : la zone de contenu (`--_ground` de `lc-app-shell`), et la surface de la page dans les boutons en pastille. */
function floatingHeaderGrounds(resolved) {
  const ground = resolved.get('shell.content-background');
  return [
    ground === undefined ? ['sys.color.surface-sunken', resolved.get('sys.color.surface-sunken')] : ['shell.content-background', fillSolid(ground, resolved.get('sys.color.background'))],
    ['sys.color.surface', resolved.get('sys.color.surface')],
  ];
}

/**
 * Paires de texte de la portée de l'en-tête ; seulement quand le thème pose `shell.header-color` (le déclencheur).
 * Un thème qui règle `chrome.header-fill` sans poser `shell.header-background` peint l'en-tête avec la teinte reportée : ses paires se
 * calculent alors sur la teinte composée (`checkMaterialContrast`), pas sur la valeur de repli du jeton de composant.
 */
function shellHeaderPairs(resolved, isSet) {
  const text = resolved.get('shell.header-color');
  const background = resolved.get('shell.header-background');
  const [accent, onAccent] = [resolved.get('shell.header-accent'), resolved.get('shell.header-on-accent')];
  const pairs = [];
  if (text !== undefined && (withoutPlate(resolved) || !isSet('material.chrome.header-fill') || isSet('shell.header-background'))) {
    // Le texte grisé reste mélangé vers `header-background`, comme dans la feuille, même quand ce fond n'est plus peint.
    const muted = mixToward(text, background, SCOPE_MIX.muted);
    for (const [path, value] of withoutPlate(resolved) ? floatingHeaderGrounds(resolved) : [['shell.header-background', background]]) {
      pairs.push(['shell.header-color', text, path, value]);
      if (muted) pairs.push(['shell.header-color-muted', muted, path, value]);
    }
  }
  // Champ creusé : la saisie et le texte grisé, sur le fond propre aux champs.
  const field = resolved.get('shell.header-field-background');
  if (text !== undefined && field !== undefined) {
    pairs.push(['shell.header-color', text, 'shell.header-field-background', field]);
    const placeholder = mixToward(text, background, SCOPE_MIX.muted);
    if (placeholder) pairs.push(['shell.header-color-muted', placeholder, 'shell.header-field-background', field]);
  }
  // Comme le CSS : un seul des deux posé, l'absent prend la valeur de la page.
  if (text !== undefined && (accent !== undefined || onAccent !== undefined)) {
    pairs.push(['shell.header-on-accent', onAccent ?? resolved.get('sys.color.on-primary-container'), 'shell.header-accent', accent ?? resolved.get('sys.color.primary-container')]);
  }
  // Barre de page : texte sur le fond que lit la chaîne de teintes (`--_pb-solid` : teinte `-solid` des barres, sinon fond de la barre, sinon fond de l'en-tête).
  const barText = resolved.get('shell.page-bar-color');
  if (barText !== undefined) {
    const page = resolved.get('sys.color.background');
    const barFill = isSet('material.chrome.bar-fill') && parseRgba(resolved.get('sys.material.chrome.bar-fill'))[3] < 1 ? resolved.get('sys.material.chrome.bar-fill') : undefined;
    const [barPath, barBackground] = barFill !== undefined ? ['sys.material.chrome.bar-fill', barFill] : isSet('shell.page-bar-background') ? ['shell.page-bar-background', resolved.get('shell.page-bar-background')] : ['shell.header-background', background];
    pairs.push(['shell.page-bar-color', barText, barPath, fillSolid(barBackground, page)]);
  }
  return pairs.flatMap(([foregroundPath, foregroundValue, backgroundPath, backgroundValue]) => {
    const ratio = contrastRatio(foregroundValue, backgroundValue);
    return ratio === null ? [] : [{ foregroundPath, backgroundPath, foregroundValue, backgroundValue, ratio, minimum: MIN_TEXT_CONTRAST, ok: ratio >= MIN_TEXT_CONTRAST, code: 'contrast-insufficient' }];
  });
}

/** Contrôles d'un thème : jetons inconnus ou valeurs refusées, puis contraste des paires. */
export async function checkTheme(baseTheme, themeFile) {
  const definition = themeFile ? await readDefinition(baseTheme, themeFile) : { overrides: {} };
  const issues = themeFile ? validateDefinition(definition) : [];
  // Un thème refusé n'est pas compilé : ses valeurs pourraient faire échouer Style Dictionary.
  if (issues.length > 0) return { errors: issues.map((issue) => issue.message), report: [] };
  const tokens = await resolvedTokens(baseTheme, themeFile);
  const isSet = (tokenPath) => Object.hasOwn(definition.overrides, tokenPath);
  const text = tokens.get('shell.header-color');
  const header = text === undefined ? undefined : [{ path: 'shell.header-color', value: text }, { path: 'shell.header-color-muted', value: text, mix: SCOPE_MIX.muted }, { path: 'sys.color.border-strong', value: text, mix: SCOPE_MIX['border-strong'] }];
  const report = [
    ...baseContrastLines(systemVars(tokens)),
    ...checkComponentContrast((tokenPath) => tokens.get(tokenPath), isSet),
    ...shellHeaderPairs(tokens, isSet),
    ...checkMaterialContrast((tokenPath) => tokens.get(`sys.${tokenPath}`), (tokenPath) => isSet(tokenPath) || (tokenPath === 'shell.header-background' && withoutPlate(tokens)), header),
  ];
  return { errors: report.filter((line) => !line.ok).map(contrastMessage), report };
}
