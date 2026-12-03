// Sous-rubriques du menu latéral en navigateur réel (spec 2026-12-sous-rubriques-du-menu, section 9 « Navigateur réel ») : CA-3 à CA-6, CA-8, CA-9, CA-10b et c, CA-12b, CA-13, CA-14b, CA-16 (cascade), CA-17b et c, CA-21, CA-22 ;
// CA-17a (changement de forme) y est aussi, en plus du test unitaire. Écrit d'après la spec seule, avant le code : il échoue tant que `subItems` et `subNav` n'existent pas (le harnais ne se construit pas).
// Harnais : tools/qa/nav-flyout/ (contrat en tête de src/main.ts : rubriques, jeu de données, configuration `?shell=side|drawer|auto` et `?collapsed`) ; construit d'abord (`npm run build` doit avoir produit dist/ui-angular et packages/tokens/dist).
// S'appuie sur les noms fixés en 5.3 de la spec, les rôles et les attributs ARIA, jamais sur une structure interne.
//   node tools/qa/nav-flyout-browser.mjs [scénario ...]   scénarios : cascade, chemin, passage, clic, clavier, reduit, reduitClavier, rangee, tactile, etroit, forme, geometrie, profond (tous par défaut)
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.join(here, 'nav-flyout');

try {
  execFileSync('npx', ['ng', 'build'], { cwd: app, stdio: 'pipe', encoding: 'utf8' });
} catch (error) {
  console.log(`KO  construction du harnais (dist/ui-angular et packages/tokens/dist à jour ? \`npm run build\`) : ${`${error.stdout}${error.stderr}`.split('\n').filter((l) => /error|erreur/i.test(l)).slice(0, 3).join(' | ')}`);
  process.exit(1);
}

const server = await staticServer(path.join(app, 'dist', 'browser'), { spa: true, base: null });
const { base } = server;
const browser = await launch();
const wanted = process.argv.slice(2);
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

const MENU = '[role="menu"]';
const panelAt = (n) => `${MENU}[data-lc-nav-level="${n}"]`;

/** Page neuve du harnais ; `query` : `?shell=…&collapsed`. Les erreurs de la console sont rassemblées dans `errors`. */
async function open(url = '/home', query = '', { width = 1280, height = 720, ...context } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'no-preference', ...context });
  const page = await ctx.newPage();
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.addInitScript(() => { window.__backdrop = false; new MutationObserver(() => { if (document.querySelector('.cdk-overlay-backdrop')) window.__backdrop = true; }).observe(document, { childList: true, subtree: true }); });
  await page.goto(`${base}${url}${query}`);
  await page.waitForSelector('lc-nav-list.lc-nav-list--ready [lcnavitem]');
  return { ctx, page, errors };
}

