// Listes blanches strictes par type de valeur (spec § 7). Les valeurs d'un thème sont réinjectées dans une feuille
// de style : aucune concaténation de texte libre, seulement des motifs fermés, ancrés, sans `;`, `{`, `}`, `<`, `\` ni `url(`.

const MAX_VALUE_LENGTH = 300;
const MAX_SHADOW_LAYERS = 6;
const MAX_FONT_NAMES = 12;
const MAX_GRADIENT_LENGTH = 1200;
const MAX_GRADIENTS = 6;
const MIN_STOPS = 2;
const MAX_STOPS = 8;

const CHANNEL = '(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)';
const ALPHA = '(?:0|1|0?\\.\\d{1,3}|1\\.0{1,3})';
// Espaces simples seulement (pas `\s` : U+2028, U+00A0, `\v`, `\n` passeraient).
const COLOR_SOURCE = `(?:#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|rgba?\\( *${CHANNEL} *, *${CHANNEL} *, *${CHANNEL} *(?:, *${ALPHA} *)?\\))`;
const LENGTH_SOURCE = '(?:-?\\d+(?:\\.\\d+)?px|0)';

const COLOR = new RegExp(`^${COLOR_SOURCE}$`);
const DIMENSION = /^(?:0|\d+(?:\.\d+)?(?:px|rem|em))$/;
const NUMBER = /^\d+(?:\.\d+)?$/;
const DURATION = /^\d+(?:\.\d+)?(?:ms|s)$/;
const SHADOW_LAYER = new RegExp(`^(?:inset\\s+)?${LENGTH_SOURCE}(?:\\s+${LENGTH_SOURCE}){1,3}\\s+${COLOR_SOURCE}$`);
// `drop-shadow()` : une seule ombre, sans `inset` ni étalement (trois longueurs au plus).
const DROP_SHADOW = new RegExp(`^${LENGTH_SOURCE}(?:\\s+${LENGTH_SOURCE}){1,2}\\s+${COLOR_SOURCE}$`);
const FONT_NAME = /^[A-Za-z][A-Za-z0-9 -]{0,63}$/;
const CSS_WIDE_KEYWORDS = new Set(['inherit', 'initial', 'unset', 'revert', 'revert-layer']);

/** Caractères et fonctions qui ne doivent jamais atteindre une feuille de style. */
const FORBIDDEN = /[;{}<>\\]|url\s*\(|\/\*|@import/i;

/** Découpe une liste de couches d'ombre sur les virgules hors parenthèses. */
function splitLayers(value) {
  const layers = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < value.length; index++) {
    const char = value[index];
    if (char === '(') depth++;
    else if (char === ')') depth--;
    else if (char === ',' && depth === 0) {
      layers.push(value.slice(start, index).trim());
      start = index + 1;
    }
  }
  layers.push(value.slice(start).trim());
  return layers;
}

function isShadow(value) {
  if (value === 'none') return true;
  const layers = splitLayers(value);
  return layers.length <= MAX_SHADOW_LAYERS && layers.every((layer) => SHADOW_LAYER.test(layer));
}

function isFontFamily(value, knownStacks) {
  if (knownStacks.has(value)) return true;
  const names = value.split(',').map((name) => name.trim());
  return names.length <= MAX_FONT_NAMES && names.every((name) => FONT_NAME.test(name) && !CSS_WIDE_KEYWORDS.has(name.toLowerCase()));
}

