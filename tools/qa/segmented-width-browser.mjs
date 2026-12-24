// lc-segmented-control sans `fullWidth` : la largeur est celle du contenu, coche comprise, et ne change pas avec le choix (Chromium, Storybook statique ; STORYBOOK_DIR pour une autre construction).
//   node tools/qa/segmented-width-browser.mjs
// Stories : Forms/Segmented control (Playground en `medium` et `small`, WithIcons, Animation) et FourOptions360px pour le conteneur trop étroit ;
// QA/Segmented width pour le contrôle placé à côté d'un texte (barre, tableau, colonne `min-content`) ; Forms/Form field (CompleteForm) à 360 px.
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

/** Une mesure par option choisie tour à tour : largeur du contrôle et des segments, libellés coupés, place libre dans chaque segment. */
async function measureEachChoice(story, width, args = '') {
  const context = await browser.newContext({ viewport: { width, height: 700 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${server.base}/iframe.html?id=forms-segmented-control--${story}&viewMode=story${args}`);
  const control = page.locator('lc-segmented-control').first();
  await control.locator('button').first().waitFor({ timeout: 15000 });
  await calm(page, 100);
  const states = [];
  for (let i = 0; i < (await control.locator('button').count()); i++) {
    await control.locator('button').nth(i).click();
    await calm(page, 50);
    states.push(await control.evaluate((host) => {
      const widthOf = (el) => el.getBoundingClientRect().width;
      return {
        width: widthOf(host),
        overflow: host.getBoundingClientRect().right - host.parentElement.getBoundingClientRect().right,
        segments: [...host.querySelectorAll('button')].map((button) => {
          const style = getComputedStyle(button);
          const label = button.querySelector('.lc-truncate');
          const icon = button.querySelector('lc-icon');
          const inner = widthOf(button) - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
          const taken = widthOf(label) + (icon ? widthOf(icon) + parseFloat(style.columnGap) : 0);
          return { label: label.textContent, chosen: button.ariaChecked === 'true', width: widthOf(button), cut: label.scrollWidth > label.clientWidth, spare: inner - taken };
        }),
      };
    }));
  }
  await context.close();
  return states;
}

for (const [story, args, name] of [['playground', '', 'medium'], ['playground', '&args=size:small', 'small'], ['with-icons', '', 'avec icônes'], ['animation', '', 'quatre options']]) {
  for (const width of name === 'quatre options' ? [1440] : [1440, 390, 360]) {
    const states = await measureEachChoice(story, width, args);
    const segments = states.flatMap((state) => state.segments);
    const widths = states.map((state) => state.width);
    const label = `${name}, ${width} px`;
    check(`${label} : aucun libellé coupé, quel que soit le choix`, segments.every((s) => !s.cut), segments.filter((s) => s.cut).map((s) => s.label).join(', '));
    check(`${label} : la largeur ne saute pas au changement de choix`, Math.max(...widths) - Math.min(...widths) < 0.5, widths.join(' / '));
    check(`${label} : segments de largeur égale`, Math.max(...segments.map((s) => s.width)) - Math.min(...segments.map((s) => s.width)) < 0.5, segments.map((s) => s.width).join(' / '));
    check(`${label} : le segment le plus long ne garde aucune place en trop une fois choisi`, Math.min(...segments.filter((s) => s.chosen).map((s) => s.spare)) < 1, JSON.stringify(segments));
  }
}

const narrow = await measureEachChoice('four-options-360-px', 360);
check('conteneur trop étroit : le contrôle ne dépasse pas', narrow.every((s) => s.overflow <= 0.5), narrow.map((s) => s.overflow).join(' / '));
const cutUnchosen = narrow.flatMap((s) => s.segments).filter((s) => s.cut && !s.chosen);
check('conteneur trop étroit : un libellé coupé prend toute la place de son segment (rien n\'est gardé pour la coche)', cutUnchosen.length > 0 && cutUnchosen.every((s) => Math.abs(s.spare) < 0.5), JSON.stringify(cutUnchosen));

/** Le contrôle dans chaque conteneur de QA/Segmented width, option par option : largeur, libellé choisi coupé, dépassement du conteneur. */
async function measureContexts(count, width) {
  const page = await browser.newPage({ viewport: { width, height: 1200 }, reducedMotion: 'reduce' });
  await page.goto(`${server.base}/iframe.html?id=qa-segmented-width--contexts&viewMode=story&args=count:${count}`);
  await page.locator('lc-segmented-control button').first().waitFor({ timeout: 15000 });
  const states = [];
  for (let i = 0; i < count; i++) {
    for (const control of await page.locator('lc-segmented-control').all()) await control.locator('button').nth(i).evaluate((button) => button.click());
    await calm(page, 50);
    states.push(...await page.locator('[data-context]').evaluateAll((boxes) => boxes.map((box) => {
      const host = box.querySelector('lc-segmented-control');
      const label = host.querySelector('[aria-checked="true"] .lc-truncate');
      return {
        context: box.dataset.context, chosen: label.textContent, width: Math.round(host.getBoundingClientRect().width), cut: label.scrollWidth > label.clientWidth,
        overflow: Math.max(host.getBoundingClientRect().right - box.getBoundingClientRect().right, box.scrollWidth - box.clientWidth),
      };
    })));
  }
  await page.close();
  return states;
}

// Deux et trois options tiennent dans les 500 px de la barre : le texte voisin passe à la ligne, le contrôle garde la largeur qu'il a seul.
const BESIDE_TEXT = ['barre, enveloppe', 'cellule de tableau', 'colonne min-content'];
for (const count of [2, 3]) {
  const states = await measureContexts(count, 1440);
  const alone = Math.min(...states.filter((s) => s.context === 'bloc').map((s) => s.width));
  for (const context of BESIDE_TEXT) {
    const here = states.filter((s) => s.context === context);
    check(`${count} options, ${context} : à côté d'un texte long, le contrôle garde sa largeur`, here.length === count && here.every((s) => s.width >= alone), `${JSON.stringify(here)}, seul : ${alone}`);
    check(`${count} options, ${context} : libellé choisi entier`, here.every((s) => !s.cut), JSON.stringify(here));
  }
}
// À 360 px. Non garanti, donc non contrôlé : la barre elle-même, quand le contrôle et le mot le plus long du texte voisin ne tiennent pas de front (une barre sans `flex-wrap` déborde alors).
for (const count of [2, 3, 4]) {
  const states = await measureContexts(count, 360);
  const alone = states.filter((s) => !BESIDE_TEXT.includes(s.context));
  check(`${count} options, 360 px : aucun débordement (bloc, grille, enfant direct d'une barre)`, alone.length > 0 && alone.every((s) => s.overflow <= 0.5), JSON.stringify(alone));
  check(`${count} options, 360 px, à côté d'un texte : le contrôle ne dépasse pas la page à lui seul`, states.every((s) => s.width <= 328), JSON.stringify(states));
}

const form = await browser.newPage({ viewport: { width: 360, height: 900 }, reducedMotion: 'reduce' });
await form.goto(`${server.base}/iframe.html?id=forms-form-field--complete-form&viewMode=story`);
await form.locator('lc-segmented-control button').first().waitFor({ timeout: 15000 });
await calm(form, 100);
const pageWidth = await form.evaluate(() => document.documentElement.scrollWidth);
check('formulaire complet, 360 px : la page ne défile pas de côté', pageWidth <= 360, `${pageWidth} px`);
await form.close();

await browser.close();
server.close();
process.exit(failures ? 1 : 0);
