// Bords par rôle d'un thème en relief (docs/specs/2026-12-theme-relief-surfaces.md §5, CA-16 à CA-19), en navigateur réel, sous les deux thèmes d'exemple (packages/tokens/test-fixtures/relief-*.tokens.json).
//   node tools/qa/relief-edges-browser.mjs [--browser chromium|webkit]   Storybook statique (STORYBOOK_DIR ou dist/storybook)
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDtcg, renderThemeCss } from '../../packages/tokens/theme/index.js';
import { engine, launch } from './launch.mjs';
import { PAINTED } from './painted.mjs';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

const THEMES = [['relief-clair', 'default'], ['relief-sombre', 'dark']].map(([name, base]) => {
  const source = JSON.parse(readFileSync(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8'));
  return { name, base, css: renderThemeCss({ ...fromDtcg(source, { name, extends: base }), name, extends: base }) };
});

/** Couleurs et ombres des rôles, puis bords et ombre des éléments visibles ; `P` rend la valeur calculée d'une déclaration. */
const INIT = () => {
  window.P = (prop, value) => { const e = document.createElement('div'); e.style.borderStyle = 'solid'; e.style[prop] = value; document.body.append(e); const v = getComputedStyle(e)[prop]; e.remove(); return v; };
  window.look = (e) => { const s = getComputedStyle(e); return { border: s.borderTopColor, shadow: painted(e).shadow, opacity: s.opacity }; };
};
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })).newPage();
await page.addInitScript(PAINTED);
await page.addInitScript(INIT);
await page.clock.setFixedTime(new Date('2026-12-15T10:00:00Z'));

async function open(story, theme) {
  await page.emulateMedia({ media: null, contrast: null, forcedColors: null });
  await page.goto(`${server.base}/iframe.html?id=${story}&viewMode=story&globals=theme:${theme.base}`);
  await page.waitForSelector('body.sb-show-main #storybook-root > *', { timeout: 20000 });
  await page.addStyleTag({ content: theme.css });
  await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme.name);
  await calm(page);
}
const roles = () => page.evaluate(() => Object.fromEntries(Object.entries({
  raised: ['boxShadow', 'var(--lc-sys-relief-raised, none)'], pressed: ['boxShadow', 'var(--lc-sys-relief-pressed, none)'], field: ['boxShadow', 'var(--lc-input-shadow, var(--lc-sys-relief-pressed, none))'],
  raisedEdge: ['borderTopColor', 'var(--lc-sys-relief-raised-edge)'], strong: ['borderTopColor', 'var(--lc-sys-color-border-strong)'], soft: ['borderTopColor', 'var(--lc-sys-color-border)'],
  layer: ['borderTopColor', 'var(--lc-sys-material-layer-edge-border)'], shadow3: ['boxShadow', 'var(--lc-sys-shadow-3)'], shadow4: ['boxShadow', 'var(--lc-sys-shadow-4)'],
  error: ['borderTopColor', 'var(--lc-sys-color-error)'], primary: ['borderTopColor', 'var(--lc-sys-color-primary)'],
}).map(([name, [prop, value]]) => [name, window.P(prop, value)])));
/** Après la transition de couleur du bord (150 ms), sinon la valeur lue est intermédiaire. */
const look = async (selector) => { await calm(page, 100); return page.locator(selector).first().evaluate((e) => window.look(e)); };
const CLEAR = /^rgba\(\d+, \d+, \d+, 0\)$/;

// CA-16 : ce qui sort. Chaque élément visible qui porte l'ombre `relief.raised` a le bord de ce rôle, ou aucun ; jamais un trait gris.
const RAISED = ['forms-icon-picker--playground', 'forms-list-editor--playground', 'buttons-button--variants', 'buttons-button--states', 'buttons-button--pressed', 'data-data-table--active-filters', 'data-data-table--always-chips', 'data-filter-bar--active', 'forms-choice-card--playground', 'forms-choice-card--disabled', 'forms-date-range-input--closed-empty', 'forms-date-input--calendar-states', 'forms-form-field--complete-form', 'forms-switch--states'];
// CA-17 : ce qui est creux, sans trait au repos ; le trait revient dans chacun des trois replis.
const HOLLOW = [
  ['forms-form-field--complete-form', 'input.lc-input:not(:disabled, .lc-input--invalid)', 'field'], ['forms-form-field--complete-form', '.lc-select:not(:disabled, .lc-select--invalid)', 'field'],
  ['forms-combobox--playground', '.lc-combobox__frame', 'field'], ['forms-message-composer--playground', '.lc-message-composer__box', 'field'],
  ['forms-file-upload--empty', '.lc-file-upload__zone'],
];
const FLAT = [['contraste élevé', { contrast: 'more' }], ['couleurs forcées', { forcedColors: 'active' }], ['impression', { media: 'print' }]].filter(([, media]) => !(media.forcedColors && engine === 'webkit'));

