// Acceptation de T5 (docs/specs/2026-12-effets-et-decor.md) : CA-3, CA-4, CA-15, CA-16, CA-24 (navigateur). Écrite à partir de la spec seule (§ 5.1, 5.2, 5.4, 10), avant le code.
// Thème : « Verre » n'existe qu'en T6 ; ici le thème de test (theme-test.tokens.json) réglé par `overrideCss`. CA-24 (et CA-3, CA-4) seront rejoués avec « Verre » en T6.
// Les valeurs attendues viennent de la spec : flous par famille (CA-3), teinte composée `--lc-sys-material-<teinte>-solid` (CA-4), couches « reflet puis dégradé » (§ 5.3, CA-15).
// La spec ne désigne pas l'élément peint de quelques surfaces (feuille, calendrier, conteneur du tableau de données, panneau de filtre) : chaque entrée liste ses candidats, un seul doit porter la matière.
import { calm } from '../wait.mjs';
import { closeLayer, openLayer } from './t4.mjs';
import { alphaOf, openVerre, overrideCss, press } from './verre.mjs';

export const OVERLAY = '.cdk-overlay-container';
export const CADRE = 'qa-thèmes-effets-et-décor--cadre';
const BLUR = { content: 'blur(18px) saturate(1.5)', chrome: 'blur(12px) saturate(1.2)', layer: 'blur(24px)' };
const FAMILIES = Object.keys(BLUR);

/** Surfaces de l'inventaire (§ 5.1) : `story`/`width` = page de test, `open` = ouverture par interaction (ou absent), `candidates` = éléments dont un seul porte la matière ; `hosts` = hôte `display: contents` (HOSTS de CA-18) : il calcule le flou de sa famille mais n'a pas de boîte, il ne compte pas comme candidat (dans une autre famille, `none` comme les autres). */
export const INVENTORY = [
  { name: 'en-tête du cadre', family: 'chrome', candidates: ['.lc-shell__header'] },
  { name: 'menu latéral', family: 'chrome', candidates: ['.lc-shell__nav'] },
  { name: 'barre de page', family: 'chrome', story: CADRE, candidates: ['.lc-shell__page-bar'] },
  { name: 'volet', family: 'chrome', story: CADRE, candidates: ['.lc-shell__aside'] },
  { name: 'barre du bas', family: 'chrome', story: CADRE, width: 360, candidates: ['.lc-tabbar'] },
  { name: 'carte', family: 'content', candidates: ['[data-qa="card"]'] },
  { name: 'carte KPI', family: 'content', candidates: ['[data-qa="kpi-card"]'] },
  { name: 'carte de choix', family: 'content', candidates: ['[data-qa="choice-card"]'] },
  { name: 'boîte défilante du tableau', family: 'content', candidates: ['[data-qa="table"] .lc-table__scroll'] },
  { name: 'conteneur du tableau de données', family: 'content', candidates: ['[data-qa="data-table"]'] },
  { name: 'journal du fil', family: 'content', candidates: ['.lc-message-thread__log'] },
  { name: 'dialogue', family: 'layer', trigger: '[data-qa="open-dialog"]', layer: `${OVERLAY} lc-dialog`, candidates: [`${OVERLAY} lc-dialog`] },
  { name: 'tiroir', family: 'layer', trigger: '[data-qa="open-drawer"]', layer: `${OVERLAY} lc-dialog`, candidates: [`${OVERLAY} lc-dialog`] },
  { name: 'menu', family: 'layer', trigger: '[data-qa="open-menu"]', layer: `${OVERLAY} .lc-menu-panel`, candidates: [`${OVERLAY} .lc-menu-panel`] },
  { name: 'liste déroulante', family: 'layer', trigger: 'combobox', layer: `${OVERLAY} .lc-combobox-panel`, candidates: [`${OVERLAY} .lc-combobox-panel`] },
  { name: 'boîte de la bulle d\'aide', family: 'layer', trigger: '[data-qa="open-toggletip"]', layer: `${OVERLAY} .lc-toggletip__box`, candidates: [`${OVERLAY} .lc-toggletip__box`] },
  { name: 'calendrier', family: 'layer', trigger: '[data-qa="date-input"] .lc-date-input__button', layer: `${OVERLAY} lc-calendar-panel`, candidates: [`${OVERLAY} lc-calendar-panel`] },
  { name: 'panneau de filtre de colonne', family: 'layer', trigger: '[data-qa="data-table"] .lc-data-table__funnel', layer: 'lc-column-filter', candidates: ['@ancestors-of:lc-column-filter'] },
  { name: 'feuille', family: 'layer', trigger: '[data-qa="open-sheet"]', layer: '[data-qa="sheet"] .lc-sheet__dialog[open]', candidates: ['[data-qa="sheet"] .lc-sheet__dialog'], hosts: ['[data-qa="sheet"]'], close: 'sheet' },
];

