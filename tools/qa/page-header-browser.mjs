// Barre de page (`lcPageHeader` + `lcMarquee` interne, spec 2026-12-cadre-telephone, CT-CA-5, 5b, 5c, 6, 10), Chromium et WebKit :
// titre qui tient : aucune animation ; trop long : une animation d'une itération (Web Animations sur `.lc-marquee__text`, jetons `--lc-page-header-title-scroll-*`), puis arrêt au début avec « … » ; un clic la relance ; mouvement réduit : aucune ; le texte entier reste le nom accessible ; texte modifié : mesure refaite.
// K8 : la barre est en haut du contenu, à toutes les largeurs ; ordinateur : retour « < parent » visible et fonctionnel, marque seule dans l'en-tête du cadre ; téléphone : en-tête du cadre caché et inerte, titre centré.
// Le harnais est celui des transitions de page (tools/qa/page-transitions/ : routes /header et /header-long, boutons #set-short et #set-long).
//   node tools/qa/page-header-browser.mjs [--browser chromium|webkit]   (`npm run build` doit avoir produit dist/ui-angular et packages/tokens/dist)
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.join(here, 'page-transitions');
const LONG = "Fuite d'eau au plafond de la cave du bâtiment B près du local poubelles";
const TITLE = '.lc-shell__page-bar h1.lc-page-header__title';

try {
  // Sortie propre à ce banc : page-transitions-browser construit le même harnais en parallèle, et deux `ng build` dans le même `dist` se vident l'un l'autre.
  execFileSync('npx', ['ng', 'build', '--output-path', 'dist/page-header'], { cwd: app, stdio: 'pipe', encoding: 'utf8' });
} catch (error) {
  console.log(`KO  construction du harnais (dist/ui-angular et packages/tokens/dist à jour ? \`npm run build\`) : ${`${error.stdout}${error.stderr}`.split('\n').filter((l) => /error|erreur/i.test(l)).slice(0, 3).join(' | ')}`);
  process.exit(1);
}

const server = await staticServer(path.join(app, 'dist', 'page-header', 'browser'), { spa: true, base: null });
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

/**
 * Relève ce qui est exposé (ni dans [inert], ni dans [aria-hidden]) pour `selector`, à chaque mutation du DOM (`childList`, `subtree`, attributs `inert` et `aria-hidden`)
 * par un MutationObserver installé avant l'action, et à chaque image : aucun nombre minimal d'images. Rend la liste des relevés (textes exposés), à la fin de la navigation.
 * Fin = le changement a commencé (seconde `.qa-page`, vue par l'observateur) puis tout est calme : sans cela, juste après l'action (adresse déjà changée, passage pas encore rendu) l'état « une page, aucune animation » est déjà vrai. Jamais commencé ou jamais calme en 6 s : KO.
 */
const watchExposed = (page, selector, action) => page.evaluate((sel) => {
  window.__snaps = [];
  window.__w = true;
  window.__began = false; // vrai dès qu'une seconde `.qa-page` (la page sortante gardée pendant le passage) existe : le changement a commencé
  const snap = () => { window.__began ||= document.querySelectorAll('.qa-page').length > 1; window.__snaps.push([...document.querySelectorAll(sel)].filter((e) => !e.closest('[inert]') && !e.closest('[aria-hidden="true"]')).map((e) => e.textContent.trim())); };
  window.__mo = new MutationObserver(snap);
  window.__mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['inert', 'aria-hidden'] });
  const tick = () => { snap(); if (window.__w) requestAnimationFrame(tick); };
  tick();
}, selector).then(action).then(async () => {
  await page.waitForFunction(() => window.__began && document.querySelectorAll('.qa-page').length === 1 && document.getAnimations().length === 0, null, { timeout: 6000 }).catch(() => check(false, `attente de ${selector} : le changement n'a pas commencé ou ne s'est pas calmé en 6 s`, page.url()));
  return page.evaluate(() => { window.__w = false; window.__mo.disconnect(); return window.__snaps; });
});
const worstOf = (snaps) => snaps.reduce((m, f) => (f.length > m.length ? f : m), []);