const rub = (page, label) => page.locator('lc-nav-list [lcnavitem]').filter({ hasText: label }).first();
const arrow = (page, label) => page.locator(`lc-nav-list [lcnavitem]:has-text("${label}") + button.lc-nav-item__arrow`);
const line = (page, level, label) => page.locator(`${panelAt(level)} .lc-nav-sub-item`).filter({ hasText: label }).first();
const menuCount = (page) => page.evaluate((s) => document.querySelectorAll(s).length, MENU);
/** Attend `n` panneaux ; si n > 0, attend aussi que le dernier soit placé (rectangle stable d'une image à l'autre, opaque) : le CDK le monte avant de le placer, et un pointeur amené sur sa position provisoire (en haut à gauche) rate la ligne visée. */
const waitMenus = async (page, n, timeout = 2000) => {
  const counted = await page.waitForFunction(([s, n]) => document.querySelectorAll(s).length === n, [MENU, n], { timeout }).then(() => true, () => false);
  if (!counted || n === 0) return counted;
  return page.waitForFunction(([s]) => { const m = [...document.querySelectorAll(s)].at(-1); if (!m) return false; const r = m.getBoundingClientRect(); const k = [r.left, r.top, r.right, r.bottom].join(); const same = window.__navPlaced === k; window.__navPlaced = k; return same && getComputedStyle(m).opacity === '1'; }, [MENU], { timeout }).then(() => true, () => false);
};
const menus = (page) => page.evaluate((s) => [...document.querySelectorAll(s)].map((m) => { const r = m.getBoundingClientRect(); return { level: Number(m.dataset.lcNavLevel), label: m.getAttribute('aria-label'), left: r.left, right: r.right, top: r.top, bottom: r.bottom, cls: m.className }; }).sort((a, b) => a.level - b.level), MENU);
const active = (page) => page.evaluate(() => ({ text: document.activeElement?.textContent?.trim() ?? '', level: document.activeElement?.closest('[role="menu"]')?.dataset.lcNavLevel ?? null, cls: String(document.activeElement?.className ?? '') }));
const center = async (locator) => { const b = await locator.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const hover = async (page, locator) => { const [x, y] = await center(locator); await page.mouse.move(x, y); };
const pathname = (page) => page.evaluate(() => location.pathname);
/** Survole la rubrique puis attend son premier panneau. */
const hoverOpen = async (page, label) => { await page.mouse.move(0, 0); await hover(page, rub(page, label)); return waitMenus(page, 1); };

async function cascade() {
  // CA-3 : trois niveaux au survol, bords gauches croissants, premier panneau au bord droit de la liste
  {
    const { ctx, page } = await open();
    await hoverOpen(page, 'Documents');
    await hover(page, line(page, 1, 'Brouillons')); await waitMenus(page, 2);
    await hover(page, line(page, 2, 'Relus')); await waitMenus(page, 3);
    const m = await menus(page);
    const ref = await page.evaluate(() => { const l = document.querySelector('lc-nav-list'); const r = (l.closest('nav') ?? l).getBoundingClientRect().right; const rb = [...l.querySelectorAll('[lcnavitem]')].find((e) => e.textContent.trim() === 'Documents').getBoundingClientRect().top; const first = document.querySelector('[role="menu"][data-lc-nav-level="1"] .lc-nav-sub-item')?.getBoundingClientRect().top; return { right: r, rubTop: rb, firstTop: first }; });
    check(m.length === 3 && m.every((p, i) => p.level === i + 1), 'CA-3 survol de la rubrique puis de deux lignes à enfants : trois [role="menu"] de niveaux 1, 2, 3', JSON.stringify(m.map((p) => p.level)));
    check(m.length === 3 && m.slice(1).every((p, i) => p.left >= m[i].right - 0.5 && p.left <= m[i].right + 8), 'CA-3 le bord gauche de chaque panneau est au bord droit du précédent ou à sa droite, à 8 px au plus, sans recouvrement', JSON.stringify(m.map((p) => [Math.round(p.left), Math.round(p.right)])));
    check(m.length > 0 && Math.abs(m[0].left - ref.right) <= 1, 'CA-3 le bord gauche du premier panneau est au bord droit du nav qui contient la liste (± 1 px)', `${m[0]?.left} / ${ref.right}`);
    check(ref.firstTop !== undefined && Math.abs(ref.firstTop - ref.rubTop) <= 2, 'CA-3 le haut de la première ligne du premier panneau est celui de la rubrique (± 2 px)', JSON.stringify(ref));
    await ctx.close();
  }
  // CA-4a : délais d'ouverture
  {
    const { ctx, page } = await open();
    await page.mouse.move(0, 0);
    await hover(page, rub(page, 'Documents'));
    await page.waitForTimeout(100);
    const early = await menuCount(page);
    await page.waitForTimeout(250);
    check(early === 0, 'CA-4a aucun panneau 100 ms après l\'arrivée du pointeur sur la rubrique', String(early));
    check(await menuCount(page) === 1, 'CA-4a un panneau à 300 ms', String(await menuCount(page)));
    // CA-4b : un panneau ouvert, une autre rubrique à sous-rubriques le remplace en moins de 100 ms
    await hover(page, rub(page, 'Rapports'));
    await page.waitForTimeout(100);
    const m = await menus(page);
    check(m.length === 1 && m[0].label === 'Rapports', 'CA-4b un panneau étant ouvert, le survol d\'une autre rubrique montre le sien, et lui seul, en moins de 100 ms', JSON.stringify(m.map((p) => p.label)));
    await ctx.close();
  }
  // CA-4c : fermeture 300 ms après la sortie ; rien ne se ferme pointeur immobile dans un panneau
  {
    const { ctx, page } = await open();
    await hoverOpen(page, 'Documents');
    await page.mouse.move(900, 600);
    await page.waitForTimeout(200);
    const at200 = await menuCount(page);
    await page.waitForTimeout(250);
    const at450 = await menuCount(page);
    check(at200 === 1 && at450 === 0, 'CA-4c pointeur sorti de la rubrique et des panneaux : encore ouvert à 200 ms, zéro panneau à 450 ms', `${at200} / ${at450}`);
    await hoverOpen(page, 'Documents');
    await hover(page, line(page, 1, 'Modèles'));
    await page.waitForTimeout(1000);
    check(await menuCount(page) === 1, 'CA-4c pointeur immobile dans un panneau pendant 1 s : rien ne se ferme', String(await menuCount(page)));
    await ctx.close();
  }
  // CA-4d : Échap, focus ailleurs, pointeur immobile
  {
    const { ctx, page } = await open();
    await hoverOpen(page, 'Documents');
    await page.evaluate(() => document.activeElement?.blur());
    await page.keyboard.press('Escape');
    check(await waitMenus(page, 0, 300), 'CA-4d panneau ouvert au survol, Échap : zéro panneau, sans déplacer le pointeur', String(await menuCount(page)));
    await ctx.close();
  }
  // CA-5 : trajet en diagonale, vingt pas de 15 ms
  {
    const { ctx, page } = await open();
    await hoverOpen(page, 'Documents');
    await hover(page, line(page, 1, 'Brouillons')); await waitMenus(page, 2);
    const [x0, y0] = await center(line(page, 1, 'Brouillons'));
    const [p1, p2] = await menus(page);
    const [x1, y1] = [p2.left + 30, p2.bottom - 4];
    const neighbour = await line(page, 1, 'Tous les documents').boundingBox();
    const crosses = Array.from({ length: 20 }, (_, i) => [x0 + ((x1 - x0) * (i + 1)) / 20, y0 + ((y1 - y0) * (i + 1)) / 20]).some(([x, y]) => x < p1.right && y > neighbour.y && y < neighbour.y + neighbour.height);
    check(crosses, 'CA-5 (précondition) le trajet croise la ligne voisine à enfants avant de quitter le premier panneau', JSON.stringify({ x0, y0, x1, y1, neighbour, right: p1.right }));
    for (let i = 1; i <= 20; i++) { await page.mouse.move(x0 + ((x1 - x0) * i) / 20, y0 + ((y1 - y0) * i) / 20); await page.waitForTimeout(15); }
    const settled = async () => (await menus(page)).map((p) => p.label);
    const arrival = await settled();
    await page.waitForTimeout(600);
    const later = await settled();
    check([arrival, later].every((l) => l.includes('Brouillons') && !l.includes('Tous les documents')), 'CA-5 à l\'arrivée et 600 ms après, le panneau visé est ouvert et celui de la voisine ne l\'est pas', JSON.stringify([arrival, later]));
    await ctx.close();
  }
}

async function clic() {
  // CA-6a
  {
    const { ctx, page } = await open();
    await rub(page, 'Documents').click();
    await page.waitForTimeout(500);
    check(await pathname(page) === '/docs' && await menuCount(page) === 0, 'CA-6a clic sur une rubrique-lien : navigation, zéro panneau', `${await pathname(page)} / ${await menuCount(page)}`);
    await ctx.close();
  }
  // CA-6b
  {
    const { ctx, page } = await open();
    await rub(page, 'Réglages').click();
    const first = await waitMenus(page, 1);
    await rub(page, 'Réglages').click();
    await page.waitForTimeout(300);
    const clicks = await page.locator('#click-count').textContent();
    check(first && await menuCount(page) === 1 && clicks === '2', 'CA-6b clic sur un button[lcNavItem] à sous-rubriques : un panneau ; second clic : toujours un panneau ; (click) appelé une fois par clic', `${first} / ${await menuCount(page)} / ${clicks}`);
    await ctx.close();
  }
  // CA-6c
  {
    const { ctx, page } = await open();
    await hoverOpen(page, 'Documents');
    await arrow(page, 'Documents').click();
    await page.waitForTimeout(300);
    check(await menuCount(page) === 1, 'CA-6c panneau ouvert au survol, clic sur la flèche : toujours un panneau', String(await menuCount(page)));
    await ctx.close();
  }
  // CA-9b et CA-9c
  {
    const { ctx, page } = await open();
    await arrow(page, 'Documents').click();
    await page.waitForTimeout(50);
    const soon = await menuCount(page);
    await page.waitForTimeout(450);
    check(soon === 1 && await menuCount(page) === 1, 'CA-9b clic sur la flèche de la première rubrique : exactement un panneau, encore un seul 500 ms après', `${soon} / ${await menuCount(page)}`);
    await page.mouse.click(900, 600);
    check(await waitMenus(page, 0, 1000), 'CA-9c clic hors des panneaux : zéro panneau', String(await menuCount(page)));
    check(!(await page.evaluate(() => window.__backdrop)) && await page.locator('.cdk-overlay-backdrop').count() === 0, 'CA-9c aucun .cdk-overlay-backdrop dans le DOM à aucun moment');
    await ctx.close();
  }
}

async function clavier() {
  const { ctx, page } = await open();
  const first = arrow(page, 'Documents');
  // CA-8a
  for (const key of ['Enter', 'Space', 'ArrowDown', 'ArrowRight']) {
    await first.focus();
    await page.keyboard.press(key);
    const ok = await waitMenus(page, 1);
    const a = await active(page);
    check(ok && a.level === '1' && a.text.includes('Brouillons'), `CA-8a sur la flèche, ${key} ouvre le premier panneau, focus sur sa première ligne`, JSON.stringify(a));
    await page.keyboard.press('Escape');
    await waitMenus(page, 0);
  }
  // CA-8b
  await first.focus(); await page.keyboard.press('Enter'); await waitMenus(page, 1);
  const moves = [['ArrowDown', 'Tous les documents'], ['ArrowUp', 'Brouillons'], ['End', 'Lettres'], ['Home', 'Brouillons']];
  for (const [key, text] of moves) {
    await page.keyboard.press(key);
    const a = await active(page);
    check(a.level === '1' && a.text.includes(text), `CA-8b ${key} déplace le focus sur « ${text} »`, JSON.stringify(a));
  }
  // CA-8c
  await page.keyboard.press('ArrowRight');
  let a = await active(page);
  check(await waitMenus(page, 2) && (a = await active(page)).level === '2' && a.text.includes('En cours'), 'CA-8c droite sur une ligne à enfants ouvre le niveau suivant, focus sur sa première ligne', JSON.stringify(a));
  await page.keyboard.press('ArrowLeft');
  a = await active(page);
  check(await waitMenus(page, 1) && (a = await active(page)).level === '1' && a.text.includes('Brouillons'), 'CA-8c gauche ferme le niveau, focus sur la ligne parente', JSON.stringify(a));
  await page.keyboard.press('ArrowLeft');
  a = await active(page);
  check(await waitMenus(page, 0) && (a = await active(page)).cls.includes('lc-nav-item__arrow'), 'CA-8c gauche au premier panneau ferme tout, focus sur la flèche', JSON.stringify(a));
  // CA-8d
  await page.keyboard.press('Enter'); await waitMenus(page, 1);
  await page.keyboard.press('ArrowRight'); await waitMenus(page, 2);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  const three = await waitMenus(page, 3);
  await page.keyboard.press('Escape');
  a = await active(page);
  check(three && await waitMenus(page, 2) && (a = await active(page)).level === '2' && a.text.includes('Relus'), 'CA-8d Échap ferme un seul niveau et rend le focus à son parent', JSON.stringify(a));
  // CA-8e
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await waitMenus(page, 0);
  await first.focus(); await page.keyboard.press('Enter'); await waitMenus(page, 1);
  await page.keyboard.press('Tab');
  a = await active(page);
  check(await waitMenus(page, 0) && a.text === 'Rapports', 'CA-8e Tab ferme tout et le focus est sur l\'élément atteignable qui suit la flèche', JSON.stringify(a));
  await ctx.close();
  {
    const { ctx, page } = await open();
    await page.evaluate(() => document.activeElement?.blur());
    let bad = null;
    for (let i = 0; i < 14 && !bad; i++) {
      await page.keyboard.press('Tab');
      const inMenu = (await active(page)).level !== null;
      if (inMenu || await menuCount(page) !== 0) bad = `${i}: ${JSON.stringify(await active(page))}`;
    }
    check(!bad, 'CA-8e parcourir la page à Tab, panneaux fermés, n\'ouvre rien et n\'atteint aucune ligne de panneau', String(bad));
    await ctx.close();
  }
}

async function reduit() {
  // CA-13a, c
  {
    const { ctx, page } = await open('/home', '?collapsed');
    await hoverOpen(page, 'Documents');
    const [p] = await menus(page);
    const title = page.locator(`${panelAt(1)} .lc-nav-panel__title`);
    check(p?.label === 'Documents' && (await title.textContent())?.trim() === 'Documents' && await title.isVisible() && await title.getAttribute('aria-hidden') === 'true', 'CA-13a menu réduit : le survol de l\'icône ouvre le premier panneau, aria-label = nom de la rubrique, .lc-nav-panel__title visible avec ce nom', JSON.stringify(p));
    check(await rub(page, 'Documents').getAttribute('title') === null && await rub(page, 'Accueil').getAttribute('title') !== null, 'CA-13c la rubrique à panneau n\'a pas d\'attribut title (une rubrique sans sous-rubrique garde le sien)');
    await ctx.close();
  }
  // CA-13b
  {
    const { ctx, page } = await open('/home', '?collapsed');
    await rub(page, 'Documents').focus();
    await page.keyboard.press('Tab');
    const state = await page.evaluate(() => {
      const el = document.activeElement; const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { isArrow: el.classList.contains('lc-nav-item__arrow'), w: r.width, h: r.height, clipPath: s.clipPath, clip: s.clip, visibility: s.visibility, opacity: s.opacity, reachable: hit === el || el.contains(hit) };
    });
    check(state.isArrow && state.w >= 8 && state.h >= 8 && state.clipPath === 'none' && state.clip === 'auto' && state.visibility === 'visible' && state.opacity !== '0' && state.reachable, 'CA-13b le bouton flèche est atteint par Tab et a alors une boîte visible (non rognée)', JSON.stringify(state));
    await page.keyboard.press('Enter');
    check(await waitMenus(page, 1), 'CA-13b Entrée sur le bouton flèche ouvre le panneau', String(await menuCount(page)));
    await ctx.close();
  }
}

async function reduitClavier() {
  // Menu réduit au clavier de bout en bout (CA-13b prolongé : Entrée, bas dans le panneau, droite, Échap deux fois, focus rendu à la flèche visible)
  const { ctx, page } = await open('/home', '?collapsed');
  await rub(page, 'Documents').focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  const opened = await waitMenus(page, 1);
  let a = await active(page);
  const title = await page.locator(`${panelAt(1)} .lc-nav-panel__title`).isVisible();
  check(opened && title && a.level === '1' && a.text.includes('Brouillons'), 'menu réduit au clavier : Entrée sur la flèche ouvre le panneau titré, focus sur sa première ligne', JSON.stringify({ opened, title, a }));
  await page.keyboard.press('ArrowRight');
  check(await waitMenus(page, 2) && (a = await active(page)).level === '2' && a.text.includes('En cours'), 'menu réduit au clavier : droite ouvre le niveau 2, focus sur sa première ligne', JSON.stringify(a));
  await page.keyboard.press('Escape');
  check(await waitMenus(page, 1) && (a = await active(page)).level === '1' && a.text.includes('Brouillons'), 'menu réduit au clavier : Échap ferme un niveau, focus rendu à la ligne parente', JSON.stringify(a));
  await page.keyboard.press('Escape');
  await waitMenus(page, 0);
  const back = await page.evaluate(() => { const e = document.activeElement; const r = e.getBoundingClientRect(); return { arrow: e.classList.contains('lc-nav-item__arrow'), w: r.width, h: r.height, clip: getComputedStyle(e).clipPath }; });
  check(back.arrow && back.w >= 8 && back.h >= 8 && back.clip === 'none', 'menu réduit au clavier : Échap au premier panneau rend le focus à la flèche, de nouveau visible', JSON.stringify(back));
  await page.keyboard.press('Tab');
  check((await active(page)).text === 'Rapports' || (await active(page)).text.includes('Rapports') || await page.evaluate(() => document.activeElement.previousElementSibling?.textContent.trim() === 'Rapports'), 'menu réduit au clavier : Tab suivant passe à la rubrique suivante', JSON.stringify(await active(page)));
  await ctx.close();
}

async function rangee() {
  // Rubrique rangée dans un lc-nav-group : la flèche se superpose à la bonne rangée, le panneau s'aligne sur elle
  {
    const { ctx, page } = await open();
    const g = await page.evaluate(() => {
      const item = [...document.querySelectorAll('lc-nav-list [lcnavitem]')].find((e) => e.textContent.trim() === 'Dans le groupe');
      const arrow = item.nextElementSibling; const a = item.getBoundingClientRect(); const b = arrow.getBoundingClientRect();
      const others = [...document.querySelectorAll('lc-nav-list [lcnavitem]')].filter((e) => e !== item).map((e) => e.getBoundingClientRect()).filter((r) => b.top < r.bottom - 1 && b.bottom > r.top + 1);
      return { isArrow: arrow.matches('button.lc-nav-item__arrow'), inGroup: !!item.closest('lc-nav-group'), dy: Math.abs((b.top + b.height / 2) - (a.top + a.height / 2)), insideRow: b.top >= a.top - 1 && b.bottom <= a.bottom + 1, dRight: Math.abs(a.right - b.right), overlapsOther: others.length, aTop: a.top };
    });
    check(g.isArrow && g.inGroup && g.insideRow && g.dy <= 1 && g.overlapsOther === 0 && g.dRight <= 16, 'rubrique dans lc-nav-group : la flèche est superposée à la fin de sa rangée (centre ± 1 px, dans la rangée, sur aucune autre rubrique)', JSON.stringify(g));
    await hoverOpen(page, 'Dans le groupe');
    const [p] = await menus(page);
    const listRight = await page.evaluate(() => { const l = document.querySelector('lc-nav-list'); return (l.closest('nav') ?? l).getBoundingClientRect().right; });
    const firstTop = await page.evaluate(() => document.querySelector('[role="menu"] .lc-nav-sub-item')?.getBoundingClientRect().top);
    check(p && Math.abs(firstTop - g.aTop) <= 2 && Math.abs(p.left - listRight) <= 1 && p.label === 'Dans le groupe', 'rubrique dans lc-nav-group : le panneau s\'ouvre au survol, haut de la première ligne aligné sur la rubrique (± 2 px), bord gauche au bord droit du nav (± 1 px)', JSON.stringify({ p, firstTop, aTop: g.aTop, listRight }));
    await ctx.close();
  }
  // Libellé long : une ligne, points de suspension, rien ne déborde
  {
    const { ctx, page } = await open();
    await arrow(page, 'Rapports').click();
    await waitMenus(page, 1);
    const l = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('[role="menu"][data-lc-nav-level="1"] .lc-nav-sub-item')];
      const long = rows.find((r) => r.textContent.includes('extrêmement')); const short = rows.find((r) => r.textContent.includes('Annuels'));
      const w = document.createTreeWalker(long, NodeFilter.SHOW_TEXT); let el = null; for (let n = w.nextNode(); n; n = w.nextNode()) if (n.textContent.includes('extrêmement')) el = n.parentElement;
      const cs = getComputedStyle(el); const menu = long.closest('[role="menu"]').getBoundingClientRect(); const r = long.getBoundingClientRect();
      return { ellipsis: cs.textOverflow === 'ellipsis', nowrap: cs.whiteSpace === 'nowrap', cut: el.scrollWidth > el.clientWidth, sameHeight: Math.abs(r.height - short.getBoundingClientRect().height) <= 1, inside: r.right <= menu.right + 1 && menu.right <= innerWidth + 1 };
    });
    check(l.ellipsis && l.nowrap && l.cut && l.sameHeight && l.inside, 'cascade : un libellé de sous-rubrique trop long tient sur une ligne, coupé par des points de suspension, sans déborder du panneau', JSON.stringify(l));
    await ctx.close();
  }
}