for (const theme of THEMES) {
  let raised = 0;
  for (const story of RAISED) {
    await open(story, theme);
    const found = await page.evaluate(({ raised, strong, soft }) => [...document.querySelectorAll('body *')].filter((e) => e.checkVisibility() && painted(e).shadow.includes(raised)).map((e) => {
      const s = getComputedStyle(e);
      const sides = ['Top', 'Right', 'Bottom', 'Left'].filter((side) => s[`border${side}Style`] !== 'none' && parseFloat(s[`border${side}Width`]) > 0).map((side) => s[`border${side}Color`]);
      return { who: `${e.tagName.toLowerCase()}.${e.className}`, grey: sides.some((color) => color === strong || color === soft) };
    }), await roles());
    raised += found.length;
    check(found.every((e) => !e.grey), `CA-16 ${theme.name} ${story} : aucune surface sortie ne garde un trait gris`, found.filter((e) => e.grey).map((e) => e.who).slice(0, 4).join(' ; '));
  }
  check(raised > 20, `CA-16 ${theme.name} : des surfaces sorties ont bien été lues`, `${raised}`);

  for (const [story, selector, hollow = 'pressed'] of HOLLOW) {
    await open(story, theme);
    const role = await roles();
    const rest = await look(selector);
    check(CLEAR.test(rest.border) && rest.shadow.includes(role[hollow]), `CA-17 ${theme.name} ${selector} : creux, sans trait au repos`, JSON.stringify(rest));
    for (const [name, media] of FLAT) {
      await page.emulateMedia(media);
      const flat = await look(selector);
      check(!CLEAR.test(flat.border) && !flat.shadow.includes('inset') && (media.forcedColors || flat.border === (await roles()).strong), `CA-17 ${theme.name} ${selector} : ${name}, trait franc et aucun creux`, JSON.stringify(flat));
      await page.emulateMedia({ media: null, contrast: null, forcedColors: null });
    }
  }

  // CA-18 : la couleur ne dit qu'un état ; un désactivé ne sort pas et garde un signe.
  await open('forms-form-field--complete-form', theme);
  let role = await roles();
  const input = page.locator('input.lc-input:not(:disabled)').first();
  await input.evaluate((e) => { e.classList.add('lc-input--invalid'); });
  let state = await look('input.lc-input--invalid');
  check(state.border === role.error && state.shadow.includes(role.field), `CA-18 ${theme.name} : champ en erreur, trait d'erreur et creux`, JSON.stringify(state));
  await input.evaluate((e) => { e.classList.remove('lc-input--invalid'); });
  await page.keyboard.press('Tab');
  await input.focus();
  const outline = await input.evaluate((e) => { const s = getComputedStyle(e); return `${s.outlineStyle} ${s.outlineWidth}`; });
  check(/^solid [1-9]/.test(outline), `CA-18 ${theme.name} : champ au focus, anneau visible`, outline);
  await input.evaluate((e) => { e.blur(); e.disabled = true; });
  state = await look('input.lc-input:disabled');
  check(Number(state.opacity) < 1, `CA-18 ${theme.name} : champ désactivé, pâle`, JSON.stringify(state));
  await open('buttons-button--variants', theme);
  role = await roles();
  const button = '.lc-button--outline.lc-button--neutral';
  state = await look(button);
  check(state.border === role.raisedEdge && state.shadow.includes(role.raised), `CA-18 ${theme.name} : bouton à contour, bord de ce qui sort`, JSON.stringify(state));
  await page.locator(button).first().evaluate((e) => { e.disabled = true; });
  state = await look(button);
  check(state.border === role.strong && state.shadow === 'none', `CA-18 ${theme.name} : bouton à contour désactivé, à plat avec son filet`, JSON.stringify(state));
  await open('forms-choice-card--playground', theme);
  role = await roles();
  await page.locator('.lc-choice-card__label').first().click();
  await calm(page);
  state = await look('.lc-choice-card__label:has(:checked)');
  check(state.border === role.primary && state.shadow.includes(role.pressed), `CA-18 ${theme.name} : carte choisie, trait de couleur et creux`, JSON.stringify(state));

  // CA-19 : ce qui flotte. Trait fin de la couche, ombre sombre seule ; trait franc dans les replis.
  const FLOATING = [
    ['navigation-menu--playground', '.lc-menu-panel', 'shadow3', () => page.locator('#storybook-root button').first().click()],
    ['forms-combobox--playground', '.lc-combobox-panel', 'shadow3', async () => { await page.locator('#storybook-root input').first().click(); await page.keyboard.press('ArrowDown'); }],
    ['forms-date-input--playground', '.lc-calendar', 'shadow3', () => page.locator('#storybook-root button').first().click()],
    ['overlays-toggletip--playground', '.lc-toggletip__box', null, () => page.locator('#storybook-root button').first().click()],
    ['feedback-toast--playground', '.lc-toast', 'shadow3', () => page.locator('#storybook-root button').first().click()],
    ['overlays-dialog--playground', '.cdk-overlay-pane lc-dialog', 'shadow4', () => page.locator('#storybook-root button').first().click()],
    ['overlays-sheet--playground', '.lc-sheet__dialog', 'shadow4', () => page.locator('#storybook-root button').first().click()],
  ];
  for (const [story, selector, level, action] of FLOATING) {
    await open(story, theme);
    await action();
    await page.waitForSelector(selector, { timeout: 5000 });
    await calm(page);
    const wanted = await roles();
    const now = await look(selector);
    const single = (now.shadow.match(/rgba?\(/g) ?? []).length === 1 && !now.shadow.includes('inset');
    check(now.border === wanted.layer && single && (!level || now.shadow === wanted[level]), `CA-19 ${theme.name} ${selector} : trait fin de la couche et une seule ombre`, JSON.stringify(now));
    await page.emulateMedia({ contrast: 'more' });
    const flat = await look(selector);
    check(flat.border === (await roles()).strong, `CA-19 ${theme.name} ${selector} : contraste élevé, trait franc`, JSON.stringify(flat));
  }
}
await browser.close();
server.close();
process.exit(failures ? 1 : 0);
