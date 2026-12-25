// Défilement d'un texte coupé en navigateur réel (spec 2026-12-defilement-du-texte, T3 et T5 ; spec 2026-12-textes-longs-et-alignement, T1 : déclencheur `auto`, zone, CA-19) : CA-1 à CA-8, CA-11 et CA-12 (`trigger`, contexte tactile), titre de page (`lcPageHeaderTitle`) et texte coupé (`lcTruncate`).
// Les valeurs attendues viennent de la spec (40 px/s, 1,5 s, modes, pauses réglées) et de la géométrie lue dans la page, jamais d'un nombre recopié du moteur.
//   node tools/qa/text-scroll-browser.mjs        Storybook statique (STORYBOOK_DIR ou dist/storybook) ; story `qa-motion-text-scroll-acceptance--scroll`
// Contrat : titres `#t-default|once|bf|loop|short`, textes coupés `#x-default|once|bf|loop|short` dans une boîte de 200 px (`text-scroll.acceptance.qa.stories.ts`) ;
//   `-once|bf|loop` réglés sur l'élément à 300 px/s, pause 300 ms ; `-default` sans réglage (jetons du thème) ; `-short` tient dans la boîte.
//   T5 : textes coupés `#v-loop|short|hover` (`trigger: 'visible'`, `'visible'` qui tient, `'hover'` explicite) et vide `#spacer` pour sortir de l'écran en défilant.
//   Position = décalage du texte vers la gauche : `translate` de `.lc-marquee__text` (titre), `text-indent` de l'élément (texte coupé).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const storybookDir = process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook');
const URL_PATH = 'iframe.html?id=qa-motion-text-scroll-acceptance--scroll&viewMode=story';
const SPEED = 300; // px/s des éléments réglés
const PAUSE = 300; // ms

const server = await staticServer(storybookDir);
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const section = async (n, fn) => { try { await fn(); } catch (error) { check(false, `bloc ${n} interrompu`, error.message.split('\n')[0]); } };
const near = (a, b, eps) => Math.abs(a - b) <= eps;

/** `kind` : `t` titre (cible : le span du texte), `x` texte coupé (cible : l'élément). */
const target = (kind, id) => (kind === 't' ? `#${id} .lc-marquee__text` : `#${id}`);

async function open({ reduced = false, touch = false } = {}) {
  const context = await browser.newContext({ viewport: { width: 800, height: 900 }, reducedMotion: reduced ? 'reduce' : 'no-preference', hasTouch: touch });
  const page = await context.newPage();
  await page.goto(`${base}/${URL_PATH}`);
  await page.waitForSelector('#t-once .lc-marquee__text');
  await page.waitForTimeout(300);
  return { context, page };
}

/** État lu dans la page : décalage, animations, classes, écart du bord droit du texte à celui de la boîte, débordement. */
const state = (page, kind, id) => page.evaluate(([kind, id]) => {
  const host = document.getElementById(id);
  const el = kind === 't' ? host.querySelector('.lc-marquee__text') : host;
  const cs = getComputedStyle(el);
  const range = document.createRange();
  range.selectNodeContents(el);
  const r = range.getBoundingClientRect();
  const h = host.getBoundingClientRect();
  return {
    pos: kind === 't' ? (cs.translate === 'none' ? 0 : -parseFloat(cs.translate)) : -parseFloat(cs.textIndent),
    anims: el.getAnimations().length,
    running: host.classList.contains('lc-marquee--running') || host.classList.contains('lc-truncate--scrolling'),
    textOverflow: getComputedStyle(host).textOverflow,
    startGap: Math.round(r.left - h.left),
    distance: kind === 't' ? r.width - host.clientWidth : host.scrollWidth - host.clientWidth,
    title: host.getAttribute('title'),
  };
}, [kind, id]);

/** Relevé image par image pendant `ms` ; `t0` : l'instant du geste (clic pour un titre, entrée du pointeur pour un texte coupé). */
const record = (page, kind, id, ms) => page.evaluate(([kind, id, ms]) => new Promise((resolve) => {
  const host = document.getElementById(id);
  const el = kind === 't' ? host.querySelector('.lc-marquee__text') : host;
  const range = document.createRange();
  range.selectNodeContents(el);
  const samples = [];
  let t0 = null;
  host.addEventListener(kind === 't' ? 'click' : 'mouseenter', () => { t0 = document.timeline.currentTime; }, { once: true });
  const begin = performance.now();
  const tick = () => {
    const cs = getComputedStyle(el);
    const gap = (range.selectNodeContents(el), range.getBoundingClientRect().right - (host.getBoundingClientRect().right - parseFloat(getComputedStyle(host).paddingRight))); // sans la bande d'estompage
    samples.push({ t: document.timeline.currentTime, p: kind === 't' ? (cs.translate === 'none' ? 0 : -parseFloat(cs.translate)) : -parseFloat(cs.textIndent), n: el.getAnimations().length, gap });
    if (performance.now() - begin < ms) requestAnimationFrame(tick); else resolve({ t0, samples });
  };
  tick();
}), [kind, id, ms]);

