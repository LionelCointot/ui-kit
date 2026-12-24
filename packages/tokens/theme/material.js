// Matière et décor (spec 2026-12-effets-et-decor, § 5.1 à 5.3) : variables dérivées, report sur les tokens de composant, replis.
// Une seule implémentation, appelée par `renderThemeCss` (exécution) et par le build (`lib/tokens.mjs`) : parité par construction.
import { MOTION_SCHEMA } from './data.generated.js';
import { parseColor, parseRgba } from './contrast.js';
import { isSafeCssValue } from './values.js';

/** Teintes de chaque famille de surfaces (`sys.material.<famille>.<teinte>`). */
export const FAMILIES = { chrome: ['header-fill', 'bar-fill'], content: ['fill'], layer: ['fill'] };

/**
 * Report : token de composant → teinte (`<famille>-<teinte>`). Liste unique, lue par le build et l'exécution. Les composants
 * lisent ce token dans leur propre feuille (`card`, `kpi-card`, `calendar`, `shell.*` dans `app-shell.component.css`) ;
 * les autres surfaces de l'inventaire lisent la teinte directement.
 */
export const MATERIAL_REPORT = Object.freeze([
  ['shell.header-background', 'chrome-header-fill'],
  ['shell.nav-background', 'chrome-bar-fill'],
  ['card.background', 'content-fill'],
  ['kpi-card.background', 'content-fill'],
  ['message-composer.background', 'content-fill'],
  ['calendar.background', 'layer-fill'],
]);

/** Flous qu'un thème pose directement sur un jeton de composant (fil, pied flottant, boîte de saisie) : tous les jetons de type `backdrop` de `THEME_COMPONENT_TOKENS`, sans nom en dur. */
const COMPONENT_BACKDROPS = Object.freeze(MOTION_SCHEMA.filter((entry) => entry.type === 'backdrop').map((entry) => entry.path));

const MEDIA = '@media (prefers-reduced-transparency: reduce), (prefers-contrast: more), print';
const SUPPORTS = '@supports not (backdrop-filter: blur(1px))';
// Relief (spec 2026-12-theme-relief-surfaces) : à plat sous contraste élevé, couleurs forcées et impression. `initial` rend à chaque lecteur son repli.
const FLAT_MEDIA = '@media (prefers-contrast: more), (forced-colors: active), print';
const RELIEF_VARS = ['layer', 'isolation', 'host-shadow', 'chosen-press', 'layer-overflow', 'raised', 'pressed', 'face', 'pressed-tint', 'groove', 'raised-edge', 'pressed-edge', 'solid-face', 'solid-raised', 'solid-pressed', 'solid-pressed-face', 'solid-border-width', 'solid-pressed-opacity'].map((name) => `--lc-sys-relief-${name}`);
/**
 * Bords par rôle (`relief.raised-edge`, `relief.pressed-edge`) : reportés sur les jetons de bord que le kit déclare toujours, dont le repli ne jouerait jamais dans une feuille
 * de composant. Les autres composants lisent le rôle eux-mêmes. À plat, le rôle vaut `initial` et le trait franc revient.
 */
const EDGE_REPORT = [
  ['input.border', 'pressed-edge'],
  ['message-composer.border-color', 'pressed-edge'],
  ['calendar.title-border', 'raised-edge'],
  ['table.line-color', 'raised-edge'],
];
/**
 * Petits contrôles (`relief.control-*`). Deux interrupteurs vides, variables calculées et non jetons : `--_x: var(--lc-control-drawn) valeur` vaut la valeur sous le thème, et rien sans lui,
 * si bien que la feuille du composant retombe sur le contrôle du navigateur. `drawn` : case et radio dessinées par le kit, dès qu'un de ces jetons est réglé ; `hollow` : fond creux des pistes, avec `control-pressed`.
 */
const CONTROL_VARS = ['control-pressed', 'control-raised', 'control-solid-pressed', 'control-edge'];
/** Cadre des tableaux en cartes : un thème qui l'efface en lève le rognage, sinon l'ombre des cartes serait coupée à son bord. */
const CARD_FRAME = ['data-table.card-frame-shadow', 'data-table.card-frame-background', 'data-table.card-frame-line-color'];
/** Jetons de composant qu'un thème en relief pose : retirés avec le relief. */
const RELIEF_COMPONENTS = ['badge.shadow', 'table.shadow', 'data-table.funnel-shadow', 'data-table.card-shadow', 'data-table.card-line-color', 'data-table.card-background', ...CARD_FRAME, 'message-composer.shadow', 'select.shadow', 'segmented-control.pill-shadow', 'kpi-card.solid-shadow',
  'shell.header-relief-pressed', 'shell.header-relief-raised', 'shell.header-relief-face', 'shell.header-field-border', 'shell.header-fill-image', 'shell.plate-shadow', 'shell.header-plate-shadow', 'tabbar.indicator-shadow'];