/** Valeurs calculées de chaque candidat ; `@ancestors-of:<sel>` = ancêtres de l'élément, du plus proche au plus lointain, jusqu'au conteneur de couches ou au tableau de données. */
export const read = (page, selectors) => page.evaluate((list) => list.flatMap((selector) => {
  const named = /^@ancestors-of:(.+)$/.exec(selector);
  let elements;
  if (named) {
    elements = [];
    for (let el = document.querySelector(named[1])?.parentElement; el && el !== document.body && !el.matches('.cdk-overlay-container, lc-data-table, lc-app-shell'); el = el.parentElement) elements.push(el);
  } else elements = [document.querySelector(selector)].filter(Boolean);
  return elements.map((el) => { const s = getComputedStyle(el); return { selector: `${el.tagName.toLowerCase()}.${(el.className?.baseVal ?? el.className).toString().split(' ')[0]}`, backdrop: s.backdropFilter, color: s.backgroundColor, image: s.backgroundImage }; });
}), selectors);
export const isBlurred = (v) => v !== 'none' && v !== '';

export const close = async (entry, page) => {
  if (entry.close === 'sheet') { await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('.lc-sheet__dialog[open]'), null, { timeout: 5000 }); } else await closeLayer(page, entry.layer);
};
/** Ouvre la surface de l'entrée si elle s'ouvre par interaction, attend le calme. */
export const reveal = async (page, entry) => {
  if (!entry.trigger) return;
  await openLayer(page, entry.trigger, entry.layer);
};

/** Couleur de repli opaque d'une teinte (`-solid`), telle que le navigateur la calcule ; `defined` faux si la variable n'est pas émise. */
export const solidOf = (page, tint) => page.evaluate((name) => {
  const defined = getComputedStyle(document.documentElement).getPropertyValue(name).trim() !== '';
  const probe = document.createElement('div');
  probe.style.backgroundColor = `var(${name})`;
  document.body.append(probe);
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return { defined, value };
}, `--lc-sys-material-${tint}-solid`);
/** Valeur calculée d'une image de fond écrite dans la spec (§ 5.3), lue chez le navigateur lui-même. */
const imageOf = (page, text) => page.evaluate((value) => { const probe = document.createElement('div'); probe.style.backgroundImage = value; document.body.append(probe); const out = getComputedStyle(probe).backgroundImage; probe.remove(); return out; }, text);

