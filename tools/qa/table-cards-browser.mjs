// Acceptation navigateur de docs/specs/2026-12-cartes-repliables-dans-le-tableau.md : T0a (le mouvement) CA-3, CA-15 à CA-25 ; T0b (le reste) CA-2, CA-4 à CA-10, CA-12 à CA-14, CA-26 à CA-38, CA-41 à CA-46, CA-50 à CA-58.
//   node tools/qa/table-cards-browser.mjs        (Chromium, Storybook statique dist/storybook ; STORYBOOK_DIR pour une autre construction)
// Stories : QA/Data/Table cards (Acceptance, Collapsed : harnais du mouvement ; Form, Select, NoCards, NoSummary : harnais riche, voir son commentaire pour `window.__qa` ; ActionNotLast, ActionNone : harnais de CA-55, six colonnes de 12rem, action déclarée en deuxième ; WidthMinimum, WidthMinimumNoCards : le même avec des champs de saisie, CA-56 ; ActionSmall, ActionMedium, ActionMenu : harnais de CA-57, action seule petite, moyenne, menu).
// Écrit AVANT le code : rouge attendu tant que le mode `cards` n'existe pas. Seul prise sur le DOM : le contrat de structure de la spec (5.3) ; les éléments du harnais (`.title`, `#qa-card`) sont les siens.
// Mouvement (section 9) : `Element.prototype.animate` est enveloppé avant le chargement ; pendant un clic « tenu » (Q.hold), toute animation créée est mise en pause aussitôt et son `currentTime` est posé par le script.
// « Animation de la ligne » = créée sur la ligne `.lc-table__row` avec une image clé `height`. Limites : Chromium seulement (WebKit : non vérifié) ; le geste tactile n'est pas essayé.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';
import { launch } from './launch.mjs';

const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook');
const server = await staticServer(dir, { base: null });
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (name, ok, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${name}${ok ? '' : ` : ${detail}`}`); };
const j = (x) => JSON.stringify(x)?.slice(0, 420);
const near = (a, b, eps = 1) => Math.abs(a - b) <= eps; // faux si l'une des valeurs manque (NaN)

const ACCEPTANCE = 'qa-data-table-cards--acceptance';
const COLLAPSED = 'qa-data-table-cards--collapsed';
const DESK = { viewport: { width: 1280, height: 800 } };
const withCtx = async (label, options, fn) => { const c = await browser.newContext(options); try { await fn(c); } catch (e) { check(`${label} : exception`, false, String(e.message).split('\n')[0]); } finally { await c.close(); } };

// Posé avant le chargement : journal de toutes les animations Web Animations créées par script, mises en pause à leur création pendant un clic tenu.
const HOLD = () => {
  const hold = (window.__hold = { on: false, list: [], all: [] });
  const original = Element.prototype.animate;
  Element.prototype.animate = function (keyframes, options) {
    const anim = original.call(this, keyframes, options);
    const props = [...new Set(Array.isArray(keyframes) ? keyframes.flatMap((k) => Object.keys(k)) : Object.keys(keyframes ?? {}))];
    const entry = { el: this, anim, props };
    hold.all.push(entry);
    if (hold.on) { anim.pause(); hold.list.push(entry); }
    return anim;
  };
};

// Utilitaires côté page (window.Q).
const INIT = () => {
  const Q = (window.Q = {});
  Q.raf = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  Q.dur = (name) => { const p = document.createElement('div'); p.style.cssText = `position:absolute;transition-duration:var(${name})`; document.body.append(p); const v = getComputedStyle(p).transitionDuration; p.remove(); return /ms$/.test(v) ? parseFloat(v) : parseFloat(v) * 1000; };
  Q.rows = () => [...document.querySelectorAll('lc-table .lc-table__row')];
  Q.toggle = (row) => row?.querySelector('button.lc-table__card-toggle');
  Q.fields = (row) => [...row.querySelectorAll('td:not(.lc-table__card-header):not(.lc-table__cell--card-action) input')];
  /** Opacité effective : produit des opacités de l'élément jusqu'à la ligne exclue (indépendant de l'élément que le composant anime). */
  Q.eff = (el, stop) => { let o = 1; for (let e = el; e && e !== stop; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity); return o; };
  Q.measure = (row) => {
    const rect = row.getBoundingClientRect(), fs = Q.fields(row), title = row.querySelector('.title'), chev = row.querySelector('.lc-table__card-chevron'), sum = row.querySelector('.lc-table__card-summary');
    const c = chev?.getBoundingClientRect();
    return {
      h: rect.height, bottom: rect.bottom, n: fs.length, tops: fs.map((f) => f.getBoundingClientRect().top),
      f0top: fs[0]?.getBoundingClientRect().top, fLastBottom: fs.at(-1)?.getBoundingClientRect().bottom,
      titleTop: title?.getBoundingClientRect().top, chevY: c ? c.top + c.height / 2 : undefined,
      fOp: fs[0] ? Q.eff(fs[0], row) : undefined, sOp: sum ? Q.eff(sum, row) : undefined,
    };
  };
  /** Clic tenu : les animations créées par ce clic sont mises en pause à leur création. */
  Q.hold = async (act) => { const h = window.__hold; h.list = []; h.on = true; act(); await Q.raf(); await Q.raf(); await Q.raf(); h.on = false; return h.list; };
  Q.setT = (list, t) => list.forEach((x) => { x.anim.currentTime = t; });
  Q.heightAnims = (list, row) => list.filter((x) => x.el === row && x.props.includes('height'));
  /** Bascule la ligne `index` (clic tenu) puis la mesure aux fractions de la durée (nombre, ou 'end' = durée - 1 ms), puis une fois l'animation finie. */
  Q.toggleAt = async (index, fractions) => {
    const row = Q.rows()[index];
    if (!row) return { error: `ligne ${index} introuvable (.lc-table__row : ${Q.rows().length})` };
    const before = Q.measure(row);
    const list = await Q.hold(() => Q.toggle(row)?.click());
    const anims = Q.heightAnims(list, row);
    if (!anims.length) return { error: 'aucune animation de hauteur sur la ligne', before, créées: list.map((x) => x.props.join('+')) };
    const dur = anims[0].anim.effect.getTiming().duration;
    const samples = fractions.map((f) => { Q.setT(list, f === 'end' ? dur - 1 : f * dur); return Q.measure(row); });
    list.forEach((x) => x.anim.finish());
    await Q.raf();
    return { before, dur, easing: anims[0].anim.effect.getTiming().easing, count: anims.length, samples, after: Q.measure(row), toggling: row.hasAttribute('data-lc-toggling') };
  };
  // ---- T0b : mesures communes (harnais riche, contrat de structure de la spec 5.3 seulement) ----
  const probe = (css) => { const p = document.createElement('div'); p.style.cssText = `position:absolute;${css}`; document.body.append(p); const cs = getComputedStyle(p); const out = { b: parseFloat(cs.blockSize), color: cs.color }; p.remove(); return out; };
  Q.len = (token) => probe(`block-size:var(${token})`).b;
  Q.color = (token) => probe(`color:var(${token})`).color;
  const shown = (el) => !!el && getComputedStyle(el).display !== 'none';
  Q.cells = (row) => [...row.children].filter((c) => !c.classList.contains('lc-table__card-header') && !c.classList.contains('lc-table__cell--card-action') && shown(c));
  Q.control = (td) => td.querySelector('lc-combobox') ?? td.querySelector('input');
  Q.r = (el) => { const b = el?.getBoundingClientRect(); return b ? { left: b.left, right: b.right, top: b.top, bottom: b.bottom, w: b.width, h: b.height, cx: b.left + b.width / 2, cy: b.top + b.height / 2 } : null; };
  /** Rangées de champs d'une carte : cellules affichées groupées par haut, la première de chaque rangée en tête. */
  Q.rangs = (row) => {
    const out = [];
    for (const td of Q.cells(row)) { const t = td.getBoundingClientRect().top; let g = out.find((x) => Math.abs(x.top - t) <= 2); if (!g) out.push((g = { top: t, cells: [] })); g.cells.push(td); }
    out.forEach((g) => g.cells.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left));
    return out;
  };
  /** Tracé d'une icône SVG : sa géométrie (getBBox ramené à la taille rendue) agrandie d'un demi-trait. Le chevron est symétrique : le demi-tour d'une carte ouverte ne change pas ses bords. */
  Q.trace = (icon) => {
    const svg = icon?.querySelector('svg'), path = svg?.querySelector('path');
    if (!path) return null;
    const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, k = r.width / vb.width, bb = path.getBBox(), sw = parseFloat(getComputedStyle(path).strokeWidth);
    return { left: r.left + (bb.x - sw / 2 - vb.x) * k, right: r.left + (bb.x + bb.width + sw / 2 - vb.x) * k };
  };
  Q.reachable = (el) => el.tabIndex >= 0 && !el.disabled && el.checkVisibility();
  /** Premier élément atteignable d'une ligne, dans l'ordre du DOM. */
  Q.firstReachable = (row) => [...row.querySelectorAll('button, input, [tabindex]')].find(Q.reachable) ?? null;
  Q.describe = (el) => (el ? `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/).join('.')}` : ''}${el.getAttribute?.('aria-label') ? `[${el.getAttribute('aria-label')}]` : ''}` : 'null');
  Q.all = () => document.querySelector('button.lc-table__cards-toggle-all');
  Q.scroll = () => document.querySelector('.lc-table__scroll');
};

