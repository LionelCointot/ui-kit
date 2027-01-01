// Transitions de page avec un routeur réel : spec 2027-01-mouvement-des-pages (CA-1 à CA-24 : geste-sens, photo, carte, place, cascade, interrompu) et ce qui reste vrai de 2026-12-mouvement-v2 et de ses suites
// (copie inerte, focus, un seul h1, aucun id en double, geste du bord, barre d'onglets, mouvement réduit). Le SENS vient du geste ; il se lit à l'écran (voir `sense`), jamais au niveau des adresses.
// Issu de l'essai de l'étiquette `archive/spike-motion-pages` (ancienne branche `spike/motion-pages`,tools/spike-motion-pages/run.mjs), complété en T13b : le harnais (tools/qa/page-transitions/) est une application `lc-app-shell` à routeur réel qui ne contient aucune logique de transition
// (la directive `lcPageTransitions` est posée par `lc-app-shell` sur `main`) ; contrat du harnais : routes, titres et ids en tête de `tools/qa/page-transitions/src/main.ts`.
//   node tools/qa/page-transitions-browser.mjs [scénario ...]   (tous par défaut ; chacun se lance seul) ; construit d'abord le harnais (`npm run build` doit avoir produit dist/ui-angular et packages/tokens/dist)
// Retirés avec leur objet (2027-01) : `sens` (sens par niveau et par ordre : remplacé par `geste-sens`), `bureau` et `telephone` (glissement au même niveau, empilement selon la profondeur, durées et courbe exactes),
// `fondu` (fondu « même niveau » du téléphone et son délai : la cascade après le fondu est CA-21), `tuile` (aplat et retour dans la carte par un simple lien : `carte` et `tiroir`), `entree` (`pageEntry` n'existe plus).
// Avant T13b l'application se construit mais rien ne bouge : les scénarios échouent sur le comportement.
// Non couvert ici : « sans routeur, rien ne se passe » (page-transitions.acceptance.spec.ts) et bouton « ‹ titre parent » (T14). La barre d'onglets du bas n'y est vue que par le scénario `barre` (largeur pendant la cascade d'arrivée) ; ses autres cas sont dans app-shell-tabbar.acceptance.qa.stories.ts.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { isCalm } from './reduced.mjs';
import { launch } from './launch.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.join(here, 'page-transitions');

try {
  execFileSync('npx', ['ng', 'build'], { cwd: app, stdio: 'pipe', encoding: 'utf8' });
} catch (error) {
  console.log(`KO  construction du harnais (dist/ui-angular et packages/tokens/dist à jour ? \`npm run build\`) : ${`${error.stdout}${error.stderr}`.split('\n').filter((l) => /error|erreur/i.test(l)).slice(0, 3).join(' | ')}`);
  process.exit(1);
}

const server = await staticServer(path.join(app, 'dist', 'browser'), { spa: true, base: null }); // BASE ignoré : ce harnais sert l'application qu'il vient de construire
const { base } = server;
const browser = await launch();
const wanted = process.argv.slice(2);
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

