// Acceptation de T6 (docs/specs/2026-12-effets-et-decor.md) : CA-6, CA-8, CA-20, et les rejeux avec le thème « Verre » : CA-3 (flous déclarés), CA-23, CA-26 ; CA-19 = CA-3 et CA-6 sous « Verre » sombre.
// CA-4, CA-24 (t5.mjs), CA-5, CA-7, CA-25 (t4.mjs) sont rejoués sous « Verre » par effets-decor-browser.mjs (paramètre `css`).
// Écrit à partir de la spec seule. Les valeurs attendues viennent de la source des thèmes (le .tokens.json, jamais la feuille construite) et de la spec (§ 5.3, replis).
// Sans fichier « Verre » (packages/tokens/test-fixtures/, noms dans verre.mjs), chaque section « Verre » écrit un KO « Verre … absent : <chemin> » ; le thème de test (theme-test.tokens.json) tourne quand même.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { calm } from '../wait.mjs';
import { axeRun } from './../axe.mjs';
import { CADRE, INVENTORY, close as closeEntry, isBlurred, read, reveal, solidOf } from './t5.mjs';
import { THEME_FILE, VARIANTS, alphaOf, findDecorLayers, openVerre, overrideCss, verreSheet, verreSource } from './verre.mjs';
import { SURFACES, PROPS } from './surfaces.mjs';

const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const GROUPS = [[undefined, 1280], [CADRE, 1280], [CADRE, 360]];
const entriesOf = ([story, width]) => INVENTORY.filter((e) => e.story === story && (e.width ?? 1280) === width);
const EDGE = 'rgba(255, 255, 255, 0.8)';
const FILL = 'linear-gradient(135deg, rgba(255, 255, 255, 0.4) 0%, rgba(255, 255, 255, 0) 100%)';

/** Thèmes rejoués : le thème de test, puis « Verre » clair et sombre (`css` et `sys` sont lus à l'usage : un fichier absent lève une erreur qui nomme son chemin). */
const THEMES = [
  { label: 'thème de test', css: (options) => overrideCss(options), sys: () => JSON.parse(readFileSync(THEME_FILE, 'utf8')).sys },
  ...VARIANTS.map((v) => ({ label: `Verre ${v}`, verre: v, css: () => verreSheet(v), sys: () => verreSource(v) })),
];

// --- Source du thème : teinte, transparence, flou déclarés.
const tintOf = (e) => (e.family === 'chrome' ? (['en-tête du cadre', 'barre de page'].includes(e.name) ? 'chrome-header-fill' : 'chrome-bar-fill') : `${e.family}-fill`);
const tokenOf = (sys, tint) => { const [family, ...rest] = tint.split('-'); return sys.material?.[family]?.[rest.join('-')]?.$value; };
/** Alpha d'une couleur écrite dans la source (rgba, #rrggbbaa, #rgba) ; 1 pour tout le reste (opaque ou alias). */
const sourceAlpha = (value) => {
  const rgba = /^rgba?\(([^)]*)\)$/.exec(String(value).trim());
  if (rgba) { const parts = rgba[1].split(/[\s,/]+/).filter(Boolean); return parts.length === 4 ? Number(parts[3].replace('%', '')) / (parts[3].endsWith('%') ? 100 : 1) : 1; }
  const hex = /^#([0-9a-f]{8}|[0-9a-f]{4})$/i.exec(String(value).trim());
  if (hex) return parseInt(hex[1].length === 8 ? hex[1].slice(6) : hex[1][3] + hex[1][3], 16) / 255;
  return 1;
};
const translucent = (sys, tint) => { const v = tokenOf(sys, tint); return v !== undefined && sourceAlpha(v) < 1; };

/** Section : une erreur (fichier « Verre » absent, page qui ne se charge pas) devient un KO nommé, sans arrêter les autres. */
const guard = (check) => async (name, run) => { try { await run(); } catch (error) { check(false, `${name} : le scénario n'a pas pu s'exécuter`, String(error.message).split('\n')[0]); } };

