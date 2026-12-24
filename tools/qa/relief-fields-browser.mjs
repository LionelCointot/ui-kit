// Champs d'un thème en relief (docs/specs/2026-12-theme-relief-surfaces.md, CA-32 et CA-33) : creux propre (`input.shadow`), fond propre (`input.background`), leurs états, leurs contenants et leurs replis.
//   node tools/qa/relief-fields-browser.mjs [--browser chromium|webkit]   Storybook statique (STORYBOOK_DIR ou dist/storybook)
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDtcg, renderThemeCss } from '../../packages/tokens/theme/index.js';
import { engine, launch } from './launch.mjs';
import { withColouredHeader } from './coloured-header.mjs';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const load = (name, base, coloured = false) => {
  const source = JSON.parse(readFileSync(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8'));
  return { name, base, css: renderThemeCss({ ...fromDtcg(coloured ? withColouredHeader(source, base === 'dark' ? 'sombre' : 'clair') : source, { name, extends: base }), name, extends: base }) };
};
const DARK = load('relief-sombre', 'dark'), LIGHT = load('relief-clair', 'default');

const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })).newPage();
await page.clock.setFixedTime(new Date('2026-12-15T10:00:00Z'));
const NORMAL = { media: null, contrast: null, forcedColors: null };
async function open(story, theme) {
  await page.emulateMedia(NORMAL);
  await page.goto(`${server.base}/iframe.html?id=${story}&viewMode=story&globals=theme:${theme.base}`);
  await page.waitForSelector('body.sb-show-main #storybook-root > *', { timeout: 20000 });
  await page.addStyleTag({ content: theme.css });
  await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme.name);
  await calm(page);
}
/** Valeurs calculées d'une déclaration, lues sur la racine ou dans `scope`. */
const value = (prop, declaration, scope = 'body') => page.evaluate(([prop, declaration, scope]) => {
  const e = document.createElement('div'); e.style.borderStyle = 'solid'; e.style[prop] = declaration;
  document.querySelector(scope).append(e); const v = getComputedStyle(e)[prop]; e.remove(); return v;
}, [prop, declaration, scope]);
const look = async (selector) => { await calm(page, 100); return page.locator(selector).first().evaluate((e) => { const s = getComputedStyle(e); return { border: s.borderTopColor, shadow: s.boxShadow, fill: s.backgroundColor, clip: s.backgroundClip, opacity: Number(s.opacity) }; }); };
const CLEAR = /^rgba\(\d+, \d+, \d+, 0\)$/;
const j = JSON.stringify;

// Sorte, story, élément qui porte le cadre, classe d'erreur, classe de lecture seule (sans elle : attribut).
const FIELDS = [
  ['texte', 'forms-form-field--complete-form', 'input.lc-input', 'lc-input--invalid'],
  ['zone de texte', 'forms-form-field--complete-form', 'textarea.lc-input', 'lc-input--invalid'],
  ['liste', 'forms-form-field--complete-form', 'select.lc-select', 'lc-select--invalid', null],
  ['nombre', 'forms-number-fields--playground', 'lc-number-input', 'lc-field--invalid', 'lc-field--readonly'],
  ['date', 'forms-date-input--playground', 'lc-date-input', 'lc-field--invalid', 'lc-field--readonly'],
  ['mot de passe', 'forms-password-input--playground', 'lc-password-input', 'lc-field--invalid', 'lc-field--readonly'],
  ['combobox', 'forms-combobox--playground', '.lc-combobox__frame'],
  ['adresse', 'geography-commune-and-address-search--address', '.lc-combobox__frame'],
  ['message', 'forms-message-composer--playground', '.lc-message-composer__box', 'lc-message-composer__box--invalid', null],
];
const openField = async (story, selector, theme) => {
  await open(story, theme);
  // Aucune story ne montre une zone de texte seule : la même classe, sur l'élément natif.
  if (selector.startsWith('textarea')) await page.evaluate(() => { const e = document.createElement('textarea'); e.className = 'lc-input'; document.querySelector('#storybook-root').append(e); });
};

