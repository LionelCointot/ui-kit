// Contrôle de contraste de la matière et du décor (spec 2026-12-effets-et-decor, § 5.3) : échantillons de fond dérivés, teintes composées,
// paires nouvelles. Importé statiquement par `registerThemes` (par `@lionelcointot/ui-tokens/theme`, décision 17) ; le CLI l'appelle aussi.
// Seuls les jetons que le thème règle (`isSet`) sont contrôlés : un thème sans matière ni décor ne reçoit aucune paire de plus.
import { checkContrast } from './check-contrast.js';
import { contrastRatio, parseColor, parseRgba, toHex } from './contrast.js';
import { FAMILIES, fillSolid } from './material.js';
import { baseValuesByName } from './model.js';
import { resolveTheme } from './resolve.js';

export const TRANSLUCENT_CODE = 'contrast-translucent';

const TEXT = 4.5;
const NON_TEXT = 3;
/** Valeur de repli d'une teinte quand seul son dégradé est réglé : `color.surface-raised`, sauf la barre. */
const FALLBACKS = { 'chrome.bar-fill': 'color.surface' };
/** Teinte (chemin sans `sys.`), valeur de repli, famille (portée du dégradé `fill-image`) : les familles viennent de `material.js`. */
const TINTS = Object.entries(FAMILIES).flatMap(([family, tints]) => tints.map((tint) => [`material.${family}.${tint}`, FALLBACKS[`${family}.${tint}`] ?? 'color.surface-raised', family]));
/** Couleurs des boutons et des cartes pleines (`LcThemeColor`). */
const SOLID_COLORS = ['primary', 'secondary', 'success', 'warning', 'error', 'highlight', 'neutral'];
const HEADER_FILL = 'material.chrome.header-fill';
/** Chemin de l'entrée de `header` qui porte la force (`mix`, %) du mélange de `border-strong` dans la portée de l'en-tête (`--_mix-border-strong`, ADR 0014). */
const HEADER_BORDER = 'sys.color.border-strong';
const COLOR_IN_GRADIENT = /#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)/g;

/** Textes et fonds de composant qu'un thème règle : `[texte, fond]`, chacun du jeton lu par la feuille du composant à son repli `sys`. L'en-tête du cadre (`shell.*`) est contrôlé dans `lib/check.mjs`. */
const COMPONENT_PAIRS = [
  [['sys.color.on-surface'], ['input.background', 'sys.color.surface-raised']],
  [['sys.color.on-surface-subtle'], ['input.background', 'sys.color.surface-raised']], // texte d'aide
  [['sys.color.on-surface'], ['message-composer.background', 'sys.color.surface-raised']],
  [['sys.color.on-surface-muted'], ['message-composer.background', 'sys.color.surface-raised']], // texte d'aide
  [['sys.color.on-surface'], ['table.header-background', 'sys.color.surface-sunken']], // lc-table
  [['sys.color.on-surface-muted'], ['table.header-background', 'sys.color.surface-sunken']], // lc-data-table
  [['sys.color.on-secondary-container'], ['data-table.chip-background', 'sys.color.secondary-container']],
  [['sys.color.on-secondary-container'], ['nav-item.badge-background', 'sys.color.secondary-container']],
  [['segmented-control.pill-fg', 'sys.color.on-surface'], ['segmented-control.pill-bg', 'sys.color.surface-raised']],
  [['tabbar.active-color', 'sys.color.on-primary'], ['tabbar.active-background', 'sys.color.primary']],
];

const isOpaque = (color) => parseColor(color) !== null;
const hex = (color) => (isOpaque(color) ? toHex(parseColor(color)) : color);
const stopsOf = (gradient) => (gradient && gradient !== 'none' ? gradient.match(COLOR_IN_GRADIENT) ?? [] : []);
/** `top` posé sur `bottom` ; `null` : aucun fond opaque connu, seule une teinte opaque reste lisible. */
const over = (top, bottom) => (bottom === null ? top : fillSolid(top, bottom));