async function open(url, reducedMotion = 'no-preference') {
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion, hasTouch: true });
  const page = await context.newPage();
  await page.goto(`${base}${url}`);
  await page.waitForSelector(TITLE);
  return { context, page };
}
/** Animations du passage (hors fondu d'apparition de la barre). */
// Le défilement est une animation Web Animations posée sur le span `.lc-marquee__text` (moteur `LcTextScroller`, spec 2026-12-defilement-du-texte), sans nom.
const marquees = (page) => page.evaluate(() => (document.querySelector('h1.lc-page-header__title .lc-marquee__text')?.getAnimations() ?? []).map((a) => ({ iterations: a.effect.getComputedTiming().iterations, duration: a.effect.getComputedTiming().duration })));
const started = (page) => page.waitForFunction(() => (document.querySelector('h1.lc-page-header__title .lc-marquee__text')?.getAnimations().length ?? 0) > 0, null, { timeout: 4000 }).then(() => true, () => false);
const finished = (page) => page.waitForFunction(() => (document.querySelector('h1.lc-page-header__title .lc-marquee__text')?.getAnimations().length ?? 0) === 0, null, { timeout: 30000 }).then(() => true, () => false);
// Jetons du titre (relus à chaque passage) : vite, pour ne pas attendre les 40 px/s et les pauses de 1,5 s du thème à chaque passage ; le premier passage, à l'arrivée, garde les valeurs du thème.
const fast = (page) => page.evaluate(() => { const s = document.documentElement.style; s.setProperty('--lc-page-header-title-scroll-speed', '400'); s.setProperty('--lc-page-header-title-scroll-pause', '200ms'); });
const quiet = (page) => page.waitForTimeout(700); // de quoi laisser le rendu, l'observateur de taille et une éventuelle animation démarrer
const rest = (page) => page.evaluate(() => {
  const h1 = document.querySelector('h1.lc-page-header__title');
  const text = h1.querySelector('.lc-marquee__text');
  return { overflow: h1.scrollWidth > h1.clientWidth + 1, textOverflow: getComputedStyle(h1).textOverflow, running: h1.classList.contains('lc-marquee--running'), translate: getComputedStyle(text).translate, display: getComputedStyle(text).display };
});

{
  const { context, page } = await open('/header');
  await fast(page);
  await quiet(page);
  check((await marquees(page)).length === 0 && !(await rest(page)).overflow, 'CT-CA-6 titre qui tient : aucune animation', JSON.stringify(await rest(page)));
  await page.click('h1.lc-page-header__title');
  await quiet(page);
  check((await marquees(page)).length === 0, 'CT-CA-6 titre qui tient : un clic ne lance rien');
  // texte modifié : la mesure est refaite (court -> long -> court)
  await page.click('#set-long');
  check(await started(page), 'CT-CA-6 texte rallongé : nouvelle mesure, le passage démarre');
  await finished(page);
  await page.click('#set-short');
  await quiet(page);
  const back = await rest(page);
  check((await marquees(page)).length === 0 && !back.overflow && !back.running, 'CT-CA-6 texte raccourci : nouvelle mesure, plus d\'animation', JSON.stringify(back));
  await context.close();
}

{
  const { context, page } = await open('/header-long');
  check(await started(page), 'CT-CA-6 titre trop long : une animation démarre');
  const anims = await marquees(page);
  check(anims.length === 1 && anims[0].iterations === 1, 'CT-CA-6 titre trop long : une seule animation, d\'une itération', JSON.stringify(anims));
  await fast(page);
  await page.click('h1.lc-page-header__title'); // relance le passage avec les jetons rapides
  await started(page);
  check(await finished(page), 'CT-CA-6 titre trop long : l\'animation se termine');
  const end = await rest(page);
  check(end.overflow && end.textOverflow === 'ellipsis' && !end.running && end.translate === 'none' && end.display === 'inline', 'CT-CA-6 titre trop long : arrêt au début, text-overflow: ellipsis', JSON.stringify(end));
  await page.click('h1.lc-page-header__title');
  check(await started(page), 'CT-CA-6 un clic relance le passage');
  check(await finished(page), 'CT-CA-6 le passage relancé au clic se termine');
  const touch = await page.locator('h1.lc-page-header__title').boundingBox();
  await page.touchscreen.tap(touch.x + touch.width / 2, touch.y + touch.height / 2);
  check(await started(page), 'CT-CA-6 un toucher relance le passage');
  const name = await page.evaluate(() => { const h1 = document.querySelector('h1.lc-page-header__title'); return { text: h1.textContent, label: h1.getAttribute('aria-label'), labelledby: h1.getAttribute('aria-labelledby') }; });
  check(name.text === LONG && name.label === null && name.labelledby === null, 'CT-CA-6 le texte entier est le nom accessible (pas d\'aria-label)', JSON.stringify(name));
  check(await page.getByRole('heading', { name: LONG, level: 1 }).count() === 1, 'CT-CA-6 le h1 est trouvé par son texte entier');
  await context.close();
}

