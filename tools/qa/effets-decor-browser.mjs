// Non-régression « avant » de docs/specs/2026-12-effets-et-decor.md (T0) : CA-1 (variables calculées), CA-2 (flou et fonds de la page de test), CA-22 (zone qui redéfinit les surfaces).
// Compare à packages/tokens/test-fixtures/snapshots/ (pris à 4362f6f par tools/qa/effets-decor/snapshot-avant.mjs) ; doit passer sur le kit sans réglage de matière.
//   node tools/qa/effets-decor-browser.mjs [--browser webkit]   Storybook statique (STORYBOOK_DIR ou dist/storybook) ; QA_CHROMIUM=<exécutable> si Playwright ne trouve pas le sien
// T4 (effets-decor/t4.mjs) : CA-5, CA-7, CA-14, CA-23, CA-25 sous un thème de test (effets-decor/theme-test.tokens.json), tant que « Verre » (T6) n'existe pas.
// T5 (effets-decor/t5.mjs) : CA-3, CA-4, CA-15, CA-16, CA-24 sous le thème de test ; rejoués avec « Verre » en T6 (CA-19).
// T8 (effets-decor/t8.mjs) : CA-27 à CA-30. Page de test : story QA/Thèmes/Effets et décor (id dans effets-decor/surfaces.mjs). Les suites de CA-3 et suivants s'ajouteront ici.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { engine, launch } from './launch.mjs';
import { computedVariables, launchOptions, snapshots, THEMES } from './effets-decor/lib.mjs';
import { measurePage } from './effets-decor/page.mjs';
import { SURFACES } from './effets-decor/surfaces.mjs';
import { t4 } from './effets-decor/t4.mjs';
import { t5 } from './effets-decor/t5.mjs';
import { t6 } from './effets-decor/t6.mjs';
import { t8 } from './effets-decor/t8.mjs';
import { VARIANTS, verreSheet, verreSource } from './effets-decor/verre.mjs';

const snap = (file) => JSON.parse(readFileSync(path.join(snapshots, file), 'utf8'));
let failures = 0;
/** Écarts voulus depuis l'instantané de 4362f6f, valeur attendue maintenant (undefined : variable retirée) : grille d'espacement (docs/specs/2026-12-grille-d-espacement.md : space-3, -5, -10 retirés, valeurs recalées) et coins concentriques (tabbar.indicator-radius retiré). Tout autre écart reste un KO. */
const DECIDED = {
  '--lc-button-padding-inline-lg': '24px', '--lc-button-padding-inline-sm': '8px', '--lc-calendar-padding': '16px', '--lc-message-thread-bubble-gap': '8px', '--lc-message-thread-bubble-padding-inline': '16px',
  '--lc-ref-space-10': undefined, '--lc-ref-space-3': undefined, '--lc-ref-space-5': undefined, '--lc-sys-space-10': undefined, '--lc-sys-space-3': undefined, '--lc-sys-space-5': undefined, '--lc-tabbar-indicator-radius': undefined,
  // Spec 2026-12-defilement-du-texte : vitesse du texte coupé alignée sur sys.text-scroll.speed (40 px/s).
  '--lc-truncate-speed': '40',
  // Essai accepté, docs/mouvement-2026-12-31/ : volet à 280 et 200 ms.
  '--lc-drawer-enter-duration': '280ms', '--lc-drawer-exit-duration': '200ms',
  // Spec 2027-01-mouvement-des-pages : rubrique immédiate, fondu réservé au mouvement réduit.
  '--lc-page-enter-duration': undefined, '--lc-page-enter-easing': undefined, '--lc-page-enter-offset': undefined, '--lc-page-exit-duration': undefined, '--lc-page-exit-offset': undefined,
};
/** Revue d'aspect du 2027-01-01 (A7) : rouge d'erreur des thèmes clairs un cran plus foncé, lisible sur `surface-sunken` ; les thèmes sombres gardent le leur. */
const DARKER_ERROR = { '#d03b3b': '#a82c2c' };
const expected = (n, v) => (n in DECIDED ? DECIDED[n] : ['--lc-sys-color-error', '--lc-input-border-invalid'].includes(n) ? (DARKER_ERROR[v] ?? v) : v);
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

