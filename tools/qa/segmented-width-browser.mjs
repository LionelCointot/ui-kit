// lc-segmented-control sans `fullWidth` : la largeur est celle du contenu et ne change pas avec le choix (Chromium, Storybook statique ; STORYBOOK_DIR pour une autre construction).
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
check('conteneur trop étroit : un libellé coupé prend toute la place de son segment (rien n\'est gardé à côté)', cutUnchosen.length > 0 && cutUnchosen.every((s) => Math.abs(s.spare) < 0.5), JSON.stringify(cutUnchosen));

// Mise en page d'avant le correctif du 2026-12-24 (e7f203d), rejouée dans la page : segments en flex à base nulle, coche sur l'option choisie sans icône.
const FORMER_LAYOUT = `
  lc-segmented-control { display: inline-flex !important; }
  .lc-segmented-control__option { flex: 1 1 0; min-width: 0; }
  .lc-segmented-control__option[aria-checked='true']:not(:has(> lc-icon))::before { content: ''; flex: none; width: var(--lc-icon-size); }`;

/** Le contrôle dans chaque conteneur de QA/Segmented width, option par option : largeur, largeur visible du libellé choisi, dépassement du conteneur. */
async function measureContexts(count, width, former = false) {
  const page = await browser.newPage({ viewport: { width, height: 1200 }, reducedMotion: 'reduce' });
  await page.goto(`${server.base}/iframe.html?id=qa-segmented-width--contexts&viewMode=story&args=count:${count}`);
  await page.locator('lc-segmented-control button').first().waitFor({ timeout: 15000 });
  if (former) await page.addStyleTag({ content: FORMER_LAYOUT });
  const states = [];
  for (let i = 0; i < count; i++) {
    for (const control of await page.locator('lc-segmented-control').all()) await control.locator('button').nth(i).evaluate((button) => button.click());
    await calm(page, 50);
    states.push(...await page.locator('[data-context]').evaluateAll((boxes) => boxes.map((box) => {
      const host = box.querySelector('lc-segmented-control');
      const label = host.querySelector('[aria-checked="true"] .lc-truncate');
      return {
        context: box.dataset.context, chosen: label.textContent, width: host.getBoundingClientRect().width, visible: label.getBoundingClientRect().width, cut: label.scrollWidth > label.clientWidth,
        overflow: Math.max(0, host.getBoundingClientRect().right - box.getBoundingClientRect().right, box.scrollWidth - box.clientWidth),
      };
    })));
  }
  await page.close();
  return states;
}

// Sept conteneurs, à 1440 px (barre, tableau et colonne de 500 px) et à 360 px : jamais pire que l'ancienne mise en page.
for (const width of [1440, 360]) {
  for (const count of [2, 3, 4]) {
    const now = await measureContexts(count, width);
    const former = await measureContexts(count, width, true);
    const worse = (test) => now.map((state, i) => ({ now: state, former: former[i] })).filter(({ now: n, former: f }) => !test(n, f));
    const name = `${count} options, ${width === 360 ? 'écran de 360 px' : 'barre de 500 px'}`;
    const overflows = worse((n, f) => n.overflow <= f.overflow + 0.5);
    check(`${name} : ne déborde pas plus qu'avant`, now.length === 7 * count && overflows.length === 0, JSON.stringify(overflows));
    const hidden = worse((n, f) => n.visible >= f.visible - 0.5 && n.visible > 0);
    check(`${name} : libellé choisi jamais moins visible qu'avant, jamais à zéro`, now.length === 7 * count && hidden.length === 0, JSON.stringify(hidden));
    // Non garanti, donc non contrôlé : à côté d'un texte (barre, tableau, colonne `min-content`), le contrôle peut rester à sa largeur minimale et couper le libellé choisi alors que la place existe.
    if (width === 360 && count > 2) continue;
    const alone = now.filter((s) => s.context === 'bloc' || s.context.startsWith('grille'));
    check(`${name} : seul dans son conteneur, libellé choisi entier`, alone.length === 3 * count && alone.every((s) => !s.cut), JSON.stringify(alone));
  }
}

// Couleurs forcées (pastille non peinte) et contraste élevé (pastille trop proche de la piste) : un contour marque le choix.
for (const [name, media] of [['couleurs forcées', { forcedColors: 'active' }], ['contraste élevé', { contrast: 'more' }]]) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 700 }, reducedMotion: 'reduce', ...media });
  await page.goto(`${server.base}/iframe.html?id=forms-segmented-control--playground&viewMode=story`);
  await page.locator('lc-segmented-control button').first().waitFor({ timeout: 15000 });
  const outlines = await page.locator('lc-segmented-control button').evaluateAll((buttons) => buttons.map((button) => {
    const style = getComputedStyle(button);
    return { chosen: button.ariaChecked === 'true', style: style.outlineStyle, width: parseFloat(style.outlineWidth), color: style.outlineColor };
  }));
  check(`${name} : le segment choisi, et lui seul, est entouré`, outlines.length > 1 && outlines.every((o) => (o.style === 'solid' && o.width >= 2 && !o.color.endsWith(', 0)')) === o.chosen), JSON.stringify(outlines));
  // Au clavier, l'anneau de focus (vers l'extérieur) remplace ce contour (vers l'intérieur) : sinon le focus du segment choisi ne se verrait pas.
  await page.keyboard.press('Tab');
  await page.waitForTimeout(100); // en mouvement réduit, une transition de 0,01 ms rend encore l'ancien contour dans l'image de la touche
  const focused = await page.evaluate(() => { const style = getComputedStyle(document.activeElement); return { chosen: document.activeElement.ariaChecked, style: style.outlineStyle, offset: parseFloat(style.outlineOffset) }; });
  check(`${name} : l'anneau de focus se voit sur le segment choisi`, focused.chosen === 'true' && focused.style === 'solid' && focused.offset >= 0, JSON.stringify(focused));
  await page.close();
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
