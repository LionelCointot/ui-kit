// Génère theme/data.generated.js : schéma des tokens `sys` éditables, valeurs résolues des thèmes de base
// et paires de contraste. Ce fichier alimente le module `@lionelcointot/ui-tokens/theme` (navigateur comme Node).
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { BASE_THEMES, PACKAGE_ROOT, resolvedTokens } from './tokens.mjs';

export const DATA_FILE = path.join(PACKAGE_ROOT, 'theme', 'data.generated.js');

/** Groupes d'édition, dans l'ordre d'affichage (spec § 5.2). Les libellés affichés viennent de LC_LABELS. */
export const THEME_GROUPS = [
  { id: 'brand', label: 'Couleurs de marque' },
  { id: 'status', label: 'États' },
  { id: 'surface', label: 'Surfaces et texte' },
  { id: 'charts', label: 'Graphiques' },
  { id: 'typography', label: 'Typographie' },
  { id: 'shape', label: 'Formes (arrondis)' },
  { id: 'spacing', label: 'Espacements' },
  { id: 'shadows', label: 'Ombres' },
];

/** Tokens `sys` hors du builder (socle des tokens § 5.2 ; mouvement : spec 2026-11-mouvement) : z-index, durées, courbes, cascade et décalage. */
const EXCLUDED_ROOTS = new Set(['z', 'duration', 'easing', 'motion', 'text-scroll']);
/** Rôles de mouvement : exclus du builder, mais un thème `.tokens.json` peut les surcharger (MOTION_SCHEMA, CA-1b). */
const MOTION_ROOTS = new Set([...EXCLUDED_ROOTS].filter((root) => root !== 'z'));
/** Tokens de components/motion.tokens.json qu'un thème ne règle pas : seuil de geste (ADR 0011 décision 6) et mise en page. */
const NOT_THEMEABLE = new Set([
  'sheet.card-width', 'sheet.card-max-height', 'sheet.radius', 'sheet.top-radius', 'sheet.max-height',
  'toast.tabbar-gap',
]);
/**
 * Jetons de composant qu'un thème règle, hors de motion.tokens.json : rayons lus avec repli sur `sys.radius` (non déclarés : ils suivent le thème en direct)
 * et couleurs de l'en-tête et de la barre de page de `lc-app-shell` (ADR 0014 : aucune valeur sur `:root`, le jeton de texte est le déclencheur).
 * `[chemin, type, valeur par défaut (le repli lu par la feuille du composant), rôle]` : le catalogue (`CATALOGUE.md`, `npm run catalogue:build`) en tire son tableau.
 * Le ratio de la boîte de saisie (rayon borné à la moitié d'une ligne), le rayon des éléments de menu, la pastille de la barre d'onglets et la zone sûre du bas (`sys.safe-area.overlap`) se calculent : pas de jeton.
 */