async function open(url = '/requests', options = {}) {
  const context = await browser.newContext({ viewport: { width: 1100, height: 700 }, reducedMotion: 'no-preference', ...options });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${base}${url}`);
  await page.waitForSelector('main.lc-shell__main .qa-page');
  return { context, page, errors };
}
const state = (page) => page.evaluate(() => ({
  url: location.pathname + location.search,
  pages: document.querySelectorAll('.qa-page').length,
  copies: document.querySelectorAll('[inert]').length,
  animations: document.getAnimations().length,
  anims: document.getAnimations().map((a) => ({ delay: a.effect.getComputedTiming().delay, duration: a.effect.getComputedTiming().duration, props: [...new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k)))] })),
  focus: `${document.activeElement?.tagName}:${(document.activeElement?.textContent ?? '').slice(0, 20)}`,
}));
const settled = (page) => page.waitForFunction(() => document.querySelectorAll('.qa-page').length === 1 && document.getAnimations().length === 0, null, { timeout: 6000 });

/** Relevé image par image (rAF) pendant `action` puis jusqu'à la fin des animations : invariants d'accessibilité, immobilité de l'en-tête et de la barre, débordement horizontal, et chaque animation de `main` vue (copie ou non, propriétés, durée, courbe, valeurs de translate / opacité). */
async function capture(page, action) {
  await page.evaluate(() => {
    const rect = (sel) => { const r = document.querySelector(sel)?.getBoundingClientRect(); return r ? [r.x, r.y, r.width, r.height].map(Math.round).join() : null; };
    window.__frames = []; window.__anims = new Map(); window.__watch = true;
    const tick = () => {
      const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
      window.__frames.push({
        interactive: [...document.querySelectorAll('.qa-page')].filter((e) => !e.closest('[inert]') && !e.closest('[aria-hidden="true"]')).length,
        h1: [...document.querySelectorAll('h1')].filter((e) => !e.closest('[inert]') && !e.closest('[aria-hidden="true"]')).length,
        dupIds: ids.length - new Set(ids).size,
        copies: document.querySelectorAll('[inert]').length,
        header: rect('.lc-shell__header'), nav: rect('.lc-shell__nav'),
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        // CA-1 (2026-12-mouvement-complements) : part de la page entrante visible dans <main>, et page ou copie qui recouvre la barre latérale ou l'en-tête.
        inVis: (() => { const m = document.querySelector('main')?.getBoundingClientRect(); const r = [...document.querySelectorAll('.qa-page')].find((e) => !e.closest('[inert]'))?.getBoundingClientRect(); return m && r ? Math.max(0, Math.min(r.right, m.right) - Math.max(r.left, m.left)) : null; })(),
        leak: (() => { const m = document.querySelector('main')?.getBoundingClientRect(); return !!m && [[m.left - 8, m.top + m.height / 2], [m.left + m.width / 2, m.top - 8]].some(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.qa-page, [inert]')); })(),
      });
      for (const a of document.getAnimations()) {
        if (window.__anims.has(a)) continue;
        const t = a.effect?.target;
        if (!t?.closest?.('main')) continue;
        const kf = a.effect.getKeyframes();
        window.__anims.set(a, { copy: !!t.closest('[inert]'), duration: a.effect.getTiming().duration, easing: a.effect.getTiming().easing, props: [...new Set(kf.flatMap((k) => Object.keys(k)))].filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)), kf: kf.map((k) => ({ translate: k.translate ?? k.transform ?? '', opacity: k.opacity ?? '' })) });
      }
      if (window.__watch) requestAnimationFrame(tick);
    };
    tick();
  });
  await action();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await settled(page).catch(() => {});
  return page.evaluate(() => { window.__watch = false; return { frames: window.__frames, anims: [...window.__anims.values()] }; });
}
/** Invariants de CA-35 et de CA-31 sur tous les relevés d'une capture. */
function invariants(label, { frames }, { phone = false } = {}) {
  check(frames.length > 5, `${label} : relevé image par image`, `${frames.length} image(s)`);
  check(frames.every((f) => f.interactive <= 1), `CA-35 ${label} : une seule page interactive à chaque image`, JSON.stringify([...new Set(frames.map((f) => f.interactive))]));
  check(frames.every((f) => f.h1 <= 1), `CA-35 ${label} : un seul h1 hors [inert] / [aria-hidden] à chaque image`, JSON.stringify([...new Set(frames.map((f) => f.h1))]));
  check(frames.every((f) => f.dupIds === 0), `CA-35 ${label} : aucun id en double à chaque image`, `${Math.max(...frames.map((f) => f.dupIds))} doublon(s)`);
  if (phone) check(frames.every((f) => !f.overflow), `CA-31 ${label} : aucun défilement horizontal de la page à chaque image`, `${frames.filter((f) => f.overflow).length} image(s)`);
}
const TOUCH = { viewport: { width: 360, height: 700 }, hasTouch: true, isMobile: true };
const drag = async (page, cdp, points) => {
  // points : [[x, délai avant ce point en ms], …] ; y fixe.
  const y = 400;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: points[0][0], y }] });
  for (const [x, wait] of points.slice(1)) { await page.waitForTimeout(wait); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); }
  return () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};
const during = (page) => page.evaluate(() => ({ url: location.pathname, copy: document.querySelector('[inert] h1')?.textContent ?? null, inert: !!document.querySelector('[inert]') }));

const scenarios = {
  // Spec 2026-12-corrections-audit-j1e (O1, O7), en tête pour courir avant le scénario `geste`, qui plante sous WebKit (CDP) : CA-1, CA-2, CA-3 (navigation interrompue), CA-14 (focus au retour) ; CA-17 : chacun rejoué avec `reducedMotion: 'reduce'`. Le « [J1e] » les distingue des critères homonymes des specs précédentes.
  async interruption() {
    for (const reduced of [false, true]) await interrupted(reduced);
  },
  async retourFocus() {
    for (const reduced of [false, true]) await focusBack(reduced);
  },
  async retourFocusTardif() {
    for (const reduced of [false, true]) await focusBackLate(reduced);
  },
  // Spec 2026-12-retour-page-precedente (`LcPageNav.navigateFrom`) : CA-1, CA-2 (chaque cas rejoué en mouvement réduit), CA-4, CA-5.
  async retourApresCreation() {
    for (const reduced of [false, true]) await backAfterCreate(reduced);
  },

  // CA-35 : accessibilité pendant et après la transition, copie figée, rafale de navigations.
  async copie() {
    const { context, page } = await open();
    await page.evaluate(() => document.getElementById('play').click()); // pas de page.click : il ferait défiler jusqu'au bouton
    await page.waitForFunction(() => !document.querySelector('main #aud').paused);
    await page.evaluate(() => scrollTo(0, 400));
    await page.waitForTimeout(100);
    const before = await page.evaluate(() => Math.round(document.querySelector('.qa-page').getBoundingClientRect().top));
    const samples = [];
    const run = capture(page, async () => {
      await page.evaluate(() => document.getElementById('l-42').click());
      for (const wait of [0, 100, 180, 500]) {
        await page.waitForTimeout(wait);
        const s = await page.evaluate(() => {
          const copy = document.querySelector('[inert]');
          return { copyTop: copy ? Math.round((copy.querySelector('.qa-page') ?? copy).getBoundingClientRect().top) : null };
        });
        s.h1 = ((await page.locator('body').ariaSnapshot()).match(/heading .*\[level=1\]/g) ?? []).length;
        samples.push(s);
      }
    });
    const first = await run;
    const end = await state(page);
    invariants('liste -> détail', first);
    check(samples.every((s) => s.h1 === 1), 'CA-35 un seul h1 dans l\'arbre d\'accessibilité (ariaSnapshot)', JSON.stringify(samples.map((s) => s.h1)));
    const seen = samples.filter((s) => s.copyTop !== null);
    check(seen.length >= 2, 'CA-35 l\'ancienne page est visible (copie) pendant sa sortie', `${seen.length} échantillon(s)`);
    check(seen.every((s) => Math.abs(s.copyTop - before) <= 2), `CA-35 défilement de la page quittée conservé (haut ${before})`, JSON.stringify(seen.map((s) => s.copyTop)));
    check(end.pages === 1 && end.copies === 0 && end.animations === 0, 'CA-35 fin : une page, aucune copie, aucune animation', JSON.stringify(end));
    check(end.focus.startsWith('H1:Demande'), 'CA-35 focus sur le h1 de la nouvelle page', end.focus);
    // La copie figée : inert, aria-hidden, sans id ni name, médias en pause (spec §5.4.3 et §7).
    await page.goBack(); await settled(page).catch(() => {});
    await page.click('#play');
    await page.waitForFunction(() => !document.querySelector('main #aud').paused);
    const copyShape = await (async () => {
      await page.evaluate(() => { window.__shape = null; const tick = () => { const c = document.querySelector('[inert]'); if (c && !window.__shape) window.__shape = { inert: c.hasAttribute('inert'), hidden: c.closest('[aria-hidden="true"]') !== null, ids: c.querySelectorAll('[id]').length + (c.id ? 1 : 0), names: c.querySelectorAll('[name]').length, audio: [...c.querySelectorAll('audio,video')].map((m) => m.paused)}; if (!window.__shape) requestAnimationFrame(tick); }; tick(); });
      await page.evaluate(() => document.getElementById('l-42').click());
      await page.waitForFunction(() => window.__shape, null, { timeout: 3000 }).catch(() => {});
      return page.evaluate(() => window.__shape);
    })();
    check(copyShape !== null, 'CA-35 une copie de la page quittée est insérée', 'aucun élément [inert] vu');
    check(copyShape?.inert && copyShape?.hidden, 'CA-35 copie : inert et aria-hidden', JSON.stringify(copyShape));
    check(copyShape?.ids === 0 && copyShape?.names === 0, 'CA-35 copie : sans id ni name', JSON.stringify(copyShape));
    check(copyShape?.audio.length === 1 && copyShape.audio.every(Boolean), 'CA-35 copie : médias en pause', JSON.stringify(copyShape));
    await settled(page).catch(() => {});
    // Même route réutilisée : /requests/42 -> /requests/43, la copie assure la sortie.
    let sameRoute = null;
    const same = await capture(page, async () => {
      await page.evaluate(() => { window.__titles = []; const tick = () => { const c = document.querySelector('[inert] h1'); if (c) window.__titles.push([c.textContent, document.querySelector('main .qa-page:not([inert]) h1, main > :not([inert]) h1')?.textContent]); if (window.__watch) requestAnimationFrame(tick); }; tick(); });
      await page.click('#l-43');
    });
    sameRoute = await page.evaluate(() => window.__titles);
    invariants('détail 42 -> détail 43 (même route réutilisée)', same);
    check(sameRoute.some(([copy]) => copy === 'Demande n° 42'), 'CA-35 même route réutilisée : la copie montre la page 42 pendant la sortie', JSON.stringify(sameRoute.slice(0, 2)));
    // Rafale : 4 navigations rapprochées, puis la durée maximale écoulée.
    const burst = await capture(page, async () => {
      for (const selector of ['#l-hist', '#l-notif', '#l-list']) await page.evaluate((s) => document.querySelector(`main ${s}`)?.click(), selector);
      await page.waitForTimeout(40);
      await page.evaluate(() => document.getElementById('l-42').click());
      await page.waitForTimeout(1500); // plus que la durée maximale (entrée 700 ms)
    });
    invariants('4 navigations en rafale', burst);
    const rapid = await state(page);
    check(rapid.pages === 1 && rapid.copies === 0 && rapid.animations === 0, 'CA-35 4 navigations en rafale : une page, aucune copie restante', JSON.stringify(rapid));
    check(rapid.focus.startsWith('H1:Demande'), 'CA-35 4 navigations en rafale : focus sur le h1 de la dernière page', rapid.focus);
    await context.close();
  },

  // CT-CA-1 (spec 2026-12-cadre-telephone, K1) : un contenu placé avant le `router-outlet` n'est pas une page : ni copié, ni animé, ni déplacé ; le haut de la page entrante reste à l'écran.
  async bandeau() {
    const { context, page } = await open('/requests', { viewport: { width: 390, height: 844 } });
    const probe = (link) => page.evaluate((l) => new Promise((resolve) => {
      const frames = [];
      const tick = () => {
        const banner = document.querySelector('main > .qa-banner');
        const entering = [...document.querySelectorAll('.qa-page')].find((e) => !e.closest('[inert]'));
        frames.push({ copies: document.querySelectorAll('[inert]').length, inCopy: !!document.querySelector('[inert] .qa-banner'), banner: banner ? Math.round(banner.getBoundingClientRect().height * 100) : null, animated: !!banner && banner.getAnimations().length > 0, top: entering ? entering.getBoundingClientRect().top : null });
        if (frames.length < 8 || document.getAnimations().length > 0) requestAnimationFrame(tick); else resolve(frames);
      };
      document.querySelector(`main ${l}`)?.click();
      tick();
    }), link);
    for (const [label, link] of [['aller à la demande', '#l-42'], ['aller à la liste', '#l-list']]) {
      const frames = await probe(link);
      check(frames.some((f) => f.copies > 0), `CT-CA-1 ${label} : une transition a lieu (copie vue)`, JSON.stringify(frames.slice(0, 3)));
      check(frames.every((f) => !f.inCopy), `CT-CA-1 ${label} : le bandeau n'est pas dans la copie`, `${frames.filter((f) => f.inCopy).length} image(s)`);
      check(frames.every((f) => !f.animated), `CT-CA-1 ${label} : le bandeau n'est pas animé`, `${frames.filter((f) => f.animated).length} image(s)`);
      check(new Set(frames.map((f) => f.banner)).size === 1, `CT-CA-1 ${label} : la hauteur du bandeau ne change à aucune image`, JSON.stringify([...new Set(frames.map((f) => f.banner))]));
      check(frames.every((f) => f.top === null || (f.top >= 0 && f.top <= 844)), `CT-CA-1 ${label} : le haut de la page entrante est dans l'écran dès la première image`, JSON.stringify(frames.map((f) => f.top).slice(0, 4)));
      await settled(page);
    }
    await context.close();
  },

  // CT-CA-1b (docs/specs/2026-12-cadre-telephone.md, CA-1 : le haut de la page entrante est à l'écran dès la première image ; correctif du défilement) : d'une page défilée vers une rubrique plus courte, avec un bandeau avant l'outlet, la page entrante est à `scrollY` 0 dès sa première image (le navigateur ne la montre pas
  // ramenée à la hauteur de défilement maximale avant que le routeur remette 0). Répété : l'ordre dépend du rythme du navigateur.
  async defilement() {
    const { context, page } = await open('/requests', { viewport: { width: 390, height: 844 } });
    // Le routeur remet le défilement à 0 quand `setTimeout(0)` ou `requestAnimationFrame` répond le premier (RouterScroller.scheduleScrollEvent) : sur un fil chargé, c'est l'image. On force ce cas : minuteries sans délai retardées de 40 ms.
    await page.goto(`${base}/summary`);
    await page.waitForSelector('main.lc-shell__main .qa-page');
    const summaryHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.goto(`${base}/requests`);
    await page.waitForSelector('main.lc-shell__main .qa-page');
    await page.evaluate(() => { const set = window.setTimeout.bind(window); window.setTimeout = (fn, delay, ...args) => set(fn, delay ? delay : 40, ...args); });
    for (let tour = 1; tour <= 10; tour++) {
      await page.evaluate(() => scrollTo(0, 1500));
      await page.evaluate(() => {
        window.__frames = [];
        const tick = () => {
          const entering = [...document.querySelectorAll('.qa-page')].find((e) => !e.closest('[inert]'));
          if (entering?.querySelector('h1')?.textContent === 'Résumé') window.__frames.push({ y: Math.round(scrollY), top: Math.round(entering.getBoundingClientRect().top) });
          if (window.__frames.length < 30) requestAnimationFrame(tick);
        };
        tick();
      });
      // Le défaut doit pouvoir se produire : page de départ défilée et bien plus haute que /summary. La frame peut gagner la course, un tour vert ne prouve rien seul : les 10 tours servent à cela.
      const depart = await page.evaluate(() => ({ y: Math.round(scrollY), h: document.documentElement.scrollHeight }));
      check(depart.y > 0 && depart.h > 1.5 * summaryHeight, `CT-CA-1b tour ${tour} : le défaut peut se produire (page défilée, bien plus haute que /summary)`, JSON.stringify({ ...depart, summaryHeight }));
      await page.evaluate(() => document.querySelector('main #l-summary')?.click()); // `page.click` ramènerait d'abord le lien à l'écran, donc le défilement à 0
      const frames = await page.waitForFunction(() => window.__frames.length >= 30 && window.__frames, null, { timeout: 6000 }).then((h) => h.jsonValue());
      check(frames.length > 0 && frames.every((f) => f.y === 0 && f.top >= 0 && f.top <= 844), `CT-CA-1b tour ${tour} : la page entrante est à scrollY 0 dès la première image`, JSON.stringify(frames.slice(0, 4)));
      await settled(page);
      await page.goBack();
      await page.waitForFunction(() => document.querySelector('main h1')?.textContent === 'Mes demandes');
      await settled(page);
    }
    await context.close();
  },

  // CT-CA-4 (K4) : sur une route `lcTabbar: 'hidden'`, la barre d'onglets est `inert` dès la première image de la transition, sort hors écran, et le padding bas de `main` ne la compte plus ; elle revient au retour ; au-dessus de 768 px, rien ne change.
  async barreCachee() {
    for (const [width, height] of [[390, 844], [1280, 800]]) {
      const phone = width < 768;
      const { context, page } = await open('/requests', { viewport: { width, height } });
      const read = () => page.evaluate(() => {
        const bar = document.querySelector('lc-app-tabbar');
        const nav = bar?.querySelector('nav');
        return {
          inert: bar?.hasAttribute('inert') ?? null,
          top: nav ? Math.round(nav.getBoundingClientRect().top) : null,
          height: nav ? Math.round(nav.getBoundingClientRect().height) : null,
          visibility: nav ? getComputedStyle(nav).visibility : null,
          padding: parseFloat(getComputedStyle(document.querySelector('main')).paddingBlockEnd),
          rootClass: document.documentElement.classList.contains('lc-has-tabbar'),
        };
      });
      await settled(page); // entrée de la barre (translate) finie
      // Sous WebKit la transition de la barre naît après `settled` : on attend son état final.
      const barAt = (visibility) => page.waitForFunction((v) => { const n = document.querySelector('lc-app-tabbar nav'); return !!n && getComputedStyle(n).visibility === v && n.getAnimations().length === 0; }, visibility, { timeout: 6000 });
      const before = await read();
      // Relevé image par image : état de la barre à la première image où une copie de page (transition) existe.
      const go = (link) => page.evaluate((l) => new Promise((resolve) => {
        const frames = [];
        const tick = () => {
          const bar = document.querySelector('lc-app-tabbar');
          frames.push({ copies: document.querySelectorAll('[inert] .qa-page').length, inert: bar?.hasAttribute('inert') ?? null });
          if (frames.length < 8 || document.getAnimations().length > 0) requestAnimationFrame(tick); else resolve(frames);
        };
        document.querySelector(`main ${l}`)?.click();
        tick();
      }), link);
      const frames = await go('#l-hidden');
      await settled(page);
      if (phone) await barAt('hidden');
      const hidden = await read();
      const first = frames.find((f) => f.copies > 0);
      if (phone) {
        check(!before.inert && before.top < height && before.rootClass, 'CT-CA-4 390 px, route ordinaire : barre visible, non inerte', JSON.stringify(before));
        check(!!first && first.inert === true, 'CT-CA-4 390 px : la barre est inert dès la première image de la transition', JSON.stringify(frames.slice(0, 4)));
        check(hidden.inert && hidden.top >= height && hidden.visibility === 'hidden', 'CT-CA-4 390 px : la barre est sortie sous l\'écran puis invisible', JSON.stringify(hidden));
        check(hidden.padding <= before.padding - before.height && !hidden.rootClass, 'CT-CA-4 390 px : le padding bas de main ne compte plus la barre (et :root perd lc-has-tabbar)', JSON.stringify({ before: before.padding, hidden: hidden.padding, bar: before.height }));
        await page.evaluate(() => document.querySelector('main #l-list')?.click());
        await settled(page);
        await barAt('visible');
        const back = await read();
        check(!back.inert && back.top < height && back.visibility === 'visible' && back.padding === before.padding && back.rootClass, 'CT-CA-4 390 px : la barre revient sur une route ordinaire, padding rétabli', JSON.stringify(back));
      } else {
        check(hidden.padding === before.padding && hidden.top === before.top, 'CT-CA-4 1280 px : rien ne change (padding, barre non affichée)', JSON.stringify({ before, hidden }));
      }
      await context.close();
    }
  },

  // CT-CA-2 (K2) : `lcOwnFocus` -> le kit ne déplace pas le focus ; ailleurs un seul focusin, sur le h1, sans défilement. Les paramètres de requête seuls : CA-32 (scénario `sens`).
  async focus() {
    const { context, page } = await open('/requests', { viewport: { width: 390, height: 844 } });
    const click = (selector) => page.evaluate((s) => document.querySelector(`main ${s}`)?.click(), selector); // `.click()` ne prend pas le focus : seul le kit en place
    const watch = () => page.evaluate(() => { if (window.__focusin) window.__focusin.length = 0; else { window.__focusin = []; document.addEventListener('focusin', (e) => window.__focusin.push(e.target.tagName), true); } });
    const result = () => page.evaluate(() => ({ focusin: window.__focusin, active: document.activeElement?.tagName, scroll: Math.round(scrollY) }));
    await watch();
    await click('#l-42');
    await settled(page);
    const other = await result();
    check(other.active === 'H1' && other.focusin.length === 1 && other.focusin[0] === 'H1' && other.scroll === 0, 'CT-CA-2 route ordinaire : un seul focusin, sur le h1, défilement inchangé', JSON.stringify(other));
    await click('#l-list');
    await settled(page);
    await watch();
    await click('#l-own');
    await settled(page);
    const own = await result();
    check(own.focusin.length === 0 && own.active !== 'H1', 'CT-CA-2 route lcOwnFocus : le kit ne place pas le focus', JSON.stringify(own));
    await context.close();
  },

  // Barre d'onglets du bas : la cascade d'arrivée (`lcReveal` en glissement, cartes inclinées) déborde à droite ; sur mobile la fenêtre de mise en page grandit avec le contenu et la barre fixe la suit.
  // La page ne défile pas et la barre garde sa largeur pendant toute la cascade, mais un contenu large hors animation reste accessible après.
  async barre() {
    const context = await browser.newContext({ ...TOUCH, reducedMotion: 'no-preference' });
    const page = await context.newPage();
    await page.addInitScript(() => { // relevé dès le premier document : la cascade démarre au rendu
      window.__frames = [];
      const start = performance.now();
      const tick = () => {
        const bar = document.querySelector('nav.lc-tabbar');
        const box = bar?.getBoundingClientRect();
        window.__frames.push({ at: performance.now() - start, width: innerWidth, scroll: document.documentElement.scrollWidth, left: box?.left, right: box?.right, margin: bar ? parseFloat(getComputedStyle(bar).insetInlineStart) : undefined, held: document.querySelector('main')?.dataset.lcRevealing });
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.goto(`${base}/cascade`);
    await page.waitForSelector('main .qa-cascade');
    await page.waitForTimeout(1800);
    const frames = (await page.evaluate(() => window.__frames)).filter((f) => f.margin !== undefined);
    const phoneWidth = TOUCH.viewport.width;
    check(frames.length > 60 && frames.at(-1).at - frames[0].at >= 1600, 'barre : la cascade est observée au moins 1,6 s', `${frames.length} images`);
    const wide = frames.find((f) => f.scroll > phoneWidth || f.width > phoneWidth);
    check(!wide, 'barre : la cascade ne fait pas défiler la page horizontalement', JSON.stringify(wide));
    const moved = frames.find((f) => Math.abs(f.left - f.margin) > 0.5 || Math.abs(f.right - (phoneWidth - f.margin)) > 0.5);
    check(!moved, 'barre : la barre garde sa marge de chaque côté pendant la cascade', JSON.stringify(moved));
    const after = await page.evaluate(() => {
      const main = document.querySelector('main');
      const pre = document.createElement('pre');
      pre.style.cssText = 'inline-size:600px;margin:0';
      pre.textContent = 'x'.repeat(80);
      main.append(pre);
      return { revealing: main.dataset.lcRevealing, overflow: getComputedStyle(main).overflowX, scroll: document.documentElement.scrollWidth };
    });
    check(after.revealing === undefined && after.overflow !== 'clip' && after.scroll >= 600, 'barre : après la cascade, un contenu large (600 px) n\'est plus coupé et reste accessible par défilement', JSON.stringify(after));
    await context.close();
  },

  // CA-34a : retour au geste, 360 px tactile.
  async geste() {
    // Rejouée = une animation d'entrée de la page entrante (premier keyframe à +26 px ou 100 %, spec 2026-12-mouvement-v2 §5.4.3) ; l'animation de relâchement part du décalage du doigt et n'en fait pas partie.
    const replayed = (page) => page.evaluate(() => document.getAnimations().some((a) => { const t = a.effect?.target; if (!t || t.closest?.('[inert]') || !t.closest?.('main')) return false; const k = a.effect.getKeyframes()[0]; return /^(26px|100%)(\s|$)/.test(`${k.translate ?? ''}`.trim()) || /translate(?:X|3d)?\(\s*(26px|100%)/.test(`${k.transform ?? ''}`); }));
    for (const [label, points, engaged] of [
      ['20 % lent : la page revient, sans navigation', [[5, 0], [30, 80], [55, 80], [77, 80]], false],
      ['70 % lent : navigation vers la page précédente', [[5, 0], [80, 80], [160, 80], [255, 80]], true],
      ['geste court et rapide (> 0,4 px/ms) : navigation', [[5, 0], [30, 30], [60, 30], [90, 30]], true],
    ]) {
      const { context, page } = await open('/requests', TOUCH);
      await page.click('#l-42');
      await settled(page);
      const cdp = await context.newCDPSession(page);
      const release = await drag(page, cdp, points);
      const mid = await during(page);
      check(mid.url === '/requests/42', `CA-34a ${label} : l'URL ne change pas pendant le geste`, mid.url);
      check(mid.inert && mid.copy === 'Mes demandes', `CA-34a ${label} : la copie de la page précédente est dessous (inert)`, JSON.stringify(mid));
      await release();
      await page.waitForTimeout(150);
      check(!(await replayed(page)), `CA-34a ${label} : la transition de page n'est pas rejouée`, 'une animation de page entrante démarre à plus de 25 px');
      await page.waitForFunction(() => document.querySelectorAll('[inert]').length === 0 && document.getAnimations().length === 0, null, { timeout: 4000 }).catch(() => {});
      const end = await state(page);
      check(end.url === (engaged ? '/requests' : '/requests/42') && end.pages === 1 && end.copies === 0, `CA-34a ${label} : état final`, JSON.stringify(end));
      await context.close();
    }
  },

  // CA-1 (2026-11-mouvement) : un geste qui part de la bande de bord appartient au retour de page, même sur une page à `lcSwipePanel`.
  async gestePanneaux() {
    const { context, page } = await open('/requests', TOUCH);
    await page.click('#l-panels');
    await settled(page);
    const cdp = await context.newCDPSession(page);
    const release = await drag(page, cdp, [[5, 0], [80, 80], [160, 80], [255, 80]]);
    const mid = { ...(await during(page)), scroll: await page.evaluate(() => document.querySelector('#qa-strip')?.scrollLeft ?? -1) };
    check(mid.inert && mid.copy === 'Mes demandes' && mid.scroll === 0, 'CA-1 page à panneaux : le geste parti de la bande de bord arme le retour de page, la bande de panneaux ne défile pas', JSON.stringify(mid));
    await release();
    await page.waitForFunction(() => document.querySelectorAll('[inert]').length === 0 && document.getAnimations().length === 0, null, { timeout: 4000 }).catch(() => {});
    const end = await state(page);
    check(end.url === '/requests' && end.pages === 1, 'CA-1 page à panneaux : le retour a lieu', JSON.stringify(end));
    await context.close();
  },

  // CA-4 : geste de retour sans page parente titrée (360 px tactile).
  async sansParent() {
    for (const [label, direct] of [['atteint par un empilement', false], ['arrivée directe', true]]) {
      const { context, page } = await open(direct ? '/staff/tickets/7' : '/requests', TOUCH);
      if (!direct) { await page.click('#l-ticket'); await settled(page); }
      const backText = await page.evaluate(() => document.querySelector('.lc-shell__back-text')?.textContent?.trim());
      check(backText === (direct ? 'Retour' : 'Mes demandes'), `CA-4 sans parent, ${label} : le bouton retour affiche ${direct ? 'le libellé par défaut' : 'le titre de la page précédente'}`, `texte « ${backText} »`);
      const cdp = await context.newCDPSession(page);
      const release = await drag(page, cdp, [[5, 0], [80, 80], [160, 80], [255, 80]]);
      const mid = await during(page);
      check(direct ? !mid.inert : mid.inert && mid.copy === 'Mes demandes', `CA-4 sans parent, ${label} : ${direct ? 'le geste n\'est pas armé' : 'la page quittée est dessous (inert)'}`, JSON.stringify(mid));
      await release();
      await page.waitForFunction(() => document.querySelectorAll('[inert]').length === 0 && document.getAnimations().length === 0, null, { timeout: 4000 }).catch(() => {});
      const end = await state(page);
      check(end.url === (direct ? '/staff/tickets/7' : '/requests') && end.pages === 1 && end.copies === 0, `CA-4 sans parent, ${label} : état final`, JSON.stringify(end));
      await context.close();
    }
  },

  // K8 : lien direct vers une sous-page sans parent titré (/notifications/bar, sœur de la rubrique /notifications) : le geste mène à la rubrique, comme le bouton (une seule cible de retour).
  async sectionDirecte() {
    const { context, page } = await open('/notifications/bar', TOUCH);
    await settled(page);
    const name = await page.evaluate(() => document.querySelector('.lc-shell__bar-back')?.getAttribute('aria-label'));
    check(name === 'Retour à Notifications', 'K8 lien direct : le bouton retour annonce la rubrique', `nom « ${name} »`);
    const cdp = await context.newCDPSession(page);
    const release = await drag(page, cdp, [[5, 0], [80, 80], [160, 80], [255, 80]]);
    // Les conteneurs vides de la barre et du volet (`inert` posé par le registre) ne sont pas des copies.
    const copies = (selector = '[inert]:not(.lc-shell__page-bar-host):not(.lc-shell__aside-host):not(.lc-shell__header)') => page.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.textContent.trim()), selector);
    const mid = await copies();
    check(mid.length === 1 && mid[0] === 'Notifications' && (await during(page)).url === '/notifications/bar', 'K8 lien direct : le geste est armé, la rubrique est dessous (inert), l\'URL n\'a pas changé', JSON.stringify(mid));
    await release();
    await page.waitForFunction((s) => document.querySelectorAll(s).length === 0 && document.getAnimations().length === 0, '[inert]:not(.lc-shell__page-bar-host):not(.lc-shell__aside-host):not(.lc-shell__header)', { timeout: 4000 }).catch(() => {});
    const end = await state(page);
    check(end.url === '/notifications' && end.pages === 1 && (await copies()).length === 0, 'K8 lien direct : le geste mène à la rubrique', JSON.stringify(end));
    await context.close();
  },

  // Copie figée stylée et page entrante qui couvre <main> (empilement, en avant) : la page courte `QaShort` n'est masquée que par la feuille de son composant, retirée du <head> à sa destruction.
  async habillage() {
    // Mi-course : toutes les animations figées à 50 %, puis mesures (elementFromPoint ignore la copie et le voile, `pointer-events: none` : la couverture se lit sur les rectangles).
    const midway = async (page, action) => {
      await action();
      await page.waitForFunction(() => document.querySelector('[inert]') && document.getAnimations().length > 0);
      return page.evaluate(() => {
        for (const a of document.getAnimations()) { a.pause(); a.currentTime = a.effect.getComputedTiming().endTime * 0.5; }
        const copy = document.querySelector('[data-lc-page-copy]').getBoundingClientRect();
        const entering = [...document.querySelectorAll('main .qa-page')].find((e) => !e.closest('[inert]')).getBoundingClientRect();
        const hidden = document.querySelector('[inert] .qa-hidden');
        return { hidden: hidden ? getComputedStyle(hidden).display : null, below: Math.round(Math.min(copy.bottom, innerHeight) - entering.bottom) };
      });
    };
    for (const [width, label] of [[1280, 'ordinateur'], [390, 'téléphone']]) {
      // Retour (page courte -> liste, empilement) : la copie de la page courte garde le style de son composant.
      const first = await open('/requests/short', { viewport: { width, height: 700 } });
      const back = await midway(first.page, () => first.page.click('#l-list'));
      check(back.hidden === 'none', `copie figée ${label} : l'élément masqué par la feuille du composant l'est encore dans la copie`, `display ${back.hidden}`);
      await first.context.close();
      // Avant (liste -> page courte, empilement) : la page entrante couvre au moins la hauteur visible de la copie de la longue liste.
      const second = await open('/requests', { viewport: { width, height: 700 } });
      const front = await midway(second.page, () => second.page.click('#l-short'));
      check(front.below <= 1, `empilement en avant ${label} : la page entrante couvre la hauteur visible de la copie`, `${front.below} px de copie visibles sous la page`);
      await second.context.close();
    }
    // Geste de retour (360 px tactile) : la page parente sous le doigt est la copie gardée de la page quittée, stylée alors que sa feuille a quitté le <head> depuis longtemps.
    const touch = await open('/requests/short', { viewport: { width: 360, height: 700 }, hasTouch: true, isMobile: true });
    await touch.page.click('#l-deeper');
    await settled(touch.page);
    const cdp = await touch.context.newCDPSession(touch.page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 5, y: 400 }] });
    for (const x of [40, 90, 140]) { await touch.page.waitForTimeout(60); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: 400 }] }); }
    await touch.page.waitForTimeout(100);
    const under = await touch.page.evaluate(() => { const hidden = document.querySelector('[data-lc-page-copy] .qa-hidden'); return hidden ? getComputedStyle(hidden).display : null; });
    check(under === 'none', 'geste de retour : la page parente sous le doigt garde le style de son composant', `display ${under}`);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await touch.context.close();
  },

  // Rien ne fuit dans <main> ni dans <head> : 4 navigations en rafale dont un aller-retour qui recrée la page quittée alors que sa copie existe encore.
  // Protège contre le déplacement des nœuds de style (feuille restée dans <main>, doublon) ; ne prouve pas le correctif de la copie stylée (voir `habillage`).
  async fuite() {
    const { context, page } = await open('/requests/short', { viewport: { width: 1280, height: 700 } });
    const click = (selector) => page.evaluate((s) => document.querySelector(`main ${s}`)?.click(), selector);
    for (const selector of ['#l-list', '#l-short', '#l-list', '#l-short']) { await click(selector); await page.waitForTimeout(60); }
    await page.waitForTimeout(1500); // plus que la durée maximale
    const end = await page.evaluate(() => {
      const hidden = document.querySelector('main .qa-page:not([inert]) .qa-hidden');
      return {
        url: location.pathname,
        sheetsInMain: document.querySelectorAll('main style, main link').length,
        componentSheets: [...document.querySelectorAll('style')].filter((e) => e.textContent.includes('.qa-hidden')).length,
        hidden: hidden ? getComputedStyle(hidden).display : null,
      };
    });
    check(end.url === '/requests/short', 'fuite : navigations terminées sur la page courte', end.url);
    check(end.sheetsInMain === 0, 'fuite : plus aucune feuille de style dans <main>', `${end.sheetsInMain} feuille(s)`);
    check(end.componentSheets === 1, 'fuite : une seule feuille du composant dans le document', `${end.componentSheets} feuille(s)`);
    check(end.hidden === 'none', 'fuite : la page recréée est stylée', `display ${end.hidden}`);
    await context.close();
  },

  // En-tête de la coquille sur téléphone : le titre compact, transparent avant défilement, ne prend aucune place ; le contenu projeté tient sur une ligne, à gauche ; le titre apparaît au défilement.
  async entete() {
    const { context, page } = await open('/requests', { viewport: { width: 390, height: 700 } });
    const rects = () => page.evaluate(() => ({
      items: [...document.querySelectorAll('[lcShellHeader]')].map((e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), left: Math.round(r.left) }; }),
      content: Math.round(document.querySelector('.lc-shell__header-content').getBoundingClientRect().left),
      title: { shown: document.querySelector('.lc-shell__title')?.classList.contains('lc-shell__title--shown'), opacity: getComputedStyle(document.querySelector('.lc-shell__title')).opacity },
    }));
    const top = await rects();
    check(top.items.length === 3 && Math.max(...top.items.map((i) => i.top)) - Math.min(...top.items.map((i) => i.top)) <= 4, 'en-tête 390 px : le contenu projeté tient sur une seule ligne', JSON.stringify(top.items));
    check(top.items[0].left <= top.content + 1, 'en-tête 390 px : le premier élément projeté commence au bord gauche du contenu', `${top.items[0].left} px, contenu à ${top.content} px`);
    await page.evaluate(() => scrollTo(0, 600));
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.lc-shell__title--shown') ?? document.documentElement).opacity === '1' && !!document.querySelector('.lc-shell__title--shown'), null, { timeout: 3000 }).catch(() => {});
    const scrolled = await rects();
    check(scrolled.title.shown && scrolled.title.opacity === '1', 'en-tête 390 px : le titre apparaît après défilement', JSON.stringify(scrolled.title));
    await context.close();
    // CA-4 : rechargement sur une rubrique à 2 segments, une fois le menu inscrit : niveau 1, ni bouton retour ni bande de geste.
    const reloaded = await open('/staff/queue', { viewport: { width: 390, height: 700 } });
    await reloaded.page.waitForTimeout(100);
    const back = await reloaded.page.evaluate(() => ({ button: document.querySelectorAll('.lc-shell__back').length, edge: document.querySelectorAll('[data-lc-page-edge]').length }));
    check(back.button === 0 && back.edge === 0, 'CA-4 rechargement sur une rubrique à 2 segments : pas de bouton retour', JSON.stringify(back));
    await reloaded.context.close();
    // Marque `lcShellBrand` : masquée en sous-page sur téléphone (le retour « ‹ Mes demandes » garde sa place, sans ellipse), visible sur la rubrique et sur ordinateur.
    for (const [width, label, expectShown] of [[390, 'téléphone', false], [1100, 'ordinateur', true]]) {
      const view = await open('/requests', { viewport: { width, height: 700 } });
      const brand = () => view.page.evaluate(() => getComputedStyle(document.querySelector('#hdr-title')).display !== 'none');
      check(await brand(), `marque ${label} : visible sur la rubrique`, 'masquée');
      await view.page.click('#l-42');
      await settled(view.page).catch(() => {});
      await view.page.waitForSelector('.lc-shell__back', { state: 'attached' });
      check((await brand()) === expectShown, `marque ${label} : ${expectShown ? 'visible' : 'masquée'} en sous-page`, `visible = ${await brand()}`);
      if (width === 390) {
        const text = await view.page.evaluate(() => { const t = document.querySelector('.lc-shell__back-text'); return { clipped: (() => { const r = document.createRange(); r.selectNodeContents(t); return r.getBoundingClientRect().width > t.getBoundingClientRect().width + 0.01; })(), text: t.textContent.trim() }; });
        check(!text.clipped, 'marque téléphone : le titre du retour tient en entier', JSON.stringify(text));
        if (process.env.BRAND_SHOT) await view.page.screenshot({ path: process.env.BRAND_SHOT });
      }
      await view.context.close();
    }
  },

  // §3 : une tuile d'un tiroir (hors de `<main>`) devient aussi sa page ; un clic resté sans suite ne sert pas à la navigation d'après ; le focus.
  async tiroir() {
    for (const [name, viewport] of [['1100 px', { width: 1100, height: 700 }], ['390 px', { width: 390, height: 780 }]]) {
      const { context, page, errors } = await open('/toto', { viewport });
      /** Joue `action` et rend la largeur de la page arrivante à sa première image, rapportée à sa largeur finale. */
      const grow = async (action) => {
        const frames = await film(page, action);
        const title = frames.at(-1).live.title;
        const live = frames.filter((f) => f.live?.title === title);
        return live[0].live.w / live.at(-1).live.w;
      };
      const focus = () => page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
      const fresh = async () => { await page.goto(`${base}/toto`); await page.waitForSelector('.qa-tiles'); await rest(page); };
      const tray = async () => { await page.click('#tray'); await page.waitForSelector('#t-tray'); await rest(page); };
      await each(`tiroir ${name}`, async () => {
        await rest(page);
        await tray();
        const width = await page.locator('#t-tray').evaluate((e) => e.getBoundingClientRect().width);
        const main = await page.evaluate(() => document.querySelector('.qa-page').getBoundingClientRect().width);
        const ratio = await grow(() => page.click('#t-tray'));
        check(Math.abs(ratio - width / main) < 0.2 && await page.locator('#t-tray').count() === 0, `§3 ${name} tiroir : la page part de la largeur de la tuile touchée, le tiroir est fermé`, JSON.stringify({ ratio, tile: width / main }));
        check(await focus() === 'H1', `§3 ${name} tiroir : le titre a le focus`, await focus());
        const refused = () => page.evaluate(() => document.body.classList.add('qa-refuse'));
        const stopped = () => page.evaluate(() => document.querySelector('#t-tray-notif').addEventListener('click', (event) => { event.preventDefault(); event.stopImmediatePropagation(); }, { capture: true }));
        const byMenu = () => page.evaluate(() => [...document.querySelectorAll('a[href="/notifications"]')].find((a) => !a.closest('main')).click());
        // Le bouton est sorti de la page : un clic dans `<main>` ferait déjà oublier la tuile.
        const byCode = () => page.evaluate(() => { const button = document.querySelector('#go-notif'); document.body.append(button); button.click(); });
        for (const [label, before, options, act] of [['refusée, puis un lien du menu', stopped, {}, byMenu], ['refusée par le garde, puis une navigation sans lien', refused, {}, byCode], ['dans un autre onglet, puis une navigation sans lien', () => {}, { modifiers: ['Control'] }, byCode]]) {
          await fresh();
          await tray();
          await before();
          await page.click('#t-tray-notif', options);
          await page.keyboard.press('Escape');
          await page.waitForSelector('#t-tray', { state: 'detached' });
          await page.evaluate(() => document.body.classList.remove('qa-refuse'));
          check(new URL(page.url()).pathname === '/toto', `§3 ${name} tiroir : navigation ${label} : on est resté`, page.url());
          const full = await grow(act);
          check(new URL(page.url()).pathname === '/notifications' && full > 0.9, `§3 ${name} tiroir : navigation ${label} vers la même page : aucune carte ne grandit`, String(full));
        }
        await fresh();
        await page.evaluate(() => { [...document.querySelectorAll('.lc-shell__header button')].find((b) => b.checkVisibility()).focus(); document.querySelector('#tray').click(); });
        await page.waitForSelector('#t-tray'); await rest(page);
        await go(page, '#t-tray');
        check(await focus() === 'H1', `§3 ${name} tiroir : ouvert depuis l'en-tête, le titre a le focus, pas le bouton`, await focus());
        await fresh();
        await tray();
        await page.evaluate(() => { const close = HTMLDialogElement.prototype.close; HTMLDialogElement.prototype.close = function () { close.call(this); document.querySelector('#own-back')?.focus(); }; });
        await go(page, '#t-tray');
        check(await focus() === (viewport.width < 768 ? 'own-back' : 'H1'), `§3 ${name} tiroir : le focus pris dans la page à la fermeture y reste`, await focus());
        check(errors.length === 0, `§3 ${name} tiroir : sans erreur de page`, errors.join(' ; '));
      });
      await context.close();
    }
  },
  // CA-3 : mouvement réduit.
  async reduit() {
    for (const width of [1100, 360]) await reduit(width);
  },
};

