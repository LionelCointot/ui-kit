// Bords coupés, vus sur un téléphone (docs/specs/2026-12-theme-relief-surfaces.md, § 19) : l'ombre du contenu d'un volet ouvert passe, le mouvement de repli rogne toujours,
// aucun débordement horizontal à 320 px, et un texte qui défile s'estompe au bord de début au lieu d'y perdre une moitié de lettre.
//   node tools/qa/clipped-edges-browser.mjs     Storybook statique (STORYBOOK_DIR ou dist/storybook)
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';
import { calm } from './wait.mjs';
import { fromDtcg, renderThemeCss } from '../../packages/tokens/theme/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

async function open(story, { width = 390, theme, motion = 'no-preference' } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, reducedMotion: motion });
  const page = await context.newPage();
  const [name, extendsTheme] = theme ?? [];
  await page.goto(`${base}/iframe.html?id=${story}&viewMode=story${extendsTheme ? `&globals=theme:${extendsTheme}` : ''}`);
  await page.waitForSelector('#storybook-root > *', { state: 'attached', timeout: 20000 });
  if (theme) {
    const source = JSON.parse(await readFile(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8'));
    await page.addStyleTag({ content: renderThemeCss({ ...fromDtcg(source, { name, extends: extendsTheme }), name, extends: extendsTheme }) });
    await page.evaluate((value) => document.documentElement.setAttribute('data-theme', value), name);
  }
  await calm(page, 300);
  return { context, page };
}
/** Écart le plus fort au premier pixel, par colonne de pixels d'écran. */
const columns = async (page, clip) => page.evaluate(async (data) => {
  const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode();
  const c = new OffscreenCanvas(image.width, image.height).getContext('2d'); c.drawImage(image, 0, 0);
  const d = c.getImageData(0, 0, image.width, image.height).data;
  return Array.from({ length: image.width }, (_, x) => { let most = 0; for (let y = 0; y < image.height; y++) { const i = (y * image.width + x) * 4; most = Math.max(most, Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2])); } return most; });
}, (await page.screenshot({ clip, caret: 'hide' })).toString('base64'));

// Volet ouvert : une surface en relief posée au bord du contenu garde toute son ombre ; la bascule rogne tant que la hauteur bouge.
for (const theme of [['relief-clair', 'default'], ['relief-sombre', 'dark']]) {
  const { context, page } = await open('layout-disclosure--expanded', { theme });
  await page.evaluate(() => {
    document.querySelector('.lc-collapse__body').innerHTML = '<div id="probe" style="block-size:60px;border-radius:16px;background:var(--lc-sys-color-surface-raised);box-shadow:var(--lc-sys-relief-raised)"></div>';
    document.querySelector('lc-disclosure').style.margin = '40px';
  });
  await calm(page, 200);
  const shadow = await page.evaluate(() => {
    const probe = document.getElementById('probe').getBoundingClientRect(); const cut = [];
    for (let e = document.getElementById('probe').parentElement; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e), r = e.getBoundingClientRect();
      if (s.overflowX !== 'visible' || s.overflowY !== 'visible') cut.push(`${e.className} ${Math.round(probe.left - r.left)} px`);
    }
    return cut;
  });
  check(shadow.length === 0, `[${theme[0]}] volet ouvert : aucun ancêtre ne rogne l'ombre du contenu`, shadow.join(' · '));
  await context.close();
}
{
  const { context, page } = await open('layout-disclosure--expanded');
  const run = (label) => page.evaluate(async () => {
    const clip = document.querySelector('.lc-collapse__clip'); const seen = [];
    document.querySelector('lc-disclosure button[aria-expanded]').click();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    for (let i = 0; i < 200; i++) {
      const moving = clip.parentElement.getAnimations().some((a) => a.transitionProperty === 'grid-template-rows');
      if (!moving && i > 2) break;
      if (moving) seen.push(getComputedStyle(clip).overflowY);
      await new Promise(requestAnimationFrame);
    }
    await new Promise((r) => setTimeout(r, 100));
    return { seen: [...new Set(seen)], frames: seen.length, end: getComputedStyle(clip).overflowY, height: clip.offsetHeight };
  }, label);
  const close = await run(), again = await run();
  check(close.frames > 0 && close.seen.join() === 'hidden' && close.end === 'hidden' && close.height === 0, 'repli : le contenu reste rogné pendant et après', JSON.stringify(close));
  // La dernière image de la hauteur peut déjà être celle où le rognage part.
  check(again.frames > 0 && again.seen[0] === 'hidden' && again.end === 'visible' && again.height > 0, "ouverture : rogné pendant le mouvement, libre à l'arrivée", JSON.stringify(again));
  await context.close();
}
for (const story of ['layout-disclosure--expanded', 'layout-disclosure--accordion', 'layout-card--collapsible']) {
  const { context, page } = await open(story, { width: 320, motion: 'reduce' });
  for (const button of await page.locator('button[aria-expanded="false"]').all()) await button.click();
  await calm(page, 200);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(wide <= 0, `${story} : aucun débordement horizontal à 320 px, volets ouverts`, `${wide} px`);
  await context.close();
}

// Texte qui défile : aux premiers pixels du passage, la lettre qui sort s'estompe. À l'arrêt, le texte garde sa place.
for (const dir of ['ltr', 'rtl']) {
  const { context, page } = await open('qa-motion-text-scroll-acceptance--scroll');
  await page.evaluate((value) => { const e = document.getElementById('x-once'); e.dir = value; e.textContent = value === 'rtl' ? 'הההההההההההההההההההההההההההההההה' : 'HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH'; e.scrollIntoView({ block: 'center' }); }, dir);
  await page.waitForTimeout(400);
  const still = await page.evaluate(() => {
    const e = document.getElementById('x-once'); e.getAnimations().forEach((a) => a.cancel());
    const left = () => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return [b.left, b.right]; };
    e.classList.remove('lc-truncate--scrolling'); const before = left(), width = e.clientWidth; e.classList.add('lc-truncate--scrolling');
    const after = left(); const s = getComputedStyle(e);
    return { before, after, width, inner: e.clientWidth - parseFloat(s.paddingInlineStart) - parseFloat(s.paddingInlineEnd), box: e.getBoundingClientRect().toJSON() };
  });
  check(still.before.every((x, i) => Math.abs(x - still.after[i]) < 0.6) && Math.abs(still.width - still.inner) < 0.6, `[${dir}] à l'arrêt, le défilement ne déplace pas le texte`, JSON.stringify(still));
  const sharp = [];
  for (let shift = 4; shift <= 12; shift++) { // dès 4 px le premier jambage a passé le bord
    // La directive retire la classe si elle se remesure entre deux captures : reposée à chaque pas.
    await page.evaluate((px) => { const e = document.getElementById('x-once'); e.getAnimations().forEach((x) => x.cancel()); e.classList.add('lc-truncate--scrolling'); e.style.textIndent = `${-px}px`; }, shift);
    const { box } = still;
    const line = await columns(page, { x: dir === 'ltr' ? box.x - 6 : box.right - 34, y: box.y, width: 40, height: box.height });
    if (dir === 'rtl') line.reverse();
    const most = Math.max(...line), first = line.find((v) => v > most * 0.06);
    if (first > most * 0.5) sharp.push(`${shift}px : ${Math.round((first / most) * 100)} %`);
  }
  check(sharp.length === 0, `[${dir}] en défilement, aucune lettre coupée net au bord de début`, sharp.join(' · '));
  await context.close();
}

await browser.close();
server.close();
process.exit(failures ? 1 : 0);
