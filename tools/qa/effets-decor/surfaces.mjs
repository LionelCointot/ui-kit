// Éléments de la page de test (story QA/Thèmes/Effets et décor, packages/angular/layout/src/stories/effets-decor.qa.stories.ts) mesurés par CA-2 et CA-22.
// Surfaces de l'inventaire de la spec (§5.1) qui se rendent sans interaction, puis éléments toujours pleins. Le nom est la clé de l'instantané.
// Non posées pour l'instant (ouvertes seulement par une interaction) : volet, barre du bas, feuille, tiroir, panneau de liste déroulante, panneau de filtre de colonne, toggletip, calendrier.
export const STORY_ID = 'qa-thèmes-effets-et-décor--page';
export const SURFACES = {
  'shell-header': '.lc-shell__header',
  'shell-nav': '.lc-shell__nav',
  'shell-main': '.lc-shell__main',
  card: '[data-qa="card"]',
  'kpi-card': '[data-qa="kpi-card"]',
  table: '[data-qa="table"]',
  'table-scroll': '.lc-table__scroll',
  'table-header-cell': '.lc-table__table th',
  'table-cell': '.lc-table__table td',
  'message-thread': '[data-qa="message-thread"]',
  'message-thread-log': '.lc-message-thread__log',
  'choice-card': '[data-qa="choice-card"]',
  'choice-card-label': '.lc-choice-card__label',
  dialog: '[data-qa="dialog"]',
  'menu-panel': '[data-qa="menu-panel"]',
  'button-primary': '[data-qa="button-primary"]',
  'button-primary-outline': '[data-qa="button-primary-outline"]',
  'button-primary-flat': '[data-qa="button-primary-flat"]',
  'button-secondary': '[data-qa="button-secondary"]',
  input: '[data-qa="input"]',
  badge: '[data-qa="badge"]',
  switch: '[data-qa="switch"]',
  segmented: '[data-qa="segmented"]',
  'progress-bar': '[data-qa="progress-bar"]',
  'zone-menu-panel': '[data-qa="zone-menu-panel"]',
  'zone-dialog': '[data-qa="zone-dialog"]',
};
export const PROPS = ['backdrop-filter', '-webkit-backdrop-filter', 'background-image', 'background-color'];