async function tactile() {
  // CA-21 : 1 280 px, menu réduit, toucher
  {
    const { ctx, page } = await open('/home', '?collapsed', { hasTouch: true });
    const [x, y] = await center(rub(page, 'Documents'));
    await page.touchscreen.tap(x, y);
    await page.waitForTimeout(700);
    check(await pathname(page) === '/docs' && await menuCount(page) === 0, 'CA-21 écran tactile, menu réduit : toucher une rubrique-lien navigue sans ouvrir de panneau', `${await pathname(page)} / ${await menuCount(page)}`);
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/home', '?collapsed', { hasTouch: true });
    const [x, y] = await center(rub(page, 'Réglages'));
    await page.touchscreen.tap(x, y);
    check(await waitMenus(page, 1), 'CA-21 écran tactile, menu réduit : toucher une rubrique-bouton à sous-rubriques ouvre son panneau', String(await menuCount(page)));
    await ctx.close();
  }
}

async function etroit() {
  // CA-14b : 390 px, tiroir
  const { ctx, page } = await open('/home', '?shell=auto', { width: 390, height: 800 });
  await arrow(page, 'Documents').click();
  await page.waitForSelector('lc-nav-list.lc-nav-list--level');
  const hidden = await page.evaluate(() => [...document.querySelectorAll('lc-nav-list [lcnavitem]')].map((e) => { const r = e.getBoundingClientRect(); return [r.width, r.height]; }));
  check(hidden.length > 0 && hidden.every(([w, h]) => w === 0 && h === 0), 'CA-14b les rubriques ne sont plus affichées (boîte nulle)', JSON.stringify(hidden));
  check(await menuCount(page) === 0 && (await active(page)).cls.includes('lc-nav-list__back'), 'CA-14b aucun [role="menu"], et la ligne de retour a le focus', JSON.stringify(await active(page)));
  let reached = null;
  for (let i = 0; i < 16 && !reached; i++) {
    await page.keyboard.press('Tab');
    reached = await page.evaluate(() => { const e = document.activeElement; return e?.closest('lc-nav-list') && (e.matches('[lcnavitem], .lc-nav-item__arrow')) ? e.textContent.trim() || e.className : null; });
  }
  check(!reached, 'CA-14b Tab n\'atteint aucune rubrique du menu', String(reached));
  await ctx.close();
  // Focus rendu au retour d'un niveau 2, navigateur réel (CA-15a prolongé)
  {
    const { ctx, page } = await open('/home', '?shell=auto', { width: 390, height: 800 });
    await arrow(page, 'Documents').click();
    await page.waitForSelector('lc-nav-list.lc-nav-list--level');
    await page.locator('lc-nav-list .lc-nav-list__sub-list button').filter({ hasText: 'Brouillons' }).click();
    await page.waitForFunction(() => document.querySelector('.lc-nav-list__back')?.textContent.includes('Brouillons'));
    const inLevel2 = await active(page);
    await page.locator('.lc-nav-list__back').click();
    await page.waitForFunction(() => document.querySelector('.lc-nav-list__back')?.textContent.includes('Documents'));
    const afterFirst = await active(page);
    await page.locator('.lc-nav-list__back').click();
    await page.waitForSelector('lc-nav-list:not(.lc-nav-list--level)');
    const afterSecond = await active(page);
    check(inLevel2.cls.includes('lc-nav-list__back') && afterFirst.text.includes('Brouillons') && afterSecond.cls.includes('lc-nav-item__arrow'), 'CA-15a navigateur réel, 390 px : en entrant dans le niveau 2 le focus va sur le retour ; au retour il revient sur la ligne qui l\'avait ouvert, puis sur la flèche de la rubrique', JSON.stringify({ inLevel2, afterFirst, afterSecond }));
    await ctx.close();
  }
  // Libellé long, niveau par niveau : une ligne, points de suspension, pas de défilement horizontal
  {
    const { ctx, page } = await open('/home', '?shell=auto', { width: 390, height: 800 });
    await arrow(page, 'Rapports').click();
    await page.waitForSelector('lc-nav-list.lc-nav-list--level');
    const l = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('.lc-nav-list__sub-list .lc-nav-sub-item')];
      const long = rows.find((r) => r.textContent.includes('extrêmement')); const short = rows.find((r) => r.textContent.includes('Annuels'));
      const w = document.createTreeWalker(long, NodeFilter.SHOW_TEXT); let el = null; for (let n = w.nextNode(); n; n = w.nextNode()) if (n.textContent.includes('extrêmement')) el = n.parentElement;
      const cs = getComputedStyle(el); const list = document.querySelector('lc-nav-list');
      return { ellipsis: cs.textOverflow === 'ellipsis', cut: el.scrollWidth > el.clientWidth, sameHeight: Math.abs(long.getBoundingClientRect().height - short.getBoundingClientRect().height) <= 1, noHScroll: list.scrollWidth <= list.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth };
    });
    check(l.ellipsis && l.cut && l.sameHeight && l.noHScroll, 'niveau par niveau, 390 px : un libellé de sous-rubrique trop long tient sur une ligne, coupé par des points de suspension, sans défilement horizontal', JSON.stringify(l));
    await ctx.close();
  }
}