/** Régression linéaire position / temps : pente en px/s et plus grand écart à la droite. */
function fit(points) {
  const n = points.length;
  const mt = points.reduce((s, q) => s + q.t, 0) / n;
  const mp = points.reduce((s, q) => s + q.p, 0) / n;
  const slope = points.reduce((s, q) => s + (q.t - mt) * (q.p - mp), 0) / points.reduce((s, q) => s + (q.t - mt) ** 2, 0);
  return { slope: slope * 1000, residual: Math.max(...points.map((q) => Math.abs(q.p - (mp + slope * (q.t - mt))))) };
}

/** Découpe un relevé en phases : départ (pause), aller, bout (plateau), retour, repos ; `d` : distance à parcourir. */
function phases(rec, d) {
  const s = rec.samples.filter((q) => q.t > rec.t0);
  const iRise = s.findIndex((q) => q.p > 1);
  const iTop = s.findIndex((q, i) => i > iRise && q.p >= d - 6);
  let iLeave = iTop; while (iLeave >= 0 && iLeave < s.length && s[iLeave].p >= d - 6) iLeave += 1;
  const iHome = s.findIndex((q, i) => i > iLeave && q.p <= 1);
  const fwd = s.slice(iRise, iTop);
  const back = s.slice(iLeave, iHome);
  const jump = s.slice(1).reduce((m, q, i) => Math.max(m, Math.abs(q.p - s[i].p) - (SPEED * 1.5 * (q.t - s[i].t)) / 1000), 0); // saut au-delà de 1,5 × la vitesse réglée
  return { s, iRise, iTop, iLeave, iHome, fwd, back, jump, startPause: iRise > 0 ? s[iRise].t - rec.t0 : NaN, endPause: iTop >= 0 && iLeave > iTop ? s[iLeave - 1].t - s[iTop].t : 0, topGap: iTop >= 0 && iLeave > iTop ? s[(iTop + iLeave - 1) >> 1].gap : NaN };
}

const gesture = { t: (page, id) => page.click(`#${id}`), x: async (page, id) => { await page.mouse.move(0, 0); await page.hover(`#${id}`); } };
const names = { t: 'titre', x: 'texte coupé' };
const modes = { once: 'once', bf: 'back-and-forth', loop: 'loop' };