async function open(ctx, id = ACCEPTANCE, { init, width } = {}) {
  const page = await ctx.newPage();
  await page.addInitScript(HOLD);
  if (init) await page.addInitScript(init);
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`);
  await page.waitForFunction(() => window.__qa, null, { timeout: 15000 });
  await page.evaluate(INIT);
  if (width) await page.evaluate(async (w) => { window.__qa.setWidth(w); await Q.raf(); await Q.raf(); }, width);
  await calm(page, 100);
  return page;
}
const witnesses = (page) => page.evaluate(() => ({ enter: Q.dur('--lc-disclosure-enter-duration'), exit: Q.dur('--lc-disclosure-exit-duration') }));
const sec = async (label, fn) => { try { await fn(); } catch (e) { check(`${label} : exception`, false, String(e.message).split('\n')[0]); } };

// ---------- présentation : CA-3 ----------
async function presentation() {
  await withCtx('CA-3', DESK, async (c) => {
    const page = await open(c);
    const display = () => page.evaluate(async () => { await Q.raf(); const r = Q.rows()[0]; return r ? getComputedStyle(r).display : null; });
    await page.evaluate(() => window.__qa.setWidth(799));
    const at799 = await display();
    await page.evaluate(() => window.__qa.setWidth(800));
    const at800 = await display();
    check('CA-3 conteneur de 799 px : le display calculé d\'une ligne de données est flex', at799 === 'flex', `display = ${at799}`);
    check('CA-3 conteneur de 800 px : le display calculé d\'une ligne de données est table-row', at800 === 'table-row' && at799 !== at800, `display = ${at800} (799 px : ${at799})`);
    await page.close();
  });
}

// ---------- mouvement : CA-15 à CA-25 ----------
async function motion() {
  // CA-15 : ni au montage ni à l'ajout d'une ligne, aucune animation de la ligne.
  await sec('CA-15', () => withCtx('CA-15', DESK, async (c) => {
    const page = await open(c, COLLAPSED);
    const mount = await page.evaluate(() => {
      const row = Q.rows()[2];
      return { rows: Q.rows().length, collapsed: !!row?.classList.contains('lc-table__row--collapsed'), expanded: Q.toggle(row)?.getAttribute('aria-expanded'), anims: window.__hold.all.filter((x) => x.el.classList?.contains('lc-table__row') && x.props.includes('height')).length };
    });
    check('CA-15 au montage avec la clé r3 dans collapsedRows : la ligne 3 est repliée et aucune animation de hauteur n\'est créée', mount.rows === 5 && mount.collapsed && mount.expanded === 'false' && mount.anims === 0, j(mount));
    const added = await page.evaluate(async () => {
      const from = window.__hold.all.length;
      window.__qa.addRow();
      await Q.raf(); await Q.raf(); await Q.raf();
      return { rows: Q.rows().length, anims: window.__hold.all.slice(from).filter((x) => x.el.classList?.contains('lc-table__row') && x.props.includes('height')).length };
    });
    await calm(page, 150);
    check('CA-15 à l\'ajout d\'une ligne : six lignes et aucune animation de hauteur créée', added.rows === 6 && added.anims === 0, j(added));
    await page.close();
  }));

  // Ouverture de la ligne 3 (repliée au montage), pilotée par `currentTime` : CA-16 (ouverture), CA-17, CA-18, CA-19, CA-20, CA-21.
  await sec('ouverture', () => withCtx('ouverture', DESK, async (c) => {
    const page = await open(c, COLLAPSED);
    const w = await witnesses(page);
    const r = await page.evaluate(() => Q.toggleAt(2, [0, 0.25, 0.5, 0.75, 'end']));
    const s = r.samples ?? [], b = r.before ?? {}, a = r.after ?? {};
    check('CA-16 clic sur le bouton de repli d\'une carte fermée : une animation de hauteur sur la ligne, de durée égale à --lc-disclosure-enter-duration (1 ms près)', r.count === 1 && near(r.dur, w.enter), j({ ...r, samples: undefined, témoin: w.enter }));
    check('CA-17 ouverture : à currentTime = 0 la hauteur est celle d\'avant le clic ; à durée - 1 ms, celle d\'une fois l\'animation finie', near(s[0]?.h, b.h) && near(s[4]?.h, a.h) && a.h > b.h + 1, j({ avant: b.h, t0: s[0]?.h, finMoins1: s[4]?.h, finie: a.h }));
    check('CA-18 ouverture à currentTime = 0 : le haut du premier champ est au niveau ou sous le bas de la ligne (1 px près)', s[0]?.n > 0 && s[0].f0top >= s[0].bottom - 1, j({ champs: s[0]?.n, haut: s[0]?.f0top, basLigne: s[0]?.bottom }));
    check('CA-18 ouverture à la moitié : hauteur strictement entre départ et arrivée, bas du dernier champ sous le bas de la ligne (rogné)', s[2]?.h > b.h && s[2]?.h < a.h && s[2].fLastBottom > s[2].bottom, j({ départ: b.h, moitié: s[2]?.h, arrivée: a.h, basDernier: s[2]?.fLastBottom, basLigne: s[2]?.bottom }));
    const last = (m) => { const max = Math.max(...(m.tops ?? [])); return (m.tops ?? []).findIndex((t) => t >= max - 1); };
    const i = last(a), gap = (m) => m.tops?.[i] - m.tops?.[0];
    check('CA-19 un seul bloc : distance entre le haut du premier champ de la première rangée et celui de la dernière rangée identique à 0, à la moitié et à la fin (1 px près)', i > 0 && near(gap(s[0] ?? {}), gap(a)) && near(gap(s[2] ?? {}), gap(a)), j({ rangéeFinale: i, t0: gap(s[0] ?? {}), moitié: gap(s[2] ?? {}), fin: gap(a) }));
    const mono = (xs) => xs.length === 5 && xs.every(Number.isFinite) && (xs.slice(1).every((x, k) => x - xs[k] >= -1) || xs.slice(1).every((x, k) => x - xs[k] <= 1));
    const titles = s.map((m) => m.titleTop), chevrons = s.map((m) => m.chevY);
    check('CA-20 ouverture, échantillons 0 25 50 75 100 % : le haut du titre et le centre du chevron évoluent dans un seul sens (1 px près)', mono(titles) && mono(chevrons), j({ titres: titles, chevrons }));
    check('CA-20 à currentTime = 0 le titre et le chevron sont à leur position d\'avant le clic (1 px près)', near(s[0]?.titleTop, b.titleTop) && near(s[0]?.chevY, b.chevY), j({ titreAvant: b.titleTop, titre0: s[0]?.titleTop, chevronAvant: b.chevY, chevron0: s[0]?.chevY }));
    // CA-21 : la carte du kit, même ouverture ; sa transition de grid-template-rows est lue par getAnimations().
    const card = await page.evaluate(async () => {
      const el = document.querySelector('#qa-card'), btn = el.querySelector('.lc-card-header__toggle');
      btn.click();
      for (let n = 0; n < 60 && !el.getAnimations({ subtree: true }).some((x) => x.transitionProperty === 'grid-template-rows'); n++) await new Promise((res) => requestAnimationFrame(res));
      const anims = el.getAnimations({ subtree: true });
      anims.forEach((x) => x.pause());
      const tr = anims.find((x) => x.transitionProperty === 'grid-template-rows');
      if (!tr) return { error: 'aucune transition de grid-template-rows sur le lc-card' };
      const timing = tr.effect.getTiming(), dur = timing.duration;
      const hs = [0, 0.25, 0.5, 0.75].map((f) => { anims.forEach((x) => { x.currentTime = f * dur; }); return el.getBoundingClientRect().height; });
      anims.forEach((x) => x.finish());
      await Q.raf();
      return { dur, easing: timing.easing, hs, final: el.getBoundingClientRect().height };
    });
    const nums = (e) => String(e ?? '').match(/-?[\d.]+(?:e-?\d+)?/g)?.map(Number) ?? [];
    const kind = (e) => String(e ?? '').replace(/[-\d.e\s,()]+/g, '');
    const sameCurve = nums(r.easing).length > 0 && kind(r.easing) === kind(card.easing) && nums(r.easing).every((x, k) => near(x, nums(card.easing)[k], 0.001));
    check('CA-21 (a) la durée et la courbe de l\'animation de la ligne sont celles de la transition du lc-card du harnais', card.error === undefined && near(r.dur, card.dur) && sameCurve, j({ ligne: { durée: r.dur, courbe: r.easing }, carte: { durée: card.dur, courbe: card.easing, erreur: card.error } }));
    const part = (h0, h, h1) => (h - h0) / (h1 - h0);
    const rowParts = [1, 2, 3].map((k) => part(b.h, s[k]?.h, a.h)), cardParts = [1, 2, 3].map((k) => part(card.hs?.[0], card.hs?.[k], card.final));
    check('CA-21 (b) à 25, 50 et 75 % de la durée, la part de hauteur gagnée par la ligne égale celle du lc-card (2 points près)', rowParts.every((p, k) => near(p, cardParts[k], 0.02)), j({ ligne: rowParts, carte: cardParts }));
    await page.close();
  }));

  // Repli de la ligne 1 (ouverte) : CA-16 (repli), CA-17.
  await sec('repli', () => withCtx('repli', DESK, async (c) => {
    const page = await open(c, COLLAPSED);
    const w = await witnesses(page);
    const r = await page.evaluate(() => Q.toggleAt(0, [0, 'end']));
    const s = r.samples ?? [], b = r.before ?? {}, a = r.after ?? {};
    check('CA-16 clic sur le bouton de repli d\'une carte ouverte : une animation de hauteur sur la ligne, de durée égale à --lc-disclosure-exit-duration (1 ms près)', r.count === 1 && near(r.dur, w.exit), j({ ...r, samples: undefined, témoin: w.exit }));
    check('CA-17 repli : à currentTime = 0 la hauteur est celle d\'avant le clic ; à durée - 1 ms, celle d\'une fois l\'animation finie', near(s[0]?.h, b.h) && near(s[1]?.h, a.h) && a.h < b.h - 1, j({ avant: b.h, t0: s[0]?.h, finMoins1: s[1]?.h, finie: a.h }));
    await page.close();
  }));

  // CA-22 : une fois l'animation (réelle, non pausée) finie.
  await sec('CA-22', () => withCtx('CA-22', DESK, async (c) => {
    const page = await open(c, COLLAPSED);
    await page.evaluate(() => Q.toggle(Q.rows()[2])?.click());
    await page.waitForFunction(() => Q.toggle(Q.rows()[2])?.getAttribute('aria-expanded') === 'true', null, { timeout: 3000 }).catch(() => {});
    await calm(page, 200);
    await page.keyboard.press('Shift'); // le focus donné par script est alors « focus-visible » comme au clavier
    const r = await page.evaluate(() => {
      const row = Q.rows()[2], input = row && Q.fields(row)[0];
      if (!row || !input) return { expanded: null };
      input.focus();
      const cs = getComputedStyle(input), g = parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset), box = input.getBoundingClientRect(), rect = row.getBoundingClientRect();
      return {
        expanded: Q.toggle(row)?.getAttribute('aria-expanded'), toggling: row.hasAttribute('data-lc-toggling'), heightStyle: row.style.height, overflow: getComputedStyle(row).overflow,
        heightAnims: row.getAnimations().filter((a) => a.effect.getKeyframes().some((k) => 'height' in k)).length,
        ring: g, inside: box.left - g >= rect.left - 0.5 && box.right + g <= rect.right + 0.5 && box.top - g >= rect.top - 0.5 && box.bottom + g <= rect.bottom + 0.5,
      };
    });
    check('CA-22 une fois l\'animation finie : plus de data-lc-toggling, plus d\'animation de hauteur, style sans height, overflow visible', r.expanded === 'true' && r.toggling === false && r.heightAnims === 0 && r.heightStyle === '' && r.overflow === 'visible', j(r));
    check('CA-22 le rectangle d\'un champ qui a le focus, agrandi de son anneau, est contenu dans celui de la carte', r.expanded === 'true' && r.ring > 0 && r.inside === true, j(r));
    await page.close();
  }));

  // CA-23 : mouvement réduit.
  await sec('CA-23', () => withCtx('CA-23', { ...DESK, reducedMotion: 'reduce' }, async (c) => {
    const page = await open(c, COLLAPSED);
    const r = await page.evaluate(async () => {
      const row = Q.rows()[2];
      if (!row) return { error: 'ligne 3 introuvable' };
      const before = row.getBoundingClientRect().height;
      const list = await Q.hold(() => Q.toggle(row)?.click());
      const next = { expanded: Q.toggle(row)?.getAttribute('aria-expanded'), h: row.getBoundingClientRect().height };
      for (let n = 0; n < 120 && (row.hasAttribute('data-lc-toggling') || row.getAnimations().length > 0); n++) await new Promise((res) => requestAnimationFrame(res)); // l'état est final quand data-lc-toggling a disparu et que la ligne n'a plus d'animation
      await Q.raf();
      const chev = row.querySelector('.lc-table__card-chevron');
      return { before, anims: Q.heightAnims(list, row).length, next, settled: row.getBoundingClientRect().height, chevron: chev ? getComputedStyle(chev).transitionDuration : null };
    });
    check('CA-23 mouvement réduit : aucune animation de hauteur créée après le clic ; à l\'image suivante aria-expanded et hauteur sont ceux de l\'état final', r.error === undefined && r.anims === 0 && r.next?.expanded === 'true' && r.next.h > r.before + 1 && near(r.next.h, r.settled), j(r));
    check('CA-23 mouvement réduit : la transition-duration calculée du chevron est d\'au plus 0,01 ms (règle globale du kit, base.css)', typeof r.chevron === 'string' && r.chevron.split(',').every((d) => (/ms$/.test(d.trim()) ? parseFloat(d) : parseFloat(d) * 1000) <= 0.01), j({ chevron: r.chevron }));
    await page.close();
  }));

  // CA-24 : second clic en cours d'ouverture.
  await sec('CA-24', () => withCtx('CA-24', DESK, async (c) => {
    const page = await open(c, COLLAPSED);
    const r = await page.evaluate(async () => {
      const row = Q.rows()[2];
      if (!row) return { error: 'ligne 3 introuvable' };
      const closed = Q.measure(row);
      const first = await Q.hold(() => Q.toggle(row)?.click());
      const anims = Q.heightAnims(first, row);
      if (!anims.length) return { error: 'aucune animation de hauteur au premier clic', closed };
      const dur = anims[0].anim.effect.getTiming().duration;
      Q.setT(first, dur / 2);
      const mid = Q.measure(row);
      const second = await Q.hold(() => Q.toggle(row)?.click());
      if (!Q.heightAnims(second, row).length) return { error: 'aucune animation de hauteur au second clic', closed, mid };
      Q.setT(second, 0);
      const start = Q.measure(row);
      Q.setT(second, dur - 1);
      const end = Q.measure(row);
      return { closed, mid, start, end };
    });
    check('CA-24 second clic à la moitié de l\'ouverture : à currentTime = 0 des nouvelles animations, la hauteur égale celle d\'avant le clic', r.error === undefined && near(r.start?.h, r.mid?.h), j({ avant: r.mid?.h, après: r.start?.h, erreur: r.error }));
    check('CA-24 second clic : l\'opacité du premier champ et celle du résumé sont les mêmes qu\'avant le clic (0,02 près)', r.error === undefined && near(r.start?.fOp, r.mid?.fOp, 0.02) && near(r.start?.sOp, r.mid?.sOp, 0.02), j({ champ: [r.mid?.fOp, r.start?.fOp], résumé: [r.mid?.sOp, r.start?.sOp] }));
    check('CA-24 second clic : à durée - 1 ms, la hauteur est la hauteur repliée (1 px près)', r.error === undefined && near(r.end?.h, r.closed?.h), j({ repliée: r.closed?.h, fin: r.end?.h }));
    await page.close();
  }));

  // CA-25 : 35 lignes d'un coup, plafond de 30.
  await sec('CA-25', () => withCtx('CA-25', DESK, async (c) => {
    const page = await open(c);
    await page.evaluate(async () => { window.__qa.load(35); await Q.raf(); await Q.raf(); });
    await calm(page, 200);
    const r = await page.evaluate(async () => {
      const keys = window.__qa.keys(), from = window.__hold.all.length;
      window.__qa.setCollapsed(keys);
      await Q.raf(); await Q.raf(); await Q.raf();
      const rows = Q.rows();
      const animated = window.__hold.all.slice(from).filter((x) => x.el.classList?.contains('lc-table__row') && x.props.includes('height')).map((x) => rows.indexOf(x.el));
      return { rows: rows.length, animated: [...new Set(animated)].sort((a, b) => a - b), count: animated.length };
    });
    await calm(page, 300);
    const end = await page.evaluate(() => { const rows = Q.rows(); return { rows: rows.length, collapsed: rows.filter((x) => x.classList.contains('lc-table__row--collapsed') && Q.toggle(x)?.getAttribute('aria-expanded') === 'false' && !x.hasAttribute('data-lc-toggling')).length }; });
    check('CA-25 collapsedRows change pour 35 lignes d\'un coup : exactement 30 animations de ligne, sur les 30 premières lignes', r.rows === 35 && r.count === 30 && r.animated.length === 30 && r.animated.every((x, k) => x === k), j(r));
    check('CA-25 les 35 lignes sont dans leur état final (repliées, sans data-lc-toggling) une fois les animations finies', end.rows === 35 && end.collapsed === 35, j(end));
    await page.close();
  }));
}

// ====================== T0b : le reste des critères (harnais riche : QA/Data/Table cards, Form · Select · NoCards · NoSummary) ======================
const FORM = 'qa-data-table-cards--form', SELECT = 'qa-data-table-cards--select', NOCARDS = 'qa-data-table-cards--no-cards', NOSUMMARY = 'qa-data-table-cards--no-summary';
// Posé avant le chargement : compte les ResizeObserver construits par le code du tableau (une trame de la pile dans table.component ou table-shared) ; ceux de Storybook et des autres composants sont exclus.
const ROINIT = () => {
  const ro = (window.__ro = { tables: 0, created: 0 }), Original = window.ResizeObserver;
  window.ResizeObserver = class extends Original {
    constructor(callback) { super(callback); ro.created += 1; if (/table[.-](component|shared)/.test(new Error().stack ?? '')) ro.tables += 1; }
  };
};
const setWidth = async (page, px) => { await page.evaluate(async (w) => { window.__qa.setWidth(w); await Q.raf(); await Q.raf(); }, px); await calm(page, 100); };
const lens = (page) => page.evaluate(() => ({ s2: Q.len('--lc-sys-space-2'), s3: Q.len('--lc-sys-space-3'), s4: Q.len('--lc-sys-space-4'), thick: Q.len('--lc-sys-border-width-thick'), error: Q.color('--lc-sys-color-error'), hit: Q.len('--lc-button-hit-size') || 44 }));
/** Parcours au clavier depuis le début du document ; les éléments atteints sont gardés dans window.__seq. */
async function tabWalk(page, max = 90) {
  await page.evaluate(() => { document.activeElement?.blur?.(); window.__seq = []; });
  for (let n = 0; n < max; n++) {
    await page.keyboard.press('Tab');
    const done = await page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body || a === document.documentElement || window.__seq.includes(a)) return true; window.__seq.push(a); return false; });
    if (done) break;
  }
}
const rowSel = 'lc-table .lc-table__row';

// ---------- présentation et état : CA-2, CA-4 à CA-10, CA-12 à CA-14, CA-26, CA-27 ----------
async function presentationMore() {
  await withCtx('CA-2', DESK, async (c) => {
    const read = async (id) => { const page = await open(c, id, { init: ROINIT }); const r = await page.evaluate(() => ({ observers: window.__ro.tables, tous: window.__ro.created, display: getComputedStyle(document.querySelector('lc-table tbody tr')).display, containerType: getComputedStyle(document.querySelector('lc-table')).containerType })); await page.close(); return r; };
    const plain = await read(NOCARDS), cards = await read(FORM);
    check('CA-2 sans cards, conteneur de 390 px : une ligne de données est table-row, l\'hôte a container-type normal et un seul ResizeObserver est construit par le code du tableau', plain.display === 'table-row' && plain.containerType === 'normal' && plain.observers === 1, j(plain));
    check('CA-2 avec cards : deux ResizeObserver sont construits par le code du tableau (celui d\'aujourd\'hui et celui de l\'hôte)', cards.display === 'flex' && cards.observers === 2, j(cards));
  });

  await withCtx('CA-4', DESK, async (c) => {
    const page = await open(c, FORM);
    await setWidth(page, 600);
    const d = await page.evaluate(() => ({ view: innerWidth, row: getComputedStyle(Q.rows()[0]).display }));
    check('CA-4 fenêtre de 1 280 px, conteneur de 600 px : le display calculé d\'une ligne de données est flex (cartes)', d.view === 1280 && d.row === 'flex', j(d));
    await page.close();
  });

  await withCtx('CA-5', DESK, async (c) => {
    const page = await open(c, FORM);
    await page.locator(rowSel).nth(2).locator('input').first().fill('saisie');
    await page.evaluate(() => { window.__keep = Q.rows()[2].querySelector('input'); });
    await setWidth(page, 800);
    const mid = await page.evaluate(() => ({ display: getComputedStyle(Q.rows()[2]).display }));
    await setWidth(page, 390);
    const r = await page.evaluate(() => ({ display: getComputedStyle(Q.rows()[2]).display, same: window.__keep === Q.rows()[2].querySelector('input'), connected: window.__keep.isConnected, value: window.__keep.value }));
    check('CA-5 un champ saisi, gardé en référence : même nœud et même valeur après 390 px, 800 px, puis 390 px', mid.display === 'table-row' && r.display === 'flex' && r.same && r.connected && r.value === 'saisie', j({ mid, ...r }));
    await page.close();
  });

  await withCtx('CA-6', DESK, async (c) => {
    const page = await open(c, FORM, { width: 1280 });
    const r = await page.evaluate(() => {
      const rows = Q.rows(), head = [...document.querySelectorAll('lc-table thead tr')][0];
      const shownCells = (tr) => [...tr.children].filter((x) => getComputedStyle(x).display !== 'none');
      const hidden = (el) => el && getComputedStyle(el).display === 'none';
      const headCells = shownCells(head);
      const lefts = rows.map((row) => shownCells(row).map((x) => x.getBoundingClientRect().left));
      const actionTitle = [...head.children].find((th) => /Retirer/.test(th.textContent ?? ''));
      const inner = actionTitle && [actionTitle, ...actionTitle.querySelectorAll('*')].reverse().find((e) => e.textContent.trim() === 'Retirer');
      const ib = inner?.getBoundingClientRect();
      const act = rows.map((row) => { const td = row.querySelector('td.lc-table__cell--card-action'), b = td?.querySelector('button')?.getBoundingClientRect(), t = td?.getBoundingClientRect(); return !!b && !!t && b.left >= t.left - 0.5 && b.right <= t.right + 0.5 && b.top >= t.top - 0.5 && b.bottom <= t.bottom + 0.5; });
      return {
        display: getComputedStyle(rows[0]).display, rows: rows.length,
        headerHidden: hidden(head.querySelector('.lc-table__card-header')), rowsHidden: rows.map((row) => hidden(row.querySelector('td.lc-table__card-header'))),
        aligned: lefts.map((l) => l.length === headCells.length && l.every((x, k) => Math.abs(x - headCells[k].getBoundingClientRect().left) <= 1)),
        act, actionTitle: ib ? { w: ib.width, h: ib.height, text: inner.textContent.trim() } : null,
      };
    });
    check('CA-6 en tableau : la tête de carte a un display calculé none dans chaque ligne et dans la rangée de titres', r.display === 'table-row' && r.rows === 5 && r.headerHidden === true && r.rowsHidden.every(Boolean), j(r));
    check('CA-6 en tableau : le bord gauche de la cellule affichée de rang k de chaque ligne est celui du titre affiché de rang k', r.aligned.length === 5 && r.aligned.every(Boolean), j(r.aligned));
    check('CA-6 en tableau : l\'action est dans sa colonne, sa boîte incluse dans celle de sa cellule', r.act.length === 5 && r.act.every(Boolean), j(r.act));
    check('CA-6 en tableau : le titre de la colonne d\'action a une boîte d\'au plus 1 px sur 1 px et un texte non vide', !!r.actionTitle && r.actionTitle.w <= 1 && r.actionTitle.h <= 1 && r.actionTitle.text.length > 0, j(r.actionTitle));
    await page.close();
  });

  await withCtx('CA-7', DESK, async (c) => {
    const page = await open(c, FORM, { width: 1280 });
    await tabWalk(page);
    const r = await page.evaluate(() => { const row = Q.rows()[3], inputs = [...row.querySelectorAll('td input')]; return { collapsed: row.classList.contains('lc-table__row--collapsed'), display: getComputedStyle(row).display, n: inputs.length, visible: inputs.every((i) => i.checkVisibility() && i.getBoundingClientRect().height > 0), reached: inputs.filter((i) => window.__seq.includes(i)).length }; });
    check('CA-7 en tableau, la ligne 4 dont la clé est dans collapsedRows : tous ses champs sont visibles et atteints par Tab', r.collapsed && r.display === 'table-row' && r.n >= 5 && r.visible && r.reached === r.n, j(r));
    await page.close();
  });

  await withCtx('CA-8', DESK, async (c) => {
    const page = await open(c, FORM, { width: 1280 });
    const names = [['textbox', 'Nom'], ['textbox', 'Valeur'], ['textbox', 'Note'], ['textbox', 'Détail'], ['combobox', 'Choix']];
    const found = {};
    for (const [role, name] of names) found[name] = await page.getByRole(role, { name, exact: true }).count();
    const r = await page.evaluate(() => { const labels = [...document.querySelectorAll('lc-table tbody .lc-form-field__label')]; return { n: labels.length, small: labels.filter((l) => { const b = l.getBoundingClientRect(); return b.width <= 1 && b.height <= 1 && getComputedStyle(l).display !== 'none'; }).length }; });
    check('CA-8 en tableau : chaque .lc-form-field__label a une boîte d\'au plus 1 px sur 1 px sans être en display: none', r.n === 25 && r.small === r.n, j(r));
    check('CA-8 en tableau : chaque contrôle est trouvé par son rôle et son libellé comme nom accessible (cinq lignes)', names.every(([, name]) => found[name] === 5), j(found));
    await setWidth(page, 390);
    const cards = await page.evaluate(() => Q.rows().filter((row) => !row.classList.contains('lc-table__row--collapsed')).map((row) => Q.cells(row).filter((td) => td.querySelector('.lc-form-field__label')).map((td) => { const l = td.querySelector('.lc-form-field__label').getBoundingClientRect(), k = Q.control(td).getBoundingClientRect(); return l.height > 1 && l.bottom <= k.top + 0.5; })).flat());
    check('CA-8 en cartes : chaque libellé est visible, son bord bas au-dessus du bord haut de son contrôle', cards.length === 20 && cards.every(Boolean), j(cards));
    await page.close();
  });

  await withCtx('CA-9', DESK, async (c) => {
    const page = await open(c, FORM, { width: 1280 });
    const snap = () => page.evaluate(() => { const row = Q.rows()[1]; return { invalid: row.querySelectorAll('[aria-invalid="true"]').length, display: getComputedStyle(row).display, tops: [...row.children].filter((td) => getComputedStyle(td).display !== 'none').map((td) => (Q.control(td) ?? td.querySelector('button'))?.getBoundingClientRect().top).filter((t) => t !== undefined), widths: [...document.querySelectorAll('lc-table thead th')].map((th) => Math.round(th.getBoundingClientRect().width * 10) / 10) }; });
    const withError = await snap();
    await page.evaluate(() => window.__qa.setError('r2', false));
    await calm(page, 100);
    const without = await snap();
    check('CA-9 en tableau, ligne en erreur : le haut du contrôle en erreur, des autres contrôles et du bouton d\'action sont égaux (1 px près)', withError.invalid === 1 && withError.display === 'table-row' && withError.tops.length >= 6 && withError.tops.every((t) => Math.abs(t - withError.tops[0]) <= 1), j(withError));
    check('CA-9 en tableau : la largeur de chaque colonne est la même avec et sans erreur sur la ligne (1 px près)', withError.invalid === 1 && without.invalid === 0 && withError.widths.length === without.widths.length && withError.widths.every((w, k) => Math.abs(w - without.widths[k]) <= 1), j({ avec: withError.widths, sans: without.widths }));
    await page.close();
  });

  await withCtx('CA-10', DESK, async (c) => {
    const page = await open(c, FORM);
    const r = await page.evaluate(() => {
      const widths = [128, 96, 160, 160, 160, 128].map((px) => px * parseFloat(getComputedStyle(document.documentElement).fontSize) / 16);
      const rows = Q.rows().filter((row) => !row.classList.contains('lc-table__row--collapsed'));
      const a = rows.map((row) => Q.cells(row).map((td, k) => td.getBoundingClientRect().width >= widths[k] - 0.5));
      const b = rows.map((row) => { const t = Q.r(row.querySelector('button.lc-table__card-toggle')), act = Q.r(row.querySelector('td.lc-table__card-header .lc-table__card-action button')), col = row.querySelector('td.lc-table__cell--card-action'); return { centre: !!act && Math.abs(act.cy - t.cy) <= 1, droite: !!act && act.left >= t.right - 0.5, colonne: !!col && getComputedStyle(col).display === 'none' }; });
      const textRect = (root, want) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) if (n.textContent.trim() === want) { const rg = document.createRange(); rg.selectNodeContents(n); return rg.getBoundingClientRect(); } return null; };
      const free = Q.cells(rows[0]).at(-1), title = textRect(free, 'Libre'), value = textRect(free, 'Libre 1'), td = free.getBoundingClientRect();
      return { a, b, free: { title: title && { top: title.top, bottom: title.bottom }, value: value && { top: value.top }, cell: !!td } };
    });
    check('CA-10 (a) en cartes : chaque cellule de champ a une largeur au moins égale à la width de sa colonne', r.a.length === 4 && r.a.every((cells) => cells.length === 6 && cells.every(Boolean)), j(r.a));
    check('CA-10 (b) l\'action de la tête a le même centre vertical que le bouton de repli, son bord gauche à droite du bord droit du bouton, et la cellule de la colonne d\'action est display: none', r.b.length === 4 && r.b.every((x) => x.centre && x.droite && x.colonne), j(r.b));
    check('CA-10 (c) une cellule sans lc-form-field affiche le titre de sa colonne au-dessus de sa valeur', !!r.free.title && !!r.free.value && r.free.title.bottom <= r.free.value.top + 0.5, j(r.free));
    await page.close();
  });

  await withCtx('CA-12', DESK, async (c) => {
    const page = await open(c, FORM);
    await page.evaluate(() => window.__qa.setCollapsed([]));
    await calm(page, 150);
    const r = await page.evaluate(() => Q.rows().map((row) => ({ expanded: Q.toggle(row).getAttribute('aria-expanded'), fields: Q.cells(row).length, controls: [...row.querySelectorAll('td input')].filter((i) => i.getBoundingClientRect().height > 0).length })));
    check('CA-12 collapsedRows vide : tous les champs de toutes les cartes sont visibles et chaque bouton de repli porte aria-expanded="true"', r.length === 5 && r.every((x) => x.expanded === 'true' && x.fields === 6 && x.controls >= 5), j(r));
    await page.close();
  });

  await withCtx('CA-13', DESK, async (c) => {
    const page = await open(c, FORM);
    await calm(page, 200);
    await tabWalk(page);
    const r = await page.evaluate(() => { const row = Q.rows()[3], inputs = [...row.querySelectorAll('td input')]; return { collapsed: row.classList.contains('lc-table__row--collapsed'), expanded: Q.toggle(row).getAttribute('aria-expanded'), toggling: row.hasAttribute('data-lc-toggling'), inputs: inputs.length, reached: inputs.filter((i) => window.__seq.includes(i)).length, visible: inputs.filter((i) => i.checkVisibility()).length }; });
    const roles = {};
    for (const name of ['Nom', 'Valeur', 'Note', 'Détail']) roles[name] = await page.getByRole('textbox', { name, exact: true }).count();
    check('CA-13 une clé dans collapsedRows, animation finie : aria-expanded="false", aucun champ de la carte dans la séquence de Tab', r.collapsed && r.expanded === 'false' && !r.toggling && r.inputs >= 5 && r.reached === 0 && r.visible === 0, j(r));
    check('CA-13 aucun contrôle de la carte repliée n\'est trouvé par son rôle (quatre cartes ouvertes sur cinq)', Object.values(roles).every((n) => n === 4), j(roles));
    await page.close();
  });

  await withCtx('CA-14', DESK, async (c) => {
    const page = await open(c, FORM);
    await calm(page, 200);
    const state = () => page.evaluate(() => ({ events: window.__qa.events.length, collapsed: Q.rows().map((row) => Q.toggle(row).getAttribute('aria-expanded')) }));
    const before = await state();
    await setWidth(page, 800);
    await setWidth(page, 390);
    const after = await state();
    check('CA-14 un passage de 390 à 800 px puis un retour n\'ajoute rien aux changements de collapsedRows reçus ; la carte repliée avant l\'est après', before.events === 0 && after.events === 0 && before.collapsed[3] === 'false' && after.collapsed.join() === before.collapsed.join(), j({ before, after }));
    await page.close();
  });

  await withCtx('CA-26', DESK, async (c) => {
    const page = await open(c, FORM);
    await calm(page, 200);
    const r = await page.evaluate(() => { const t = (row) => getComputedStyle(row.querySelector('.lc-table__card-chevron')).transform; const m = (s) => s.match(/matrix\(([^)]+)\)/)?.[1].split(',').map(Number); return { collapsed: t(Q.rows()[3]), open: t(Q.rows()[0]), m: m(t(Q.rows()[0])) }; });
    check('CA-26 la transformation du chevron d\'une carte repliée est none ; celle d\'une carte ouverte est une matrice dont a et d valent -1 (0,01 près)', r.collapsed === 'none' && !!r.m && near(r.m[0], -1, 0.01) && near(r.m[3], -1, 0.01), j(r));
    await page.close();
  });

  await withCtx('CA-27', DESK, async (c) => {
    const page = await open(c, FORM);
    await page.evaluate(() => Q.toggle(Q.rows()[3]).click());
    await page.waitForFunction(() => Q.toggle(Q.rows()[3]).getAttribute('aria-expanded') === 'true' && !Q.rows()[3].hasAttribute('data-lc-toggling'), null, { timeout: 4000 }).catch(() => undefined);
    const box = page.locator(rowSel).nth(3).locator('[role=combobox]');
    await box.scrollIntoViewIfNeeded();
    await box.focus();
    await page.keyboard.press('ArrowDown');
    await page.waitForSelector('[role=listbox]', { timeout: 3000 }).catch(() => undefined);
    await calm(page, 200);
    const r = await page.evaluate(() => {
      const panel = document.querySelector('[role=listbox]'), row = Q.rows()[3], ctl = row.querySelector('lc-combobox'), p = Q.r(panel), k = Q.r(ctl);
      if (!panel || !p) return { open: false };
      const hit = document.elementFromPoint(p.cx, p.cy);
      return { open: true, outside: !row.contains(panel), inView: p.top >= 0 && p.bottom <= innerHeight && p.left >= 0 && p.right <= innerWidth, hit: !!hit && panel.contains(hit), touch: Math.min(Math.abs(p.top - k.bottom), Math.abs(p.bottom - k.top)) };
    });
    check('CA-27 carte qui vient de s\'ouvrir : la liste du lc-combobox n\'est pas dans la ligne, est dans la fenêtre, reçoit le point central et touche le contrôle (2 px près)', r.open && r.outside && r.inView && r.hit && r.touch <= 2, j(r));
    await page.close();
  });
}

// ---------- focus et clavier : CA-28 à CA-30 ----------
async function keyboard() {
  await withCtx('CA-28', DESK, async (c) => {
    const page = await open(c, FORM);
    await calm(page, 200);
    await tabWalk(page);
    const r = await page.evaluate(() => {
      const seq = window.__seq, i = seq.indexOf(Q.scroll()), before = i < 0 ? [] : seq.slice(0, i), after = (i < 0 ? seq : seq.slice(i + 1)).filter((x) => x.closest('lc-table'));
      const exp = [];
      for (const row of Q.rows()) {
        exp.push(row.querySelector('button.lc-table__card-toggle'), row.querySelector('td.lc-table__card-header .lc-table__card-action button'));
        if (!row.classList.contains('lc-table__row--collapsed')) for (const td of Q.cells(row)) exp.push(...td.querySelectorAll('input'));
      }
      return { scrollIndex: i, avant: before.map(Q.describe), tout: Q.describe(Q.all()), beforeOk: before.length === 1 && before[0] === Q.all(), afterOk: after.length === 30 && after.length === exp.length && after.every((x, k) => x === exp[k]), reçu: after.slice(0, 12).map(Q.describe), attendu: exp.slice(0, 12).map(Q.describe), n: [after.length, exp.length] };
    });
    check('CA-28 en cartes, avant .lc-table__scroll : le seul arrêt du tableau est « Tout replier »', r.scrollIndex >= 0 && r.beforeOk, j({ scrollIndex: r.scrollIndex, avant: r.avant, tout: r.tout }));
    check('CA-28 en cartes, après .lc-table__scroll : par carte bouton de repli, action, champs de la carte ouverte dans l\'ordre des colonnes ; carte repliée : bouton de repli, action', r.scrollIndex >= 0 && r.afterOk, j({ n: r.n, reçu: r.reçu, attendu: r.attendu }));
    await page.close();
  });

  await withCtx('CA-28 tableau', DESK, async (c) => {
    const page = await open(c, SELECT, { width: 1280 });
    await calm(page, 200);
    await tabWalk(page);
    const r = await page.evaluate(() => {
      const seq = window.__seq, i = seq.indexOf(Q.scroll()), after = (i < 0 ? seq : seq.slice(i + 1)).filter((x) => x.closest('lc-table'));
      const exp = [...document.querySelectorAll('lc-table thead th')].filter((th) => getComputedStyle(th).display !== 'none').flatMap((th) => [...th.querySelectorAll('input, button')]);
      for (const row of Q.rows()) for (const td of [...row.children].filter((x) => getComputedStyle(x).display !== 'none')) exp.push(...td.querySelectorAll('input, button'));
      return { display: getComputedStyle(Q.rows()[0]).display, scrollIndex: i, avant: i, afterOk: after.length === 37 && after.length === exp.length && after.every((x, k) => x === exp[k]), reçu: after.slice(0, 10).map(Q.describe), attendu: exp.slice(0, 10).map(Q.describe), n: [after.length, exp.length], boutonTout: seq.some((x) => x === Q.all()) };
    });
    check('CA-28 en tableau, variante avec cases et tri, après .lc-table__scroll : boutons de tri et case d\'en-tête, puis par ligne la case, les champs dans l\'ordre des colonnes, l\'action à sa place', r.display === 'table-row' && r.scrollIndex === 0 && r.afterOk && !r.boutonTout, j(r));
    await page.close();
  });

  // CA-29 : le focus suit le passage d'une présentation à l'autre.
  const focusCase = async (label, id, from, to, focus, target) => withCtx(`CA-29 ${label}`, DESK, async (c) => {
    const page = await open(c, id, { width: from });
    await calm(page, 150);
    const focused = await page.evaluate(focus);
    await setWidth(page, to);
    const ok = await page.waitForFunction(`(${target})() === document.activeElement`, null, { timeout: 2500 }).then(() => true).catch(() => false);
    const got = await page.evaluate(`(() => ({ actif: Q.describe(document.activeElement), attendu: Q.describe((${target})()) }))()`);
    check(`CA-29 ${label}`, focused === true && ok, j({ focusInitial: focused, ...got }));
    await page.close();
  });
  await focusCase('cartes vers tableau : focus sur le bouton de repli d\'une ligne, le focus va sur le premier élément atteignable de cette ligne', FORM, 390, 1280,
    () => { Q.toggle(Q.rows()[1]).focus(); return document.activeElement === Q.toggle(Q.rows()[1]); }, () => Q.firstReachable(Q.rows()[1]));
  await focusCase('cartes vers tableau : focus sur l\'action de la tête, le focus va sur l\'action de la colonne de cette ligne', FORM, 390, 1280,
    () => { const b = Q.rows()[1].querySelector('td.lc-table__card-header .lc-table__card-action button'); b.focus(); return document.activeElement === b; }, () => Q.rows()[1].querySelector('td.lc-table__cell--card-action button'));
  await focusCase('tableau vers cartes : focus sur l\'action de la colonne, le focus va sur l\'action de la tête', FORM, 1280, 390,
    () => { const b = Q.rows()[1].querySelector('td.lc-table__cell--card-action button'); b.focus(); return document.activeElement === b; }, () => Q.rows()[1].querySelector('td.lc-table__card-header .lc-table__card-action button'));
  await focusCase('tableau vers cartes : focus sur un champ d\'une ligne repliée, le focus va sur le bouton de repli de cette ligne', FORM, 1280, 390,
    () => { const i = Q.rows()[3].querySelector('td input'); i.focus(); return document.activeElement === i; }, () => Q.toggle(Q.rows()[3]));
  await focusCase('tableau vers cartes : focus sur la case à cocher d\'une ligne, le focus va sur le bouton de repli de cette ligne', SELECT, 1280, 390,
    () => { const i = Q.rows()[2].querySelector('input[type=checkbox]'); i.focus(); return document.activeElement === i; }, () => Q.toggle(Q.rows()[2]));
  await focusCase('cartes vers tableau : focus sur « Tout replier », le focus va sur .lc-table__scroll', FORM, 390, 1280,
    () => { Q.all()?.focus(); return document.activeElement === Q.all(); }, () => Q.scroll());
  await focusCase('tableau vers cartes : focus sur un bouton de tri, le focus va sur .lc-table__scroll', SELECT, 1280, 390,
    () => { const b = document.querySelector('lc-table thead th button'); b.focus(); return document.activeElement === b; }, () => Q.scroll());

  // CA-30 : retrait d'une ligne qui a le focus.
  for (const [mode, width] of [['cartes', 390], ['tableau', 1280]]) {
    for (const [label, index, only, want] of [['une ligne du milieu : le focus va sur la ligne suivante', 1, false, 'next'], ['la dernière ligne : le focus va sur la précédente', 4, false, 'prev'], ['la seule ligne : le focus va sur .lc-table__scroll', 0, true, 'scroll']]) {
      await withCtx(`CA-30 ${mode} ${label}`, DESK, async (c) => {
        const page = await open(c, FORM, { width });
        await calm(page, 150);
        if (only) { await page.evaluate(async () => { window.__qa.reduceTo(1); await Q.raf(); await Q.raf(); }); await calm(page, 150); }
        const start = await page.evaluate(({ index, width }) => {
          const rows = Q.rows(), row = rows[index], sel = width < 800 ? 'td.lc-table__card-header .lc-table__card-action button' : 'td.lc-table__cell--card-action button', b = row.querySelector(sel);
          window.__gone = { row, next: rows[index + 1] ?? null, prev: rows[index - 1] ?? null };
          b.focus();
          return { rows: rows.length, focus: document.activeElement === b };
        }, { index, width });
        await page.keyboard.press('Enter');
        const left = await page.waitForFunction(() => !window.__gone.row.isConnected, null, { timeout: 4000 }).then(() => true).catch(() => false);
        await calm(page, 150);
        const r = await page.evaluate((want) => { const g = window.__gone, target = want === 'scroll' ? Q.scroll() : Q.firstReachable(want === 'next' ? g.next : g.prev); return { cible: Q.describe(target), actif: Q.describe(document.activeElement), ok: !!target && document.activeElement === target }; }, want);
        check(`CA-30 en ${mode}, retrait par Entrée sur l'action de ${label}`, start.focus && left && r.ok, j({ ...start, sortie: left, ...r }));
        await page.close();
      });
    }
  }
}