async function forme() {
  // CA-17a : seuil de 1 024 px franchi dans les deux sens
  {
    const { ctx, page } = await open('/home', '', { width: 1280, height: 700 });
    await arrow(page, 'Documents').click();
    const was = await waitMenus(page, 1);
    await page.mouse.move(600, 650); // le pointeur quitte la flèche : sinon la rubrique qui réapparaît dessous le ferait rouvrir un panneau au survol
    await page.setViewportSize({ width: 800, height: 700 });
    await page.waitForTimeout(300);
    check(was && await menuCount(page) === 0 && await page.locator('lc-nav-list.lc-nav-list--level').count() === 0, 'CA-17a seuil franchi vers le bas : panneaux fermés et pile vide', `${was} / ${await menuCount(page)}`);
    await arrow(page, 'Documents').click();
    await page.waitForSelector('lc-nav-list.lc-nav-list--level');
    await page.mouse.move(600, 650);
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.waitForTimeout(300);
    check(await menuCount(page) === 0 && await page.locator('lc-nav-list.lc-nav-list--level').count() === 0 && await page.locator('.lc-nav-list__level').count() === 0, 'CA-17a seuil franchi vers le haut : pile vide, aucun panneau', `${await menuCount(page)}`);
    await ctx.close();
  }
  // CA-17c : tiroir forcé sur une fenêtre large
  {
    const { ctx, page } = await open('/home', '?shell=drawer');
    await arrow(page, 'Documents').click();
    await page.waitForSelector('lc-nav-list.lc-nav-list--level');
    check(await menuCount(page) === 0, 'CA-17c navMode="drawer", 1 280 px : activer la flèche ouvre le niveau dans la liste, aucun [role="menu"]', String(await menuCount(page)));
    await ctx.close();
  }
  // CA-17b : mouvement réduit
  {
    const { ctx, page } = await open('/home', '', { reducedMotion: 'reduce' });
    await arrow(page, 'Documents').click();
    await waitMenus(page, 1);
    await page.waitForTimeout(400);
    const r = await page.evaluate((s) => {
      const el = document.querySelector(s); if (!el) return null;
      const st = getComputedStyle(el);
      const ms = (v) => v.split(',').map((x) => (x.trim().endsWith('ms') ? parseFloat(x) : parseFloat(x) * 1000));
      return { names: st.animationName, running: el.getAnimations({ subtree: true }).length, durations: [...ms(st.transitionDuration), ...ms(st.animationDuration)] };
    }, MENU);
    const ok = r !== null && r.names.split(',').every((n) => n.trim() === 'none') && r.running === 0 && r.durations.every((d) => d <= 0.0101);
    check(ok, 'CA-17b avec « réduire les animations », un panneau ouvert n\'a aucune animation en cours (animation-name none, getAnimations vide) et ses durées ne dépassent pas 0,01 ms', JSON.stringify(r));
    await ctx.close();
  }
  // CA-22 : contrastes forcés
  {
    const { ctx, page } = await open();
    await page.emulateMedia({ forcedColors: 'active' });
    await arrow(page, 'Documents').click();
    await waitMenus(page, 1);
    const border = await page.evaluate((s) => parseFloat(getComputedStyle(document.querySelector(s)).borderTopWidth), MENU);
    check(border > 0, 'CA-22 en contrastes forcés, un panneau ouvert a un bord d\'épaisseur non nulle', String(border));
    await ctx.close();
  }
  // CA-12b : rubrique active par un descendant (adresse qui ne prolonge pas la page), zone visible de l'indicateur à la même place
  {
    const { ctx, page } = await open('/elsewhere/target');
    await page.waitForFunction(() => { const i = document.querySelector('.lc-nav-list__indicator'); return i && !i.classList.contains('lc-nav-list__indicator--hidden') && i.getAnimations().length === 0; }, null, { timeout: 4000 }).catch(() => {});
    const s = await page.evaluate(() => {
      const item = [...document.querySelectorAll('lc-nav-list [lcnavitem]')].find((e) => e.textContent.trim() === 'Dossiers');
      const ind = document.querySelector('.lc-nav-list__indicator'); const a = item.getBoundingClientRect(); const b = ind.getBoundingClientRect();
      const m = /inset\(([^)]*?)(?: round [^)]*)?\)/.exec(getComputedStyle(ind).clipPath);
      const v = m ? m[1].trim().split(/\s+/).map(parseFloat) : [0];
      const [top, , bottom] = v.length === 1 ? [v[0], 0, v[0]] : v.length === 2 ? [v[0], v[1], v[0]] : v;
      return { active: item.classList.contains('lc-nav-item--active'), current: item.getAttribute('aria-current'), hidden: ind.classList.contains('lc-nav-list__indicator--hidden'), clip: getComputedStyle(ind).clipPath, dTop: Math.abs(a.top - (b.top + top)), dHeight: Math.abs(a.height - (b.height - top - bottom)) };
    });
    check(s.active && s.current === 'true', 'CA-12b la page en cours étant une sous-rubrique de troisième niveau dont l\'adresse ne prolonge pas celle de sa rubrique, la rubrique porte lc-nav-item--active et aria-current="true"', JSON.stringify(s));
    check(!s.hidden && s.dTop <= 1 && s.dHeight <= 1, 'CA-12b la zone visible de l\'indicateur (sa boîte rognée par clip-path) a le même haut et la même hauteur que la rubrique (± 1 px)', JSON.stringify(s));
    await ctx.close();
  }
  // CA-12b : adresse de la rubrique préfixe de la page : active par elle-même, aria-current = page
  {
    const { ctx, page } = await open('/docs/drafts/reviewed/validated');
    const s = await rub(page, 'Documents').evaluate((e) => ({ active: e.classList.contains('lc-nav-item--active'), current: e.getAttribute('aria-current') }));
    check(s.active && s.current === 'page', 'CA-12b si l\'adresse de la rubrique est un préfixe de la page, la rubrique est active par elle-même (aria-current="page")', JSON.stringify(s));
    await ctx.close();
  }
}

