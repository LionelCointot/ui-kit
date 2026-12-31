// Fidélité du mouvement (spec 2026-12-mouvement-v2) : CA-1 (courbes et durées des tokens = démos), CA-20 (story du kit = démo du catalogue), part de CA-38 (démo citée sans story = échec).
//   node tools/qa/motion-fidelity.mjs --record [dNN ...]   relève l'empreinte des démos citées en §5.4.1 et §5.4.2 dans docs/design/explorations/2026-12-mouvement-v2/catalogue.html
//                                                          et écrit fidelite.json (versionné) ; 1280 px, 390 px pour d53 à d63
//   node tools/qa/motion-fidelity.mjs [dNN ...]            compare la story du kit de chaque démo à son empreinte (Storybook statique : STORYBOOK_DIR ou dist/storybook)
//   node tools/qa/motion-fidelity.mjs --self [dNN ...]     compare le catalogue à son empreinte (reproductibilité du relevé)
// Contrat des stories (à respecter par les stories Animation) : la démo dNN est dans `[data-demo="dNN"]`, son bouton « Rejouer » est dans cet élément,
// et, pour les démos pilotées en JavaScript, l'élément dont on échantillonne la valeur porte `data-sample`.
// Tolérances de CA-20 : durée et délai ±0,5 ms, courbe à 1e-3 près (CA-1), valeurs à 0/25/50/75/100 % à ±1 % de l'amplitude ou ±0,5 px, ordre et décalage des cascades ±0,5 ms
// (démos en rAF : temps à progression égale ±16,7 ms, sur l'horloge simulée de Playwright qui avance de 16 ms par pas, donc indépendant de la charge ; origine des temps : le clic, posé dans le même `evaluate` que lui ; pour survol, glissement et touche, le premier changement de valeur).
// Le relevé WAAPI part de l'enregistreur de tools/qa/motion-probe.mjs (toute animation créée après le déclencheur est connue, même déjà finie), met chaque animation en pause à sa première apparition (currentTime fixé), puis lit l'état calculé.
// Choix assumés : d12 est exclu volontairement (le kit garde un indicateur qui glisse alors que Talmo ne fait pas glisser le trait, §5.4.1), d25 aussi (panneau latéral en 280 et 200 ms au lieu de 600 et 320, choix de l'utilisateur du 2026-12-31, n° 40 ; prouvé par CA-20, ios-motion-browser.mjs) ;
// d61 est comparé par ligne (nombre de lignes variable : nov. 2026 en a 6, déc. 5). Les cascades sont comparées par délai trié, sans l'identité des cibles (l'ordre du DOM et le nom des éléments diffèrent entre le catalogue et les stories).
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { engine, launch } from './launch.mjs';
import { freezeClock, installProbe } from './motion-probe.mjs';
if (engine !== 'chromium') { console.log('non lancé : fidelite compare une empreinte relevée sous Chromium (celui de Playwright), elle ne tourne que sous chromium (--browser chromium)'); process.exit(3); }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = path.join(root, 'docs', 'design', 'explorations', '2026-12-mouvement-v2');
const catalogueUrl = `file://${path.join(dir, 'catalogue.html')}`;
const fidelityFile = path.join(dir, 'fidelite.json');
const storybookDir = process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook');

/** Table `dNN → story id (future), sélecteurs, déclencheur`. `story` : id Storybook attendu (les ids de composants sans story Animation aujourd'hui sont ceux que T3 à T16 doivent créer). */
/** `opts` (mode anim) : `props` = seules propriétés comparées (des deux côtés) ; `keep` = cibles de la story retenues (regex, filtre le bruit des composants voisins : boutons focalisés, autre barre du même stepper) ; `skip` = cibles ignorées des deux côtés ;
 *  `edges` = bords d'indicateur comparés en progression 0 → 1 (le catalogue anime `left`/`right`, le kit `left`/clip-path/`translate`) ; `relative` = amplitude de translation ramenée à 100 (la hauteur de la feuille diffère). */