{
  // CT-CA-6 : à l'arrêt, un titre trop long de la barre commence au début avec « … » à la fin (jamais centré qui déborde des deux côtés), à 390 px (titre centré) comme à 1280 px (titre à gauche).
  const atRest = (page) => page.evaluate(() => {
    const h1 = document.querySelector('h1.lc-page-header__title');
    const text = h1.querySelector('.lc-marquee__text');
    const range = document.createRange();
    range.selectNodeContents(text);
    const t = range.getBoundingClientRect();
    const h = h1.getBoundingClientRect();
    return { startGap: Math.round(t.left - h.left), overflow: t.width > h.width + 1, textOverflow: getComputedStyle(h1).textOverflow, running: h1.classList.contains('lc-marquee--running'), translate: getComputedStyle(text).translate, animations: text.getAnimations().length };
  });
  for (const width of [390, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 700 }, reducedMotion: 'no-preference' });
    const page = await context.newPage();
    await page.goto(`${base}/header-long`);
    await page.waitForSelector(TITLE);
    await fast(page);
    await page.evaluate((text) => { document.querySelector('h1.lc-page-header__title .lc-marquee__text').textContent = text; }, `${LONG} — ${LONG} — ${LONG}`); // trop long même à 1280 px
    await started(page);
    await finished(page);
    await quiet(page);
    const r = await atRest(page);
    check(r.overflow && r.startGap === 0 && r.textOverflow === 'ellipsis' && !r.running && r.translate === 'none' && r.animations === 0, `CT-CA-6 ${width} px : à l'arrêt, le titre trop long commence au début de la barre, « … » à la fin`, JSON.stringify(r));
    // Sans vitesse résolue (jeton absent d'un thème compilé), aucun passage ne démarre : le titre reste au repos, jamais figé dans l'état du passage (texte rogné sans « … »).
    await page.evaluate(() => document.documentElement.style.setProperty('--lc-page-header-title-scroll-speed', 'var(--qa-jeton-absent)'));
    await page.click('h1.lc-page-header__title');
    await page.waitForTimeout(500);
    const broken = await atRest(page);
    check(broken.overflow && broken.startGap === 0 && broken.textOverflow === 'ellipsis' && !broken.running && broken.translate === 'none', `CT-CA-6 ${width} px : sans jeton de vitesse, le titre reste au repos (début, « … »)`, JSON.stringify(broken));
    await context.close();
  }
}

{
  const { context, page } = await open('/header-long', 'reduce');
  await quiet(page);
  await page.click('h1.lc-page-header__title');
  await quiet(page);
  check((await marquees(page)).length === 0 && !(await rest(page)).running, 'CT-CA-6 mouvement réduit : aucune animation, même au clic', JSON.stringify(await rest(page)));
  check((await rest(page)).textOverflow === 'ellipsis', 'CT-CA-6 mouvement réduit : le titre reste tronqué avec « … »');
  await context.close();
}

{
  // Navigation réelle depuis une autre page : le focus va sur le h1 de la barre (pas sur <main>), un seul focusin.
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  await page.goto(`${base}/requests`);
  await page.waitForSelector('main.lc-shell__main .qa-page');
  await page.evaluate(() => { window.__focusin = []; document.addEventListener('focusin', (e) => window.__focusin.push(e.target.tagName + '.' + e.target.className)); });
  await page.click('#l-header');
  await page.waitForSelector(TITLE);
  await quiet(page);
  const focus = await page.evaluate((sel) => ({ active: document.activeElement?.className, isTitle: document.activeElement === document.querySelector(sel), seen: window.__focusin.filter((f) => !f.startsWith('A.')) }), TITLE);
  check(focus.isTitle && focus.seen.length === 1, 'CT-CA-5 navigation vers /header : le focus est sur le h1 de la barre, un seul focusin', JSON.stringify(focus));
  await context.close();
}

/** Boîtes de l'en-tête du cadre, de la barre de page et de ses zones. */
const geometry = (page) => page.evaluate(() => {
  const box = (sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, display: getComputedStyle(e).display, inert: e.closest('[inert]') !== null }; };
  const bar = document.querySelector('.lc-shell__page-bar');
  const style = getComputedStyle(bar);
  return { header: box('.lc-shell__header'), bar: { ...box('.lc-shell__page-bar'), inner: bar.getBoundingClientRect().right - parseFloat(style.paddingRight), overflow: bar.scrollWidth > bar.clientWidth + 1, inMain: !!bar.closest('main.lc-shell__main'), beforeOutlet: !!(bar.compareDocumentPosition(document.querySelector('router-outlet')) & Node.DOCUMENT_POSITION_FOLLOWING) },
    brand: box('#hdr-title'), back: box('.lc-shell__bar-back'), title: box('h1.lc-page-header__title'), subtitle: box('.lc-page-header__subtitle'), actions: box('.lc-page-header__actions'),
    titleAlign: getComputedStyle(document.querySelector('h1.lc-page-header__title')).textAlign, headerHasZone: !!document.querySelector('.lc-shell__header .lc-page-header__title, .lc-shell__header h1'), page: document.documentElement.scrollWidth > innerWidth };
});