/** Texte mélangé vers le fond (interpolation sRGB, comme `color-mix` de la portée) : `percent` % de fond. Null si une couleur est translucide. */
export function mixToward(color, background, percent) {
  const [a, b] = [parseColor(color), parseColor(background)];
  if (!a || !b) return null;
  return toHex(a.map((channel, i) => Math.round(channel * (1 - percent / 100) + b[i] * (percent / 100))));
}

/**
 * Échantillons de fond, dérivés et non déclarés : `color.background` et chaque arrêt du décor composé dessus. Un fond de page
 * transparent est permis (décision 16) : il n'est pas un échantillon (comme avant, une paire non opaque est ignorée), aucun refus n'en découle.
 * @returns {string[]} couleurs opaques, sans doublon
 */
export function backgroundSamples(background, decorImage) {
  const colors = [background, ...stopsOf(decorImage).map((stop) => fillSolid(stop, background))];
  return [...new Set(colors.filter(isOpaque).map(hex))];
}

const withoutAlpha = (color) => toHex(parseRgba(color).slice(0, 3));

/** Surfaces d'une teinte : teinte composée sur chaque échantillon, puis chaque arrêt du dégradé de la famille composé sur cette teinte. */
function tintSurfaces([tintPath, fallback, family], get, isSet, samples) {
  const isHeader = tintPath === HEADER_FILL;
  const tint = isSet(tintPath) ? get(tintPath) : get(fallback);
  const image = isSet(`material.${family}.fill-image`) ? get(`material.${family}.fill-image`) : 'none';
  return (samples.length > 0 ? samples : [null]).flatMap((sample) => {
    const where = sample === null ? '' : ` composé sur l'échantillon ${hex(sample)}`;
    const base = over(tint, sample);
    // Le texte atténué se mélange vers la teinte sans son alpha ; dans la portée de l'en-tête, vers `-solid` (la teinte sur `color.background`, `--_h-solid` de `ui-angular.css`).
    const mixTarget = isHeader ? fillSolid(tint, get('color.background')) : withoutAlpha(tint);
    return [[`sys.${tintPath}${where}`, base], ...stopsOf(image).map((stop) => [`sys.${tintPath} (arrêt ${hex(stop)} de son dégradé)${where}`, fillSolid(stop, base)])]
      .filter(([, color]) => isOpaque(color)).map(([name, color]) => ({ name, color, mixTarget }));
  });
}

/**
 * Paires nouvelles du § 5.3 : une ligne par paire, au pire ratio sur les échantillons et les arrêts. Un `-solid` est la teinte composée
 * sur `color.background` : c'est l'échantillon de fond, déjà couvert.
 * @param {(tokenPath: string) => string | undefined} get valeur d'un jeton `sys` (chemin sans `sys.`)
 * @param {(tokenPath: string) => boolean} isSet le thème règle ce jeton
 * @param {Array<{ path: string, value: string, mix?: number }>} [header] textes de la portée de l'en-tête, quand le thème pose `shell.header-color`
 *   (`mix` : % de la teinte composée mélangé au texte, pour le texte atténué ; l'entrée `sys.color.border-strong` porte la force du mélange du contour,
 *   absente : le contour de la page) ; la première entrée est le texte d'en-tête, aussi anneau de focus de la portée ; absent : l'en-tête porte `on-surface` et `on-surface-muted`
 * @returns {Array<{ foregroundPath: string, backgroundPath: string, foregroundValue: string, backgroundValue: string, ratio: number, minimum: number, ok: boolean, code: string }>}
 */
