// Calage horizontal de `lc-table` et `lc-tree-table` sous 600 px (spec 2026-12-corrections-audit-j1e, O8) : CA-15 (à 412 px, scrollLeft vaut 0 à l'ouverture, sans réglage du jeton
// `--lc-table-sticky-start-size` dans la story), CA-16 (après un défilement calé, le bord gauche de l'en-tête calé est au bord droit de la 1re colonne, à 1 px près, que celle-ci soit
// plus large ou plus étroite), CA-17 (rejeu avec `reducedMotion: 'reduce'`). Remplace `table-snap.spec.ts`, qui lisait le texte du CSS.
//   node tools/qa/table-snap-browser.mjs        Storybook statique (STORYBOOK_DIR ou dist/storybook) ; BASE=http://… pour un Storybook déjà lancé
// Stories : data-table--groups-and-totals, data-tree-table--small-screen, data-table--external-sorting. La largeur de la 1re colonne est imposée par une feuille ajoutée à la page (cas « plus large », « plus étroite »).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const SOURCES = ['table', 'tree-table'].map((n) => readFileSync(path.join(root, 'packages/angular/data/src/stories', `${n}.stories.ts`), 'utf8')); // le composant peut poser le jeton sur son hôte ; la story, jamais
const STORIES = ['data-table--groups-and-totals', 'data-tree-table--small-screen', 'data-table--external-sorting'];

async function open(id, reducedMotion) {
  const context = await browser.newContext({ viewport: { width: 412, height: 800 }, reducedMotion });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`);
  await page.waitForSelector('.lc-table__scroll thead th', { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  return { context, page, errors };
}
/** Attend que scrollLeft ne bouge plus pendant 10 images (le calage a fini) puis le rend. */
const settle = (page) => page.evaluate(async () => {
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const s = document.querySelector('.lc-table__scroll');
  let last = s.scrollLeft, same = 0;
  for (let i = 0; i < 300 && same < 10; i += 1) { await frame(); same = s.scrollLeft === last ? same + 1 : 0; last = s.scrollLeft; }
  return s.scrollLeft;
});

for (const reducedMotion of ['no-preference', 'reduce']) {
  const mode = reducedMotion === 'reduce' ? ' (mouvement réduit)' : '';
  for (const id of STORIES) {
    // CA-15 : ouverture sur la 1re colonne, sans réglage du jeton dans la story.
    {
      const { context, page, errors } = await open(id, reducedMotion);
      const left = await settle(page);
      const strays = await page.evaluate(() => [...document.querySelectorAll('[style*="--lc-table-sticky-start-size"]')].filter((e) => !['LC-TABLE', 'LC-TREE-TABLE'].includes(e.tagName)).length);
      const inSource = SOURCES.filter((src) => src.includes('--lc-table-sticky-start-size')).length;
      check(left === 0, `CA-15 [J1e] ${id}${mode} : scrollLeft vaut 0 à l'ouverture, à 412 px`, `scrollLeft = ${left}`);
      check(strays === 0 && inSource === 0, `CA-15 [J1e] ${id}${mode} : la story ne règle pas --lc-table-sticky-start-size (ni source, ni autre élément que l'hôte du tableau)`, `${strays} élément(s) hors hôte, ${inSource} fichier(s) de stories`);
      check(errors.length === 0, `CA-15 [J1e] ${id}${mode} : sans erreur de page`, errors.join(' ; '));
      await context.close();
    }
    // CA-16 : défilement calé, 1re colonne plus large puis plus étroite que le jeton (ici absent : repli), l'en-tête calé touche la 1re colonne sans passer dessous.
    for (const [label, width] of [['plus large', '11rem'], ['plus étroite', '5rem']]) {
      const { context, page } = await open(id, reducedMotion);
      await page.addStyleTag({ content: `.lc-table__scroll tr > :first-child { inline-size: ${width} !important; min-inline-size: ${width} !important; max-inline-size: ${width} !important; }` });
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
      await page.evaluate(() => { document.querySelector('.lc-table__scroll').scrollLeft = 0; });
      await settle(page);
      // On s'arrête un peu après le début de la 3e colonne : le calage doit ramener son bord gauche contre la 1re colonne.
      await page.evaluate(() => {
        const s = document.querySelector('.lc-table__scroll');
        const heads = [...s.querySelectorAll('thead th')], box = s.getBoundingClientRect();
        const firstRight = heads[0].getBoundingClientRect().right - box.left;
        s.scrollTo({ left: heads[2].getBoundingClientRect().left - box.left + s.scrollLeft - firstRight + 10, behavior: 'instant' });
      });
      const left = await settle(page);
      const r = await page.evaluate(() => {
        const heads = [...document.querySelectorAll('.lc-table__scroll thead th')].map((th) => th.getBoundingClientRect());
        const edge = heads[0].right;
        const visible = heads.slice(1).filter((h) => h.right > edge + 1);
        return { edge, first: visible[0]?.left, covered: visible.filter((h) => h.left < edge - 1).length };
      });
      check(left > 0, `CA-16 [J1e] ${id}${mode}, 1re colonne ${label} : le défilement a eu lieu`, `scrollLeft = ${left}`);
      check(r.first !== undefined && Math.abs(r.first - r.edge) <= 1 && r.covered === 0, `CA-16 [J1e] ${id}${mode}, 1re colonne ${label} : l'en-tête calé est au bord droit de la 1re colonne (± 1 px), aucun en-tête recouvert`, `bord de la 1re colonne = ${r.edge}, en-tête calé = ${r.first}, recouverts = ${r.covered}`);
      await context.close();
    }
  }
}

await browser.close();
server.close();
process.exit(failures > 0 ? 1 : 0);