async function geometrie() {
  // CA-9a : chaque panneau entièrement dans la fenêtre, à 1 280 × 720 et 1 024 × 600
  for (const [width, height] of [[1280, 720], [1024, 600]]) {
    for (const label of ['Documents', 'Rapports', 'Réglages', 'Profond']) {
      const { ctx, page } = await open('/home', '', { width, height });
      await arrow(page, label).click();
      await waitMenus(page, 1);
      for (let level = 1; level < 3; level++) {
        const next = await page.evaluate((l) => { const last = document.querySelector(`[role="menu"][data-lc-nav-level="${l}"]`); const e = [...last.querySelectorAll('.lc-nav-sub-item')].find((x) => x.querySelector('.lc-nav-sub-item__arrow')); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, level);
        if (!next) break;
        await page.mouse.move(...next);
        if (!await waitMenus(page, level + 1)) break;
      }
      const m = await menus(page);
      const inside = m.every((p) => p.left >= -1 && p.top >= -1 && p.right <= width + 1 && p.bottom <= height + 1);
      check(m.length >= 2 && inside, `CA-9a ${width} × ${height}, « ${label} » : ${m.length} panneaux ouverts, chacun entièrement dans la fenêtre`, JSON.stringify(m.map((p) => [p.level, Math.round(p.left), Math.round(p.top), Math.round(p.right), Math.round(p.bottom)])));
      await ctx.close();
    }
  }
  // CA-10b et CA-10c
  {
    const { ctx, page } = await open();
    await arrow(page, 'Documents').click();
    await waitMenus(page, 1);
    const x = await page.evaluate(() => {
      const left = (label) => { const l = [...document.querySelectorAll('[role="menu"][data-lc-nav-level="1"] .lc-nav-sub-item')].find((e) => e.textContent.includes(label)); const w = document.createTreeWalker(l, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) if (n.textContent.trim() === label) { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().left; } return null; };
      return { withIcon: left('Brouillons'), without: left('Modèles'), cls: document.querySelector('[role="menu"][data-lc-nav-level="1"]').className };
    });
    check(x.cls.includes('lc-nav-panel--icons') && x.withIcon !== null && Math.abs(x.withIcon - x.without) <= 1, 'CA-10b un niveau dont une ligne a une icône porte lc-nav-panel--icons et ses libellés commencent à la même abscisse (± 1 px)', JSON.stringify(x));
    const chevron = (await page.locator('#ref-chevron svg').innerHTML());
    const probe = () => page.evaluate(() => {
      const row = (label) => [...document.querySelectorAll('[role="menu"][data-lc-nav-level="1"] .lc-nav-sub-item')].find((e) => e.textContent.includes(label));
      const a = row('Brouillons')?.querySelector('.lc-nav-sub-item__arrow'); const none = row('Modèles')?.querySelector('.lc-nav-sub-item__arrow');
      return { svg: a?.querySelector('svg')?.innerHTML ?? null, transform: a && getComputedStyle(a).transform, svgTransform: a?.querySelector('svg') && getComputedStyle(a.querySelector('svg')).transform, none: none ?? null };
    });
    const closed = await probe();
    await hover(page, line(page, 1, 'Brouillons')); await waitMenus(page, 2);
    const opened = await probe();
    const ok = (s) => s.svg === chevron && s.transform === 'none' && s.svgTransform === 'none' && s.none === null;
    check(ok(closed) && ok(opened), 'CA-10c une ligne à enfants porte .lc-nav-sub-item__arrow (icône chevron-right), sans rotation, panneau ouvert ou non', JSON.stringify({ closed, opened }).slice(0, 300));
    await ctx.close();
  }
}

async function chemin() {
  // CA-12d : seule la page en cours a le fond coloré, survolée ou non ; les ancêtres sont colorés en libellé seulement
  {
    const { ctx, page } = await open('/docs/drafts/reviewed/validated');
    await hoverOpen(page, 'Documents');
    await hover(page, line(page, 1, 'Brouillons')); await waitMenus(page, 2);
    await hover(page, line(page, 2, 'Relus')); await waitMenus(page, 3);
    const read = () => page.evaluate(() => [...document.querySelectorAll('[role="menu"] .lc-nav-sub-item')].map((e) => ({ t: e.textContent.trim(), bg: getComputedStyle(e).backgroundColor, active: e.classList.contains('lc-nav-sub-item--active'), anc: e.classList.contains('lc-nav-sub-item--ancestor') })));
    const clear = (bg) => bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent';
    const rows = await read();
    const cur = rows.find((r) => r.t === 'Validés');
    const others = rows.filter((r) => r.t !== 'Validés');
    check(cur && !clear(cur.bg) && cur.active, 'CA-12d la ligne de la page en cours a un fond coloré', JSON.stringify(cur));
    check(!others.some((r) => r.bg === cur?.bg), 'CA-12d aucune autre ligne du chemin ouvert n\'a ce fond (ancêtres ouverts et survolée comprises)', JSON.stringify(others.filter((r) => r.bg === cur?.bg)));
    check(['Brouillons', 'Relus'].every((t) => rows.find((r) => r.t === t)?.anc && !rows.find((r) => r.t === t).active), 'CA-12d les ancêtres portent --ancestor et pas --active', JSON.stringify(rows.filter((r) => r.anc || r.active)));
    await hover(page, line(page, 3, 'Validés')); await page.waitForTimeout(250);
    const hov = (await read()).find((r) => r.t === 'Validés');
    check(hov?.bg === cur?.bg, 'CA-12d la ligne de la page en cours garde le même fond survolée', `${cur?.bg} / ${hov?.bg}`);
    await ctx.close();
  }
}

async function passage() {
  // Passage rapide de la rubrique A au panneau de la rubrique B : un seul chemin ouvert
  {
    const { ctx, page } = await open();
    await hoverOpen(page, 'Documents');
    await hover(page, line(page, 1, 'Brouillons')); await waitMenus(page, 2);
    const [x, y] = await center(rub(page, 'Rapports'));
    const [x0, y0] = await center(line(page, 2, 'En cours'));
    for (let i = 1; i <= 8; i++) { await page.mouse.move(x0 + ((x - x0) * i) / 8, y0 + ((y - y0) * i) / 8); await page.waitForTimeout(10); }
    await waitMenus(page, 1);
    await page.waitForTimeout(600);
    const m = await menus(page);
    check(m.length === 1 && m[0].label === 'Rapports', 'passage de la rubrique A (deux panneaux ouverts) à la rubrique B : un seul chemin ouvert, celui de B', JSON.stringify(m.map((p) => [p.level, p.label])));
    // A vers B en moins de 150 ms, sans pause : jamais deux panneaux de rubriques différentes
    await page.mouse.move(0, 0);
    await hoverOpen(page, 'Documents');
    const seen = [];
    await hover(page, rub(page, 'Rapports'));
    for (let i = 0; i < 20; i++) { seen.push((await menus(page)).map((p) => p.label).join('|')); await page.waitForTimeout(25); }
    check(seen.every((s) => !s.includes('Documents') || !s.includes('Rapports')) && seen.at(-1) === 'Rapports', 'passage direct de A à B : jamais les deux rubriques ouvertes en même temps, B seule à la fin', JSON.stringify([...new Set(seen)]));
    await ctx.close();
  }
  // Premier rendu à 390 px puis activation de la flèche : jamais de panneau, une pile à un niveau ; recensement des panneaux entre le chargement et l'activation
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'no-preference' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript(() => { window.__menuSeen = 0; new MutationObserver(() => { if (document.querySelector('[role="menu"]')) window.__menuSeen += 1; }).observe(document, { childList: true, subtree: true }); });
    await page.goto(`${base}/home?shell=drawer`);
    await page.waitForSelector('lc-nav-list.lc-nav-list--ready [lcnavitem]');
    await arrow(page, 'Documents').click();
    await page.waitForSelector('lc-nav-list.lc-nav-list--level');
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => ({ seen: window.__menuSeen, menus: document.querySelectorAll('[role="menu"]').length, back: document.querySelector('button.lc-nav-list__back')?.textContent.trim(), rows: document.querySelectorAll('ul.lc-nav-list__sub-list .lc-nav-sub-item').length, hScroll: document.documentElement.scrollWidth > innerWidth }));
    check(r.seen === 0 && r.menus === 0 && r.back === 'Documents' && r.rows === 5 && !r.hScroll && errors.length === 0, 'premier rendu à 390 px puis activation de la flèche : aucun [role="menu"] à aucun moment, niveau « Documents » à cinq lignes, pas de défilement horizontal, console propre', JSON.stringify({ ...r, errors: errors.slice(0, 2) }));
    await ctx.close();
  }
  // Troisième panneau à 1 024 px : dans la fenêtre, et le chemin reste ouvert quand le pointeur va du deuxième au troisième
  {
    const { ctx, page } = await open('/home', '', { width: 1024, height: 700 });
    await hoverOpen(page, 'Documents');
    await hover(page, line(page, 1, 'Brouillons')); await waitMenus(page, 2);
    await hover(page, line(page, 2, 'Relus')); await waitMenus(page, 3);
    await page.waitForTimeout(600);
    const m = await menus(page);
    check(m.length === 3 && m.every((p) => p.left >= 0 && p.right <= 1024), 'CA-9a 1 024 px : trois panneaux, chacun entièrement dans la fenêtre', JSON.stringify(m.map((p) => [p.level, Math.round(p.left), Math.round(p.right)])));
    await hover(page, line(page, 3, 'Validés'));
    await page.waitForTimeout(700);
    check(await menuCount(page) === 3, '1 024 px : pointeur sur le troisième panneau, le chemin reste ouvert (pas de trou entre les panneaux)', String(await menuCount(page)));
    // trajet du deuxième au troisième panneau, par la ligne parente
    await hover(page, line(page, 2, 'Rejetés')); await page.waitForTimeout(100);
    await hover(page, line(page, 2, 'Relus')); await waitMenus(page, 3);
    const [a] = await center(line(page, 2, 'Relus')), [, ay] = await center(line(page, 2, 'Relus'));
    const p3 = (await menus(page))[2];
    for (let i = 1; i <= 12; i++) { await page.mouse.move(a + ((p3.left + 20 - a) * i) / 12, ay); await page.waitForTimeout(15); }
    await page.waitForTimeout(700);
    check(await menuCount(page) === 3, '1 024 px : trajet horizontal de la ligne parente au troisième panneau, les trois panneaux restent ouverts', String(await menuCount(page)));
    await ctx.close();
  }
}