{
  // Ordinateur : marque seule dans l'en-tête du cadre ; barre en haut du contenu : retour, titre + sous-titre à gauche, actions au bord droit.
  const scenarios = [['/requests/short/header', 1280], ['/requests/short/header', 768], ['/header', 1280], ['/header-long', 1280]];
  for (const [url, width] of scenarios) {
    const context = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await context.newPage();
    await page.goto(`${base}${url}`);
    await page.waitForSelector(TITLE);
    await quiet(page);
    const g = await geometry(page);
    const order = await page.evaluate(() => [...document.querySelectorAll('.lc-shell__header button, .lc-shell__header a, .lc-shell__page-bar button')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.getAttribute('aria-label') || e.textContent.trim()));
    const at = `${url} ${width} : ${JSON.stringify({ g, order })}`;
    const tag = `CT-CA-5b ordinateur ${width} px ${url}`;
    check(g.header.display !== 'none' && !g.header.inert && !g.headerHasZone && g.brand.display !== 'none', `${tag} : l'en-tête du cadre garde la marque, sans zone de la page`, at);
    check(g.bar.inMain && g.bar.beforeOutlet && g.bar.top >= g.header.bottom - 1, `${tag} : la barre est en haut du contenu, sous l'en-tête, avant l'outlet`, at);
    check(g.title.right <= g.actions.left + 1 && g.subtitle.left >= g.title.right - 1 && g.subtitle.right <= g.actions.left + 1, `${tag} : titre puis sous-titre à gauche des actions`, at);
    check(Math.abs(g.actions.right - g.bar.inner) <= 1, `${tag} : les actions sont collées au bord droit de la barre`, at);
    check(g.titleAlign === 'start' || g.titleAlign === 'left', `${tag} : titre aligné à gauche`, at);
    check(!g.bar.overflow && !g.page && g.actions.right <= g.bar.right, `${tag} : rien ne déborde`, at);
    check(order.at(-1) === 'Informations' && order.length >= 3, `${tag} : l'ordre de tabulation va de l'en-tête à la barre, actions de la page en dernier`, at);
    if (width === 1280 && url === '/requests/short/header') {
      // Vrai parcours à la touche Tab depuis le premier bouton de l'en-tête : la navigation latérale s'intercale (ordre du DOM), les commandes de l'en-tête et de la barre restent dans l'ordre visuel.
      const where = () => page.evaluate(() => { const e = document.activeElement; return { name: e.getAttribute('aria-label') || e.textContent.trim(), zone: e.closest('.lc-shell__header') ? 'header' : e.closest('.lc-shell__page-bar') ? 'bar' : 'other' }; });
      const walked = [];
      await page.locator('.lc-shell__header button').first().focus();
      for (let i = 0; i < order.length + 6; i++) { walked.push(await where()); await page.keyboard.press('Tab'); }
      const seen = walked.filter((w) => w.zone !== 'other').map((w) => w.name);
      check(JSON.stringify(seen) === JSON.stringify(order), `${tag} : la touche Tab parcourt l'en-tête puis la barre dans l'ordre visuel`, JSON.stringify({ walked, order }));
    }
    await context.close();
  }
  {
    // 767 px : encore le comportement du téléphone.
    const context = await browser.newContext({ viewport: { width: 767, height: 800 } });
    const page = await context.newPage();
    await page.goto(`${base}/header`);
    await page.waitForSelector(TITLE);
    await quiet(page);
    const g = await geometry(page);
    check(g.header.display === 'none' && g.header.inert && g.titleAlign === 'center' && g.bar.top <= 1 && !g.bar.overflow, 'CT-CA-5b 767 px : comportement téléphone', JSON.stringify(g));
    await context.close();
  }
  const { context, page } = await open('/header');
  await quiet(page);
  const g = await geometry(page);
  check(g.header.display === 'none' && g.header.inert && g.titleAlign === 'center' && !g.bar.overflow && !g.page, 'CT-CA-5b téléphone : en-tête du cadre caché, titre centré, rien ne déborde', JSON.stringify(g));
  await context.close();
}

