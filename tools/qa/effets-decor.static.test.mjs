// docs/specs/2026-12-effets-et-decor.md, partie statique de T4 : CA-7 (bloc forced-colors de la feuille globale), CA-18 (flou posé à un seul endroit, listes de familles, liste de report), CA-25 (ancêtres du cadre).
// Écrit à partir de la spec seule (§ 5.1, § 5.3, § 10 CA-18 et sa reformulation par `architect`, § 13) : aucune forme de la règle partagée n'est supposée au-delà de
// `backdrop-filter: var(--lc-sys-material-<famille>-backdrop)` posé dans une règle dont le sélecteur liste les classes de la famille et `[data-lc-material="<famille>"]`.
// T5 : CA-21 (aucune transition ni animation sur backdrop-filter ni sur background-image d'une surface de famille), en bas de ce fichier.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { test } from 'node:test';
import { MATERIAL_REPORT } from '../../packages/tokens/theme/material.js';

const root = resolve(import.meta.dirname, '../..');
const angular = join(root, 'packages/angular');
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const all = readdirSync(angular, { recursive: true }).filter((f) => !/node_modules|(^|\/)dist\//.test(f)).map((f) => join(angular, f));
const production = (f) => !/\.(spec|test|stories|qa\.stories)\.ts$/.test(f) && !/\/stories\//.test(f);
const css = all.filter((f) => f.endsWith('.css'));
const ts = all.filter((f) => f.endsWith('.ts') && production(f));
const read = (f) => strip(readFileSync(f, 'utf8'));
const UI = join(angular, 'styles/ui-angular.css');
const ui = read(UI);
const rel = (f) => relative(root, f);

/** Sélecteur de chaque règle qui pose `backdrop-filter: var(--lc-sys-material-<famille>-backdrop…)`, par famille. */
const familyLists = () => {
  const lists = { chrome: '', content: '', layer: '' };
  for (const m of ui.matchAll(/([^{}]+)\{[^{}]*?backdrop-filter:\s*var\(--lc-sys-material-(chrome|content|layer)-backdrop/g)) lists[m[2]] += `${m[1]},`;
  return lists;
};
const classesOf = (list) => [...new Set([...list.matchAll(/\.(lc-[\w-]+)/g)].map((m) => m[1]))];
const mention = (text, name) => new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(text);

test('CA-18 : backdrop-filter n\'apparaît que dans styles/ui-angular.css (feuilles des composants et de styles/)', () => {
  const elsewhere = [...css, ...ts].filter((f) => f !== UI && /backdrop-filter/.test(read(f))).map(rel);
  assert.deepEqual(elsewhere, [], 'backdrop-filter hors de ui-angular.css');
  assert.match(ui, /backdrop-filter:\s*var\(--lc-sys-material-/, 'la règle partagée de ui-angular.css ne pose pas backdrop-filter par var(--lc-sys-material-<famille>-backdrop)');
});

test('CA-18 : les trois familles ont une liste dans ui-angular.css, désignée par ses classes et par son attribut data-lc-material', () => {
  const lists = familyLists();
  for (const [family, list] of Object.entries(lists)) {
    assert.ok(classesOf(list).length > 0, `famille ${family} : aucune classe listée`);
    assert.ok(list.includes(`[data-lc-material="${family}"]`), `famille ${family} : [data-lc-material="${family}"] absent de sa liste`);
    for (const other of Object.keys(lists).filter((o) => o !== family)) assert.ok(!list.includes(`[data-lc-material="${other}"]`), `famille ${family} : liste l'attribut de ${other}`);
  }
});

test('CA-18 : chaque classe des listes de familles existe dans un composant', () => {
  const sources = ts.filter((f) => f !== UI).map(read);
  for (const [family, list] of Object.entries(familyLists())) {
    assert.ok(classesOf(list).length > 0, `famille ${family} : aucune classe listée`);
    for (const name of classesOf(list)) assert.ok(sources.some((s) => mention(s, name)), `${family} : la classe ${name} n'existe dans aucun composant`);
  }
});

// Surfaces de l'inventaire (§ 5.1). Hôtes : désignés par leur classe stable dans la liste de leur famille. Éléments intérieurs : par `data-lc-material="<famille>"` posé dans le gabarit du composant
// (§ 5.1 point 3) ; une classe de la liste de la famille est aussi admise (le cadre de lc-app-shell a des classes stables), jamais la liste d'une autre famille.
// Posés en T5 par `data-lc-material` : l'hôte de lc-data-table (famille content, test dédié ci-dessous), `.lc-data-table__menu` (layer) et `.lc-sheet__dialog` (layer), listés ci-dessous.
// Non listés (sans classe stable connue) : panneau de filtre de colonne, tiroir (même hôte que le dialogue).
const HOSTS = { chrome: ['lc-app-tabbar'], content: ['lc-card', 'lc-kpi-card', 'lc-choice-card'], layer: ['lc-dialog', 'lc-sheet', 'lc-calendar'] };
const INNER = [
  ['lc-shell__header', 'chrome', 'layout/src/app-shell/app-shell.component.ts'],
  ['lc-shell__nav', 'chrome', 'layout/src/app-shell/app-shell.component.ts'],
  ['lc-shell__aside', 'chrome', 'layout/src/app-shell/app-shell.component.ts'],
  ['lc-shell__page-bar', 'chrome', 'layout/src/app-shell/app-shell.component.ts'],
  ['lc-table__scroll', 'content', 'data/src/table/table.component.ts'],
  ['lc-message-thread__log', 'content', 'feedback/src/message-thread/message-thread.component.ts'],
  ['lc-menu-panel', 'layer', 'navigation/src/menu/menu.component.ts'],
  ['lc-combobox-panel', 'layer', 'forms/src/combobox/combobox.component.ts'],
  ['lc-toggletip__box', 'layer', 'overlay/src/toggletip/toggletip.component.ts'],
  ['lc-data-table__menu', 'layer', 'data/src/data-table/data-table.component.html'],
  ['lc-sheet__dialog', 'layer', 'overlay/src/sheet/sheet.component.ts'],
];

test('CA-18 : l\'hôte de lc-data-table porte data-lc-material="content"', () => {
  assert.match(read(join(angular, 'data/src/data-table/data-table.component.ts')), /host:\s*\{[^}]*'data-lc-material':\s*'content'/s);
});

test('CA-18 : le panneau de lcPopover porte sa matière sur son hôte (hors INNER : son gabarit n\'a pas d\'élément)', () => {
  assert.match(read(join(angular, 'navigation/src/popover/popover-panel.component.ts')), /host:\s*\{[^}]*class:\s*'lc-menu-panel lc-popover-panel',\s*'data-lc-material':\s*'layer'/s);
});

test('CA-18 : chaque hôte de l\'inventaire est dans la liste de sa famille', () => {
  const lists = familyLists();
  for (const [family, names] of Object.entries(HOSTS)) for (const name of names) assert.ok(classesOf(lists[family]).includes(name), `${name} absent de la liste ${family}`);
});

test('CA-18 : chaque élément intérieur de l\'inventaire porte data-lc-material de sa famille (ou est dans la liste de sa famille)', () => {
  const lists = familyLists();
  for (const [name, family, file] of INNER) {
    const tag = [...read(join(angular, file)).matchAll(/<[a-z][^<>]*?>/gs)].map((m) => m[0]).find((t) => new RegExp(`class="[^"]*(?<![\\w-])${name}(?![\\w-])`).test(t));
    assert.ok(tag, `${file} : aucun élément de classe ${name}`);
    const attribute = /(?<!attr\.)data-lc-material="([\w-]+)"/.exec(tag)?.[1];
    // Liaison (fil sans cadre, décision 27) : la famille de l'inventaire est l'une des valeurs de l'expression.
    const bound = /\[attr\.data-lc-material\]="([^"]+)"/.exec(tag)?.[1];
    if (bound) assert.ok(bound.includes(`'${family}'`), `${name} : [attr.data-lc-material]="${bound}", attendu "${family}" parmi les valeurs`);
    else if (attribute) assert.equal(attribute, family, `${name} : data-lc-material="${attribute}", attendu "${family}"`);
    else assert.ok(classesOf(lists[family]).includes(name), `${name} : ni data-lc-material="${family}" dans ${file}, ni dans la liste ${family} de ui-angular.css`);
  }
});

// Reformulation de `architect` (§ 13) : la liste de report du cœur (`MATERIAL_REPORT`) correspond aux listes de ui-angular.css et aux feuilles des composants ;
// une surface sans jeton de fond lit var(--lc-<jeton-application>, var(--lc-sys-material-<teinte>, var(--lc-sys-color-…))).
const REPORT = {
  'shell.header-background': ['lc-shell__header', 'chrome'],
  'shell.nav-background': ['lc-shell__nav', 'chrome'],
  'card.background': ['lc-card', 'content'],
  'kpi-card.background': ['lc-kpi-card', 'content'],
  'message-composer.background': ['lc-message-composer__box', 'content'],
  'calendar.background': ['lc-calendar', 'layer'],
};

test('CA-18 : la liste de report du cœur est celle des surfaces de ui-angular.css qui lisent un jeton de composant', () => {
  assert.deepEqual(MATERIAL_REPORT.map(([token]) => token).sort(), Object.keys(REPORT).sort(), 'jeton de report ajouté ou retiré sans mise à jour de ce test et des listes de ui-angular.css');
  const lists = familyLists();
  for (const [token, tint] of MATERIAL_REPORT) {
    const [name, family] = REPORT[token];
    assert.ok(tint.startsWith(`${family}-`), `${token} : teinte ${tint} d'une autre famille que ${family}`);
    assert.ok(classesOf(lists[family]).includes(name), `${token} : ${name} absent de la liste ${family}`);
    const variable = `--lc-${token.replace('.', '-')}`;
    assert.ok([...css, ...ts].some((f) => new RegExp(`var\\(${variable}[,)]`).test(read(f))), `${token} : aucune feuille ne lit var(${variable})`);
  }
});

test('CA-18 : les surfaces du cadre sans jeton de report lisent la teinte de leur famille avec repli sur sys.color', () => {
  const bar = /var\(--lc-sys-material-chrome-bar-fill\s*,/;
  const shell = read(join(angular, 'layout/src/app-shell/app-shell.component.css'));
  const aside = /\.lc-shell__aside\s*\{[^}]*\}/.exec(shell)?.[0] ?? '';
  assert.match(aside, bar, '.lc-shell__aside ne lit pas var(--lc-sys-material-chrome-bar-fill, …)');
  assert.match(read(join(angular, 'layout/src/app-shell/app-tabbar.component.css')), bar, 'lc-app-tabbar ne lit pas var(--lc-sys-material-chrome-bar-fill, …)');
});

test('CA-7 : la feuille globale a un bloc @media (forced-colors: active) qui retire flou et dégradé et pose fond plein et bordure', () => {
  const blocks = [...ui.matchAll(/@media \(forced-colors: active\)\s*\{/g)].map((m) => {
    let depth = 1;
    let i = m.index + m[0].length;
    for (; i < ui.length && depth > 0; i++) depth += ui[i] === '{' ? 1 : ui[i] === '}' ? -1 : 0;
    return ui.slice(m.index, i);
  });
  const block = blocks.find((b) => /backdrop-filter:\s*none/.test(b));
  assert.ok(block, 'aucun bloc @media (forced-colors: active) ne pose backdrop-filter: none');
  assert.match(block, /background-image:\s*none/, 'le bloc forced-colors ne pose pas background-image: none');
  assert.match(block, /background-color:\s*Canvas/, 'le bloc forced-colors ne pose pas background-color: Canvas');
  assert.match(block, /border:\s*(?:1px|var\(--lc-sys-border-width-thin\)) solid/, 'le bloc forced-colors ne pose pas border: 1px solid …');
  assert.ok(classesOf(block).includes('lc-app-shell') || /lc-app-shell/.test(block), 'le bloc forced-colors ne vise pas lc-app-shell (couche de décor)');
});

test('CA-25 : aucune feuille de lc-app-shell ne pose filter, mask, clip-path, mix-blend-mode ou backdrop-filter (ancêtres du cadre et du contenu)', () => {
  for (const file of ['layout/src/app-shell/app-shell.component.css', 'layout/src/page-transitions/page-transitions.css'].map((f) => join(angular, f)).filter((f) => css.includes(f))) {
    assert.doesNotMatch(read(file), /(?<![\w-])(filter|mask|mask-image|clip-path|mix-blend-mode)\s*:/, `${rel(file)} : propriété qui coupe le flou`);
  }
});

// CA-21 : ni `transition` ni `animation` sur le flou ou l'image de fond des surfaces de famille. Trois lectures des feuilles du kit (composants et styles/) et du code des composants :
// 1. une `transition` / `transition-property` qui nomme backdrop-filter ou background-image, où que ce soit ; `all` ou le raccourci `background` dans une règle qui désigne une surface de famille ;
// 2. un `@keyframes` dont le corps pose backdrop-filter ou background-image ; 3. du code d'animation (Web Animations) qui nomme backdropFilter ou backgroundImage.
const rulesOf = (text) => [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));
const transitions = (body) => [...body.matchAll(/(?<![\w-])transition(?:-property)?\s*:\s*([^;]+)/g)].map((m) => m[1]);
const keyframes = (text) => [...text.matchAll(/@(?:-webkit-)?keyframes\s+([\w-]+)\s*\{/g)].map((m) => {
  let depth = 1;
  let i = m.index + m[0].length;
  for (; i < text.length && depth > 0; i++) depth += text[i] === '{' ? 1 : text[i] === '}' ? -1 : 0;
  return { name: m[1], body: text.slice(m.index, i) };
});

test('CA-21 : aucune transition sur backdrop-filter ni background-image ; ni `all` ni `background` sur une surface de famille', () => {
  const lists = familyLists();
  const surface = new RegExp(`(?<![\\w-])(${[...new Set(Object.values(lists).flatMap(classesOf))].join('|')})(?![\\w-])|data-lc-material`);
  const bad = [];
  for (const file of [...css, ...ts]) {
    for (const { selector, body } of rulesOf(read(file))) {
      for (const value of transitions(body)) {
        if (/backdrop-filter|background-image/.test(value)) bad.push(`${rel(file)} : ${selector} : transition ${value}`);
        else if (surface.test(selector) && /(^|[\s,])(all|background)(?=[\s,]|$)/.test(value)) bad.push(`${rel(file)} : ${selector} : transition ${value} (touche l'image de fond d'une surface de famille)`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('CA-21 : aucun @keyframes ne pose backdrop-filter ni background-image, aucune animation du code ne les nomme', () => {
  const bad = [];
  for (const file of css) for (const { name, body } of keyframes(read(file))) if (/backdrop-filter|background-image/.test(body)) bad.push(`${rel(file)} : @keyframes ${name}`);
  for (const file of ts) if (/backdropFilter|backgroundImage|backdrop-filter|background-image/.test(read(file).replace(/\bstyleUrl\b/g, ''))) bad.push(`${rel(file)} : nomme backdrop-filter ou background-image`);
  assert.deepEqual(bad, []);
});
