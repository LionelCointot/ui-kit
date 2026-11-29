// Sonde de mouvement WAAPI (spec 2026-12-tests-mouvement, §5 a) : le temps est posé, jamais attendu.
//   await installProbe(page)                                     avant la navigation : l'enregistreur capte les animations dès leur création, y compris celles déjà finies à la lecture
//   const r = await probe(page, async () => { … action … }, { select, points: [0, .25, .5, .75], shared })
// L'action lancée, chaque animation retenue (celles dont la cible vérifie `select`) est mise en pause dès sa création, puis `currentTime` est posé
// explicitement à `délai + point × activeDuration` (une itération si elle est infinie) ; avec `shared`, tous au même instant `point × plus grand endTime` (cascades : on voit les décalages).
// `styles: ['color']` : propriétés calculées lues en plus, à chaque point, dans `items[i].styles` (couleur d'un flash, par exemple).
// Résultat : `animations` (durée, délai, fill, courbe… lus sur getComputedTiming / getTiming), `points[i].items` (rectangle réel et opacité calculée de chaque cible, jamais une chaîne transform / translate),
// `final` (à 100 % : animations finies, cibles encore vivantes ou retirées, focus : une sortie `animate.leave` retire l'élément, son rectangle n'a plus de sens), `reduced` (mouvement réduit émulé).
// Mouvement réduit : aucune animation ou `activeDuration` nulle est un résultat lisible (`still(r)`).
// `match: [sélecteurs]` : `animations[i].matches[j]` dit si la cible vérifie le sélecteur j ; `props` / `pseudo` : propriétés animées et pseudo-élément ; `overflow: true` : `points[i].overflow` et `final.overflow` = défilement horizontal de la page à ce point.
// `counts: { nom: sélecteur }` : nombre d'éléments par sélecteur à chaque point (`points[i].counts`) et à la fin (`final.counts`) ; chaque cible porte `inert`, chaque point `focus`.
// `chained` / `chainedInfo` : animations nées après les `finish()` (chaîne : étape B à la fin de A, étape C par minuterie après B…), relevées tour par tour (arrêt après 3 s simulées sans nouveauté, 40 tours au plus) : décrites (propriétés, durée, itérations) et scrutées (`overflow` à 0, 50 %, fin), jamais mesurées en position. Avec `page.clock` installée, chaque tour avance l'horloge simulée.
// shortcut: le délai d'une animation CSS n'est vu qu'à l'image suivante (balayage par image) ; les chronologies de défilement sont ignorées.

/** Enregistreur posé par `addInitScript` : enveloppe `Element.prototype.animate`, écoute `animationstart` / `transitionrun` (sur window : `document.open()` efface les écouteurs du document), balaie `document.getAnimations()` à chaque image. */
const recorder = () => {
  if (window.__lcMotion) return;
  const st = { on: false, freeze: false, list: [], seen: new Set(), before: new Set() };
  const take = (a) => {
    if (!st.on || !a?.effect?.target || st.seen.has(a) || st.before.has(a)) return;
    st.seen.add(a); st.list.push(a);
    if (st.freeze) a.pause();
  };
  const sweep = () => { if (!st.on) return; document.getAnimations().forEach(take); requestAnimationFrame(sweep); };
  const SKIP = new Set(['offset', 'computedOffset', 'easing', 'composite']);
  st.describe = (el) => (el ? `${el.localName}${el.id ? `#${el.id}` : ''}${typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/).join('.')}` : ''}` : null);
  // Propriétés animées (noms des images clés), nature, pseudo-élément et, pour chaque sélecteur de `match`, si la cible le vérifie.
  st.extra = (a, match) => ({ kind: a instanceof CSSTransition ? 'transition' : a instanceof CSSAnimation ? 'animation' : 'waapi', props: [...new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k)).filter((k) => !SKIP.has(k)))], pseudo: a.effect.pseudoElement ?? '', matches: (match ?? []).map((q) => a.effect.target.matches(q)) });
  st.chain = new Set();
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (...args) { const a = animate.apply(this, args); take(a); return a; };
  for (const type of ['animationstart', 'transitionrun']) window.addEventListener(type, (e) => { if (e.target instanceof Element) e.target.getAnimations().forEach(take); }, true);
  /** Démarre un enregistrement : les animations déjà en cours (boucles infinies) sont ignorées. */
  st.begin = (freeze) => { st.before = new Set(document.getAnimations()); st.list = []; st.seen = new Set(); st.chain = new Set(); st.on = true; st.freeze = freeze; requestAnimationFrame(sweep); };
  st.end = () => { document.getAnimations().forEach(take); st.on = false; };
  window.__lcMotion = st;
};

