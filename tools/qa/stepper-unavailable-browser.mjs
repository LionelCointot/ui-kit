// docs/specs/2026-12-etape-indisponible-et-selecteur-de-theme.md, CA-10 : la raison d'une étape indisponible se lit (Chromium, Storybook statique ; STORYBOOK_DIR pour une autre construction).
//   node tools/qa/stepper-unavailable-browser.mjs
// Story : navigation-stepper--unavailable-step (forme `default`, étape 4 « Bientôt ») ; référence : la mention « Facultative » de navigation-stepper--optional. Clair et sombre, 1 280 px.
// Limite : la story ne montre pas la forme `rail`, et à 360 px la forme compacte n'affiche que l'étape en cours (aucune raison visible à mesurer).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';
import { launch } from './launch.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'), { base: null });
const browser = await launch();
let failures = 0;
const check = (name, ok, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${name}${ok ? '' : ` : ${detail}`}`); };

/** Opacité effective d'un élément : produit des opacités de l'élément et de ses ancêtres jusqu'à l'hôte `lc-stepper` compris ; couleur calculée. */
const measure = (page, selector) => page.locator(selector).first().evaluate((el) => {
  let opacity = 1;
  for (let node = el; node; node = node.parentElement) { opacity *= Number(getComputedStyle(node).opacity); if (node.localName === 'lc-stepper') break; }
  return { opacity, color: getComputedStyle(el).color, text: el.textContent.trim() };
});

for (const theme of ['default', 'dark']) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const open = async (id) => {
    const page = await context.newPage();
    await page.goto(`${server.base}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`);
    await page.waitForSelector('lc-stepper .lc-stepper__item', { state: 'attached', timeout: 15000 });
    await calm(page, 100);
    return page;
  };
  const optional = await measure(await open('navigation-stepper--optional'), '.lc-stepper__optional');
  const page = await open('navigation-stepper--unavailable-step');
  const item = '.lc-stepper__item--unavailable';
  const note = await measure(page, `${item} .lc-stepper__optional`);
  const marker = await measure(page, `${item} .lc-stepper__marker`);
  const name = await measure(page, `${item} .lc-stepper__name`);
  const dimmed = Number(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--lc-sys-state-disabled-opacity')));
  const label = `CA-10 ${theme === 'dark' ? 'sombre' : 'clair'}`;
  check(`${label} la mention « Bientôt » est affichée`, note.text === 'Bientôt', note.text);
  check(`${label} la mention est à pleine opacité (produit des opacités jusqu'à l'hôte = 1)`, note.opacity === 1, String(note.opacity));
  check(`${label} la mention a la couleur de « Facultative » d'une étape normale`, note.color === optional.color && optional.opacity === 1, `${note.color} contre ${optional.color} (opacité ${optional.opacity})`);
  check(`${label} le cercle de l'étape reste estompé (--lc-sys-state-disabled-opacity)`, dimmed > 0 && dimmed < 1 && Math.abs(marker.opacity - dimmed) < 0.01, `${marker.opacity} attendu ${dimmed}`);
  check(`${label} le nom de l'étape reste estompé`, Math.abs(name.opacity - dimmed) < 0.01, `${name.opacity} attendu ${dimmed}`);
  await context.close();
}
await browser.close();
server.close();
process.exit(failures ? 1 : 0);