export function checkMaterialContrast(get, isSet, header) {
  const lines = [];
  const [onSurface, muted] = [get('color.on-surface'), get('color.on-surface-muted')];
  const bodyTexts = [{ path: 'sys.color.on-surface', value: onSurface }, { path: 'sys.color.on-surface-muted', value: muted }];
  const headerBorder = header?.find((text) => text.path === HEADER_BORDER);
  const headerTexts = header?.filter((text) => text !== headerBorder) ?? bodyTexts;
  const samples = backgroundSamples(get('color.background'), isSet('decor.background-image') ? get('decor.background-image') : undefined);
  const evaluate = (foregroundPath, foreground, surfaces, minimum) => {
    let worst = null;
    for (const surface of surfaces) {
      const value = typeof foreground === 'function' ? foreground(surface) : foreground;
      const ratio = value ? contrastRatio(value, surface.color) : null;
      if (ratio !== null && (worst === null || ratio < worst.ratio)) worst = { ratio, value, surface };
    }
    if (worst) lines.push({ foregroundPath, backgroundPath: worst.surface.name, foregroundValue: worst.value, backgroundValue: worst.surface.color, ratio: worst.ratio, minimum, ok: worst.ratio >= minimum, code: TRANSLUCENT_CODE });
  };
  const evaluateTexts = (texts, surfaces) => {
    for (const { path, value, mix } of texts) evaluate(path, mix ? (surface) => mixToward(value, surface.mixTarget, mix) : value, surfaces, TEXT);
  };

  if (isSet('decor.background-image')) {
    const direct = samples.map((color) => ({ name: `échantillon de fond ${hex(color)}`, color }));
    evaluate('sys.color.on-surface', onSurface, direct, TEXT);
    evaluate('sys.color.on-surface-muted', muted, direct, TEXT);
  }
  if (isSet('material.action.fill-image')) {
    const buttons = (samples.length > 0 ? samples : [null]).flatMap((sample) => stopsOf(get('material.action.fill-image')).map((stop) => ({ name: `sys.material.action.fill-image (arrêt ${hex(stop)})`, color: over(stop, sample) }))).filter((surface) => isOpaque(surface.color));
    evaluate('sys.color.on-primary', get('color.on-primary'), buttons, TEXT);
  }
  // Voiles des surfaces pleines : texte de chaque couleur sur les arrêts, au repos, sous la teinte de survol et à l'appui (sans teinte).
  const veils = [['solid-face', ' au repos', 0], ['solid-face', ' au survol', Number(get('state.hover-opacity')) * 100], ['solid-pressed-face', ' à l\'appui', 0]].filter(([token]) => isSet(`relief.${token}`));
  for (const name of veils.length > 0 ? SOLID_COLORS : []) {
    const [color, text] = [get(`color.${name}`), get(`color.on-${name}`)];
    if (!isOpaque(color) || !isOpaque(text)) continue;
    evaluate(`sys.color.on-${name}`, text, veils.flatMap(([token, when, tint]) => stopsOf(get(`relief.${token}`)).map((stop) => ({ name: `sys.color.${name} sous sys.relief.${token}${when} (arrêt ${hex(stop)})`, color: fillSolid(stop, mixToward(color, text, tint)) }))), TEXT);
  }

  // `shell.header-background` réglé : c'est lui qui peint l'en-tête, la teinte `header-fill` n'y est pas lue (ses paires sont dans `shellHeaderPairs`).
  const active = TINTS.filter(([tintPath, , family]) => (isSet(tintPath) || isSet(`material.${family}.fill-image`)) && !(tintPath === HEADER_FILL && isSet('shell.header-background')));
  for (const tint of active) {
    const isHeader = tint[0] === HEADER_FILL;
    const surfaces = tintSurfaces(tint, get, isSet, samples);
    evaluateTexts(isHeader ? headerTexts : bodyTexts, surfaces);
    // La portée de l'en-tête recalcule `border-strong` (teinte mélangée vers le texte d'en-tête) et pose l'anneau de focus au texte d'en-tête (`ui-angular.css`).
    evaluate('sys.color.border-strong', isHeader && headerBorder ? (surface) => mixToward(surface.mixTarget, header[0].value, headerBorder.mix) : get('color.border-strong'), surfaces, NON_TEXT);
    evaluate('sys.color.focus-ring', isHeader && header ? header[0].value : get('color.focus-ring'), surfaces, NON_TEXT);
    // Surface qui flotte sur du texte qui défile dessous : la teinte posée sur `on-surface`, avec ses propres textes dessus.
    if (tint[0] !== 'material.content.fill' && isSet(tint[0]) && isOpaque(onSurface)) {
      const floating = [{ name: `sys.${tint[0]} composé sur sys.color.on-surface`, color: fillSolid(get(tint[0]), onSurface), mixTarget: isHeader ? fillSolid(get(tint[0]), get('color.background')) : withoutAlpha(get(tint[0])) }];
      evaluateTexts(isHeader ? headerTexts : bodyTexts.slice(0, 1), floating);
    }
  }
  if (isSet('material.content.fill') && isSet('material.layer.fill')) {
    const stacked = (samples.length > 0 ? samples : [null]).map((sample) => {
      const where = sample === null ? '' : ` sur l'échantillon ${hex(sample)}`;
      return { name: `sys.material.content.fill sur sys.material.layer.fill${where}`, color: over(get('material.content.fill'), over(get('material.layer.fill'), sample)) };
    }).filter((surface) => isOpaque(surface.color));
    evaluate('sys.color.on-surface', onSurface, stacked, TEXT);
    evaluate('sys.color.on-surface-muted', muted, stacked, TEXT);
  }
  return lines;
}