{
  // CT-CA-10 : ordinateur (1280 px), retour visible et fonctionnel ; téléphone (390 px), en-tête du cadre caché et inerte, barre en haut, titre centré ; un seul h1 exposé à chaque image.
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  await page.goto(`${base}/requests`);
  await page.waitForSelector('main.lc-shell__main .qa-page');
  const frames = (action) => watchExposed(page, 'h1', action);
  const worst = worstOf;
  const fwd = await frames(() => page.click('#l-header-deep'));
  await page.waitForSelector(TITLE);
  check(worst(fwd).length <= 1, 'CT-CA-10 ordinateur 1280 px : au plus un h1 exposé à chaque mutation du DOM et à chaque image, en avant', JSON.stringify({ images: fwd.length, pire: worst(fwd) }));
  await quiet(page);
  const g = await geometry(page);
  const back = page.locator('.lc-shell__page-bar .lc-shell__bar-back');
  const label = await back.getAttribute('aria-label');
  const box = await back.boundingBox();
  const inHeader = await page.evaluate(() => [...document.querySelectorAll('.lc-shell__header h1, .lc-shell__header .lc-shell__back')].filter((e) => e.getBoundingClientRect().width > 0).length);
  check(!!box && box.width > 0 && (await back.innerText()).trim() === 'Mes demandes' && label === 'Retour à Mes demandes' && g.back.right <= g.title.left, 'CT-CA-10 ordinateur 1280 px : retour « < page d\'avant » visible, à gauche du titre, avec son nom accessible', JSON.stringify({ box, label, g }));
  check(g.header.top <= 1 && g.brand.display !== 'none' && !g.headerHasZone && inHeader === 0, 'CT-CA-10 ordinateur 1280 px : l\'en-tête du cadre n\'a que la marque et ses commandes, ni retour ni titre', JSON.stringify({ g, inHeader }));
  check(g.bar.inMain && g.bar.top >= g.header.bottom - 1 && g.title.left < g.actions.left && Math.abs(g.actions.right - g.bar.inner) <= 1, 'CT-CA-10 ordinateur 1280 px : barre en haut du contenu, titre à gauche, actions à droite', JSON.stringify(g));
  // La flèche ramène à la page d'où l'on vient (spec 2027-01-mouvement-des-pages §1, audit n° 14), plus au parent ; le parent reste la réponse d'un chargement direct (plus bas).
  const back1 = await frames(() => back.click());
  check(new URL(page.url()).pathname === '/requests', 'CT-CA-10 ordinateur 1280 px : le bouton retour ramène à la page qu\'il nomme, celle d\'où l\'on vient', page.url());
  check(worst(back1).length <= 1, 'CT-CA-10 ordinateur 1280 px : au plus un h1 exposé à chaque mutation du DOM et à chaque image, au retour', JSON.stringify({ images: back1.length, pire: worst(back1) }));
  await context.close();
}

{
  const { context, page } = await open('/requests/short/header');
  await quiet(page);
  const g = await geometry(page);
  const centre = (b) => (b.left + b.right) / 2;
  const w = await page.evaluate(() => innerWidth);
  check(g.header.display === 'none' && g.header.inert && g.bar.top <= 1 && g.bar.inMain, 'CT-CA-10 téléphone 390 px : en-tête du cadre caché et inerte, barre en haut', JSON.stringify(g));
  check(g.titleAlign === 'center' && Math.abs(centre(g.title) - w / 2) <= 2 && g.back.right <= g.title.left && g.actions.left >= g.title.right - 1, 'CT-CA-10 téléphone 390 px : titre centré, retour (chevron) à gauche, actions à droite', JSON.stringify(g));
  const backName = await page.locator('.lc-shell__page-bar .lc-shell__bar-back').getAttribute('aria-label');
  check(backName === 'Retour à Courte' && (await page.locator('.lc-shell__page-bar .lc-shell__bar-back').innerText()).trim() === '', 'CT-CA-10 téléphone 390 px : retour en chevron seul, nom accessible conservé', backName);
  const sample = await page.evaluate(() => [...document.querySelectorAll('h1')].filter((e) => !e.closest('[inert]') && !e.closest('[aria-hidden="true"]')).length);
  check(sample === 1, 'CT-CA-10 téléphone 390 px : un seul h1 exposé', String(sample));
  await context.close();
}

{
  // CT-CA-10 : téléphone, le menu reste atteignable. Page à barre de premier niveau, barre d'onglets sortie (`lcTabbar: 'hidden'`) : l'en-tête du cadre reste, avec son bouton de menu, la barre dessous.
  const { context, page } = await open('/header-menu');
  await quiet(page);
  const g = await geometry(page);
  const menu = page.locator('.lc-shell__header .lc-shell__menu');
  check(g.header.display !== 'none' && !g.header.inert && g.bar.top >= g.header.bottom - 1 && await menu.isVisible(), 'CT-CA-10 téléphone 390 px, premier niveau sans onglets : en-tête du cadre gardé, menu visible, barre dessous', JSON.stringify(g));
  await menu.click();
  await page.waitForSelector('.lc-shell__nav--open', { timeout: 3000 }).catch(() => {});
  check(await menu.getAttribute('aria-expanded') === 'true' && await page.locator('.lc-shell__nav--open').count() === 1, 'CT-CA-10 téléphone 390 px, premier niveau sans onglets : le menu s\'ouvre', await menu.getAttribute('aria-expanded'));
  await context.close();
  // Page à barre de premier niveau avec barre d'onglets visible : en-tête caché, « Plus » ouvre la navigation.
  const tabbed = await open('/header');
  await quiet(tabbed.page);
  const more = tabbed.page.locator('lc-app-tabbar button').last();
  await more.click();
  await tabbed.page.waitForSelector('.lc-shell__nav--open', { timeout: 3000 }).catch(() => {});
  check(await tabbed.page.locator('.lc-shell__nav--open').count() === 1 && (await geometry(tabbed.page)).header.inert, 'CT-CA-10 téléphone 390 px, premier niveau avec onglets : en-tête caché, « Plus » ouvre la navigation', '');
  await tabbed.context.close();
}