/** La page `title` est la seule page interactive ; avec `animated`, son animation d'entrée existe (on part de là pour interrompre). */
const arrived = (page, title, animated) => page.waitForFunction(({ title, animated }) => {
  const now = [...document.querySelectorAll('main .qa-page')].find((p) => !p.closest('[inert]') && p.querySelector('h1')?.textContent === title);
  return !!now && (!animated || document.getAnimations().some((a) => { const t = a.effect?.target; return t?.closest?.('main') && !t.closest('[inert]') && a.playState === 'running'; }));
}, { title, animated }, { timeout: 6000 });
const click = (page, id) => page.evaluate((id) => document.getElementById(id).click(), id); // Playwright attendrait la fin du glissement : on interrompt, justement

/** CA-1, CA-2, CA-3 [J1e] : navigation interrompue par une autre. */
async function interrupted(reduced) {
  const mode = reduced ? ' (mouvement réduit)' : '';
  const reducedMotion = reduced ? 'reduce' : 'no-preference';

  // CA-1 : A -> B -> C -> D, chacune dès que l'entrée de la précédente a commencé ; jamais plus d'une copie ni d'un voile à la fois.
  {
    const { context, page, errors } = await open('/requests', { reducedMotion });
    await page.evaluate(() => {
      window.__max = { copy: 0, veil: 0 };
      const count = () => { window.__max.copy = Math.max(window.__max.copy, document.querySelectorAll('[data-lc-page-copy]').length); window.__max.veil = Math.max(window.__max.veil, document.querySelectorAll('[data-lc-page-veil]').length); };
      new MutationObserver(count).observe(document.documentElement, { childList: true, subtree: true });
      count();
    });
    for (const [id, title] of [['l-42', 'Demande n° 42'], ['l-hist', 'Historique'], ['l-notif', 'Notifications']]) {
      await click(page, id);
      await arrived(page, title, !reduced);
    }
    await settled(page).catch(() => {});
    const max = await page.evaluate(() => window.__max);
    check(max.copy <= 1 && max.veil <= 1, `CA-1 [J1e]${mode} : A -> B -> C -> D en rafale, jamais plus d'une copie de page ni d'un voile à la fois`, JSON.stringify(max));
    check(max.copy >= 1 && (!reduced || max.veil === 0), `CA-1 [J1e]${mode} : une copie a bien été vue (le relevé n'est pas vide)${reduced ? ', sans voile (n° 43)' : ''}`, JSON.stringify(max));
    check(errors.length === 0, `CA-1 [J1e]${mode} : sans erreur de page`, errors.join(' ; '));
    await context.close();
  }

  // CA-2 : B entre (hors champ, puis à mi-course), on part vers C : la copie de B repart de la position et de l'opacité où B était affichée.
  for (const [label, fraction] of [['hors champ', 0], ['à mi-course', 0.5]]) {
    const { context, page } = await open('/requests', { reducedMotion });
    await click(page, 'l-42');
    await arrived(page, 'Demande n° 42', !reduced);
    const shown = await page.evaluate((fraction) => {
      const own = () => [...document.querySelectorAll('main .qa-page')].find((p) => !p.closest('[inert]'));
      const anims = document.getAnimations().filter((a) => { const t = a.effect?.target; return t?.closest?.('main') && !t.closest('[inert]') && Number.isFinite(a.effect.getComputedTiming().endTime); });
      const read = () => { const h = own().querySelector('h1'); let o = 1; for (let n = h; n && n.tagName !== 'MAIN'; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity); return { left: h.getBoundingClientRect().left, opacity: o }; };
      const at = (f) => anims.forEach((a) => { a.pause(); a.currentTime = a.effect.getComputedTiming().endTime * f; });
      at(1); const rest = read(); at(fraction); return { animations: anims.length, rest, before: read() };
    }, fraction);
    if (reduced) {
      await click(page, 'l-hist');
      await arrived(page, 'Historique', false);
      const left = await page.evaluate(() => ({ copies: document.querySelectorAll('[data-lc-page-copy]').length, animations: document.getAnimations().filter((a) => a.effect?.target?.closest?.('main') && a.effect.getKeyframes().some((k) => ['translate', 'transform', 'scale', 'rotate'].some((p) => k[p] !== undefined))).map((a) => `${a.effect.target.tagName}.${a.effect.target.className}`) }));
      check(left.copies <= 1 && left.animations.length === 0, `CA-17 [J1e] ${label}${mode} : une copie au plus, aucune animation de déplacement (CA-2)`, JSON.stringify(left));
    } else {
      const moved = Math.abs(shown.before.left - shown.rest.left) > 1 || Math.abs(shown.before.opacity - shown.rest.opacity) > 0.01;
      check(shown.animations > 0 && moved, `CA-2 [J1e] B ${label} : B n'est pas à sa place finale quand on la met en pause (témoin)`, JSON.stringify(shown));
      const copy = page.evaluate(async () => {
        const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
        for (let i = 0; i < 180; i += 1) {
          const anims = document.getAnimations().filter((a) => a.effect?.target?.closest?.('[data-lc-page-copy]')?.textContent.includes('Demande n° 42') && Number.isFinite(a.effect.getComputedTiming().endTime));
          if (anims.length) {
            anims.forEach((a) => { a.pause(); a.currentTime = 0; });
            const h = anims[0].effect.target.closest('[data-lc-page-copy]').querySelector('h1');
            let o = 1;
            for (let n = h; n && n.tagName !== 'MAIN'; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity);
            return { left: h.getBoundingClientRect().left, opacity: o };
          }
          await frame();
        }
        return null;
      });
      await click(page, 'l-hist');
      const first = await copy;
      check(first !== null && Math.abs(first.left - shown.before.left) <= 1 && Math.abs(first.opacity - shown.before.opacity) <= 0.01, `CA-2 [J1e] B ${label} : la copie de B repart de la position et de l'opacité où B était affichée`, `B affichée = ${JSON.stringify(shown.before)}, première image de la copie = ${JSON.stringify(first)}`);
    }
    await context.close();
  }

  // CA-3 : après B, une route sans transition : plus aucune copie ni voile dès que la nouvelle page est affichée.
  {
    const { context, page } = await open('/requests', { reducedMotion });
    await click(page, 'l-42');
    await arrived(page, 'Demande n° 42', !reduced);
    await click(page, 'l-plain');
    await arrived(page, 'Sans transition', false);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const left = await page.evaluate(() => ({ copies: document.querySelectorAll('[data-lc-page-copy]').length, veils: document.querySelectorAll('[data-lc-page-veil]').length }));
    check(left.copies === 0 && left.veils === 0, `CA-3 [J1e]${mode} : route sans transition visée en cours d'entrée, ni copie ni voile une fois la page affichée`, JSON.stringify(left));
    await context.close();
  }
}