// ---------- état et mode : CA-50, CA-51, CA-53, CA-54 ----------
async function modes() {
  await withCtx('CA-50', DESK, async (c) => {
    const page = await open(c, SELECT, { width: 1280 });
    await page.evaluate(async () => { window.__qa.setSort('name', 'asc'); window.__qa.setSelection(['r3']); await Q.raf(); await Q.raf(); });
    await calm(page, 150);
    const read = () => page.evaluate(() => ({ display: getComputedStyle(Q.rows()[0]).display, order: Q.rows().map((row) => row.querySelector('.title')?.textContent), expanded: Q.rows().map((row) => Q.toggle(row)?.getAttribute('aria-expanded')), checked: Q.rows().map((row) => row.querySelector('input[type=checkbox]')?.checked), thead: getComputedStyle(document.querySelector('lc-table thead')).display, events: window.__qa.events.length, sorts: window.__qa.sorts.length, selections: window.__qa.selections.length }));
    const table = await read();
    await setWidth(page, 390);
    const cards = await read();
    await tabWalk(page);
    const reach = await page.evaluate(() => ({ boxes: window.__seq.filter((x) => x.matches('input[type=checkbox]')).length, sorts: window.__seq.filter((x) => x.closest('thead')).length }));
    const roles = { checkbox: await page.getByRole('checkbox').count(), tri: await page.getByRole('button', { name: 'Nom', exact: true }).count() };
    await setWidth(page, 1280);
    const back = await read();
    const order = ['Ligne 2', 'Ligne 3', 'Ligne 4', 'Ligne 5', 'Ligne 1'];
    check('CA-50 variante avec cases et tri, triée, r3 cochée, r4 repliée : en tableau l\'ordre est celui du tri', table.display === 'table-row' && table.order.join() === order.join() && table.checked.join() === 'false,true,false,false,false', j(table));
    check('CA-50 passage en cartes : thead est display: none, les cartes sont dans l\'ordre trié, la carte repliée est à sa place dans cet ordre', cards.display === 'flex' && cards.thead === 'none' && cards.order.join() === order.join() && cards.expanded.join() === 'true,true,false,true,true', j(cards));
    check('CA-50 en cartes : aucune case ni bouton de tri atteint par Tab ni trouvé par getByRole', cards.display === 'flex' && reach.boxes === 0 && reach.sorts === 0 && roles.checkbox === 0 && roles.tri === 0, j({ reach, roles }));
    check('CA-50 retour en tableau : même tri, même ligne cochée, et rien n\'a été émis sur sort ni selection', back.display === 'table-row' && back.order.join() === order.join() && back.checked.join() === 'false,true,false,false,false' && back.sorts === 0 && back.selections === 0 && back.events === 0, j(back));
    await page.close();
  });

  await withCtx('CA-51', DESK, async (c) => {
    const page = await open(c, FORM);
    await calm(page, 200);
    const btn = (name) => page.getByRole('button', { name, exact: true });
    const geom = (hiddenCaption) => page.evaluate(async (hidden) => {
      window.__qa.setCaptionHidden(hidden); await Q.raf(); await Q.raf();
      const b = Q.all(), rb = Q.r(b), rows = Q.rows(), s = Q.r(Q.scroll()), first = Q.r(rows[0]), bar = document.querySelector('.lc-table__cards-bar');
      return b ? { visible: b.checkVisibility(), h: rb.h, droit: rb.right - first.right, sous: s.top - rb.bottom, avant: rb.bottom <= first.top + 0.5, bar: !!bar } : { visible: false };
    }, hiddenCaption);
    const sp = await lens(page);
    const shownTitle = await geom(false), hiddenTitle = await geom(true);
    const ok = (g) => g.visible && g.h >= 44 && Math.abs(g.droit) <= 1 && Math.abs(g.sous - sp.s2) <= 1 && g.avant;
    check('CA-51 en cartes, titre affiché : « Tout replier » est affiché au-dessus de la première carte, d\'au moins 44 px, bord droit égal à celui des cartes, à space-2 de la zone du tableau', ok(shownTitle), j({ ...shownTitle, space2: sp.s2 }));
    check('CA-51 en cartes, titre masqué : même chose', ok(hiddenTitle), j({ ...hiddenTitle, space2: sp.s2 }));
    const keys = await page.evaluate(() => window.__qa.keys());
    const lastEvent = () => page.evaluate(() => window.__qa.events.at(-1));
    const name = () => page.evaluate(() => Q.all()?.textContent.trim());
    // Angular sans zone : le texte change au tick suivant ; attente sur le nom attendu, courte pour échouer par assertion.
    const named = async (want) => { await page.waitForFunction((w) => Q.all()?.textContent.trim() === w, want, { timeout: 1500 }).catch(() => undefined); return name(); };
    await btn('Tout replier').click({ timeout: 1500 }).catch(() => undefined);
    const e1 = await lastEvent(), n1 = await named('Tout déplier');
    await calm(page, 150);
    await btn('Tout déplier').click({ timeout: 1500 }).catch(() => undefined);
    const e2 = await lastEvent(), n2 = await named('Tout replier');
    check('CA-51 un clic sur « Tout replier » émet exactement les clés des lignes de data et le nom devient « Tout déplier » ; un second clic émet un ensemble vide', JSON.stringify([...(e1 ?? [])].sort()) === JSON.stringify([...keys].sort()) && n1 === 'Tout déplier' && Array.isArray(e2) && e2.length === 0 && n2 === 'Tout replier', j({ clés: keys, e1, n1, e2, n2 }));
    await calm(page, 150);
    await page.evaluate(async (keys) => { window.__qa.setCollapsed(keys.slice(1)); await Q.raf(); await Q.raf(); }, keys);
    const mixed = await named('Tout replier');
    await page.evaluate(async (keys) => { window.__qa.setCollapsed(keys); await Q.raf(); await Q.raf(); window.__qa.addRow(); await Q.raf(); await Q.raf(); }, keys);
    await calm(page, 200);
    await named('Tout replier');
    const added = await page.evaluate(() => ({ nom: Q.all()?.textContent.trim(), expanded: Q.toggle(Q.rows().at(-1))?.getAttribute('aria-expanded'), rows: Q.rows().length }));
    check('CA-51 une carte ouverte et les autres repliées : « Tout replier » ; une ligne ajoutée après tout replier est dépliée et le nom repasse à « Tout replier »', mixed === 'Tout replier' && added.nom === 'Tout replier' && added.expanded === 'true' && added.rows === 6, j({ mixed, added }));
    // Cas où la barre n'est pas affichée (le bouton n'est pas atteint par Tab non plus).
    const hidden = {};
    const state = async (key, fn) => { await page.evaluate(fn); await calm(page, 150); await tabWalk(page); hidden[key] = await page.evaluate(() => { const b = Q.all(); return { affiche: !!b && b.checkVisibility() && b.closest('.lc-table__cards-bar')?.checkVisibility() !== false, tab: window.__seq.includes(b) }; }); };
    await state('tableau', async () => { window.__qa.load(3); window.__qa.setWidth(1280); await Q.raf(); await Q.raf(); });
    await state('chargement', async () => { window.__qa.setWidth(390); window.__qa.setLoading(true); await Q.raf(); await Q.raf(); });
    await state('vide', async () => { window.__qa.setLoading(false); window.__qa.setEmpty(true); await Q.raf(); await Q.raf(); });
    await state('une seule ligne', async () => { window.__qa.setEmpty(false); window.__qa.reduceTo(1); await Q.raf(); await Q.raf(); });
    await state('retrait jusqu\'à une ligne', async () => { window.__qa.load(2); await Q.raf(); await Q.raf(); window.__qa.removeRow('r2'); await Q.raf(); await Q.raf(); });
    await page.evaluate(async () => { window.__qa.load(3); await Q.raf(); await Q.raf(); });
    await calm(page, 150);
    const shownAgain = await page.evaluate(() => { const b = Q.all(); return !!b && b.checkVisibility(); });
    check('CA-51 le bouton est affiché avec trois lignes en cartes, et ne l\'est ni atteint par Tab en tableau, pendant le chargement, dans l\'état vide, avec une seule ligne, après un retrait qui n\'en laisse qu\'une', shownAgain && Object.values(hidden).every((x) => !x.affiche && !x.tab), j({ shownAgain, hidden }));
    await page.close();
  });

  await withCtx('CA-53', { viewport: { width: 390, height: 800 } }, async (c) => {
    const page = await open(c, SELECT, { width: 1280 });
    await calm(page, 200);
    const r = await page.evaluate(() => {
      const row = Q.rows()[0], box = row.querySelector('input[type=checkbox]').closest('td'), first = box.nextElementSibling, cs = (el) => getComputedStyle(el);
      const heads = [...document.querySelectorAll('lc-table thead th')].filter((th) => cs(th).display !== 'none');
      const nameHead = heads.find((th) => /Nom/.test(th.textContent));
      return {
        display: cs(row).display, box: { pos: cs(box).position, inset: cs(box).insetInlineStart }, first: { pos: cs(first).position, inset: cs(first).insetInlineStart, hit: Q.len('--lc-button-hit-size') || 44 },
        heads: heads.map((th) => cs(th).position), size: cs(document.querySelector('lc-table')).getPropertyValue('--lc-table-sticky-start-size').trim(), nameW: nameHead.getBoundingClientRect().width, max: cs(Q.scroll()).maxBlockSize, win: innerWidth,
      };
    });
    check('CA-53 en tableau : la cellule de case est sticky avec inset-inline-start 0', r.display === 'table-row' && r.win === 390 && r.box.pos === 'sticky' && parseFloat(r.box.inset) === 0, j(r.box));
    check('CA-53 en tableau : la première cellule de données est sticky, inset-inline-start égal à --lc-button-hit-size ; les titres de colonne sont sticky', r.first.pos === 'sticky' && near(parseFloat(r.first.inset), r.first.hit, 0.5) && r.heads.length >= 6 && r.heads.every((p) => p === 'sticky'), j({ first: r.first, titres: r.heads }));
    check('CA-53 fenêtre de 390 px, conteneur de 1 280 px : --lc-table-sticky-start-size vaut la largeur de la première colonne de données (1 px près)', near(parseFloat(r.size), r.nameW, 1), j({ var: r.size, largeur: r.nameW }));
    await setWidth(page, 390);
    const cards = await page.evaluate(() => ({ display: getComputedStyle(Q.rows()[0]).display, max: getComputedStyle(Q.scroll()).maxBlockSize }));
    check('CA-53 en cartes : .lc-table__scroll a un max-block-size calculé none', cards.display === 'flex' && cards.max === 'none', j(cards));
    check('CA-53 en tableau avec stickyHeader : .lc-table__scroll a un max-block-size borné (témoin positif de la ligne précédente)', r.max !== 'none', j({ max: r.max }));
    await page.close();
  });

  await withCtx('CA-54', DESK, async (c) => {
    const page = await open(c, FORM);
    await page.evaluate(async () => { window.__qa.setCollapsed([]); window.__qa.load(35); await Q.raf(); await Q.raf(); });
    await calm(page, 300);
    const r = await page.evaluate(async () => {
      const all = Q.all(); if (!all) return { error: 'bouton « Tout replier » absent' };
      const list = await Q.hold(() => all.click()), rows = Q.rows();
      const idx = [...new Set(list.filter((x) => x.el.classList?.contains('lc-table__row') && x.props.includes('height')).map((x) => rows.indexOf(x.el)))].sort((a, b) => a - b);
      list.forEach((x) => x.anim.finish());
      return { rows: rows.length, count: idx.length, idx };
    });
    check('CA-54 « Tout replier » sur 35 lignes dépliées : exactement 30 animations de ligne, sur les 30 premières', r.error === undefined && r.rows === 35 && r.count === 30 && r.idx.every((x, k) => x === k), j(r));
    await calm(page, 300);
    const p2 = await open(c, FORM);
    const m = await p2.evaluate(async () => {
      const all = Q.all(); if (!all) return { error: 'bouton « Tout replier » absent' };
      const row = Q.rows()[3], first = await Q.hold(() => Q.toggle(row).click()), anims = Q.heightAnims(first, row);
      if (!anims.length) return { error: 'aucune animation à l\'ouverture' };
      Q.setT(first, anims[0].anim.effect.getTiming().duration / 2);
      const mid = row.getBoundingClientRect().height, second = await Q.hold(() => all.click()), a2 = Q.heightAnims(second, row);
      if (!a2.length) return { error: 'aucune animation de la ligne au clic sur « Tout replier »', mid };
      Q.setT(second, 0);
      return { mid, start: row.getBoundingClientRect().height };
    });
    check('CA-54 ouverture de la ligne repliée en pause à la moitié, puis « Tout replier » : la nouvelle animation de cette ligne, à currentTime = 0, donne la hauteur d\'avant le clic (1 px près)', m.error === undefined && near(m.start, m.mid), j(m));
    await p2.close();
    await page.close();
  });
}