// `backdrop` et `gradient` : grammaires fermées (spec 2026-12-effets-et-decor § 5.2), lues en une passe linéaire (découpe sur « , » ou
// « espace » hors parenthèses, puis motifs bornés sur de petits morceaux) : aucun motif imbriqué, donc aucun retour arrière catastrophique.
const BACKDROP_FUNCTIONS = [
  ['blur', /^blur\((\d{1,3})px\)$/],
  ['saturate', /^saturate\((\d(?:\.\d{1,2})?)\)$/],
  ['brightness', /^brightness\((\d(?:\.\d{1,2})?)\)$/],
];
// Espaces simples seulement (pas `\s`), comme les couleurs d'arrêt.
const STOP_COLOR = new RegExp(`^(?:#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|rgba?\\( ?${CHANNEL} ?, ?${CHANNEL} ?, ?${CHANNEL}(?: ?, ?${ALPHA})? ?\\))$`);
const STOP_POSITION = /^\d{1,3}(?:\.\d{1,2})?%$/;
const LINEAR_ANGLE = /^-?\d{1,3}deg$/;
const RADIAL_HEADER = /^(?:(?:circle|ellipse)(?: at \d{1,3}(?:\.\d{1,2})?% \d{1,3}(?:\.\d{1,2})?%)?|at \d{1,3}(?:\.\d{1,2})?% \d{1,3}(?:\.\d{1,2})?%)$/;
const GRADIENT_CALL = /^(linear|radial)-gradient\((.*)\)$/;

/** Découpe sur `separator` hors parenthèses ; null si les parenthèses ne s'équilibrent pas. */
function splitTopLevel(text, separator) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '(') depth++;
    else if (char === ')' && --depth < 0) return null;
    else if (depth === 0 && text.startsWith(separator, index)) {
      parts.push(text.slice(start, index));
      start = index + separator.length;
      index += separator.length - 1;
    }
  }
  if (depth !== 0) return null;
  parts.push(text.slice(start));
  return parts;
}

/** `blur(Npx)` puis `saturate(S)` puis `brightness(B)`, les deux derniers facultatifs : { blur, saturate?, brightness? } ou null. */
function parseBackdrop(value) {
  const parts = splitTopLevel(value, ' ');
  if (!parts || parts.length > BACKDROP_FUNCTIONS.length) return null;
  const parsed = {};
  let next = 0;
  for (const part of parts) {
    // Chaque partie avance dans l'ordre fixe : blur d'abord, saturate puis brightness ensuite (les deux facultatifs).
    const index = BACKDROP_FUNCTIONS.findIndex(([, pattern], i) => i >= next && pattern.test(part));
    if (index < 0 || (next === 0 && index !== 0)) return null;
    parsed[BACKDROP_FUNCTIONS[index][0]] = Number(BACKDROP_FUNCTIONS[index][1].exec(part)[1]);
    next = index + 1;
  }
  return parsed;
}

function isStop(text) {
  const split = text.lastIndexOf(' ');
  const hasPosition = split > 0 && text.endsWith('%');
  return STOP_COLOR.test(hasPosition ? text.slice(0, split) : text) && (!hasPosition || (STOP_POSITION.test(text.slice(split + 1)) && Number.parseFloat(text.slice(split + 1)) <= 100));
}

function isGradientCall(text) {
  const call = GRADIENT_CALL.exec(text);
  const parts = call && splitTopLevel(call[2], ', ');
  if (!parts) return false;
  const first = parts[0];
  const hasHeader = !first.startsWith('#') && !first.startsWith('rgb');
  if (hasHeader && !(call[1] === 'linear' ? LINEAR_ANGLE : RADIAL_HEADER).test(first)) return false;
  const stops = hasHeader ? parts.slice(1) : parts;
  return stops.length >= MIN_STOPS && stops.length <= MAX_STOPS && stops.every(isStop);
}

function isGradient(value) {
  if (value === 'none') return true;
  const calls = splitTopLevel(value, ', ');
  return calls !== null && calls.length <= MAX_GRADIENTS && calls.every(isGradientCall);
}

/** Opacité d'une couleur déjà reconnue par COLOR : alpha d'un `#rrggbbaa` ou d'un `rgba()`, sinon 1. */
function alphaOf(color) {
  if (color.startsWith('#')) return color.length === 9 ? Number.parseInt(color.slice(7), 16) / 255 : 1;
  const alpha = color.slice(color.indexOf('(') + 1, -1).split(',')[3];
  return alpha === undefined ? 1 : Number(alpha);
}

const GRADIENT_COLOR = /#[0-9a-f]+|rgba?\([^)]*\)/g;
/** Dégradé posé en voile sur une couleur : aucun arrêt plus opaque que `max`. */
const withinGradientAlpha = (value, max) => typeof max !== 'number' || (value.toLowerCase().match(GRADIENT_COLOR) ?? []).every((color) => alphaOf(color) <= max);