const rejouer = (id, opts) => ({ name: 'Rejouer', mode: 'anim', cat: `[data-replay="${id}"]`, story: `[data-demo="${id}"] >> button:has-text("Rejouer")`, ...opts });
/** Déclencheur autre que « Rejouer » (quand « Rejouer » ne lance pas le mouvement) : côté story, l'élément porte `data-trigger`. `action` : 'click' (défaut), 'hover', { drag: dx } ou { key }. */
const acting = (id, name, cat, action = 'click') => ({ name, mode: 'anim', action, cat, story: `[data-demo="${id}"] [data-trigger]` });
/** `storyRead` : lecture côté story quand le rendu n'est pas celui du catalogue (ECharts, en SVG, anime par sa boucle rAF : ni CSS ni WAAPI) ; les unités diffèrent alors, seules les courbes normalisées se comparent. */
const sampled = (id, name, cat, read, catTrigger, storyRead) => ({ name, mode: 'raf', cat: catTrigger ?? `[data-replay="${id}"]`, story: `[data-demo="${id}"] >> button:has-text("Rejouer")`, sampler: { cat, story: `[data-demo="${id}"] [data-sample]`, read, ...(storyRead && { storyRead }) } });
/** Déclencheur CSS/WAAPI du catalogue sans équivalent dans une story ECharts (aucune animation du navigateur) : le mouvement est comparé par le déclencheur échantillonné. */
const catalogueOnly = (trigger, why) => ({ ...trigger, notInStory: why });
const DEMOS = {
  d01: ['layout-page--animation', 'lc-page : titre lcSplitText'],
  d02: ['layout-page--animation', 'lc-page : trait sous le titre'],
  d03: ['data-kpi-card--animation', 'lc-kpi-card : entrée tilt'],
  d05: ['layout-app-shell--animation', 'lc-app-shell : entrée de la barre du haut'],
  // Le catalogue anime les 28 jours d'un calendrier (4 rangées de 7, un délai par rangée) et 3 repères `.ev` en fin de cascade ; la story anime les 4 lignes d'un fil : `distinct` compare un exemplaire par (délai, durée, courbe, valeurs), `skip` écarte les repères.
  d06: ['data-activity-feed--animation', 'lc-activity-feed, lc-tree-table, lc-description-list : cascade (lcStagger)', [rejouer('d06', { distinct: true, skip: '^div\\.ev' })]],
  d07: ['data-data-table--animation', 'lc-data-table, lc-table : lignes en cascade ; cascade de lc-activity-feed'],
  d08: ['data-data-table--animation', 'lc-data-table : changement de filtre'],
  // d09 : le catalogue rejoue la scène du Planner (onglets des jours et note, comparés en d03/d45 et par lcReveal) autour de deux jauges ; la story rejoue trois lc-progress-bar. Seule la forme du remplissage se compare (`shapes`).
  d09: ['feedback-progress-bar--animation', 'lc-progress-bar : lcFill', [rejouer('d09', { skip: '^(button\\.day|p\\.pl-note)', keep: '\\.lc-fill\\b', shapes: true })]],
  d10: ['navigation-tabs--animation', 'lc-tabs, lc-nav-list : indicateur à deux bords', [rejouer('d10', { edges: true, keep: 'lc-tabs__indicator' })]],
  d13: ['navigation-stepper--animation', 'lc-stepper : points de progression en pop', [rejouer('d13', { keep: 'stepper__badge' })]],
  d14: ['data-kpi-card--animation', 'lc-kpi-card : lcCountUp (rAF)', [sampled('d14', 'Rejouer (échantillonné)', '#d14s [data-cu]', 'text')]],
  // d15 : le « Rejouer » du catalogue rejoue un tracé (lcDraw, 1100 ms) dans une carte qui en porte un ; lc-kpi-card n'en a pas (le tracé est comparé en d19, le compteur en d14), la story rejoue l'entrée `tilt`.
  d15: ['data-kpi-card--animation', 'lc-kpi-card : aucun effet au survol', [catalogueOnly(rejouer('d15'), 'tracé de la carte du catalogue absent de lc-kpi-card (lcDraw : d19)')]],
  // d16 : « Rejouer » réinsère la carte (entrée `tilt` et sortie des anciennes), puis change la valeur ; seul le flash est celui du catalogue.
  d16: ['data-kpi-card--animation', 'lc-kpi-card : lcFlash', [rejouer('d16', { keep: 'lc-flash' })]],
  d17: ['feedback-badge--animation', 'lc-status-badge : aucun mouvement'],
  d19: ['charts-sparkline--animation', 'lc-chart : sparkline 1 000 ms', [catalogueOnly(rejouer('d19'), 'ECharts : tracé par clipPath en rAF, aucune animation CSS ; couvert par l\'échantillonnage'), sampled('d19', 'Rejouer (échantillonné)', '#d19s path.draw', 'css:stroke-dashoffset', undefined, 'echarts:clip-width')]],
  // d21 : le catalogue enchaîne cinq barres en une cascade ; la story en a trois (lc-timeline-bar) + une (lc-file-upload) + une (lc-message-composer, dont la miniature n'est pas un remplissage) qui repartent chacune de 0. Seule la forme du remplissage se compare ; la barre segmentée (lc-timeline-bar) n'a plus de remplissages mais un seul front sur la piste (clip-path, durée et courbe de lcFill : option front).
  d21: ['feedback-progress-bar--animation', 'lc-timeline-bar, barres de lc-file-upload et lc-message-composer : lcFill', [rejouer('d21', { keep: '\\.lc-fill\\b', shapes: true, front: true })]],
  d24: ['charts-bar-chart--animation', 'lc-chart : re-calcul 480 ms, décalage 20 ms', [catalogueOnly(rejouer('d24'), 'ECharts : entrée initiale des barres en rAF, aucune animation CSS ni WAAPI ; la story ne rejoue que le re-calcul'), sampled('d24', 'Changer la période (échantillonné)', '#d24svg rect', 'attr:height', '#d24btn', 'echarts:bar-height')]],
  d26: ['overlays-dialog--animation', 'lc-dialog : ouverture depuis le déclencheur', [rejouer('d26', { keep: '^(cdk-dialog-container|div\\.cdk-overlay-backdrop)' })]],
  d28: ['navigation-menu--animation', 'lc-menu, liste de lc-combobox, calendriers : pop depuis l\'ancrage', [acting('d28', 'Ouvrir le menu', '#d28btn')]], // Rejouer du catalogue ouvre puis referme aussitôt (le clic hors du menu le ferme)
  d29: ['feedback-toast--animation', 'lc-toast', [rejouer('d29', { skip: 'trow|lc-toast__time', early: true })]], // les lignes `.trow` (FLIP du catalogue) ne sont pas le toast ; `lc-toast__time` : le trait du temps restant, ajouté au kit après le catalogue
  // d31 : le « Rejouer » du catalogue montre un aller-retour de 4 px (700 ms, `out`), sans équivalent dans le site ni dans CA-30 ; la story rejoue la variante `card` de lcReveal (talmo-source.md, cascade de cartes : y 26, échelle 0,985, 800 ms expo.out ; prouvée par CA-40, motion-final-browser.mjs). Le soulèvement réel est comparé au survol.
  d31: ['layout-card--animation', 'lc-card : .lc-lift au survol', [catalogueOnly(rejouer('d31'), 'aller-retour de 700 ms propre au catalogue ; variante card de lcReveal prouvée par CA-40'), acting('d31', 'Survol de la carte', '#d31s .lift-card', 'hover')]],
  d33: ['data-data-table--animation', 'lc-data-table : suppression, voisines qui glissent', [acting('d33', 'Glisser la barre A (les suivantes suivent)', '#d33a', { drag: 120 })]],
  d36: ['data-data-table--animation', 'lc-data-table : tri, lignes qui glissent', [acting('d36', 'Flèche droite sur la barre', '#d36bar', { key: 'ArrowRight' })]],
  d37: ['buttons-theme-toggle--animation', 'lc-theme-toggle : révélation circulaire'],
  d39: ['overlays-toggletip--animation', 'lc-toggletip : popover'],
  d41: ['forms-date-input--animation', 'calendrier : anneau de sélection (aucun mouvement), changement de mois'],
  d42: ['feedback-spinner--animation', 'lc-spinner : valeurs recalées sur les tokens'],
  d44: ['feedback-badge--animation', 'lc-status-badge : changement de statut, aucun mouvement'],
  d45: ['navigation-tabs--animation', 'lc-tabs : cascade du panneau à la première ouverture'],
  d46: ['forms-switch--animation', 'lc-switch : bouton qui glisse', [rejouer('d46', { edges: true, props: '^(left|translate)$' })]],
  // gridTemplateRows : le style calculé est en px et dépend de la hauteur du contenu (68 px pour la story, 31 px pour le catalogue, plancher de 10 px du remplissage), seuls durée, délai et courbe se comparent.
  d48: ['layout-disclosure--animation', 'lc-disclosure, lc-nav-group : ouverture et fermeture', [rejouer('d48', { timingOnly: '^gridTemplateRows$' })]],
  d50: ['overlays-tooltip--animation', 'lc-tooltip, survol de barre : aucun mouvement'],
  d51: ['navigation-stepper--animation', 'lc-stepper : barres tracées', [rejouer('d51', { keep: 'stepper__fill' })]],
  d53: ['layout-app-shell--animation', 'téléphone : empilement iOS'],
  d54: ['overlays-sheet--animation', 'lc-sheet : feuille auto-hauteur'],
  d55: ['overlays-sheet--animation', 'lc-sheet : feuille à contenu long'],
  d56: ['overlays-sheet--animation', 'lc-dialog présenté en lc-sheet', [rejouer('d56', { relative: true })]],
  d57: ['layout-app-shell--animation', 'téléphone : barre d\'onglets du bas', [rejouer('d57', { keep: 'lc-tabbar' })]],
  d59: ['layout-app-shell--animation', 'téléphone : titre de l\'en-tête au défilement'],
  // Le « Rejouer » du catalogue ouvre et ferme le menu (m-pop, ~1,8 s) puis affiche le toast (entrée à ~2,2 s, sortie 3,27 s plus tard) : `quiet` (catalogue seulement) attend la sortie du toast, `skip` écarte le menu, que la story ne joue pas ; `live` : les animations ne restent pas en pause (la fermeture du menu attend la fin de la sienne avant le toast), leurs valeurs sont relevées à l'apparition.
  d60: ['feedback-toast--animation', 'téléphone : lc-toast au-dessus de la barre d\'onglets', [rejouer('d60', { skip: 'm-pop|lc-toast__time', quiet: 3600, live: true })]],
  d61: ['forms-date-input--animation', 'calendrier : glissement du changement de mois'],
  // d62 : `color` ignoré (edges) : le catalogue anime la couleur du texte (300 ms), le kit ne transitionne que l'indicateur (left, width, clip-path), voir segmented-control.component.css
  // d62 : depuis 777cc33 (une seule apparence) la story montre un contrôle, le catalogue deux jeux : `distinct` compare un exemplaire par (délai, durée, courbe, valeurs) des deux côtés, sans décalage d'indice ; les deux bords (--lc-m-pill-l, --lc-m-pill-r) restent comparés
  d62: ['forms-segmented-control--animation', 'lc-segmented-control : pastille à deux bords', [rejouer('d62', { edges: true, distinct: true })]],
  // d63 : le « Rejouer » du catalogue rejoue la barre du bas, la feuille et son voile à 390 px (d54 à d57), pas le contrôle segmenté, que la spec ne traite qu'en largeur (pas de débordement à 360 px).
  d63: ['forms-segmented-control--animation', 'lc-segmented-control à 360 px', [catalogueOnly(rejouer('d63'), 'le catalogue rejoue la barre du bas et la feuille (d54 à d57), le contrôle segmenté n\'a pas de mouvement propre')]],
};
const TABLE = Object.fromEntries(Object.entries(DEMOS).map(([id, [story, label, triggers]]) => [id, {
  story, label, viewport: +id.slice(1) >= 53 && +id.slice(1) <= 63 ? 390 : 1280,
  catalogue: `#${id}`, storySelector: `[data-demo="${id}"]`, triggers: triggers ?? [rejouer(id)],
}]));

