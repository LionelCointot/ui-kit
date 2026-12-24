// `lc-data-table` sous 768 px, au clavier (spec 2026-12-corrections-audit-j1e, O5) : CA-10 (la tabulation ne tombe que sur des contrôles visibles, les en-têtes gardent leur nom accessible),
// CA-11 (Entrée, Espace et Flèche bas sur chaque élément focalisable du tableau n'ouvrent aucun menu de filtre), CA-17 (rejeu avec `reducedMotion: 'reduce'`), CA-20 (légende sans décompte tant que la source n'a rien émis).
// Pastille de filtre à la souris, à 1 440 px : sur son texte, la teinte couvre toute la pastille ; sur la croix, la croix seule.
//   node tools/qa/data-table-narrow-browser.mjs        Storybook statique (STORYBOOK_DIR ou dist/storybook) ; BASE=http://… pour un Storybook déjà lancé
// Zone de clic des entonnoirs, à 1 440 et 768 px : 44 px de haut (moins ce que couvre la première ligne), sans voler le clic du libellé triable, de la première ligne ni de la cellule voisine.
// Story : Data/Data table, `data-data-table--phone`, à 390 px. Si la tabulation de WebKit sous Playwright n'atteint pas les contrôles, ces critères restent sous Chromium seulement (écrit au §13 de la spec).
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';
import { calm } from './wait.mjs';
import { fromDtcg, renderThemeCss } from '../../packages/tokens/theme/index.js';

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

// Entonnoirs : la zone de clic dépasse l'icône de 24 px sans prendre le clic de ses voisins, libellé triable passé à la ligne compris (cas forcé ici : première ligne longue, dernier mot court).
for (const width of [1440, 768]) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${base}/iframe.html?id=data-data-table--playground&viewMode=story`);
  await page.waitForSelector('lc-data-table .lc-data-table__funnel', { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  const zones = await page.evaluate(async () => {
    for (const th of document.querySelectorAll('.lc-data-table__table th:has(.lc-data-table__sort)')) {
      th.querySelector('.lc-data-table__th-head').textContent = 'Un intitulé nettement plus long ';
      th.querySelector('.lc-data-table__sort').firstChild.textContent = 'x';
      th.style.width = th.style.maxWidth = '9rem';
    }
    const result = [];
    for (const funnel of document.querySelectorAll('.lc-data-table__funnel')) {
      funnel.scrollIntoView({ block: 'center', inline: 'center' });
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const th = funnel.closest('th'), box = funnel.getBoundingClientRect(), cell = th.getBoundingClientRect();
      const owner = (x, y) => document.elementFromPoint(x, y)?.closest('.lc-data-table__funnel');
      const zone = getComputedStyle(funnel, '::before');
      let stolen = 0, sortable = 0;
      for (const el of th.querySelectorAll('.lc-data-table__th-head--sortable, .lc-data-table__sort')) for (const r of el.getClientRects()) {
        for (let x = r.left + 0.5; x < r.right; x += 2) for (let y = r.top + 0.5; y < r.bottom; y += 2) { sortable += 1; if (owner(x, y)) stolen += 1; }
      }
      const x = box.left + box.width / 2;
      result.push({
        name: funnel.getAttribute('aria-label'), sort: !!th.querySelector('.lc-data-table__sort'), sortable, stolen, size: [parseFloat(zone.width), parseFloat(zone.height)],
        below: owner(x, cell.bottom - 1) === funnel, above: owner(x, box.top - 9) === funnel, row: !!owner(x, cell.bottom + 1), next: !!owner(cell.right + 1, box.top + 12),
      });
    }
    return result;
  });
  const j = (list) => JSON.stringify(list.slice(0, 2));
  const wrong = (test) => zones.filter(test);
  check(zones.length > 0 && zones.some((z) => z.sort && z.sortable > 0), `Entonnoirs à ${width} px : des colonnes filtrables et triables sont mesurées (témoin)`, j(zones));
  check(!wrong((z) => z.size[0] !== 32 || z.size[1] !== 44).length, `Entonnoirs à ${width} px : zone de clic de 32 × 44 px`, j(wrong((z) => z.size[1] !== 44)));
  check(!wrong((z) => !z.below || (!z.sort && !z.above)).length, `Entonnoirs à ${width} px : le clic au-dessus et au-dessous de l'icône, jusqu'au bas de l'en-tête, atteint l'entonnoir`, j(wrong((z) => !z.below || !z.above)));
  check(!wrong((z) => z.stolen).length, `Entonnoirs à ${width} px : aucun point du libellé triable ni du bouton de tri n'est pris`, j(wrong((z) => z.stolen)));
  check(!wrong((z) => z.row || z.next).length, `Entonnoirs à ${width} px : ni la première ligne ni la cellule voisine ne sont prises`, j(wrong((z) => z.row || z.next)));
  await context.close();
}
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(`${base}/iframe.html?id=data-data-table--phone-table-only&viewMode=story`);
  await page.waitForSelector('lc-data-table tbody tr', { timeout: 20000 });
  const phone = await page.evaluate(() => { const scroll = document.querySelector('.lc-data-table__scroll'); return { page: document.documentElement.scrollWidth - innerWidth, table: scroll.scrollWidth - scroll.clientWidth }; });
  check(phone.page <= 0 && phone.table <= 0, 'Entonnoirs à 390 px : rien ne déborde de la page ni du tableau', JSON.stringify(phone));
  await context.close();
}