for (const [kind, story, selector, invalid, readonly] of FIELDS) {
  await openField(story, selector, DARK);
  const hollow = await value('boxShadow', 'var(--lc-input-shadow)'), fill = await value('backgroundColor', 'var(--lc-input-background)');
  const sunken = await value('backgroundColor', 'var(--lc-sys-color-surface-sunken)'), error = await value('borderTopColor', 'var(--lc-sys-color-error)');
  const field = page.locator(selector).first();
  let now = await look(selector);
  check(hollow.includes('inset') && now.shadow === hollow && now.fill === fill && now.clip.startsWith('padding-box') && CLEAR.test(now.border), `CA-32 ${kind} : creux et fond des champs, sans trait ni fond sous le bord`, j(now));
  await field.hover();
  now = await look(selector);
  check(now.shadow === hollow && now.fill === fill, `CA-32 ${kind} : survol, creux gardé`, j(now));
  await page.mouse.move(0, 0);
  await page.keyboard.press('Tab');
  await field.evaluate((e) => (e.matches('input, textarea, select') ? e : e.querySelector('input, textarea, [tabindex]')).focus());
  now = await look(selector);
  const outline = await field.evaluate((e) => getComputedStyle(e).outlineStyle);
  check(now.shadow === hollow && outline === 'solid', `CA-32 ${kind} : focus, anneau et creux`, `${outline} ${j(now)}`);
  await page.evaluate(() => document.activeElement?.blur());
  await field.evaluate((e, name) => { if (name) e.classList.add(name); else e.closest('lc-combobox').classList.add('lc-combobox--invalid'); }, invalid);
  now = await look(selector);
  check(now.shadow.startsWith(error) && now.shadow.endsWith(hollow) && now.fill === fill, `CA-32 ${kind} : erreur, anneau puis creux`, j(now));
  await field.evaluate((e, name) => { if (name) e.classList.remove(name); else e.closest('lc-combobox').classList.remove('lc-combobox--invalid'); }, invalid);
  if (readonly !== null) {
    await field.evaluate((e, name) => { if (name) e.classList.add(name); else if (e.matches('input, textarea')) e.readOnly = true; else e.closest('lc-combobox').classList.add('lc-combobox--readonly'); }, readonly);
    now = await look(selector);
    check(now.shadow === hollow && now.fill === sunken && now.clip === 'padding-box', `CA-32 ${kind} : lecture seule, creuse, fond de lecture seule sans trait`, j(now));
  }
  for (const [name, media] of [['contraste élevé', { contrast: 'more' }], ['couleurs forcées', { forcedColors: 'active' }], ['impression', { media: 'print' }]]) {
    if (media.forcedColors && engine === 'webkit') continue;
    await openField(story, selector, DARK);
    await page.emulateMedia(media);
    now = await look(selector);
    const raised = await value('backgroundColor', 'var(--lc-sys-color-surface-raised)');
    check(now.shadow === 'none' && now.clip.startsWith('border-box') && !CLEAR.test(now.border) && (media.forcedColors || now.fill === raised), `CA-32 ${kind} : ${name}, fond et trait du kit, aucun creux`, j(now));
  }
  await openField(story, selector, LIGHT);
  now = await look(selector);
  check(now.clip.startsWith('border-box') && now.shadow === await value('boxShadow', 'var(--lc-sys-relief-pressed)') && now.fill === await value('backgroundColor', 'var(--lc-sys-color-surface-raised)'), `CA-32 ${kind} : thème clair, sans jeton de champ, inchangé`, j(now));
}

// Remplissage automatique du navigateur : sa teinte couvre le cadre, le creux reste dessiné. Pseudo-classe forcée par le protocole de Chromium.
if (engine === 'chromium') {
  for (const [kind, story, selector] of [['texte', 'forms-form-field--complete-form', 'input.lc-input'], ['mot de passe', 'forms-password-input--playground', '.lc-field__input'], ['adresse', 'geography-commune-and-address-search--address', '.lc-combobox__input']]) {
    for (const theme of [DARK, LIGHT]) {
      await open(story, theme);
      const before = await look(selector);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
      const { root: tree } = await cdp.send('DOM.getDocument', { depth: -1 });
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: tree.nodeId, selector });
      await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['autofill'] });
      const now = await look(selector);
      const wanted = theme === DARK ? await value('boxShadow', 'var(--lc-input-shadow)') : before.shadow;
      check(now.fill !== before.fill && now.shadow === wanted, `CA-32 ${kind} : remplissage automatique, ${theme === DARK ? 'creux gardé' : 'thème clair inchangé'}`, `${j(before)} ${j(now)}`);
      await cdp.detach();
    }
  }
}

// Désactivé : pâle, creusé, jamais sorti.
await open('forms-form-field--complete-form', DARK);
for (const selector of ['input.lc-input', 'select.lc-select']) {
  await page.locator(selector).first().evaluate((e) => { e.disabled = true; });
  const now = await look(selector);
  check(now.opacity < 1 && now.shadow === await value('boxShadow', 'var(--lc-input-shadow)'), `CA-32 ${selector} : désactivé, creux pâle`, j(now));
}

// Contenants : le champ y est le même. En-tête coloré : son creux à lui. Les autres creux (piste, bascule) gardent `relief.pressed`.
const CONTAINERS = [
  ['carte', 'layout-card--card-grid', 'lc-card', async () => {}],
  ['fenêtre', 'overlays-dialog--playground', '.cdk-overlay-pane lc-dialog', () => page.locator('#storybook-root button').first().click()],
  ['feuille', 'overlays-sheet--playground', '.lc-sheet__dialog', () => page.locator('#storybook-root button').first().click()],
  ['tableau', 'data-table--playground', 'lc-table tbody td', async () => {}],
  ['barre de filtres', 'data-filter-bar--playground', 'lc-filter-bar', async () => {}],
];
const addInput = (scope) => page.evaluate((scope) => { const e = document.createElement('input'); e.className = 'lc-input qa-field'; document.querySelector(scope).append(e); }, scope);
for (const [name, story, scope, action] of CONTAINERS) {
  await open(story, DARK);
  await action();
  await page.waitForSelector(scope, { timeout: 5000 });
  await addInput(scope);
  const now = await look('.qa-field');
  check(now.shadow === await value('boxShadow', 'var(--lc-input-shadow)') && now.fill === await value('backgroundColor', 'var(--lc-input-background)'), `CA-32 champ dans ${name} : même creux`, j(now));
}
await open('layout-app-shell--playground', load('relief-sombre', 'dark', true));
await addInput('.lc-shell__header');
const header = await look('.qa-field');
check(header.shadow === await value('boxShadow', 'var(--lc-shell-header-relief-pressed)') && header.fill === await value('backgroundColor', 'var(--lc-input-background)', '.lc-shell__header') && header.fill !== await value('backgroundColor', 'var(--lc-input-background)'), 'CA-33 champ de l\'en-tête coloré : creux et fond de l\'en-tête', j(header));
await open('forms-segmented-control--playground', DARK);
const track = await look('lc-segmented-control');
check(track.shadow === await value('boxShadow', 'var(--lc-sys-relief-pressed)') && track.shadow !== await value('boxShadow', 'var(--lc-input-shadow)'), 'CA-33 piste du contrôle segmenté : creux commun, pas celui des champs', j(track));

await browser.close();
server.close();
console.log(failures ? `${failures} échec(s)` : 'tout est vert');
process.exit(failures ? 1 : 0);
