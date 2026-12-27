// Ligne à toucher de `lc-description-list` (docs/specs/2026-12-ligne-a-toucher.md, CA-1, CA-3, CA-5, CA-6) sur le rendu réel : story « Lignes à toucher ».
//   node tools/qa/description-list-browser.mjs [--browser chromium|webkit]   Storybook statique (STORYBOOK_DIR ou dist/storybook) ; LIGNE_CAPTURES=<dossier> écrit les captures.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDtcg, renderThemeCss } from '../../packages/tokens/theme/index.js';
import { axeRun } from './axe.mjs';
import { launch } from './launch.mjs';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const j = JSON.stringify;
const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const shots = process.env.LIGNE_CAPTURES;

const relief = (name, base) => {
  const source = JSON.parse(readFileSync(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8'));
  return { name, base, css: renderThemeCss({ ...fromDtcg(source, { name, extends: base }), name, extends: base }) };
};
const LIGHT = { name: 'clair', base: 'default' };
const THEMES = [LIGHT, { name: 'sombre', base: 'dark' }, relief('relief-clair', 'default'), relief('relief-sombre', 'dark')];

const step = async (label, { width = 1000, theme = LIGHT, ...options }, run) => {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', ...options });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    await page.goto(`${server.base}/iframe.html?id=data-description-list--tappable-rows&viewMode=story&globals=theme:${theme.base}`);
    await page.waitForSelector('[data-qa="stacked"] button', { timeout: 15000 });
    if (theme.css) {
      await page.addStyleTag({ content: theme.css });
      await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme.name);
    }
    await calm(page, 100);
    await run(page);
  } catch (e) {
    check(false, label, String(e.message).split('\n')[0]);
  }
  await context.close();
};

const rowOf = (page, layout, index) => page.locator(`[data-qa="${layout}"] .lc-description-list__row`).nth(index);
const lastTouched = (page, layout) => page.locator(`[data-qa="${layout}"] p`).textContent();
const geometry = (page, layout) => page.locator(`[data-qa="${layout}"] .lc-description-list__row`).evaluateAll((rows) => rows.map((row) => {
  const r = row.getBoundingClientRect(), button = row.querySelector('.lc-description-list__row-button'), b = button?.getBoundingClientRect();
  const icon = button?.firstElementChild.getBoundingClientRect(), value = row.querySelector('.lc-description-list__value');
  return { h: r.height, covers: b ? b.left <= r.left && b.right >= r.right && Math.abs(b.top - r.top) <= 1 && b.height >= r.height - 2 : null, iconMid: icon ? icon.top + icon.height / 2 - (r.top + r.height / 2) : null, iconEnd: icon ? r.right - icon.right : null, valueEnd: value.getBoundingClientRect().right, borderEnd: getComputedStyle(row).borderBottomWidth };
}));