/** `{ css }` : feuille d'un autre thème (« Verre », T6, CA-19) ; seuls CA-4 et CA-24 sont rejoués sous ce thème (CA-3 : t6.mjs, qui lit les flous déclarés par le thème), le reste est propre au thème de test. */
export async function t5(browser, check, engine, { css: verre } = {}) {
  const testTheme = verre === undefined;
  const section = async (name, run) => { try { await run(); } catch (error) { check(false, `${name} : le scénario n'a pas pu s'exécuter`, String(error.message).split('\n')[0]); } };
  const opened = async (options) => openVerre(browser, options);

  // CA-3 : un thème par famille ; chaque surface de la famille a son flou exact, celles des autres familles `none`. Préconditions : la famille réglée est floutée (un « none » ne passe pas à vide).
  for (const family of testTheme ? FAMILIES : []) {
    const css = overrideCss({ only: [family] });
    for (const [story, width] of [[undefined, 1280], [CADRE, 1280], [CADRE, 360]]) {
      const entries = INVENTORY.filter((entry) => entry.story === story && (entry.width ?? 1280) === width);
      if (!entries.length) continue;
      await section(`CA-3 ${family} ${story ? `cadre ${width}` : 'page'}`, async () => {
        const { page, close: end } = await opened({ css, story, viewport: { width, height: 900 } });
        try {
          for (const entry of entries) {
            await reveal(page, entry);
            const found = await read(page, entry.candidates);
            const hosts = await read(page, entry.hosts ?? []);
            check(found.length > 0, `CA-3 ${family} : ${entry.name} présent`, 'élément introuvable');
            if (entry.family === family) {
              const blurred = found.filter((f) => f.backdrop === BLUR[family]);
              check(blurred.length === 1, `CA-3 ${family} : ${entry.name} a exactement un élément au flou ${BLUR[family]}`, found.map((f) => `${f.selector} ${f.backdrop}`).join(' ; '));
              check(hosts.every((f) => [BLUR[family], 'none'].includes(f.backdrop)), `CA-3 ${family} : ${entry.name} : l'hôte sans boîte a le flou de la famille ou none`, hosts.map((f) => `${f.selector} ${f.backdrop}`).join(' ; '));
            } else check(found.length > 0 && [...found, ...hosts].every((f) => f.backdrop === 'none'), `CA-3 ${family} : ${entry.name} (famille ${entry.family}) a backdrop-filter none`, [...found, ...hosts].map((f) => `${f.selector} ${f.backdrop}`).join(' ; '));
            if (entry.trigger) await close(entry, page);
          }
        } finally { await end(); }
      });
    }
  }

  // CA-4 : trois familles à alpha 0,3 et floutées.
  const ALPHA = verre ?? overrideCss({ alpha: 0.3 });
  const ALWAYS_FULL = [
    ['champ', '[data-qa="input"]'], ['cadre du champ', '.lc-field'], ['badge', '[data-qa="badge"]'], ['pastille d\'initiales', '.lc-message-thread__avatar'],
    ['piste de l\'interrupteur', '.lc-switch__track'], ['contrôle segmenté', '.lc-segmented-control'], ['repère du contrôle segmenté', '.lc-segmented-control__indicator'],
    ['piste de la barre de progression', '.lc-progress-bar'], ['remplissage de la barre de progression', '.lc-progress-bar__fill'], ['os du squelette', '.lc-skeleton__bone'],
    ['entrée de navigation active', '.lc-nav-list__indicator'],
  ];
  await section('CA-4', async () => {
    const { page, close: end } = await opened({ css: ALPHA });
    try {
      for (const selector of testTheme ? ['.lc-shell__header', '.lc-shell__nav', '[data-qa="card"]'] : ['.lc-shell__header', '.lc-shell__nav']) {
        const [surface] = await read(page, [selector]);
        check(surface && isBlurred(surface.backdrop) && alphaOf(surface.color) < 1, `CA-4 précondition ${selector} : flouté et d'alpha < 1 sous le thème de test`, JSON.stringify(surface));
      }
      for (const [name, selector] of ALWAYS_FULL) await full(page, check, name, selector);
      await press(page, '[data-qa="open-toast"]');
      await page.waitForSelector('.lc-toast', { timeout: 5000 });
      await full(page, check, 'toast', '.lc-toast');
      await page.hover('[data-qa="tooltip-trigger"]');
      await page.waitForSelector('.lc-tooltip__box', { timeout: 5000 });
      await full(page, check, 'infobulle', '.lc-tooltip__box');

      // Éléments collants : fond `-solid` de leur famille (valeur lue chez le navigateur).
      const STICKY = [
        ['en-tête du tableau', '[data-qa="table-states"] thead th', 'content-fill'], ['titre du tableau', '[data-qa="table-states"] .lc-table__caption', 'content-fill'],
        ['cellule collante du tableau', '[data-qa="table-states"] tbody tr:first-child td:first-child', 'content-fill'], ['titre du tableau de données', '.lc-data-table__caption', 'content-fill'],
      ];
      for (const [name, selector, tint] of STICKY) await sticky(page, check, name, selector, tint, !testTheme);
      await openLayer(page, '[data-qa="open-drawer"]', `${OVERLAY} lc-dialog .lc-drawer__header`);
      // Décision 20 : rien ne défile sous l'en-tête et le pied du tiroir : à la teinte de la couche (transparente), pas au fond `-solid`.
      const layerSolid = await solidOf(page, 'layer-fill');
      check(layerSolid.defined, 'CA-4 précondition tiroir : --lc-sys-material-layer-fill-solid est émise (teinte transparente)', 'variable absente');
      for (const [name, selector] of [['en-tête du tiroir', `${OVERLAY} .lc-drawer__header`], ['pied du tiroir', `${OVERLAY} .lc-drawer__actions`]]) {
        const [found] = await read(page, [selector]);
        check(found !== undefined, `CA-4 ${name} : présent`, `${selector} introuvable`);
        if (found) check(alphaOf(found.color) < 1 && found.color !== layerSolid.value, `CA-4 ${name} : à la teinte de la couche (fond d'alpha < 1, pas layer-fill-solid)`, `${found.color} (solid ${layerSolid.value})`);
      }
      await closeLayer(page, `${OVERLAY} lc-dialog`);

      // Focus et bordures de contrôles : alpha 1.
      await page.keyboard.press('Tab');
      await page.focus('[data-qa="input"]');
      const control = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('[data-qa="input"]')); const f = getComputedStyle(document.querySelector('.lc-field')); return { focus: s.outlineColor, style: s.outlineStyle, width: s.outlineWidth, border: s.borderTopColor, field: f.borderTopColor }; });
      check(control.style !== 'none' && parseFloat(control.width) > 0, 'CA-4 précondition : le champ focalisé au clavier a un anneau de focus', JSON.stringify(control));
      check(alphaOf(control.focus) === 1, 'CA-4 : outline-color du focus a un alpha 1', control.focus);
      check(alphaOf(control.border) === 1 && alphaOf(control.field) === 1, 'CA-4 : border-color du champ et de son cadre ont un alpha 1', `${control.border} ${control.field}`);
    } finally { await end(); }
  });
  // Non couvert : « barre collante du fil » (§ 5.1) : lc-message-thread n'a aucun élément `position: sticky` aujourd'hui ; à ajouter à la page de test si T5 en crée un.

  // CA-15 : reflet puis dégradé, par famille ; sans reflet ni dégradé, `none`.
  const EDGE = 'rgba(255, 255, 255, 0.8)';
  const FILL = 'linear-gradient(135deg, rgba(255, 255, 255, 0.4) 0%, rgba(255, 255, 255, 0) 100%)';
  const LINE = (edge) => `linear-gradient(${edge} 0 1px, transparent 1px)`;
  const NONE = FAMILIES.flatMap((f) => [`material.${f}.edge`, `material.${f}.fill-image`]);
  const SETS = [
    { family: 'content', set: { 'material.content.edge': EDGE, 'material.content.fill-image': FILL }, expected: `${LINE(EDGE)}, ${FILL}`, label: 'reflet puis dégradé' },
    { family: 'chrome', set: { 'material.chrome.edge': EDGE, 'material.chrome.fill-image': FILL }, expected: `${LINE(EDGE)}, ${FILL}`, label: 'reflet puis dégradé' },
    { family: 'layer', set: { 'material.layer.edge': EDGE, 'material.layer.fill-image': FILL }, expected: `${LINE(EDGE)}, ${FILL}`, label: 'reflet puis dégradé' },
    { family: 'content', set: { 'material.content.fill-image': FILL }, expected: FILL, label: 'dégradé seul' },
    { family: 'chrome', set: { 'material.chrome.edge': EDGE }, expected: LINE(EDGE), label: 'reflet seul' },
  ];
  // Une ou deux surfaces par famille ; la couche est le menu ouvert.
  const SURFACE = { content: ['[data-qa="card"]', '[data-qa="kpi-card"]'], chrome: ['.lc-shell__header', '.lc-shell__nav'], layer: [`${OVERLAY} .lc-menu-panel`] };
  const images = async (page) => { const found = {}; for (const family of ['content', 'chrome']) found[family] = await read(page, SURFACE[family]); await openLayer(page, '[data-qa="open-menu"]', SURFACE.layer[0]); found.layer = await read(page, SURFACE.layer); return found; };
  if (testTheme) await section('CA-15', async () => {
    for (const { family, set, expected, label } of SETS) {
      const { page, close: end } = await opened({ css: overrideCss({ unset: NONE, set }) });
      try {
        const want = await imageOf(page, expected);
        check(want !== 'none' && want.includes('gradient'), `CA-15 ${family} (${label}) précondition : la valeur attendue est un dégradé`, want);
        const found = await images(page);
        for (const [name, list] of Object.entries(found)) {
          check(list.length > 0, `CA-15 ${family} (${label}) : surfaces ${name} présentes`, 'introuvables');
          for (const f of list) check(f.image === (name === family ? want : 'none'), `CA-15 ${family} (${label}) : ${f.selector} (famille ${name}) a ${name === family ? label : 'background-image none'}`, `${f.image} (attendu ${name === family ? want : 'none'})`);
        }
      } finally { await end(); }
    }
    const { page, close: end } = await opened({ css: overrideCss({ unset: NONE }) });
    try {
      for (const [name, list] of Object.entries(await images(page))) for (const f of list) check(isBlurred(f.backdrop) && f.image === 'none', `CA-15 sans reflet ni dégradé : ${f.selector} (famille ${name}) est flouté et a background-image none`, `${f.backdrop} / ${f.image}`);
    } finally { await end(); }
  });

  // CA-16 : bouton d'action principale, plein seulement.
  const ACTION = 'linear-gradient(135deg, #1d4ed8 0%, #7c3aed 100%)';
  if (testTheme) await section('CA-16', async () => {
    const { page, close: end } = await opened({ css: overrideCss({ set: { 'material.action.fill-image': ACTION } }) });
    try {
      const want = await imageOf(page, ACTION);
      const [primary, outline, flat, secondary, error, neutral] = await read(page, ['[data-qa="button-primary"]', '[data-qa="button-primary-outline"]', '[data-qa="button-primary-flat"]', '[data-qa="button-secondary"]', '[data-qa="button-error"]', '[data-qa="button-neutral"]']);
      check(primary?.image === want, 'CA-16 : le bouton principal plein a le background-image de action.fill-image', `${primary?.image} (attendu ${want})`);
      for (const [name, button] of [['en contour', outline], ['en texte', flat], ['secondaire', secondary], ['d\'erreur', error], ['neutre', neutral]]) check(button?.image === 'none', `CA-16 : le bouton ${name} n'a pas de background-image`, button?.image);
    } finally { await end(); }
  });

  // CA-24 (décision 24) : cellules au repos pleines = `-solid` des contenus, survol et sélection = fond différent du repos par surcouche ; la sélection garde son filet de 2 px.
  await section('CA-24', async () => {
    const { page, close: end } = await opened({ css: verre ?? overrideCss() });
    try {
      const rows = '[data-qa="table-states"] tbody tr';
      const cell = (n) => `${rows}:nth-child(${n}) td:last-child`;
      const rule = (selector) => hasFilet(page, selector);
      await page.mouse.move(2, 2);
      const solid = await solidOf(page, 'content-fill');
      check(solid.defined, 'CA-24 précondition : --lc-sys-material-content-fill-solid est émise', 'variable absente');
      const [surface] = await read(page, ['[data-qa="table-states"] .lc-table__scroll']);
      check(alphaOf(surface.color) < 1 && (!testTheme || isBlurred(surface.backdrop)), `CA-24 précondition : la boîte du tableau est une surface transparente${testTheme ? ' et floutée' : ''}`, JSON.stringify(surface));
      check(!(await rule(`${rows}:nth-child(4)`)), 'CA-24 précondition : une ligne ni survolée ni sélectionnée n\'a pas de filet de 2 px', '');
      const [rest4] = await read(page, [cell(4)]);
      check(alphaOf(rest4.color) === 1 && rest4.color === solid.value, 'CA-24 : une cellule de ligne au repos a un fond d\'alpha 1 égal au -solid des contenus', `${rest4.color} (attendu ${solid.value})`);
      await page.hover(cell(3));
      const [hovered] = await read(page, [cell(3)]);
      check(hovered.color !== rest4.color, 'CA-24 : une cellule de ligne survolée a un fond différent du repos (surcouche)', `${hovered.color} (repos ${rest4.color})`);
      // Cellules collantes (les deux premières colonnes de la table sélectionnable) : fond propre, le survol doit s'y voir (ligne 4 : ni survolée ni cochée).
      for (const n of [1, 2]) {
        const [over] = await read(page, [`${rows}:nth-child(3) td:nth-child(${n})`]);
        const [rest] = await read(page, [`${rows}:nth-child(4) td:nth-child(${n})`]);
        check(over && rest && over.color !== rest.color, `CA-24 : la cellule collante ${n} d'une ligne survolée change de fond`, `${over?.color} (au repos ${rest?.color})`);
      }
      await page.click(`${rows}:nth-child(2) input[type="checkbox"]`, { force: true });
      await page.mouse.move(2, 2);
      await calm(page);
      const [selected] = await read(page, [cell(2)]);
      check(selected.color !== rest4.color, 'CA-24 : une cellule de ligne sélectionnée a un fond différent du repos (surcouche)', `${selected.color} (repos ${rest4.color})`);
      check(await rule(`${rows}:nth-child(2)`), 'CA-24 : la ligne sélectionnée a un filet de 2 px (bordure, contour, ombre interne ou pseudo-élément de la ligne ou de ses cellules)', '');
    } finally { await end(); }
  });

  // Phone, couches : la feuille de filtre de lc-data-table (<dialog> modal posé dans le conteneur flouté du tableau) est floutée.
  if (testTheme) await section('Feuille de filtre de lc-data-table', async () => {
    const { page, close: end } = await opened({ css: overrideCss(), viewport: { width: 360, height: 740 } });
    try {
      const dialog = '[data-qa="data-table"] .lc-sheet__dialog';
      await openLayer(page, '[data-qa="data-table"] .lc-data-table__tools button[aria-haspopup="dialog"]', `${dialog}[open]`);
      const [sheet] = await read(page, [dialog]);
      check(sheet?.backdrop === BLUR.layer, `Feuille de filtre de lc-data-table (téléphone) : floutée ${BLUR.layer}`, sheet?.backdrop);
    } finally { await end(); }
  });

  // O4 (thème par défaut) : survol de lc-data-table inchangé. Valeur mesurée sur bd2593c (avant T5), même page, ligne 1, première cellule, pointeur dessus.
  // Décision 19 : ligne cochée marquée dans tous les thèmes.
  if (testTheme) await section('O4 et décision 19', async () => {
    const { page, close: end } = await opened({ css: '/* thème par défaut : aucune feuille de thème */' });
    try {
      await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'default'));
      await calm(page);
      const cell = '[data-qa="data-table"] tbody tr:first-child td:first-child';
      await page.hover(cell);
      await calm(page);
      const [hovered] = await read(page, [cell]);
      check(hovered?.color === 'rgb(240, 239, 236)', 'O4 : thème par défaut, la cellule d\'une ligne survolée de lc-data-table a la couleur mesurée sur bd2593c', `${hovered?.color} (attendu rgb(240, 239, 236))`);

      const rows = '[data-qa="table-states"] tbody tr';
      await page.click(`${rows}:nth-child(2) input[type="checkbox"]`, { force: true });
      await page.mouse.move(2, 2);
      await calm(page);
      const [checked] = await read(page, [`${rows}:nth-child(2) td:last-child`]);
      const [plain] = await read(page, [`${rows}:nth-child(4) td:last-child`]);
      check(checked && plain && checked.color !== plain.color, 'Décision 19 : thème par défaut, une ligne cochée de lc-table a un fond différent d\'une ligne non cochée', `${checked?.color} (non cochée ${plain?.color})`);
      check(await hasFilet(page, `${rows}:nth-child(2)`), 'Décision 19 : thème par défaut, une ligne cochée de lc-table a un filet de 2 px', '');
      check(!(await hasFilet(page, `${rows}:nth-child(4)`)), 'Décision 19 : thème par défaut, une ligne non cochée n\'a pas de filet de 2 px', '');
      // Non couvert : lc-data-table n'a pas de sélection de lignes (aucune case, aucun `selectable`) ; à ajouter si elle en reçoit une.
    } finally { await end(); }
  });

  // Décisions 19 à 22 (relecture de T5), sous le thème de test (contenus et couches translucides).
  if (testTheme) await section('Survol de lc-data-table sans double teinte', async () => {
    const { page, close: end } = await opened({ css: overrideCss() });
    try {
      const cell = (n) => `[data-qa="data-table"] tbody tr:nth-child(${n}) td:first-child`;
      await page.mouse.move(2, 2);
      await calm(page);
      const [restBefore] = await read(page, [cell(2)]);
      const tint = await page.evaluate(() => { const probe = document.createElement('div'); probe.style.backgroundColor = 'var(--lc-sys-material-content-fill)'; document.body.append(probe); const value = getComputedStyle(probe).backgroundColor; probe.remove(); return value; });
      await page.hover(cell(1));
      await calm(page);
      const [hovered] = await read(page, [cell(1)]);
      const [restAfter] = await read(page, [cell(2)]);
      check(alphaOf(tint) < 1, 'Survol lc-data-table précondition : la teinte du contenu est translucide', tint);
      check(hovered.color !== restBefore.color && hovered.color !== tint, 'Survol lc-data-table (décision 24) : la cellule survolée a un fond différent du repos et de la teinte repeinte', `${hovered.color} (repos ${restBefore.color}, teinte ${tint})`);
      check(restAfter.color === restBefore.color, 'Survol lc-data-table : la ligne au repos est inchangée', `${restBefore.color} -> ${restAfter.color}`);
    } finally { await end(); }
  });

  if (testTheme) await section('Feuille : poignée et pied sans double teinte', async () => {
    const { page, close: end } = await opened({ css: overrideCss(), viewport: { width: 360, height: 740 } });
    try {
      await openLayer(page, '[data-qa="open-sheet"]', '[data-qa="sheet"] .lc-sheet__dialog[open]');
      for (const name of ['drag', 'footer']) {
        const [part] = await read(page, [`[data-qa="sheet"] .lc-sheet__${name}`]);
        check(part !== undefined, `Feuille : .lc-sheet__${name} présent`, 'introuvable');
        if (part) check(alphaOf(part.color) === 0 && part.image === 'none', `Feuille : .lc-sheet__${name} sans fond propre sous matière (la feuille porte la teinte)`, `${part.color} / ${part.image}`);
      }
    } finally { await end(); }
  });

  if (testTheme) await section('Ligne cochée en RTL', async () => {
    const { page, close: end } = await opened({ css: overrideCss() });
    try {
      const row = '[data-qa="table-states"] tbody tr:nth-child(2)';
      await page.click(`${row} input[type="checkbox"]`, { force: true });
      await page.mouse.move(2, 2);
      for (const [dir, want] of [['ltr', 'left'], ['rtl', 'right']]) {
        await page.evaluate((value) => document.documentElement.setAttribute('dir', value), dir);
        await calm(page);
        const sides = await filetSides(page, row);
        check(sides.length > 0 && sides.every((side) => side === want), `Ligne cochée en ${dir} : le filet de 2 px est du côté ${want}`, sides.join(', ') || 'aucun filet');
      }
    } finally { await end(); }
  });

  if (testTheme) await section('Bouton principal sous dégradé : états visibles', async () => {
    const { page, close: end } = await opened({ css: overrideCss({ set: { 'material.action.fill-image': ACTION } }) });
    try {
      const rest = (await read(page, ['[data-qa="button-primary"]']))[0].image;
      await page.hover('[data-qa="button-primary"]');
      await calm(page);
      const hover = (await read(page, ['[data-qa="button-primary"]']))[0].image;
      check(hover !== rest && hover.includes('gradient'), 'Bouton principal sous dégradé : le survol change le background-image', `${hover} (repos ${rest})`);
      await page.mouse.down();
      const active = (await read(page, ['[data-qa="button-primary"]']))[0].image;
      await page.mouse.move(2, 2);
      await page.mouse.up();
      check(active !== rest && active.includes('gradient'), 'Bouton principal sous dégradé : l\'appui change le background-image', `${active} (repos ${rest})`);
      await page.click('[data-qa="button-primary-toggle"]');
      await page.mouse.move(2, 2);
      await calm(page);
      check(await page.getAttribute('[data-qa="button-primary-toggle"]', 'aria-pressed') === 'true', 'Bouton principal sous dégradé précondition : aria-pressed="true"', '');
      const pressed = (await read(page, ['[data-qa="button-primary-toggle"]']))[0].image;
      check(pressed !== rest && pressed.includes('gradient'), 'Bouton principal sous dégradé : l\'état pressé (aria-pressed) change le background-image', `${pressed} (repos ${rest})`);
    } finally { await end(); }
  });
  void engine;
}