// ---------- dessin en cartes : CA-31 à CA-38 ----------
async function drawing() {
  await withCtx('dessin', DESK, async (c) => {
    const page = await open(c, FORM);
    await calm(page, 250);
    const sp = await lens(page);
    const g = await page.evaluate(() => {
      const rows = Q.rows(), open = rows.filter((row) => !row.classList.contains('lc-table__row--collapsed'));
      const chev = (row) => Q.trace(row.querySelector('.lc-table__card-chevron')), ctl = (td) => Q.r(Q.control(td));
      const first = open.map((row) => ({ trace: chev(row), debuts: Q.rangs(row).map((g) => g.cells[0]).filter((td) => Q.control(td)).map((td) => ctl(td).left) }));
      const gaps = rows.map((row) => { const t = chev(row), r = row.getBoundingClientRect(), title = row.querySelector('.title')?.getBoundingClientRect(); return t && title ? { gauche: t.left - r.left, droite: title.left - t.right } : null; });
      const ends = open.map((row) => ({ icon: Q.r(row.querySelector('td.lc-table__card-header .lc-table__card-action lc-icon'))?.right, bouts: Q.rangs(row).map((g) => g.cells.at(-1)).filter((td) => Q.control(td)).map((td) => ctl(td).right) }));
      const centres = [open[0], rows[3]].map((row) => ({ bouton: Q.r(row.querySelector('button.lc-table__card-toggle'))?.cy, chevron: Q.r(row.querySelector('.lc-table__card-chevron'))?.cy, action: Q.r(row.querySelector('td.lc-table__card-header .lc-table__card-action button'))?.cy }));
      const spacing = (row) => { const t = Q.r(row.querySelector('button.lc-table__card-toggle')), r = Q.r(row), cells = Q.cells(row).map((td) => Q.r(td)), a = Q.r(row.querySelector('td.lc-table__card-header .lc-table__card-action button')); return { toggleBottom: t.bottom, haut: r.top, bas: r.bottom, gauche: r.left, droite: r.right, tTop: t.top, tRight: t.right, cells: cells.length ? { top: Math.min(...cells.map((x) => x.top)), bottom: Math.max(...cells.map((x) => x.bottom)), left: Math.min(...cells.map((x) => x.left)), right: Math.max(...cells.map((x) => x.right)) } : null, actionLeft: a?.left }; };
      const card = document.querySelector('#qa-card'), cc = getComputedStyle(card), rc = getComputedStyle(rows[0]);
      const cellStyles = Q.cells(open[0]).map((td) => { const s = getComputedStyle(td); return { bg: s.backgroundColor, border: ['Top', 'Right', 'Bottom', 'Left'].map((k) => parseFloat(s[`border${k}Width`])).join() }; });
      const sc = getComputedStyle(Q.scroll());
      return {
        display: getComputedStyle(rows[0]).display, first, gaps, ends, centres, open3: spacing(rows[2]), closed: spacing(rows[3]),
        between: [Q.r(rows[1]).top - Q.r(rows[0]).bottom, Q.r(rows[2]).top - Q.r(rows[1]).bottom],
        surface: { rayon: [rc.borderTopLeftRadius, cc.borderTopLeftRadius], fond: [rc.backgroundColor, cc.backgroundColor] }, cellStyles,
        scroll: { border: ['Top', 'Right', 'Bottom', 'Left'].map((k) => parseFloat(sc[`border${k}Width`])).join(), overflow: [sc.overflowX, sc.overflowY] },
      };
    });
    check('CA-31 en cartes : le bord gauche du tracé du chevron est celui du contrôle qui commence chaque rangée de champs (1 px près)', g.display === 'flex' && g.first.length === 4 && g.first.every((x) => x.trace && x.debuts.length >= 2 && x.debuts.every((d) => Math.abs(d - x.trace.left) <= 1)), j(g.first));
    check('CA-32 la distance du bord gauche de la carte au tracé du chevron égale celle du bord droit du tracé au bord gauche de .title (1 px près)', g.display === 'flex' && g.gaps.length === 5 && g.gaps.every((x) => x && Math.abs(x.gauche - x.droite) <= 1), j(g.gaps));
    check('CA-33 action en bouton à icône seule : le bord droit de la boîte de l\'icône est celui du contrôle qui termine une rangée de champs (1 px près)', g.display === 'flex' && g.ends.length === 4 && g.ends.every((x) => x.icon !== undefined && x.bouts.length >= 1 && x.bouts.every((b) => Math.abs(b - x.icon) <= 1)), j(g.ends));
    check('CA-34 carte repliée (titre et résumé) puis carte ouverte : le centre vertical du chevron et celui de l\'action sont à 1 px au plus de celui du bouton de repli', g.centres.length === 2 && g.centres.every((x) => x.bouton !== undefined && Math.abs(x.chevron - x.bouton) <= 1 && Math.abs(x.action - x.bouton) <= 1), j(g.centres));
    const o = g.open3, k = g.closed;
    check('CA-35 carte ouverte : bouton de repli à space-3 du premier champ, champs à space-4 du bas, de la gauche et de la droite de la carte ; bouton de repli et action séparés de space-3', !!o.cells && Math.abs(o.cells.top - o.toggleBottom - sp.s3) <= 1 && Math.abs(o.bas - o.cells.bottom - sp.s4) <= 1 && Math.abs(o.cells.left - o.gauche - sp.s4) <= 1 && Math.abs(o.droite - o.cells.right - sp.s4) <= 1 && Math.abs(o.actionLeft - o.tRight - sp.s3) <= 1, j({ o, sp }));
    check('CA-35 carte repliée : space-2 entre le bord de la carte et la boîte du bouton de repli, au-dessus comme au-dessous', Math.abs(k.tTop - k.haut - sp.s2) <= 1 && Math.abs(k.bas - k.toggleBottom - sp.s2) <= 1, j({ k, sp }));
    check('CA-36 deux cartes voisines sont séparées de space-3 ; rayon et fond d\'une carte sont ceux du lc-card du harnais', g.between.every((x) => Math.abs(x - sp.s3) <= 1) && g.surface.rayon[0] === g.surface.rayon[1] && g.surface.fond[0] === g.surface.fond[1], j({ ...g.surface, between: g.between, s3: sp.s3 }));
    check('CA-36 les cellules de champ ont un fond transparent et pas de bord ; .lc-table__scroll n\'a ni bord ni défilement (overflow visible)', g.cellStyles.length === 6 && g.cellStyles.every((x) => x.bg === 'rgba(0, 0, 0, 0)' && x.border === '0,0,0,0') && g.scroll.border === '0,0,0,0' && g.scroll.overflow.every((x) => x === 'visible'), j({ cellules: g.cellStyles[0], scroll: g.scroll }));
    await page.close();
  });

  await withCtx('CA-36 squelette', DESK, async (c) => {
    const page = await open(c, NOSUMMARY);
    await calm(page, 200);
    await page.evaluate(() => Q.toggle(Q.rows()[0]).click());
    await page.waitForFunction(() => Q.toggle(Q.rows()[0]).getAttribute('aria-expanded') === 'false' && !Q.rows()[0].hasAttribute('data-lc-toggling'), null, { timeout: 4000 }).catch(() => undefined);
    const collapsed = await page.evaluate(() => ({ h: Q.rows()[0].getBoundingClientRect().height, summary: Q.rows()[0].querySelector('.lc-table__card-summary')?.getBoundingClientRect().height ?? 0, expanded: Q.toggle(Q.rows()[0]).getAttribute('aria-expanded') }));
    await page.evaluate(async () => { window.__qa.setLoading(true); await Q.raf(); await Q.raf(); });
    await calm(page, 200);
    const sk = await page.evaluate(() => { const tr = document.querySelector('lc-table tbody tr'); return { rows: document.querySelectorAll('lc-table tbody tr').length, h: tr?.getBoundingClientRect().height, display: tr && getComputedStyle(tr).display }; });
    check('CA-36 une ligne de squelette a la hauteur d\'une carte repliée sans résumé (1 px près)', collapsed.expanded === 'false' && collapsed.summary === 0 && sk.rows === 3 && near(sk.h, collapsed.h, 1), j({ repliée: collapsed, squelette: sk }));
    await page.close();
  });

  await withCtx('CA-37', DESK, async (c) => {
    const page = await open(c, FORM);
    await calm(page, 250);
    const sp = await lens(page);
    const toggle = page.locator('lc-table .lc-table__row').nth(2).locator('button.lc-table__card-toggle');
    const cardBg = () => page.evaluate(() => { const row = Q.rows()[2]; return [...Q.cells(row), row].map((el) => getComputedStyle(el).backgroundColor).join('|'); });
    const idle = await cardBg();
    const base = await page.evaluate(() => { const t = Q.rows()[2].querySelector('button.lc-table__card-toggle'); return { bg: getComputedStyle(t).backgroundColor, h: t.getBoundingClientRect().height, left: t.getBoundingClientRect().left, chevron: Q.trace(t.querySelector('.lc-table__card-chevron')).left }; });
    await toggle.hover();
    const hover = await page.evaluate(() => { const t = Q.rows()[2].querySelector('button.lc-table__card-toggle'); return { bg: getComputedStyle(t).backgroundColor, left: t.getBoundingClientRect().left, chevron: Q.trace(t.querySelector('.lc-table__card-chevron')).left }; });
    check('CA-37 le bouton de repli fait au moins 44 px de haut ; au survol son fond n\'est plus transparent et sa boîte dépasse le tracé du chevron, à gauche, de space-2', base.h >= sp.hit && base.bg === 'rgba(0, 0, 0, 0)' && hover.bg !== 'rgba(0, 0, 0, 0)' && Math.abs(hover.chevron - hover.left - sp.s2) <= 1, j({ base, hover, space2: sp.s2 }));
    const box = await page.locator('lc-table .lc-table__row').nth(2).boundingBox();
    await page.mouse.move(box.x + 6, box.y + box.height - 4);
    const onCard = await cardBg();
    check('CA-37 pointeur sur une carte hors du bouton : la couleur de fond des cellules et de la carte ne change pas', base.h >= sp.hit && hover.bg !== 'rgba(0, 0, 0, 0)' && onCard === idle, j({ idle, onCard }));
    await setWidth(page, 1280);
    const rowBg = () => page.evaluate(() => [...Q.rows()[2].children].map((td) => getComputedStyle(td).backgroundColor).join('|'));
    await page.mouse.move(2, 2);
    const tIdle = await rowBg();
    const cell = await page.locator('lc-table .lc-table__row').nth(2).locator('td').nth(3).boundingBox();
    await page.mouse.move(cell.x + cell.width - 3, cell.y + cell.height - 3);
    const tHover = await rowBg();
    const mode = await page.evaluate(() => getComputedStyle(Q.rows()[2]).display);
    check('CA-37 pointeur sur une ligne en tableau : la couleur de fond des cellules ne change pas', mode === 'table-row' && tIdle === tHover, j({ mode, tIdle, tHover }));
    await page.close();
  });

  await withCtx('CA-38', DESK, async (c) => {
    const measure = (page) => page.evaluate(() => { const wrap = document.querySelector('#qa-wrap').getBoundingClientRect(); const over = [...document.querySelectorAll('lc-table *')].filter((e) => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > wrap.right + 1 && e.checkVisibility()).map(Q.describe).slice(0, 4); return { display: getComputedStyle(Q.rows()[0]).display, over, page: document.documentElement.scrollWidth - document.documentElement.clientWidth, toggle: Q.rows().filter((row) => !row.classList.contains('lc-table__row--collapsed')).map((row) => row.querySelector('button.lc-table__card-toggle').getBoundingClientRect().height) }; });
    const page = await open(c, FORM);
    await page.locator(rowSel).nth(2).locator('input').first().fill('y'.repeat(200));
    await calm(page, 150);
    const a = await measure(page);
    check('CA-38 conteneur de 390 px, 200 caractères sans espace dans un champ : aucun débordement horizontal', a.display === 'flex' && a.over.length === 0 && a.page <= 0, j(a));
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await calm(page, 200);
    const b = await measure(page);
    check('CA-38 taille de texte de la page à 200 %, conteneur de 390 px : aucun débordement horizontal, bouton de repli d\'au moins 44 px de haut', b.display === 'flex' && b.over.length === 0 && b.page <= 0 && b.toggle.length >= 4 && b.toggle.every((h) => h >= 44), j(b));
    await page.close();
  });
}