for (const layout of ['inline', 'stacked']) {
  await step(`CA-1 ${layout}`, {}, async (page) => {
    const row = rowOf(page, layout, 1);
    for (const [where, x] of [['début', 0.02], ['milieu', 0.5], ['fin', 0.98]]) {
      await page.reload(); await page.waitForSelector('[data-qa="stacked"] button'); await calm(page, 100);
      const box = await row.boundingBox();
      await page.evaluate(() => { window.__n = 0; document.addEventListener('click', (e) => { if (e.target.closest('.lc-description-list__row-button')) window.__n += 1; }, true); });
      await page.mouse.click(box.x + box.width * x, box.y + box.height / 2);
      await calm(page, 80);
      const state = { n: await page.evaluate(() => window.__n), last: await lastTouched(page, layout), focus: await row.locator('button').evaluate((b) => b === document.activeElement), ring: await row.locator('button').evaluate((b) => getComputedStyle(b).outlineStyle) };
      check(state.n === 1 && state.last.endsWith('Catégorie') && state.focus && state.ring === 'none', `CA-1, CA-5 ${layout} clic ${where} : une émission, focus sur le bouton, sans anneau à la souris`, j(state));
    }
    for (const key of ['Enter', 'Space']) {
      await rowOf(page, layout, 0).locator('button').focus();
      await page.keyboard.press('Tab');
      await page.keyboard.press(key);
      check((await lastTouched(page, layout)).endsWith('Catégorie'), `CA-1 ${layout} Tab puis ${key} : la ligne suivante est atteinte et activée`, await lastTouched(page, layout));
    }
    const ring = await row.locator('button').evaluate((b) => ({ style: getComputedStyle(b).outlineStyle, width: parseFloat(getComputedStyle(b).outlineWidth) }));
    check(ring.style !== 'none' && ring.width > 0, `CA-3 ${layout} anneau de focus au clavier`, j(ring));
    const stops = await page.locator(`[data-qa="${layout}"] .lc-description-list__row`).evaluateAll((rows) => rows.map((r) => [...r.querySelectorAll('button, a, [tabindex]')].filter((e) => e.tabIndex >= 0).length));
    check(j(stops) === j([1, 1, 1, 1, 0, 1]), `CA-1 ${layout} un arrêt au clavier par ligne`, j(stops));

    await page.locator(`[data-qa="${layout}"] p`).hover();
    const tint = async () => { await calm(page, 80); return row.evaluate((r) => getComputedStyle(r, '::before').backgroundColor); };
    const rest = await tint();
    await row.hover({ position: { x: 4, y: 4 } });
    const hover = await tint();
    await page.mouse.down(); const pressed = await tint(); await page.mouse.up();
    check(rest !== hover && hover !== pressed && rest !== pressed, `CA-3 ${layout} fond de survol puis d'appui sur la ligne`, j({ rest, hover, pressed }));

    const g = await geometry(page, layout);
    check(g.slice(0, 4).every((r) => r.h >= 44 && r.covers && Math.abs(r.iconMid) <= 1 && Math.abs(r.iconEnd) <= 1), `CA-3 ${layout} 44 px au moins, bouton sur toute la ligne, chevron en fin de ligne, centré`, j(g));
    check(g.at(-1).borderEnd === '0px' && g[0].borderEnd !== '0px', `CA-4 ${layout} pas de trait après la dernière ligne`, j(g.map((r) => r.borderEnd)));
    const clear = await page.locator(`[data-qa="${layout}"] .lc-description-list__row--touch`).evaluateAll((rows) => rows.map((r) => {
      const text = document.createRange();
      text.selectNodeContents(r.querySelector('.lc-description-list__value'));
      return Math.round(r.querySelector('button > *').getBoundingClientRect().left - text.getBoundingClientRect().right);
    }));
    check(clear.length > 0 && clear.every((gap) => gap >= 0), `CA-6 ${layout} le chevron ne recouvre pas la valeur`, j(clear));
    if (layout === 'inline') check(g.slice(0, 5).every((r) => Math.abs(r.valueEnd - g[0].valueEnd) <= 1), 'CA-6 valeurs alignées, ligne sans action comprise', j(g.map((r) => r.valueEnd)));
  });
}

await step('CA-5 busy', {}, async (page) => {
  const row = rowOf(page, 'inline', 3), button = row.locator('button');
  await row.click();
  const state = { last: await lastTouched(page, 'inline'), busy: await button.getAttribute('aria-busy'), focus: await button.evaluate((b) => b === document.activeElement), spinner: await button.locator('lc-spinner').count() };
  check(state.last.endsWith('aucune') && state.busy === 'true' && state.focus && state.spinner === 1, 'CA-5 busy : rien n’est émis, aria-busy, focus gardé, indicateur', j(state));
  const g = await geometry(page, 'inline');
  check(Math.abs(g[3].h - g[1].h) <= 0.5, 'CA-5 busy : même hauteur', j([g[1].h, g[3].h]));
});

for (const theme of THEMES) {
  for (const width of [1000, 390]) {
    await step(`CA-3 axe ${theme.name} ${width}`, { width, theme }, async (page) => {
      await page.evaluate(axeSource);
      const res = await axeRun(page, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] }, resultTypes: ['violations'] });
      check(res.length === 0, `CA-3 axe ${theme.name} ${width} px`, j(res));
      if (shots) {
        await rowOf(page, 'inline', 1).hover();
        await page.locator('[data-qa="stacked"] button').nth(0).focus();
        await page.keyboard.press('Tab');
        await page.screenshot({ path: path.join(shots, `${theme.name}-${width}.png`), fullPage: true });
      }
    });
  }
}

const fits = (page) => page.evaluate(() => ({ overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, short: [...document.querySelectorAll('.lc-description-list__row--touch')].filter((r) => r.getBoundingClientRect().height < 44).length }));
await step('CA-3 320 px', { width: 320 }, async (page) => {
  const f = await fits(page);
  check(f.overflow <= 0 && f.short === 0, 'CA-3 320 px : sans débordement, 44 px', j(f));
});
await step('CA-3 texte 200 %', { width: 640 }, async (page) => {
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await calm(page, 100);
  const f = await fits(page);
  check(f.overflow <= 0 && f.short === 0, 'CA-3 texte à 200 % : sans débordement, 44 px', j(f));
  if (shots) await page.screenshot({ path: path.join(shots, 'texte-200.png'), fullPage: true });
});
await step('CA-3 couleurs forcées', { forcedColors: 'active' }, async (page) => {
  await rowOf(page, 'inline', 0).locator('button').focus();
  await page.keyboard.press('Tab');
  const ring = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  check(ring !== 'none', 'CA-3 couleurs forcées : anneau visible', ring);
  if (shots) await page.screenshot({ path: path.join(shots, 'couleurs-forcees.png'), fullPage: true });
});

await browser.close();
server.close?.();
process.exit(failures > 0 ? 1 : 0);
