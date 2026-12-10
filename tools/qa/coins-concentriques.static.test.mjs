// T12 (docs/specs/2026-12-effets-et-decor.md, DESIGN.md « Coins concentriques ») : rayon intérieur = rayon extérieur − marge, rayon borné pour une boîte qui grandit, zone sûre comptée une fois par la barre d'onglets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const read = (p) => strip(readFileSync(`packages/angular/${p}`, 'utf8'));
const composer = read('forms/src/message-composer/message-composer.component.css');
const thread = read('feedback/src/message-thread/message-thread.component.css');
const tabbar = read('layout/src/app-shell/app-tabbar.component.css');
const global = read('styles/ui-angular.css');

test('boîte de saisie : rayon borné à la moitié de la hauteur d\'une ligne, même formule dans le pied flottant', () => {
  const half = /calc\(var\(--lc-sys-control-height-md\) \/ 2 \+ var\(--lc-sys-space-1\) \+ var\(--lc-message-composer-border-width, var\(--lc-sys-border-width-thin\)\)\)/;
  assert.match(composer, /border-radius: min\(var\(--lc-message-composer-radius, var\(--lc-sys-radius-lg\)\), calc\(/);
  assert.match(composer, half);
  assert.match(thread, /border-radius: calc\(min\(var\(--lc-message-composer-radius, var\(--lc-sys-radius-lg\)\), /);
  assert.match(thread, half);
});

test('barre d\'onglets : pastille concentrique (rayon de la barre − cadre − marge, jamais négatif), jeton de forçage conservé', () => {
  assert.match(tabbar, /--_radius: var\(--lc-tabbar-radius, var\(--lc-sys-radius-lg\)\);/);
  assert.match(tabbar, /--_indicator-radius: var\(--lc-tabbar-indicator-radius, max\(0px, calc\(var\(--_radius\) - var\(--lc-sys-border-width-thin\) - var\(--lc-sys-space-1\)\)\)\);/);
  assert.match(tabbar, /border-radius: var\(--_radius\);/);
});

test('barre d\'onglets : un seul écart réglable (offset) et une seule zone sûre (moins le recouvrement), même valeur pour la barre, la sortie et la réserve de la page', () => {
  const safe = 'max\\(0px, calc\\(env\\(safe-area-inset-bottom\\) - var\\(--lc-tabbar-safe-area-overlap, 0px\\)\\)\\)';
  assert.match(tabbar, /--_offset: var\(--lc-tabbar-offset, var\(--lc-sys-space-default\)\);/);
  assert.match(tabbar, new RegExp(`--_safe: ${safe};`));
  assert.match(tabbar, /inset-block-end: calc\(var\(--_offset\) \+ var\(--_safe\)\);/);
  assert.match(tabbar, /translate: 0 calc\(var\(--lc-tabbar-height\) \+ var\(--_offset\) \+ var\(--_safe\)\);/);
  assert.match(global, new RegExp(`--lc-shell-tabbar-space: calc\\(var\\(--lc-tabbar-height\\) \\+ var\\(--lc-tabbar-offset, var\\(--lc-sys-space-default\\)\\) \\+ ${safe}\\);`));
  assert.equal((tabbar.match(/safe-area-inset-bottom/g) ?? []).length, 1, 'une seule lecture de la zone sûre dans la barre');
});

// T12 (décisions du 2026-12-10) : défauts de coins trouvés à l'audit de la maquette.
const choiceCard = read('forms/src/choice-card/choice-card.component.css');
const navArrow = read('navigation/src/nav-list/nav-arrow.component.css');
const menuItem = read('navigation/src/menu/menu-item.component.css');

test('carte de choix : l\'hôte, qui porte la matière (reflet, flou), prend le rayon de la carte', () => {
  const host = choiceCard.match(/:host \{[^}]*\}/)[0];
  assert.match(host, /border-radius: var\(--lc-choice-card-radius, var\(--lc-sys-radius-md\)\);/);
});

test('flèche des sous-rubriques : fond rentré de la largeur d\'une marge (bordure transparente), donc concentrique avec la rubrique', () => {
  assert.match(navArrow, /border: var\(--lc-sys-space-1\) solid transparent;/);
  assert.match(navArrow, /background-clip: padding-box;/);
  assert.match(navArrow, /border-radius: var\(--lc-nav-item-radius, var\(--lc-sys-radius-md\)\);/);
});

test('bulle de message : coin de queue sur la dernière bulle d\'un groupe, rayon réglable, défaut = rayon des bulles', () => {
  assert.match(thread, /--_tail: var\(--lc-message-thread-bubble-radius-tail, var\(--_radius\)\);/);
  assert.match(thread, /\.lc-message-thread__message:not\(:has\(\+ \.lc-message-thread__message\)\) \.lc-message-thread__bubble \{\s*border-end-start-radius: var\(--_tail\);/);
  assert.match(thread, /\.lc-message-thread__group--mine \.lc-message-thread__message:not\(:has\(\+ \.lc-message-thread__message\)\) \.lc-message-thread__bubble \{\s*border-end-start-radius: var\(--_radius\);\s*border-end-end-radius: var\(--_tail\);/);
});

test('menu : rayon du panneau et de ses éléments réglables, rendu inchangé par défaut', () => {
  assert.match(global, /\.lc-menu-panel \{[^}]*border-radius: var\(--lc-menu-radius, var\(--lc-sys-radius-md\)\);/);
  assert.match(menuItem, /border-radius: var\(--lc-menu-item-radius, var\(--lc-sys-radius-sm\)\);/);
});

test('sous-rubrique du panneau flottant : même rayon réglable que les éléments de menu (concentrique avec le panneau)', () => {
  assert.match(global, /\.lc-nav-sub-item \{[^}]*border-radius: var\(--lc-menu-item-radius, var\(--lc-sys-radius-sm\)\);/);
});