{
  // CT-CA-10 : la barre suit la hauteur de ses deux lignes (titre, pastille d'état), même quand `<main>` est une colonne flex à hauteur fixe (`qa-fixed`) : titre et sous-titre entièrement dans la barre, bords haut et bas.
  for (const width of [360, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 700 } });
    const page = await context.newPage();
    await page.goto(`${base}/header`);
    await page.waitForSelector(TITLE);
    await page.evaluate(() => document.documentElement.classList.add('qa-fixed'));
    await quiet(page);
    const m = await page.evaluate(() => {
      const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right }; };
      return { bar: r('.lc-shell__page-bar'), title: r('h1.lc-page-header__title'), pill: r('.qa-pill'), flex: getComputedStyle(document.querySelector('main.lc-shell__main')).display };
    });
    const inside = (b) => b.top >= m.bar.top - 0.5 && b.bottom <= m.bar.bottom + 0.5;
    check(m.flex === 'flex' && inside(m.title) && inside(m.pill), `CT-CA-10 téléphone ${width} px : titre et sous-titre entièrement dans la barre (bords haut et bas), même dans un <main> flex`, JSON.stringify(m));
    await context.close();
  }
  // Le retour affiche le titre de la page parente ; sans route parente ni historique, le libellé de la rubrique ; « Retour » seulement en dernier repli.
  const wide = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const direct = await wide.newPage();
  await direct.goto(`${base}/notifications/bar`);
  await direct.waitForSelector(TITLE);
  await quiet(direct);
  const backText = (await direct.locator('.lc-shell__bar-back').innerText()).trim();
  const backLabel = await direct.locator('.lc-shell__bar-back').getAttribute('aria-label');
  check(backText === 'Notifications' && backLabel === 'Retour à Notifications', 'CT-CA-10 ordinateur 1280 px : retour d\'une sous-page sans route parente = libellé de sa rubrique', JSON.stringify({ backText, backLabel }));
  await direct.locator('.lc-shell__bar-back').click();
  await direct.waitForFunction(() => location.pathname === '/notifications', null, { timeout: 4000 }).catch(() => {});
  check(new URL(direct.url()).pathname === '/notifications', 'CT-CA-10 ordinateur 1280 px : chargement direct, le retour ramène à la rubrique (/notifications)', direct.url());
  await direct.goto(`${base}/requests/short/header`);
  await direct.waitForSelector(TITLE);
  check((await direct.locator('.lc-shell__bar-back').innerText()).trim() === 'Courte', 'CT-CA-10 ordinateur 1280 px : sous-page dont le parent a un titre, le retour affiche ce titre');
  await wide.close();
}

