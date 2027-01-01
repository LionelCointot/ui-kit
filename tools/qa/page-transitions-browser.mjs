// Transitions de page avec un routeur réel (spec 2026-12-mouvement-v2) : CA-32 (sens pour chaque cas de §5.4.3 ; ?query, fragment, skipLocationChange et route `data: { lcPageTransition: false }` ne déclenchent rien),
// CA-33 (ordinateur : empilement iOS absent, contenu seul qui bouge ; téléphone : empilement), CA-34a (retour au geste, 360 px tactile), CA-35 (une seule page interactive, un seul h1, aucun id en double,
// focus sur le h1, défilement de la page quittée conservé, aucune copie après 4 navigations en rafale), CA-3 (mouvement réduit : aucune animation).
// Issu de l'essai de l'étiquette `archive/spike-motion-pages` (ancienne branche `spike/motion-pages`,tools/spike-motion-pages/run.mjs), complété en T13b : le harnais (tools/qa/page-transitions/) est une application `lc-app-shell` à routeur réel qui ne contient aucune logique de transition
// (la directive `lcPageTransitions` est posée par `lc-app-shell` sur `main`) ; contrat du harnais : routes, titres et ids en tête de `tools/qa/page-transitions/src/main.ts`.
//   node tools/qa/page-transitions-browser.mjs [scénario ...]   scénarios : retourApresCreation, sens, copie, defilement, bureau, telephone, barre, habillage, fuite, entete, sansParent, reduit, geste, gestePanneaux (tous par défaut) ; construit d'abord le harnais (`npm run build` doit avoir produit dist/ui-angular et packages/tokens/dist)
// Avant T13b l'application se construit mais rien ne bouge : les scénarios échouent sur le comportement.
// Non couvert ici : « sans routeur, rien ne se passe » (page-transitions.acceptance.spec.ts) et bouton « ‹ titre parent » (T14). La barre d'onglets du bas n'y est vue que par le scénario `barre` (largeur pendant la cascade d'arrivée) ; ses autres cas sont dans app-shell-tabbar.acceptance.qa.stories.ts.
// Le sens est lu sur ce qui s'anime, sans connaître les interns du kit : aucune animation = aucune transition ; animation d'opacité seule = « même niveau » ; sinon le signe du premier décalage
// de la page entrante (hors copie `[inert]`) donne le sens, calibré sur la première navigation avant (liste → détail).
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
/** Un clic dans le menu ou la barre d'onglets, même refermés : hors de `<main>`. */
const menu = (page, url) => page.evaluate((url) => [...document.querySelectorAll(`a[href="${url}"]`)].find((a) => !a.closest('main')).click(), url);
const settled = (page) => page.waitForFunction(() => document.querySelectorAll('.qa-page').length === 1 && document.getAnimations().length === 0, null, { timeout: 6000 });

/** Sens observé après une action : 'none' (rien ne bouge), 'same' (opacité seule), ou le signe du premier décalage de la page entrante (+1 / -1). */
async function observe(page, action) {
  await page.evaluate(() => { window.__seen = []; const tick = () => { for (const a of document.getAnimations()) { const t = a.effect?.target; if (!t || t.closest?.('[inert]') || !t.closest?.('main')) continue; const k = a.effect.getKeyframes()[0]; window.__seen.push({ transform: `${k.translate ?? ''} ${k.transform ?? ''}`, props: Object.keys(k).join() }); } if (window.__watch) requestAnimationFrame(tick); }; window.__watch = true; tick(); });
  await action();
  // Navigation finie : deux images (le routeur et le rendu ont tourné, le relevé a vu démarrer ce qui démarre), puis plus d'animation finie en cours.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.waitForFunction(() => !document.getAnimations().some((a) => Number.isFinite(a.effect?.getComputedTiming().endTime) && (a.playState === 'running' || a.pending)), null, { timeout: 6000 });
  const seen = await page.evaluate(() => { window.__watch = false; return window.__seen; });
  if (seen.length === 0) return 'none';
  const shifted = seen.map((s) => parseFloat((s.transform.match(/-?\d+(\.\d+)?/) ?? [])[0])).filter((n) => Number.isFinite(n) && n !== 0);
  return shifted.length === 0 ? 'same' : Math.sign(shifted[0]);
}


