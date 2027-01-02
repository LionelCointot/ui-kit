// Choix multiple (lc-multiselect, fiche K-03) : dans un tiroir, une feuille en tiroir et une feuille du téléphone (story QA/Overlays/Drawer) :
// liste au-dessus, reste ouverte, clavier, Échap et toucher à côté gardent les choix sans fermer ce qui porte le champ, pas de clavier au doigt, 44 px.
// CAPTURES=<dossier> : captures bureau et téléphone.
//   node tools/qa/multiselect-browser.mjs        Storybook statique (STORYBOOK_DIR ou dist/storybook)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';
import { calm } from './wait.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const count = (page, selector) => page.locator(selector).count();
const PANEL = '.lc-multiselect-panel';

for (const [opener, surface, width] of [
  ['#medium', '.lc-drawer-panel--floating', 1280], ['#sheet', 'lc-sheet dialog[open]', 1280],
  ['#medium', 'lc-sheet-presenter > lc-sheet > dialog[open]', 390], ['#sheet', 'lc-sheet dialog[open]', 390],
]) {
  const phone = width === 390;
  const name = `${opener === '#sheet' ? 'lc-sheet' : 'dialogue'} à ${width} px`;
  const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: 'reduce', hasTouch: phone, isMobile: phone });
  const page = await context.newPage();
  await page.goto(`${server.base}/iframe.html?id=qa-overlays-drawer--acceptance&viewMode=story`);
  await page.waitForSelector(opener, { timeout: 20000 });
  const act = (locator) => (phone ? locator.tap() : locator.click());
  await act(page.locator(opener));
  await page.waitForSelector(surface);
  await calm(page);
  const trigger = page.locator(`${surface} #many button`).first();
  await trigger.scrollIntoViewIfNeeded();
  await act(trigger);
  await page.waitForSelector(PANEL);
  await calm(page);
  const focused = () => page.evaluate(() => document.activeElement.getAttribute('role') + ' ' + document.activeElement.tagName);
  check(await focused() === (phone ? 'listbox UL' : 'combobox INPUT'), `${name} : ${phone ? 'la liste a le focus, pas la recherche (pas de clavier)' : 'la recherche a le focus'}`, await focused());
  const options = page.locator(`${PANEL} [role="option"]`);
  const sizes = await page.evaluate((s) => [...document.querySelectorAll(`${s} [role="option"], ${s} [role="checkbox"], ${s} .lc-multiselect-panel__search`)].map((e) => e.getBoundingClientRect().height), PANEL);
  check(sizes.every((h) => h >= 44) && (!phone || (await trigger.boundingBox()).height >= 44), `${name} : zones de 44 px`, `${sizes} / champ ${(await trigger.boundingBox()).height}`);
  await act(options.nth(0));
  await act(options.nth(2));
  await calm(page);
  check(await count(page, PANEL) === 1 && (await trigger.textContent()).trim() === '2 villes', `${name} : la liste reste ouverte, le champ dit le nombre`, await trigger.textContent());
  if (process.env.CAPTURES && opener === '#medium') await page.screenshot({ path: path.join(process.env.CAPTURES, `choix-multiple-${width}.png`) });
  await page.keyboard.press('Escape');
  await page.waitForFunction((s) => !document.querySelector(s), PANEL, { timeout: 5000 });
  await calm(page);
  check(await count(page, surface) === 1 && (await trigger.textContent()).trim() === '2 villes' && await page.textContent('#asked') === '0', `${name} : Échap ferme la liste seule, les choix restent`);
  await act(trigger);
  await page.waitForSelector(PANEL);
  await calm(page);
  check((await options.allTextContents()).map((t) => t.trim()).join() === 'Lyon,Nantes,Lille', `${name} : à la réouverture, les choix en tête`, (await options.allTextContents()).join());
  // À côté : dans la marge de la surface, à hauteur du panneau.
  const box = await page.locator(surface).first().boundingBox();
  const beside = [box.x + 6, Math.max(box.y, (await page.locator(PANEL).boundingBox()).y) + 40];
  if (phone) await page.touchscreen.tap(...beside);
  else await page.mouse.click(...beside);
  await page.waitForFunction((s) => !document.querySelector(s), PANEL, { timeout: 5000 }).catch(() => undefined);
  await calm(page);
  check(await count(page, PANEL) === 0 && await count(page, surface) === 1 && (await trigger.textContent()).trim() === '2 villes', `${name} : toucher à côté ferme la liste seule, les choix restent`);
  // « Tout sélectionner » : trois états, au clavier, sur les résultats de la recherche.
  await act(trigger);
  await page.waitForSelector(PANEL);
  await calm(page);
  const all = page.locator(`${PANEL} [role="checkbox"]`);
  check(await all.getAttribute('aria-checked') === 'mixed', `${name} : « Tout sélectionner » à demi coché`);
  await page.locator(`${PANEL} .lc-multiselect-panel__search`).focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await calm(page);
  check(await all.getAttribute('aria-checked') === 'true' && (await trigger.textContent()).trim() === '3 villes', `${name} : Tab puis Espace cochent tout`, await trigger.textContent());
  await page.keyboard.press('Enter');
  await calm(page);
  await page.locator(`${PANEL} .lc-multiselect-panel__search`).fill('Li');
  await calm(page);
  await act(all);
  await calm(page);
  check((await trigger.textContent()).trim() === 'Lille', `${name} : avec une recherche, seuls les résultats sont cochés`, await trigger.textContent());
  await context.close();
}

await browser.close();
server.close();
process.exit(failures > 0 ? 1 : 0);