/** Icônes en relief (`icon.*`) : retirées à plat, que le thème règle ou non un `relief.*`. */
const ICON_TOKENS = ['icon.light', 'icon.shade', 'icon.solid-light', 'icon.solid-shade', 'icon.stroke-width'];
/** Champs (`input.shadow`, `input.background`) : un fond propre se rogne au bord intérieur, sinon il dépasse sous un trait transparent et en dessine un. */
const FIELD_TOKENS = ['input.shadow', 'input.background'];
/** Fonds de champ que le kit déclare toujours : à plat, `initial` ne rendrait pas leur défaut. */
const FIELD_BACKGROUNDS = ['input.background', 'message-composer.background'];
/**
 * Couches d'appui (`.lc-press-layers`, `styles/ui-angular.css`) : le relief sorti et le creux sont deux pseudo-éléments dont seule l'opacité s'anime. Sans ces variables
 * ils n'existent pas (`content: none`) et l'hôte n'est pas isolé. `host-shadow` retire de l'hôte l'ombre que la couche porte ; `chosen-press` garde un bouton choisi creusé ; `layer-overflow` lève le rognage d'une surface qui coupait son contenu (avatar), donc l'ombre de la couche.
 */
const RELIEF_LAYER = [['--lc-sys-relief-layer', "''"], ['--lc-sys-relief-isolation', 'isolate'], ['--lc-sys-relief-host-shadow', '0 0 transparent'], ['--lc-sys-relief-chosen-press', '1'], ['--lc-sys-relief-layer-overflow', 'visible']];
/** La même couche sur les boutons seuls, pour un thème sans relief qui les éclaire à l'appui. */
const GLOW_LAYER = [['--lc-sys-material-press-layer', "''"], ['--lc-sys-material-press-isolation', 'isolate']];
const SOLID_ATTRIBUTE = '[data-lc-surfaces="solid"]';

/**
 * Teinte « source sur fond » (Porter-Duff source-over, canaux sRGB arrondis à l'entier). Fond opaque : `rgb(r, g, b)` ;
 * fond transparent (permis, décision 16) : `rgba(r, g, b, a)`, alpha arrondi à 3 décimales.
 * @param {string} source couleur lisible par parseRgba
 * @param {string} background couleur lisible par parseRgba
 */