/** CA-14 [J1e] : au retour, le focus revient au lien qui a ouvert la page quittée ; sinon au h1. */
async function focusBack(reduced) {
  const mode = reduced ? ' (mouvement réduit)' : '';
  const reducedMotion = reduced ? 'reduce' : 'no-preference';
  const focusIs = (page, test) => page.waitForFunction(test, null, { timeout: 3000 }).then(() => true, () => false);
  const opened = async (page, id, title) => { await page.focus(`#${id}`); await page.keyboard.press('Enter'); await arrived(page, title, false); await settled(page).catch(() => {}); };
  const describe = (page) => page.evaluate(() => `${document.activeElement?.tagName}#${document.activeElement?.id}`);

  for (const [label, viewport, back] of [
    ['history.back()', { width: 1100, height: 700 }, (page) => page.evaluate(() => history.back())],
    ['bouton retour de la page', { width: 390, height: 700 }, (page) => page.click('.lc-shell__back')],
  ]) {
    const { context, page } = await open('/requests', { reducedMotion, viewport });
    await opened(page, 'l-43', 'Demande n° 43');
    await back(page);
    await arrived(page, 'Mes demandes', false);
    await settled(page).catch(() => {});
    const onLink = await focusIs(page, () => document.activeElement?.id === 'l-43');
    check(onLink, `CA-14 [J1e] retour par ${label}${mode} : le focus est sur le lien qui avait ouvert la page`, `focus : ${await describe(page)}`);
    await context.close();
  }

  const { context, page } = await open('/ephemeral', { reducedMotion });
  await opened(page, 'l-eph', 'Demande n° 42');
  await page.evaluate(() => history.back());
  await arrived(page, 'Éphémère', false);
  await settled(page).catch(() => {});
  check(await focusIs(page, () => document.activeElement?.tagName === 'H1'), `CA-14 [J1e] retour quand le lien n'existe plus${mode} : le focus est sur le h1`, `focus : ${await describe(page)}`);
  await opened(page, 'l-prog', 'Demande n° 42');
  await page.evaluate(() => history.back());
  await arrived(page, 'Éphémère', false);
  await settled(page).catch(() => {});
  check(await focusIs(page, () => document.activeElement?.tagName === 'H1'), `CA-14 [J1e] retour après une navigation par programme${mode} : le focus est sur le h1`, `focus : ${await describe(page)}`);
  await context.close();
}