// CA-1, CA-2, CA-3, CA-4 (cycle) : un relevé par mode et par usage, mouvement réel à 300 px/s.
for (const kind of ['t', 'x']) {
  for (const [id, mode] of Object.entries(modes)) {
    await section(`${kind}-${id}`, async () => {
      const { context, page } = await open();
      const dom = `${kind}-${id}`;
      const rest = await state(page, kind, dom);
      const d = rest.distance;
      check(d > 50, `${names[kind]} ${mode} : le texte déborde (témoin, ${Math.round(d)} px)`, String(d));
      const cycle = 2 * PAUSE + (2 * d * 1000) / SPEED;
      if (kind === 't' && mode === 'loop') { await page.click(`#${dom}`); await page.waitForFunction((sel) => document.querySelector(sel).getAnimations().length === 0, target(kind, dom)); } // arrêt, puis le relevé repart du clic
      const rec = record(page, kind, dom, (mode === 'loop' ? 2 : 1) * cycle + 900);
      await gesture[kind](page, dom);
      const r = phases(await rec, d);
      const label = `${names[kind]} ${mode}`;
      check(r.iRise > 0 && r.iTop > r.iRise, `${label} : le texte part puis atteint la fin`, JSON.stringify({ iRise: r.iRise, iTop: r.iTop, n: r.s.length }));
      if (!(r.iRise > 0 && r.iTop > r.iRise)) return;
      check(near(r.startPause, PAUSE, 150), `CA-5 ${label} : pause de départ = ${PAUSE} ms réglées sur l'élément (${Math.round(r.startPause)} ms)`, String(r.startPause));
      const f = fit(r.fwd);
      check(near(f.slope, SPEED, SPEED * 0.08) && f.residual <= 2, `CA-1 ${label} : aller à vitesse constante (${Math.round(f.slope)} px/s pour ${SPEED}, écart max ${f.residual.toFixed(1)} px, ${r.fwd.length} points)`, JSON.stringify(f));
      if (mode !== 'once') check(r.topGap <= 1.5 && r.topGap >= -1.5, `${label} : au bout, la fin du texte est contre le bord de la boîte (${r.topGap.toFixed(1)} px)`, String(r.topGap));
      check(r.iHome > r.iLeave && r.back.length > 3, `${label} : retour jusqu'au début`, JSON.stringify({ iLeave: r.iLeave, iHome: r.iHome }));
      if (r.iHome > r.iLeave && r.back.length > 3) {
        const b = fit(r.back);
        check(near(-b.slope, SPEED, SPEED * 0.08) && b.residual <= 2, `CA-1 ${label} : retour à vitesse constante, sens inverse (${Math.round(b.slope)} px/s, écart max ${b.residual.toFixed(1)} px)`, JSON.stringify(b));
      }
      check(r.jump <= 3, `CA-2 ${label} : aucun saut de position d'une image à l'autre (excès max ${r.jump.toFixed(1)} px)`, String(r.jump));
      if (mode === 'once') check(r.endPause <= 120, `CA-2 ${label} : aucune pause au bout (${Math.round(r.endPause)} ms)`, String(r.endPause));
      else check(near(r.endPause, PAUSE, 150), `CA-3 ${label} : pause au bout = ${PAUSE} ms réglées (${Math.round(r.endPause)} ms)`, String(r.endPause));
      if (mode === 'loop') {
        const again = r.s.findIndex((q, i) => i > r.iHome && q.p > 1);
        check(again > r.iHome, 'CA-4 loop : recommence après le retour (second aller)', JSON.stringify({ iHome: r.iHome, again }));
        if (again > r.iHome) check(near(r.s[again].t - r.s[r.iHome].t, PAUSE, 150), `CA-4 loop : pause au début avant de recommencer = ${PAUSE} ms (${Math.round(r.s[again].t - r.s[r.iHome].t)} ms)`, String(r.s[again].t - r.s[r.iHome].t));
        check(r.s.at(-1).n === 1, 'CA-4 loop : tourne encore à la fin du relevé', String(r.s.at(-1).n));
      } else {
        const end = await state(page, kind, dom);
        const last = r.s.at(-1);
        check(last.n === 0 && last.p === 0 && end.anims === 0 && !end.running && end.startGap === 0 && end.textOverflow === 'ellipsis', `CA-${mode === 'once' ? 2 : 3} ${label} : arrêt au début avec « … », plus d'animation, classe retirée`, JSON.stringify({ last, end }));
      }
      await context.close();
    });
  }
}

// CA-1 aux valeurs du thème : le texte coupé par défaut (40 px/s), aller seul.
await section('x-default vitesse', async () => {
  const { context, page } = await open();
  const d = (await state(page, 'x', 'x-default')).distance;
  const rec = record(page, 'x', 'x-default', 1500 + (d * 1000) / 40 + 600);
  await gesture.x(page, 'x-default');
  const r = phases(await rec, d);
  check(r.fwd.length > 20, 'CA-1 thème : x-default défile', String(r.fwd.length));
  if (r.fwd.length > 20) { const f = fit(r.fwd); check(near(f.slope, 40, 40 * 0.08) && f.residual <= 2, `CA-1/CA-6 thème : aller à 40 px/s (${f.slope.toFixed(1)} px/s, écart max ${f.residual.toFixed(1)} px)`, JSON.stringify(f)); check(near(r.startPause, 1500, 150), `CA-6 thème : pause de départ de 1,5 s (${Math.round(r.startPause)} ms)`, String(r.startPause)); }
  await context.close();
});

/** Plan lu sur l'animation en cours : mode déduit des décalages des images clés et des itérations, durée, vitesse. */
const plan = (page, kind, id) => page.evaluate(([kind, id]) => {
  const el = kind === 't' ? document.querySelector(`#${id} .lc-marquee__text`) : document.getElementById(id);
  const a = el.getAnimations()[0];
  if (!a) return null;
  const t = a.effect.getComputedTiming();
  return { duration: t.duration, iterations: t.iterations, easing: a.effect.getTiming().easing, offsets: a.effect.getKeyframes().map((k) => k.offset) };
}, [kind, id]);
const waitAnim = (page, kind, id) => page.waitForFunction((sel) => document.querySelector(sel)?.getAnimations().length > 0, target(kind, id), { timeout: 4000 }).then(() => true, () => false);
/** Pauses (ms) et vitesse (px/s) déduites d'un plan, pour une distance `d` : aller = (offset 3 - offset 2) × durée … */
const read = (p, d) => { const [, a, b, c] = p.offsets; const leg = (b - a) * p.duration; return { start: a * p.duration, end: (c - b) * p.duration, speed: (d * 1000) / leg, back: p.duration * (1 - c) }; };