async function profond() {
  // CA-16 (cascade) : douze niveaux au clavier
  const { ctx, page, errors } = await open();
  await arrow(page, 'Profond').focus();
  await page.keyboard.press('Enter');
  let ok = await waitMenus(page, 1);
  for (let i = 2; ok && i <= 12; i++) { await page.keyboard.press('ArrowRight'); ok = await waitMenus(page, i); }
  const last = ok ? await line(page, 12, 'Niveau 12').textContent() : null;
  check(ok && last?.trim() === 'Niveau 12', 'CA-16 cascade : douze niveaux, on atteint le douzième en ouvrant un niveau après l\'autre, son libellé est affiché', `${ok} / ${last}`);
  check(errors.length === 0, 'CA-16 cascade : aucune erreur dans la console', errors.slice(0, 2).join(' | '));
  await ctx.close();
}

const scenarios = { cascade, chemin, passage, clic, clavier, reduit, reduitClavier, rangee, tactile, etroit, forme, geometrie, profond };
try {
  for (const [name, run] of Object.entries(scenarios)) {
    if (wanted.length > 0 && !wanted.includes(name)) continue;
    try { await run(); } catch (error) { check(false, `scénario ${name} interrompu`, String(error.message).split('\n')[0]); }
  }
} finally {
  await browser.close();
  server.close();
}
process.exit(failures > 0 ? 1 : 0);
