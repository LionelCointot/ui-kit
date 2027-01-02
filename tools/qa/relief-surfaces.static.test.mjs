// Thème en relief (docs/specs/2026-12-theme-relief-surfaces.md) : ce que les feuilles des composants doivent garder sous relief.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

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
  // Surfaces à couches d'appui : l'anneau est sur l'élément et en tête de la couche creuse, au-dessus du creux.
  assert.match(rule(GLOBAL, '.lc-avatar))::after { opacity'), /box-shadow: var\(--_ring, 0 0 transparent\), .*var\(--_sunk, 0 0 transparent\)/);
  for (const [sheet, selector, ring] of [[BUTTON, ':host(.lc-button--pressed) {', 'var(--lc-sys-border-width-thick) var(--_fg)'], [DATA_TABLE, '.lc-data-table__field.lc-data-table__field--on', 'var(--lc-sys-border-width-thin) var(--lc-sys-color-primary)']]) {
    const body = rule(sheet, selector);
    assert.ok(body.includes(`--_ring: inset 0 0 0 ${ring};`) && body.includes('box-shadow: var(--_ring);'), selector);
  }
  assert.ok(rule(DATA_TABLE, ".lc-data-table__funnel[aria-expanded='true']").includes(`var(--lc-sys-color-border-strong), ${PRESSED}`));
  assert.match(rule(GLOBAL, '.lc-card--linked:is(.lc-card--elevation-1, .lc-card--elevation-2)'), /inset 0 0 0 var\(--lc-sys-border-width-thin\) var\(--lc-card-line-color.*--lc-sys-relief-host-shadow, var\(--_raised\)/);
  for (const file of ['navigation/src/nav-list/nav-item.component.css', 'navigation/src/nav-list/nav-list.component.css']) {
    assert.ok(css(file).includes(`var(--lc-nav-item-indicator-shadow), var(--lc-nav-item-pressed, ${PRESSED})`), file);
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
  assert.ok(relief.length >= 3, 'règles de relief du bouton');
  for (const [, selectors] of relief) {
    for (const selector of selectors.split(/,(?= *:host)/)) {
      assert.match(selector, /:not\(:disabled\)/, selector);
      assert.match(selector, /:not\(\[aria-disabled='true'\]\)/, selector);
      assert.doesNotMatch(selector, /lc-button--flat/, selector);
      assert.match(selector, /lc-button--(solid|outline)/, selector);
    }
  }
  assert.match(rule(css('forms/src/switch/switch.component.css'), ':host(:disabled) .lc-switch__thumb'), /box-shadow: none/);
  assert.match(rule(GLOBAL, '.lc-select:where(:active, :disabled)'), /box-shadow: var\(--lc-input-shadow, var\(--lc-sys-relief-pressed, none\)\)/, 'liste déroulante désactivée : creuse, jamais sortie');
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

test('la teinte d’appui des cartes à lien est sur la couche creuse : le survol `lc-lift` ne peut pas l’effacer', () => {
  assert.match(rule(GLOBAL, '.lc-card.lc-card--linked, lc-kpi-card.lc-kpi-card--linked {'), /--_sunk-face: var\(--lc-sys-relief-pressed-tint\)/);
});

test('CA-34 : les couches d’appui n’animent que leur opacité, et rien en mouvement réduit', () => {
  const both = ".lc-avatar))::after {";
  assert.match(rule(GLOBAL, both), /content: var\(--lc-sys-relief-layer, none\);.*pointer-events: none; transition: opacity var\(--_press-duration, var\(--lc-press-out-duration\)\) var\(--lc-press-easing\);/);
  assert.match(rule(GLOBAL, both, GLOBAL.indexOf('.lc-button > .lc-press-layers::after')), /transition: none/);
  // Une surface à couches remet ses variables à zéro : une carte ne les passe pas au bouton qu'elle contient.
  const reset = rule(GLOBAL, ':where(.lc-button, .lc-choice-card__label');
  for (const name of ['raised', 'raised-face', 'sunk', 'sunk-face', 'ring', 'glow', 'press-duration', 'border-width']) assert.ok(reset.includes(`--_${name}: initial;`), name);
  assert.ok(reset.includes('--_press: 0;'));
});

test('en-tête coloré : ses champs ne prennent pas l’enfoncement de la page, les panneaux le gardent', () => {
  assert.match(GLOBAL, /--_t-relief-pressed: var\(--lc-shell-header-relief-pressed, 0 0 color-mix\(in srgb, transparent, var\(--lc-shell-header-color\)/);
  assert.match(GLOBAL, /--_page-relief-pressed: var\(--lc-sys-relief-pressed\)/);
  const selector = ':where(lc-app-shell .lc-shell__header, lc-app-shell .lc-shell__page-bar--top) {';
  assert.match(rule(GLOBAL, selector), /--lc-sys-relief-pressed: var\(--_t-relief-pressed, var\(--_page-relief-pressed\)\)/);
});

test('un champ en erreur garde son creux derrière l’anneau (liste déroulante : `select.shadow` au repos, enfoncée à l’appui et désactivée)', () => {
  const RING = 'inset 0 0 0 var(--lc-sys-border-width-thin) ';
  const FIELD = `var(--lc-input-shadow, ${PRESSED})`;
  const frame = `box-shadow: ${RING}var(--_border), ${FIELD};`;
  assert.ok(rule(css('forms/src/shared/field-frame.css'), ':host(.lc-field--invalid) {').includes(frame), 'cadre commun : nombre, montant, date, mot de passe');
  assert.ok(rule(css('forms/src/combobox/combobox.component.css'), ':host(.lc-combobox--invalid) .lc-combobox__frame').includes(frame), 'combobox');
  assert.ok(rule(GLOBAL, '.lc-input.lc-input--invalid').includes(`--lc-sys-color-error)), ${FIELD};`), 'lcInput, zone de texte comprise');
  assert.match(rule(css('forms/src/message-composer/message-composer.component.css'), '.lc-message-composer__box--invalid'), /--lc-sys-color-error\)\), var\(--lc-message-composer-shadow, 0 0 transparent\)/);
  const select = '.lc-select.lc-select--invalid';
  assert.ok(rule(GLOBAL, `${select} {`).includes(`box-shadow: var(--_ring), var(--lc-select-shadow, ${FIELD});`));
  assert.ok(rule(GLOBAL, `${select}:is(:active, :disabled)`).includes(`var(--_ring), ${FIELD}`));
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
  // Sorti au repos et creux à l'appui sont deux couches (`.lc-press-layers`) : l'appui ne remplace donc plus l'anneau de l'entonnoir ouvert, et ne change jamais l'ombre de l'hôte.
  assert.match(rule(DATA_TABLE, `${funnel} {`), /--_raised: var\(--lc-data-table-funnel-shadow, var\(--lc-sys-relief-raised, 0 0 transparent\)\); --_sunk: var\(--lc-sys-relief-pressed, 0 0 transparent\); box-shadow: var\(--lc-sys-relief-host-shadow, var\(--_raised\)\)/);
  assert.ok(!DATA_TABLE.includes(`${funnel}:active`));
  assert.match(readFileSync(new URL('../../packages/angular/data/src/data-table/data-table.component.html', import.meta.url), 'utf8'), /<lc-icon name="funnel" \/>\s*<span class="lc-press-layers">/);
  for (const state of [`[aria-expanded='true']`, '--on']) assert.match(rule(DATA_TABLE, `${funnel}${state} {`), /--_raised: 0 0 transparent;/, state);
  assert.match(rule(DATA_TABLE, `${funnel}[aria-expanded='true'] {`), /background: var\(--lc-sys-color-surface-raised\)/);
  assert.match(rule(DATA_TABLE, `${funnel}--on, ${funnel}--on[aria-expanded='true'] {`), /background: var\(--lc-sys-color-primary\)/);
  assert.match(rule(DATA_TABLE, `${funnel}:focus-visible {`), /outline: var\(--lc-sys-focus-ring-width\)/);
  assert.equal(DATA_TABLE.match(/--lc-data-table-funnel-shadow/g).length, 1, 'lu au repos seulement');
});

test('CA-10 et CA-13 : chaque surface pleine lit les jetons partagés, avec son rendu actuel en repli', () => {
  const KPI = css('data/src/kpi-card/kpi-card.component.css');
  const SEGMENTED = css('forms/src/segmented-control/segmented-control.component.css');
  assert.match(rule(BUTTON, ':host(.lc-button--solid:not(:disabled)'), /--_raised: var\(--lc-sys-relief-solid-raised, var\(--lc-sys-relief-raised\)\)/);
  assert.match(rule(BUTTON, ':host(.lc-button--solid) {'), /--_sunk: var\(--lc-sys-relief-solid-pressed, var\(--lc-sys-relief-pressed\)\)/);
  assert.match(rule(BUTTON, ':host(.lc-button--solid:not(.lc-button--pressed):not(:disabled)'), /--_raised-face: var\(--_action-image, var\(--lc-sys-relief-solid-face\)\); --_sunk-face: var\(--_action-image, var\(--lc-sys-relief-solid-pressed-face\)\)/);
  assert.match(rule(BUTTON, ':host(.lc-button--solid:active:not('), /--_press-opacity: var\(--lc-sys-relief-solid-pressed-opacity\)/);
  // Le dégradé d'action du thème garde la priorité sur la face du relief.
  assert.match(rule(BUTTON, ':host(.lc-button--solid.lc-button--primary.lc-button--solid.lc-button--primary)'), /--_action-image: var\(--lc-button-solid-primary-image\); background-image: var\(--_action-image, none\)/);
  assert.match(rule(KPI, ':host(.lc-kpi-card--solid.lc-kpi-card--solid)'), /--lc-kpi-card-solid-shadow, var\( --lc-sys-relief-solid-raised, inset 0 0 0 .*--lc-sys-shadow-1.*--_raised-face: var\(--lc-sys-relief-solid-face\); box-shadow: var\(--_raised\); background-image: var\(--_raised-face, none\)/);
  assert.match(rule(GLOBAL, '.lc-kpi-card--solid.lc-lift:hover'), /--_raised-face: linear-gradient\(var\(--_over\), var\(--_over\)\), var\(--lc-sys-relief-solid-face\)/);
  assert.match(rule(GLOBAL, 'lc-kpi-card.lc-kpi-card--linked.lc-kpi-card--solid.lc-kpi-card--solid {'), /--lc-sys-relief-solid-pressed, inset .*--lc-sys-relief-solid-pressed-face, var\(--lc-sys-relief-pressed-tint/);
  assert.match(rule(SEGMENTED, '.lc-segmented-control__indicator::before'), /left: 0; width: var\(--_extent, 100%\);.*--lc-sys-relief-solid-face, none.*--lc-sys-relief-solid-raised, none/);
  // Le relief glisse avec la boîte : une transition à lui animerait sa position (motion CA-5).
  assert.doesNotMatch(rule(SEGMENTED, '.lc-segmented-control__indicator::before'), /transition/);
});

test('CA-12 : la bordure retirée du bouton plein est rendue en marge intérieure', () => {
  assert.match(rule(BUTTON, ':host(.lc-button--solid:not(.lc-button--pressed))'), /--_border-width: var\(--lc-sys-relief-solid-border-width, var\(--lc-sys-border-width-thin\)\)/);
  const base = rule(BUTTON, ':host');
  for (const padding of ['padding-block: calc(var(--lc-sys-space-1) +', 'padding-inline: calc(var(--_padding) +']) assert.ok(base.includes(`${padding} var(--lc-sys-border-width-thin) - var(--_border-width))`), padding);
});

test('ce qui se lit sans se manier reste plat', () => {
  for (const file of ['forms/src/switch/switch.component.css', 'feedback/src/badge/badge.component.css', 'data/src/data-table/data-table.component.css']) assert.ok(!css(file).includes('--lc-sys-relief-solid-'), file);
  assert.doesNotMatch(rule(GLOBAL, ".lc-calendar__day[aria-selected='true']::before"), /relief/);
});

// Bords par rôle. Les jetons de bord que le kit déclare toujours reçoivent le rôle du thème (EDGE_REPORT de theme/material.js) ; les autres composants le lisent.
const EDGES = [
  ['raised-edge', 'data/src/data-table/data-table.component.css', '.lc-data-table__chip {'],
  ['raised-edge', 'forms/src/date-input/date-range-input.component.css', '.lc-date-range-input__button {'],
  ['raised-edge', 'forms/src/choice-card/choice-card.component.css', '.lc-choice-card__label:where(:not(:has(:disabled))) {'],
  ['raised-edge', 'src/lib/button/button.component.css', '.lc-button--outline.lc-button--neutral) {', '--_raised-edge'],
  ['pressed-edge', 'forms/src/switch/switch.component.css', '.lc-switch__track {'],
];

test('bords : chaque composant lit le bord de son rôle, avec son trait actuel pour repli', () => {
  for (const [role, file, selector, variable = `--lc-sys-relief-${role}`] of EDGES) {
    const body = rule(css(file), selector);
    assert.ok(body.includes(`var(${variable}, var(--lc-sys-color-border-strong))`) || body.includes(`var(${variable}, var(--lc-input-border, var(--lc-sys-color-border-strong)))`), `${file} : ${selector}`);
  }
  for (const color of ['primary', 'secondary', 'success', 'warning', 'error', 'highlight', 'neutral']) assert.match(rule(BUTTON, `.lc-button--outline.lc-button--${color}) {`), /--_border: var\([^,]+, var\(--_raised-edge, /, color);
  assert.match(rule(BUTTON, ':host(:where(.lc-button--outline:not(.lc-button--pressed):not(:disabled):not([aria-disabled=\'true\']))) { --_raised-edge'), /var\(--lc-sys-relief-raised-edge\)/, 'ni choisi ni désactivé');
});

test('bords : ce qui sort ne garde pas de trait gris écrit en dur', () => {
  const files = readdirSync(new URL('../../packages/angular/', import.meta.url), { recursive: true }).filter((file) => file.endsWith('.css') && !/node_modules|dist/.test(file));
  let seen = 0;
  for (const file of files) {
    for (const [, selector, body] of css(file).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!body.includes('var(--lc-sys-relief-raised')) continue;
      seen++;
      const border = body.match(/(?:^|[ ;])(?:border|border-color|--_border): ([^;]+)/)?.[1];
      if (border?.includes('--lc-sys-color-border')) assert.match(border, /relief-raised-edge/, `${file} : ${selector.trim()}`);
    }
  }
  assert.ok(seen >= 8, `${seen} surfaces sorties lues`);
});

test('ce qui flotte lit le trait des couches et une ombre à lui', () => {
  const EDGE = 'var(--lc-sys-material-layer-edge-border, ';
  for (const [sheet, selector] of [[GLOBAL, '.lc-combobox-panel {'], [GLOBAL, '.lc-menu-panel {'], [GLOBAL, '.lc-calendar {'], [css('feedback/src/toast/toast-outlet.component.css'), '.lc-toast {'], [css('overlay/src/toggletip/toggletip.component.css'), '.lc-toggletip {'], [css('overlay/src/sheet/sheet.component.css'), '.lc-sheet__dialog {'], [css('overlay/src/dialog/dialog.component.css'), ':host {']]) {
    assert.ok(rule(sheet, selector).includes(EDGE), selector);
    assert.doesNotMatch(rule(sheet, selector), /relief-raised/, selector);
  }
  assert.match(rule(css('overlay/src/toggletip/toggletip.component.css'), '.lc-toggletip__box {'), /box-shadow: var\(--lc-toggletip-shadow, var\(--lc-sys-shadow-2\)\)/);
  assert.match(css('overlay/src/sheet/sheet.component.css'), /box-shadow: var\(--lc-sheet-shadow, var\(--lc-sys-shadow-3\)\)/);
});

test('CA-27 : case et radio, sans la bascule du thème, gardent le contrôle du navigateur', () => {
  const base = rule(GLOBAL, '.lc-checkbox, .lc-radio');
  for (const line of ['appearance: var(--_appearance, auto)', 'position: var(--_position, static)', 'border-radius: var(--_radius, 0)', 'background: var(--_well, none)', 'box-shadow: var(--_well-shadow, none)']) assert.ok(base.includes(line), line);
  for (const [, name, value] of base.matchAll(/--_(appearance|position|mark|radius|well|well-shadow): ([^;]+);/g)) assert.ok(value.startsWith('var(--lc-control-drawn) '), name);
  assert.match(rule(GLOBAL, '.lc-checkbox::before, .lc-checkbox::after, .lc-radio::before'), /display: var\(--_mark, none\)/);
});

test('réponse à l’appui : aucun composant ne change son ombre sous `:active`, les couches d’appui s’estompent à la place', () => {
  const files = readdirSync(new URL('../../packages/angular/', import.meta.url), { recursive: true }).filter((file) => file.endsWith('.css') && /(?:^|\/)src\//.test(file) && !file.includes('node_modules'));
  const jumps = files.filter((file) => [...css(file).matchAll(/([^{};]*:active[^{}]*)\{([^{}]*)\}/g)].some(([, , body]) => /box-shadow:/.test(body)));
  // Le pouce du curseur est une partie du contrôle du navigateur : il ne peut pas porter de couche.
  assert.deepEqual(jumps, ['forms/src/slider/slider.component.css']);
});

/** Parties carrées d'une feuille qu'un état coché ou choisi colore : une case ou un rond de choix redessiné à la main. */
function drawnBoxes(sheet) {
  const rules = [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selectors, body]) => ({ parts: selectors.split(',').map((selector) => selector.trim().match(/(\.[\w-]+)[^\s>+~]*$/)?.[1]), selectors, body }));
  const size = (body, names) => body.match(new RegExp(`(?:^|[ ;])(?:${names}): ([^;]+);`))?.[1];
  const square = new Set(rules.filter(({ body }) => size(body, 'aspect-ratio') === '1' || (size(body, 'inline-size|width') && size(body, 'inline-size|width') === size(body, 'block-size|height'))).flatMap(({ parts }) => parts));
  const coloured = rules.filter(({ selectors, body }) => /aria-(?:checked|selected)|:checked|:indeterminate|--(?:checked|selected)\b/.test(selectors) && /(?:^|[ ;])(?:background(?:-color)?|border-color):/.test(body));
  return [...new Set(coloured.flatMap(({ parts }) => parts).filter((part) => part && square.has(part)))];
}

test('une seule case et un seul rond de choix : `.lc-checkbox` et `.lc-radio`, jamais redessinés dans un composant', () => {
  // L'ancienne case de `lc-multiselect`, à plat sous un thème en relief : le contrôle doit la voir.
  assert.deepEqual(drawnBoxes(".a__box { inline-size: 1rem; block-size: 1rem; } .a__row[aria-selected='true'] .a__box, .a__all:not([aria-checked='false']) .a__box { background: red; }"), ['.a__box']);
  // Carrés, mais pas des cases : caractère d'un code, tuile d'icône, curseur de l'interrupteur, numéro d'un jour. Radio de la tuile d'icône : invisible, la tuile porte l'état.
  const OTHER = ['.lc-code-input__cell', '.lc-icon-picker__item', '.lc-switch__thumb', '.lc-event-calendar__number', 'lc-icon-picker__radio'];
  const files = readdirSync(new URL('../../packages/angular/', import.meta.url), { recursive: true }).filter((file) => /(?:^|\/)src\//.test(file) && !file.includes('node_modules'));
  const drawn = files.filter((file) => file.endsWith('.css')).flatMap((file) => drawnBoxes(css(file)).filter((part) => !OTHER.includes(part)).map((part) => `${file} ${part}`));
  assert.deepEqual(drawn, [], 'employer <input type="checkbox" class="lc-checkbox"> ; décoratif : inert et aria-hidden, comme lc-multiselect');
  const plain = files.filter((file) => file.endsWith('.component.ts')).flatMap((file) => [...css(file).matchAll(/<input [^>]*type="(?:checkbox|radio)"[^>]*>/g)].filter(([tag]) => !/lc-?(?:checkbox|radio)\b/i.test(tag) && !OTHER.some((part) => tag.includes(part))).map(([tag]) => `${file} ${tag.slice(0, 80)}`));
  assert.deepEqual(plain, []);
});

test('CA-28 : partie qui bouge sortie, chemin creux', () => {
  for (const [file, way, part] of [
    ['feedback/src/progress-bar/progress-bar.component.css', ':host', '.lc-progress-bar__fill'],
    ['forms/src/file-upload/file-upload.component.css', '.lc-file-upload__bar ', '.lc-file-upload__bar-fill'],
    ['forms/src/message-composer/message-composer.component.css', '.lc-message-composer__progress ', '.lc-message-composer__progress-fill'],
  ]) {
    assert.match(rule(css(file), way), /box-shadow: var\(--lc-sys-relief-control-pressed, none\)/, file);
    assert.match(rule(css(file), part), /box-shadow: var\(--lc-sys-relief-control-raised, none\)/, file);
  }
  const slider = css('forms/src/slider/slider.component.css');
  for (const vendor of ['webkit-slider-thumb', 'moz-range-thumb']) assert.match(rule(slider, `.lc-slider__input::-${vendor}`), /--lc-sys-relief-control-raised, var\(--lc-sys-shadow-1\)/, vendor);
  for (const vendor of ['webkit-slider-runnable-track', 'moz-range-track']) assert.match(rule(slider, `.lc-slider__input::-${vendor}`), /box-shadow: var\(--_hollow-shadow, none\)/, vendor);
});

test('chaque champ lit l’ombre des champs, puis l’enfoncement commun ; son fond s’arrête au bord intérieur, en lecture seule aussi', () => {
  const FIELD = 'var(--lc-input-shadow, var(--lc-sys-relief-pressed, none))', LISTED = 'var(--lc-input-shadow, var(--lc-sys-relief-pressed, 0 0 transparent))';
  const CLIP = 'background-clip: var(--lc-input-background-clip, border-box);';
  const frame = css('forms/src/shared/field-frame.css'), combobox = css('forms/src/combobox/combobox.component.css');
  for (const [name, sheet, base, invalid] of [
    ['lcInput', GLOBAL, '.lc-input {', '.lc-input.lc-input--invalid {'],
    ['cadre commun', frame, ':host {', ':host(.lc-field--invalid) {'],
    ['combobox', combobox, '.lc-combobox__frame {', ':host(.lc-combobox--invalid) .lc-combobox__frame {'],
  ]) {
    assert.ok(rule(sheet, base).includes(`box-shadow: ${FIELD};`), name);
    assert.ok(rule(sheet, base).includes(CLIP), `${name} : fond`);
    assert.ok(rule(sheet, invalid).includes(`, ${LISTED};`), `${name} : erreur`);
  }
  assert.ok(rule(GLOBAL, '.lc-select {').includes(`box-shadow: var(--lc-select-shadow, ${FIELD});`));
  assert.ok(rule(GLOBAL, '.lc-select {').includes(CLIP));
  assert.ok(rule(GLOBAL, '.lc-select:where(:active, :disabled) {').includes(`box-shadow: ${FIELD};`));
  assert.ok(rule(css('forms/src/message-composer/message-composer.component.css'), '.lc-message-composer__box {').includes(CLIP));
  // Le raccourci `background` remettrait le fond sous le bord.
  for (const [sheet, selector] of [[GLOBAL, '.lc-input[readonly] {'], [frame, ':host(.lc-field--readonly) {'], [combobox, ':host(.lc-combobox--readonly) .lc-combobox__frame {'], [frame, ':host(.lc-field--flat) {'], [combobox, ':host(.lc-combobox--flat) .lc-combobox__frame {']]) {
    assert.match(rule(sheet, selector), /background-color: var\(--lc-sys-color-surface-sunken\)/, selector);
  }
});

test('l’en-tête garde son creux, le tiroir reste à plat : l’ombre des champs de la page n’y entre pas', () => {
  assert.match(GLOBAL, /--_page-input-shadow: var\(--lc-input-shadow\);/);
  assert.ok(rule(GLOBAL, ':where(lc-app-shell .lc-shell__header, lc-app-shell .lc-shell__page-bar--top) {').includes('--lc-input-shadow: var(--_t-relief-pressed, var(--_page-input-shadow));'));
  assert.match(rule(css('layout/src/app-shell/app-shell.component.css'), '.lc-shell__nav--drawer {'), /--lc-input-shadow: initial;/);
});