// ---------- erreur : CA-41 à CA-46 ----------
async function errors() {
  await withCtx('CA-41', DESK, async (c) => {
    const page = await open(c, FORM);
    await calm(page, 250);
    const sp = await lens(page);
    const read = (index) => page.evaluate((i) => { const row = Q.rows()[i], cs = getComputedStyle(row); return { display: cs.display, invalid: row.querySelectorAll('[aria-invalid="true"]').length, style: cs.outlineStyle, width: parseFloat(cs.outlineWidth), color: cs.outlineColor, h: row.getBoundingClientRect().height }; }, index);
    const asOpen = await read(1);
    // Le contrôle perd aria-invalid par le script (le message sous le champ reste) : seule la hauteur due au message est neutralisée.
    const strip = await page.evaluate(() => { const row = Q.rows()[1], el = row.querySelector('[aria-invalid="true"]'); el?.removeAttribute('aria-invalid'); return !!el; });
    const without = await read(1);
    await page.evaluate(() => Q.rows()[1].querySelector('input[class*="lc-input"], input').setAttribute('aria-invalid', 'true'));
    const again = await read(1);
    check('CA-41 carte ouverte avec un champ en erreur : outline de l\'épaisseur de border-width-thick et de la couleur de color-error', asOpen.display === 'flex' && asOpen.invalid === 1 && asOpen.style !== 'none' && near(asOpen.width, sp.thick, 0.1) && asOpen.color === sp.error, j({ asOpen, thick: sp.thick, error: sp.error }));
    check('CA-41 l\'outline disparaît quand aria-invalid disparaît, revient avec lui, et la hauteur de la carte ne change pas', strip && without.invalid === 0 && (without.style === 'none' || without.width === 0) && again.invalid === 1 && again.style !== 'none' && near(again.h, without.h, 0.5) && near(asOpen.h, without.h, 0.5), j({ asOpen, without, again }));
    await page.evaluate(async () => { window.__qa.setCollapsed(['r2']); await Q.raf(); await Q.raf(); });
    await calm(page, 200);
    const folded = await read(1);
    check('CA-41 carte repliée avec un champ en erreur : même outline', folded.display === 'flex' && folded.invalid === 1 && folded.style !== 'none' && near(folded.width, sp.thick, 0.1) && folded.color === sp.error, j({ folded, thick: sp.thick }));
    await page.close();
  });

  await withCtx('CA-42', DESK, async (c) => {
    const page = await open(c, FORM);
    await calm(page, 250);
    const count = (name) => page.getByRole('button', { name }).count();
    const error = await count(/^Ligne 2\s*, à corriger/), plain = await count(/^Ligne 3(?!.*à corriger)/), anyFix = await count(/à corriger/);
    check('CA-42 la carte qui contient une erreur : son bouton de repli est trouvé par le nom « Ligne 2, à corriger » ; les autres n\'ont pas « à corriger » dans leur nom', error === 1 && plain === 1 && anyFix === 1, j({ error, plain, anyFix }));
    await page.evaluate(async () => { window.__qa.setCollapsed(['r2']); await Q.raf(); await Q.raf(); });
    await calm(page, 200);
    const withSummary = await count(/^Ligne 2\s*, à corriger.*Résumé 2$/);
    check('CA-42 carte repliée en erreur : le nom est « Ligne 2, à corriger » suivi du résumé', withSummary === 1, j({ withSummary }));
    await page.close();
  });

  await withCtx('CA-43', DESK, async (c) => {
    const page = await open(c, FORM, { width: 1280 });
    const r = await page.evaluate(() => { const o = (row) => { const cs = getComputedStyle(row); return `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`; }; return { display: getComputedStyle(Q.rows()[1]).display, invalid: Q.rows()[1].querySelectorAll('[aria-invalid="true"]').length, error: o(Q.rows()[1]), plain: o(Q.rows()[2]) }; });
    check('CA-43 en tableau, la ligne qui contient [aria-invalid="true"] a le même outline calculé qu\'une ligne sans erreur', r.display === 'table-row' && r.invalid === 1 && r.error === r.plain, j(r));
    await page.close();
  });

  await withCtx('CA-44', DESK, async (c) => {
    const page = await open(c, FORM);
    await calm(page, 250);
    const sp = await lens(page);
    await page.evaluate(async () => { window.__qa.addRow(); await Q.raf(); await Q.raf(); });
    await calm(page, 250);
    const read = () => page.evaluate(() => { const row = Q.rows()[5], cs = getComputedStyle(row); return { rows: Q.rows().length, name: row.querySelector('input').value, invalid: row.querySelectorAll('[aria-invalid="true"]').length, style: cs.outlineStyle, width: parseFloat(cs.outlineWidth) }; });
    const fresh = await read();
    await page.evaluate(async () => { window.__qa.touchAll(); await Q.raf(); await Q.raf(); });
    await calm(page, 150);
    const touched = await read();
    check('CA-44 une ligne ajoutée dont un champ requis est vide et jamais touché : aucun [aria-invalid="true"] et pas de contour', fresh.rows === 6 && fresh.name === '' && fresh.invalid === 0 && (fresh.style === 'none' || fresh.width === 0), j(fresh));
    check('CA-44 après « marquer tous les champs comme touchés » : la ligne a aria-invalid et le contour (épaisseur de border-width-thick)', touched.invalid >= 1 && touched.style !== 'none' && near(touched.width, sp.thick, 0.1), j({ touched, thick: sp.thick }));
    await page.close();
  });

  await withCtx('CA-45', { ...DESK, forcedColors: 'active' }, async (c) => {
    const page = await open(c, FORM);
    await calm(page, 250);
    const r = await page.evaluate(() => { const o = (row) => getComputedStyle(row); return { forced: matchMedia('(forced-colors: active)').matches, display: o(Q.rows()[1]).display, invalid: Q.rows()[1].querySelectorAll('[aria-invalid="true"]').length, style: o(Q.rows()[1]).outlineStyle, outline: parseFloat(o(Q.rows()[1]).outlineWidth), border: parseFloat(o(Q.rows()[2]).borderTopWidth) }; });
    check('CA-45 contrastes forcés actifs : la carte en erreur a un outline de style différent de none et d\'épaisseur strictement supérieure à l\'épaisseur de bord d\'une carte sans erreur', r.forced && r.display === 'flex' && r.invalid === 1 && r.style !== 'none' && r.outline > r.border, j(r));
    await page.close();
  });
}