const browser = await launch(engine === 'chromium' ? launchOptions : {});
try {
  const before = snap('variables.json');
  for (const theme of THEMES) {
    const now = await computedVariables(browser, theme);
    const changed = Object.entries(before[theme.name]).filter(([n, v]) => now[n] !== expected(n, v)).map(([n, v]) => `${n} : ${v} -> ${now[n]}`);
    check(Object.keys(before[theme.name]).length > 500 && changed.length === 0, `CA-1 ${theme.name} : chaque variable --lc-* de l'instantané a la même valeur calculée`, changed.slice(0, 5).join(' ; '));
    const added = Object.keys(now).filter((n) => /^--lc-sys-(material|decor)-/.test(n));
    check(added.length === 0, `CA-1 ${theme.name} : aucune variable --lc-sys-material-* ni --lc-sys-decor-*`, added.slice(0, 5).join(' '));
  }

  const page = snap('page.json');
  const now = await measurePage(browser);
  for (const name of Object.keys(SURFACES)) {
    const e = now[name];
    check(e !== null, `CA-2 ${name} : présent sur la page de test`, 'élément introuvable');
    if (!e) continue;
    check(e['backdrop-filter'] === 'none', `CA-2 ${name} : backdrop-filter calculé vaut none`, e['backdrop-filter']);
    // Chromium n'expose pas le préfixe : valeur vide, seule valeur de l'instantané ; une valeur lue ailleurs doit valoir none.
    check(e['-webkit-backdrop-filter'] === page[name]['-webkit-backdrop-filter'] && ['none', ''].includes(e['-webkit-backdrop-filter']), `CA-2 ${name} : -webkit-backdrop-filter calculé vaut none (vide sous Chromium)`, e['-webkit-backdrop-filter']);
    check(e['background-image'] === page[name]['background-image'], `CA-2 ${name} : background-image calculé égal à l'instantané`, `${e['background-image']} (instantané ${page[name]['background-image']})`);
  }
  for (const name of ['zone-menu-panel', 'zone-dialog']) {
    check(now[name]?.['background-color'] === 'rgb(10, 20, 30)' && page[name]['background-color'] === 'rgb(10, 20, 30)', `CA-22 ${name} : background-color rgb(10, 20, 30), comme à 4362f6f`, now[name]?.['background-color']);
  }
  await t4(browser, check, engine); // CA-5, CA-7, CA-14, CA-23, CA-25 (T4)
  await t5(browser, check, engine); // CA-3, CA-4, CA-15, CA-16, CA-24 (T5) ; CA-21 : effets-decor.static.test.mjs
  // T6 : CA-6, CA-8, CA-20, CA-3/23/26 sous « Verre » (t6.mjs) ; CA-5, CA-7, CA-25 (t4) et CA-4, CA-24 (t5) rejoués sous « Verre » clair et sombre (CA-19).
  await t6(browser, check, engine);
  await t8(browser, check, engine); // CA-27 à CA-30 (T8, décisions 25 et 26) : rayons, pied du fil, cartes en verre, jetons de contour, de barre de page et d'en-tête
  for (const variant of VARIANTS) {
    const tagged = (ok, label, detail) => check(ok, `Verre ${variant} : ${label}`, detail);
    try {
      const css = verreSheet(variant);
      await t4(browser, tagged, engine, { css, decor: verreSource(variant).decor['background-image'].$value });
      await t5(browser, tagged, engine, { css });
    } catch (error) { check(false, `Verre ${variant} : rejeu de CA-4, CA-5, CA-7, CA-24, CA-25 impossible`, String(error.message).split('\n')[0]); }
  }
} finally { await browser.close(); }
console.log(failures ? `${failures} échec(s)` : 'tout est vert');
process.exit(failures > 0 ? 1 : 0);