export const THEME_COMPONENT_TOKENS = [
  // Rayons.
  ['card.radius', 'dimension', 'sys.radius.xl', 'Coins de la carte.'],
  ['kpi-card.radius', 'dimension', 'sys.radius.xl', 'Coins de la carte de chiffres clés.'],
  ['table.radius', 'dimension', 'sys.radius.md', 'Coins du tableau.'],
  ['choice-card.radius', 'dimension', 'sys.radius.md', 'Coins de la carte de choix.'],
  ['dialog.radius', 'dimension', 'sys.radius.lg', 'Coins de la boîte de dialogue.'],
  ['menu.radius', 'dimension', 'sys.radius.md', 'Coins du panneau de menu ; ceux des éléments en découlent (rayon − bord − marge).'],
  ['message-thread.radius', 'dimension', 'sys.radius.lg', 'Coins du cadre du fil de messages.'],
  ['message-thread.bubble-radius', 'dimension', 'sys.radius.lg × 1,5', 'Coins des bulles.'],
  ['message-thread.bubble-radius-tail', 'dimension', 'rayon des bulles', 'Coin « queue » de la dernière bulle d\'un groupe, côté de l\'auteur.'],
  ['message-composer.radius', 'dimension', 'sys.radius.lg', 'Coins de la boîte de saisie, bornés à la moitié de sa hauteur sur une ligne (9999px : pilule).'],
  ['tabbar.radius', 'dimension', 'sys.radius.lg', 'Coins de la barre d\'onglets du téléphone ; la pastille active le suit (rayon − bord − marge).'],
  // Cadre du fil de messages (décision 28) : fond, flou, liseré de matière du journal (`layers`), bordure et filet du pied ; un thème sans cadre les règle à transparent, `none` et 0.
  ['message-thread.background', 'color', 'sys.material.content.fill, sinon transparent', 'Fond du journal.'],
  ['message-thread.backdrop', 'backdrop', 'sys.material.content.backdrop, sinon aucun', 'Flou derrière le journal.'],
  ['message-thread.border-width', 'dimension', '0', 'Épaisseur de la bordure du cadre.'],
  ['message-thread.border-color', 'color', 'sys.color.border', 'Couleur de la bordure du cadre et du filet du pied.'],
  ['message-thread.foot-border-width', 'dimension', 'sys.border.width.thin', 'Épaisseur du filet qui sépare le pied du journal.'],
  ['message-thread.layers', 'gradient', 'sys.material.content.layers, sinon aucun', 'Liseré et décor de matière du journal.'],
  // Pied flottant sans panneau (décision 30) et ombre / flou propres à la boîte de saisie.
  ['message-thread.foot-background', 'color', 'sys.material.chrome.bar-fill, sinon sys.color.surface', 'Fond du pied (`floatingComposer`) ; transparent avec `none` et 0 : la boîte flotte seule.'],
  ['message-thread.foot-padding', 'dimension', 'sys.space.tight', 'Marge intérieure du pied.'],
  ['message-thread.foot-offset', 'dimension', 'message-thread.thread-padding (sys.space.4)', 'Écart entre le pied et le bas du fil, zone sûre non comprise ; la réserve du journal le suit.'],
  ['message-thread.foot-backdrop', 'backdrop', 'sys.material.chrome.backdrop, sinon aucun', 'Flou derrière le pied.'],
  ['message-thread.foot-layers', 'gradient', 'sys.material.chrome.layers, sinon aucun', 'Liseré et décor de matière du pied.'],
  ['message-composer.border-color', 'color', 'sys.color.border-strong', 'Bord de la boîte de saisie.'],
  ['message-composer.shadow', 'shadow', 'aucune', 'Ombre de la boîte de saisie.'],
  ['message-composer.backdrop', 'backdrop', 'aucun', 'Flou de la boîte de saisie (sans panneau, c\'est lui qui lui rend le flou).'],
  // Barre d'onglets : écart au bas de l'écran (zone sûre non comprise, voir `sys.safe-area.overlap`).
  ['tabbar.offset', 'dimension', 'sys.space.default', 'Écart entre la barre d\'onglets du téléphone et le bas de l\'écran, zone sûre non comprise.'],
  ['tabbar.active-background', 'color', 'sys.color.primary', 'Fond de la pastille de l\'onglet choisi.'],
  ['tabbar.active-color', 'color', 'sys.color.on-primary', 'Texte et icône de l\'onglet choisi, sur ce fond.'],
  ['tabbar.indicator-shadow', 'shadow', 'aucune', 'Ombre de la pastille de l\'onglet choisi (onglet creusé).'],
  // Surfaces d'un thème en relief (spec 2026-12-theme-relief-surfaces) ; les repères communs sont `sys.relief.*`.
  ['badge.shadow', 'shadow', 'aucune', 'Ombre des pastilles.'],
  // Icônes en relief (§ 17) : il faut les deux couleurs.
  ['icon.light', 'color', 'aucun', 'Reflet des icônes, en haut à gauche ; avec `icon.shade` seulement.'],
  ['icon.shade', 'color', 'aucune', 'Ombre des icônes, en bas à droite ; avec `icon.light` seulement.'],
  ['icon.solid-light', 'color', 'icon.light', 'Reflet d\'une icône posée sur un fond plein ou teinté (bouton plein, segment choisi, avatar, étiquette, en-tête coloré) ; translucide, il suit la couleur du fond.'],
  ['icon.solid-shade', 'color', 'icon.shade', 'Ombre d\'une icône posée sur un fond plein ou teinté ; translucide, comme le reflet.'],
  ['icon.stroke-width', 'dimension', 'trait écrit dans l\'icône', 'Trait des icônes, en px pour un dessin de 24 ; affiné sous 24 px (2.5px donne 2,2 à 16 px).'],
  ['table.shadow', 'shadow', 'aucune', 'Ombre du cadre des tableaux et de la barre de filtres.'],
  ['table.line-color', 'color', 'sys.color.border', 'Contour du cadre des tableaux et de la barre de filtres ; la couleur du tableau l\'efface.'],
  ['table.header-background', 'color', 'sys.color.surface-sunken', 'Fond des en-têtes de tableau.'],
  ['nav-item.indicator-shadow', 'shadow', 'aucune', 'Ombre de la rubrique choisie, dessinée dans sa zone visible.'],
  ['nav-item.badge-background', 'color', 'sys.color.secondary-container', 'Fond du compteur d\'une rubrique du menu ; son texte reste sys.color.on-secondary-container.'],
  ['nav-item.indicator-bar', 'color', 'transparent', 'Barre d\'accent droite de la rubrique choisie, dans le menu et dans la barre d\'onglets du téléphone.'],
  ['segmented-control.pill-shadow', 'dropShadow', '0 1px 2px rgba(11, 11, 11, 0.1)', 'Ombre de la pastille (un seul `drop-shadow`).'],
  ['segmented-control.pill-bg', 'color', 'sys.color.surface-raised', 'Fond de la pastille.'],
  ['segmented-control.pill-fg', 'color', 'sys.color.on-surface', 'Texte du segment choisi.'],
  ['segmented-control.selected-outline', 'color', 'transparent', 'Contour du segment choisi, à poser quand la pastille se voit mal.'],
  ['input.shadow', 'shadow', 'sys.relief.pressed, sinon aucune', 'Creux propre aux champs (texte, zone de texte, liste, combobox, nombre, date, mot de passe), quand il doit différer des autres creux. Pas dans l\'en-tête coloré (`shell.header-relief-pressed`).'],
  ['input.background', 'color', 'sys.color.surface-raised', 'Fond des champs ; il s\'arrête au bord intérieur, sans dépasser sous un trait transparent.'],
  ['message-composer.background', 'color', 'sys.color.surface-raised', 'Fond de la boîte de saisie.'],
  ['select.shadow', 'shadow', 'input.shadow, sinon sys.relief.pressed, sinon aucune', 'Ombre de la liste déroulante au repos, creuse comme un champ ; la valeur de `sys.relief.raised` la fait sortir.'],
  ['toggletip.shadow', 'shadow', 'sys.shadow.2', 'Ombre de la bulle d\'aide ouverte, quand ce qui flotte n\'a pas la même ombre qu\'une carte posée.'],
  ['sheet.shadow', 'shadow', 'sys.shadow.3', 'Ombre de la fenêtre centrée de `lc-sheet` (dès 768 px), posée sur un fond assombri comme un dialogue.'],
  ['data-table.chip-background', 'color', 'sys.color.secondary-container', 'Fond des pastilles de filtre.'],
  ['data-table.funnel-shadow', 'shadow', 'sys.relief.raised, sinon aucune', 'Ombre d\'un entonnoir au repos ; `none` le laisse à plat, appuyé, ouvert et actif restent enfoncés.'],
  ['kpi-card.solid-shadow', 'shadow', 'sys.relief.solid-raised, sinon l\'ombre de la carte', 'Ombre d\'une carte de chiffres clés pleine (plus ample que celle d\'un bouton).'],
  ['data-table.card-shadow', 'shadow', 'aucune', 'Ombre des lignes en cartes (sous 768 px).'],
  ['data-table.card-gap', 'dimension', '0', 'Écart et retrait des lignes en cartes.'],
  ['data-table.card-radius', 'dimension', '0', 'Coins des lignes en cartes.'],
  ['data-table.card-line-color', 'color', 'sys.color.border', 'Filet en haut de chaque ligne en carte.'],
  ['data-table.card-background', 'color', 'transparent', 'Fond des lignes en cartes ; à régler quand le cadre n\'a plus le sien.'],
  // Cadre autour de ces cartes, `lc-filter-bar` comprise. En régler un lève aussi le rognage du cadre (theme/material.js), qui couperait l'ombre des cartes.
  ['data-table.card-frame-shadow', 'shadow', 'table.shadow', 'Ombre du cadre autour des cartes (sous 768 px) ; `none` pour ne pas mettre un relief dans un relief.'],
  ['data-table.card-frame-background', 'color', 'fond du tableau', 'Fond de ce cadre.'],
  ['data-table.card-frame-line-color', 'color', 'table.line-color', 'Contour de ce cadre.'],
  ['combobox.option-active-ring', 'color', 'transparent', 'Anneau de l\'option active.'],
  // Cadre flottant de `lc-app-shell` (spec 2026-12-theme-relief-surfaces, § 7) : l'écart est le déclencheur, à 0 rien ne change.
  ['shell.gap', 'dimension', '0', 'Écart du cadre : au-dessus de 0, l\'en-tête, le menu, le tiroir, le volet et la barre d\'onglets sont des plaques détachées des bords, sans filet. Sur téléphone, en haut et en bas, il ne dépasse pas `tabbar.offset`.'],
  ['shell.plate-radius', 'dimension', 'sys.radius.md + sys.space.tight', 'Coins des plaques (concentriques avec les boutons).'],
  ['shell.plate-shadow', 'shadow', 'aucune (barre d\'onglets : sys.shadow.3)', 'Ombre des plaques, arête claire comprise ; le tiroir, une couche au-dessus de la page, garde sys.shadow.4 et prend le trait sys.material.layer.edge-border.'],
  ['shell.header-plate-shadow', 'shadow', 'shell.plate-shadow', 'Ombre de la plaque de l\'en-tête, quand son arête suit une autre couleur.'],
  ['shell.header-fill-image', 'gradient', 'sys.material.chrome.layers, sinon aucun', 'Dégradé de la plaque de l\'en-tête.'],
  // En-tête sans plaque (même spec, § 18) : le voile est l'interrupteur, à 0 rien ne change.
  ['shell.header-fade', 'dimension', '0', 'Voile sous l\'en-tête, au-delà de son bord : au-dessus de 0, l\'en-tête et la barre qui le remplace au téléphone n\'ont plus de plaque, leurs boutons flottent en pastilles sur le fond de la page, où le contenu s\'efface. Un thème qui hérite d\'un en-tête coloré doit redéclarer ces couleurs (`shell.header-color`, `-background`, `-field-*`) aux valeurs de la page.'],
  ['shell.nav-width', 'dimension', '16rem', 'Largeur du menu latéral ; le tiroir y ajoute deux fois l\'écart du cadre.'],
  ['shell.nav-collapsed-width', 'dimension', '4.5rem', 'Largeur du menu réduit aux icônes.'],
  // En-tête et barre de page de `lc-app-shell`.
  ['shell.header-background', 'color', 'sys.color.surface', 'Fond de l\'en-tête (et de la barre de page).'],
  ['shell.header-color', 'color', 'aucune (déclenche la portée de couleurs de l\'en-tête)', 'Texte et icônes opaques de l\'en-tête ; sa présence active la portée locale.'],
  ['shell.header-accent', 'color', 'accent de la page', 'Fond du bouton plein de l\'en-tête.'],
  ['shell.header-on-accent', 'color', 'texte sur l\'accent de la page', 'Texte sur cet accent.'],
  ['shell.header-relief-pressed', 'shadow', 'à plat sous `shell.header-color`, sinon sys.relief.pressed', 'Enfoncement des champs et des boutons appuyés de l\'en-tête, adapté à son fond.'],
  ['shell.header-relief-raised', 'shadow', 'à plat sous `shell.header-color`, sinon sys.relief.raised', 'Sortie des boutons de l\'en-tête (ombre, lumière et arête tirées de son fond) ; le régler fait aussi sortir ses boutons plats.'],
  ['shell.header-relief-face', 'gradient', 'aucune sous `shell.header-color`, sinon sys.relief.face', 'Face bombée de ces boutons, translucide pour laisser voir la teinte du survol.'],
  ['shell.header-field-background', 'color', 'shell.header-background', 'Fond opaque des champs de l\'en-tête (creusé : plus sombre que lui).'],
  ['shell.header-field-border', 'color', 'mélange de shell.header-background et de shell.header-color', 'Contour des champs de l\'en-tête ; transparent, le creux suffit. Il revient sous contraste élevé, couleurs forcées et impression.'],
  ['shell.page-bar-background', 'color', 'shell.header-background', 'Fond de la barre de page sur ordinateur (transparence admise).'],
  ['shell.page-bar-color', 'color', 'shell.header-color', 'Texte opaque de la barre de page sur ordinateur.'],
];
const NO_NONE = /^(?:shell\.header-relief-\w+|nav-item\.indicator-shadow|(?:input|select)\.shadow)$/;
const EDITABLE_TYPES = new Set(['color', 'dimension', 'fontFamily', 'number', 'shadow', 'backdrop', 'gradient']);
const SIMPLE_PATHS = new Set(['color.primary', 'color.secondary', 'color.neutral', 'color.surface', 'color.background', 'radius.md', 'font.family.base']);
const BRAND_COLORS = /^color\.(on-)?(primary|secondary|neutral)(-container)?$/;
const STATUS_COLORS = /^color\.(on-)?(success|warning|error|info|highlight)(-container)?$/;
const GROUP_BY_ROOT = {
  state: 'status',
  color: 'surface',
  chart: 'charts',
  font: 'typography',
  radius: 'shape',
  border: 'shape',
  'focus-ring': 'shape',
  space: 'spacing',
  control: 'spacing',
  'icon-size': 'spacing',
  shadow: 'shadows',
  'safe-area': 'spacing',
  // Matière et décor (spec 2026-12-effets-et-decor) : hors de THEME_GROUPS, donc pas encore dans le Theme builder (jalon suivant).
  material: 'material',
  decor: 'material',
  relief: 'material',
};