// CA-6 : valeurs par défaut sans réglage ni jeton posé (thème de Storybook).
await section('CA-6', async () => {
  const { context, page } = await open();
  for (const [kind, id, iterations, mode] of [['t', 't-default', 1, 'back-and-forth'], ['x', 'x-default', Infinity, 'loop']]) {
    const d = (await state(page, kind, id)).distance;
    if (kind === 'x') await gesture.x(page, id);
    check(await waitAnim(page, kind, id), `CA-6 ${names[kind]} sans réglage : défile`);
    const p = await plan(page, kind, id);
    const r = read(p, d);
    check(near(r.speed, 40, 0.4) && near(r.start, 1500, 3) && near(r.end, 1500, 3) && near(r.back * 40 / 1000, d, 0.4) && p.iterations === iterations && p.easing === 'linear',
      `CA-6 ${names[kind]} par défaut : ${mode}, 40 px/s, pause 1,5 s au début et au bout, courbe linéaire`, JSON.stringify({ d, ...r, iterations: p.iterations, easing: p.easing }));
  }
  await context.close();
});

// CA-5 : jeton système, puis jeton de composant, puis réglage de l'élément. Les jetons sont posés sur <html> (les jetons de composant renvoient au système dans la feuille du thème).
await section('CA-5', async () => {
  const { context, page } = await open();
  const set = (name, value) => page.evaluate(([n, v]) => (v === null ? document.documentElement.style.removeProperty(n) : document.documentElement.style.setProperty(n, v)), [name, value]);
  const restart = async (kind, id) => { await gesture[kind](page, id); await waitAnim(page, kind, id); return plan(page, kind, id); };
  for (const [kind, id, comp] of [['t', 't-default', 'page-header-title-scroll'], ['x', 'x-default', 'truncate']]) {
    const d = (await state(page, kind, id)).distance;
    const label = names[kind];
    await set('--lc-sys-text-scroll-speed', '100'); await set('--lc-sys-text-scroll-pause', '200ms');
    let r = read(await restart(kind, id), d);
    check(near(r.speed, 100, 1) && near(r.start, 200, 3) && near(r.end, 200, 3), `CA-5 ${label} : jetons système (100 px/s, 200 ms) appliqués`, JSON.stringify(r));
    await set(`--lc-${comp}-speed`, '20'); await set(`--lc-${comp}-pause`, '700ms');
    r = read(await restart(kind, id), d);
    check(near(r.speed, 20, 0.3) && near(r.start, 700, 3) && near(r.end, 700, 3), `CA-5 ${label} : le jeton de composant (20 px/s, 700 ms) l'emporte sur le système`, JSON.stringify(r));
    await set(`--lc-${comp}-mode`, 'once');
    const once = await restart(kind, id);
    check(once.iterations === 1 && near(read(once, d).end, 0, 1), `CA-5 ${label} : jeton de mode once appliqué (pas de pause au bout)`, JSON.stringify(once));
    await set(`--lc-${comp}-mode`, 'loop');
    check((await restart(kind, id)).iterations === Infinity, `CA-5 ${label} : jeton de mode loop appliqué (itérations infinies)`);
    for (const n of ['--lc-sys-text-scroll-speed', '--lc-sys-text-scroll-pause', `--lc-${comp}-speed`, `--lc-${comp}-pause`, `--lc-${comp}-mode`]) await set(n, null);
    await page.mouse.move(0, 0);
  }
  // Réglage de l'élément > thème : les trois éléments `-once|bf|loop` tournent à 300 px/s alors que le thème dit 40 (preuve du relevé CA-1 ci-dessus) ; ici sur le plan.
  for (const [kind, id] of [['t', 't-bf'], ['x', 'x-bf']]) {
    const d = (await state(page, kind, id)).distance;
    const r = read(await restart(kind, id), d);
    check(near(r.speed, SPEED, 3) && near(r.start, PAUSE, 3), `CA-5 ${names[kind]} : le réglage de l'élément (${SPEED} px/s, ${PAUSE} ms) l'emporte sur le thème`, JSON.stringify(r));
  }
  await context.close();
});

