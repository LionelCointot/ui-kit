// `lc-data-table` sous 768 px, au clavier (spec 2026-12-corrections-audit-j1e, O5) : CA-10 (la tabulation ne tombe que sur des contrôles visibles, les en-têtes gardent leur nom accessible),
// CA-11 (Entrée, Espace et Flèche bas sur chaque élément focalisable du tableau n'ouvrent aucun menu de filtre), CA-17 (rejeu avec `reducedMotion: 'reduce'`), CA-20 (légende sans décompte tant que la source n'a rien émis).
//   node tools/qa/data-table-narrow-browser.mjs        Storybook statique (STORYBOOK_DIR ou dist/storybook) ; BASE=http://… pour un Storybook déjà lancé
// Story : Data/Data table, `data-data-table--phone`, à 390 px. Si la tabulation de WebKit sous Playwright n'atteint pas les contrôles, ces critères restent sous Chromium seulement (écrit au §13 de la spec).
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
const MENU = '.lc-data-table__menu';

/** Ce que Tab atteint : chaque élément focalisé dans `lc-data-table` est repéré par `data-qa-tab`, avec sa boîte et ses ancêtres inertes ou masqués. */
const TAB_STOP = () => {
  const el = document.activeElement;
  if (!el || !el.closest('lc-data-table')) return null;
  const index = document.querySelectorAll('[data-qa-tab]').length;
  el.setAttribute('data-qa-tab', String(index));
  const box = el.getBoundingClientRect(), style = getComputedStyle(el);
  // Une boîte de 1 px ou moins : celle du contrôle, ou celle d'un ancêtre qui rogne ce qu'il contient (overflow, clip-path).
  const clipsTo1px = (n) => { const r = n.getBoundingClientRect(), s = getComputedStyle(n); return (r.width <= 1 || r.height <= 1) && (s.overflow !== 'visible' || s.clipPath !== 'none'); };
  let squeezed = false;
  for (let n = el.parentElement; n && n.tagName !== 'LC-DATA-TABLE'; n = n.parentElement) squeezed ||= clipsTo1px(n);
  return { index, tag: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}`, name: (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30), tiny: box.width <= 1 || box.height <= 1 || squeezed, hidden: style.display === 'none' || style.visibility === 'hidden', inert: !!el.closest('[inert]'), ariaHidden: !!el.closest('[aria-hidden="true"]') };
};

for (const reducedMotion of ['no-preference', 'reduce']) {
  const mode = reducedMotion === 'reduce' ? ' (mouvement réduit)' : '';
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/iframe.html?id=data-data-table--phone&viewMode=story`);
  await page.waitForSelector('lc-data-table tbody tr', { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);

  // CA-10 : on tabule jusqu'à sortir du composant (ou 80 fois) ; chaque arrêt dans le tableau doit être un contrôle visible.
  const stops = [];
  await page.evaluate(() => document.body.focus());
  let inside = false;
  for (let i = 0; i < 80; i += 1) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(TAB_STOP);
    if (stop) { inside = true; stops.push(stop); } else if (inside) break;
  }
  check(stops.length >= 2, `CA-10 [J1e]${mode} : la tabulation atteint des contrôles du tableau (témoin)`, `${stops.length} arrêt(s)`);
  const bad = stops.filter((s) => s.tiny || s.hidden || s.inert || s.ariaHidden);
  check(bad.length === 0, `CA-10 [J1e]${mode} : aucun arrêt de tabulation n'est de 1 px ou moins, masqué, inerte ou sous un aria-hidden`, JSON.stringify(bad.map((s) => `${s.tag} « ${s.name} »`)));
  const heads = await page.evaluate(() => [...document.querySelectorAll('lc-data-table thead th:not(.lc-data-table__card-only)')].length);
  const named = (await page.locator('lc-data-table').ariaSnapshot()).match(/columnheader "[^"]+"/g) ?? [];
  check(heads > 0 && named.length >= heads, `CA-10 [J1e]${mode} : chaque columnheader garde son nom accessible`, `${named.length} en-tête(s) nommé(s) pour ${heads} colonne(s)`);

  // CA-11 : sur chaque élément qui a reçu le focus, Entrée, Espace et Flèche bas n'ouvrent aucun menu de filtre.
  for (const stop of stops) {
    for (const key of ['Enter', 'Space', 'ArrowDown']) {
      await page.evaluate(([i, menu]) => {
        window.__menuSeen = !!document.querySelector(menu); // vu à tout moment, même refermé aussitôt par le passage en cartes
        window.__watch?.disconnect();
        window.__watch = new MutationObserver(() => { if (document.querySelector(menu)) window.__menuSeen = true; });
        window.__watch.observe(document.body, { childList: true, subtree: true });
        document.querySelector(`[data-qa-tab="${i}"]`)?.focus();
      }, [stop.index, MENU]);
      await page.keyboard.press(key);
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
      const opened = await page.evaluate(() => window.__menuSeen);
      check(!opened, `CA-11 [J1e]${mode} : ${key === 'Space' ? 'Espace' : key === 'Enter' ? 'Entrée' : 'Flèche bas'} sur ${stop.tag} « ${stop.name} » n'ouvre aucun menu de filtre`, 'un menu de filtre est ouvert');
      if (opened) await page.keyboard.press('Escape');
    }
  }
  // CA-20 : source serveur lente (ServerSource, 0,9 s) : avant la première réponse la légende n'a que le titre, ensuite elle a son décompte.
  await page.goto(`${base}/iframe.html?id=data-data-table--server-source&viewMode=story`);
  await page.waitForSelector('lc-data-table caption', { state: 'attached', timeout: 20000 });
  const early = await page.evaluate(() => ({ skeleton: document.querySelectorAll('lc-data-table lc-skeleton').length, caption: document.querySelector('lc-data-table caption')?.textContent?.trim(), live: [...document.querySelectorAll('[aria-live], [role="status"]')].map((n) => n.textContent.trim()).filter(Boolean).join(' | ') }));
  check(early.skeleton > 0, `CA-20 [J1e]${mode} : la source est encore retenue à la lecture, squelette affiché (témoin)`, 'aucun squelette');
  check(early.caption === 'File des demandes', `CA-20 [J1e]${mode} : source retenue, la légende n'a que le titre, sans décompte`, `« ${early.caption} »`);
  check(!/\d|aucun/i.test(early.live), `CA-20 [J1e]${mode} : source retenue, aucune zone aria-live n'annonce de décompte`, `« ${early.live} »`);
  await page.waitForFunction(() => !document.querySelector('lc-data-table lc-skeleton') && document.querySelector('lc-data-table tbody tr'), null, { timeout: 20000 });
  const late = await page.evaluate(() => document.querySelector('lc-data-table caption')?.textContent?.trim() ?? '');
  check(/^File des demandes : \d+ /.test(late), `CA-20 [J1e]${mode} : avec les premières lignes la légende a son décompte`, `« ${late} »`);
  check(errors.length === 0, `CA-10 [J1e]${mode} : sans erreur de page`, errors.join(' ; '));
  await context.close();
}

await browser.close();
server.close();
process.exit(failures > 0 ? 1 : 0);