/** Relevé des surfaces d'un groupe (couches ouvertes une à une) : par nom, candidats et hôtes avec flou, fond et image. `layers: false` saute celles qui s'ouvrent. */
async function measure(page, entries, layers = true) {
  const out = {};
  for (const e of entries) {
    if (e.trigger && !layers) continue;
    await reveal(page, e);
    out[e.name] = { cands: await read(page, e.candidates), hosts: await read(page, e.hosts ?? []) };
    if (e.trigger) await closeEntry(e, page);
  }
  return out;
}
const same = (a, b) => a.length === b.length && a.every((x, i) => x.backdrop === b[i].backdrop && x.color === b[i].color && x.image === b[i].image);

/**
 * Preuve « état plein » d'une surface (CA-6, CA-8, CA-26) : teinte transparente (lue dans la source) : plus aucun flou ni image de fond, un candidat porte le fond `-solid` ;
 * teinte opaque ou famille non réglée : surface inchangée. `before` et `after` : relevés de `measure`.
 */
function verify(check, label, sys, entries, before, after, solids, { vacuous = true, blur = true } = {}) {
  for (const e of entries) {
    const b = before?.[e.name];
    const a = after[e.name];
    check(a?.cands.length > 0, `${label} : ${e.name} présent`, 'introuvable');
    if (!a?.cands.length) continue;
    if (!translucent(sys, tintOf(e))) { if (b) check(same(a.cands, b.cands), `${label} : ${e.name} (teinte opaque ou non réglée) inchangé`, JSON.stringify([b.cands, a.cands])); continue; }
    // Le fond de la teinte n'est pas toujours sur l'élément mesuré (carte de choix, boîte défilante du tableau : fond transparent au repos, la teinte est peinte ailleurs) : `-solid` n'est exigé que d'un porteur trouvé (0 < alpha < 1) au repos.
    const carrier = b?.cands.some((c) => alphaOf(c.color) > 0 && alphaOf(c.color) < 1) ?? true;
    if (vacuous && b) check(carrier || b.cands.some((c) => isBlurred(c.backdrop)), `${label} précondition : ${e.name} avait un flou ou un fond translucide avant`, JSON.stringify(b.cands));
    const solid = solids[tintOf(e)];
    check(solid?.defined, `${label} précondition : --lc-sys-material-${tintOf(e)}-solid est émise`, 'variable absente');
    check([...a.cands, ...a.hosts].every((c) => (!blur || c.backdrop === 'none') && c.image === 'none'), `${label} : ${e.name} sans ${blur ? 'backdrop-filter ni ' : ''}background-image`, a.cands.map((c) => `${c.selector} ${c.backdrop} / ${c.image}`).join(' ; '));
    if (carrier) check(a.cands.some((c) => c.color === solid?.value), `${label} : ${e.name} a le fond --lc-sys-material-${tintOf(e)}-solid`, `${a.cands.map((c) => c.color).join(' ; ')} (attendu ${solid?.value})`);
  }
}
const solidsOf = async (page, entries) => Object.fromEntries(await Promise.all([...new Set(entries.map(tintOf))].map(async (t) => [t, await solidOf(page, t)])));
const decorStyle = (page, layers) => page.evaluate((ls) => ls.map(({ path, pseudo }) => getComputedStyle(document.querySelector(path), pseudo).backgroundImage), layers);

