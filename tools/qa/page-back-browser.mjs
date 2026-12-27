// Retour à côté du titre (docs/specs/2026-12-duree-des-toasts-et-retour-de-page.md, CA-4 et CA-5), Chromium et WebKit, Storybook statique dist/storybook (STORYBOOK_DIR).
//   node tools/qa/page-back-browser.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './launch.mjs';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'), { base: null });
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

async function open(story, width) {
  const context = await browser.newContext({ viewport: { width, height: 800 } });
  const page = await context.newPage();
  await page.goto(`${server.base}/iframe.html?id=qa-layout-page-retour--${story}&viewMode=story`);
  await page.waitForSelector('lc-page h1');
  await calm(page);
  return { context, page };
}

for (const width of [360, 1280]) {
  const { context, page } = await open('titles', width);
  const pages = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('lc-page')].map((host) => {
    const rect = (selector) => host.querySelector(selector)?.getBoundingClientRect().toJSON();
    return [host.id, {
      header: rect('header'), title: rect('h1'), line: parseFloat(getComputedStyle(host.querySelector('h1')).lineHeight), button: rect('a[lcPageBack]'),
      starts: ['h1', '.lc-page__line', '.lc-page__description'].map((s) => rect(s)?.left).filter((x) => x !== undefined),
      overflow: document.documentElement.scrollWidth - innerWidth,
    }];
  })));
  for (const id of ['short', 'long']) {
    const { button, title, line, starts, overflow, header } = pages[id];
    const detail = JSON.stringify(pages[id]);
    check(button.width >= 44 && button.height >= 44, `CA-4 ${width} px ${id} : cible de 44 px`, detail);
    check(Math.abs((button.top + button.bottom) / 2 - (title.top + line / 2)) < 1.5, `CA-4 ${width} px ${id} : retour centré sur la première ligne du titre`, detail);
    check(starts.every((left) => left >= button.right) && button.left >= header.left - 0.5 && overflow <= 0, `CA-4 ${width} px ${id} : titre, trait et description à droite du retour, sans débordement`, detail);
  }
  if (width === 360) check(pages.long.title.height > pages.long.line * 1.5, 'CA-4 360 px long : le titre passe à la ligne', JSON.stringify(pages.long));
  check(Math.abs(pages.none.title.left - pages.none.header.left) < 0.5, `CA-4 ${width} px sans retour : le titre garde le bord de l'en-tête`, JSON.stringify(pages.none));
  await context.close();
}

{
  const { context, page } = await open('shell', 360);
  const state = () => page.evaluate(() => {
    const shown = (selector) => [...document.querySelectorAll(selector)].filter((e) => !e.closest('[data-lc-page-copy]') && e.checkVisibility()).length;
    return { shellBack: shown('.lc-shell__back'), pageBack: shown('a[lcPageBack]'), brand: shown('[lcShellBrand]') };
  });
  // Relevé dès que la nouvelle page est là, copie figée de la précédente comprise, puis au calme.
  const go = async (link, title, expected, label) => {
    await page.locator(`#${link}:not([data-lc-page-copy] *)`).click();
    await page.waitForFunction((t) => [...document.querySelectorAll('lc-page h1')].some((h) => !h.closest('[data-lc-page-copy]') && h.textContent.includes(t)), title);
    const during = await state();
    await calm(page);
    const after = await state();
    check([during, after].every((s) => JSON.stringify(s) === JSON.stringify(expected)), label, JSON.stringify({ during, after }));
  };
  await go('to-back', 'Détail', { shellBack: 0, pageBack: 1, brand: 1 }, 'CA-5 sous-page avec retour : un seul retour, marque visible');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForSelector('.lc-shell__title--shown', { timeout: 5000 }).catch(() => {});
  await calm(page);
  const scrolled = await state();
  check(scrolled.shellBack === 1, 'CA-5 page défilée, titre dans l\'en-tête : le retour de l\'en-tête revient', JSON.stringify(scrolled));
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForSelector('.lc-shell__title--shown', { state: 'detached', timeout: 5000 });
  await go('to-plain','Sans retour', { shellBack: 1, pageBack: 0, brand: 0 }, 'CA-5 vers une sous-page sans retour, copie de la précédente comprise : retour de l\'en-tête, marque cachée');
  await context.close();
}

await browser.close();
server.close();
process.exit(failures ? 1 : 0);