/** Côtés (left/right) des filets de 2 px de la ligne et de ses cellules : bordure, ombre interne, pseudo-élément de 2 px de large. */
const filetSides = (page, selector) => page.evaluate((s) => {
  const row = document.querySelector(s);
  const sides = [];
  for (const el of [row, ...row.cells]) for (const pseudo of [null, '::before', '::after']) {
    const style = getComputedStyle(el, pseudo);
    if (pseudo && style.content === 'none') continue;
    for (const side of ['left', 'right']) if (style.getPropertyValue(`border-${side}-width`) === '2px' && style.getPropertyValue(`border-${side}-style`) !== 'none') sides.push(side);
    for (const m of style.boxShadow.matchAll(/inset\s+(-?[\d.]+)px\s+0px\s+0px\s+0px|(-?[\d.]+)px\s+0px\s+0px\s+0px\s+inset/g)) { const x = parseFloat(m[1] ?? m[2]); if (Math.abs(x) === 2) sides.push(x > 0 ? 'left' : 'right'); }
    if (pseudo && style.width === '2px') sides.push(parseFloat(style.left) < parseFloat(style.right) ? 'left' : 'right');
  }
  return sides;
}, selector);

/** Filet de 2 px sur la ligne ou ses cellules (bordure, contour, ombre interne, pseudo-élément). */
const hasFilet = (page, selector) => page.evaluate((s) => {
  const row = document.querySelector(s);
  const has = (style) => ['top', 'right', 'bottom', 'left'].some((side) => style.getPropertyValue(`border-${side}-width`) === '2px' && style.getPropertyValue(`border-${side}-style`) !== 'none')
    || (style.outlineWidth === '2px' && style.outlineStyle !== 'none') || /(^|[^\d.])2px/.test(style.boxShadow) || style.getPropertyValue('width') === '2px' || style.getPropertyValue('height') === '2px';
  return [row, ...row.cells].some((el) => [null, '::before', '::after'].some((pseudo) => (pseudo && getComputedStyle(el, pseudo).content === 'none' ? false : has(getComputedStyle(el, pseudo)))));
}, selector);

