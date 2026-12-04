/** Familles du catalogue d'icônes : clés stables (stockées en base par les applications), libellés dans `LC_LABELS.iconCatalog.families`. */
export type LcIconFamily =
  | 'water' | 'electricity' | 'heating' | 'building' | 'security' | 'cleaning' | 'outdoor'
  | 'general' | 'navigation' | 'status' | 'people' | 'communication' | 'data';

/** Une famille et les icônes du registre qu'elle regroupe. */
const FAMILIES: Readonly<Record<LcIconFamily, readonly string[]>> = {
  water: ['droplet', 'droplets'],
  electricity: ['zap', 'plug', 'lamp'],
  heating: ['flame', 'thermometer', 'wind'],
  building: ['house', 'landmark', 'building', 'building-2', 'door-open', 'brick-wall', 'hammer', 'paint-roller', 'wrench'],
  security: ['shield', 'shield-check', 'siren', 'lock', 'lock-open', 'key-round'],
  cleaning: ['sparkles', 'bug', 'trash-2'],
  outdoor: ['tree-pine', 'car', 'fence'],
  general: [
    'plus', 'minus', 'pencil', 'copy', 'save', 'folder-open', 'download', 'upload', 'search', 'search-x', 'funnel', 'funnel-x',
    'settings', 'sliders-horizontal', 'eye', 'eye-off', 'rotate-ccw', 'refresh-cw', 'sun', 'moon', 'sun-moon', 'monitor',
    'calendar', 'volume-2',
  ],
  navigation: [
    'chevron-down', 'chevron-up', 'chevron-left', 'chevron-right', 'arrow-up', 'arrow-down', 'arrow-up-down', 'arrow-right',
    'arrow-right-left', 'menu', 'ellipsis-vertical', 'grip-vertical', 'external-link', 'log-in', 'log-out', 'layout-dashboard',
  ],
  status: [
    'check', 'x', 'info', 'circle-check', 'circle-alert', 'triangle-alert', 'circle-x', 'circle-help', 'circle-dashed', 'circle-off', 'circle-minus',
    'image-off', 'play', 'square', 'clock', 'hourglass', 'timer', 'history',
  ],
  people: ['user', 'users', 'user-plus', 'user-pen', 'user-x'],
  communication: ['bell', 'bell-off', 'inbox', 'message-square', 'send', 'mail', 'paperclip', 'image', 'image-plus', 'file-text'],
  data: [
    'table', 'chart-line', 'trending-up', 'trending-down', 'activity', 'scale', 'calculator', 'list', 'list-checks',
    'git-branch', 'git-commit-horizontal',
  ],
};

/**
 * Catalogue des icônes du registre par défaut : nom d'icône, puis famille. Fichier à part du registre, chargé seulement
 * par qui l'importe. Le libellé de chaque icône est dans `LC_LABELS.iconCatalog.icons` (français et anglais).
 */
export const LC_ICON_CATALOG: Readonly<Record<string, { readonly family: LcIconFamily }>> = Object.fromEntries(
  Object.entries(FAMILIES).flatMap(([family, names]) => names.map((name) => [name, { family: family as LcIconFamily }])),
);