/** Conditions de CA-6 et CA-26 : `query` vérifie que l'émulation a pris ; `decor` : le décor reste (vrai) ou disparaît (faux). */
const CDP_NAME = 'prefers-reduced-transparency';
const CONDITIONS = {
  'prefers-reduced-transparency: reduce': {
    ca: 'CA-6', decor: true, chromiumOnly: true, query: '(prefers-reduced-transparency: reduce)',
    set: async (page, on) => { const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setEmulatedMedia', { media: '', features: [{ name: CDP_NAME, value: on ? 'reduce' : 'no-preference' }] }); },
  },
  'contrast: more': { ca: 'CA-6', decor: true, query: '(prefers-contrast: more)', set: (page, on) => page.emulateMedia({ contrast: on ? 'more' : 'no-preference' }) },
  'media: print': { ca: 'CA-6', decor: false, query: 'print', set: (page, on) => page.emulateMedia({ media: on ? 'print' : null }) },
  'data-lc-surfaces="solid"': {
    ca: 'CA-26', decor: true, query: null,
    set: (page, on) => page.evaluate((v) => (v ? document.documentElement.setAttribute('data-lc-surfaces', 'solid') : document.documentElement.removeAttribute('data-lc-surfaces')), on),
  },
};

/** Une condition sur chaque page de test (une page par condition : l'émulation CDP et celle de Playwright s'écrasent), pour un thème : CA-6 / CA-26, rejeu CA-19 sous « Verre » sombre. */
async function conditionRun(browser, check, engine, theme, name, condition) {
  const id = `${condition.ca}${theme.verre === 'sombre' ? ' (CA-19)' : ''}`;
  if (condition.chromiumOnly && engine !== 'chromium') { console.log(`non lancé ${id} ${theme.label} : ${name} n'est émulé que sous Chromium (protocole DevTools)`); return; }
  const sys = theme.sys();
  const css = theme.css();
  const decor = sys.decor?.['background-image']?.$value;
  for (const group of GROUPS) {
    const entries = entriesOf(group);
    const label = `${id} ${theme.label}, ${name}, ${group[0] ? `cadre ${group[1]}` : 'page'}`;
    const { page, close } = await openVerre(browser, { css, story: group[0], viewport: { width: group[1], height: 900 } });
    try {
      const before = await measure(page, entries);
      const layersBefore = group[0] === undefined && decor ? (await findDecorLayers(page, decor)).found : [];
      await condition.set(page, true);
      if (condition.query) check(await page.evaluate((q) => matchMedia(q).matches, condition.query), `${label} précondition : l'émulation a pris (${condition.query})`, 'matchMedia faux');
      await calm(page);
      const after = await measure(page, entries);
      verify(check, label, sys, entries, before, after, await solidsOf(page, entries));
      if (group[0] === undefined && decor) {
        check(layersBefore.length > 0, `${label} précondition : la couche de décor existe avant`, 'aucune couche');
        const styles = await decorStyle(page, layersBefore);
        const want = condition.decor;
        check(layersBefore.length > 0 && styles.every((s) => (want ? s !== 'none' : s === 'none')), `${label} : la couche de décor de lc-app-shell ${want ? 'garde son background-image' : 'vaut none'}`, styles.join(' ; '));
      }
      await condition.set(page, false);
      await calm(page);
      const back = await measure(page, entries, false);
      for (const e of entries.filter((x) => !x.trigger && translucent(sys, tintOf(x)))) check(same(back[e.name].cands, before[e.name].cands), `${label} : condition retirée, ${e.name} retrouve son flou et ses fonds`, JSON.stringify([before[e.name].cands, back[e.name].cands]));
    } finally { await close(); }
  }
}

export async function t6(browser, check, engine) {
  const section = guard(check);

  // CA-6, CA-26 : trois conditions du système, puis l'attribut de l'application ; thème de test, « Verre » clair, « Verre » sombre (CA-19).
  for (const theme of THEMES) for (const [name, condition] of Object.entries(CONDITIONS)) await section(`${condition.ca} ${theme.label} ${name}`, () => conditionRun(browser, check, engine, theme, name, condition));

  // CA-6, fin : une famille opaque est inchangée, et une barre de page `transparent` aussi (cas d'une application : `.lc-shell__page-bar:not(.lc-shell__page-bar--top) { --lc-shell-header-background: transparent; }`).
  const TRANSPARENT_BAR = '\n.lc-shell__page-bar:not(.lc-shell__page-bar--top) { --lc-shell-header-background: transparent; }\n';
  for (const [name, condition] of Object.entries(CONDITIONS).filter(([, c]) => c.ca === 'CA-6')) {
    if (condition.chromiumOnly && engine !== 'chromium') continue;
    await section(`CA-6 famille opaque et barre de page transparente, ${name}`, async () => {
      const read1 = (page, selector) => read(page, [selector]).then(([f]) => f);
      const opaque = await openVerre(browser, { css: overrideCss({ only: ['content'] }) }); // chrome et layer non réglés : surfaces opaques
      try {
        const surfaces = ['.lc-shell__header', '.lc-shell__nav', '.lc-menu-panel'];
        await reveal(opaque.page, INVENTORY.find((e) => e.name === 'menu'));
        const before = await Promise.all(surfaces.map((s) => read1(opaque.page, s === '.lc-menu-panel' ? `.cdk-overlay-container ${s}` : s)));
        await condition.set(opaque.page, true);
        const after = await Promise.all(surfaces.map((s) => read1(opaque.page, s === '.lc-menu-panel' ? `.cdk-overlay-container ${s}` : s)));
        surfaces.forEach((s, i) => check(before[i] && alphaOf(before[i].color) === 1 && same([after[i]], [before[i]]), `CA-6 ${name} : ${s} (famille opaque) inchangé, fond d'alpha 1, backdrop-filter none`, JSON.stringify([before[i], after[i]])));
      } finally { await opaque.close(); }
      const bar = await openVerre(browser, { css: `${overrideCss()}${TRANSPARENT_BAR}`, story: CADRE });
      try {
        const [b] = await read(bar.page, ['.lc-shell__page-bar']);
        check(b && alphaOf(b.color) === 0 && b.backdrop !== undefined, 'CA-6 précondition : la barre de page transparente (--lc-shell-header-background: transparent) est transparente', JSON.stringify(b));
        await condition.set(bar.page, true);
        const [a] = await read(bar.page, ['.lc-shell__page-bar']);
        check(a && a.color === b?.color, `CA-6 ${name} : la barre de page transparente reste transparente`, `${b?.color} -> ${a?.color}`);
      } finally { await bar.close(); }
    });
  }

  // CA-26, fin : sans thème de matière, l'attribut ne change aucune valeur calculée.
  await section('CA-26 sans matière', async () => {
    const { page, close } = await openVerre(browser, { css: '/* aucun thème de matière */' });
    try {
      const snap = () => page.evaluate(({ surfaces, props }) => Object.fromEntries(Object.entries(surfaces).map(([n, s]) => [n, props.map((p) => getComputedStyle(document.querySelector(s)).getPropertyValue(p)).join(' | ')])), { surfaces: SURFACES, props: [...PROPS, 'color', 'border-top-color'] });
      const without = await snap();
      await CONDITIONS['data-lc-surfaces="solid"'].set(page, true);
      const withAttr = await snap();
      const changed = Object.keys(without).filter((n) => without[n] !== withAttr[n]);
      check(Object.keys(without).length > 20 && changed.length === 0, 'CA-26 : sans thème de matière, data-lc-surfaces="solid" ne change aucune valeur calculée', changed.slice(0, 5).join(', '));
    } finally { await close(); }
  });

  // CA-8 : repli sans flou. La feuille d'un thème transparent avec reflet et dégradé, `@supports not (backdrop-filter: blur(1px))` inversée par substitution de texte.
  const NOT = '@supports not (backdrop-filter: blur(1px))';
  const testWithImages = () => overrideCss({ set: { 'material.content.edge': EDGE, 'material.content.fill-image': FILL, 'material.chrome.fill-image': FILL, 'material.layer.fill-image': FILL } });
  for (const theme of THEMES) {
    await section(`CA-8 ${theme.label}`, async () => {
      const sys = theme.sys();
      const css = theme.verre ? theme.css() : testWithImages();
      const inverted = css.replace(NOT, '@supports (backdrop-filter: blur(1px))');
      check(css.includes(NOT) && inverted !== css, `CA-8 ${theme.label} précondition : la feuille contient « ${NOT} » (substitution faite)`, 'condition absente de la feuille');
      for (const group of GROUPS) {
        const entries = entriesOf(group);
        const label = `CA-8 ${theme.label}, ${group[0] ? `cadre ${group[1]}` : 'page'}`;
        const options = { story: group[0], viewport: { width: group[1], height: 900 } };
        const a = await openVerre(browser, { css, ...options });
        const b = await openVerre(browser, { css: inverted, ...options });
        try {
          const before = await measure(a.page, entries);
          const after = await measure(b.page, entries);
          // Précondition globale : le thème pose bien un reflet ou un dégradé quelque part (sinon « image none » passerait à vide).
          check(Object.values(before).some((m) => m.cands.some((c) => c.image !== 'none')), `${label} précondition : sans inversion, une surface a un background-image (reflet ou dégradé)`, 'aucune image de fond');
          verify(check, label, sys, entries, before, after, await solidsOf(b.page, entries), { blur: false }); // la spec ne dit rien du flou sous ce repli
        } finally { await a.close(); await b.close(); }
      }
    });
  }

  // CA-3 sous « Verre » : chaque surface d'une famille a le flou que la source du thème déclare pour elle (« none » si elle n'en déclare pas) ; les familles ne peuvent plus s'exclure, « autres familles none » de CA-3 ne s'applique pas ici.
  for (const theme of THEMES.filter((t) => t.verre)) {
    await section(`CA-3 ${theme.label}`, async () => {
      const sys = theme.sys();
      const declared = Object.fromEntries(['chrome', 'content', 'layer'].map((f) => [f, sys.material?.[f]?.backdrop?.$value ?? 'none']));
      check(Object.values(declared).some((v) => v !== 'none'), `CA-3 ${theme.label} précondition : la source déclare au moins un flou`, JSON.stringify(declared));
      for (const group of GROUPS) {
        const { page, close } = await openVerre(browser, { css: theme.css(), story: group[0], viewport: { width: group[1], height: 900 } });
        try {
          for (const e of entriesOf(group)) {
            await reveal(page, e);
            const found = await read(page, e.candidates);
            const hosts = await read(page, e.hosts ?? []);
            const want = declared[e.family];
            const label = `CA-3 ${theme.label} (CA-19 si sombre) : ${e.name}`;
            check(found.length > 0, `${label} présent`, 'introuvable');
            if (want === 'none') check(found.every((f) => f.backdrop === 'none'), `${label} : pas de flou déclaré, backdrop-filter none`, found.map((f) => f.backdrop).join(' ; '));
            else {
              check(found.filter((f) => f.backdrop === want).length === 1, `${label} : exactement un élément au flou ${want} de sa famille ${e.family}`, found.map((f) => `${f.selector} ${f.backdrop}`).join(' ; '));
              check(hosts.every((f) => [want, 'none'].includes(f.backdrop)), `${label} : l'hôte sans boîte a le flou de la famille ou none`, hosts.map((f) => f.backdrop).join(' ; '));
            }
            if (e.trigger) await closeEntry(e, page);
          }
        } finally { await close(); }
      }
    });

    // CA-23 : zone de contenu transparente et décor réglé, thème « Verre » tel que construit.
    await section(`CA-23 ${theme.label}`, async () => {
      const decor = theme.sys().decor?.['background-image']?.$value;
      const { page, close } = await openVerre(browser, { css: theme.css() });
      try {
        const main = await page.evaluate(() => getComputedStyle(document.querySelector('.lc-shell__main')).backgroundColor);
        check(alphaOf(main) === 0, `CA-23 ${theme.label} : .lc-shell__main a un fond d'alpha 0 (shell.content-background transparent)`, main);
        check(decor !== undefined && (await findDecorLayers(page, decor)).found.length > 0, `CA-23 ${theme.label} : la couche de décor a son background-image réglé`, decor === undefined ? 'sys.decor.background-image absent de la source' : 'aucune couche trouvée');
      } finally { await close(); }
    });
  }

  // CA-20 : la page de test, sans erreur console ni violation axe, en témoin, « Verre » clair et sombre (« incomplete » toléré : on ne demande que `violations`).
  const WITNESS = { label: 'témoin', css: () => '/* thème par défaut : aucune feuille de thème */' };
  for (const theme of [WITNESS, ...THEMES.filter((t) => t.verre)]) {
    await section(`CA-20 ${theme.label}`, async () => {
      const errors = [];
      const { page, close } = await openVerre(browser, {
        css: theme.css(),
        onPage: (p) => { p.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); }); p.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`)); },
      });
      try {
        await page.evaluate(axeSource);
        const violations = await axeRun(page, { resultTypes: ['violations'] });
        check(errors.length === 0, `CA-20 ${theme.label} : aucune erreur console ni exception sur la page de test`, errors.slice(0, 3).join(' ; '));
        check(violations.length === 0, `CA-20 ${theme.label} : aucune violation axe sur la page de test`, JSON.stringify(violations));
      } finally { await close(); }
    });
  }
}