/** Valeurs du backdrop dans leurs bornes `min`/`max` du schéma (`{ blur, saturate, brightness }`). */
function withinBackdropBounds(parsed, { min = {}, max = {} }) {
  return Object.entries(parsed).every(([name, number]) => number >= (min[name] ?? -Infinity) && number <= (max[name] ?? Infinity));
}

/**
 * Une valeur est-elle acceptable pour ce type ? Faux pour tout ce qui n'est pas une chaîne.
 * @param {string} type
 * @param {unknown} value
 * @param {ReadonlySet<string>} knownFontStacks piles de polices fournies (valeurs exactes)
 * @param {{ min?: unknown, max?: unknown }} [bounds] bornes `min`/`max` du schéma : alpha minimal d'une couleur, alpha maximal des arrêts d'un dégradé, bornes de chaque fonction d'un backdrop
 */
export function isValidValue(type, value, knownFontStacks, bounds = {}) {
  const maxLength = type === 'gradient' ? MAX_GRADIENT_LENGTH : MAX_VALUE_LENGTH;
  if (typeof value !== 'string' || value.length === 0 || value.length > maxLength) return false;
  if (type === 'fontFamily') return isFontFamily(value, knownFontStacks);
  if (FORBIDDEN.test(value)) return false;
  switch (type) {
    case 'color': return COLOR.test(value) && (typeof bounds.min !== 'number' || alphaOf(value.toLowerCase()) >= bounds.min);
    case 'backdrop': {
      if (value === 'none') return true;
      const parsed = parseBackdrop(value);
      return parsed !== null && withinBackdropBounds(parsed, bounds);
    }
    case 'gradient': return !(bounds.noNone && value === 'none') && isGradient(value) && withinGradientAlpha(value, bounds.max);
    case 'dimension': return DIMENSION.test(value);
    case 'number': return NUMBER.test(value);
    case 'duration': return DURATION.test(value);
    case 'textScrollMode': return value === 'once' || value === 'back-and-forth' || value === 'loop';
    case 'textScrollTrigger': return value === 'auto' || value === 'hover' || value === 'visible';
    case 'shadow': return !(bounds.noNone && value === 'none') && isShadow(value);
    case 'dropShadow': return DROP_SHADOW.test(value);
    default: return false;
  }
}

// Nombres sans ambiguïté de retour arrière : chaque motif consomme ses caractères d'une seule façon.
const SIGNED = '-?(?:\\d+(?:\\.\\d+)?|\\.\\d+)';
const UNIT_FAMILIES = {
  length: new RegExp(`^(?:0|${SIGNED}(?:px|rem|em|%|dvh))$`),
  angle: new RegExp(`^${SIGNED}(?:deg|turn)$`),
};
const X = '(?:0(?:\\.\\d+)?|1(?:\\.0+)?|\\.\\d+)'; // abscisse d'un point de contrôle : de 0 à 1
// Espaces simples seulement (pas `\s`) : un saut de ligne dans la valeur est refusé dès la validation, plus seulement au rendu.
const CUBIC_BEZIER = new RegExp(`^cubic-bezier\\( *${X} *, *${SIGNED} *, *${X} *, *${SIGNED} *\\)$`);

/**
 * Valeur d'un token de mouvement : mêmes garde-fous que isValidValue, plus des distances signées, des %, des angles
 * (`unit` : famille d'unité de la valeur de base du token) et la courbe `cubic-bezier()` (x dans [0, 1], y libres).
 */
export function isValidMotionValue(type, value, unit = 'length') {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_VALUE_LENGTH || FORBIDDEN.test(value)) return false;
  if (type === 'dimension') return UNIT_FAMILIES[unit].test(value);
  if (type === 'cubicBezier') return CUBIC_BEZIER.test(value);
  return isValidValue(type, value, new Set());
}

/** Dernier garde-fou avant écriture dans une feuille de style (les piles de la base contiennent des apostrophes). */
export function isSafeCssValue(value) {
  return typeof value === 'string' && !FORBIDDEN.test(value) && !/[\r\n"]/.test(value);
}