export function fillSolid(source, background) {
  const top = parseRgba(source);
  const bottom = parseRgba(background);
  if (!top || !bottom) throw new Error(`Composition impossible : « ${source} » sur « ${background} » (couleur illisible).`);
  const [alphaTop, alphaBottom] = [top[3], bottom[3]];
  const alpha = alphaTop + alphaBottom * (1 - alphaTop);
  if (alpha === 0) return 'rgba(0, 0, 0, 0)';
  const channels = [0, 1, 2].map((i) => Math.round((top[i] * alphaTop + bottom[i] * alphaBottom * (1 - alphaTop)) / alpha));
  return alpha === 1 ? `rgb(${channels.join(', ')})` : `rgba(${channels.join(', ')}, ${Number(alpha.toFixed(3))})`;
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
 * @param {string} background valeur de `sys.color.background` (éventuellement transparente), pour composer les teintes transparentes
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
        // Un thème qui pose `shell.header-background` peint l'en-tête avec lui : la portée de l'en-tête (`--_h-solid`) doit alors mélanger vers lui, pas vers la teinte.
        if (!(id === 'chrome-header-fill' && get('shell.header-background') !== undefined)) main.push([`--lc-sys-material-${id}-solid`, solid]);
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
  // Flous posés directement par un thème : même repli que les familles (transparence réduite, contraste, pas de flou).
  for (const flou of COMPONENT_BACKDROPS) {
    if (get(flou) === undefined) continue;
    const pair = [`--lc-${flou.replaceAll('.', '-')}`, 'none'];
    media.push(pair);
    supports.push(pair);
  }
  if (CARD_FRAME.some((path) => get(path) !== undefined)) main.push(['--lc-data-table-card-frame-overflow', 'visible']);
  if (FIELD_TOKENS.some((path) => get(path) !== undefined)) main.push(['--lc-input-background-clip', 'padding-box']);
  // Étiquette creusée : son fond s'arrête au même bord intérieur que le creux, sinon il dépasse sous la bordure transparente et dessine un liseré.
  if (/\binset\b/.test(get('badge.shadow') ?? '')) {
    main.push(['--lc-badge-background-clip', 'padding-box']);
    // Sur une couleur pleine, son arête claire, faite pour les teintes pâles, bave en halo : une étiquette pleine prend le creux des petits contrôles pleins.
    if (get('relief.control-solid-pressed') !== undefined) main.push(['--lc-badge-solid-shadow', 'var(--lc-sys-relief-control-solid-pressed)']);
  }
  // Une ombre intérieure part du bord intérieur de la bordure : l'arête claire d'un bouton plein n'est au bord que sans bordure (il la rend en marge).
  if (get('relief.solid-raised') !== undefined) main.push(['--lc-sys-relief-solid-border-width', '0px']);
  // Le creux dit l'appui : la teinte dans la couleur du texte éclaircirait une surface qui s'enfonce (elle revient à plat).
  if (get('relief.solid-pressed') !== undefined) main.push(['--lc-sys-relief-solid-pressed-opacity', '0']);
  for (const [path, role] of EDGE_REPORT) {
    // Un jeton posé par le thème gagne sur le report.
    if (get(`relief.${role}`) !== undefined && get(path) === undefined) main.push([`--lc-${path.replaceAll('.', '-')}`, `var(--lc-sys-relief-${role}, var(--lc-sys-color-border-strong))`]);
  }
  // En-tête sans plaque (`shell.header-fade`) : interrupteur vide, comme ceux des petits contrôles. Il reste à plat : les boutons y gagnent un bord franc.
  if (parseFloat(get('shell.header-fade') ?? '0') > 0) main.push(['--lc-shell-header-floating', '']);
  const flat = [];
  if (CONTROL_VARS.some((name) => get(`relief.${name}`) !== undefined)) {
    const toggles = ['--lc-control-drawn', ...(get('relief.control-pressed') !== undefined ? ['--lc-control-hollow'] : [])];
    main.push(...toggles.map((name) => [name, '']));
    flat.push(...[...CONTROL_VARS.map((name) => `--lc-sys-relief-${name}`), ...toggles].map((name) => [name, 'initial']));
  }
  if (get('material.press.glow') !== undefined) {
    main.push(...GLOW_LAYER);
    flat.push(...[...GLOW_LAYER.map(([name]) => name), '--lc-sys-material-press-glow'].map((name) => [name, 'initial']));
  }
  flat.push(...ICON_TOKENS.filter((path) => get(path) !== undefined).map((path) => [`--lc-${path.replaceAll('.', '-')}`, 'initial']));
  // Un thème plat qui ne règle que ses petits contrôles garde ses ombres et ses filets.
  if (Object.keys(overrides).some((tokenPath) => tokenPath.startsWith('relief.') && !tokenPath.startsWith('relief.control-'))) {
    main.push(...RELIEF_LAYER);
    // Le menu compose cette ombre avec `relief.pressed` : son défaut, `none`, invaliderait la liste et la rubrique choisie ne serait plus creusée.
    if (get('nav-item.indicator-shadow') === undefined) main.push(['--lc-nav-item-indicator-shadow', '0 0 transparent']);
    flat.push(...RELIEF_VARS.map((name) => [name, 'initial']));
    flat.push(...RELIEF_COMPONENTS.filter((path) => get(path) !== undefined).map((path) => [`--lc-${path.replaceAll('.', '-')}`, 'initial']));
    if (get('badge.shadow') !== undefined) flat.push(['--lc-badge-background-clip', 'initial'], ['--lc-badge-solid-shadow', 'initial']);
    if (FIELD_TOKENS.some((path) => get(path) !== undefined)) flat.push(['--lc-input-shadow', 'initial'], ['--lc-input-background-clip', 'initial']);
    flat.push(...FIELD_BACKGROUNDS.filter((path) => get(path) !== undefined).map((path) => [`--lc-${path.replaceAll('.', '-')}`, 'var(--lc-sys-color-surface-raised)']));
    // Ombres à deux tons du thème : neutralisées, pas `initial`, car elles entrent dans des listes à côté du filet des cartes.
    flat.push(...['shadow.1', 'shadow.2'].filter((path) => get(path) !== undefined).map((path) => [`--lc-sys-${path.replace('.', '-')}`, '0 0 transparent']));
    // Sans ombre, le bord d'une carte en relief ne tiendrait plus qu'à un filet clair.
    flat.push(['--lc-sys-color-line', 'var(--lc-sys-color-border-strong)']);
    // Même raison pour un tableau dont le thème efface le contour.
    if (get('table.line-color') !== undefined) flat.push(['--lc-table-line-color', 'var(--lc-sys-color-border-strong)']);
    // Le trait fin de ce qui flotte (menus, calendrier, dialogues) redevient franc lui aussi.
    if (get('material.layer.edge-border') !== undefined) flat.push(['--lc-sys-material-layer-edge-border', 'var(--lc-sys-color-border-strong)']);
  }
  for (const [name, value] of [...main, ...media]) {
    if (!isSafeCssValue(value)) throw new Error(`Valeur refusée pour ${name}.`);
  }
  const block = (head, pairs, indent = '') => `${indent}${head} {\n${pairs.map(([name, value]) => `${indent}  ${name}: ${value};`).join('\n')}\n${indent}}\n`;
  const nested = (condition, pairs) => `${condition} {\n${block(selector, pairs, '  ')}}\n`;
  const solidSelector = splitSelectors(selector).map((part) => `${part}${SOLID_ATTRIBUTE}`).join(', ');
  return {
    lines: main.map(([name, value]) => `  ${name}: ${value};`),
    after: (media.length === 0 ? '' : nested(MEDIA, media) + nested(SUPPORTS, supports) + block(solidSelector, media)) + (flat.length === 0 ? '' : nested(FLAT_MEDIA, flat)),
  };
}
