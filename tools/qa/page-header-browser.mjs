// Titre de l'en-tête de page (`lcPageHeaderTitle` + `lcMarquee` interne, spec 2026-12-cadre-telephone, CT-CA-6), Chromium et WebKit, à 390 px :
// titre qui tient : aucune animation ; trop long : une animation d'une itération, puis arrêt au début avec « … » ; un clic la relance ; mouvement réduit : aucune ; le texte entier reste le nom accessible ; texte modifié : mesure refaite.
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

try {
  execFileSync('npx', ['ng', 'build'], { cwd: app, stdio: 'pipe', encoding: 'utf8' });
} catch (error) {
  console.log(`KO  construction du harnais (dist/ui-angular et packages/tokens/dist à jour ? \`npm run build\`) : ${`${error.stdout}${error.stderr}`.split('\n').filter((l) => /error|erreur/i.test(l)).slice(0, 3).join(' | ')}`);
  process.exit(1);
}

const server = await staticServer(path.join(app, 'dist', 'browser'), { spa: true, base: null });
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

async function open(url, reducedMotion = 'no-preference') {
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion, hasTouch: true });
  const page = await context.newPage();
  await page.goto(`${base}${url}`);
  await page.waitForSelector('.lc-shell__header h1.lc-page-header__title');
  return { context, page };
}
/** Animations du passage (hors fondu d'apparition de l'en-tête). */
const marquees = (page) => page.evaluate(() => document.getAnimations().filter((a) => a.animationName === 'lc-marquee').map((a) => ({ iterations: a.effect.getComputedTiming().iterations, duration: a.effect.getComputedTiming().duration })));
const started = (page) => page.waitForFunction(() => document.getAnimations().some((a) => a.animationName === 'lc-marquee'), null, { timeout: 4000 }).then(() => true, () => false);
const finished = (page) => page.waitForFunction(() => !document.getAnimations().some((a) => a.animationName === 'lc-marquee'), null, { timeout: 10000 }).then(() => true, () => false);
const quiet = (page) => page.waitForTimeout(700); // de quoi laisser le rendu, l'observateur de taille et une éventuelle animation démarrer
const rest = (page) => page.evaluate(() => {
  const h1 = document.querySelector('h1.lc-page-header__title');
  const text = h1.querySelector('.lc-marquee__text');
  return { overflow: h1.scrollWidth > h1.clientWidth + 1, textOverflow: getComputedStyle(h1).textOverflow, running: h1.classList.contains('lc-marquee--running'), translate: getComputedStyle(text).translate, display: getComputedStyle(text).display };
});

{
  const { context, page } = await open('/header');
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
  const { context, page } = await open('/header-long', 'reduce');
  await quiet(page);
  await page.click('h1.lc-page-header__title');
  await quiet(page);
  check((await marquees(page)).length === 0 && !(await rest(page)).running, 'CT-CA-6 mouvement réduit : aucune animation, même au clic', JSON.stringify(await rest(page)));
  check((await rest(page)).textOverflow === 'ellipsis', 'CT-CA-6 mouvement réduit : le titre reste tronqué avec « … »');
  await context.close();
}

{
  // Navigation réelle depuis une autre page : le focus va sur le h1 de l'en-tête (pas sur <main>), un seul focusin.
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  await page.goto(`${base}/requests`);
  await page.waitForSelector('main.lc-shell__main .qa-page');
  await page.evaluate(() => { window.__focusin = []; document.addEventListener('focusin', (e) => window.__focusin.push(e.target.tagName + '.' + e.target.className)); });
  await page.click('#l-header');
  await page.waitForSelector('.lc-shell__header h1.lc-page-header__title');
  await quiet(page);
  const focus = await page.evaluate(() => ({ active: document.activeElement?.className, isTitle: document.activeElement === document.querySelector('.lc-shell__header h1.lc-page-header__title'), seen: window.__focusin.filter((f) => !f.startsWith('A.')) }));
  check(focus.isTitle && focus.seen.length === 1, 'CT-CA-5 navigation vers /header : le focus est sur le h1 de l\'en-tête, un seul focusin', JSON.stringify(focus));
  await context.close();
}

await browser.close();
server.close?.();
console.log(failures === 0 ? 'Tout est vert.' : `${failures} échec(s).`);
process.exit(failures === 0 ? 0 : 1);