function groupOf(tokenPath) {
  if (BRAND_COLORS.test(tokenPath)) return 'brand';
  if (STATUS_COLORS.test(tokenPath)) return 'status';
  const group = GROUP_BY_ROOT[tokenPath.split('.')[0]];
  if (!group) throw new Error(`Token « ${tokenPath} » sans groupe d'édition : compléter GROUP_BY_ROOT dans lib/theme-data.mjs.`);
  return group;
}

const isSimple = (tokenPath) => SIMPLE_PATHS.has(tokenPath) || (tokenPath.startsWith('space.') && tokenPath !== 'space.0');

function labelOf(tokenPath) {
  const text = tokenPath.replace(/[.-]/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function* leaves(node, trail = []) {
  if (node && typeof node === 'object' && '$value' in node) {
    yield [trail.join('.'), node];
    return;
  }
  for (const [key, child] of Object.entries(node ?? {})) {
    if (!key.startsWith('$')) yield* leaves(child, [...trail, key]);
  }
}

export async function buildThemeData() {
  const defaultTree = JSON.parse(await readFile(path.join(PACKAGE_ROOT, 'src', 'sys', 'default.tokens.json'), 'utf8'));
  const schema = [];
  const emitWhenSetPaths = new Set();
  for (const [tokenPath, token] of leaves(defaultTree.sys)) {
    if (EXCLUDED_ROOTS.has(tokenPath.split('.')[0]) || !EDITABLE_TYPES.has(token.$type)) continue;
    // `$extensions.lc` : `emitWhenSet` (variable CSS émise seulement si le thème règle le token), `noNone` (`none` refusé), bornes `min` et `max` (alpha des arrêts pour un dégradé) appliquées par validateTheme.
    const { emitWhenSet, min, max, noNone } = token.$extensions?.lc ?? {};
    if (emitWhenSet) emitWhenSetPaths.add(tokenPath);
    const entry = {
      path: tokenPath, cssVar: `--lc-sys-${tokenPath.replaceAll('.', '-')}`, type: token.$type, group: groupOf(tokenPath), label: labelOf(tokenPath),
      ...(emitWhenSet && { emitWhenSet: true }), ...(min !== undefined && { min }), ...(max !== undefined && { max }), ...(noNone && { noNone }),
    };
    schema.push(isSimple(tokenPath) ? { ...entry, simple: true } : entry);
  }
  // Mouvement : rôles `sys` puis tokens composant de components/motion.tokens.json (chemin complet). Une distance ou un angle garde sa famille d'unité (`unit`), lue sur sa valeur de base.
  const motion = [];
  const resolved = await resolvedTokens('default');
  const addMotion = (tokenPath, cssVar, token, resolvedPath) => {
    const unit = token.$type === 'dimension' ? { unit: /(?:deg|turn)$/.test(String(resolved.get(resolvedPath))) ? 'angle' : 'length' } : {};
    motion.push({ path: tokenPath, cssVar, type: token.$type, ...unit });
  };
  for (const [tokenPath, token] of leaves(defaultTree.sys)) {
    if (MOTION_ROOTS.has(tokenPath.split('.')[0])) addMotion(tokenPath, `--lc-sys-${tokenPath.replaceAll('.', '-')}`, token, `sys.${tokenPath}`);
  }
  const components = JSON.parse(await readFile(path.join(PACKAGE_ROOT, 'src', 'components', 'motion.tokens.json'), 'utf8'));
  for (const [tokenPath, token] of leaves(components)) {
    if (!NOT_THEMEABLE.has(tokenPath)) addMotion(tokenPath, `--lc-${tokenPath.replaceAll('.', '-')}`, token, tokenPath);
  }
  // `none` refusé pour le relief de l'en-tête, comme pour les `sys.relief.*` qu'il remplace, et pour l'ombre de la rubrique choisie et celles des champs et de la liste déroulante : ils entrent dans des listes d'ombres.
  for (const [tokenPath, type] of THEME_COMPONENT_TOKENS) motion.push({ path: tokenPath, cssVar: `--lc-${tokenPath.replaceAll('.', '-')}`, type, ...(type === 'dimension' && { unit: 'length' }), ...(NO_NONE.test(tokenPath) && { noNone: true }) });
  const base = {};
  for (const theme of BASE_THEMES) {
    base[theme] = {};
    for (const [fullPath, value] of await resolvedTokens(theme)) {
      if (fullPath.startsWith('sys.') && !emitWhenSetPaths.has(fullPath.slice(4))) base[theme][fullPath.slice(4)] = String(value);
    }
  }
  const { pairs } = JSON.parse(await readFile(path.join(PACKAGE_ROOT, 'src', 'checks', 'contrast-pairs.json'), 'utf8'));
  return { groups: THEME_GROUPS, schema, motion, base, pairs };
}

export function renderThemeData({ groups, schema, motion, base, pairs }) {
  // Une entrée par ligne : diffs lisibles quand un token change.
  const lines = (entries) => `[\n${entries.map((entry) => `  ${JSON.stringify(entry)}`).join(',\n')}\n]`;
  const constant = (name, value) => `export const ${name} = ${Array.isArray(value) ? lines(value) : JSON.stringify(value, null, 2)};\n`;
  return [
    '// Fichier généré par lib/theme-data.mjs (npm run build) à partir de src/sys, src/ref et src/checks : ne pas modifier à la main.\n',
    constant('THEME_GROUPS', groups),
    constant('THEME_SCHEMA', schema),
    constant('MOTION_SCHEMA', motion),
    constant('BASE_VALUES', base),
    constant('CONTRAST_PAIRS', pairs),
  ].join('\n');
}

export async function writeThemeData() {
  await writeFile(DATA_FILE, renderThemeData(await buildThemeData()));
}