/** CA-18 [J1e] : au retour, le lien d'origine rendu après la navigation (réponse d'API) reçoit le focus à son apparition, sauf geste de l'utilisateur d'ici là. */
async function focusBackLate(reduced) {
  const mode = reduced ? ' (mouvement réduit)' : '';
  const reducedMotion = reduced ? 'reduce' : 'no-preference';
  const focusIs = (page, test, timeout = 3000) => page.waitForFunction(test, null, { timeout }).then(() => true, () => false);
  const onH1 = () => document.activeElement?.tagName === 'H1';
  const onLink = () => document.activeElement?.id === 'l-delayed';
  const describe = (page) => page.evaluate(() => `${document.activeElement?.tagName}#${document.activeElement?.id}`);
  const backToList = async (page) => {
    await page.waitForSelector('#l-delayed');
    await page.focus('#l-delayed');
    await page.keyboard.press('Enter');
    await arrived(page, 'Demande n° 42', false);
    await settled(page).catch(() => {});
    await page.evaluate(() => history.back());
    await arrived(page, 'Liste tardive', false);
  };

  let { context, page } = await open('/late', { reducedMotion });
  await backToList(page);
  check(await focusIs(page, onH1, 500), `CA-18 [J1e]${mode} : à l'arrivée, le lien n'est pas rendu, le focus est sur le h1`, `focus : ${await describe(page)}`);
  check(await focusIs(page, onLink), `CA-18 [J1e]${mode} : le lien rendu plus tard reçoit le focus à son apparition`, `focus : ${await describe(page)}`);
  await context.close();

  ({ context, page } = await open('/late', { reducedMotion }));
  await backToList(page);
  await page.keyboard.press('Shift'); // geste avant l'apparition du lien
  await page.waitForSelector('#l-delayed');
  check(!(await focusIs(page, onLink, 700)) && (await page.evaluate(onH1)), `CA-18 [J1e]${mode} : un geste avant l'apparition du lien, le focus ne lui est pas pris`, `focus : ${await describe(page)}`);
  await context.close();

  ({ context, page } = await open('/late', { reducedMotion }));
  await page.waitForSelector('#l-delayed');
  await page.evaluate(() => { window.qaLateNever = true; });
  await page.focus('#l-delayed');
  await page.keyboard.press('Enter');
  await arrived(page, 'Demande n° 42', false);
  await settled(page).catch(() => {});
  await page.evaluate(() => history.back());
  await arrived(page, 'Liste tardive', false);
  await page.waitForTimeout(3300);
  check((await page.$('#l-delayed')) === null && (await page.evaluate(onH1)), `CA-18 [J1e]${mode} : le lien n'apparaît pas en 3 s, le focus reste sur le h1`, `focus : ${await describe(page)}`);
  await context.close();
}