// ---------- Code exécuté dans la page ----------

/** Avant le déclencheur : l'enregistreur ignore les animations déjà présentes (boucles infinies comprises) ; mémorise l'instant zéro. Avec `el` (clic), le clic part dans le même appel : l'origine des temps est exacte. */
const startScan = (el) => { window.__lcMotion.begin(false); window.__fid = { t0: performance.now() }; el?.click(); };

/** Après le déclencheur : relève chaque nouvelle animation à sa première apparition (puis la met en pause à 0). */
const finishScan = async ({ scope, quiet, live, early }) => {
  const { t0 } = window.__fid;
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const r3 = (n) => Math.round(n * 1000) / 1000;
  const SKIP = new Set(['offset', 'computedOffset', 'easing', 'composite']);
  const FAMILY = new Set(['transform', 'translate', 'scale', 'rotate', 'opacity']);
  const MIN_MS = 700, QUIET_MS = quiet ?? 1600, MAX_MS = 8000; // 1,6 s de calme : certains « Rejouer » enchaînent (d61 : 300 ms puis 1,4 s ; d63 : 1,2 s)
  let lastNew = performance.now();

  const recs = [];
  const seen = new Set();
  const kind = (a) => (a instanceof CSSTransition ? 'transition' : a instanceof CSSAnimation ? 'animation' : 'waapi');
  const describe = (el) => `${el.localName}${el.id ? `#${el.id}` : ''}${typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/).join('.')}` : ''}`;
  const rootEl = scope ? document.querySelector(scope) : null;
  const len = (v, ref) => (v.endsWith('%') ? (parseFloat(v) / 100) * ref : parseFloat(v));
  const state = ({ target, pseudo, rec }) => {
    const out = {};
    if (!target.isConnected) return out; // cellule remplacée pendant la chaîne de « Rejouer » : plus de style calculé
    const cs = getComputedStyle(target, pseudo || null);
    if (rec.props.some((p) => FAMILY.has(p) && p !== 'opacity')) {
      const m = new DOMMatrix();
      const w = target.offsetWidth || 0, h = target.offsetHeight || 0;
      if (cs.translate !== 'none') { const [x = '0', y = '0'] = cs.translate.split(' '); m.translateSelf(len(x, w), len(y, h)); }
      if (cs.rotate !== 'none') m.rotateSelf(parseFloat(cs.rotate));
      if (cs.scale !== 'none') { const [x, y = x] = cs.scale.split(' ').map(parseFloat); m.scaleSelf(x, y); }
      if (cs.transform !== 'none') m.multiplySelf(new DOMMatrix(cs.transform));
      out.m = [m.a, m.b, m.c, m.d, m.e, m.f].map(r3);
    }
    if (rec.props.includes('opacity') && Number.isFinite(parseFloat(cs.opacity))) out.opacity = r3(parseFloat(cs.opacity)); // élément détaché en cours de relevé : pas de valeur
    for (const p of rec.props) if (!FAMILY.has(p)) out[p] = cs.getPropertyValue(p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`));
    return out;
  };
  while (performance.now() - t0 < MAX_MS) {
    for (const a of window.__lcMotion.list) {
      if (seen.has(a) || a.playState === 'idle' || !a.effect?.target) continue; // annulée avant d'être vue : comme `getAnimations()`, on l'ignore
      seen.add(a);
      const { target, pseudoElement } = a.effect;
      if (rootEl && !rootEl.contains(target) && !pseudoElement) continue;
      const timing = a.effect.getComputedTiming();
      // Une CSSAnimation porte sa courbe sur ses keyframes (animation-timing-function), l'effet reste `linear` : on retient la courbe effective.
      const frames = a.effect.getKeyframes();
      const easing = timing.easing === 'linear' && frames[0]?.easing && frames[0].easing !== 'linear' ? frames[0].easing : timing.easing;
      const keyframes = a.effect.getKeyframes().map((k) => Object.fromEntries(Object.entries(k).filter(([p]) => p !== 'computedOffset').map(([p, v]) => [p, typeof v === 'number' ? r3(v) : String(v)])));
      const props = [...new Set(keyframes.flatMap((k) => Object.keys(k)))].filter((p) => !SKIP.has(p));
      recs.push({ a, target, pseudo: pseudoElement ?? '', rec: { type: kind(a), name: a.animationName ?? a.transitionProperty ?? null, target: describe(target) + (pseudoElement ?? ''), seenAtMs: r3(performance.now() - t0), delay: r3(timing.delay), duration: r3(timing.duration), endDelay: r3(timing.endDelay), iterations: timing.iterations, direction: timing.direction, easing, props, keyframes } });
      const resume = a.currentTime;
      a.pause();
      const last = recs.at(-1);
      if (early || live) last.early = [0, 25, 50, 75, 100].map((pct) => { a.currentTime = last.rec.delay + (pct / 100) * last.rec.duration - (pct === 100 ? 0.01 : 0); return state(last); }); a.currentTime = 0; if (live) { a.currentTime = resume; a.play(); last.live = true; } // relevé dès l'apparition (option `early`, d29 et d60 : la sortie du toast est retirée avant la fin du relevé) ; sans l'option, lire le style en cours de route crée des transitions parasites (d31, d45)
      lastNew = performance.now();
    }
    if (performance.now() - t0 > MIN_MS && performance.now() - lastNew > QUIET_MS) break;
    await frame();
  }
  for (const entry of recs) entry.rec.values = [];
  // Deux animations qui touchent les mêmes propriétés de la même cible (sortie puis entrée du toast, d29 et d60) se masqueraient : chacune est relevée seule, l'autre étant placée avant sa phase active.
  const overlaps = (x, y) => x !== y && x.target === y.target && x.pseudo === y.pseudo && x.rec.props.some((p) => y.rec.props.includes(p));
  const at = (entry, pct) => { entry.a.currentTime = entry.rec.delay + (pct / 100) * entry.rec.duration - (pct === 100 ? 0.01 : 0); };
  for (const [index, pct] of [0, 25, 50, 75, 100].entries()) {
    for (const entry of recs) at(entry, pct);
    for (const entry of recs) if (!recs.some((other) => overlaps(entry, other))) entry.rec.values.push(entry.target.isConnected && !entry.live || !entry.early ? state(entry) : entry.early[index]);
    for (const entry of recs.filter((e) => recs.some((other) => overlaps(e, other)))) {
      for (const other of recs) if (overlaps(entry, other)) { other.a.effect.updateTiming({ fill: 'none' }); other.a.currentTime = -1; } // sans remplissage `backwards`, sinon la 1re image clé de l'autre s'applique encore
      at(entry, pct);
      entry.rec.values.push(entry.target.isConnected && !entry.live || !entry.early ? state(entry) : entry.early[index]);
    }
  }
  window.__lcMotion.end();
  return { animations: recs.map((e) => e.rec) };
};

/** Lecture d'un échantillon en rAF (côté page) : temps depuis le clic sur l'horloge de la page, et valeur brute (null : élément absent).
 *  ECharts (SVG) : tracé de la ligne = largeur du clipPath le plus étroit (`M3 3l234 0…` ; celui de l'entrée s'ajoute à celui de la grille), barre = hauteur de la boîte du 1er tracé rempli. */
const readSample = (sampler) => {
  const el = document.querySelector(sampler.sel);
  const t = performance.now() - window.__fid.t0;
  if (!el) return { t, raw: null };
  const raw = sampler.read === 'echarts:clip-width' ? Math.min(...[...el.querySelectorAll('clipPath path')].map((p) => parseFloat(p.getAttribute('d')?.match(/l\s*(-?[\d.]+)/)?.[1])))
    : sampler.read === 'echarts:bar-height' ? el.querySelector('svg > g path:not([fill="none"])')?.getBBox().height
    : sampler.read === 'text' ? el.textContent : sampler.read.startsWith('attr:') ? el.getAttribute(sampler.read.slice(5)) : getComputedStyle(el).getPropertyValue(sampler.read.slice(4));
  return { t, raw };
};

/** Démos pilotées en rAF : l'horloge de la page est simulée (page.clock, en pause depuis avant le clic) et avance de 16 ms par pas ; la valeur est lue après chaque pas.
 *  Les temps sont ceux de la page, pas ceux de la machine : même série seule ou en parallèle. */
async function sampleRaf(page, sampler) {
  const num = (s) => parseFloat(String(s).replace(/[\s  ]/g, '').replace(',', '.'));
  const MIN_MS = 700, QUIET_MS = 1600, MAX_MS = 8000; // 1,6 s de calme : certains « Rejouer » enchaînent
  const series = [];
  let previous, lastNew = 0;
  for (let t = 0; t < MAX_MS; ) {
    await page.clock.runFor(16);
    const sample = await page.evaluate(readSample, sampler);
    t = sample.t;
    if (sample.raw !== null) {
      const value = num(sample.raw);
      if (value !== previous) { series.push([Math.round(t * 1000) / 1000, Math.round(value * 1000) / 1000]); previous = value; lastNew = t; }
    }
    if (t > MIN_MS && t - lastNew > QUIET_MS) break;
  }
  await page.evaluate(() => window.__lcMotion.end()); // arrête le balayage par image de l'enregistreur
  return { series };
}

/** Attend une image, puis 250 ms sans animation finie en cours (la lecture automatique du catalogue part 150 ms après l'apparition de la démo ; une boucle infinie ne se termine pas, une animation `fill: forwards` terminée reste dans `getAnimations()` : ni l'une ni l'autre n'est attendue). */
const settle = async () => {
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const running = () => document.getAnimations().some((a) => Number.isFinite(a.effect?.getComputedTiming().endTime) && (a.playState === 'running' || a.pending));
  await frame();
  const end = performance.now() + 15000;
  let calmSince = performance.now();
  while (performance.now() < end) {
    if (running()) calmSince = performance.now();
    else if (performance.now() - calmSince >= 250) return true;
    await frame();
  }
  return false;
};

// ---------- Relevé et comparaison ----------

/**
 * `front` : lecture image par image du front de la barre segmentée. Le minutage seul ne voit pas un `@keyframes` sans `to` (la valeur d'arrivée `none` ne s'interpole pas avec `inset()`) :
 * l'animation tourne, mais `clip-path` calculé reste `none`. L'animation est mise en pause puis lue à 5 instants : `inset(...)` à chacun, bord droit décroissant, nettement entre 0 et 100 % à 10 % de la durée.
 */
async function frontProblems(browser, url, entry, trigger) {
  const context = await browser.newContext({ viewport: { width: entry.viewport, height: 900 }, reducedMotion: 'no-preference' });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    await page.goto(url);
    await page.waitForSelector(entry.storySelector, { state: 'attached', timeout: 20000 });
    if (!(await page.evaluate(settle))) return ['front : animations encore en cours après 15 s, avant le déclencheur'];
    await page.locator(trigger.story).first().click();
    await page.waitForFunction(() => {
      const a = document.getAnimations().find((x) => x.animationName === 'lc-fill-front-in');
      if (!a) return false;
      a.pause();
      window.__front = a;
      return true;
    });
    const rights = await page.evaluate(() => {
      const a = window.__front;
      const { delay, duration } = a.effect.getTiming();
      return [0.05, 0.1, 0.25, 0.5, 0.75].map((f) => {
        a.currentTime = delay + f * duration;
        const clip = getComputedStyle(a.effect.target).clipPath;
        const values = /^inset\((.*)\)$/.exec(clip)?.[1].split(/\s+/);
        return { clip, right: values ? parseFloat(values[1] ?? values[0]) : NaN, percent: !!values && (values[1] ?? values[0]).endsWith('%') };
      });
    });
    const problems = [];
    if (rights.some((r) => Number.isNaN(r.right) || !r.percent)) problems.push(`front : clip-path calculé hors inset(…%) pendant l'animation (${rights.map((r) => r.clip).join(' | ')})`);
    else {
      if (rights.some((r, i) => i > 0 && r.right > rights[i - 1].right)) problems.push(`front : bord droit non décroissant (${rights.map((r) => r.right).join(' > ')})`);
      if (!(rights[1].right > 5 && rights[1].right < 95)) problems.push(`front : à 10 % de la durée le bord droit est à ${rights[1].right} % (attendu entre 5 et 95)`);
    }
    return problems;
  } finally {
    await context.close();
  }
}

async function measure(browser, url, viewport, entry, trigger, { scope, catalogue }) {
  const context = await browser.newContext({ viewport: { width: viewport, height: 900 }, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  page.setDefaultTimeout(5000); // un sélecteur absent échoue en 5 s, pas 30
  await installProbe(page);
  if (trigger.mode === 'raf') await page.clock.install(); // avant la page : ses minuteries et ses images sont alors simulées
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url);
  const rootSel = catalogue ? entry.catalogue : entry.storySelector;
  await page.waitForSelector(rootSel, { state: 'attached', timeout: 20000 });
  await page.locator(rootSel).first().scrollIntoViewIfNeeded().catch(() => {});
  if (!(await page.evaluate(settle))) throw new Error('animations finies encore en cours après 15 s, avant le déclencheur');
  const selector = catalogue ? trigger.cat : trigger.story;
  // d37 : la position du cercle se compare au centre du bouton, pas en px absolus (la mise en page de la story n'est pas celle du catalogue).
  const toggleButton = catalogue ? null : page.locator(`${rootSel} lc-theme-toggle button`).first();
  const toggle = toggleButton && (await toggleButton.count()) > 0 ? await toggleButton.boundingBox() : null; // seul d37 en a un : pas d'attente à vide
  const sampler = trigger.sampler ? { sel: catalogue ? trigger.sampler.cat : trigger.sampler.story, read: catalogue ? trigger.sampler.read : (trigger.sampler.storyRead ?? trigger.sampler.read) } : null;
  if (trigger.mode === 'raf') await freezeClock(page); // horloge arrêtée : plus rien n'avance que par `runFor`
  const target = page.locator(selector).first();
  const action = trigger.action ?? 'click';
  if (action.key) await target.focus();
  if (action === 'click') await target.evaluate(startScan);
  else {
    await page.evaluate(startScan);
    if (action === 'hover') await target.hover();
    else if (action.key) await page.keyboard.press(action.key);
    else {
      const box = await target.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 + action.drag, box.y + box.height / 2, { steps: 8 });
      await page.mouse.up();
    }
  }
  const result = trigger.mode === 'raf' ? await sampleRaf(page, sampler) : await page.evaluate(finishScan, { scope: catalogue ? scope : null, quiet: catalogue ? trigger.quiet : null, live: trigger.live, early: trigger.early });
  // Survol, glissement, touche : la latence de Playwright n'est pas celle de la démo, l'origine est le premier changement de valeur (2e échantillon : le 1er est la valeur au repos).
  if (result.series && action !== 'click' && result.series.length > 1) { const [origin] = result.series[1]; result.series = result.series.map(([t, v]) => [t - origin, v]); }
  await context.close();
  return { ...result, errors, toggle: toggle && { x: toggle.x + toggle.width / 2, y: toggle.y + toggle.height / 2, width: viewport, height: 900 } };
}

const near = (a, b, tol) => Math.abs(a - b) <= tol;
const BEZIER = { linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1], 'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1] };
const bezier = (easing) => BEZIER[easing] ?? (/^cubic-bezier\(/.test(easing) ? easing.match(/-?[\d.]+/g).map(Number) : null);
const numbers = (s) => String(s).match(/-?\d*\.?\d+(?:e-?\d+)?/g)?.map(Number) ?? [];

const PCT = [0, 25, 50, 75, 100];
const spread = (xs) => { const ok = xs.filter(Number.isFinite); return ok.length ? Math.max(...ok) - Math.min(...ok) : 0; };
/** CA-20 : ±1 % de l'amplitude (relevée sur les 5 valeurs attendues) ou ±`floor`, le plus grand des deux. */
const tolerance = (xs, floor) => Math.max(0.01 * spread(xs), floor);

function compareValue(expected, got, tag, problems) {
  const list = (v) => [...(v.m ?? []).map((x, i) => [`m${i}`, x, i < 4 ? 0.005 : 0.5]), ...(v.opacity === undefined ? [] : [['opacity', v.opacity, 0.005]])];
  const family = expected.map((v) => Object.fromEntries(list(v)));
  expected.forEach((e, i) => {
    const g = got[i];
    if (!g) { problems.push(`${tag} valeur ${i} absente`); return; }
    const gotFamily = Object.fromEntries(list(g));
    for (const [key, x, floor] of list(e)) {
      const y = gotFamily[key];
      if (y === undefined || !near(x, y, tolerance(family.map((f) => f[key]), floor))) problems.push(`${tag} ${PCT[i]} % ${key} = ${y} attendu ${x}`);
    }
    for (const key of Object.keys(e).filter((k) => !['m', 'opacity'].includes(k))) {
      const a = numbers(e[key]), b = numbers(g[key] ?? '');
      const floor = /px/.test(e[key]) ? 0.5 : 0.005;
      const ok = a.length === 0 ? e[key] === g[key] : a.length === b.length && a.every((x, j) => near(x, b[j], tolerance(expected.map((v) => numbers(v[key])[j]), floor)));
      if (!ok) problems.push(`${tag} ${PCT[i]} % ${key} = "${g[key]}" attendu "${e[key]}"`);
    }
  });
}

/** d61 : le catalogue enchaîne deux mois de 6 lignes, le calendrier réel n'en a pas toujours 6 (nov. 2026 : 6, déc. : 5). On compare par ligne et non sur le total de cellules (écart consigné). */
function compareRows(expected, got) {
  const problems = [];
  const [ref] = expected;
  const px = (v) => Math.abs(parseFloat(String(v ?? '').match(/-?\d*\.?\d+(?=px)/)?.[0] ?? 'NaN')); // au signe près : 18px, translateX(18px), calc(-1 * 18px) 0
  // Départ de la cellule : état calculé à 0 % quand il existe (le kit pose `translate` et l'opacité par variables), sinon 1re image clé.
  const start = (a) => ({ x: a.values?.[0]?.m ? Math.abs(a.values[0].m[4]) : px(a.keyframes[0]?.translate ?? a.keyframes[0]?.transform), opacity: a.values?.[0]?.opacity ?? parseFloat(a.keyframes[0]?.opacity) });
  const end = (a) => a.values?.[4]?.opacity ?? parseFloat(a.keyframes.at(-1)?.opacity ?? 1);
  const [x0, o0, o1] = [start(ref).x, start(ref).opacity, end(ref)];
  const pace = expected.map((a) => a.delay).find((d) => d > 0);
  const rank = (a) => Math.round(a.delay / pace);
  const count = (list) => list.reduce((m, a) => m.set(rank(a), (m.get(rank(a)) ?? 0) + 1), new Map());
  const [ce, cg] = [count(expected), count(got)];
  const ranks = [...cg.keys()].sort((p, q) => p - q);
  if (got.length === 0) problems.push('aucune cellule animée');
  if (ranks.some((r, i) => r !== i)) problems.push(`rangs ${ranks} : les lignes ne se suivent pas depuis 0`);
  if (ranks.length < 4 || ranks.length > ce.size) problems.push(`${ranks.length} ligne(s), attendu 4 à ${ce.size}`);
  if (cg.get(0) !== ce.get(0)) problems.push(`${cg.get(0)} cellule(s) à la 1re ligne, attendu ${ce.get(0)}`);
  for (const [r, n] of cg) if (n > (ce.get(r) ?? 0) || n % 7) problems.push(`ligne ${r} : ${n} cellule(s), attendu un multiple de 7 au plus égal à ${ce.get(r) ?? 0}`);
  for (const a of got) {
    const tag = `ligne ${rank(a)} ${a.target}`;
    if (!near(a.delay, rank(a) * pace, 0.5)) problems.push(`${tag} délai ${a.delay} attendu ${rank(a) * pace} (${pace} ms × rang)`);
    if (!near(a.duration, ref.duration, 0.5)) problems.push(`${tag} durée ${a.duration} attendu ${ref.duration}`);
    const [be, bg] = [bezier(ref.easing), bezier(a.easing)];
    if (!(be && bg && be.every((x, j) => near(x, bg[j], 1e-3)))) problems.push(`${tag} courbe ${a.easing} attendu ${ref.easing}`);
    const { x, opacity } = start(a);
    if (!near(x, x0, 0.5)) problems.push(`${tag} amplitude ${x} px attendu ${x0} px (au signe près)`);
    if (!near(opacity, o0, 0.005) || !near(end(a), o1, 0.005)) problems.push(`${tag} opacité ${opacity} → ${end(a)} attendu ${o0} → ${o1}`);
  }
  return problems;
}

/**
 * d53 : le catalogue anime une variable `--lc-ios-p` (0 à 1) ; la story joue la vraie transition, dont la progression est celle du glissement de la page entrante
 * (de `100% 0`, ou de la largeur de `<main>` en pixels depuis T1 de 2026-12-mouvement-complements, à `0 0`, p = 1 - x / x0). On compare donc durée, courbe et progression échantillonnée de cette animation, pas la présence de la variable.
 * Les autres animations de la transition (copie sortante, voile) ne sont pas comparées : le catalogue ne les relève pas.
 */
function iosProgress(expected, got) {
  if (expected.length !== 1 || expected[0].props.join() !== '--lc-ios-p') return got;
  const entering = got.filter((a) => a.props.includes('translate') && /^(100%|[1-9][\d.]*px)$/.test(a.keyframes[0].translate ?? ''));
  return entering.map((a) => ({ ...a, props: ['--lc-ios-p'], values: a.values.map((v) => ({ '--lc-ios-p': String(r6(1 - v.m[4] / a.values[0].m[4])) })) }));
}
const r6 = (n) => Math.round(n * 1e6) / 1e6;

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Progression 0 → 1 de la première grandeur qui varie parmi les 5 valeurs (bord d'indicateur : `left`, `right`, inset du clip-path, translation X). */
const progress = (xs) => { const k = xs[0].findIndex((_, j) => xs.some((x) => x[j] !== xs[0][j])); return xs.map((x) => r6(k < 0 ? 0 : (x[k] - xs[0][k]) / (xs[4][k] - xs[0][k] || 1))); };
/** Mise en forme des deux côtés avant comparaison : bruit retiré, animations sans effet visible retirées (un remplissage 0 → 0), puis `edges` et `relative` du déclencheur. */
function shape(list, trigger, story) {
  const [keep, skip, props] = [trigger.keep, trigger.skip, trigger.props].map((r) => r && new RegExp(r));
  let out = list.filter((a) => a.name !== 'lc-page-entering' && !(skip && skip.test(a.target)) && !(story && keep && !keep.test(a.target)) && !(props && !props.test(a.props[0])) && !a.values.every((v) => same(v, a.values[0])));
  if (trigger.distinct) out = out.filter((a, i) => out.findIndex((b) => [b.delay, b.duration, b.easing, JSON.stringify(b.values)].join() === [a.delay, a.duration, a.easing, JSON.stringify(a.values)].join()) === i);
  if (trigger.shapes) { // une seule animation par forme (durée, courbe, progression), sans le délai ni l'amplitude : les cascades de la story et du catalogue n'ont pas la même composition ni les mêmes valeurs finales
    const unit = (a) => ({ ...a, delay: 0, values: a.values.map((v) => (v.m?.[0] && a.values[4]?.m?.[0] ? { ...v, m: v.m.map((x, i) => (i === 0 ? r6(x / a.values[4].m[0]) : x)) } : v)) });
    const key = (a) => [a.duration, a.easing, JSON.stringify(a.values.map((v) => v.m?.map((x) => Math.round(x * 10) / 10)))].join();
    out = out.map(unit).filter((a, i, all) => all.findIndex((b) => key(b) === key(a)) === i);
  }
  // `front` : la barre segmentée est révélée par un seul front (clip-path) à la durée et à la courbe du remplissage ; il se compare par son seul minutage, à côté de la forme du remplissage.
  if (trigger.front) {
    const timing = (a) => ({ ...a, delay: 0, props: ['front'], values: a.values.map(() => ({})) });
    if (story) out = out.map((a) => (a.name === 'lc-fill-front-in' ? timing(a) : a));
    else if (out[0]) out = [...out, timing(out[0])];
  }
  if (trigger.timingOnly) out = out.map((a) => (new RegExp(trigger.timingOnly).test(a.props[0]) ? { ...a, values: a.values.map(() => ({})) } : a));
  if (trigger.edges) {
    out = out.filter((a) => !['width', 'color'].includes(a.props[0])).map((a) => { // width : même bord que `left` ; color : le kit ne l'anime pas sur ces indicateurs
      const edge = a.props.length === 1 && (/^(left|right|clipPath|--lc-m-pill-[lr])$/.test(a.props[0]) ? a.values.map((v) => numbers(v[a.props[0]])) : a.props[0] === 'translate' ? a.values.map((v) => [v.m[4]]) : null);
      return edge ? { ...a, props: ['p'], values: progress(edge).map((p) => ({ p: String(p) })) } : a;
    });
  }
  if (trigger.relative) out = out.map((a) => (a.values[0].m?.[5] ? { ...a, values: a.values.map((v) => ({ ...v, m: v.m.map((x, i) => (i === 5 ? r6((x * 100) / a.values[0].m[5]) : x)) })) } : a));
  return out;
}

function compareAnimations(expected, got, rows = false) {
  const problems = [];
  got = iosProgress(expected, got);
  // Ordre canonique indépendant de l'ordre d'apparition : délai, puis durée et courbe (pas la cible, ni les propriétés : `transform` du catalogue = `translate`/`scale` du kit, ADR 0011).
  const sig = (a) => `${bezier(a.easing)?.map((x) => x.toFixed(2)) ?? a.easing}`;
  const order = (list) => list.map((a, i) => [a, i]).sort((x, y) => x[0].delay - y[0].delay || x[0].duration - y[0].duration || sig(x[0]).localeCompare(sig(y[0])) || x[1] - y[1]).map(([a]) => a);
  if (rows) return compareRows(expected, got);
  if (expected.length !== got.length) problems.push(`${got.length} animation(s) au lieu de ${expected.length} : ${got.map((a) => `${a.target} ${a.name ?? a.props}`).join(", ")}`);
  const [e, g] = [order(expected), order(got)];
  for (let i = 0; i < Math.min(e.length, g.length); i += 1) {
    const tag = `#${i + 1} ${e[i].target}`;
    if (!near(e[i].duration, g[i].duration, 0.5)) problems.push(`${tag} durée ${g[i].duration} attendu ${e[i].duration}`);
    if (!near(e[i].delay, g[i].delay, 0.5)) problems.push(`${tag} délai ${g[i].delay} attendu ${e[i].delay}`);
    const times = (a) => a.iterations ?? Infinity; // JSON écrit Infinity en null
    if (times(e[i]) !== times(g[i])) problems.push(`${tag} itérations ${times(g[i])} attendu ${times(e[i])}`);
    if (e[i].direction !== g[i].direction) problems.push(`${tag} direction ${g[i].direction} attendu ${e[i].direction}`);
    const [be, bg] = [bezier(e[i].easing), bezier(g[i].easing)];
    if (!(be && bg ? be.every((x, j) => near(x, bg[j], 1e-3)) : e[i].easing === g[i].easing)) problems.push(`${tag} courbe ${g[i].easing} attendu ${e[i].easing}`);
    compareValue(e[i].values, g[i].values, tag, problems);
  }
  return problems;
}

/** Temps (ms) où la série atteint 25, 50, 75 et 100 % de sa variation, par interpolation. */
function timeAtProgress(raw, fromFirstMove = false) {
  // 1re valeur lue avant la remise à zéro du compteur (au centième de l'amplitude près : un tracé ECharts relu à 237,0 puis 236,99 n'est pas « égal »)
  const range = Math.max(...raw.map(([, v]) => v)) - Math.min(...raw.map(([, v]) => v));
  const series = raw.length > 2 && Math.abs(raw[0][1] - raw.at(-1)[1]) <= 0.01 * range ? raw.slice(raw.findIndex(([, v]) => v === Math.min(...raw.map(([, x]) => x)))) : raw; // repart du point le plus bas (la remise à zéro), quel que soit le nombre de lectures avant elle
  const [v0, vN] = [series[0][1], series.at(-1)[1]];
  const origin = fromFirstMove ? series[1][0] : 0; // d19, d24 : le tracé d'ECharts naît dans Angular, une image après le clic ; on compte depuis le premier mouvement des deux côtés (pas depuis un seuil de progression : il décalerait selon la pente de la courbe)
  return [25, 50, 75, 100].map((p) => {
    const target = v0 + ((vN - v0) * p) / 100;
    const k = series.findIndex(([, v]) => (vN >= v0 ? v >= target : v <= target));
    if (k <= 0) return series[Math.max(k, 0)][0] - origin;
    const [t1, a] = series[k - 1], [t2, b] = series[k];
    return t1 + ((t2 - t1) * (target - a)) / (b - a || 1) - origin;
  });
}

function compareSeries(expected, got, unitless, fromFirstMove = false, lines = [], text = false) {
  if (got.length < 2) return [`échantillons en rAF : ${got.length} valeur(s) distincte(s)`];
  const [e, g] = [timeAtProgress(expected, fromFirstMove), timeAtProgress(got, fromFirstMove)];
  lines.push(`   rAF, temps à 25/50/75/100 % : story ${g.map((t) => t.toFixed(1)).join(' / ')} ms ; catalogue ${e.map((t) => t.toFixed(1)).join(' / ')} ms ; écart ${g.map((t, i) => (t - e[i]).toFixed(1)).join(' / ')} ms`);
  // Compteur affiché (`text`) : le dernier chiffre est atteint à l'arrondi près (au plus proche pour le catalogue, 1,04 s ; au dernier instant pour le kit, 1,2 s), le temps à 100 % ne mesure pas la durée ; 25, 50 et 75 % la fixent.
  const problems = e.flatMap((t, i) => (near(t, g[i], 16.7) || (text && i === 3) ? [] : [`temps à ${[25, 50, 75, 100][i]} % : ${g[i].toFixed(1)} ms attendu ${t.toFixed(1)} ms (±16,7)`]));
  if (!unitless && !near(expected.at(-1)[1], got.at(-1)[1], Math.abs(expected.at(-1)[1] - expected[0][1]) * 0.01)) problems.push(`valeur finale ${got.at(-1)[1]} attendu ${expected.at(-1)[1]}`);
  return problems;
}

// ---------- Relevé (--record) ----------

function format(data) {
  const line = (o) => JSON.stringify(o);
  const fingerprints = Object.entries(data.fingerprints).map(([id, f]) => ` ${JSON.stringify(id)}: {"viewport": ${f.viewport}, "triggers": [\n${f.triggers.map((t) => `   ${line({ ...t, animations: undefined, series: undefined })}`.replace(/}$/, `, "animations": ${t.animations ? `[\n${t.animations.map((a) => `    ${line(a)}`).join(',\n')}\n   ]` : 'null'}, "series": ${t.series ? line(t.series) : 'null'}}`)).join(',\n')}\n ]}`);
  return `{\n"meta": ${line(data.meta)},\n"table": {\n${Object.entries(data.table).map(([id, t]) => ` ${JSON.stringify(id)}: ${line(t)}`).join(',\n')}\n},\n"fingerprints": {\n${fingerprints.join(',\n')}\n}\n}\n`;
}

async function record(browser, ids) {
  const previous = ids.length === 0 ? null : JSON.parse(await readFile(fidelityFile, 'utf8'));
  const fingerprints = previous ? { ...previous.fingerprints } : {};
  const notRecorded = {};
  for (const id of ids.length ? ids : Object.keys(TABLE)) {
    const entry = TABLE[id];
    const triggers = [];
    for (const trigger of entry.triggers) {
      try {
        const got = await measure(browser, catalogueUrl, entry.viewport, entry, trigger, { scope: entry.catalogue, catalogue: true });
        const t = { name: trigger.name, mode: trigger.mode, animations: got.animations ?? null, series: got.series ?? null };
        triggers.push(t);
        const what = t.animations ? `${t.animations.length} animation(s)` : `${t.series.length} échantillon(s) rAF`;
        console.log(`${id} ${entry.viewport}px ${trigger.name} : ${what}${got.errors.length ? ` ; erreurs page : ${got.errors.join(' | ')}` : ''}`);
        if ((t.animations?.length === 0 || (t.series && t.series.length < 2)) && !/aucun/.test(entry.label)) notRecorded[`${id} ${trigger.name}`] = 'aucune animation observée après le déclencheur';
      } catch (error) {
        notRecorded[`${id} ${trigger.name}`] = error.message.split('\n')[0];
        console.log(`${id} ${trigger.name} : NON RELEVÉ, ${error.message.split('\n')[0]}`);
      }
    }
    if (triggers.length) fingerprints[id] = { viewport: entry.viewport, triggers };
  }
  const data = { meta: { source: 'catalogue.html', chrome: browser.version(), tolerances: 'CA-20 : durée, délai ±0,5 ms ; courbe 1e-3 ; valeurs ±1 % de l\'amplitude ou ±0,5 px ; rAF ±16,7 ms', notRecorded: ids.length ? { ...Object.fromEntries(Object.entries(previous.meta.notRecorded).filter(([k]) => !ids.includes(k.slice(0, 3)))), ...notRecorded } : notRecorded }, table: TABLE, fingerprints };
  await writeFile(fidelityFile, format(data));
  console.log(`\n${Object.keys(fingerprints).length} démo(s) dans fidelite.json ; ${Object.keys(notRecorded).length} déclencheur(s) sans animation observée ou en erreur`);
  for (const [k, v] of Object.entries(notRecorded)) console.log(`  non relevé : ${k} : ${v}`);
  return 0;
}

// ---------- Comparaison ----------

/** d37 (décision T12) : seul le cercle `::view-transition-new(root)` est comparé (le fondu par défaut du groupe est neutralisé en CSS, hors CA-5). Durée, délai et courbe sont comparés tels quels ; centre = centre du bouton, rayon = coin le plus éloigné : les valeurs attendues sont les rapports r/R de l'empreinte du catalogue appliqués au rayon de la story. */
function circleProblems(expected, got, toggle) {
  const only = (list) => list.filter((a) => /view-transition-new\(root\)/.test(a.target));
  const [e] = only(expected), [g] = only(got);
  if (!toggle) return ['d37 : bouton de bascule introuvable dans la story'];
  if (!e || !g) return [`d37 : animation du cercle absente (${only(got).length} côté story, ${only(expected).length} attendue)`];
  const radius = Math.hypot(Math.max(toggle.x, toggle.width - toggle.x), Math.max(toggle.y, toggle.height - toggle.y));
  const end = Number(numbers(e.values[4].clipPath)[0]);
  const wanted = e.values.map((v) => ({ clipPath: `circle(${(Number(numbers(v.clipPath)[0]) / end) * radius}px at ${toggle.x}px ${toggle.y}px)` }));
  const problems = compareAnimations([{ ...e, values: wanted }], [g]);
  return got.length === 1 ? problems : [...problems, `${got.length} animations au lieu de 1 (hors cercle : ${got.filter((a) => a !== g).map((a) => a.target).join(', ')})`];
}

const POOL = 3; // pages simultanées dans un seul navigateur (4 cœurs)

async function compare(browser, ids, self) {
  const data = JSON.parse(await readFile(fidelityFile, 'utf8'));
  const index = self ? null : JSON.parse(await readFile(path.join(storybookDir, 'index.json'), 'utf8'));
  const server = self ? null : await staticServer(storybookDir);
  const base = server?.base;
  const checkOne = async (id) => { // entrée indépendante : renvoie ses lignes de journal et ses échecs
    const lines = [];
    let failed = 0;
    const report = (ok, label, detail = '') => { if (!ok) failed += 1; lines.push(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
    const entry = data.table[id];
    const fingerprint = data.fingerprints[id];
    if (!entry) { report(false, `CA-20 ${id}`, 'aucune ligne dans la table'); return { id, lines, failed }; }
    if (!fingerprint) { report(false, `CA-20 ${id}`, 'aucune empreinte : lancer --record'); return { id, lines, failed }; }
    if (!self && !index.entries[entry.story]) { report(false, `CA-20 ${id} story ${entry.story}`, 'démo citée sans story dans l\'index de Storybook'); return { id, lines, failed }; }
    for (const [i, trigger] of entry.triggers.entries()) {
      const expected = fingerprint.triggers[i];
      if (!expected) { report(false, `CA-20 ${id} ${trigger.name}`, 'déclencheur sans empreinte'); continue; }
      if (!self && trigger.notInStory) { lines.push(`-- CA-20 ${id} ${trigger.name} non comparable : ${trigger.notInStory}`); continue; }
      const t0 = Date.now();
      try {
        const url = self ? catalogueUrl : `${base}/iframe.html?id=${entry.story}&viewMode=story`;
        const measureOnce = () => measure(browser, url, entry.viewport, entry, trigger, { scope: entry.catalogue, catalogue: self });
        const got = await measureOnce().catch((e) => (/Timeout/.test(e.message) ? measureOnce() : Promise.reject(e))); // délai de 5 s dépassé : une seule reprise avant KO
        const problems = id === 'd37' && !self ? circleProblems(expected.animations, got.animations ?? [], got.toggle) : expected.animations ? compareAnimations(shape(expected.animations, trigger, false), shape(got.animations ?? [], trigger, !self), id === 'd61') : compareSeries(expected.series, got.series ?? [], !self && !!trigger.sampler?.storyRead, id === 'd19' || id === 'd24', lines, trigger.sampler?.read === 'text');
        if (trigger.front && !self) problems.push(...(await frontProblems(browser, url, entry, trigger)));
        if (got.errors.length) problems.push(`erreurs page : ${got.errors.join(' | ')}`);
        report(problems.length === 0, `CA-20 ${id} ${entry.story} ${trigger.name}`, problems.slice(0, 6).join(' ; ') + (problems.length > 6 ? ` ; … (${problems.length} écarts)` : ''));
      } catch (error) {
        report(false, `CA-20 ${id} ${entry.story} ${trigger.name}`, error.message.split('\n')[0]);
      }
      lines.push(`   (${Date.now() - t0} ms)`);
    }
    return { id, lines, failed };
  };
  const queue = [...(ids.length ? ids : Object.keys(TABLE))];
  const results = [];
  await Promise.all(Array.from({ length: Math.min(POOL, queue.length) }, async () => { for (let id; (id = queue.shift());) results.push(await checkOne(id)); }));
  for (const r of results.sort((a, b) => a.id.localeCompare(b.id))) console.log(r.lines.join('\n'));
  server?.close();
  return results.reduce((n, r) => n + r.failed, 0);
}

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const ids = args.filter((a) => /^d\d\d$/.test(a));
const browser = await launch();
let failures = 0;
try {
  failures = flags.has('--record') ? await record(browser, ids) : await compare(browser, ids, flags.has('--self'));
} finally {
  await browser.close();
}
process.exit(failures > 0 ? 1 : 0);
