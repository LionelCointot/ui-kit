// Acceptation navigateur de docs/specs/2026-12-cartes-repliables-dans-le-tableau.md, tâche T0a (le mouvement) : CA-3, CA-15 à CA-25.
//   node tools/qa/table-cards-browser.mjs        (Chromium, Storybook statique dist/storybook ; STORYBOOK_DIR pour une autre construction)
// Story : QA/Data/Table cards (Acceptance : cinq lignes ouvertes ; Collapsed : la ligne 3 repliée dès le montage) ; `window.__qa` : events, setWidth, addRow, load, setCollapsed.
// Écrit AVANT le code : rouge attendu tant que le mode `cards` n'existe pas. Seul prise sur le DOM : le contrat de structure de la spec (5.3) ; les éléments du harnais (`.title`, `#qa-card`) sont les siens.
// Mouvement (section 9) : `Element.prototype.animate` est enveloppé avant le chargement ; pendant un clic « tenu » (Q.hold), toute animation créée est mise en pause aussitôt et son `currentTime` est posé par le script.
// « Animation de la ligne » = créée sur la ligne `.lc-table__row` avec une image clé `height`. Limites : Chromium seulement (WebKit : non vérifié) ; le geste tactile n'est pas essayé.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';
import { launch } from './launch.mjs';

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
};

async function open(ctx, id = ACCEPTANCE) {
  const page = await ctx.newPage();
  await page.addInitScript(HOLD);
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`);
  await page.waitForFunction(() => window.__qa, null, { timeout: 15000 });
  await page.evaluate(INIT);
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

try {
  await presentation();
  await motion();
} finally { await browser.close(); server.close(); }
console.log(failures ? `${failures} échec(s)` : 'tout est vert');
process.exit(failures > 0 ? 1 : 0);