// CA-4 : arrêt et relance au clic (titre et texte coupé), et au toucher (titre).
await section('CA-4 clic', async () => {
  for (const touch of [false, true]) {
    const { context, page } = await open({ touch });
    const tap = async (id) => { const b = await page.locator(`#${id}`).boundingBox(); if (touch) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
    const how = touch ? 'toucher' : 'clic';
    await waitAnim(page, 't', 't-loop');
    await tap('t-loop');
    await page.waitForTimeout(150);
    let s = await state(page, 't', 't-loop');
    check(s.anims === 0 && s.pos === 0 && !s.running && s.startGap === 0 && s.textOverflow === 'ellipsis', `CA-4 titre loop : un ${how} l'arrête au début avec « … »`, JSON.stringify(s));
    await page.waitForTimeout(2 * PAUSE + 600);
    s = await state(page, 't', 't-loop');
    check(s.anims === 0 && s.pos === 0, `CA-4 titre loop : reste arrêté (aucun redémarrage seul)`, JSON.stringify(s));
    await tap('t-loop');
    check(await waitAnim(page, 't', 't-loop'), `CA-4 titre loop : un second ${how} le relance`);
    await page.waitForTimeout(PAUSE + 300);
    check((await state(page, 't', 't-loop')).pos > 5, `CA-4 titre loop : relancé, le texte avance (${how})`);
    if (!touch) {
      await page.mouse.move(0, 0);
      await page.hover('#x-loop');
      check(await waitAnim(page, 'x', 'x-loop'), 'CA-4 texte coupé loop : défile au survol');
      await page.mouse.click(...(await page.locator('#x-loop').boundingBox().then((b) => [b.x + b.width / 2, b.y + b.height / 2])));
      await page.waitForTimeout(150);
      s = await state(page, 'x', 'x-loop');
      check(s.anims === 0 && s.pos === 0 && !s.running && s.startGap === 0 && s.textOverflow === 'ellipsis', 'CA-4 texte coupé loop : un clic l\'arrête au début avec « … »', JSON.stringify(s));
      await page.waitForTimeout(2 * PAUSE + 600);
      check((await state(page, 'x', 'x-loop')).anims === 0, 'CA-4 texte coupé loop : reste arrêté pointeur dessus');
      await page.mouse.click(...(await page.locator('#x-loop').boundingBox().then((b) => [b.x + b.width / 2, b.y + b.height / 2])));
      check(await waitAnim(page, 'x', 'x-loop'), 'CA-4 texte coupé loop : un second clic le relance');
      await page.mouse.move(0, 0);
      await page.waitForTimeout(150);
      s = await state(page, 'x', 'x-loop');
      check(s.anims === 0 && s.pos === 0 && !s.running, 'CA-4 texte coupé loop : le pointeur sorti l\'arrête', JSON.stringify(s));
      // Les autres modes ne s'arrêtent pas au clic : ils finissent seuls.
      await page.hover('#x-bf');
      await waitAnim(page, 'x', 'x-bf');
      await page.mouse.click(...(await page.locator('#x-bf').boundingBox().then((b) => [b.x + b.width / 2, b.y + b.height / 2])));
      await page.waitForTimeout(200);
      check((await state(page, 'x', 'x-bf')).anims === 1, 'CA-4 texte coupé back-and-forth : un clic ne l\'arrête pas');
    }
    await context.close();
  }
});

// CA-7 : mouvement réduit, dans les trois modes, titre et texte coupé ; `lcTruncate` garde son `title`.
await section('CA-7', async () => {
  const { context, page } = await open({ reduced: true });
  for (const kind of ['t', 'x']) {
    for (const id of ['default', ...Object.keys(modes)]) {
      const dom = `${kind}-${id}`;
      await gesture[kind](page, dom);
      await page.waitForTimeout(PAUSE + 400);
      const s = await state(page, kind, dom);
      check(s.anims === 0 && s.pos === 0 && !s.running, `CA-7 ${names[kind]} ${id} : rien ne bouge en mouvement réduit`, JSON.stringify(s));
      await page.mouse.move(0, 0);
    }
  }
  const full = await page.evaluate(() => document.getElementById('x-default').textContent);
  check((await state(page, 'x', 'x-loop')).title === full && (await state(page, 'x', 'x-short')).title === null, 'CA-7 texte coupé : title = texte entier, seulement quand il déborde', JSON.stringify([await state(page, 'x', 'x-loop'), await state(page, 'x', 'x-short')]));
  await context.close();
});

// CA-8 : un texte qui tient ne bouge pas et ne reçoit aucune classe de défilement.
await section('CA-8', async () => {
  const { context, page } = await open();
  for (const kind of ['t', 'x']) {
    const dom = `${kind}-short`;
    const before = await state(page, kind, dom);
    check(before.distance <= 1, `CA-8 ${names[kind]} court : le texte tient (témoin)`, String(before.distance));
    await gesture[kind](page, dom);
    await page.waitForTimeout(PAUSE + 600);
    const s = await state(page, kind, dom);
    check(s.anims === 0 && s.pos === 0 && !s.running, `CA-8 ${names[kind]} court : aucune animation ni classe de défilement, même au geste`, JSON.stringify(s));
  }
  await context.close();
});

// CA-11 et CA-12 (T5) : `trigger`, contexte tactile (aucun survol ni focus : jamais de pointeur posé sur un texte).
const scrollTo = (page, y) => page.evaluate((y) => window.scrollTo(0, y), y);
const toggleToken = (page, value) => page.evaluate((v) => (v === null ? document.documentElement.style.removeProperty('--lc-truncate-trigger') : document.documentElement.style.setProperty('--lc-truncate-trigger', v)), value);
/** Le jeton est relu quand la visibilité change : on sort l'élément de l'écran et on le ramène. */
const reenter = async (page) => { await scrollTo(page, 3000); await page.waitForTimeout(300); await scrollTo(page, 0); await page.waitForTimeout(300); };
const at = (page, id) => state(page, 'x', id);

await section('CA-11', async () => {
  const { context, page } = await open({ touch: true });
  const d = (await at(page, 'v-loop')).distance;
  check(d > 50, `CA-11 v-loop : le texte déborde (témoin, ${Math.round(d)} px)`, String(d));
  check(await waitAnim(page, 'x', 'v-loop'), 'CA-11 visible : le texte défile sans pointeur ni focus (tactile)');
  await page.waitForTimeout(PAUSE + 300);
  let s = await at(page, 'v-loop');
  check(s.pos > 5 && s.running && s.anims === 1, 'CA-11 visible : le texte avance et porte la classe de défilement', JSON.stringify(s));
  // loop : tourne tant qu'il est visible (au moins deux départs en deux cycles).
  const cycle = 2 * PAUSE + (2 * d * 1000) / SPEED;
  const rises = await page.evaluate(([ms]) => new Promise((resolve) => {
    const el = document.getElementById('v-loop');
    let prev = -parseFloat(getComputedStyle(el).textIndent), count = 0;
    const begin = performance.now();
    const tick = () => { const p = -parseFloat(getComputedStyle(el).textIndent); if (prev <= 1 && p > 1) count += 1; prev = p; if (performance.now() - begin < ms) requestAnimationFrame(tick); else resolve(count); };
    tick();
  }), [2 * cycle + 400]);
  check(rises >= 2, `CA-11 visible loop : repart à chaque tour tant qu'il est visible (${rises} départs en ${Math.round(2 * cycle)} ms)`, String(rises));
  // sort de l'écran : arrêt au début avec « … ».
  await scrollTo(page, 3000);
  await page.waitForTimeout(300);
  s = await at(page, 'v-loop');
  check(s.anims === 0 && s.pos === 0 && !s.running && s.startGap === 0 && s.textOverflow === 'ellipsis', 'CA-11 visible : sorti de l\'écran par le défilement de la page, il s\'arrête au début avec « … »', JSON.stringify(s));
  await page.waitForTimeout(2 * PAUSE + 400);
  check((await at(page, 'v-loop')).anims === 0, 'CA-11 visible : reste arrêté tant qu\'il est hors écran');
  await scrollTo(page, 0);
  check(await waitAnim(page, 'x', 'v-loop'), 'CA-11 visible : revenu à l\'écran, il repart');
  // hover : rien ne bouge sans survol ; le survol le fait défiler (comportement CA-1 à CA-8 inchangé).
  s = await at(page, 'v-hover');
  check(s.distance > 50 && s.anims === 0 && s.pos === 0 && !s.running, 'CA-11 hover : rien ne bouge sans survol (texte qui déborde, visible à l\'écran)', JSON.stringify(s));
  await page.waitForTimeout(1000);
  check((await at(page, 'v-hover')).anims === 0, 'CA-11 hover : toujours immobile une seconde plus tard (v-hover, trigger hover explicite)');
  await page.mouse.move(0, 0);
  await page.hover('#v-hover');
  check(await waitAnim(page, 'x', 'v-hover'), 'CA-11 hover : le survol le fait défiler');
  await context.close();
});

await section('CA-12', async () => {
  const { context, page } = await open({ touch: true });
  // Jeton de thème seul : x-loop n'a aucun réglage `trigger`, il ne défile pas tant que le jeton vaut `hover`, jusqu'à ce que `--lc-truncate-trigger: visible` soit posé.
  await toggleToken(page, 'hover');
  await reenter(page);
  await page.waitForTimeout(500);
  check((await at(page, 'x-loop')).anims === 0, 'CA-12 témoin : x-loop avec le jeton `hover` et sans réglage `trigger` reste immobile');
  await toggleToken(page, 'visible');
  await reenter(page);
  check(await waitAnim(page, 'x', 'x-loop'), 'CA-12 le jeton --lc-truncate-trigger: visible suffit, sans réglage de l\'élément');
  check((await at(page, 'v-hover')).anims === 0 && (await at(page, 'v-hover')).pos === 0, 'CA-12 { trigger: \'hover\' } sur l\'élément l\'emporte sur le jeton visible', JSON.stringify(await at(page, 'v-hover')));
  await context.close();
  // Mouvement réduit : rien ne bouge, même visible.
  const reduced = await open({ touch: true, reduced: true });
  await reduced.page.waitForTimeout(PAUSE + 600);
  for (const id of ['v-loop', 'v-short']) {
    const s = await at(reduced.page, id);
    check(s.anims === 0 && s.pos === 0 && !s.running, `CA-12 mouvement réduit : ${id} (visible) ne bouge pas`, JSON.stringify(s));
  }
  await toggleToken(reduced.page, 'visible');
  await reenter(reduced.page);
  await reduced.page.waitForTimeout(PAUSE + 400);
  check((await at(reduced.page, 'x-loop')).anims === 0, 'CA-12 mouvement réduit : jeton visible, x-loop ne bouge pas');
  await reduced.context.close();
  // Texte qui tient : aucune animation, mouvement normal.
  const fit1 = await open({ touch: true });
  await fit1.page.waitForTimeout(PAUSE + 600);
  const s = await at(fit1.page, 'v-short');
  check(s.distance <= 1 && s.anims === 0 && s.pos === 0 && !s.running, 'CA-12 texte qui tient en visible : aucune animation', JSON.stringify(s));
  await fit1.context.close();
});


// T1 de la spec 2026-12-textes-longs-et-alignement : déclencheur `auto` (défaut du thème), contexte à pointeur fin puis contexte `hasTouch`.
// Contrat de story en plus : un lien-zone `#z-link` (`<a href="#z-cible" data-lc-truncate-zone>` de 200 px, 24 px de marge intérieure) contenant le texte coupé `#z-text` (`lcTruncate`, sans réglage).
const setRoot = (page, name, value) => page.evaluate(([n, v]) => document.documentElement.style.setProperty(n, v), [name, value]);
const jump = (page) => page.evaluate(() => { const e = document.getElementById('x-default'); e.parentElement.style.width = '199px'; e.textContent += ' (suite)'; });

await section('T1 CA-1 auto pointeur fin', async () => {
  const { context, page } = await open();
  check(await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches), 'T1 CA-1 témoin : le contexte a un pointeur fin');
  await page.waitForTimeout(PAUSE + 900);
  check((await at(page, 'x-default')).anims === 0, 'T1 CA-1 auto : sans survol ni focus, rien ne bouge malgré le texte visible', JSON.stringify(await at(page, 'x-default')));
  await page.hover('#x-default');
  check(await waitAnim(page, 'x', 'x-default'), 'T1 CA-1 auto : le survol le fait défiler');
  await page.mouse.move(0, 0);
  await page.waitForTimeout(150);
  let s = await at(page, 'x-default');
  check(s.anims === 0 && s.pos === 0 && !s.running && s.startGap === 0, 'T1 CA-1 auto : la sortie ramène text-indent à 0, sans animation', JSON.stringify(s));
  await page.focus('#x-default');
  check(await waitAnim(page, 'x', 'x-default'), 'T1 CA-1 auto : le focus clavier le fait défiler');
  await page.evaluate(() => document.getElementById('x-default').blur());
  await page.waitForTimeout(150);
  s = await at(page, 'x-default');
  check(s.anims === 0 && s.pos === 0 && !s.running, 'T1 CA-1 auto : la perte du focus ramène text-indent à 0', JSON.stringify(s));
  // Zone : survoler la marge du lien (hors du texte) fait défiler le texte ; le clic suit le lien sans arrêter le défilement.
  const zone = await page.locator('#z-link').boundingBox();
  await page.mouse.move(zone.x + 4, zone.y + 4);
  check(await waitAnim(page, 'x', 'z-text'), 'T1 CA-4 zone : survoler la marge du lien (hors du texte) fait défiler le texte');
  await page.mouse.click(zone.x + 4, zone.y + 4);
  await page.waitForTimeout(150);
  const hash = await page.evaluate(() => location.hash);
  check(hash === '#z-cible' && (await at(page, 'z-text')).anims === 1, 'T1 CA-4 zone : un clic suit le lien (#z-cible) sans arrêter le défilement', hash);
  await context.close();
});