// ---------- axe : CA-46 ----------
async function axe() {
  await withCtx('CA-46', DESK, async (c) => {
    const states = [
      ['carte ouverte', FORM, async () => { window.__qa.setError('r2', false); window.__qa.setCollapsed([]); }],
      ['carte repliée', FORM, async () => { window.__qa.setError('r2', false); window.__qa.setCollapsed(window.__qa.keys()); }],
      ['carte en erreur', FORM, async () => { window.__qa.setCollapsed([]); }],
      ['chargement', FORM, async () => { window.__qa.setLoading(true); }],
      ['vide', FORM, async () => { window.__qa.setEmpty(true); }],
      ['tableau', FORM, async () => { window.__qa.setError('r2', false); window.__qa.setWidth(1280); }],
      ['tableau avec un champ en erreur', FORM, async () => { window.__qa.setWidth(1280); }],
    ];
    for (const [label, id, prepare] of states) {
      const page = await open(c, id);
      await page.addScriptTag({ content: axeSource });
      await page.evaluate(prepare);
      await calm(page, 250);
      const checkRows = await page.evaluate(() => ({ rows: Q.rows().length, display: Q.rows()[0] && getComputedStyle(Q.rows()[0]).display, skeleton: document.querySelectorAll('lc-table lc-skeleton').length, empty: !!document.querySelector('lc-table tbody tr:not(.lc-table__row)') }));
      for (const theme of ['clair', 'sombre']) {
        if (theme === 'sombre') { await page.evaluate(() => { document.documentElement.setAttribute('data-theme', 'dark'); document.documentElement.style.colorScheme = 'dark'; }); await calm(page, 250); }
        const v = await page.evaluate(async () => (await window.axe.run(document.querySelector('#storybook-root'), { resultTypes: ['violations'] })).violations.map((x) => ({ id: x.id, nodes: x.nodes.length, cible: x.nodes[0]?.target?.join(' '), résumé: x.nodes[0]?.failureSummary?.split('\n').slice(0, 3).join(' | ') })));
        const reached = label === 'chargement' ? checkRows.skeleton > 0 : label === 'vide' ? checkRows.rows === 0 && checkRows.empty : label.startsWith('tableau') ? checkRows.display === 'table-row' : checkRows.display === 'flex';
        check(`CA-46 axe, état « ${label} », thème ${theme} : aucune violation`, reached && v.length === 0, j({ atteint: reached, état: checkRows, violations: v }));
      }
      await page.close();
    }
  });
}

