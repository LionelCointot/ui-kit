// Matière et décor (spec 2026-12-effets-et-decor, § 5.1 à 5.3) : variables dérivées, report sur les tokens de composant, replis.
// Une seule implémentation, appelée par `renderThemeCss` (exécution) et par le build (`lib/tokens.mjs`) : parité par construction.
import { parseColor, parseRgba } from './contrast.js';
import { isSafeCssValue } from './values.js';

/** Teintes de chaque famille de surfaces (`sys.material.<famille>.<teinte>`). */
const FAMILIES = { chrome: ['header-fill', 'bar-fill'], content: ['fill'], layer: ['fill'] };

/**
 * Report : token de composant → teinte (`<famille>-<teinte>`). Liste unique, lue par le build, l'exécution et le test statique
 * des listes de `ui-angular.css`. Les autres surfaces de l'inventaire lisent la teinte directement dans leur CSS.
 */
export const MATERIAL_REPORT = Object.freeze([
  ['shell.header-background', 'chrome-header-fill'],
  ['shell.nav-background', 'chrome-bar-fill'],
  ['card.background', 'content-fill'],
  ['kpi-card.background', 'content-fill'],
  ['calendar.background', 'layer-fill'],
]);

const MEDIA = '@media (prefers-reduced-transparency: reduce), (prefers-contrast: more), print';
const SUPPORTS = '@supports not (backdrop-filter: blur(1px))';
const SOLID_ATTRIBUTE = '[data-lc-surfaces="solid"]';

/**
 * Teinte « source sur fond » : canaux sRGB, arrondi à l'entier.
 * @param {string} source couleur lisible par parseRgba
 * @param {string} background couleur opaque
 */
export function fillSolid(source, background) {
  const top = parseRgba(source);
  const bottom = parseColor(background);
  if (!top || !bottom) throw new Error(`Composition impossible : « ${source} » sur « ${background} » (fond opaque attendu).`);
  return `rgb(${bottom.map((channel, i) => Math.round(top[i] * top[3] + channel * (1 - top[3]))).join(', ')})`;
}

/** Coupe sur les virgules hors parenthèses. */
function splitSelectors(list) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i] === '(' || list[i] === '[') depth++;
    else if (list[i] === ')' || list[i] === ']') depth--;
    else if (list[i] === ',' && depth === 0) { parts.push(list.slice(start, i).trim()); start = i + 1; }
  }
  return [...parts, list.slice(start).trim()];
}

/**
 * Déclarations et blocs que le thème ajoute à son bloc principal. Un thème sans matière ni décor ne reçoit rien.
 * @param {Readonly<Record<string, string>>} overrides surcharges du thème (chemins sans `sys.`, jetons de composant en chemin complet)
 * @param {string} background valeur de `sys.color.background`, pour composer les teintes transparentes
 * @param {string} selector sélecteur (ou liste) du thème
 * @returns {{ lines: string[], after: string }} `lines` : déclarations du bloc principal ; `after` : replis et surfaces pleines
 */
export function materialCss(overrides, background, selector) {
  const get = (tokenPath) => (Object.hasOwn(overrides, tokenPath) ? overrides[tokenPath] : undefined);
  const main = [];
  const media = [];
  const supports = [];
  for (const [family, tints] of Object.entries(FAMILIES)) {
    const solids = [];
    for (const tint of tints) {
      const value = get(`material.${family}.${tint}`);
      if (value === undefined) continue;
      const id = `${family}-${tint}`;
      for (const [component, tintId] of MATERIAL_REPORT) {
        // Un jeton de composant posé par le thème gagne sur le report.
        if (tintId === id && get(component) === undefined) main.push([`--lc-${component.replaceAll('.', '-')}`, `var(--lc-sys-material-${id})`]);
      }
      if (parseRgba(value)[3] < 1) {
        const solid = fillSolid(value, background);
        main.push([`--lc-sys-material-${id}-solid`, solid]);
        solids.push([`--lc-sys-material-${id}`, solid]);
      }
    }
    const edge = get(`material.${family}.edge`);
    const image = get(`material.${family}.fill-image`);
    const layers = [edge !== undefined && parseRgba(edge)[3] > 0 && `linear-gradient(${edge} 0 1px, transparent 1px)`, image !== undefined && image !== 'none' && image].filter(Boolean);
    if (layers.length > 0) main.push([`--lc-sys-material-${family}-layers`, layers.join(', ')]);
    // Famille dont au moins une teinte est transparente : repli de toute la famille.
    if (solids.length > 0) {
      media.push(...solids, [`--lc-sys-material-${family}-backdrop`, 'none'], [`--lc-sys-material-${family}-layers`, 'none']);
      supports.push(...solids, [`--lc-sys-material-${family}-layers`, 'none']);
    }
  }
  for (const [name, value] of [...main, ...media]) {
    if (!isSafeCssValue(value)) throw new Error(`Valeur refusée pour ${name}.`);
  }
  const block = (head, pairs, indent = '') => `${indent}${head} {\n${pairs.map(([name, value]) => `${indent}  ${name}: ${value};`).join('\n')}\n${indent}}\n`;
  const nested = (condition, pairs) => `${condition} {\n${block(selector, pairs, '  ')}}\n`;
  const solidSelector = splitSelectors(selector).map((part) => `${part}${SOLID_ATTRIBUTE}`).join(', ');
  return {
    lines: main.map(([name, value]) => `  ${name}: ${value};`),
    after: media.length === 0 ? '' : nested(MEDIA, media) + nested(SUPPORTS, supports) + block(solidSelector, media),
  };
}