await section('T1 CA-2 auto tactile', async () => {
  const { context, page } = await open({ touch: true });
  check(await page.evaluate(() => !matchMedia('(hover: hover) and (pointer: fine)').matches), 'T1 CA-2 témoin : le contexte hasTouch n\'a pas de survol');
  // Thème en `loop` (jeton de mode) ; vitesse et pause accélérées pour le relevé ; on ramène le texte à l'écran pour qu'il les relise.
  await setRoot(page, '--lc-truncate-mode', 'loop');
  await setRoot(page, '--lc-truncate-speed', String(SPEED));
  await setRoot(page, '--lc-truncate-pause', `${PAUSE}ms`);
  await reenter(page);
  const d = (await state(page, 'x', 'x-default')).distance;
  const cycle = 2 * PAUSE + (2 * d * 1000) / SPEED;
  const rec = await page.evaluate(([ms]) => new Promise((resolve) => {
    const el = document.getElementById('x-default');
    const samples = [];
    const begin = performance.now();
    const tick = () => { samples.push({ t: performance.now() - begin, p: -parseFloat(getComputedStyle(el).textIndent), n: el.getAnimations().length, it: el.getAnimations()[0]?.effect.getComputedTiming().iterations ?? null }); if (performance.now() - begin < ms) requestAnimationFrame(tick); else resolve(samples); };
    tick();
  }), [2 * cycle + 800]);
  const rises = rec.filter((q, i) => i > 0 && rec[i - 1].p <= 1 && q.p > 1).length;
  const max = Math.max(...rec.map((q) => q.p));
  check(rises === 1 && near(max, d, 3), `T1 CA-2 : une seule passe de 0 jusqu'au débordement (${rises} départ, maximum ${Math.round(max)} px pour ${Math.round(d)}) malgré truncate.mode: loop`, JSON.stringify({ rises, max, d }));
  check(rec.find((q) => q.n > 0)?.it === 1, 'T1 CA-2 : le passage est en `once` (une itération) malgré le jeton loop', String(rec.find((q) => q.n > 0)?.it));
  const end = await state(page, 'x', 'x-default');
  check(end.anims === 0 && end.pos === 0 && end.startGap === 0 && end.textOverflow === 'ellipsis', 'T1 CA-2 : après la passe, aucune animation, text-indent à 0, « … » affiché', JSON.stringify(end));
  await jump(page);
  await page.waitForTimeout(PAUSE + 700);
  const after = await state(page, 'x', 'x-default');
  check(after.anims === 0 && after.pos === 0, 'T1 CA-2 : un redimensionnement et un changement de texte ne relancent rien', JSON.stringify(after));
  await reenter(page);
  check(await waitAnim(page, 'x', 'x-default'), 'T1 CA-2 : sorti puis ramené à l\'écran, il refait une passe');
  // Un mode posé sur l'élément l'emporte : x-loop reste en boucle.
  check((await plan(page, 'x', 'x-loop'))?.iterations === Infinity, 'T1 CA-2 : le mode loop posé sur l\'élément (x-loop) l\'emporte sur once imposé');
  await context.close();
});