{
  // CT-CA-11 : volet latéral de page (`lcPageAside`). 1280 px : à droite, du haut de la barre jusqu'en bas, la barre s'arrête à son bord gauche ; 390 px : aucun volet ; un seul exemplaire exposé à chaque image ; retour à une page sans volet : il disparaît sans doublon.
  const wide = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' });
  const page = await wide.newPage();
  await page.goto(`${base}/aside`);
  await page.waitForSelector(TITLE);
  await quiet(page);
  const m = await page.evaluate(() => {
    const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, width: b.width }; };
    const aside = document.querySelector('aside.lc-shell__aside');
    return { bar: r('.lc-shell__page-bar'), aside: r('aside.lc-shell__aside'), main: r('main.lc-shell__main'), count: document.querySelectorAll('aside.lc-shell__aside').length, border: aside ? getComputedStyle(aside).borderInlineStartWidth : null, page: document.documentElement.scrollWidth > innerWidth };
  });
  check(m.count === 1 && Math.abs(m.aside.top - m.bar.top) <= 1 && m.aside.bottom >= m.bar.bottom && m.aside.left >= m.main.right - 1, 'CT-CA-11 1280 px : le haut du volet est aligné sur le haut de la barre, il va jusqu\'en bas', JSON.stringify(m));
  check(m.bar.right <= m.aside.left + 1 && Math.abs(m.bar.right - m.main.right) <= 1, 'CT-CA-11 1280 px : la barre s\'arrête au bord gauche du volet', JSON.stringify(m));
  check(m.aside.width > 200 && m.border !== '0px' && !m.page, 'CT-CA-11 1280 px : largeur par jeton, séparateur, rien ne déborde', JSON.stringify(m));
  const exposed = () => page.evaluate(() => [...document.querySelectorAll('.qa-aside')].filter((e) => !e.closest('[inert]') && !e.closest('[aria-hidden="true"]')).map((e) => e.textContent.trim()));
  const track = (action) => watchExposed(page, '.qa-aside', action);
  const worst = worstOf;
  check(await page.locator('aside.lc-shell__aside').getAttribute('aria-label') === 'Informations A', 'CT-CA-11 1280 px : le volet a son nom accessible (aria-label de lcPageAside)', await page.locator('aside.lc-shell__aside').getAttribute('aria-label'));
  // Ordre de tabulation à 1280 px : en-tête, barre, contenu, puis volet (le volet est après <main> dans le DOM).
  await page.evaluate(() => document.querySelector('aside.lc-shell__aside').insertAdjacentHTML('beforeend', '<button type="button" id="in-aside">Dans le volet</button>'));
  const zoneOf = () => page.evaluate(() => { const e = document.activeElement; return e.closest('.lc-shell__header') ? 'header' : e.closest('.lc-shell__nav') ? 'nav' : e.closest('.lc-shell__page-bar') ? 'bar' : e.closest('aside.lc-shell__aside') ? 'aside' : e.closest('main') ? 'content' : 'other'; });
  const zones = [];
  await page.locator('.lc-shell__header button').first().focus();
  for (let i = 0; i < 16; i++) { const z = await zoneOf(); if (zones.at(-1) !== z) zones.push(z); await page.keyboard.press('Tab'); }
  const order = zones.filter((z) => z !== 'nav' && z !== 'other');
  check(JSON.stringify(order.slice(0, 4)) === JSON.stringify(['header', 'bar', 'content', 'aside']), 'CT-CA-11 1280 px : l\'ordre de tabulation va de l\'en-tête à la barre, au contenu, puis au volet', JSON.stringify(zones));
  await page.evaluate(() => document.getElementById('in-aside').remove());
  check((await exposed()).length === 1, 'CT-CA-11 1280 px : un seul exemplaire du volet exposé', JSON.stringify(await exposed()));
  const sideways = await track(() => page.click('#l-aside2'));
  check(worst(sideways).length <= 1 && JSON.stringify(await exposed()) === JSON.stringify(['Informations B']), 'CT-CA-11 1280 px : d\'une page à volet à une autre, un seul volet exposé à chaque image', JSON.stringify({ images: sideways.length, pire: worst(sideways), final: await exposed() }));
  const gone = await track(() => page.click('#l-list'));
  const after = await page.evaluate(() => ({ asides: document.querySelectorAll('aside.lc-shell__aside').length, }));
  check(worst(gone).length <= 1 && after.asides === 0, 'CT-CA-11 1280 px : de retour à une page sans volet, il disparaît sans image en double', JSON.stringify({ images: gone.length, pire: worst(gone), after }));
  if (process.env.QA_SHOT_ASIDE) { await page.goto(`${base}/aside`); await page.waitForSelector('aside.lc-shell__aside'); await quiet(page); await page.screenshot({ path: process.env.QA_SHOT_ASIDE }); }
  await wide.close();
  const phone = await open('/aside');
  await quiet(phone.page);
  check(await phone.page.locator('aside.lc-shell__aside').count() === 0 && await phone.page.locator('.qa-aside').count() === 0, 'CT-CA-11 390 px : aucun volet', '');
  await phone.context.close();
}