// ---------- l'action au bout de la ligne, collante : CA-55 (D14) ----------
const ACTION = 'qa-data-table-cards--action-not-last', NOACTION = 'qa-data-table-cards--action-none';
async function actionAtEnd() {
  /** Mesures de l'action (cellule de .lc-table__cell--card-action, bouton) et de son titre, ligne `i`, dans l'état courant. */
  const measure = (page, i = 0) => page.evaluate(async (i) => {
    await Q.raf();
    const sc = Q.scroll(), rows = Q.rows(), row = rows[i], head = document.querySelector('lc-table thead tr');
    const shown = (tr) => [...tr.children].filter((x) => getComputedStyle(x).display !== 'none');
    const td = row.querySelector('td.lc-table__cell--card-action'), btn = td?.querySelector('button');
    const th = [...head.children].find((x) => /Retirer/.test(x.textContent ?? '') && getComputedStyle(x).display !== 'none');
    const view = sc.getBoundingClientRect().left + sc.clientLeft + sc.clientWidth;
    const inside = (target, el) => !!el && !!target && (target === el || el.contains(target));
    const at = (el) => { const r = el?.getBoundingClientRect(); return r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); };
    const cs = (el) => el && { position: getComputedStyle(el).position, end: getComputedStyle(el).insetInlineEnd, bg: getComputedStyle(el).backgroundColor };
    return {
      thead: getComputedStyle(head.closest('thead')).display, scrollW: sc.scrollWidth, clientW: sc.clientWidth, scrollLeft: sc.scrollLeft, max: sc.scrollWidth - sc.clientWidth,
      lastIsAction: !!td && shown(row).at(-1) === td, lastTitleIsAction: !!th && shown(head).at(-1) === th,
      btnRight: btn?.getBoundingClientRect().right, content: td && td.getBoundingClientRect().right - parseFloat(getComputedStyle(td).paddingInlineEnd) - parseFloat(getComputedStyle(td).borderInlineEndWidth),
      tdRight: td?.getBoundingClientRect().right, thRight: th?.getBoundingClientRect().right, view,
      td: cs(td), th: cs(th), tdHit: inside(at(btn), btn), thHit: inside(at(th), th),
      order: shown(row).map((x) => x.textContent.trim()).filter(Boolean),
    };
  }, i);
  const scrollTo = (page, where) => page.evaluate(async (w) => { const sc = Q.scroll(); sc.scrollLeft = w === 'max' ? sc.scrollWidth : 0; await Q.raf(); }, where);

  await withCtx('CA-55', DESK, async (c) => {
    const page = await open(c, ACTION, { width: 1280 });
    const w = await measure(page);
    check('CA-55 à 1 280 px, en tableau : thead affiché et la zone ne défile pas en trop (précondition)', w.thead !== 'none' && w.scrollW <= w.clientW, j(w));
    check('CA-55 à 1 280 px : la cellule de l\'action, déclarée en deuxième, est la dernière cellule affichée de la ligne', w.lastIsAction, j(w));
    check('CA-55 à 1 280 px : le titre de la colonne d\'action est le dernier titre de la rangée de titres', w.lastTitleIsAction, j(w));
    check('CA-55 à 1 280 px : le bord droit de la boîte de l\'action est celui de la boîte de contenu de sa cellule (1 px près)', near(w.btnRight, w.content), j(w));
    check('CA-55 à 1 280 px : le bord droit de la cellule de l\'action est celui de la zone visible de .lc-table__scroll (1 px près)', near(w.tdRight, w.view), j(w));

    await page.evaluate(async () => { window.__qa.setWidth(900); await Q.raf(); await Q.raf(); });
    await calm(page, 100);
    const z = await measure(page);
    check('CA-55 à 900 px (précondition) : thead affiché, donc présentation tableau', z.thead !== 'none', j(z));
    check('CA-55 à 900 px (précondition) : .lc-table__scroll a un scrollWidth supérieur à son clientWidth', z.scrollW > z.clientW, j(z));
    for (const where of ['0', 'max']) {
      await scrollTo(page, where);
      const m = await measure(page);
      const l = where === 'max' ? 'au défilement maximal' : 'avec scrollLeft à 0';
      check(`CA-55 à 900 px ${l} : la cellule de l'action a un position calculé sticky et un inset-inline-end de 0`, m.td?.position === 'sticky' && parseFloat(m.td.end) === 0, j(m));
      check(`CA-55 à 900 px ${l} : le bord droit de la cellule de l'action est celui de la zone visible (1 px près)`, near(m.tdRight, m.view), j(m));
      check(`CA-55 à 900 px ${l} : le titre de la colonne d'action a un position calculé sticky et un inset-inline-end de 0`, m.th?.position === 'sticky' && parseFloat(m.th.end) === 0, j(m));
      check(`CA-55 à 900 px ${l} : le bord droit du titre de la colonne d'action est celui de la zone visible (1 px près)`, near(m.thRight, m.view), j(m));
    }
    const m = await measure(page);
    const opaque = (bg) => !!bg && bg !== 'transparent' && !/rgba?\(.*,\s*0\)$/.test(bg);
    check('CA-55 à 900 px : la couleur de fond calculée de la cellule de l\'action n\'est pas transparente', opaque(m.td?.bg), j(m));
    check('CA-55 à 900 px : la couleur de fond calculée du titre de la colonne d\'action n\'est pas transparente', opaque(m.th?.bg), j(m));
    check('CA-55 à 900 px, au défilement maximal : elementFromPoint au centre de l\'action rend l\'action', m.tdHit, j(m));
    check('CA-55 à 900 px, au défilement maximal : elementFromPoint au centre du titre de la colonne d\'action rend ce titre', m.thHit, j(m));

    // Filet de début de la zone fixe (D14) : border-inline-start ou ombre intérieure, de la couleur du filet bas des cellules.
    const f = await page.evaluate(() => {
      const row = Q.rows()[0], head = document.querySelector('lc-table thead tr');
      const td = row.querySelector('td.lc-table__cell--card-action'), th = [...head.children].find((x) => /Retirer/.test(x.textContent ?? '') && getComputedStyle(x).display !== 'none');
      const others = (tr, self) => [...tr.children].filter((x) => getComputedStyle(x).display !== 'none' && x !== self && !x.querySelector('input[type=checkbox]'));
      const line = getComputedStyle(others(row, td).at(-1)).borderBlockEndColor;
      const read = (el) => { const c = getComputedStyle(el); return { w: parseFloat(c.borderInlineStartWidth), bc: c.borderInlineStartColor, st: c.borderInlineStartStyle, shadow: c.boxShadow }; };
      return { line, thin: Q.len('--lc-sys-border-width-thin'), td: read(td), th: read(th), others: [...others(row, td), ...others(head, th)].map(read)  };
    });
    const hasLine = (x) => (x.st !== 'none' && Math.abs(x.w - f.thin) <= 0.5 && x.bc === f.line) || (/inset/.test(x.shadow) && x.shadow.includes(f.line));
    check('CA-55 à 900 px : la cellule de l\'action a sur son bord de début un filet de border-width-thin et de la couleur du filet bas des cellules (border-inline-start ou ombre intérieure)', hasLine(f.td), j(f));
    check('CA-55 à 900 px : le titre de la colonne d\'action a sur son bord de début un filet de border-width-thin et de la couleur du filet bas des cellules', hasLine(f.th), j(f));
    check('CA-55 à 900 px : les autres cellules de la ligne et de la rangée de titres n\'ont pas de filet de début', f.others.length > 0 && f.others.every((x) => !hasLine(x)), j(f));

    // Survol et ligne cochée (le harnais a `selectable`) : fond de la cellule collante = fond d'une autre cellule de la même ligne.
    await scrollTo(page, '0');
    const bgs = (k) => page.evaluate((k) => { const row = Q.rows()[k], td = row.querySelector('td.lc-table__cell--card-action'), other = [...row.children].filter((x) => getComputedStyle(x).display !== 'none' && x !== td).at(-1); return { action: td && getComputedStyle(td).backgroundColor, other: other && getComputedStyle(other).backgroundColor }; }, k);
    const cell = page.locator('lc-table tbody tr.lc-table__row').nth(1).locator('td:not(.lc-table__cell--card-action):not(.lc-table__card-header)').last();
    const rest = await bgs(1);
    await cell.hover();
    const hov = await bgs(1);
    check('CA-55 ligne survolée : la cellule collante de l\'action a le même fond que les autres cellules de la ligne', !!hov.action && hov.action === hov.other, j({ rest, hov }));
    await page.mouse.move(0, 0);
    await page.evaluate(() => window.__qa.setSelection(['r3']));
    await calm(page, 100);
    const sel = await bgs(2);
    check('CA-55 ligne cochée : la cellule collante de l\'action a le même fond que les autres cellules de la ligne', !!sel.action && sel.action === sel.other, j(sel));
    await page.close();
  });

  await withCtx('CA-55 sans lcCardAction', DESK, async (c) => {
    const page = await open(c, NOACTION, { width: 1280 });
    const m = await measure(page);
    check('CA-55 sans lcCardAction : l\'ordre des cellules est celui de columns (Nom, Retirer, Valeur, Note, Détail, Titre)', m.order.length === 6 && ['Texte 1', 'Retirer', '1', 'Note 1', 'Détail 1', 'Ligne 1'].every((t, k) => m.order[k].replaceAll('\u00a0', ' ').endsWith(t)), j(m.order));
    await page.close();
  });
}