/** À appeler avant la navigation (ou le `setContent`) de la page. */
export const installProbe = (page) => page.addInitScript(recorder);

/** Début d'enregistrement hors sonde (fidelite) : rien n'est figé, `window.__lcMotion.list` reçoit toute animation créée ensuite. */
export const beginRecording = (freeze = false) => window.__lcMotion.begin(freeze);

const quietWait = ({ ms }) => new Promise((resolve) => {
  const st = window.__lcMotion;
  let count = -1, since = performance.now();
  (function tick() {
    if (st.list.length !== count) { count = st.list.length; since = performance.now(); }
    if (performance.now() - since >= ms) resolve(count); else setTimeout(tick, 25);
  })();
});

const measure = async ({ select, points, shared, styles, match, overflow, counts }) => {
  const st = window.__lcMotion;
  st.end();
  const describe = st.describe;
  const r2 = (n) => Math.round(n * 100) / 100;
  const extra = (a) => st.extra(a, match);
  const kept = st.list.filter((a) => a.effect?.target && a.timeline === document.timeline && (!select || a.effect.target.matches(select))).map((a) => {
    const t = a.effect.getComputedTiming(), raw = a.effect.getTiming();
    const frames = a.effect.getKeyframes();
    // Une CSSAnimation porte sa courbe sur ses images clés (animation-timing-function), l'effet reste `linear` : on retient la courbe effective.
    const easing = t.easing === 'linear' && frames[0]?.easing && frames[0].easing !== 'linear' ? frames[0].easing : t.easing;
    const span = Number.isFinite(t.activeDuration) ? t.activeDuration : t.duration;
    return { a, t, span, info: { target: describe(a.effect.target), ...extra(a), duration: t.duration, delay: t.delay, endDelay: t.endDelay, fill: raw.fill, iterations: t.iterations, direction: t.direction, easing, activeDuration: span, endTime: t.endTime, playbackRate: a.playbackRate } };
  });
  const targets = [...new Set(kept.map((x) => x.a.effect.target))];
  const read = () => targets.map((el) => {
    const r = el.isConnected ? el.getBoundingClientRect() : null;
    const cs = el.isConnected ? getComputedStyle(el) : null;
    return { target: describe(el), rect: r && { x: r2(r.x), y: r2(r.y), width: r2(r.width), height: r2(r.height) }, opacity: cs ? Number(cs.opacity) : null, inert: el.isConnected ? el.inert : null, ...(styles && { styles: Object.fromEntries(styles.map((p) => [p, cs?.[p] ?? null])) }) };
  });
  const count = () => counts && Object.fromEntries(Object.entries(counts).map(([name, query]) => [name, document.querySelectorAll(query).length]));
  const longest = Math.max(0, ...kept.map((x) => (Number.isFinite(x.t.endTime) ? x.t.endTime : x.t.delay + x.span)));
  const out = points.filter((f) => f < 1).map((f) => {
    for (const x of kept) x.a.currentTime = shared ? f * longest : x.t.delay + f * x.span;
    return { f, items: read(), focus: describe(document.activeElement), ...(counts && { counts: count() }), ...(overflow && { overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth }) };
  });
  for (const x of kept) { try { x.a.finish(); } catch { x.a.cancel(); } } // boucle infinie : finish() lève
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))); // la sortie Angular retire l'élément à la fin de l'animation
  return {
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    animations: kept.map((x) => x.info),
    points: out,
    final: { animations: kept.map((x) => ({ target: x.info.target, playState: x.a.playState })), targets: read().map((v, i) => ({ ...v, connected: targets[i].isConnected })), focus: describe(document.activeElement), ...(counts && { counts: count() }), ...(overflow && { overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth }) },
  };
};

