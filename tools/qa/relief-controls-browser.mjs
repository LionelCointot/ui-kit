// Petits contrôles d'un thème en relief (docs/specs/2026-12-theme-relief-surfaces.md §5, CA-26 à CA-31), en navigateur réel, sous les thèmes d'exemple (packages/tokens/test-fixtures/).
//   node tools/qa/relief-controls-browser.mjs [--browser chromium|webkit]   Storybook statique (STORYBOOK_DIR ou dist/storybook)
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDtcg, renderThemeCss } from '../../packages/tokens/theme/index.js';
import { axeRun } from './axe.mjs';
import { engine, launch } from './launch.mjs';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`}`); };

const example = (name, base) => {
  const source = JSON.parse(readFileSync(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8'));
  delete source.shell?.['content-background']; // variable de composant, pas un jeton de thème (test-fixtures/README.md)
  return { name, base, css: renderThemeCss({ ...fromDtcg(source, { name, extends: base }), name, extends: base }) };
};
const RELIEF = [example('relief-clair', 'default'), example('relief-sombre', 'dark')];
const GLASS = [example('verre-clair', 'default'), example('verre-sombre', 'dark')];
const KIT = [{ name: 'default', base: 'default', css: '' }, { name: 'dark', base: 'dark', css: '' }];

const INIT = () => {
  window.P = (prop, value) => { const e = document.createElement('div'); e.style.borderStyle = 'solid'; e.style[prop] = value; document.body.append(e); const v = getComputedStyle(e)[prop]; e.remove(); return v; };
  window.look = (e, pseudo) => {
    const s = getComputedStyle(e, pseudo);
    return { appearance: s.appearance, shadow: s.boxShadow, background: s.backgroundColor, border: `${s.borderTopWidth} ${s.borderTopColor}`, radius: s.borderTopLeftRadius, display: s.display, opacity: s.opacity, scale: s.scale, outline: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`, transition: `${s.transitionProperty}|${s.transitionDuration}|${s.transitionTimingFunction}`, position: s.position, width: s.width, height: s.height };
  };
};
const session = async (reducedMotion, options = {}) => {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion, ...options })).newPage();
  await page.addInitScript(INIT);
  return page;
};
const still = await session('reduce');
const moving = await session('no-preference');

async function open(story, theme, page = still) {
  await page.emulateMedia({ media: null, contrast: null, forcedColors: null });
  await page.goto(`${server.base}/iframe.html?id=${story}&viewMode=story&globals=theme:${theme.base}`);
  await page.waitForSelector('body.sb-show-main #storybook-root > *', { timeout: 20000 });
  if (theme.css) {
    await page.addStyleTag({ content: theme.css });
    await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme.name);
  }
  await calm(page);
}
const look = async (selector, pseudo, page = still) => { await calm(page, 100); return page.locator(selector).first().evaluate((e, p) => window.look(e, p), pseudo); };
const role = (prop, value, page = still) => page.evaluate(([p, v]) => window.P(p, v), [prop, value]);
const roles = async (page = still) => ({
  pressed: await role('boxShadow', 'var(--lc-sys-relief-control-pressed, none)', page), raised: await role('boxShadow', 'var(--lc-sys-relief-control-raised, none)', page),
  solidPressed: await role('boxShadow', 'var(--lc-sys-relief-control-solid-pressed, none)', page), edge: await role('borderTopColor', 'var(--lc-sys-relief-control-edge, red)', page),
  primary: await role('borderTopColor', 'var(--lc-sys-color-primary)', page), error: await role('borderTopColor', 'var(--lc-sys-color-error)', page),
});
const FLAT = [['contraste élevé', { contrast: 'more' }], ['couleurs forcées', { forcedColors: 'active' }], ['impression', { media: 'print' }]].filter(([, media]) => !(media.forcedColors && engine === 'webkit'));

/** Contrôles, avec l'élément de la partie qui sort. */
const CASES = 'forms-checkbox--states';
const EMPTY = '.lc-checkbox:not(:checked, :disabled, :indeterminate, [aria-invalid])';
const CHECKED = '.lc-checkbox:checked:not(:disabled)';
const MIXED = '.lc-checkbox:indeterminate:not(:disabled)';

for (const theme of RELIEF) {
  // CA-26 : creux vide, puis pastille qui en sort.
  await open(CASES, theme);
  const want = await roles();
  const well = await look(EMPTY);
  check(well.appearance === 'none' && well.shadow.endsWith(want.pressed) && well.shadow.includes(want.edge) && well.width === '20px' && well.height === '20px', `CA-26 ${theme.name} : case vide, creux au trait fin, 20 px`, well);
  check((await look(EMPTY, '::before')).opacity === '0' && (await look(EMPTY, '::after')).opacity === '0', `CA-26 ${theme.name} : case vide, aucun signe`);
  for (const [label, selector] of [['cochée', CHECKED], ['mixte', MIXED]]) {
    const mark = await look(selector, '::before');
    check(mark.opacity === '1' && mark.shadow === want.raised && mark.background === want.primary, `CA-26 ${theme.name} : case ${label}, pastille de couleur qui sort`, mark);
    check((await look(selector, '::after')).opacity === '1', `CA-26 ${theme.name} : case ${label}, signe visible`);
  }
  const off = await look('.lc-checkbox:disabled');
  check(!off.shadow.includes(want.pressed) && (await look('.lc-checkbox:checked:disabled', '::before')).shadow === 'none', `CA-26 ${theme.name} : case désactivée à plat`, off);
  await open('forms-choice-card--playground', theme);
  const radio = await look('.lc-radio:not(:checked)');
  const dot = await look('.lc-radio:checked', '::before');
  check(radio.appearance === 'none' && radio.radius === '50%' && radio.shadow.endsWith(want.pressed) && dot.shadow === want.raised && dot.radius === '50%', `CA-26 ${theme.name} : radio, creux rond et pastille`, { radio, dot });

  // Clavier et souris : le contrôle reste un `input` natif.
  await open(CASES, theme);
  await still.locator(EMPTY).first().focus();
  await still.keyboard.press('Space');
  check(await still.locator('.lc-checkbox').first().evaluate((e) => e.checked && document.activeElement === e), `CA-26 ${theme.name} : Espace coche`);
  check((await look('.lc-checkbox:focus')).outline.startsWith('solid'), `CA-26 ${theme.name} : anneau du focus`);
  const box = await still.locator(CHECKED).nth(1).boundingBox();
  await still.mouse.move(box.x + 10, box.y + 10);
  await still.mouse.down();
  check((await look('.lc-checkbox:active', '::before')).shadow === want.solidPressed, `CA-26 ${theme.name} : la pastille s'enfonce à l'appui`);
  await still.mouse.up();

  // CA-27 : replis, contrôle du navigateur.
  for (const [label, media] of FLAT) {
    await open(CASES, theme);
    await still.emulateMedia(media);
    const native = await look(CHECKED);
    check(native.appearance === 'auto' && native.shadow === 'none' && (await look(CHECKED, '::before')).display === 'none', `CA-27 ${theme.name}, ${label} : case du navigateur`, native);
    await open('forms-slider--playground', theme);
    await still.emulateMedia(media);
    check(await still.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--lc-sys-relief-control-raised') === '' && getComputedStyle(document.querySelector('lc-slider')).getPropertyValue('--_hollow') === ''), `CA-27 ${theme.name}, ${label} : curseur à plat`);
  }

  // CA-28 : ce qui bouge sort, son chemin est creux.
  await open('forms-switch--states', theme);
  const track = await look('.lc-switch__track');
  const on = await look('.lc-switch--checked .lc-switch__track');
  check(track.shadow === want.pressed && track.border === `1px ${want.edge}` && on.shadow === want.solidPressed && (await look('.lc-switch__thumb')).shadow === want.raised, `CA-28 ${theme.name} : interrupteur`, { track, on });
  await open('forms-slider--playground', theme);
  check(await still.evaluate((sunken) => window.P('backgroundColor', getComputedStyle(document.querySelector('lc-slider')).getPropertyValue('--_track-color')) === window.P('backgroundColor', sunken), 'var(--lc-sys-color-surface-sunken)'), `CA-28 ${theme.name} : piste du curseur creuse`);
  await open('feedback-progress-bar--values', theme);
  check((await look('lc-progress-bar')).shadow === want.pressed && (await look('.lc-progress-bar__fill')).shadow === want.raised, `CA-28 ${theme.name} : progression`);
  await open('forms-file-upload--uploading', theme);
  check((await look('.lc-file-upload__bar')).shadow === want.pressed && (await look('.lc-file-upload__bar-fill')).shadow === want.raised, `CA-28 ${theme.name} : progression d'un fichier`);
  await open('navigation-stepper--playground', theme);
  const next = await look('.lc-stepper__item:not(.lc-stepper__item--done, .lc-stepper__item--current) .lc-stepper__badge');
  const current = await look('.lc-stepper__item--current .lc-stepper__badge');
  const done = await look('.lc-stepper__item--done .lc-stepper__badge');
  check(next.shadow === want.pressed && next.border === `1px ${want.edge}` && [current, done].every((e) => e.shadow === want.raised && e.background === want.primary), `CA-28 ${theme.name} : étapes`, { next, current, done });
  await open('navigation-stepper--with-error', theme);
  check((await look('.lc-stepper__item--invalid .lc-stepper__badge')).border === `2px ${want.error}`, `CA-28 ${theme.name} : étape en erreur, trait rouge`);
  const surface = await role('boxShadow', 'var(--lc-sys-relief-raised, none)');
  await open('forms-icon-picker--playground', theme);
  // Au repos, l'ombre est sur la couche `::before`, qui s'efface à l'appui (M13) ; choisie, le creux est sur la tuile.
  check((await look('.lc-icon-picker__item:not(:has(:checked))', '::before')).shadow === surface && (await look('.lc-icon-picker__item:has(:checked)')).shadow.endsWith(await role('boxShadow', 'var(--lc-sys-relief-pressed, none)')), `CA-28 ${theme.name} : choix d'icône, comme une carte de choix`);
  await open('forms-list-editor--playground', theme);
  check((await look('.lc-list-editor__row')).shadow === surface, `CA-28 ${theme.name} : ligne de liste modifiable, comme une carte`);

  // Accessibilité : axe sur chaque écran touché, contrastes compris.
  for (const story of [CASES, 'forms-choice-card--playground', 'forms-choice-card--invalid', 'forms-slider--states', 'forms-slider--marks', 'forms-switch--states', 'feedback-progress-bar--values', 'navigation-stepper--playground', 'navigation-stepper--with-error', 'forms-icon-picker--playground', 'forms-list-editor--playground', 'data-table--selection-and-tones', 'forms-file-upload--uploading']) {
    await open(story, theme);
    await still.evaluate(AXE);
    const issues = await axeRun(still, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] });
    check(!issues.length, `axe ${theme.name} ${story}`, issues);
  }
}

// CA-29 : une case ou une radio en erreur se voit, dans tous les thèmes ; au focus, les deux anneaux.
for (const theme of [...KIT, ...GLASS, ...RELIEF]) {
  await open(CASES, theme);
  const { error } = await roles();
  const bad = await look(".lc-checkbox[aria-invalid='true']");
  check(bad.outline === `solid 2px ${error}`, `CA-29 ${theme.name} : case en erreur, trait rouge`, bad);
  await still.locator(CHECKED).first().focus();
  await still.keyboard.press('Tab');
  await still.keyboard.press('Tab');
  const both = await look(".lc-checkbox[aria-invalid='true']");
  check(both.outline.startsWith('solid') && !both.outline.endsWith(error) && both.shadow.startsWith(error), `CA-29 ${theme.name} : focus et erreur ensemble`, both);
  // La radio, hors carte de choix, suit la même règle.
  await still.evaluate(() => { document.querySelector('.lc-checkbox').outerHTML = '<input type="radio" class="lc-radio" aria-invalid="true">'; });
  const lone = await look('.lc-radio');
  // Depuis la case suivante, sans quitter la page : avant le premier champ, le focus sort du document et son retour dépend du navigateur.
  await still.locator('.lc-checkbox:not(:disabled)').first().focus();
  await still.keyboard.press('Shift+Tab');
  const ringed = await look('.lc-radio');
  check(lone.outline === `solid 2px ${error}` && !ringed.outline.endsWith(error) && ringed.shadow.startsWith(error), `CA-29 ${theme.name} : radio en erreur, puis au focus`, { lone, ringed });
}

// CA-30 : mouvement. Interrupteur et étapes inchangés partout ; la pastille monte avec un rebond sous relief, en fondu sous verre.
const POP = 'cubic-bezier(0.34, 1.7, 0.64, 1)';
for (const theme of [...KIT, ...GLASS, ...RELIEF]) {
  await open('forms-switch--states', theme, moving);
  const thumb = await look('.lc-switch__thumb', undefined, moving);
  check(thumb.transition === `translate|0.465s|${POP}`, `CA-30 ${theme.name} : l'interrupteur garde sa durée et son rebond`, thumb.transition);
  await open(CASES, theme, moving);
  const mark = await look(CHECKED, '::before', moving);
  const rest = await look(EMPTY, '::before', moving);
  if (KIT.includes(theme)) check(mark.display === 'none' && (await look(CHECKED, undefined, moving)).appearance === 'auto', `CA-30 ${theme.name} : case du navigateur, rien de dessiné`);
  else if (RELIEF.includes(theme)) check(mark.transition.includes('0.28s') && mark.transition.endsWith(POP) && !rest.transition.includes('1.7') && Number(rest.scale) < 1, `CA-30 ${theme.name} : la pastille monte avec un rebond et repart sans`, { mark: mark.transition, rest });
  else check(mark.display === 'block' && rest.scale === '1', `CA-30 ${theme.name} : fondu, sans changement d'échelle`, rest);
  await open(CASES, theme);
  if (!KIT.includes(theme)) { const calmed = (await look(CHECKED, '::before')).transition; check(calmed.startsWith('all|') && parseFloat(calmed.split('|')[1]) < 0.001, `CA-30 ${theme.name} : mouvement réduit, aucune transition`, calmed); }
}

// Cible au doigt et alignement : la case dessinée occupe la place exacte de la case du navigateur.
const touch = await session('reduce', { hasTouch: true, isMobile: engine === 'chromium', viewport: { width: 390, height: 844 } });
for (const story of [CASES, 'forms-choice-card--touch', 'data-table--selection-and-tones']) {
  const rects = [];
  for (const theme of [KIT[0], { ...RELIEF[0], name: 'relief-clair' }]) {
    await open(story, theme, touch);
    rects.push(await touch.evaluate(() => [...document.querySelectorAll('.lc-checkbox, .lc-radio')].map((e) => { const r = e.getBoundingClientRect(); const l = e.closest('label')?.getBoundingClientRect(); return { size: `${r.width}×${r.height}`, middle: l ? Math.round(r.y + r.height / 2 - l.y - l.height / 2) : 0, target: l ? Math.round(l.height) : 0 }; })));
  }
  check(rects[0].length > 0 && JSON.stringify(rects[0]) === JSON.stringify(rects[1]), `cible et alignement inchangés : ${story}`, rects);
}

// CA-31 : libellé en ligne, contrôle centré sur la première ligne du texte (boîte de la police, dont le milieu est celui des capitales), sans agrandir la ligne.
for (const theme of [...KIT, ...GLASS, ...RELIEF]) {
  await open(CASES, theme);
  const rows = await still.evaluate(() => {
    const host = document.querySelector('#storybook-root');
    const text = 'Un libellé assez long pour passer sur deux lignes';
    return ['checkbox', 'radio'].flatMap((type) => [['14px', 'auto'], ['16px', 'auto'], ['32px', 'auto'], ['16px', '260px'], ['32px', '500px']].map(([size, width]) => {
      host.innerHTML = `<div style="font-size:${size};width:${width};line-height:1.5"><label><input type="${type}" class="lc-${type}"> <span>${text}</span></label></div><div style="font-size:${size};line-height:1.5"><span>x</span></div>`;
      const box = host.querySelector('input').getBoundingClientRect();
      const line = host.querySelector('span').getClientRects();
      const [filled, bare] = [...host.children].map((e) => e.getBoundingClientRect().height);
      return { type, size, width, lines: line.length, gap: +(box.y + box.height / 2 - line[0].y - line[0].height / 2).toFixed(2), grown: +(filled - bare * line.length).toFixed(2) };
    }));
  });
  const wrapped = rows.filter((row) => row.width !== 'auto');
  check(wrapped.every((row) => row.lines === 2) && rows.every((row) => Math.abs(row.gap) <= 1 && Math.abs(row.grown) <= 0.5), `CA-31 ${theme.name} : contrôle centré sur la première ligne de son libellé`, rows.map((row) => `${row.type} ${row.size} ${row.lines} l. écart ${row.gap} hauteur +${row.grown}`).join(' ; '));
}

await browser.close();
server.close();
process.exit(failures ? 1 : 0);
