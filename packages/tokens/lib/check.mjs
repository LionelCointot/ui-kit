// Contrôles d'un thème produit pour le CLI et le build : mêmes validation et contraste que le module navigateur.
import { readFile } from 'node:fs/promises';
import { checkMaterialContrast, mixToward, translucentMessage } from '../theme/check-theme.js';
import { checkContrast, contrastRatio, cssVarOf, fromDtcg, parseColor, validateTheme } from '../theme/index.js';
import { isValidValue } from '../theme/values.js';
import { SCOPE_MIX } from './scope-mix.mjs';
import { resolvedTokens } from './tokens.mjs';

/** Jetons de couleur de l'en-tête de `lc-app-shell` qu'un thème peut poser, en littéraux (ADR 0014). */
const SHELL_HEADER_TOKENS = ['shell.header-background', 'shell.header-color', 'shell.header-accent', 'shell.header-on-accent'];
const MIN_TEXT_CONTRAST = 4.5;

/** Jetons `sys` résolus par Style Dictionary, au format « variable CSS → valeur » attendu par checkContrast. */
function systemVars(tokens) {
  return Object.fromEntries([...tokens].filter(([tokenPath]) => tokenPath.startsWith('sys.')).map(([tokenPath, value]) => [cssVarOf(tokenPath.slice(4)), String(value)]));
}

/** Erreurs de validation d'un fichier DTCG de thème produit (même règles que `validateTheme` dans le navigateur). */
export async function validateThemeFile(baseTheme, themeFile) {
  const definition = fromDtcg(JSON.parse(await readFile(themeFile, 'utf8')), { name: 'check', extends: baseTheme });
  // Les jetons d'en-tête ne sont pas des surcharges de `sys` : admis ici, en littéraux, sans passer par le schéma du navigateur.
  const shellEntries = Object.entries(definition.overrides).filter(([tokenPath]) => SHELL_HEADER_TOKENS.includes(tokenPath));
  const overrides = Object.fromEntries(Object.entries(definition.overrides).filter(([tokenPath]) => !SHELL_HEADER_TOKENS.includes(tokenPath)));
  const shellIssues = shellEntries.filter(([, value]) => !isValidValue('color', value, new Set()) || !parseColor(value))
    .map(([tokenPath]) => ({ path: tokenPath, code: 'invalid-value', message: `Valeur refusée pour « ${tokenPath} » (couleur opaque attendue, en littéral : ni référence, ni transparence).` }));
  return [...validateTheme({ ...definition, overrides }, { identity: false }).errors, ...shellIssues];
}

export { mixToward };

/**
 * Paires de texte de la portée de l'en-tête ; seulement quand le thème pose `shell.header-color` (le déclencheur).
 * Un thème qui règle `chrome.header-fill` sans poser `shell.header-background` peint l'en-tête avec la teinte reportée : ses paires se
 * calculent alors sur la teinte composée (`checkMaterialContrast`), pas sur la valeur de repli du jeton de composant.
 */
function shellHeaderPairs(resolved, isSet) {
  const text = resolved.get('shell.header-color');
  if (text === undefined) return [];
  const background = resolved.get('shell.header-background');
  const [accent, onAccent] = [resolved.get('shell.header-accent'), resolved.get('shell.header-on-accent')];
  const pairs = [];
  if (!isSet('material.chrome.header-fill') || isSet('shell.header-background')) {
    pairs.push(['shell.header-color', text, 'shell.header-background', background]);
    const muted = mixToward(text, background, SCOPE_MIX.muted);
    if (muted) pairs.push(['shell.header-color-muted', muted, 'shell.header-background', background]);
  }
  // Comme le CSS : un seul des deux posé, l'absent prend la valeur de la page.
  if (accent !== undefined || onAccent !== undefined) {
    pairs.push(['shell.header-on-accent', onAccent ?? resolved.get('sys.color.on-primary-container'), 'shell.header-accent', accent ?? resolved.get('sys.color.primary-container')]);
  }
  return pairs.flatMap(([foregroundPath, foregroundValue, backgroundPath, backgroundValue]) => {
    const ratio = contrastRatio(foregroundValue, backgroundValue);
    return ratio === null ? [] : [{ foregroundPath, backgroundPath, foregroundValue, backgroundValue, ratio, minimum: MIN_TEXT_CONTRAST, ok: ratio >= MIN_TEXT_CONTRAST }];
  });
}

/** Contrôles d'un thème : jetons inconnus ou valeurs refusées, puis contraste des paires. */
export async function checkTheme(baseTheme, themeFile) {
  const issues = themeFile ? await validateThemeFile(baseTheme, themeFile) : [];
  // Un thème refusé n'est pas compilé : ses valeurs pourraient faire échouer Style Dictionary.
  if (issues.length > 0) return { errors: issues.map((issue) => issue.message), report: [] };
  const tokens = await resolvedTokens(baseTheme, themeFile);
  const resolved = systemVars(tokens);
  const { overrides } = themeFile ? fromDtcg(JSON.parse(await readFile(themeFile, 'utf8')), { name: 'check', extends: baseTheme }) : { overrides: {} };
  const isSet = (tokenPath) => Object.hasOwn(overrides, tokenPath);
  const text = tokens.get('shell.header-color');
  const header = text === undefined ? undefined : [{ path: 'shell.header-color', value: text }, { path: 'shell.header-color-muted', value: text, mix: SCOPE_MIX.muted }];
  const report = checkContrast(resolved).map(({ fg, bg, fgValue, bgValue, ratio, required, pass }) => ({
    foregroundPath: `sys.${fg}`, backgroundPath: `sys.${bg}`, foregroundValue: fgValue, backgroundValue: bgValue, ratio, minimum: required, ok: pass,
  })).concat(shellHeaderPairs(tokens, isSet), checkMaterialContrast((tokenPath) => tokens.get(`sys.${tokenPath}`), isSet, header));
  const errors = report.filter((line) => !line.ok).map((line) => line.code ? translucentMessage(line) :
    `Contraste insuffisant : ${line.foregroundPath} (${line.foregroundValue}) sur ${line.backgroundPath} (${line.backgroundValue}) = ${line.ratio.toFixed(2)}:1, minimum ${line.minimum}:1.`);
  return { errors, report };
}
