// Contrôle de contraste de la matière et du décor (spec 2026-12-effets-et-decor, § 5.3) : échantillons de fond dérivés, teintes composées,
// paires nouvelles. Point d'entrée `@lionelcointot/ui-tokens/theme/check`, chargé à la demande par `registerThemes` ; le CLI l'appelle aussi.
// Seuls les jetons que le thème règle (`isSet`) sont contrôlés : un thème sans matière ni décor ne reçoit aucune paire de plus.
import { checkContrast } from './check-contrast.js';
import { contrastRatio, parseColor, parseRgba } from './contrast.js';
import { fillSolid } from './material.js';
import { baseValuesByName } from './model.js';
import { resolveTheme } from './resolve.js';

export const TRANSLUCENT_CODE = 'contrast-translucent';

const TEXT = 4.5;
const NON_TEXT = 3;
/** Teinte (chemin sans `sys.`), valeur de repli quand seul son dégradé est réglé, famille (portée du dégradé `fill-image`). */
const TINTS = [
  ['material.chrome.header-fill', 'color.surface-raised', 'chrome'],
  ['material.chrome.bar-fill', 'color.surface', 'chrome'],
  ['material.content.fill', 'color.surface-raised', 'content'],
  ['material.layer.fill', 'color.surface-raised', 'layer'],
];
const COLOR_IN_GRADIENT = /#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)/g;

const isOpaque = (color) => parseColor(color) !== null;
const hex = (color) => (isOpaque(color) ? `#${parseColor(color).map((channel) => channel.toString(16).padStart(2, '0')).join('')}` : color);
const stopsOf = (gradient) => (gradient && gradient !== 'none' ? gradient.match(COLOR_IN_GRADIENT) ?? [] : []);
/** `top` posé sur `bottom` ; `null` : aucun fond opaque connu, seule une teinte opaque reste lisible. */
const over = (top, bottom) => (bottom === null ? top : fillSolid(top, bottom));

