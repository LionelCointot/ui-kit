// Thème en relief (docs/specs/2026-12-theme-relief-surfaces.md) : ce que les feuilles des composants doivent garder sous relief.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = (file) => readFileSync(new URL(`../../packages/angular/${file}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
const BUTTON = css('src/lib/button/button.component.css');
const DATA_TABLE = css('data/src/data-table/data-table.component.css');
const GLOBAL = css('styles/ui-angular.css');
const PRESSED = 'var(--lc-sys-relief-pressed, 0 0 transparent)';

/** Corps de la première règle dont le sélecteur contient `selector`, à partir de `from`. */
function rule(sheet, selector, from = 0) {
  const at = sheet.indexOf(selector, from);
  assert.notEqual(at, -1, `règle absente : ${selector}`);
  const open = sheet.indexOf('{', at);
  return sheet.slice(open + 1, sheet.indexOf('}', open));
}

test('CA-4 : le relief s’ajoute aux anneaux et aux traits, il ne les remplace pas', () => {
  assert.ok(rule(BUTTON, ':host(.lc-button--outline.lc-button--pressed)').includes(`inset 0 0 0 var(--lc-sys-border-width-thick) var(--_fg), ${PRESSED}`));
  assert.ok(rule(DATA_TABLE, '.lc-data-table__field.lc-data-table__field--on').includes(`var(--lc-sys-color-primary), ${PRESSED}`));
  assert.ok(rule(DATA_TABLE, ".lc-data-table__funnel[aria-expanded='true']").includes(`var(--lc-sys-color-border-strong), ${PRESSED}`));
  for (const elevation of [1, 2]) assert.match(rule(GLOBAL, `.lc-card--elevation-${elevation}:has(`), /inset 0 0 0 var\(--lc-sys-border-width-thin\) var\(--lc-card-line-color.*--lc-sys-relief-pressed/);
  for (const file of ['navigation/src/nav-list/nav-item.component.css', 'navigation/src/nav-list/nav-list.component.css']) {
    assert.ok(css(file).includes(`var(--lc-nav-item-indicator-shadow), ${PRESSED}`), file);
  }
});

test('CA-5 : en couleurs forcées, bascule enfoncée et entonnoir ouvert gardent un contour', () => {
  for (const [sheet, selector] of [[BUTTON, ':host(.lc-button--pressed:not(:focus-visible))'], [DATA_TABLE, ".lc-data-table__funnel[aria-expanded='true']:not(:focus-visible)"]]) {
    const forced = sheet.indexOf('@media (forced-colors: active)');
    assert.match(rule(sheet, selector, forced), /outline: var\(--lc-sys-border-width-thick\) solid Highlight/);
  }
});

test('CA-9 : un bouton désactivé ou plat ne reçoit ni sortie ni face', () => {
  const relief = [...BUTTON.matchAll(/([^{}]+)\{([^{}]*--lc-sys-relief-(?:raised|face|solid-raised|solid-face|solid-pressed-face|pressed, none)[^{}]*)\}/g)];
  assert.ok(relief.length >= 5, 'règles de relief du bouton');
  for (const [, selectors] of relief) {
    for (const selector of selectors.split(/,(?= *:host)/)) {
      assert.match(selector, /:not\(:disabled\)/, selector);
      assert.match(selector, /:not\(\[aria-disabled='true'\]\)/, selector);
      assert.doesNotMatch(selector, /lc-button--flat/, selector);
      assert.match(selector, /lc-button--(solid|outline)/, selector);
    }
  }
  assert.match(rule(css('forms/src/switch/switch.component.css'), ':host(:disabled) .lc-switch__thumb'), /box-shadow: none/);
  assert.match(rule(GLOBAL, '.lc-select:where(:disabled)'), /box-shadow: none/);
});

test('le sillon de ligne n’entre pas dans les cartes de `lc-table`, qui suivent le conteneur', () => {
  const cards = css('data/src/table/table-cards.css');
  assert.match(rule(cards, ':host(.lc-table--cards) .lc-table__row > td', cards.indexOf('@container lc-table (width < 50rem)')), /box-shadow: none/);
});

test('sans thème en relief, une ligne de tableau n’a aucune ombre : le sillon se lit sans repli', () => {
  const groove = 'inset 0 var(--lc-sys-border-width-thin) 0 var(--lc-sys-relief-groove);';
  const table = css('data/src/table/table.component.css');
  assert.ok(rule(table, 'tbody td {', table.indexOf('@media (min-width: 768px) { tbody td')).includes(`box-shadow: ${groove}`), 'lc-table');
  assert.equal(DATA_TABLE.match(/0 var\(--lc-sys-border-width-thin\) 0 var\(--lc-sys-relief-groove\);/g).length, 2, 'lc-data-table : cellules et sections du panneau');
  // Avec la bande de sélection, le repli reste : sans lui, la bande tomberait avec le sillon.
  assert.equal(table.match(/var\(--lc-sys-color-primary\), inset 0 var\(--lc-sys-border-width-thin\) 0 var\(--lc-sys-relief-groove, transparent\)/g).length, 2);
});

test('la teinte d’appui l’emporte sur le survol `lc-lift` (deux classes sur l’hôte)', () => {
  for (const selector of ['.lc-card.lc-card--linked:has(.lc-card-link:active)', 'lc-kpi-card.lc-kpi-card--linked:has(.lc-kpi-card-link:active)']) {
    assert.match(rule(GLOBAL, selector), /--lc-sys-relief-pressed-tint/);
  }
});

test('en-tête coloré : ses champs ne prennent pas l’enfoncement de la page, les panneaux le gardent', () => {
  assert.match(GLOBAL, /--_t-relief-pressed: var\(--lc-shell-header-relief-pressed, 0 0 color-mix\(in srgb, transparent, var\(--lc-shell-header-color\)/);
  assert.match(GLOBAL, /--_page-relief-pressed: var\(--lc-sys-relief-pressed\)/);
  const selector = ':where(lc-app-shell .lc-shell__header, lc-app-shell .lc-shell__page-bar--top) {';
  assert.match(rule(GLOBAL, selector), /--lc-sys-relief-pressed: var\(--_t-relief-pressed, var\(--_page-relief-pressed\)\)/);
});

test('un champ en erreur garde son creux derrière l’anneau (liste déroulante : sa sortie, enfoncée à l’appui, à plat désactivée)', () => {
  const RING = 'inset 0 0 0 var(--lc-sys-border-width-thin) ';
  const frame = `box-shadow: ${RING}var(--_border), ${PRESSED};`;
  assert.ok(rule(css('forms/src/shared/field-frame.css'), ':host(.lc-field--invalid) {').includes(frame), 'cadre commun : nombre, montant, date, mot de passe');
  assert.ok(rule(css('forms/src/combobox/combobox.component.css'), ':host(.lc-combobox--invalid) .lc-combobox__frame').includes(frame), 'combobox');
  assert.ok(rule(GLOBAL, '.lc-input.lc-input--invalid').includes(`--lc-sys-color-error)), ${PRESSED};`), 'lcInput, zone de texte comprise');
  assert.match(rule(css('forms/src/message-composer/message-composer.component.css'), '.lc-message-composer__box--invalid'), /--lc-sys-color-error\)\), var\(--lc-message-composer-shadow, 0 0 transparent\)/);
  const select = '.lc-select.lc-select--invalid';
  assert.match(rule(GLOBAL, `${select} {`), /box-shadow: var\(--_ring\), var\(--lc-sys-relief-raised, 0 0 transparent\);/);
  assert.ok(rule(GLOBAL, `${select}:active`).includes(`var(--_ring), ${PRESSED}`));
  assert.match(rule(GLOBAL, `${select}:disabled`), /box-shadow: var\(--_ring\);/);
});

test('cartes de `lc-data-table` : le cadre s’efface sur téléphone seulement, sans rogner leur ombre ni changer sans jeton', () => {
  const phone = DATA_TABLE.lastIndexOf('@media (max-width: 767.98px)');
  const frame = rule(DATA_TABLE, 'lc-data-table {', phone);
  const base = rule(DATA_TABLE, 'lc-data-table {');
  const fallback = (property) => base.match(new RegExp(`(?:^| )${property}: ([^;]+);`))[1];
  assert.ok(frame.includes('overflow: var(--lc-data-table-card-frame-overflow, clip);'));
  assert.ok(frame.includes(`box-shadow: var(--lc-data-table-card-frame-shadow, ${fallback('box-shadow')});`));
  assert.ok(frame.includes(`background: var(--lc-data-table-card-frame-background, ${fallback('background')});`));
  assert.ok(frame.includes(`border-color: var(--lc-data-table-card-frame-line-color, ${fallback('border').replace(/^.* solid /, '')});`));
  assert.doesNotMatch(base, /card-frame/);
  assert.match(rule(DATA_TABLE, 'tbody tr:not(.lc-data-table__state) {', phone), /background-color: var\(--lc-data-table-card-background, transparent\)/);
});

test('entonnoirs : à plat au repos si le thème le veut ; appuyé, ouvert et actif gardent leurs signes', () => {
  const funnel = '.lc-data-table__funnel';
  assert.match(rule(DATA_TABLE, `${funnel} {`), /box-shadow: var\(--lc-data-table-funnel-shadow, var\(--lc-sys-relief-raised, none\)\)/);
  assert.match(rule(DATA_TABLE, `${funnel}:active {`), /box-shadow: var\(--lc-sys-relief-pressed, none\)/);
  // Même spécificité : l'anneau de l'entonnoir ouvert doit suivre l'appui dans la feuille, sinon il disparaît pendant l'appui.
  assert.ok(DATA_TABLE.indexOf(`${funnel}:active {`) < DATA_TABLE.indexOf(`${funnel}[aria-expanded='true'] {`));
  assert.match(rule(DATA_TABLE, `${funnel}[aria-expanded='true'] {`), /background: var\(--lc-sys-color-surface-raised\)/);
  assert.match(rule(DATA_TABLE, `${funnel}--on, ${funnel}--on[aria-expanded='true'] {`), /background: var\(--lc-sys-color-primary\)/);
  assert.match(rule(DATA_TABLE, `${funnel}:focus-visible {`), /outline: var\(--lc-sys-focus-ring-width\)/);
  assert.equal(DATA_TABLE.match(/--lc-data-table-funnel-shadow/g).length, 1, 'lu au repos seulement');
});

test('CA-10 et CA-13 : chaque surface pleine lit les jetons partagés, avec son rendu actuel en repli', () => {
  const KPI = css('data/src/kpi-card/kpi-card.component.css');
  const SEGMENTED = css('forms/src/segmented-control/segmented-control.component.css');
  assert.match(rule(BUTTON, ':host(:where(.lc-button--solid:not('), /var\(--lc-sys-relief-solid-raised, var\(--lc-sys-relief-raised, none\)\)/);
  assert.match(rule(BUTTON, ':host(:where(.lc-button--solid:active'), /var\(--lc-sys-relief-solid-pressed, var\(--lc-sys-relief-pressed, none\)\)/);
  assert.match(rule(BUTTON, ':host(.lc-button--solid:not(.lc-button--pressed):not(:disabled)'), /--_face: var\(--lc-sys-relief-solid-face\)/);
  assert.match(rule(BUTTON, ':host(.lc-button--solid:active:not('), /--_face: var\(--lc-sys-relief-solid-pressed-face\); --_press-opacity: var\(--lc-sys-relief-solid-pressed-opacity\)/);
  // Le dégradé d'action du thème garde la priorité sur la face du relief.
  assert.match(rule(BUTTON, ':host(.lc-button--solid.lc-button--primary.lc-button--solid.lc-button--primary)'), /var\(--lc-button-solid-primary-image, var\(--_face, none\)\)/);
  assert.match(rule(KPI, ':host(.lc-kpi-card--solid.lc-kpi-card--solid)'), /--lc-kpi-card-solid-shadow, var\( --lc-sys-relief-solid-raised, inset 0 0 0 .*--lc-sys-shadow-1.*background-image: var\(--lc-sys-relief-solid-face, none\)/);
  assert.match(rule(GLOBAL, '.lc-kpi-card--solid.lc-lift:hover'), /linear-gradient\(var\(--_over\), var\(--_over\)\), var\(--lc-sys-relief-solid-face\)/);
  assert.match(rule(GLOBAL, '.lc-kpi-card--solid.lc-kpi-card--solid:has(.lc-kpi-card-link:active)'), /--lc-sys-relief-solid-pressed, inset .*--lc-sys-relief-solid-pressed-face, var\(--lc-sys-relief-pressed-tint/);
  assert.match(rule(SEGMENTED, '.lc-segmented-control__indicator::before'), /right: var\(--_trailing, 0px\);.*--lc-sys-relief-solid-face, none.*--lc-sys-relief-solid-raised, none.*transition: inherit/);
});

test('CA-12 : la bordure retirée du bouton plein est rendue en marge intérieure', () => {
  assert.match(rule(BUTTON, ':host(.lc-button--solid:not(.lc-button--pressed))'), /--_border-width: var\(--lc-sys-relief-solid-border-width, var\(--lc-sys-border-width-thin\)\)/);
  const base = rule(BUTTON, ':host');
  for (const padding of ['padding-block: calc(var(--lc-sys-space-1) +', 'padding-inline: calc(var(--_padding) +']) assert.ok(base.includes(`${padding} var(--lc-sys-border-width-thin) - var(--_border-width))`), padding);
});

test('les petites marques pleines restent plates', () => {
  for (const file of ['navigation/src/stepper/stepper.component.css', 'forms/src/switch/switch.component.css', 'feedback/src/badge/badge.component.css', 'data/src/data-table/data-table.component.css']) assert.ok(!css(file).includes('--lc-sys-relief-solid-'), file);
  assert.doesNotMatch(rule(GLOBAL, ".lc-calendar__day[aria-selected='true']::before"), /relief/);
});