// ---------- la largeur déclarée est un minimum avec cards : CA-56 (D15) ----------
const WMIN = 'qa-data-table-cards--width-minimum', WMIN_PLAIN = 'qa-data-table-cards--width-minimum-no-cards';
async function widthMinimum() {
  const cols = (page) => page.evaluate(async () => {
    await Q.raf();
    const sc = Q.scroll(), head = document.querySelector('lc-table thead tr');
    const declared = [...head.children].filter((th) => th.style.width).map((th) => ({ id: th.textContent.trim(), declared: parseFloat(getComputedStyle(th).width) && th.style.width, w: th.getBoundingClientRect().width, min: getComputedStyle(th).minWidth, minI: getComputedStyle(th).minInlineSize }));
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    return { thead: getComputedStyle(head.closest('thead')).display, rem, th: declared.map((x) => ({ ...x, px: parseFloat(x.declared) * rem })), scrollW: sc.scrollWidth, clientW: sc.clientWidth, pageW: document.documentElement.scrollWidth, pageC: document.documentElement.clientWidth };
  });
  await withCtx('CA-56', DESK, async (c) => {
    const page = await open(c, WMIN, { width: 900 });
    const m = await cols(page);
    check('CA-56 à 900 px avec cards (précondition) : présentation tableau et au moins cinq titres à width déclarée, de plus de 900 px en tout', m.thead !== 'none' && m.th.length >= 5 && m.th.reduce((a, x) => a + x.px, 0) > 900 + 100, j(m));
    check('CA-56 à 900 px avec cards : chaque titre de colonne a une largeur rendue au moins égale à sa width déclarée (1 px près)', m.th.length > 0 && m.th.every((x) => x.w >= x.px - 1), j(m.th));
    check('CA-56 à 900 px avec cards : .lc-table__scroll a un scrollWidth supérieur à son clientWidth', m.scrollW > m.clientW, j(m));
    check('CA-56 à 900 px avec cards : la page ne défile pas en largeur', m.pageW <= m.pageC, j(m));
    await page.close();
  });
  // Fenêtre de 900 px, conteneur de 800 px : la page a de la place à droite, un débordement de la zone défilante la fait défiler (dans une fenêtre de 1 280 px il ne se verrait pas).
  await withCtx('CA-56 libellés masqués', { viewport: { width: 900, height: 800 } }, async (c) => {
    const page = await open(c, WMIN, { width: 800 });
    for (const where of ['0', 'max']) {
      await page.evaluate(async (w) => { const sc = Q.scroll(); sc.scrollLeft = w === 'max' ? sc.scrollWidth : 0; await Q.raf(); await Q.raf(); }, where);
      const m = await page.evaluate(() => {
        const sc = Q.scroll(), view = sc.getBoundingClientRect().left + sc.clientLeft + sc.clientWidth, d = document.documentElement;
        const labels = [...document.querySelectorAll('lc-table .lc-form-field__label')];
        return { table: getComputedStyle(sc.querySelector('thead')).display, scrollW: sc.scrollWidth, clientW: sc.clientWidth, scrollLeft: sc.scrollLeft, pageW: d.scrollWidth, pageC: d.clientWidth, view, labels: labels.length, outside: labels.filter((l) => { const a = l.getBoundingClientRect(), t = l.closest('td').getBoundingClientRect(); return a.left < t.left - 2 || a.right > t.right + 2 || a.top < t.top - 2 || a.bottom > t.bottom + 2; }).length };
      });
      const l = where === 'max' ? 'au défilement maximal' : 'avec scrollLeft à 0';
      check(`CA-56 à 800 px dans une fenêtre de 900 px, ${l} : présentation tableau, la zone défile en largeur et le tableau a des libellés (précondition)`, m.table !== 'none' && m.scrollW > m.clientW && m.labels > 0 && (where === '0' || m.scrollLeft > 0), j(m));
      check(`CA-56 ${l} : la page ne défile pas en largeur`, m.pageW <= m.pageC, j(m));
      check(`CA-56 ${l} : la boîte de chaque libellé de champ masqué est dans la boîte de sa cellule (2 px près)`, m.labels > 0 && m.outside === 0, j(m));
    }
    await page.close();
  });
  await withCtx('CA-56 sans cards', DESK, async (c) => {
    const page = await open(c, WMIN_PLAIN, { width: 900 });
    const m = await cols(page);
    check('CA-56 à 900 px sans cards (précondition) : présentation tableau et titres à width déclarée', m.thead !== 'none' && m.th.length >= 5, j(m));
    check('CA-56 à 900 px sans cards : la largeur minimale calculée des titres est celle d\'aujourd\'hui (0px mesuré : aucune largeur minimale posée)', m.th.length > 0 && m.th.every((x) => parseFloat(x.min) === 0 && parseFloat(x.minI) === 0), j(m.th));
    await page.close();
  });
  await withCtx('CA-56 cartes', DESK, async (c) => {
    const page = await open(c, WMIN, { width: 390 });
    const r = await page.evaluate(async () => {
      await Q.raf();
      const sc = Q.scroll().getBoundingClientRect(), rows = Q.rows();
      const cells = rows.flatMap((row) => [...row.children]);
      return { display: rows[0] && getComputedStyle(rows[0]).display, mins: [...new Set(cells.map((x) => `${getComputedStyle(x).minWidth}|${getComputedStyle(x).minInlineSize}`))], over: rows.map((row) => { const b = row.getBoundingClientRect(); return b.left >= sc.left - 0.5 && b.right <= sc.right + 0.5; }) };
    });
    const none = (v) => v === 'auto' || parseFloat(v) === 0;
    check('CA-56 à 390 px (précondition) : présentation en cartes', r.display === 'flex', j(r));
    check('CA-56 à 390 px en cartes : aucune cellule de ligne n\'a de largeur minimale posée par le tableau (auto ou 0)', r.mins.length > 0 && r.mins.every((x) => x.split('|').every(none)), j(r.mins));
    check('CA-56 à 390 px en cartes : aucune carte ne dépasse de .lc-table__scroll', r.over.length === 3 && r.over.every(Boolean), j(r.over));
    await page.close();
  });
}

// ---------- actions de ligne petites : CA-57 (D16) ----------
const SMALL = 'qa-data-table-cards--action-small', MEDIUM = 'qa-data-table-cards--action-medium', MENU = 'qa-data-table-cards--action-menu';
async function smallAction() {
  /** Table à 900 px : hauteur de chaque ligne, centre vertical du bouton d'action et du champ « Nom » de la ligne, position de la cellule d'action. */
  const table = async (c, id) => {
    const page = await open(c, id, { width: 900 });
    const m = await page.evaluate(async () => {
      await Q.raf();
      const rows = Q.rows();
      return {
        thead: getComputedStyle(document.querySelector('lc-table thead')).display,
        rows: rows.map((row) => { const td = row.querySelector('td.lc-table__cell--card-action'), b = Q.r(td?.querySelector('button')), f = Q.r(row.querySelector('input')); return { h: row.getBoundingClientRect().height, btn: b?.cy, btnH: b?.h, field: f?.cy, sticky: td && getComputedStyle(td).position, err: !!row.querySelector('.lc-form-field__error, [role=alert]') }; }),
      };
    });
    await page.close();
    return m;
  };
  const cards = async (c, id) => {
    const page = await open(c, id, { width: 390 });
    const m = await page.evaluate(async () => { await Q.raf(); const rows = Q.rows(); return { display: getComputedStyle(rows[0]).display, icons: rows.map((row) => Q.r(row.querySelector('td.lc-table__card-header .lc-table__card-action lc-icon'))?.right) }; });
    await page.close();
    return m;
  };
  await withCtx('CA-57 tableau', DESK, async (c) => {
    const s = await table(c, SMALL), m = await table(c, MEDIUM);
    for (const [label, t] of [['petit', s], ['moyen', m]]) {
      check(`CA-57 à 900 px (précondition, bouton ${label}) : présentation tableau, trois lignes, la cellule d'action est collante, la ligne 2 est plus haute que la ligne 1 (message d'erreur)`, t.thead !== 'none' && t.rows.length === 3 && t.rows.every((r) => r.sticky === 'sticky') && t.rows[1].h > t.rows[0].h + 4, j(t));
      for (const k of [0, 1]) check(`CA-57 en tableau, bouton ${label}, ligne ${k + 1}${k ? ' avec un champ en erreur' : ''} : le milieu vertical du bouton est celui du champ (1 px près)`, near(t.rows[k].btn, t.rows[k].field), j(t.rows[k]));
    }
    check('CA-57 en tableau : avec le petit bouton, aucune ligne n\'est plus haute qu\'avec un bouton moyen (1 px près)', s.rows.length === 3 && s.rows.every((r, k) => r.h <= m.rows[k].h + 1), j({ petit: s.rows.map((r) => r.h), moyen: m.rows.map((r) => r.h) }));
    check('CA-57 en tableau (témoin) : le petit bouton est plus petit que le moyen', s.rows[0].btnH < m.rows[0].btnH, j({ petit: s.rows[0].btnH, moyen: m.rows[0].btnH }));
  });
  await withCtx('CA-57 cartes', DESK, async (c) => {
    const s = await cards(c, SMALL), m = await cards(c, MEDIUM);
    check('CA-57 en cartes (390 px) : le bord droit de la boîte de l\'icône est le même avec le petit bouton et avec un bouton moyen (1 px près)', s.display === 'flex' && m.display === 'flex' && s.icons.length === 3 && s.icons.every((x, k) => near(x, m.icons[k])), j({ petit: s.icons, moyen: m.icons }));
  });
  for (const [label, width] of [['en tableau (cellule collante, 900 px)', 900], ['en cartes (tête de carte, 390 px)', 390]]) {
    await withCtx(`CA-57 menu ${label}`, DESK, async (c) => {
      const page = await open(c, MENU, { width });
      const trigger = page.getByRole('button', { name: 'Autres actions Ligne 1' });
      await trigger.click();
      await page.getByRole('menu').waitFor({ timeout: 3000 }).catch(() => undefined);
      const o = await page.evaluate(() => {
        const items = [...document.querySelectorAll('[role=menu] button[lcMenuItem], [role=menu] [role=menuitem]')];
        const at = (el) => { const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === el || el.contains(t)); };
        return { open: !!document.querySelector('[role=menu]'), n: items.length, visible: items.every((i) => { const r = i.getBoundingClientRect(); return r.width > 0 && r.height > 0 && i.checkVisibility(); }), hit: items.every(at) };
      });
      check(`CA-57 menu ${label} : un clic sur le déclencheur seul ouvre le menu, ses deux items sont visibles et reçoivent le clic`, o.open && o.n === 2 && o.visible && o.hit, j(o));
      await page.getByRole('menuitem', { name: 'Renommer' }).click({ timeout: 3000 }).catch(() => undefined);
      const picked = await page.evaluate(() => window.__qa.picked);
      check(`CA-57 menu ${label} : un clic sur un item produit son effet`, picked.join() === 'r1:renommer', j(picked));
      await page.close();
    });
  }
}

// ---------- colonne d'action étroite : CA-58 (D17) ----------
async function actionWidth() {
  /** Table à `width` px : largeurs des colonnes, de la colonne d'action, du bouton, du filet, de l'espace `space-2`, défilement, écart champ-action. */
  const measure = async (c, width) => {
    const page = await open(c, SMALL, { width });
    const m = await page.evaluate(async () => {
      await Q.raf();
      const sc = Q.scroll(), table = sc.querySelector('table'), ths = [...table.querySelectorAll('thead th')], row = Q.rows()[0];
      const td = row.querySelector('td.lc-table__cell--card-action'), btn = Q.r(td?.querySelector('button')), tds = [...row.children].filter((x) => getComputedStyle(x).display !== 'none');
      const last = tds.at(-2), lastField = Q.r(last?.querySelector('input'));
      return {
        thead: getComputedStyle(table.querySelector('thead')).display, scrolls: sc.scrollWidth > sc.clientWidth, table: table.getBoundingClientRect().width,
        cols: ths.map((t) => t.getBoundingClientRect().width), action: ths.at(-1).getBoundingClientRect().width, btn: btn?.w, space2: Q.len('--lc-sys-space-2'),
        rule: parseFloat(getComputedStyle(td).borderInlineStartWidth), rem: parseFloat(getComputedStyle(document.documentElement).fontSize),
        pad: parseFloat(getComputedStyle(last).paddingInlineEnd) + parseFloat(getComputedStyle(td).paddingInlineStart),
        gap: btn?.left - lastField?.right, btnCy: btn?.cy, fieldCy: Q.r(row.querySelector('input'))?.cy,
      };
    });
    await page.close();
    return m;
  };
  await withCtx('CA-58', DESK, async (c) => {
    for (const [label, width, scrolls] of [['zone qui défile (810 px)', 810, true], ['tableau plus large que les largeurs déclarées (1 600 px)', 1600, false]]) {
      const m = await measure(c, width), want = m.btn + 2 * m.space2 + m.rule, declared = 16 * m.rem;
      check(`CA-58 ${label} (précondition) : présentation tableau, bouton mesuré, ${scrolls ? 'la zone défile' : 'la zone ne défile pas'}`, m.thead !== 'none' && m.btn > 0 && m.scrolls === scrolls && m.cols.length === 5, j(m));
      check(`CA-58 ${label} : la colonne d'action mesure le bouton plus space-2 de chaque côté plus le filet (2 px près)`, near(m.action, want, 2), j({ action: m.action, bouton: m.btn, space2: m.space2, filet: m.rule, attendu: want }));
      if (!scrolls) {
        check(`CA-58 ${label} : chaque autre colonne est au moins aussi large que sa largeur déclarée (1 px près)`, m.cols.slice(1, 4).every((w) => w >= declared - 1), j({ cols: m.cols, declared }));
        check(`CA-58 ${label} : la somme des largeurs des colonnes égale la largeur du tableau (2 px près)`, near(m.cols.reduce((a, b) => a + b, 0), m.table, 2), j({ cols: m.cols, table: m.table }));
        check(`CA-58 ${label} : pas de vide entre le dernier champ et le bouton d'action plus grand que les marges des cellules`, m.gap <= m.pad + m.space2 + m.rule + 2, j({ gap: m.gap, marges: m.pad, space2: m.space2 }));
      }
      check(`CA-58 ${label} : le bouton reste en face du champ (1 px près)`, near(m.btnCy, m.fieldCy), j({ bouton: m.btnCy, champ: m.fieldCy }));
    }
  });
}

try {
  await presentation();
  await motion();
  await presentationMore();
  await keyboard();
  await modes();
  await drawing();
  await errors();
  await axe();
  await actionAtEnd();
  await widthMinimum();
  await smallAction();
  await actionWidth();
} finally { await browser.close(); server.close(); }
console.log(failures ? `${failures} échec(s)` : 'tout est vert');
process.exit(failures > 0 ? 1 : 0);