/** Texte mélangé vers le fond (interpolation sRGB, comme `color-mix` de la portée) : `percent` % de fond. Null si une couleur est translucide. */
export function mixToward(color, background, percent) {
  const [a, b] = [parseColor(color), parseColor(background)];
  if (!a || !b) return null;
  return `#${a.map((channel, i) => Math.round(channel * (1 - percent / 100) + b[i] * (percent / 100)).toString(16).padStart(2, '0')).join('')}`;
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

/** Surfaces d'une teinte : teinte composée sur chaque échantillon, puis chaque arrêt du dégradé de la famille composé sur cette teinte. */
function tintSurfaces([tintPath, fallback, family], get, isSet, samples) {
  const tint = isSet(tintPath) ? get(tintPath) : get(fallback);
  const image = isSet(`material.${family}.fill-image`) ? get(`material.${family}.fill-image`) : 'none';
  return (samples.length > 0 ? samples : [null]).flatMap((sample) => {
    const where = sample === null ? '' : ` composé sur l'échantillon ${hex(sample)}`;
    const base = over(tint, sample);
    // Le texte atténué se mélange vers la teinte sans son alpha (comme le texte atténué d'un thème qui pose son propre fond d'en-tête).
    const mixTarget = `#${parseRgba(tint).slice(0, 3).map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
    return [[`sys.${tintPath}${where}`, base], ...stopsOf(image).map((stop) => [`sys.${tintPath} (arrêt ${hex(stop)} de son dégradé)${where}`, fillSolid(stop, base)])]
      .filter(([, color]) => isOpaque(color)).map(([name, color]) => ({ name, color, mixTarget }));
  });
}

/**
 * Paires nouvelles du § 5.3 : une ligne par paire, au pire ratio sur les échantillons et les arrêts. Un `-solid` est la teinte composée
 * sur `color.background` : c'est l'échantillon de fond, déjà couvert.
 * @param {(tokenPath: string) => string | undefined} get valeur d'un jeton `sys` (chemin sans `sys.`)
 * @param {(tokenPath: string) => boolean} isSet le thème règle ce jeton
 * @param {Array<{ path: string, value: string, mix?: number }>} [header] textes de l'en-tête (`mix` : % de la teinte composée mélangé au texte, pour le texte atténué)
 * @returns {Array<{ foregroundPath: string, backgroundPath: string, foregroundValue: string, backgroundValue: string, ratio: number, minimum: number, ok: boolean, code: string }>}
 */
export function checkMaterialContrast(get, isSet, header = [
  { path: 'sys.color.on-surface', value: get('color.on-surface') }, { path: 'sys.color.on-surface-muted', value: get('color.on-surface-muted') },
]) {
  const lines = [];
  const [onSurface, muted] = [get('color.on-surface'), get('color.on-surface-muted')];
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

  if (isSet('decor.background-image')) {
    const direct = samples.map((color) => ({ name: `échantillon de fond ${hex(color)}`, color }));
    evaluate('sys.color.on-surface', onSurface, direct, TEXT);
    evaluate('sys.color.on-surface-muted', muted, direct, TEXT);
  }
  if (isSet('material.action.fill-image')) {
    const buttons = (samples.length > 0 ? samples : [null]).flatMap((sample) => stopsOf(get('material.action.fill-image')).map((stop) => ({ name: `sys.material.action.fill-image (arrêt ${hex(stop)})`, color: over(stop, sample) }))).filter((surface) => isOpaque(surface.color));
    evaluate('sys.color.on-primary', get('color.on-primary'), buttons, TEXT);
  }

  const active = TINTS.filter(([tintPath, , family]) => isSet(tintPath) || isSet(`material.${family}.fill-image`));
  for (const tint of active) {
    const surfaces = tintSurfaces(tint, get, isSet, samples);
    const texts = tint[0] === 'material.chrome.header-fill' ? header : [{ path: 'sys.color.on-surface', value: onSurface }, { path: 'sys.color.on-surface-muted', value: muted }];
    for (const { path, value, mix } of texts) evaluate(path, mix ? (surface) => mixToward(value, surface.mixTarget, mix) : value, surfaces, TEXT);
    evaluate('sys.color.border-strong', get('color.border-strong'), surfaces, NON_TEXT);
    evaluate('sys.color.focus-ring', get('color.focus-ring'), surfaces, NON_TEXT);
    // Surface qui flotte sur du texte qui défile dessous : la teinte posée sur `on-surface`, avec `on-surface` dessus.
    if (tint[0] !== 'material.content.fill' && isSet(tint[0]) && isOpaque(onSurface)) {
      evaluate('sys.color.on-surface', onSurface, [{ name: `sys.${tint[0]} composé sur sys.color.on-surface`, color: fillSolid(get(tint[0]), onSurface) }], TEXT);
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

/** Message d'une paire en échec, code compris. */
export const translucentMessage = (line) =>
  `${line.code} : ${line.foregroundPath} (${line.foregroundValue}) sur ${line.backgroundPath} (${line.backgroundValue}) = ${line.ratio.toFixed(2)}:1, minimum ${line.minimum}:1.`;

/**
 * Contrôle d'un thème enregistré à l'exécution : paires de base (sans les paires translucides, ignorées) et paires de matière et de décor.
 * Les jetons `shell.*` n'existent pas à l'exécution : l'en-tête est contrôlé avec `on-surface` et `on-surface-muted`.
 * @param {{ extends: 'default' | 'dark', overrides: Readonly<Record<string, string>> }} definition thème déjà validé
 * @returns {Array<{ path: string, code: string, message: string }>} vide si le thème est lisible
 */
export function themeContrastIssues(definition) {
  const values = { ...baseValuesByName[definition.extends], ...definition.overrides };
  const basic = checkContrast(resolveTheme(definition)).filter((pair) => !pair.pass).map((pair) => ({
    path: pair.fg,
    code: 'contrast-insufficient',
    message: `contrast-insufficient : ${pair.fg} (${pair.fgValue}) sur ${pair.bg} (${pair.bgValue}) = ${pair.ratio.toFixed(2)}:1, minimum ${pair.required}:1.`,
  }));
  const material = checkMaterialContrast((tokenPath) => values[tokenPath], (tokenPath) => Object.hasOwn(definition.overrides, tokenPath))
    .filter((line) => !line.ok).map((line) => ({ path: line.foregroundPath, code: line.code, message: translucentMessage(line) }));
  return [...basic, ...material];
}