/**
 * Couleurs de composant réglées par le thème, contre leur texte ou leur fond. Une paire dont aucun jeton n'est réglé est déjà une paire de base ;
 * une couleur translucide est ignorée, comme dans `checkContrast`.
 * @param {(tokenPath: string) => string | undefined} get valeur d'un jeton, chemin complet (`sys.` compris)
 * @param {(tokenPath: string) => boolean} isSet le thème règle ce jeton de composant
 */
export function checkComponentContrast(get, isSet) {
  return COMPONENT_PAIRS.flatMap((pair) => {
    const [foregroundPath, backgroundPath] = pair.map((candidates) => candidates.find((tokenPath) => tokenPath.startsWith('sys.') || isSet(tokenPath)));
    if (foregroundPath.startsWith('sys.') && backgroundPath.startsWith('sys.')) return [];
    const [foregroundValue, backgroundValue] = [get(foregroundPath), get(backgroundPath)];
    const ratio = contrastRatio(foregroundValue, backgroundValue);
    return ratio === null ? [] : [{ foregroundPath, backgroundPath, foregroundValue, backgroundValue, ratio, minimum: TEXT, ok: ratio >= TEXT, code: 'contrast-insufficient' }];
  });
}

const contrastDetail = (line) =>
  `${line.foregroundPath} (${line.foregroundValue}) sur ${line.backgroundPath} (${line.backgroundValue}) = ${line.ratio.toFixed(2)}:1, minimum ${line.minimum}:1.`;

/** Message d'une paire en échec au CLI : code, paire, valeurs, ratio et seuil. */
export const contrastMessage = (line) => `${line.code} : ${contrastDetail(line)}`;

/** Paires de base (`checkContrast`) au format des lignes de `checkMaterialContrast`. */
export const baseContrastLines = (resolved) => checkContrast(resolved).map(({ fg, bg, fgValue, bgValue, ratio, required, pass }) => ({
  foregroundPath: `sys.${fg}`, backgroundPath: `sys.${bg}`, foregroundValue: fgValue, backgroundValue: bgValue, ratio, minimum: required, ok: pass, code: 'contrast-insufficient',
}));

/**
 * Contrôle d'un thème enregistré à l'exécution : mêmes paires de base, de composant et de matière qu'au build. Un thème d'exécution ne peut pas régler
 * `shell.*` : l'en-tête est contrôlé comme au build sans `shell.header-color`, avec `on-surface` et `on-surface-muted`.
 * @param {{ extends: 'default' | 'dark', overrides: Readonly<Record<string, string>> }} definition thème déjà validé
 * @returns {Array<{ path: string, code: string, message: string }>} vide si le thème est lisible
 */
export function themeContrastIssues(definition) {
  const values = { ...baseValuesByName[definition.extends], ...definition.overrides };
  const isSet = (tokenPath) => Object.hasOwn(definition.overrides, tokenPath);
  return [
    ...baseContrastLines(resolveTheme(definition)),
    ...checkComponentContrast((tokenPath) => values[tokenPath.replace(/^sys\./, '')], isSet),
    ...checkMaterialContrast((tokenPath) => values[tokenPath], isSet),
  ].filter((line) => !line.ok).map((line) => ({ path: line.foregroundPath.replace(/^sys\./, ''), code: line.code, message: `Contraste insuffisant (${line.code}) : ${contrastDetail(line)}` }));
}