// CA-19 : tactile et mouvement réduit, le texte passe à la ligne ; avec pointeur fin, il reste coupé (CA-3).
await section('CA-19', async () => {
  const lines = (page, id) => page.evaluate((id) => {
    const el = document.getElementById(id);
    const whole = document.createRange(); whole.selectNodeContents(el);
    const one = document.createRange(); one.setStart(el.firstChild, 0); one.setEnd(el.firstChild, 1);
    return { ratio: whole.getBoundingClientRect().height / one.getBoundingClientRect().height, overflow: el.scrollWidth - el.clientWidth, anims: el.getAnimations().length, full: el.textContent.length, title: el.getAttribute('title') };
  }, id);
  const touch = await open({ touch: true, reduced: true });
  await touch.page.waitForTimeout(PAUSE + 600);
  for (const id of ['x-default', 'v-loop']) {
    const s = await lines(touch.page, id);
    check(s.ratio >= 1.8 && s.overflow <= 1 && s.anims === 0, `CA-19 ${id} : sur tactile avec mouvement réduit, le texte long passe à la ligne, sans débordement ni mouvement (${s.ratio.toFixed(1)} lignes)`, JSON.stringify(s));
  }
  const short = await lines(touch.page, 'x-short');
  check(short.ratio < 1.2, 'CA-19 texte court : une seule ligne', JSON.stringify(short));
  await touch.context.close();
  const mouse = await open({ reduced: true });
  const s = await lines(mouse.page, 'x-default');
  check(s.ratio < 1.2 && s.overflow > 1 && s.title !== null, 'CA-19 témoin : à pointeur fin avec mouvement réduit, le texte reste coupé (title posé)', JSON.stringify(s));
  await mouse.context.close();
});

await browser.close();
server?.close();
console.log(failures === 0 ? 'text-scroll-browser : tout est OK' : `text-scroll-browser : ${failures} KO`);
process.exit(failures === 0 ? 0 : 1);