// Teinte de survol de la pastille de filtre : deux points sans texte, à 2 px de part et d'autre de la limite entre le texte et la croix.
for (const theme of ['default', 'relief-clair']) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${base}/iframe.html?id=data-data-table--always-chips&viewMode=story`);
  await page.waitForSelector('.lc-data-table__chip', { timeout: 20000 });
  if (theme !== 'default') {
    const source = JSON.parse(await readFile(path.join(root, 'packages', 'tokens', 'test-fixtures', `${theme}.tokens.json`), 'utf8'));
    await page.addStyleTag({ content: renderThemeCss({ ...fromDtcg(source, { name: theme, extends: 'default' }), name: theme, extends: 'default' }) });
    await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme);
  }
  const box = await page.locator('.lc-data-table__chip-remove').first().boundingBox();
  const points = async (target) => {
    if (target) await page.locator(target).first().hover(); else await page.mouse.move(1, 1);
    await calm(page, 400);
    const image = (await page.screenshot({ clip: { x: Math.round(box.x) - 2, y: Math.round(box.y + box.height / 2), width: 4, height: 1 } })).toString('base64');
    return page.evaluate(async (data) => {
      const i = new Image(); i.src = `data:image/png;base64,${data}`; await i.decode();
      const c = new OffscreenCanvas(4, 1).getContext('2d'); c.drawImage(i, 0, 0);
      return [0, 3].map((x) => c.getImageData(x, 0, 1, 1).data[0]);
    }, image);
  };
  const rest = await points(null), text = await points('.lc-data-table__chip-edit'), cross = await points('.lc-data-table__chip-remove');
  const shift = (now) => now.map((v, k) => rest[k] - v);
  const [onText, onCross] = [shift(text), shift(cross)], j = JSON.stringify({ rest, onText, onCross });
  check(onText[0] > 4 && Math.abs(onText[0] - onText[1]) <= 2, `Pastille de filtre (${theme}) : survolée sur son texte, une seule teinte, sans coupure devant la croix`, j);
  check(onCross[1] > 4 && Math.abs(onCross[0]) <= 1, `Pastille de filtre (${theme}) : survolée sur sa croix, la croix seule se teinte`, j);
  await context.close();
}

await browser.close();
server.close();
process.exit(failures > 0 ? 1 : 0);
