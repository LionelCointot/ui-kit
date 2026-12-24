// lc-segmented-control sans `fullWidth` : la largeur est celle du contenu, coche comprise, et ne change pas avec le choix (Chromium, Storybook statique ; STORYBOOK_DIR pour une autre construction).
//   node tools/qa/segmented-width-browser.mjs
// Stories : Forms/Segmented control (Playground en `medium` et `small`, WithIcons, Animation) et FourOptions360px pour le conteneur trop étroit.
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

await browser.close();
server.close();
process.exit(failures ? 1 : 0);