{
  // Volet `mode="overlay"` : `<main>` de même largeur ouvert ou fermé, le contenu dessous reste cliquable, il glisse à la fermeture avec son contenu.
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  await page.goto(`${base}/aside-overlay`);
  await page.waitForSelector('#overlay-toggle');
  await quiet(page);
  const width = () => page.evaluate(() => document.querySelector('main.lc-shell__main').getBoundingClientRect().width);
  const closed = await width();
  await page.click('#overlay-toggle');
  await page.waitForSelector('aside.lc-shell__aside--overlay');
  await quiet(page);
  const m = await page.evaluate(() => { const b = document.querySelector('aside.lc-shell__aside--overlay').getBoundingClientRect(); return { left: b.left, right: b.right, bottom: b.bottom, width: b.width, scroll: document.documentElement.scrollWidth > innerWidth }; });
  check(await width() === closed && m.width > 200 && Math.abs(m.right - 1280) <= 1 && m.bottom <= 801 && !m.scroll, 'volet overlay 1280 px : au bord droit, la largeur de <main> ne change pas, rien ne déborde', JSON.stringify({ closed, open: await width(), m }));
  if (process.env.QA_SHOT_OVER) await page.screenshot({ path: process.env.QA_SHOT_OVER });
  await page.click('#overlay-toggle'); // bouton dessous, hors du volet : il répond
  const leaving = await page.waitForFunction(() => { const a = document.querySelector('aside.lc-shell__aside--leaving'); return a && { text: a.textContent.trim(), shown: a.getClientRects().length > 0, animations: a.getAnimations().map((x) => x.animationName) }; }, null, { timeout: 2000 }).then((h) => h.jsonValue(), () => null);
  check(leaving?.text === 'Informations C' && leaving.shown && leaving.animations.includes('lc-aside-slide-out'), 'volet overlay : à la fermeture, le volet glisse dehors avec son contenu', JSON.stringify(leaving));
  await page.waitForSelector('aside.lc-shell__aside', { state: 'detached', timeout: 4000 });
  check(await width() === closed, 'volet overlay : fermé, le volet est retiré et <main> n\'a pas bougé');
  await context.close();
}

{
  // CT-CA-10 : téléphone, page longue défilée, la barre reste collée en haut (sticky à travers le conteneur `display: contents`).
  const { context, page } = await open('/requests/short/header');
  await page.evaluate(() => { const tall = document.createElement('div'); tall.style.height = '3000px'; document.querySelector('.qa-page').append(tall); window.scrollTo(0, 800); });
  await quiet(page);
  const g = await geometry(page);
  check(await page.evaluate(() => scrollY) > 500 && Math.abs(g.bar.top) <= 1 && g.bar.bottom > 0, 'CT-CA-10 téléphone 390 px : page défilée, la barre reste collée en haut', JSON.stringify(g.bar));
  if (process.env.QA_SHOT_STICKY) await page.screenshot({ path: process.env.QA_SHOT_STICKY });
  await context.close();
}

{
  // CT-CA-5c : d'une page avec barre vers une page sans barre (son h1 est dans le contenu), en avant puis en retour : à chaque image, au plus un h1 hors copie, hors [inert] et hors [aria-hidden].
  const sample = (page, action) => watchExposed(page, 'h1', action);
  const verdict = (label, frames) => {
    const worst = worstOf(frames);
    check(worst.length <= 1, `CT-CA-5c ${label} : au plus un h1 hors copie à chaque image`, JSON.stringify({ images: frames.length, pire: worst }));
  };
  const forward = await open('/header');
  await quiet(forward.page);
  verdict('en avant (page avec barre vers page sans)', await sample(forward.page, () => forward.page.click('#l-42')));
  await forward.context.close();
  const backContext = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'no-preference' });
  const back = { context: backContext, page: await backContext.newPage() };
  await back.page.goto(`${base}/requests`); // sans barre de page : `open` attendrait le titre de la barre
  await back.page.waitForSelector('main.lc-shell__main .qa-page');
  await back.page.click('#l-header-deep');
  await back.page.waitForSelector(TITLE);
  await quiet(back.page);
  verdict('en retour (page avec barre vers page sans)', await sample(back.page, () => back.page.click('#l-list')));
  await back.context.close();
}

{
  // Téléphone, page sans barre de page : l'en-tête du cadre garde sa hauteur quand le titre remplace le contenu projeté au défilement (sinon la page saute d'un pixel).
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${base}/requests`);
  await page.waitForSelector('main.lc-shell__main .qa-page');
  const headerHeight = () => page.evaluate(() => document.querySelector('.lc-shell__header').getBoundingClientRect().height);
  // Marque aussi haute qu'un contrôle md, comme un logo d'application : c'est elle qui fixe la hauteur en haut de page (les boutons du harnais sont plus bas).
  await page.evaluate(() => { const mark = document.querySelector('#hdr-title'); mark.style.display = 'block'; mark.style.blockSize = 'var(--lc-sys-control-height-md)'; });
  const brand = await headerHeight();
  await page.evaluate(() => window.scrollTo(0, 400));
  await page.waitForSelector('.lc-shell__title--shown');
  const title = await headerHeight();
  check(brand > 0 && brand === title, 'en-tête du cadre, téléphone : même hauteur avec la marque (haut de page) et avec le titre (défilé)', `marque ${brand} px, titre ${title} px`);
  await context.close();
}

await browser.close();
server.close?.();
console.log(failures === 0 ? 'Tout est vert.' : `${failures} échec(s).`);
process.exit(failures === 0 ? 0 : 1);