/** Un tour de chaîne : deux images, puis relève les animations nées depuis (ni vues, ni déjà relevées), les scrute (défilement horizontal à 0, 50 % puis à la fin), les décrit et les termine ; la sortie Angular retire l'élément à la fin de l'animation. */
const chainRound = async ({ match, overflow }) => {
  const st = window.__lcMotion;
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const wide = () => document.documentElement.scrollWidth > document.documentElement.clientWidth;
  const late = document.getAnimations().filter((a) => a.effect?.target && !st.seen.has(a) && !st.before.has(a) && !st.chain.has(a));
  return late.map((a) => {
    st.chain.add(a);
    const t = a.effect.getComputedTiming();
    const span = Number.isFinite(t.activeDuration) ? t.activeDuration : t.duration;
    const info = { target: st.describe(a.effect.target), duration: t.duration, delay: t.delay, iterations: t.iterations, ...st.extra(a, match) };
    const wides = [];
    if (overflow) {
      a.pause();
      for (const f of [0, 0.5]) { a.currentTime = t.delay + f * span; wides.push(wide()); }
    }
    try { a.finish(); } catch { a.cancel(); }
    if (overflow) wides.push(wide());
    return { ...info, ...(overflow && { overflow: wides }) };
  });
};

/** Horloge simulée arrêtée (plus rien n'avance en rAF ni en minuterie que par `runFor`) ; elle court en temps réel jusqu'ici : si la machine tarde entre la lecture de l'heure et l'arrêt, l'heure visée est déjà passée, on relit avec une marge plus large. */
export async function freezeClock(page) {
  for (const margin of [200, 1000, 5000]) {
    try { return await page.clock.pauseAt((await page.evaluate(() => Date.now())) + margin); } catch (error) { if (!/fast-forward to the past/.test(error.message)) throw error; }
  }
  throw new Error('horloge simulée : arrêt impossible');
}

/** Lance `action(page)` et mesure ce qu'elle a animé (voir l'en-tête). `quiet` : ms sans nouvelle animation avant de mesurer (attente sans conséquence : tout est déjà figé). */
export async function probe(page, action, { select, points = [0, 0.25, 0.5, 0.75], shared = false, quiet = 200, styles, match, overflow, counts } = {}) {
  await page.evaluate(beginRecording, true);
  await action(page);
  await page.evaluate(quietWait, { ms: quiet });
  const result = await page.evaluate(measure, { select, points, shared, styles, match, overflow, counts });
  // Chaîne (étape née de la fin d'une autre, ou d'une minuterie après elle) : tours « relever, scruter, terminer, avancer l'horloge de 250 ms simulées » ; arrêt après 12 tours (3 s simulées, la fenêtre de rejeu) sans rien de nouveau, 40 tours au plus.
  const chainedInfo = [];
  for (let round = 0, empty = 0; round < 40 && empty < 12; round += 1) {
    const got = await page.evaluate(chainRound, { match, overflow });
    chainedInfo.push(...got);
    empty = got.length ? 0 : empty + 1;
    await page.clock.runFor(250).catch(() => page.waitForTimeout(250)); // sans horloge simulée sur la page : attente réelle (tests de la sonde)
  }
  return { ...result, chained: chainedInfo.map((c) => c.target), chainedInfo };
}

/** Mouvement réduit lisible : aucune animation ne dure. */
export const still = (result) => result.animations.every((a) => a.activeDuration === 0);