/** CA-1, CA-2, CA-4, CA-5 de 2026-12-retour-page-precedente : `navigateFrom('/requests', ['/requests', 42])` depuis le formulaire `/requests/new`. */
async function backAfterCreate(reduced) {
  const mode = reduced ? ' (mouvement réduit)' : '';
  const reducedMotion = reduced ? 'reduce' : 'no-preference';
  const history = (page) => page.evaluate(() => history.length);
  const backLabel = (page) => page.evaluate(() => document.querySelector('.lc-shell__back')?.getAttribute('aria-label') ?? null);
  const focusTag = (page) => page.evaluate(() => document.activeElement?.tagName);
  // Relevé image par image des pages rendues (hors copies) et des adresses : la liste ne doit jamais apparaître entre le formulaire et la demande.
  const watch = (page) => page.evaluate(() => {
    window.__seenTitles = new Set(); window.__seenPaths = new Set(); window.__watch = true;
    const tick = () => { for (const h of document.querySelectorAll('main .qa-page h1')) if (!h.closest('[inert]')) window.__seenTitles.add(h.textContent); window.__seenPaths.add(location.pathname); if (window.__watch) requestAnimationFrame(tick); };
    tick();
  });
  const seen = (page) => page.evaluate(() => { window.__watch = false; return { titles: [...window.__seenTitles], paths: [...window.__seenPaths] }; });

  // CA-1, CA-5 : depuis une autre page P (Notifications) : pile [P, liste, détail].
  {
    const { context, page, errors } = await open('/notifications', { reducedMotion });
    const start = await history(page);
    await click(page, 'l-new');
    await arrived(page, 'Nouvelle demande', false);
    await settled(page).catch(() => {});
    await watch(page);
    await click(page, 'send');
    await arrived(page, 'Demande n° 42', false);
    await settled(page).catch(() => {});
    const flow = await seen(page);
    check(page.url().endsWith('/requests/42'), `CA-1 [retour]${mode} : navigateFrom ouvre /requests/42`, page.url());
    check(flow.titles.every((t) => t !== 'Mes demandes') && !flow.paths.includes('/requests'), `CA-1 [retour]${mode} : la liste n'est ni rendue ni affichée dans l'adresse entre le formulaire et la demande`, JSON.stringify(flow));
    check((await history(page)) === start + 2, `CA-5 [retour]${mode} : depuis P, la pile devient [P, liste, détail]`, `${start} -> ${await history(page)}`);
    check((await backLabel(page)) === 'Retour à Mes demandes', `CA-1 [retour]${mode} : le bouton retour porte le titre de la liste`, String(await backLabel(page)));
    await page.evaluate(() => history.back());
    await arrived(page, 'Mes demandes', false);
    await settled(page).catch(() => {});
    check(new URL(page.url()).pathname === '/requests' && (await focusTag(page)) === 'H1', `CA-1 [retour]${mode} : history.back() mène à la liste, focus sur son h1`, `${page.url()} ${await focusTag(page)}`);
    await page.evaluate(() => history.back());
    await arrived(page, 'Notifications', false);
    check(new URL(page.url()).pathname === '/notifications', `CA-5 [retour]${mode} : un second retour mène à P, le formulaire n'est plus dans l'historique`, page.url());
    check(errors.length === 0, `CA-1 [retour]${mode} : aucune erreur de page`, errors.join(' | '));
    await context.close();
  }

  // CA-1, CA-5 : depuis la liste : pile [liste, détail], sans doublon ; le bouton retour du kit mène à la liste, focus sur son h1 (pas sur « Nouvelle demande »).
  {
    const { context, page } = await open('/requests', { reducedMotion });
    const start = await history(page);
    await page.focus('#l-new');
    await page.keyboard.press('Enter');
    await arrived(page, 'Nouvelle demande', false);
    await settled(page).catch(() => {});
    await click(page, 'send');
    await arrived(page, 'Demande n° 42', false);
    await settled(page).catch(() => {});
    check((await history(page)) === start + 1, `CA-5 [retour]${mode} : depuis la liste, la pile devient [liste, détail], sans doublon`, `${start} -> ${await history(page)}`);
    check((await backLabel(page)) === 'Retour à Mes demandes', `CA-1 [retour]${mode} : depuis la liste aussi, le bouton retour porte le titre de la liste`, String(await backLabel(page)));
    await page.evaluate(() => document.querySelector('.lc-shell__back').click());
    await arrived(page, 'Mes demandes', false);
    await settled(page).catch(() => {});
    check(new URL(page.url()).pathname === '/requests' && (await focusTag(page)) === 'H1', `CA-5 [retour]${mode} : le bouton retour mène à la liste, le focus est sur son h1`, `${page.url()} ${await page.evaluate(() => `${document.activeElement?.tagName}#${document.activeElement?.id}`)}`);
    await context.close();
  }

  // CA-4 : navigation refusée par canDeactivate : adresse, history.state et historique inchangés ; la demande suivante réussit normalement.
  {
    const { context, page } = await open('/notifications', { reducedMotion });
    await click(page, 'l-locked');
    await arrived(page, 'Verrouillée', false);
    await settled(page).catch(() => {});
    const snapshot = () => page.evaluate(() => JSON.stringify({ url: location.href, state: history.state, length: history.length, h1: document.querySelector('main h1')?.textContent }));
    const before = await snapshot();
    await page.evaluate(() => { window.qaLock = true; });
    await click(page, 'send');
    await page.waitForTimeout(400);
    check((await snapshot()) === before, `CA-4 [retour]${mode} : un canDeactivate qui refuse laisse adresse, history.state et historique inchangés`, `${before} -> ${await snapshot()}`);
    await page.evaluate(() => { window.qaLock = false; });
    await click(page, 'send');
    await arrived(page, 'Demande n° 42', false);
    await settled(page).catch(() => {});
    await page.evaluate(() => history.back());
    await arrived(page, 'Mes demandes', false);
    await page.evaluate(() => history.back());
    await arrived(page, 'Notifications', false);
    check(new URL(page.url()).pathname === '/notifications', `CA-4 [retour]${mode} : après le refus, la demande suivante pose la liste comme attendu`, page.url());
    await context.close();
  }
}

// Deux images : une transition de 0,01 ms (mouvement réduit, ex. l'anneau de focus) a alors fini ; une vraie animation de page (centaines de ms) serait encore là.
const frames = (page) => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
async function reduit(width) {
  {
    const { context, page } = await open('/requests', { reducedMotion: 'reduce', viewport: { width, height: 700 } });
    await page.evaluate(() => document.getElementById('l-42').click());
    await page.waitForTimeout(30);
    await frames(page);
    const first = await state(page);
    check(first.pages - first.copies === 1 && first.copies <= 1 && first.anims.every(isCalm), `CA-3 ${width} px mouvement réduit : une page, sa copie inerte en fondu de 200 ms, rien qui se déplace (n° 43)`, JSON.stringify(first));
    check(first.focus.startsWith('H1:Demande'), `CA-3 ${width} px mouvement réduit : focus sur le h1`, first.focus);
    await page.evaluate(() => document.getElementById('l-hist').click());
    await page.waitForTimeout(30);
    await page.goBack();
    await page.waitForTimeout(30);
    await frames(page);
    const last = await state(page);
    check(last.pages - last.copies === 1 && last.copies <= 1 && last.anims.every(isCalm), `CA-3 ${width} px mouvement réduit : retour navigateur, une page, rien qui se déplace (n° 43)`, JSON.stringify(last));
    await context.close();
  }
}

// ——— Spec 2027-01-mouvement-des-pages (CA-1 à CA-24). Tout se lit à l'écran (positions, opacités, états), en ordres de grandeur : ni pixel, ni durée, ni courbe exacts. ———

const PHONE = { viewport: { width: 390, height: 780 } };
const DESK = { viewport: { width: 1280, height: 720 } };
/** Un bloc d'un scénario : une exception (élément jamais venu) est un KO, les blocs suivants continuent. */
const each = async (label, run) => { try { await run(); } catch (error) { check(false, `${label} : bloc interrompu`, error.message.split('\n')[0]); } };
const twoFrames = (page) => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
/** Au repos : une page, aucune copie, rien en attente, plus d'animation finie en cours. */
const rest = async (page) => {
  await twoFrames(page);
  await page.waitForFunction(() => document.querySelectorAll('main .qa-page').length === 1 && !document.querySelector('[data-lc-page-copy], main .qa-page [aria-busy="true"]')
    && !document.getAnimations().some((a) => Number.isFinite(a.effect?.getComputedTiming().endTime) && (a.playState === 'running' || a.pending)), null, { timeout: 6000 });
};
const tap = (page, selector) => page.evaluate((s) => document.querySelector(s).click(), selector); // `page.click` défilerait et attendrait la fin du mouvement
const go = async (page, selector) => { await page.waitForSelector(selector, { state: 'attached' }); await tap(page, selector); await rest(page); };

/** `window.__atPaint(fn)` : appelle `fn` à la prochaine image, mise en page faite et avant la peinture. Un relevé pris dans `requestAnimationFrame` verrait une page créée mais pas encore rendue, que personne ne voit. */
const atPaint = (page) => page.evaluate(() => {
  if (window.__atPaint) return;
  const probe = document.createElement('i'), queue = [];
  probe.style.cssText = 'position:fixed;left:0;top:0;height:0;width:1px;visibility:hidden';
  document.documentElement.append(probe);
  new ResizeObserver(() => queue.splice(0).forEach((fn) => fn())).observe(probe);
  window.__atPaint = (fn) => { if (queue.push(fn) > 1) return; /* une seule bascule par image : deux s'annuleraient et plus rien ne serait relevé */ requestAnimationFrame(() => { probe.style.width = probe.style.width === '1px' ? '2px' : '1px'; }); };
});
/** Relevé image par image : page vivante et copies (`[inert]`) : titre, place du titre, opacité affichée, largeur et haut de page, squelette à l'écran. */
const record = async (page) => { await atPaint(page); await page.evaluate(() => {
  const seen = (el) => { let o = 1; for (let n = el; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (s.visibility === 'hidden') return 0; o *= Number(s.opacity); } return o; };
  const read = (p) => {
    const h = p.querySelector('h1'), r = (h ?? p).getBoundingClientRect(), box = p.getBoundingClientRect();
    return { title: (h?.querySelector('.lc-visually-hidden') ?? h)?.textContent.trim() ?? '', // titre découpé lettre par lettre : son texte entier est dans sa copie masquée
      x: r.left, o: seen(p), // opacité de la page : le titre, lui, se cache tant que le nom le rejoint
       w: box.width, top: box.top, boxes: [...p.querySelectorAll('.qa-box')].map(seen), skeleton: [...p.querySelectorAll('lc-skeleton')].some((k) => { const b = k.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; }) };
  };
  window.__rec = []; window.__on = true;
  const t0 = performance.now();
  const tick = () => {
    const all = [...document.querySelectorAll('.qa-page')];
    const live = all.find((p) => !p.closest('[inert]'));
    window.__rec.push({ t: performance.now() - t0, url: location.pathname, y: scrollY, live: live ? read(live) : null, copies: all.filter((p) => p.closest('[inert]')).map(read) });
    if (window.__on) window.__atPaint(tick);
  };
  tick();
}); };
const recorded = (page) => page.evaluate(() => { window.__on = false; return window.__rec; });
const film = async (page, action) => { await record(page); await action(); await rest(page); return recorded(page); };
/** Sens vu à l'écran : `forward` (la nouvelle page vient de la droite), `back` (la page quittée part vers la droite), `section` (immédiat : aucune copie à aucune image, la page ne se déplace pas). */
function sense(frames) {
  if (frames.length < 3) return `relevé figé (${frames.length} image)`; // sans images, tout ressemblerait à un changement de rubrique
  const from = frames[0].live, to = frames.at(-1).live;
  const entering = frames.map((f) => f.live).filter((p) => p && p.title === to.title && to.title !== from.title);
  const leaving = frames.flatMap((f) => f.copies).filter((p) => p.title === from.title);
  if (leaving.some((p) => p.x - from.x > 40)) return 'back';
  if (entering.some((p) => p.x - to.x > 40)) return 'forward';
  return !frames.some((f) => f.copies.length) && entering.every((p) => Math.abs(p.x - to.x) < 6) ? 'section' : 'autre mouvement';
}
const expectSense = async (page, label, action, want) => {
  const got = sense(await film(page, action));
  check(got === want, `${label} : ${want}`, `observé ${got}, sur ${new URL(page.url()).pathname}`);
};
const pathIs = (page, want, label) => check(new URL(page.url()).pathname + new URL(page.url()).search === want, label, page.url());
/** Fige le mouvement (part `at` de sa course) dès qu'une copie de page existe. */
const freeze = (page, at = 0) => page.waitForFunction((at) => {
  const anims = document.getAnimations().filter((a) => a.effect?.target?.closest?.('main') && !(a instanceof CSSAnimation) && Number.isFinite(a.effect.getComputedTiming().endTime));
  if (!document.querySelector('[data-lc-page-copy] .qa-page') || !anims.length) return false;
  for (const a of anims) { a.pause(); a.currentTime = a.effect.getComputedTiming().endTime * at; }
  return true;
}, at, { timeout: 4000, polling: 'raf' });
const ready = async (url, options) => {
  const view = await open(url, options);
  if (url === '/folders' || url === '/items') await view.page.waitForSelector('.qa-row a');
  await rest(view.page);
  return view;
};

const added = {
  // CA-1 à CA-6 : le geste décide du sens, à 390 et 1280 px.
  async 'geste-sens'() {
    // Les deux largeurs en même temps (contextes séparés) : le scénario reste sous la minute.
    await Promise.all([['390 px', PHONE], ['1280 px', DESK]].map(async ([name, options]) => {
      const phone = name === '390 px';
      const menu = (href) => (phone ? `lc-app-tabbar a[href="${href}"]` : `.lc-shell__nav a[href="${href}"]`);
      await each(`CA-1 ${name}`, async () => {
        const { context, page } = await ready('/folders/3', options);
        const frame = () => page.evaluate(() => ['.lc-shell__header', '.lc-shell__nav'].map((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? [r.x, r.y, r.width].map(Math.round).join() : ''; }).join('|'));
        const before = await frame();
        await expectSense(page, `CA-1 ${name} fiche -> liste par un lien du contenu`, () => tap(page, '#to-items'), 'forward');
        check(await frame() === before, `CA-1 ${name} : en-tête et barre latérale à leur place`, `${before} -> ${await frame()}`);
        await context.close();
      });
      await each(`CA-2 ${name}`, async () => {
        const { context, page } = await ready('/requests', options);
        await go(page, 'main #l-42');
        await expectSense(page, `CA-2 ${name} Précédent`, () => page.evaluate(() => history.back()), 'back');
        await go(page, 'main #l-42');
        await expectSense(page, `CA-2 ${name} LcPageNav.back() (bouton du kit)`, () => tap(page, '.lc-shell__back'), 'back');
        pathIs(page, '/requests', `CA-2 ${name} : back() mène à la page quittée`);
        await context.close();
        const direct = await ready('/folders/3', options);
        await expectSense(direct.page, `CA-2 ${name} lien de [lcPageBack]`, () => tap(direct.page, '#page-back'), 'back');
        await go(direct.page, '#f-3 a');
        await go(direct.page, '#page-back');
        pathIs(direct.page, '/folders', `CA-2 ${name} [lcPageBack] vers la page d'avant : on y est`);
        await direct.page.goForward();
        await rest(direct.page);
        pathIs(direct.page, '/folders/3', `CA-2 ${name} [lcPageBack] vers la page d'avant : revenu dans l'historique sans empiler (Suivant rouvre la fiche)`);
        await direct.context.close();
      });
      await each(`CA-3 ${name}`, async () => {
        const { context, page } = await ready('/requests', options);
        await go(page, 'main #l-42');
        await go(page, 'main #l-hist');
        await expectSense(page, `CA-3 ${name} ${phone ? 'barre du bas' : 'menu'} depuis une page profonde`, () => tap(page, menu('/notifications')), 'section');
        await go(page, 'main #l-42');
        await expectSense(page, `CA-3 ${name} logo de l'en-tête depuis une page profonde`, () => tap(page, '#hdr-title'), 'section');
        await context.close();
      });
      await each(`CA-4 ${name}`, async () => {
        const { context, page } = await ready('/requests', options);
        await go(page, 'main #l-42');
        await expectSense(page, `CA-4 ${name} A -> B -> A par un lien`, () => tap(page, 'main #l-list'), 'forward');
        await expectSense(page, `CA-4 ${name} A -> B -> A puis Précédent`, () => page.evaluate(() => history.back()), 'back');
        await expectSense(page, `CA-4 ${name} A -> B -> A puis Suivant`, () => page.evaluate(() => history.forward()), 'forward');
        await context.close();
      });
      await each(`CA-5 ${name}`, async () => {
        const { context, page } = await ready('/items', options);
        await go(page, '#i-1 a');
        await go(page, '#to-query');
        pathIs(page, '/folders/1?x=1', `CA-5 ${name} : B?x=1 est ouvert`);
        await tap(page, '.lc-shell__back');
        await page.waitForURL('**/items').catch(() => {});
        pathIs(page, '/items', `CA-5 ${name} : A -> B -> B?x=1, back() mène à A`);
        await context.close();
      });
      await each(`CA-6 ${name}`, async () => {
        const { context, page } = await ready('/folders/3', options);
        const length = await page.evaluate(() => history.length);
        await expectSense(page, `CA-6 ${name} sans page d'avant`, () => tap(page, '.lc-shell__back'), 'back');
        pathIs(page, '/folders', `CA-6 ${name} : la page parente`);
        check(await page.evaluate(() => history.length) === length, `CA-6 ${name} : par remplacement`, `${length} -> ${await page.evaluate(() => history.length)}`);
        await context.close();
      });
    }));
    await each('§1 flèche', async () => {
      const { context, page } = await ready('/folders/3', PHONE);
      const arrow = () => page.evaluate(() => [...document.querySelectorAll('.lc-shell__back, .lc-shell__bar-back')].find((b) => b.checkVisibility())?.getAttribute('aria-label') ?? null);
      const edge = () => page.evaluate(() => !!document.querySelector('[data-lc-page-edge]'));
      await go(page, '#to-items');
      check((await arrow())?.includes('Salle des cartes') && await edge(), '§1 flèche : page de premier niveau ouverte par un lien du contenu, montrée (avec la bande du geste), au nom de la page quittée', `${await arrow()}`);
      if (await arrow()) { await page.click('.lc-shell__back'); await rest(page); }
      pathIs(page, '/folders/3', '§1 flèche : elle ramène à la page quittée');
      await go(page, 'lc-app-tabbar a[href="/folders"]');
      check(await arrow() === null && !(await edge()), '§1 flèche : rubrique ouverte par le menu, ni flèche ni bande', `${await arrow()}`);
      await page.goto(`${base}/items`);
      await page.waitForSelector('.qa-row a');
      await rest(page);
      check(await arrow() === null, '§1 flèche : à l\'arrivée (lien direct), pas de flèche', `${await arrow()}`);
      await context.close();
    });
    await each('§1 ne déclenchent rien', async () => {
      const { context, page } = await ready('/requests');
      for (const [label, link] of [['?query', '#l-query'], ['fragment', '#l-fragment'], ['skipLocationChange', '#l-skip'], ['route lcPageTransition: false', '#l-plain']]) {
        await page.goto(`${base}/requests`);
        await page.waitForSelector(`main ${link}`);
        await rest(page);
        const frames = await film(page, () => tap(page, `main ${link}`));
        check(frames.every((f) => f.copies.length === 0), `§1 ${label} : aucune transition`, `${frames.filter((f) => f.copies.length).length} image(s) avec copie`);
      }
      await page.goto(`${base}/requests`);
      await rest(page);
      await expectSense(page, '§1 redirectTo suivi par un lien', () => tap(page, 'main #l-old'), 'forward');
      await context.close();
    });
  },

  // CA-7 à CA-11 : la page qui part est une photo.
  async photo() {
    await each('CA-7', async () => {
      const { context, page } = await ready('/requests', PHONE);
      await go(page, 'main #l-42');
      await page.evaluate(() => history.back());
      await freeze(page, 0.2);
      // Le voile est repeint en rouge plein : il doit se voir sur la page qui se découvre, jamais sur la photo (devant lui, et opaque).
      const points = await page.evaluate(() => {
        const veil = document.querySelector('[data-lc-page-veil]');
        if (!veil) return null;
        // `!important` passe devant l'animation, qu'il ne faut pas annuler (le kit retirerait le voile).
        veil.style.setProperty('background', 'rgb(255, 0, 0)', 'important');
        veil.style.setProperty('opacity', '1', 'important');
        const photo = document.querySelector('[data-lc-page-copy] .qa-page').getBoundingClientRect();
        return { photo: [Math.min(photo.left + 40, innerWidth - 4), 600], under: [Math.max(2, photo.left - 30), 600], left: photo.left };
      });
      check(!!points && points.left > 40 && points.left < 350, 'CA-7 : à mi-course du retour, un voile et une photo en mouvement', JSON.stringify(points));
      if (points) {
        const png = (await page.screenshot()).toString('base64');
        const pixels = await page.evaluate(async ({ png, points }) => {
          const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
          const canvas = new OffscreenCanvas(image.width, image.height);
          const pen = canvas.getContext('2d');
          pen.drawImage(image, 0, 0);
          return points.map(([x, y]) => [...pen.getImageData(x, y, 1, 1).data].slice(0, 3));
        }, { png, points: [points.photo, points.under] });
        const red = ([r, g, b]) => r > 200 && g < 90 && b < 90;
        check(!red(pixels[0]) && red(pixels[1]), 'CA-7 : la photo est opaque et passe devant le voile, qui ne se voit que sur la page découverte', JSON.stringify(pixels));
      }
      await context.close();
    });
    await each('CA-8', async () => {
      const { context, page } = await ready('/folders/3', PHONE);
      await go(page, '#to-talk');
      const read = (scope) => page.evaluate((s) => { const log = document.querySelector(`${s} .qa-log`); return log && { height: log.clientHeight, scroll: Math.round(log.scrollTop), page: Math.round(log.closest('.qa-talk').getBoundingClientRect().height) }; }, scope);
      await page.evaluate(() => { const log = document.querySelector('.qa-log'); log.scrollTop = Math.round(log.scrollTop / 2); });
      const before = await read('main');
      await page.evaluate(() => history.back());
      await freeze(page);
      const after = await read('[data-lc-page-copy]');
      check(before.scroll > 50 && before.height < 780, 'CA-8 : témoin, la page est à hauteur fixe et défile à l\'intérieur', JSON.stringify(before));
      check(!!after && Math.abs(after.page - before.page) < 40 && Math.abs(after.height - before.height) < 40, 'CA-8 : la copie garde la hauteur donnée par le parent', JSON.stringify({ before, after }));
      check(!!after && Math.abs(after.scroll - before.scroll) < 20, 'CA-8 : la copie garde le défilement intérieur', JSON.stringify({ before, after }));
      await context.close();
    });
    await each('CA-9', async () => {
      const { context, page } = await ready('/folders', PHONE);
      await page.check('#pill-a');
      await page.fill('#search', 'ver');
      const chosen = await page.inputValue('#sort');
      await tap(page, '#f-2 a');
      await freeze(page);
      const copy = await page.evaluate(() => {
        const p = document.querySelector('[data-lc-page-copy] .qa-page'), canvas = p.querySelector('canvas');
        return { sort: p.querySelector('select').value, checked: p.querySelector('input[type=checkbox]').checked, other: p.querySelectorAll('input[type=checkbox]')[1].checked, text: p.querySelector('input[type=text]').value, drawn: canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some((v) => v > 0) };
      });
      check(chosen === 'Par activité' && copy.sort === chosen, 'CA-9 : la liste choisie est gardée dans la copie', JSON.stringify(copy));
      check(copy.checked && !copy.other, 'CA-9 : la case cochée (et elle seule) est gardée', JSON.stringify(copy));
      check(copy.text === 'ver', 'CA-9 : le champ rempli est gardé', JSON.stringify(copy));
      check(copy.drawn, '§2 : le dessin du canvas est gardé', JSON.stringify(copy));
      await context.close();
    });
    await each('CA-10', async () => {
      const { context, page } = await ready('/folders/3', PHONE);
      await page.evaluate(() => { window.qaLatency = 60000; });
      await tap(page, '#to-items');
      await page.waitForSelector('main lc-skeleton');
      await page.waitForTimeout(1200); // le mouvement d'arrivée fini, seuls restent les squelettes
      const running = (scope) => page.evaluate((s) => document.getAnimations().filter((a) => (a instanceof CSSAnimation || a instanceof CSSTransition) && a.playState === 'running' && a.effect?.target?.closest(s)).length, scope);
      const witness = await running('main');
      await page.evaluate(() => history.back());
      await page.waitForSelector('[data-lc-page-copy] lc-skeleton', { state: 'attached' });
      await twoFrames(page);
      check(witness > 0, 'CA-10 : témoin, des animations CSS tournent sur la page quittée', String(witness));
      const inCopy = await running('[data-lc-page-copy]');
      check(inCopy === 0, 'CA-10 : aucune animation ni transition CSS ne tourne dans la copie', String(inCopy));
      await context.close();
    });
    await each('CA-11', async () => {
      const { context, page } = await ready('/folders', PHONE);
      await page.evaluate(() => scrollTo(0, 900));
      const place = (scope) => page.evaluate((s) => { const r = document.querySelector(`${s} .qa-action`).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; }, scope);
      const before = await place('main');
      await tap(page, '#f-14 a');
      await freeze(page);
      const after = await place('[data-lc-page-copy]');
      check(Math.abs(after[0] - before[0]) < 12 && Math.abs(after[1] - before[1]) < 12, 'CA-11 : le bouton fixed garde sa place à l\'écran au départ de la copie', JSON.stringify({ before, after }));
      await context.close();
    });
  },

  // CA-12 à CA-14 : la carte devient sa page, et la page sa carte.
  async carte() {
    for (const [name, options] of [['390 px', PHONE], ['1280 px', DESK]]) {
      const id = name === '390 px' ? 'CA-12' : 'CA-14';
      await each(`${id} ${name}`, async () => {
        const { context, page } = await ready('/folders', options);
        await page.evaluate(() => document.querySelector('#f-12').scrollIntoView({ block: 'center' }));
        const card = await page.evaluate(() => { const r = document.querySelector('#f-12').getBoundingClientRect(); return { width: r.width, top: r.top, height: r.height }; });
        const title = (await page.textContent('#f-12 a')).trim();
        const frames = await film(page, () => tap(page, '#f-12 a'));
        const live = frames.filter((f) => f.live?.title === title);
        const grown = live.at(-1)?.live;
        check(live.length > 5 && Math.abs(live[0].live.w - card.width) < card.width * 0.25, `${id} ${name} : la vraie page part de la largeur de la carte`, JSON.stringify({ card, first: live[0]?.live.w, last: grown.w }));
        const late = live.filter((f) => f.t - live[0].t > 120);
        check(late.length > 0 && late.every((f) => f.live.o >= 0.9), `${id} ${name} : la page entrante est peinte (opacité totale d'au moins 0,9 après 120 ms)`, JSON.stringify(late.map((f) => Number(f.live.o.toFixed(2))).slice(0, 8)));
        check(late.every((f) => f.live.boxes.length === 6 && f.live.boxes.some((o) => o >= 0.9)), `${id} ${name} : du contenu est visible dans la carte dès le départ`, JSON.stringify(late.slice(0, 3).map((f) => f.live.boxes.map((o) => Number(o.toFixed(1))))));
        check(live.some((f) => f.copies.some((c) => c.title === 'Dossiers')), `${id} ${name} : l'ancienne page reste dessous`, 'aucune copie de la liste');
        const back = id === 'CA-12' ? 'CA-13' : 'CA-14';
        await page.evaluate(() => { window.qaLatency = 700; });
        const way = await film(page, () => page.evaluate(() => history.back()));
        const photo = way.flatMap((f) => f.copies).filter((c) => c.title === title);
        const smallest = photo.reduce((best, c) => (!best || c.w < best.w ? c : best), null);
        check(!!smallest && smallest.w < card.width * 1.3 && smallest.w > card.width * 0.7 && Math.abs(smallest.top - card.top) < 150, `${back} ${name} : au retour vers la liste relue, la page rejoint sa carte d'origine`, JSON.stringify({ card, smallest: smallest && { w: smallest.w, top: smallest.top } }));
        await context.close();
      });
    }
  },

  // CA-15 à CA-17 : revenir retrouve l'écran laissé.
  async place() {
    const leave = async (options) => {
      const view = await ready('/folders', options);
      await view.page.evaluate(() => document.querySelector('#f-16').scrollIntoView({ block: 'center' }));
      const y = await view.page.evaluate(() => scrollY);
      await go(view.page, '#f-16 a');
      await view.page.evaluate(() => { window.qaLatency = 700; });
      return { ...view, y };
    };
    const TOUCHED = { ...PHONE, hasTouch: true, isMobile: true };
    for (const [label, options, back] of [
      ['bouton [lcPageBack]', PHONE, (page) => tap(page, '#page-back')],
      ['Précédent du navigateur', DESK, (page) => page.evaluate(() => history.back())],
      ['glissement du bord', TOUCHED, async (page, context) => (await drag(page, await context.newCDPSession(page), [[5, 0], [80, 80], [160, 80], [255, 80]]))()],
    ]) {
      await each(`CA-15 ${label}`, async () => {
        const { context, page, y } = await leave(options);
        await record(page);
        await back(page, context);
        await page.waitForURL('**/folders');
        await page.waitForSelector('main .qa-page:not([inert] *) .qa-row a');
        await rest(page);
        const frames = (await recorded(page)).filter((f) => f.url === '/folders');
        const bare = frames.filter((f) => f.live?.skeleton && !f.copies.some((c) => c.title === 'Dossiers' && !c.skeleton && c.o > 0.9));
        check(bare.length === 0, `CA-15 ${label} : liste relue, aucun squelette vu`, `${bare.length} image(s) sur ${frames.length}`);
        const end = await page.evaluate(() => scrollY);
        check(y > 300 && Math.abs(end - y) < 40, `CA-15 ${label} : même hauteur qu'au départ`, `${y} -> ${end}`);
        const jumped = frames.filter((f) => !f.copies.length && Math.abs(f.y - y) > 40);
        check(jumped.length === 0, `CA-15 ${label} : jamais montrée à une autre hauteur`, JSON.stringify(jumped.map((f) => Math.round(f.y)).slice(0, 5)));
        await context.close();
      });
    }
    await each('CA-17', async () => {
      const { context, page } = await leave(PHONE);
      await page.evaluate(() => { window.__cascade = []; window.__watch = true; const tick = () => { for (const a of document.getAnimations()) if (['lc-reveal-in', 'lc-split-char-in'].includes(a.animationName) && !a.effect.target.closest('[inert], .lc-leave')) window.__cascade.push(a.animationName); if (window.__watch) requestAnimationFrame(tick); }; tick(); });
      await tap(page, '#page-back');
      await page.waitForURL('**/folders');
      await page.waitForSelector('main .qa-page:not([inert] *) .qa-row a');
      await rest(page);
      const played = await page.evaluate(() => { window.__watch = false; return window.__cascade.length; });
      check(played === 0, 'CA-17 : aucune entrée en cascade au retour', `${played} relevé(s)`);
      await context.close();
    });
    await each('§5 retour sans rejeu', async () => {
      const { context, page } = await ready('/folders/3', PHONE);
      const returning = () => page.evaluate(() => document.querySelector('main').hasAttribute('data-lc-page-return'));
      await go(page, '#to-items');
      check(!(await returning()), '§5 arrivée vers l\'avant : <main> sans data-lc-page-return', 'attribut présent');
      await atPaint(page);
      await page.evaluate(() => {
        window.__seen = { counts: new Set(), gauges: 0 }; window.__watch = true;
        const tick = () => {
          const p = [...document.querySelectorAll('main .qa-folder')].find((e) => !e.closest('[inert]'));
          if (p) { window.__seen.counts.add([...p.querySelectorAll('.qa-box__name')].map((e) => e.textContent.trim()).join()); window.__seen.gauges += [...p.querySelectorAll('.qa-meter')].flatMap((e) => e.getAnimations()).length; }
          if (window.__watch) window.__atPaint(tick);
        };
        tick();
      });
      await page.evaluate(() => history.back());
      await page.waitForURL('**/folders/3');
      await rest(page);
      const seen = await page.evaluate(() => { window.__watch = false; return { counts: [...window.__seen.counts], gauges: window.__seen.gauges }; });
      check(seen.counts.length === 1 && seen.counts[0] === '18,24,3,11,5,42', '§5 retour : aucun compteur ne rejoue', JSON.stringify(seen.counts.slice(0, 4)));
      check(seen.gauges === 0, '§5 retour : aucune jauge ne rejoue', `${seen.gauges} relevé(s)`);
      check(await returning(), '§5 retour : <main> porte data-lc-page-return (lu par lc-chart : un graphique ne rejoue pas)', 'attribut absent');
      await context.close();
    });
    const photoShown = () => !!document.querySelector('[data-lc-page-copy] .qa-page');
    await each('CA-16', async () => {
      const { context, page } = await leave(PHONE);
      await page.evaluate(() => { window.qaLatency = 60000; });
      await tap(page, '#page-back');
      await page.waitForURL('**/folders');
      await page.waitForTimeout(1000); // durées voulues : la borne de 2 s est le comportement essayé
      check(await page.evaluate(photoShown), 'CA-16 : le contenu ne vient pas, la photo couvre encore après 1 s', 'plus de photo');
      const gone = await page.waitForFunction(() => !document.querySelector('[data-lc-page-copy]'), null, { timeout: 3000 }).then(() => true, () => false);
      check(gone, 'CA-16 : la photo est retirée au bout de 2 s', 'toujours là après 4 s');
      await context.close();
    });
    await each('§4 premier geste', async () => {
      const { context, page } = await leave(DESK);
      await page.evaluate(() => { window.qaLatency = 60000; });
      await tap(page, '#page-back');
      await page.waitForURL('**/folders');
      await page.waitForTimeout(600);
      const shown = await page.evaluate(photoShown);
      await page.mouse.move(600, 400);
      await page.mouse.wheel(0, 100);
      const gone = await page.waitForFunction(() => !document.querySelector('[data-lc-page-copy]'), null, { timeout: 500 }).then(() => true, () => false);
      check(shown && gone, '§4 : la photo s\'en va au premier geste de la personne', JSON.stringify({ shown, gone }));
      await context.close();
    });
  },

  // CA-18 à CA-21 : l'arrivée en cascade.
  async cascade() {
    /** Joue `action` et relève, pendant 2 s, chaque entrée (`lc-reveal-in`) de la page vivante : délai, durée, déplacement, et l'instant où le premier élément se voit. */
    const entries = async (page, action, selector) => {
      await page.evaluate((selector) => {
        window.__in = new Map(); window.__first = null; window.__done = false;
        const t0 = performance.now(), before = new Set(document.querySelectorAll(selector));
        const tick = () => {
          const now = performance.now() - t0;
          for (const a of document.getAnimations()) {
            const t = a.effect?.target;
            if (a.animationName !== 'lc-reveal-in' || !t.matches(selector) || t.closest('[inert], .lc-leave') || window.__in.has(a)) continue;
            const k = a.effect.getKeyframes()[0];
            window.__in.set(a, { delay: a.effect.getComputedTiming().delay, duration: a.effect.getComputedTiming().duration, moves: [k.translate, k.transform].some((v) => v && !/^(none|0px|0px 0px)$/.test(v)) });
          }
          if (window.__first === null && [...document.querySelectorAll(selector)].some((e) => !before.has(e) && !e.closest('[inert]') && Number(getComputedStyle(e).opacity) > 0.05)) window.__first = now;
          if (now < 2000) requestAnimationFrame(tick); else window.__done = true;
        };
        tick();
      }, selector);
      await action();
      await page.waitForFunction(() => window.__done, null, { timeout: 4000 });
      return page.evaluate(() => ({ list: [...window.__in.values()], first: window.__first }));
    };
    const staggered = (r) => r.list.length >= 3 && new Set(r.list.map((e) => e.delay)).size >= 3;
    await each('CA-18, CA-19', async () => {
      const { context, page } = await ready('/folders/3', PHONE);
      const first = await entries(page, () => tap(page, '#to-items'), '.qa-row');
      check(staggered(first), 'CA-18 : première arrivée vers l\'avant, la cascade joue, rangs décalés', JSON.stringify(first));
      await rest(page);
      const second = await entries(page, () => tap(page, '#i-2 a'), '.qa-box');
      check(staggered(second), 'CA-18 : deuxième arrivée vers l\'avant de suite, la cascade rejoue, rangs décalés', JSON.stringify(second));
      check(second.first !== null && second.first >= 180, 'CA-19 : la cascade ne démarre pas avant page.cascade-delay (de l\'ordre de 250 ms)', `premier élément visible à ${Math.round(second.first)} ms`);
      await context.close();
    });
    await each('CA-20', async () => {
      const { context, page } = await ready('/folders', DESK);
      const again = await entries(page, () => tap(page, '#f-reload'), '.qa-row');
      check(again.list.length >= 3 && new Set(again.list.map((e) => Math.round(e.delay))).size === 1 && again.list.every((e) => !e.moves && e.duration <= 400 && e.delay < 100), 'CA-20 : la liste remplacée après la cascade apparaît en fondu, sans décalage', JSON.stringify(again.list.slice(0, 4)));
      await context.close();
    });
    await each('CA-21', async () => {
      for (const [name, options, link] of [['390 px', PHONE, 'lc-app-tabbar a[href="/folders"]'], ['1280 px', DESK, '.lc-shell__nav a[href="/folders"]']]) {
        const { context, page } = await ready('/requests', options);
        await page.evaluate(() => { window.qaLatency = 0; });
        await record(page);
        const r = await entries(page, () => tap(page, link), '.qa-row');
        const frames = await recorded(page);
        const both = frames.filter((f) => f.copies.some((c) => c.o > 0.05) && f.live?.o > 0.05);
        check(frames.length > 20 && both.length === 0 && frames.every((f) => f.copies.length === 0), `CA-21 ${name} : à un changement de rubrique, aucune copie, à aucune image deux pages lisibles`, `${both.length} image(s) à deux pages, ${frames.filter((f) => f.copies.length).length} avec copie`);
        check(staggered(r), `CA-21 ${name} : la cascade joue`, JSON.stringify(r));
        check(r.first !== null && r.first < 200, `CA-21 ${name} : la cascade part aussitôt`, `premier élément visible à ${Math.round(r.first)} ms`);
        await context.close();
      }
    });
  },

  // CA-22 à CA-24 : interruption.
  async interrompu() {
    for (const [label, start, back] of [['Précédent pendant l\'aller', false, 'back'], ['Suivant pendant le retour', true, 'forward']]) {
      await each(`CA-22 ${label}`, async () => {
        const { context, page } = await ready('/requests', PHONE);
        await go(page, 'main #l-42');
        if (!start) { await go(page, 'main #l-list'); await page.evaluate(() => history.back()); await rest(page); await page.evaluate(() => history.back()); await rest(page); await page.goto(`${base}/requests`); await rest(page); }
        await record(page);
        if (start) await page.evaluate(() => history.back()); else await tap(page, 'main #l-42');
        // Mi-course : la page « Demande 42 » est entre son départ et son arrivée.
        await page.waitForFunction(() => { const h = [...document.querySelectorAll('main h1')].find((e) => e.textContent === 'Demande n° 42'); const x = h?.getBoundingClientRect().left; return x > 100 && x < 300; }, null, { timeout: 4000, polling: 'raf' });
        await page.evaluate((way) => history[way](), back);
        await rest(page);
        const frames = await recorded(page);
        const track = frames.map((f) => ({ t: f.t, p: [f.live, ...f.copies].find((p) => p?.title === 'Demande n° 42') }));
        const jumps = track.slice(1).map((f, i) => ({ dx: f.p && track[i].p && f.t - track[i].t < 40 ? Math.abs(f.p.x - track[i].p.x) : 0, t: Math.round(f.t) })).filter((j) => j.dx > 0.15 * 390);
        check(jumps.length === 0, `CA-22 ${label}, à mi-course : aucun saut de plus de 15 % de la largeur entre deux images`, JSON.stringify(jumps));
        pathIs(page, start ? '/requests/42' : '/requests', `CA-22 ${label} : on arrive où le dernier geste mène`);
        await context.close();
      });
    }
    await each('CA-23', async () => {
      const touch = { ...PHONE, hasTouch: true, isMobile: true };
      const { context, page } = await ready('/requests', touch);
      const at = async (selector) => { const box = await page.locator(selector).boundingBox(); return [box.x + box.width / 2, box.y + box.height / 2]; };
      const length = await page.evaluate(() => history.length);
      const link = await at('main #l-42');
      await page.touchscreen.tap(...link);
      await page.waitForTimeout(100); // l'écart d'un double toucher
      await page.touchscreen.tap(...link);
      await rest(page);
      check(await page.evaluate(() => history.length) === length + 1, 'CA-23 : double toucher sur un lien, une seule navigation', `${length} -> ${await page.evaluate(() => history.length)}`);
      // Même endroit, mais la page arrivée y a un AUTRE lien (on le pose sous le doigt ; changement de rubrique immédiat : rien ne bouge).
      const spot = await at('lc-app-tabbar a[href="/notifications"]');
      await page.touchscreen.tap(...spot);
      await page.waitForURL('**/notifications');
      const covered = await page.evaluate(([x, y]) => {
        const link = [...document.querySelectorAll('main #l-43')].find((a) => !a.closest('[inert]'));
        link.id = 'l-under';
        document.querySelector('lc-app-tabbar').style.display = 'none'; // le lien reste dans `<main>`, sous le doigt à la place de la barre
        link.style.cssText = `position:fixed;z-index:99999;left:${x - 40}px;top:${y - 20}px;inline-size:80px;block-size:40px;display:block;background:Canvas`;
        return document.elementFromPoint(x, y) === link;
      }, spot);
      await page.touchscreen.tap(...spot);
      await page.waitForTimeout(100);
      await rest(page);
      check(covered, 'CA-23 : témoin, un autre lien de la page arrivée est sous le doigt', String(covered));
      pathIs(page, '/notifications', 'CA-23 : second toucher au même endroit moins de 300 ms après, une seule navigation');
      await page.waitForTimeout(400);
      await page.touchscreen.tap(...spot);
      await page.waitForURL('**/requests/43', { timeout: 3000 }).catch(() => {});
      pathIs(page, '/requests/43', 'CA-23 : témoin, passé ce délai le même toucher navigue');
      await context.close();
    });
    await each('§6 Précédent animé par le navigateur', async () => {
      const { context, page } = await ready('/requests', PHONE);
      await go(page, 'main #l-42');
      // Safari iOS pose `hasUAVisualTransition` quand son geste a déjà animé le retour ; simulé ici sur l'événement.
      await page.evaluate(() => Object.defineProperty(PopStateEvent.prototype, 'hasUAVisualTransition', { configurable: true, get: () => true }));
      for (const [label, way, want] of [['Précédent', 'back', '/requests'], ['Suivant', 'forward', '/requests/42']]) {
        await page.evaluate(() => { window.__waapi = 0; window.__watching = true; const tick = () => { window.__waapi += document.getAnimations().filter((a) => !(a instanceof CSSAnimation || a instanceof CSSTransition) && a.effect?.target?.closest?.('main')).length; if (window.__watching) requestAnimationFrame(tick); }; tick(); });
        const frames = await film(page, () => page.evaluate((w) => history[w](), way));
        const moved = await page.evaluate(() => { window.__watching = false; return window.__waapi; });
        check(moved === 0 && sense(frames) === 'section', `§6 ${label} avec hasUAVisualTransition : aucune animation du kit, aucune copie`, JSON.stringify({ animations: moved, seen: sense(frames) }));
        pathIs(page, want, `§6 ${label} avec hasUAVisualTransition : la page est bien là`);
      }
      await context.close();
    });
    await each('CA-24', async () => {
      const { context, page, errors } = await ready('/requests', PHONE);
      await page.evaluate(async () => {
        const wait = () => new Promise((resolve) => setTimeout(resolve, 60));
        document.querySelector('main #l-42').click(); await wait();
        history.back(); await wait();
        history.forward(); await wait();
        document.querySelector('lc-app-tabbar a[href="/notifications"]').click();
      });
      await page.waitForURL('**/notifications');
      await rest(page);
      const end = await state(page);
      check(end.pages === 1 && end.copies === 0 && errors.length === 0, 'CA-24 : quatre navigations en rafale, une page, aucune copie', JSON.stringify({ end, errors }));
      await context.close();
    });
  },
};

Object.assign(scenarios, added);
const unknown = wanted.filter((name) => !scenarios[name]);
if (unknown.length) check(false, 'scénario inconnu', unknown.join(' '));
try {
  for (const [name, run] of Object.entries(scenarios)) if (wanted.length === 0 || wanted.includes(name)) await each(name, run);
} finally {
  await browser.close();
  server.close();
}
process.exit(failures > 0 ? 1 : 0);