const OWNED = ['opacity', 'transform', 'translate', 'scale', 'rotate', 'stroke-dashoffset']; // CA-5 : propriétés animées admises pour une transition de page
const IGNORED_KEYS = ['offset', 'easing', 'composite', 'computedOffset'];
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
/** Premier nombre non nul d'une valeur `translate` : « -16px 0px » -> -16, « 100% » -> 100 ; `px` et `%` (part de la largeur `width`) ramenés en px. */
const shift = (value, width) => { const m = String(value).match(/(-?\d+(?:\.\d+)?)(%|px)?/g)?.map((t) => (t.endsWith('%') ? (parseFloat(t) * width) / 100 : parseFloat(t))).find((n) => n !== 0); return m ?? 0; };
const tokenPx = (page, name) => page.evaluate((n) => { const p = document.createElement('div'); p.style.width = `var(${n})`; document.body.append(p); const w = p.getBoundingClientRect().width; p.remove(); return w; }, name);
const tokenMs = (page, name) => page.evaluate((n) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)), name);
const tokenRaw = (page, name) => page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).replace(/\s+/g, ''), name);
/** Invariants de CA-35 et de CA-31 sur tous les relevés d'une capture. */
function invariants(label, { frames }, { phone = false } = {}) {
  check(frames.length > 5, `${label} : relevé image par image`, `${frames.length} image(s)`);
  check(frames.every((f) => f.interactive <= 1), `CA-35 ${label} : une seule page interactive à chaque image`, JSON.stringify([...new Set(frames.map((f) => f.interactive))]));
  check(frames.every((f) => f.h1 <= 1), `CA-35 ${label} : un seul h1 hors [inert] / [aria-hidden] à chaque image`, JSON.stringify([...new Set(frames.map((f) => f.h1))]));
  check(frames.every((f) => f.dupIds === 0), `CA-35 ${label} : aucun id en double à chaque image`, `${Math.max(...frames.map((f) => f.dupIds))} doublon(s)`);
  if (phone) check(frames.every((f) => !f.overflow), `CA-31 ${label} : aucun défilement horizontal de la page à chaque image`, `${frames.filter((f) => f.overflow).length} image(s)`);
}
/** Empilement iOS (CA-33 téléphone, CA-1 de 2026-12-mouvement-complements sur ordinateur) : `width` = largeur de la zone qui glisse (l'écran à 360 px, <main> à 1280 px). Avancer : l'entrante part de `width` px, l'ancienne recule de 30 % ; reculer : l'inverse. */
function stackChecks(label, c, sign, width, tokens, { phone = false } = {}) {
  const entering = c.anims.find((a) => !a.copy && a.props.includes('translate')), leaving = c.anims.find((a) => a.copy && a.props.includes('translate'));
  check(!!entering && !!leaving, `${label} : les deux pages s'animent`, JSON.stringify({ entering: !!entering, leaving: !!leaving }));
  if (entering && leaving) {
    const [inFrom, outTo] = sign > 0 ? [width, -0.3 * width] : [-0.3 * width, width];
    check(Math.abs(shift(entering.kf[0].translate, width) - inFrom) <= 1 && shift(entering.kf.at(-1).translate, width) === 0, `${label} : la page entrante part de ${Math.round(inFrom)} px et finit à 0`, JSON.stringify(entering.kf));
    check(Math.abs(shift(leaving.kf.at(-1).translate, width) - outTo) <= 1, `${label} : la page quittée finit à ${Math.round(outTo)} px (page.stack-recede = 30 %)`, JSON.stringify(leaving.kf));
    check(entering.duration === tokens.ms && leaving.duration === tokens.ms, `${label} : durée = page.stack-duration`, `${entering.duration} / ${leaving.duration}`);
    check(entering.easing.replace(/\s+/g, '') === tokens.ease, `${label} : courbe = page.stack-easing`, `${entering.easing} / ${tokens.ease}`);
  }
  check(c.anims.some((a) => a.kf.some((k) => Math.abs(parseFloat(k.opacity) - tokens.dim) < 0.005)), `${label} : un voile atteint l'opacité page.stack-dim (0,12)`, JSON.stringify(c.anims.map((a) => a.kf.map((k) => k.opacity))));
  check(c.anims.length > 0 && c.anims.every((a) => a.props.every((k) => OWNED.includes(k))), `CA-5 ${label} : propriétés animées admises seulement`, JSON.stringify([...new Set(c.anims.flatMap((a) => a.props))]));
  invariants(label, c, { phone });
}
const sees = (capture_) => capture_.frames.some((f) => f.copies > 0);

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

  // CA-32 : sens de chaque cas.
  async sens() {
    const { context, page } = await open();
    const loadAnimations = await page.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('main')).length);
    check(loadAnimations === 0, 'CA-32 lien direct / premier affichage : aucune animation de page', `${loadAnimations} animation(s)`);
    let forward;
    const step = async (label, action, want) => {
      const got = await observe(page, action);
      await settled(page).catch(() => {});
      if (forward === undefined && typeof got === 'number') forward = got; // calibrage : la première navigation est « avancer »
      const dir = typeof got === 'number' ? (got === forward ? 'forward' : 'back') : got;
      check(dir === want, `CA-32 ${label} -> ${want}`, `observé ${dir}`);
    };
    await step('liste -> détail (clic)', () => page.click('#l-42'), 'forward');
    await step('détail -> historique (clic)', () => page.click('#l-hist'), 'forward');
    await step('historique -> rubrique Notifications (lien, adresse moins profonde)', () => page.click('#l-notif'), 'forward');
    await step('retour navigateur vers une page plus profonde (historique)', () => page.goBack(), 'back');
    await step('retour navigateur historique -> détail', () => page.goBack(), 'back');
    await step('avance navigateur détail -> historique', () => page.goForward(), 'forward');
    await step('retour navigateur historique -> détail', () => page.goBack(), 'back');
    await step('retour navigateur détail -> liste', () => page.goBack(), 'back');
    await step('menu, rubrique plus bas (liste -> Notifications)', () => menu(page, '/notifications'), 'forward');
    await step('menu, rubrique plus haut (Notifications -> liste)', () => menu(page, '/requests'), 'back');
    await step('liste -> détail 42', () => page.click('#l-42'), 'forward');
    await step('lien vers la page voisine (détail 42 -> détail 43)', () => page.click('#l-43'), 'forward');
    await step('redirectTo /old-requests -> /requests/42 depuis le détail 43 (lien)', () => page.click('#l-old'), 'forward');
    await step('lien vers la liste', () => page.click('#l-list'), 'forward');
    await step('redirectTo depuis la liste -> détail 42', () => page.click('#l-old'), 'forward');
    check((await state(page)).url === '/requests/42', 'CA-32 redirectTo : URL finale', (await state(page)).url);
    await step('garde qui redirige (UrlTree) /secret -> /notifications depuis le détail (lien)', () => page.click('#l-secret'), 'forward');
    check((await state(page)).url === '/notifications', 'CA-32 garde : URL finale', (await state(page)).url);
    await step('Notifications -> liste (lien)', () => page.click('#l-list'), 'forward');
    await step('liste -> détail avec replaceUrl', () => page.click('#l-42r'), 'forward');
    await step('détail -> historique', () => page.click('#l-hist'), 'forward');
    await step('retour navigateur historique -> détail (entrée remplacée)', () => page.goBack(), 'back');
    await step('avance navigateur détail -> historique après replaceUrl', () => page.goForward(), 'forward');
    await step('historique -> liste (lien, pour ?query)', () => page.click('#l-list'), 'forward');
    await step('?query : même page', () => page.click('#l-query'), 'none');
    check((await page.evaluate(() => document.activeElement?.id)) === 'l-query', 'CA-32 ?query : le focus reste sur le lien cliqué', await page.evaluate(() => document.activeElement?.id));
    await step('fragment : même page', () => page.click('#l-fragment'), 'none');
    check((await page.evaluate(() => document.activeElement?.id)) === 'l-fragment', 'CA-32 fragment : le focus reste sur le lien cliqué', await page.evaluate(() => document.activeElement?.id));
    await step('skipLocationChange', () => page.click('#l-skip'), 'none');
    await step('route `data: { lcPageTransition: false }`', () => page.click('#l-plain'), 'none');
    await context.close();
    const deep = await open('/requests/42/history');
    const loadDeep = await deep.page.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('main')).length);
    check(loadDeep === 0, 'CA-32 lien direct profond : aucune animation de page', `${loadDeep} animation(s)`);
    await deep.context.close();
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
      await page.evaluate(() => { window.__shape = null; const tick = () => { const c = document.querySelector('[inert]'); if (c && !window.__shape) window.__shape = { inert: c.hasAttribute('inert'), hidden: c.closest('[aria-hidden="true"]') !== null, ids: c.querySelectorAll('[id]').length + (c.id ? 1 : 0), names: c.querySelectorAll('[name]').length, audio: [...c.querySelectorAll('audio,video')].map((m) => m.paused), fixed: getComputedStyle(c).position }; if (!window.__shape) requestAnimationFrame(tick); }; tick(); });
      await page.evaluate(() => document.getElementById('l-42').click());
      await page.waitForFunction(() => window.__shape, null, { timeout: 3000 }).catch(() => {});
      return page.evaluate(() => window.__shape);
    })();
    check(copyShape !== null, 'CA-35 une copie de la page quittée est insérée', 'aucun élément [inert] vu');
    check(copyShape?.inert && copyShape?.hidden, 'CA-35 copie : inert et aria-hidden', JSON.stringify(copyShape));
    check(copyShape?.ids === 0 && copyShape?.names === 0, 'CA-35 copie : sans id ni name', JSON.stringify(copyShape));
    check(copyShape?.audio.length === 1 && copyShape.audio.every(Boolean), 'CA-35 copie : médias en pause', JSON.stringify(copyShape));
    check(copyShape?.fixed === 'fixed', 'CA-35 copie : position fixed', JSON.stringify(copyShape));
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

  // CA-33 (ordinateur) + CA-5 + CA-1 de 2026-12-mouvement-complements : même niveau = fondu décalé inchangé ; profondeur = empilement dans <main>.
  async bureau() {
    const { context, page } = await open('/requests', { viewport: { width: 1280, height: 700 } });
    const tokens = { exitMs: await tokenMs(page, '--lc-page-exit-duration'), enterMs: await tokenMs(page, '--lc-page-enter-duration'), exitPx: await tokenPx(page, '--lc-page-exit-offset'), enterPx: await tokenPx(page, '--lc-page-enter-offset'), ease: await tokenRaw(page, '--lc-page-enter-easing') };
    check(tokens.exitMs === 190 && tokens.enterMs === 700 && tokens.exitPx === 16 && tokens.enterPx === 26, 'CA-33 tokens page.* aux valeurs de §5.4.3 (190 ms / 700 ms / 16 px / 26 px)', JSON.stringify(tokens));
    // Par le menu (liste <-> Notifications) : de côté, contenu seul qui bouge.
    for (const [label, action, sign] of [['menu, rubrique plus bas (liste -> Notifications)', () => menu(page, '/notifications'), 1], ['menu, rubrique plus haut (Notifications -> liste)', () => menu(page, '/requests'), -1]]) {
      const c = await capture(page, action);
      const exit = c.anims.find((a) => a.copy), enter = c.anims.find((a) => !a.copy && a.props.includes('translate'));
      check(!!exit && !!enter, `CA-33 ordinateur ${label} : la page quittée (copie) et la page entrante s'animent`, JSON.stringify({ exit: !!exit, enter: !!enter }));
      if (!exit || !enter) continue;
      check(exit.props.every((k) => ['opacity', 'translate'].includes(k)) && exit.props.includes('opacity'), `CA-33 ${label} : sortie en fondu + translate individuel`, exit.props.join());
      check(exit.duration === tokens.exitMs && enter.duration === tokens.enterMs, `CA-33 ${label} : durées = tokens page.exit-duration / page.enter-duration`, `${exit.duration} / ${enter.duration}`);
      check(shift(exit.kf.at(-1).translate, 1280) === -sign * tokens.exitPx, `CA-33 ${label} : la sortie finit à ${-sign * tokens.exitPx} px (page.exit-offset, dans le sens)`, JSON.stringify(exit.kf));
      check(shift(enter.kf[0].translate, 1280) === sign * tokens.enterPx && shift(enter.kf.at(-1).translate, 1280) === 0, `CA-33 ${label} : l'entrée part de ${sign * tokens.enterPx} px et finit à 0 (page.enter-offset)`, JSON.stringify(enter.kf));
      check(enter.easing.replace(/\s+/g, '') === tokens.ease, 'CA-33 entrée : courbe = page.enter-easing', `${enter.easing} / ${tokens.ease}`);
      const moving = c.frames.filter((f) => f.copies > 0);
      check(moving.length > 5 && moving.every((f) => f.header === c.frames[0].header && f.nav === c.frames[0].nav), `CA-33 ${label} : en-tête et barre latérale immobiles à chaque image`, JSON.stringify([...new Set(moving.map((f) => `${f.header}|${f.nav}`))].slice(0, 3)));
      check(c.anims.length > 0 && c.anims.every((a) => a.props.every((k) => OWNED.includes(k))), `CA-5 ${label} : propriétés animées admises seulement`, JSON.stringify([...new Set(c.anims.flatMap((a) => a.props))]));
      invariants(`ordinateur ${label}`, c);
    }
    // Aux tokens : un thème qui change les durées est suivi (aucune valeur en dur).
    await page.addStyleTag({ content: ':root { --lc-page-exit-duration: 410ms; --lc-page-enter-duration: 930ms; }' });
    const themed = await capture(page, () => menu(page, '/notifications'));
    check(themed.anims.some((a) => a.copy && a.duration === 410) && themed.anims.some((a) => !a.copy && a.duration === 930), 'CA-33 thème : les durées suivent les tokens page.exit-duration (410 ms) et page.enter-duration (930 ms)', JSON.stringify(themed.anims.map((a) => [a.copy, a.duration])));
    await context.close();
    await depth();
  },

  // CA-33 (téléphone, < 768 px) + CA-31 + CA-5 : empilement aux tokens `page.stack-*` dans les deux sens.
  async telephone() {
    const { context, page } = await open('/requests', { viewport: { width: 360, height: 700 } });
    const tokens = { ms: await tokenMs(page, '--lc-page-stack-duration'), ease: await tokenRaw(page, '--lc-page-stack-easing'), dim: await tokenMs(page, '--lc-page-stack-dim'), };
    check(tokens.ms === 500 && tokens.dim === 0.12 && /^cubic-bezier/.test(tokens.ease), 'CA-33 tokens page.stack-* aux valeurs de §5.4.3 (500 ms, voile 0,12, courbe stack)', JSON.stringify(tokens));
    for (const [label, action, sign] of [['avancer (liste -> détail)', () => page.click('#l-42'), 1], ['reculer (retour du navigateur)', () => page.goBack(), -1]]) {
      stackChecks(`CA-33 téléphone ${label}`, await capture(page, action), sign, 360, tokens, { phone: true });
    }
    const themed = await (async () => { await page.addStyleTag({ content: ':root { --lc-page-stack-duration: 830ms; }' }); return capture(page, () => page.click('#l-42')); })();
    check(themed.anims.some((a) => a.duration === 830), 'CA-33 thème : la durée suit le token page.stack-duration (830 ms)', JSON.stringify(themed.anims.map((a) => a.duration)));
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
    for (const [label, link] of [['avancer', '#l-42'], ['reculer', '#l-list']]) {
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

  // CT-CA-3 (spec 2026-12-cadre-telephone, K3, amendée par 2027-01-sens-des-pages-et-arrivee) : sur téléphone, le menu change de page par un fondu (opacité seule), un lien par l'empilement ;
  // partout, la cascade de la page entrante attend que la page soit presque en place. Le lien #l-cascade ouvre /cascade (niveau 1, comme /requests et /notifications).
  async fondu() {
    const cascade = (page) => page.evaluate(() => new Promise((resolve) => {
      const t0 = performance.now();
      const fadeMs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lc-page-exit-duration')); // fondu court = durée de sortie de page
      const out = { fadeMs, minDelay: Infinity, minSplit: Infinity, minGauge: Infinity, count: 0, startedBefore: false, startedAfter: false };
      const tick = () => {
        const now = performance.now() - t0;
        for (const a of document.getAnimations().filter((x) => x.animationName === 'lc-reveal-in')) {
          const delay = a.effect.getComputedTiming().delay;
          out.count += 1;
          out.minDelay = Math.min(out.minDelay, delay);
          if (a.currentTime > delay + 16) { if (now < fadeMs - 100) out.startedBefore = true; else out.startedAfter = true; }
        }
        for (const a of document.getAnimations().filter((x) => x.animationName === 'lc-split-char-in')) out.minSplit = Math.min(out.minSplit, a.effect.getComputedTiming().delay);
        for (const a of document.getAnimations().filter((x) => x.transitionProperty === 'scale' && x.effect?.target?.classList.contains('qa-gauge'))) out.minGauge = Math.min(out.minGauge, a.effect.getComputedTiming().delay);
        if (now < fadeMs + 600) requestAnimationFrame(tick); else resolve(out);
      };
      document.querySelector('main #l-cascade')?.click();
      tick();
    }));
    {
      const { context, page } = await open('/requests', { viewport: { width: 390, height: 844 } });
      const c = await capture(page, () => menu(page, '/notifications'));
      check(c.anims.length > 0 && c.anims.every((a) => a.props.length === 1 && a.props[0] === 'opacity'), 'CT-CA-3 390 px, menu : les animations de page ne portent que opacity', JSON.stringify(c.anims.map((a) => a.props)));
      const r = await cascade(page);
      check(r.count > 0 && r.minDelay >= r.fadeMs, 'CT-CA-3 390 px : la cascade attend que la page soit presque en place', JSON.stringify(r));
      check(r.minSplit >= r.fadeMs && r.minSplit !== Infinity, 'CT-CA-3 390 px : le titre lettre par lettre attend aussi', JSON.stringify(r));
      check(r.minGauge >= r.fadeMs && r.minGauge !== Infinity, 'CT-CA-3 390 px : la jauge (lcFill) attend aussi', JSON.stringify(r));
      check(!r.startedBefore && r.startedAfter, 'CT-CA-3 390 px : la cascade ne démarre pas avec la page, elle a démarré ensuite', JSON.stringify(r));
      await settled(page);
      const left = await page.evaluate(() => document.querySelector('main')?.style.getPropertyValue('--lc-page-fade-delay'));
      check(!left, 'CT-CA-3 390 px : le délai de fondu est retiré de <main> après la cascade', JSON.stringify(left));
      await page.goBack();
      await settled(page);
      await page.click('#l-list');
      await settled(page);
      const deeper = await capture(page, () => page.click('#l-42'));
      check(deeper.anims.some((a) => a.props.includes('translate')), 'CT-CA-3 390 px, lien : l\'empilement (translate) est conservé', JSON.stringify(deeper.anims.map((a) => a.props)));
      await context.close();
    }
    {
      const { context, page } = await open('/requests', { viewport: { width: 1280, height: 700 } });
      await page.click('#l-notif');
      await settled(page);
      const r = await cascade(page);
      check(r.minGauge >= r.fadeMs && r.minGauge !== Infinity, 'CT-CA-3 1280 px : la jauge attend que la page soit presque en place', JSON.stringify(r));
      check(r.minSplit >= r.fadeMs && r.minSplit !== Infinity, 'CT-CA-3 1280 px : le titre lettre par lettre attend aussi', JSON.stringify(r));
      check(r.count > 0 && r.minDelay >= r.fadeMs, 'CT-CA-3 1280 px : la cascade aussi', JSON.stringify(r));
      await context.close();
    }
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

  // MVT-07 : une tuile marquée devient sa page, et la page redevient sa tuile (docs/mouvement-2026-12-31/SUITE.md, 5 bis).
  async tuile() {
    for (const [name, viewport] of [['1100 px', { width: 1100, height: 700 }], ['390 px', { width: 390, height: 780 }]]) {
      const start = (options) => open('/toto', { viewport, ...options });
      /** Joue `action`, fige la transition et relève ce qui voyage ; puis la laisse finir. */
      const go = async (page, action) => {
        await page.evaluate(() => { window.__shot = null; const watch = () => { const running = document.getAnimations().filter((a) => a.effect?.target?.closest?.('main') && a.effect.getComputedTiming().duration > 100); if (running.length) window.__shot = (() => {
          for (const a of running) { a.pause(); a.currentTime = 0; }
          const shell = [...document.querySelectorAll('[data-lc-page-veil]')], round = (r) => [r.left, r.top, r.width, r.height].map(Math.round), box = (e) => round(e.getBoundingClientRect());
          const flying = shell.find((e) => e.textContent), veil = document.querySelector('[data-lc-page-veil] > *');
          const ink = (e) => { const r = document.createRange(); r.selectNodeContents(e); return round(r.getBoundingClientRect()); };
          const first = veil && box(veil); const name = flying && { text: flying.textContent, ink: ink(flying) };
          for (const a of running) a.currentTime = 1e6;
          const last = veil && box(veil); const nameEnd = flying && ink(flying);
          const moved = running.filter((a) => a.effect.getKeyframes().some((k) => k.translate !== undefined && k.translate !== 'none')).length;
          for (const a of running) { a.currentTime = 0; a.play(); }
          return { first, last, name, nameEnd, moved };
        })(); else requestAnimationFrame(watch); }; requestAnimationFrame(watch); });
        await action();
        const shot = await page.waitForFunction(() => window.__shot, null, { timeout: 4000 }).then((h) => h.jsonValue());
        await settled(page);
        const end = await page.evaluate(() => ({ path: location.pathname, decor: document.querySelectorAll('[data-lc-page-veil], [data-lc-page-copy]').length, faded: [...document.querySelectorAll('main *')].filter((e) => e.style?.opacity).length, h1: getComputedStyle(document.querySelector('main h1')).opacity, letters: document.querySelector('main h1').getAnimations({ subtree: true }).length, focus: document.activeElement?.id || document.activeElement?.tagName, scroll: Math.round(scrollY) }));
        check(end.decor === 0 && end.faded === 0 && end.h1 === '1', `MVT-07 ${name} ${end.path} : rien de la transition ne reste`, JSON.stringify(end));
        return { ...shot, end };
      };
      const rect = (page, selector) => page.locator(selector).evaluate((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); });
      const ink = (page, selector) => page.locator(selector).evaluate((e) => { const r = document.createRange(), words = e.querySelectorAll('.lc-split-char'); if (words.length) { r.setStartBefore(words[0]); r.setEndAfter(words[words.length - 1]); } else r.selectNodeContents(e); const b = r.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(Math.round); });
      // Le nom volant et le titre découpé n'ont pas la même hauteur de boîte : bord de départ et milieu de la ligne.
      const over = (a, b) => !!a && !!b && Math.abs(a[0] - b[0]) <= 2 && Math.abs(a[1] + a[3] / 2 - b[1] - b[3] / 2) <= 2;
      const close = (a, b) => !!a && !!b && a.every((v, i) => Math.abs(v - b[i]) <= 2);

      // Le nom de la tuile est le titre de la page : il voyage ; le retour fait le chemin inverse.
      let { context, page, errors } = await start();
      let tile = await rect(page, '#t-carnet');
      const label = await ink(page, '#t-carnet [data-lc-page-name]');
      let r = await go(page, () => page.click('#t-carnet a'));
      const heading = await ink(page, '.qa-page h1');
      check(over(r.name?.ink, label) && over(r.nameEnd, heading), `MVT-07 ${name} : le nom part de sa place sur la tuile et arrive sur les lettres du titre`, JSON.stringify([label, heading, r]));
      check(r.end.path === '/toto/carnet' && close(r.first, tile) && r.last[2] > tile[2] * 1.5, `MVT-07 ${name} : la page part du rectangle de la tuile touchée`, JSON.stringify([tile, r]));
      check(r.name?.text === 'Carnet' && r.moved === 0, `MVT-07 ${name} : le nom rejoint le titre, sans empilement`, JSON.stringify(r));
      check(r.end.letters === 0 && r.end.focus === 'H1', `MVT-07 ${name} : le titre arrivé ne se rejoue pas lettre par lettre, et a le focus`, JSON.stringify(r.end));
      r = await go(page, () => page.click('#own-back'));
      check(r.end.path === '/toto' && close(r.last, tile) && r.name?.text === 'Carnet', `MVT-07 ${name} : le bouton de retour de la page la ramène dans sa tuile`, JSON.stringify([tile, r]));
      check(over(r.name?.ink, heading) && over(r.nameEnd, label), `MVT-07 ${name} : le nom fait le chemin inverse`, JSON.stringify([label, heading, r]));
      check(r.end.focus === 'A', `MVT-07 ${name} : le lien de la tuile retrouve le focus`, r.end.focus);

      // Essai « Toto / Tata » : le lien est la tuile touchée, jamais le nom.
      tile = await rect(page, '#t-toto');
      r = await go(page, () => page.click('#t-toto'));
      check(r.end.path === '/tata' && close(r.first, tile) && r.name === undefined, `MVT-07 ${name} Toto / Tata : la carte s'agrandit, aucun nom ne voyage`, JSON.stringify([tile, r]));
      // Essai « bouton de retour à soi » : retour, puis simple lien, entre deux pages de même niveau.
      r = await go(page, () => page.click('#own-back'));
      check(r.end.path === '/toto' && close(r.last, tile), `MVT-07 ${name} retour à soi : LcPageNav.back() joue l'inverse, au même niveau`, JSON.stringify([tile, r]));
      await go(page, () => page.click('#t-toto'));
      r = await go(page, () => page.click('#r-toto'));
      check(r.end.path === '/toto' && !r.first && r.moved > 0, `MVT-07 ${name} : un simple lien vers la page des tuiles avance, comme tout lien`, JSON.stringify([tile, r]));
      await go(page, () => page.click('#t-toto'));
      r = await go(page, () => page.click('#r-notif'));
      check(r.end.path === '/notifications' && !r.first, `MVT-07 ${name} : un lien qui mène ailleurs garde la transition habituelle`, JSON.stringify(r));
      // Une sous-page entre-temps : revenir à la page ne lui fait pas oublier sa tuile.
      await page.goto(`${base}/toto`); await page.waitForSelector('.qa-tiles'); await settled(page);
      await go(page, () => page.click('#t-carnet a'));
      await go(page, () => page.click('#r-lot'));
      await go(page, () => page.click('#own-back'));
      r = await go(page, () => page.click('#own-back'));
      check(r.end.path === '/toto' && !!r.first && r.name?.text === 'Carnet', `MVT-07 ${name} : après une sous-page, la page redevient encore sa tuile`, JSON.stringify(r));
      // Deux tuiles vers la même page : elle rentre dans celle qui a été touchée. 
      tile = await rect(page, '#t-carnet-2');
      await go(page, () => page.click('#t-carnet-2'));
      r = await go(page, () => page.click('#own-back'));
      check(close(r.last, tile), `MVT-07 ${name} : deux tuiles vers la même page, retour dans celle qui a été touchée`, JSON.stringify([tile, r]));
      // Deux navigations coup sur coup : ni le nom ni le titre ne restent cachés.
      await page.evaluate(async () => { const wait = (ms) => new Promise((f) => setTimeout(f, ms)); document.querySelector('#t-carnet a').click(); await wait(80); document.querySelector('#own-back').click(); await wait(80); document.querySelector('#t-carnet a').click(); await wait(80); document.querySelector('#own-back').click(); await wait(900); });
      await settled(page);
      const left = await page.evaluate(() => ({ decor: document.querySelectorAll('[data-lc-page-veil], [data-lc-page-copy]').length, faded: [...document.querySelectorAll('main *')].filter((e) => e.style?.opacity).length }));
      check(left.decor === 0 && left.faded === 0, `MVT-07 ${name} : en rafale, rien ne reste caché ni posé`, JSON.stringify(left));
      check(errors.length === 0, `MVT-07 ${name} : sans erreur de page`, errors.join(' ; '));
      await context.close();

      // Une tuile en bas de page : le navigateur revient à son défilement, la page rejoint la tuile là où elle est. Par un lien, la page repart en haut : tuile hors de l'écran, transition habituelle.
      ({ context, page } = await start());
      await page.locator('#t-bas').scrollIntoViewIfNeeded();
      tile = await rect(page, '#t-bas');
      await go(page, () => page.click('#t-bas'));
      r = await go(page, () => page.goBack());
      check(close(r.last, tile) && r.end.scroll > 200, `MVT-07 ${name} : retour du navigateur vers une tuile en bas de page`, JSON.stringify([tile, r]));
      await go(page, () => page.click('#t-bas'));
      r = await go(page, () => page.click('#r-toto'));
      check(r.end.path === '/toto' && !r.first, `MVT-07 ${name} : tuile hors de l'écran, transition habituelle`, JSON.stringify(r));
      r = await go(page, () => page.click('#t-plain'));
      check(r.end.path === '/toto/simple' && !r.first, `MVT-07 ${name} : une carte non marquée garde la transition habituelle`, JSON.stringify(r));
      await context.close();

      // Une tuile dans un tiroir, hors de `<main>` : il se ferme pendant que la page part de la place que la tuile avait au clic. La page quittée n'a pas cette tuile : retour habituel.
      ({ context, page, errors } = await start());
      const tray = async () => { await page.click('#tray'); await page.waitForSelector('#t-tray'); await settled(page); };
      await tray();
      tile = await rect(page, '#t-tray');
      const inTray = await ink(page, '#t-tray [data-lc-page-name]');
      await page.evaluate(() => { const name = document.querySelector('#t-tray [data-lc-page-name]'); window.__hidden = false; const look = () => { if (getComputedStyle(name).opacity === '0') window.__hidden = true; if (name.isConnected) requestAnimationFrame(look); }; look(); });
      r = await go(page, () => page.click('#t-tray'));
      check(r.end.path === '/toto/carnet' && close(r.first, tile) && r.last[2] > tile[2], `MVT-07 ${name} tiroir : la page part du rectangle de la tuile touchée`, JSON.stringify([tile, r]));
      check(over(r.name?.ink, inTray) && over(r.nameEnd, await ink(page, '.qa-page h1')) && await page.evaluate(() => window.__hidden), `MVT-07 ${name} tiroir : le nom va de la tuile au titre, sans double`, JSON.stringify([inTray, r]));
      check(r.end.focus === 'H1' && await page.locator('#t-tray').count() === 0, `MVT-07 ${name} tiroir : il est fermé, le titre a le focus`, JSON.stringify(r.end));
      r = await go(page, () => page.click('#own-back'));
      check(r.end.path === '/toto' && !r.first, `MVT-07 ${name} tiroir : au retour, la transition habituelle`, JSON.stringify(r));
      // Une tuile touchée sans que rien ne s'ouvre (le garde refuse, le clic n'atteint pas `routerLink`, clic modifié), tiroir fermé, puis la même page autrement : la tuile disparue ne sert pas.
      const refused = () => page.evaluate(() => document.body.classList.add('qa-refuse'));
      const stopped = () => page.evaluate(() => document.querySelector('#t-tray-notif').addEventListener('click', (event) => { event.preventDefault(); event.stopImmediatePropagation(); }, { capture: true }));
      const byMenu = () => page.evaluate(() => [...document.querySelectorAll('a[href="/notifications"]')].find((a) => !a.closest('main')).click());
      // Le bouton est sorti de la page : un clic dans `<main>` ferait déjà oublier la tuile.
      const byCode = () => page.evaluate(() => { const go = document.querySelector('#go-notif'); document.body.append(go); go.click(); });
      for (const [label, before, options, act] of [['refusée, puis un lien du menu', stopped, {}, byMenu], ['refusée par le garde, puis une navigation sans lien', refused, {}, byCode], ['dans un autre onglet, puis une navigation sans lien', () => {}, { modifiers: ['Control'] }, byCode]]) {
        await page.goto(`${base}/toto`); await page.waitForSelector('.qa-tiles'); await settled(page);
        await tray();
        await before();
        await page.click('#t-tray-notif', options);
        await page.keyboard.press('Escape');
        await page.waitForSelector('#t-tray', { state: 'detached' });
        await page.evaluate(() => document.body.classList.remove('qa-refuse'));
        check(new URL(page.url()).pathname === '/toto', `MVT-07 ${name} tiroir : navigation ${label} : on est resté`, page.url());
        r = await go(page, act);
        check(r.end.path === '/notifications' && !r.first, `MVT-07 ${name} tiroir : navigation ${label} vers la même page : transition habituelle`, JSON.stringify(r));
      }
      // Ouvert depuis un bouton de l'en-tête, qui reste à l'écran : le titre a quand même le focus à la fin.
      await page.goto(`${base}/toto`); await page.waitForSelector('.qa-tiles'); await settled(page);
      await page.evaluate(() => { [...document.querySelectorAll('.lc-shell__header button')].find((b) => b.checkVisibility()).focus(); window.__from = document.activeElement.tagName; document.querySelector('#tray').click(); });
      await page.waitForSelector('#t-tray'); await settled(page);
      r = await go(page, () => page.click('#t-tray'));
      check(await page.evaluate(() => window.__from) === 'BUTTON' && r.end.focus === 'H1', `MVT-07 ${name} tiroir : ouvert depuis l'en-tête, le titre a le focus, pas le bouton`, JSON.stringify(r.end));
      // L'application donne elle-même le focus dans la page, à la fermeture : elle le garde.
      await page.goto(`${base}/toto`); await page.waitForSelector('.qa-tiles'); await settled(page);
      await tray();
      await page.evaluate(() => { const close = HTMLDialogElement.prototype.close; HTMLDialogElement.prototype.close = function () { close.call(this); document.querySelector('#own-back').focus(); }; });
      r = await go(page, () => page.click('#t-tray'));
      check(r.end.focus === (viewport.width < 768 ? 'own-back' : 'H1'), `MVT-07 ${name} tiroir : le focus pris dans la page à la fermeture y reste`, JSON.stringify(r.end));
      check(errors.length === 0, `MVT-07 ${name} tiroir : sans erreur de page`, errors.join(' ; '));
      await context.close();

      ({ context, page } = await start({ reducedMotion: 'reduce' }));
      r = await go(page, () => page.click('#t-carnet a'));
      check(!r.first && r.name === undefined && r.moved === 0, `MVT-07 ${name} mouvement réduit : un fondu, rien ne grandit (n° 43)`, JSON.stringify(r));
      await context.close();
    }
  },
  // Spec 2027-01-sens-des-pages-et-arrivee, CA-1, CA-3, CA-5 : d'une sous-page à une autre rubrique par un lien, on avance, et le retour mène à la page quittée ; par le menu, on passe de côté.
  async sensDuGeste() {
    for (const [name, viewport] of [['1280 px', { width: 1280, height: 700 }], ['390 px', { width: 390, height: 780 }]]) {
      const { context, page, errors } = await open('/requests', { viewport });
      await settled(page);
      await page.click('#l-42'); await settled(page);
      /** Comment la page entrante arrive : `empile 1` (par-dessus), `empile -1` (découverte), `côté ±1`, `fondu`. */
      const how = async (action) => {
        const c = await capture(page, action);
        const enter = c.anims.find((a) => !a.copy && a.props.includes('translate'));
        const from = enter ? shift(enter.kf[0].translate, viewport.width) : 0;
        return !enter ? 'fondu' : `${Math.abs(from) < 60 ? 'côté' : 'empile'} ${Math.sign(from)}`;
      };
      const label = () => page.evaluate(() => [...document.querySelectorAll('.lc-shell__back, .lc-shell__bar-back')].find((b) => b.checkVisibility())?.getAttribute('aria-label') ?? null);
      const path = () => page.evaluate(() => location.pathname);
      let seen = await how(() => page.click('#l-notif'));
      check(seen === 'empile 1', `CA-1 ${name} : d'une demande à une autre rubrique par un lien, on avance`, seen);
      // Le cadre ne montre son retour qu'au téléphone ; sur ordinateur, celui du navigateur.
      const phone = viewport.width < 768;
      check(!phone || await label() === 'Retour à Demande n° 42', `CA-5 ${name} : le retour montré nomme la page quittée, pas la rubrique`, `${await label()}`);
      seen = await how(() => (phone ? page.click('.lc-shell__back') : page.goBack()));
      check(seen === 'empile -1' && await path() === '/requests/42', `CA-2, CA-5 ${name} : ce retour recule et mène à la page quittée`, `${seen} ${await path()}`);
      seen = await how(() => menu(page, '/notifications'));
      check(seen === (phone ? 'fondu' : 'côté 1') && await label() === null, `CA-3 ${name} : par le menu, la même page arrive de côté (fondu au téléphone), sans retour`, `${seen} ${await label()}`);
      seen = await how(() => page.click('#l-42'));
      check(seen === 'empile 1', `CA-1 ${name} : l'inverse, d'une rubrique à une demande, avance aussi`, seen);
      seen = await how(() => page.goBack());
      check(seen === 'empile -1' && await path() === '/notifications', `CA-2 ${name} : le retour du navigateur recule`, `${seen} ${await path()}`);
      seen = await how(() => page.goBack());
      check(seen === (phone ? 'fondu' : 'côté -1') && await path() === '/requests/42', `CA-3 ${name} : revenir d'un changement de rubrique le refait à l'envers`, `${seen} ${await path()}`);
      check(errors.length === 0, `CA-1 ${name} : sans erreur de page`, errors.join(' ; '));
      await context.close();
    }
  },
  // Même spec, CA-6 à CA-10 : le contenu entre en cascade à chaque arrivée, quand la page est presque en place ; au retour, rien ne rejoue.
  async arrivee() {
    for (const [name, viewport] of [['1100 px', { width: 1100, height: 700 }], ['390 px', { width: 390, height: 780 }]]) {
      const { context, page, errors } = await open('/requests', { viewport });
      await settled(page);
      /** Joue `action` et relève pendant 1,8 s les entrées de cartes (départ, pas, retard) et ce qu'il reste de chemin à la page quand la première part. */
      const arrive = async (action, ms = 1800) => {
        await page.evaluate((ms) => { window.__arrival = null; const seen = new Map(), t0 = performance.now(); let left = null; const tick = () => {
          const cards = document.getAnimations().filter((a) => a.animationName === 'lc-reveal-in' && a.effect.target.classList.contains('qa-arrival') && !a.effect.target.closest('[inert]'));
          for (const a of cards) if (!seen.has(a)) { const { delay, duration } = a.effect.getComputedTiming(); seen.set(a, { n: parseInt(a.effect.target.textContent), at: performance.now() - t0, delay, duration }); }
          if (left === null && cards.some((a) => a.currentTime > a.effect.getComputedTiming().delay)) {
            const move = document.getAnimations().filter((a) => a.effect.target.closest('main') && !a.effect.target.closest('[data-lc-page-copy]') && !a.animationName && !a.transitionProperty && a.effect.getKeyframes().some((k) => (k.translate ?? k.transform ?? 'none') !== 'none'));
            left = move.length ? Math.max(...move.map((a) => 1 - a.effect.getComputedTiming().progress)) : 0;
          }
          if (performance.now() - t0 < ms) requestAnimationFrame(tick); else window.__arrival = { cards: [...seen.values()], left, scroll: Math.round(scrollY), shown: document.querySelectorAll('main .qa-page:not([inert] *) .qa-arrival').length };
        }; requestAnimationFrame(tick); }, ms);
        await action();
        return page.waitForFunction(() => window.__arrival, null, { timeout: ms + 4000 }).then((h) => h.jsonValue());
      };
      const pace = await tokenMs(page, '--lc-sys-motion-stagger-cards');
      const cascade = (label, r) => {
        const first = r.cards.filter((c) => c.n <= 6), steps = first.slice(1).map((c, i) => Math.round(c.delay - first[i].delay));
        check(first.length === 6 && steps.every((s) => s === pace), `CA-6 ${name} ${label} : les six cartes entrent l'une après l'autre, au pas du jeton (${pace} ms)`, JSON.stringify([steps, r]));
        check(r.left !== null && r.left <= 0.15, `CA-7 ${name} ${label} : la première carte part quand la page est presque en place`, `reste ${r.left}`);
        const late = r.cards.filter((c) => c.n === 7);
        check(r.cards.length === 7 && late.length === 1 && late[0].at > 400, `CA-8 ${name} ${label} : la carte arrivée avec la réponse entre seule, les autres ne rejouent pas`, JSON.stringify(r.cards));
      };
      cascade('lien', await arrive(() => page.click('#l-arrival')));
      await settled(page);
      // Retour à la page défilée, dont le contenu n'arrive qu'après une réponse.
      await page.evaluate(() => scrollTo(0, 900)); await page.waitForTimeout(150);
      const from = await page.evaluate(() => Math.round(scrollY));
      await page.evaluate(() => document.querySelector('#a-bas').click()); await settled(page);
      let r = await arrive(() => page.goBack());
      check(r.shown === 7 && r.cards.every((c) => c.n === 7 && c.duration === 200 && c.delay === 0), `CA-9 ${name} retour : les cartes sont là, rien ne rejoue ; la réponse arrive en fondu`, JSON.stringify(r));
      check(from > 400 && Math.abs(r.scroll - from) <= 1, `CA-9 ${name} retour : la page retrouve son défilement, même si son contenu arrive après`, `${from} -> ${r.scroll}`);
      check(await page.evaluate(() => document.querySelector('main').getAttribute('data-lc-page-entry')) === 'fade', `CA-9 ${name} retour : la jauge et le titre ne rejouent pas`);
      // Retour qui nomme sa page (le bouton mène à la liste, pas à la demande voisine) : le défilement aussi.
      if (viewport.width < 768) {
        await menu(page, '/requests'); await settled(page);
        await page.evaluate(() => scrollTo(0, 700)); await page.waitForTimeout(100);
        for (const link of ['#l-42', '#l-43']) { await page.evaluate((l) => document.querySelector(`main ${l}`).click(), link); await settled(page); }
        await page.click('.lc-shell__back'); await settled(page);
        const at = await page.evaluate(() => [location.pathname, Math.round(scrollY)]);
        check(at[0] === '/requests' && Math.abs(at[1] - 700) <= 1, `CA-9 ${name} retour vers la page parente : la liste retrouve son défilement`, at.join(' '));
        await page.evaluate(() => { scrollTo(0, 200); document.querySelector('main #l-query').click(); }); await page.waitForTimeout(300);
        const after = await page.evaluate(() => Math.round(scrollY));
        check(after !== 700, `CA-9 ${name} : ce défilement ne sert qu'à ce retour, pas au filtre suivant`, `${after}`);
      }
      await menu(page, '/notifications'); await settled(page);
      await menu(page, '/requests'); await settled(page);
      cascade('deuxième visite', await arrive(() => page.click('#l-arrival')));
      // Toucher pendant la cascade.
      await menu(page, '/requests'); await settled(page);
      await page.click('#l-arrival');
      await page.waitForFunction(() => document.getAnimations().some((a) => a.animationName === 'lc-reveal-in' && a.effect.target.querySelector?.('#a-tata')));
      const point = await page.evaluate(() => { const b = document.querySelector('#a-tata').getBoundingClientRect(); return document.getAnimations().some((a) => a.animationName === 'lc-reveal-in') && [b.x + b.width / 2, b.y + b.height / 2]; });
      await page.waitForTimeout(260); // la page est en place, la cascade joue encore
      const playing = await page.evaluate(() => document.getAnimations().filter((a) => a.animationName === 'lc-reveal-in').length);
      await page.mouse.click(...await page.evaluate(() => { const b = document.querySelector('#a-tata').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }));
      check(!!point && playing > 0 && await page.waitForURL('**/tata', { timeout: 1000 }).then(() => true, () => false), `CA-10 ${name} : un toucher pendant la cascade ouvre tout de suite`, `${playing} entrée(s) en cours`);
      // Une carte devient sa page : son contenu entre en cascade dedans.
      await page.goto(`${base}/toto`); await page.waitForSelector('.qa-tiles'); await settled(page);
      cascade('tuile', await arrive(() => page.click('#t-arrival')));
      // La page qui part est une image arrêtée : titre et jauge en place. Dépilée, elle cache la page qu'elle découvre.
      const leaving = (action) => page.evaluate((action) => new Promise((resolve) => {
        action === 'back' ? history.back() : [...document.querySelectorAll('a[href="/requests"]')].find((a) => !a.closest('main')).click();
        const out = [], t0 = performance.now(), tick = () => {
          const copy = document.querySelector('[data-lc-page-copy]'), letter = copy?.querySelector('.lc-split-char'), gauge = copy?.querySelector('.qa-gauge');
          if (copy) out.push([letter ? Math.round(letter.getBoundingClientRect().top - letter.parentElement.getBoundingClientRect().top) : 0, gauge ? Math.round(gauge.getBoundingClientRect().width) : 1, getComputedStyle(copy.firstElementChild).backgroundColor]);
          if (performance.now() - t0 < 400) requestAnimationFrame(tick); else resolve(out);
        };
        tick();
      }), action);
      await page.goto(`${base}/cascade`); await page.waitForSelector('.qa-cascade'); await settled(page);
      let gone = await leaving('menu');
      check(gone.length > 3 && gone.every(([letter, gauge]) => letter === 0 && gauge > 50), `CA-11 ${name} : la page qui part garde son titre et sa jauge`, JSON.stringify(gone.slice(0, 3)));
      await settled(page); await page.click('#l-42'); await page.waitForURL('**/requests/42'); await page.waitForFunction(() => !document.querySelector('[data-lc-page-copy]') && document.querySelector('main h1').textContent.includes('42')); await settled(page);
      gone = await leaving('back');
      check(gone.length > 3 && gone.every(([, , color]) => color !== 'rgba(0, 0, 0, 0)'), `CA-11 ${name} : au retour, la page qui part n'est pas transparente`, JSON.stringify(gone.slice(0, 2)));
      await settled(page);
      check(errors.length === 0, `CA-6 ${name} : sans erreur de page`, errors.join(' ; '));
      await context.close();
      const calmPage = await open('/requests', { viewport, reducedMotion: 'reduce' });
      await calmPage.page.click('#l-arrival');
      await calmPage.page.waitForSelector('.qa-arrival');
      const moving = await calmPage.page.evaluate(() => document.getAnimations().filter((a) => Number.isFinite(a.effect.getComputedTiming().endTime) && a.effect.getKeyframes().some((k) => [k.translate, k.scale, k.transform].some((v) => v && v !== 'none' && v !== '1'))).length);
      check(moving === 0, `CA-10 ${name} mouvement réduit : rien ne se déplace`, `${moving}`);
      await calmPage.context.close();
    }
  },
  // `pageEntry="once"` : l'entrée complète une fois par onglet, puis un fondu de 200 ms.
  async entree() {
    /** Ce qui joue dans `main` dans les 1,5 s qui suivent `action` : nom ou « waapi », durée, départ. */
    const seen = async (page, action) => {
      await action();
      return page.evaluate(() => new Promise((resolve) => {
        const all = new Set(), end = performance.now() + 600;
        const tick = () => {
          for (const a of document.getAnimations()) {
            const target = a.effect?.target; if (!target?.closest?.('main') || target.closest('[inert]')) continue;
            const { duration, delay } = a.effect.getComputedTiming(), k = a.effect.getKeyframes()[0] ?? {}, moves = [k.translate, k.scale, k.rotate, k.transform].some((v) => v && !['none', '1', '0px', '0px 0px', '0deg'].includes(v));
            all.add(`${a.animationName ?? a.transitionProperty ?? 'waapi'} ${duration} ${delay} ${moves ? 'bouge' : 'fondu'}`);
          }
          if (performance.now() < end) requestAnimationFrame(tick); else resolve([...all]);
        };
        tick();
      }));
    };
    for (const once of [true, false]) {
      const context = await browser.newContext({ viewport: { width: 1100, height: 700 }, reducedMotion: 'no-preference' });
      await context.addInitScript((once) => { window.qaOnce = once; }, once);
      const page = await context.newPage();
      const first = await seen(page, () => page.goto(`${base}/tata`));
      const title = (all) => all.some((a) => a.startsWith('lc-split-char-in'));
      check(title(first), `n° 1 ${once ? 'once' : 'always'} : la première page a son entrée complète`, JSON.stringify(first));
      const next = await seen(page, () => page.click('#r-cascade'));
      const late = next.filter((a) => a.includes('bouge') || Number(a.split(' ').at(-3)) > 200 || a.startsWith('scale'));
      if (once) check(next.some((a) => a.startsWith('lc-reveal-in 200 0 fondu')) && late.every((a) => a.startsWith('waapi 500 0')), 'n° 1 once : le contenu de la page suivante arrive en fondu de 200 ms, sans cascade ni jauge', JSON.stringify(next));
      else check(late.some((a) => a.startsWith('lc-reveal-in')) && late.some((a) => a.startsWith('scale')), 'n° 1 always : chaque page garde son entrée complète', JSON.stringify(next));
      if (once) {
        await page.goto(`${base}/tata`);
        const again = await seen(page, () => page.reload());
        check(!title(again), 'n° 1 once : un rechargement dans le même onglet ne rejoue pas le titre', JSON.stringify(again));
        const other = await context.newPage();
        check(title(await seen(other, () => other.goto(`${base}/tata`))), "n° 1 once : un autre onglet a son entrée complète", 'sans titre');
      }
      await context.close();
    }
  },
  // CA-3 : mouvement réduit.
  async reduit() {
    for (const width of [1100, 360]) await reduit(width);
  },
};

// CA-1 de 2026-12-mouvement-complements : profondeur à 1280 px = empilement dans <main> (largeur mesurée), barre latérale et en-tête immobiles ; `Historique` est la page à max-width.
async function depth() {
  const { context, page } = await open('/requests', { viewport: { width: 1280, height: 700 } });
  const stack = { ms: await tokenMs(page, '--lc-page-stack-duration'), ease: await tokenRaw(page, '--lc-page-stack-easing'), dim: await tokenMs(page, '--lc-page-stack-dim') };
  check(stack.ms === 500 && stack.dim === 0.12 && /^cubic-bezier/.test(stack.ease), 'CA-1 tokens page.stack-* (500 ms, voile 0,12, courbe stack)', JSON.stringify(stack));
  const mainWidth = () => page.evaluate(() => document.querySelector('main').getBoundingClientRect().width);
  for (const [label, action, sign, narrow] of [
    ['/requests -> /requests/42 (lien)', () => page.click('#l-42'), 1, false],
    ['/requests/42 -> /requests (lien)', () => page.click('#l-list'), 1, false],
    ['/requests -> /requests/42 (lien, encore)', () => page.click('#l-42'), 1, false],
    ['/requests/42 -> /requests (history.back())', () => page.evaluate(() => history.back()), -1, false],
    ['/requests -> /requests/42 (lien, avant la page à max-width)', () => page.click('#l-42'), 1, false],
    ['/requests/42 -> /requests/42/history, page à max-width (lien)', () => page.click('#l-hist'), 1, true],
    ['/requests/42/history -> /requests/42, page à max-width (history.back())', () => page.evaluate(() => history.back()), -1, true],
  ]) {
    await settled(page).catch(() => {});
    const w = await mainWidth();
    const c = await capture(page, action);
    stackChecks(`CA-1 ordinateur ${label}`, c, sign, w, stack);
    const moving = c.frames.filter((f) => f.copies > 0);
    const at = (r) => r.split(',').slice(0, 3).join(); // position et largeur : la hauteur de la barre suit celle de la page
    check(moving.length > 5 && moving.every((f) => at(f.header) === at(c.frames[0].header) && at(f.nav) === at(c.frames[0].nav)), `CA-1 ${label} : en-tête et barre latérale immobiles à chaque image`, JSON.stringify([...new Set(moving.map((f) => `${at(f.header)}|${at(f.nav)}`))].slice(0, 3)));
    check(c.frames.every((f) => !f.leak), `CA-1 ${label} : ni page ni copie ne recouvre la barre latérale ou l'en-tête`, `${c.frames.filter((f) => f.leak).length} image(s)`);
    if (narrow && sign > 0) check(moving[0]?.inVis <= 1, `CA-1 ${label} : aucune partie de la page entrante visible avant son glissement`, `${moving[0]?.inVis} px visibles à la première image`);
  }
  await settled(page).catch(() => {});
  // Liste -> Réglages (même niveau) : voir `bureau`. Lien direct : aucune animation (voir `sens`).
  await context.close();
}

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

try {
  for (const [name, run] of Object.entries(scenarios)) if (wanted.length === 0 || wanted.includes(name)) await run();
} finally {
  await browser.close();
  server.close();
}
process.exit(failures > 0 ? 1 : 0);