/** Élément « toujours plein » : fond d'alpha 1, pas de flou. */
async function full(page, check, name, selector) {
  const [found] = await read(page, [selector]);
  check(found !== undefined, `CA-4 ${name} : présent`, `${selector} introuvable`);
  if (!found) return;
  check(alphaOf(found.color) === 1, `CA-4 ${name} (${selector}) : fond d'alpha 1`, found.color);
  check(found.backdrop === 'none', `CA-4 ${name} (${selector}) : backdrop-filter none`, found.backdrop);
}

/** Élément collant : fond égal à `-solid` de sa teinte (précondition : la variable existe, la teinte est transparente). */
async function sticky(page, check, name, selector, tint, lenient = false) {
  const solid = await solidOf(page, tint);
  const [found] = await read(page, [selector]);
  check(found !== undefined, `CA-4 ${name} : présent`, `${selector} introuvable`);
  if (!found) return;
  // Sous « Verre » (lenient), une teinte de contenu peut être pleine : pas de `-solid` émis, le fond collant est alors la teinte pleine elle-même.
  if (lenient && !solid.defined) { check(alphaOf(found.color) === 1, `CA-4 ${name} : teinte pleine (aucun -solid émis), fond d'alpha 1`, found.color); return; }
  check(solid.defined, `CA-4 précondition ${name} : --lc-sys-material-${tint}-solid est émise (teinte transparente)`, 'variable absente');
  check(found.color === solid.value, `CA-4 ${name} : fond égal à --lc-sys-material-${tint}-solid`, `${found.color} (attendu ${solid.value})`);
}
