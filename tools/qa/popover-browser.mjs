// `[lcPopover]` (docs/specs/2026-12-panneau-ancre.md, CA-2 à CA-9) sur le rendu réel : vraies touches et vrais clics.
//   node tools/qa/popover-browser.mjs [--browser chromium|webkit]   Storybook statique (STORYBOOK_DIR ou dist/storybook)
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDtcg, renderThemeCss } from '../../packages/tokens/theme/index.js';
import { axeRun } from './axe.mjs';
import { hasFade, isCalm } from './reduced.mjs';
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

const PANEL = '.lc-popover-panel';
const MENU = '.lc-menu-panel[role="menu"]';

const relief = (name, base) => {
  const source = JSON.parse(readFileSync(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8'));
  return { name, base, css: renderThemeCss({ ...fromDtcg(source, { name, extends: base }), name, extends: base }) };
};
const LIGHT = { name: 'clair', base: 'default' }, DARK = { name: 'sombre', base: 'dark' };
const THEMES = [LIGHT, DARK, relief('relief-clair', 'default'), relief('relief-sombre', 'dark')];

/** Attend la story, pose le thème de test et attend le calme. */
const ready = async (page, theme) => {
  await page.waitForSelector('#content', { timeout: 8000 });
  if (theme.css) {
    await page.addStyleTag({ content: theme.css });
    await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme.name);
  }
  await calm(page, 100);
};
const settle = (page) => calm(page, 80);
const gone = (page, selector = PANEL) => page.waitForSelector(selector, { state: 'detached', timeout: 3000 }).then(() => true, () => false);
const focus = (page) => page.evaluate((s) => { const a = document.activeElement; return { id: a?.id ?? '', inPanel: !!a?.closest(s) }; }, PANEL);
const stays = async (page) => { await settle(page); return page.evaluate((s) => !!document.querySelector(s) && !document.querySelector('.lc-popover-overlay.lc-overlay--closing'), PANEL); };
/** Ouvre au clic et attend le focus dans le panneau. */
const show = async (page, id = 'content') => {
  await page.click(`#${id}`);
  await page.waitForFunction((s) => document.querySelector(s)?.contains(document.activeElement), PANEL, { timeout: 3000 });
  await settle(page);
};

/** Une étape qui échoue (élément absent, délai) devient un KO et la suite continue. */
const step = async (label, { width = 1280, theme = LIGHT, motion = 'reduce' }, run) => {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: motion });
  try {
    const page = await context.newPage();
    context.on('page', (other) => { other.close().catch(() => {}); }); // onglets ouverts par Ctrl + clic ou target="_blank"
    page.setDefaultTimeout(4000);
    await page.goto(`${server.base}/iframe.html?id=qa-navigation-popover--acceptance&viewMode=story&globals=theme:${theme.base}`);
    await ready(page, theme);
    await run(page);
  } catch (e) {
    check(false, label, String(e.message).split('\n')[0]);
  }
  await context.close();
};

await step('CA-2 ouverture et fermeture', {}, async (page) => {
  for (const [label, act] of [['clic', () => page.click('#content')], ['Entrée', () => page.press('#content', 'Enter')], ['Espace', () => page.press('#content', 'Space')]]) {
    await act();
    await page.waitForSelector(PANEL);
    await settle(page);
    const f = await focus(page);
    check(f.inPanel, `CA-2 ${label} ouvre, le focus est dans le panneau`, j(f));
    await page.click('#content');
    check(await gone(page), `CA-2 ${label} : le second clic ferme`, 'resté ouvert');
  }
});

await step('CA-3 Échap', {}, async (page) => {
  for (const [label, prepare] of [['sur le panneau', async () => {}], ['sur un élément du contenu', () => page.focus('#action')], ['élément disparu', () => page.click('#vanish')]]) {
    await show(page);
    await prepare();
    await settle(page);
    await page.keyboard.press('Escape');
    const closed = await gone(page);
    const f = await focus(page);
    check(closed && f.id === 'content', `CA-3 Échap, focus ${label} : ferme et rend le focus au bouton`, j([closed, f]));
  }
  await show(page);
  await page.press('#more', 'Enter');
  await page.waitForSelector(MENU);
  await settle(page);
  await page.keyboard.press('Escape');
  const menuGone = await gone(page, MENU);
  const kept = await stays(page);
  const f = await focus(page);
  check(menuGone && kept && f.id === 'more', 'CA-3 Échap dans un menu du contenu : ne ferme que le menu', j([menuGone, kept, f]));
});

await step('CA-4 clic ailleurs', {}, async (page) => {
  await show(page);
  check(await page.locator('.cdk-overlay-backdrop').count() === 0, 'CA-4 aucun fond sous le panneau', 'un .cdk-overlay-backdrop est présent');
  await page.click('#outside');
  let closed = await gone(page);
  const clicks = await page.evaluate(() => window.__qa.outside);
  check(closed && clicks === 1 && (await focus(page)).id === 'outside', 'CA-4 clic sur un bouton de la page : ferme, le bouton reçoit le clic et garde le focus', j([closed, clicks, await focus(page)]));
  await show(page);
  await page.click('#outside-text');
  closed = await gone(page);
  check(closed && (await focus(page)).id === 'content', 'CA-4 clic sur un fond non focalisable : ferme, focus au bouton', j([closed, await focus(page)]));
  await show(page);
  await page.click('#inside');
  check(await stays(page), 'CA-4 clic dans le contenu : reste ouvert', 'fermé');
  await page.click('#more');
  await page.click('#nested-item');
  await gone(page, MENU);
  check(await stays(page), 'CA-4 clic sur un élément d\'un menu du contenu : reste ouvert', 'fermé');
  await page.click('#more');
  await page.waitForSelector(MENU);
  // Le CDK rend le fond cliquable une image après l'attache : avant, le clic le traverse.
  await page.waitForSelector('.cdk-overlay-backdrop.cdk-overlay-backdrop-showing');
  await page.mouse.click(1000, 400);
  const menuClosed = await gone(page, MENU);
  const open = await stays(page);
  check(menuClosed && open, 'CA-4 clic sur le fond d\'un menu du contenu : reste ouvert', j({ menuClosed, open }));
});

await step('CA-5 Tab', {}, async (page) => {
  await show(page);
  const seen = [];
  for (let i = 0; i < 12 && await page.locator(PANEL).count(); i += 1) {
    await page.keyboard.press('Tab');
    await settle(page);
    seen.push((await focus(page)).id);
  }
  check(j(seen) === j(['vanish', 'link', 'blank', 'action', 'more', 'r2', 'after']), 'CA-5 Tab parcourt le contenu puis ferme après le groupe de radios et passe à l\'élément suivant de la page', j(seen));
  for (const [label, prepare] of [['depuis le panneau', async () => {}], ['depuis le premier élément', () => page.focus('#vanish')]]) {
    await show(page);
    await prepare();
    await page.keyboard.press('Shift+Tab');
    const closed = await gone(page);
    check(closed && (await focus(page)).id === 'content', `CA-5 Maj + Tab ${label} : ferme, focus au bouton`, j([closed, await focus(page)]));
  }
  await show(page, 'static');
  await page.keyboard.press('Tab');
  const closed = await gone(page);
  check(closed && (await focus(page)).id === 'after-static', 'CA-5 contenu sans élément focalisable : Tab ferme et passe à la suite de la page', j([closed, await focus(page)]));
});

await step('CA-6 liens', {}, async (page) => {
  await show(page);
  await page.click('#action');
  check(await stays(page), 'CA-6 clic sur un bouton du contenu : reste ouvert', 'fermé');
  await page.click('#link', { modifiers: ['Control'] });
  check(await stays(page), 'CA-6 Ctrl + clic sur un lien : reste ouvert', 'fermé');
  await page.click('#blank');
  check(await stays(page), 'CA-6 lien target="_blank" : reste ouvert', 'fermé');
  await page.click('#link');
  const closed = await gone(page);
  const hash = await page.evaluate(() => location.hash);
  check(closed && hash === '#section' && (await focus(page)).id === 'content', 'CA-6 clic sur un lien : ferme, focus au bouton, navigation faite', j([closed, hash, await focus(page)]));
});

const boxes = (page, id) => page.evaluate(([s, id]) => {
  const r = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
  return { panel: r(document.querySelector(s)), button: r(document.getElementById(id)), w: document.documentElement.clientWidth, h: window.innerHeight };
}, [PANEL, id]);
for (const width of [360, 1280]) {
  await step(`CA-7 ${width} px`, { width }, async (page) => {
    for (const id of ['left', 'right', 'bottom', 'long']) {
      await show(page, id);
      const { panel: p, button: b, w, h } = await boxes(page, id);
      const inside = p.l >= -0.5 && p.r <= w + 0.5 && p.t >= -0.5 && p.b <= h + 0.5;
      const side = id === 'bottom' ? p.b <= b.t + 0.5 : p.t >= b.b - 0.5;
      const edge = width === 360 ? Math.abs(p.l - 8) <= 1 && Math.abs(w - p.r - 8) <= 1 : Math.abs(p.l - b.l) <= 1 || Math.abs(p.r - b.r) <= 1;
      check(inside, `CA-7 ${width} px, ${id} : panneau entier dans la fenêtre`, j([p, w, h]));
      check(side, `CA-7 ${width} px, ${id} : sous le bouton, au-dessus s'il est en bas`, j([p, b]));
      check(edge, `CA-7 ${width} px, ${id} : ${width === 360 ? '8 px de chaque côté' : 'un bord aligné sur celui du bouton'}`, j([p, b, w]));
      if (id === 'long') {
        const sizes = () => page.locator(PANEL).evaluate((e) => ({ top: e.scrollTop, scroll: e.scrollHeight, client: e.clientHeight, page: window.scrollY }));
        const before = await sizes();
        await page.keyboard.press('ArrowDown');
        await page.waitForFunction((s) => document.querySelector(s).scrollTop > 0, PANEL, { timeout: 2000 }).catch(() => {});
        await settle(page);
        const arrow = await sizes();
        await page.mouse.move((p.l + p.r) / 2, (p.t + p.b) / 2);
        await page.mouse.wheel(0, 200);
        await page.waitForFunction(([s, top]) => document.querySelector(s).scrollTop > top, [PANEL, arrow.top], { timeout: 2000 }).catch(() => {});
        const after = await sizes();
        check(before.scroll > before.client && arrow.top > 0 && after.top > arrow.top && after.page === before.page, `CA-7 ${width} px : contenu long, il défile à l'intérieur (flèches et molette), la page ne bouge pas`, j([before, arrow, after]));
      }
      await page.keyboard.press('Escape');
      await gone(page);
    }
  });
}

/** Ce que les deux panneaux doivent avoir de commun ; la sortie est lue en posant la classe de fermeture. */
const looks = (page, selector) => page.evaluate((s) => {
  const panel = document.querySelector(s), pane = panel.closest('.lc-menu-overlay');
  const pick = (e, names) => Object.fromEntries(names.map((n) => [n, getComputedStyle(e).getPropertyValue(n)]));
  const motion = ['animation-name', 'animation-duration', 'animation-timing-function', 'animation-delay'];
  const rest = pick(panel, ['box-shadow', 'border-top-width', 'border-top-style', 'border-top-color', 'border-left-color', 'border-bottom-color', 'background-color', 'background-image', 'backdrop-filter', 'border-top-left-radius', 'border-bottom-right-radius']);
  const enter = { pane: pick(pane, motion), panel: pick(panel, motion) };
  pane.classList.add('lc-overlay--closing');
  const exit = { pane: pick(pane, motion), panel: pick(panel, motion) };
  return { rest, enter, exit };
}, selector);
for (const theme of THEMES) {
  await step(`CA-8 ${theme.name}`, { theme, motion: 'no-preference' }, async (page) => {
    await show(page);
    const popover = await looks(page, PANEL);
    await page.reload();
    await ready(page, theme);
    await page.click('#witness');
    await page.waitForSelector(MENU);
    await settle(page);
    const menu = await looks(page, MENU);
    for (const [part, label] of [['rest', 'ombre, trait, fond et rayon'], ['enter', 'animation d\'entrée'], ['exit', 'animation de sortie']]) check(j(popover[part]) === j(menu[part]), `CA-8 ${theme.name} : ${label} comme lc-menu`, j([popover[part], menu[part]]));
    check(Object.values(popover.enter).some((e) => e['animation-name'] !== 'none'), `CA-8 ${theme.name} : le panneau est animé`, j(popover.enter));
  });
}
await step('CA-8 mouvement réduit', {}, async (page) => {
  await page.click('#content');
  await page.waitForSelector(PANEL);
  const running = () => page.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest('.lc-popover-overlay') && Number(a.effect.getComputedTiming().duration) > 1).map((a) => ({ delay: a.effect.getComputedTiming().delay, duration: a.effect.getComputedTiming().duration, props: [...new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k)))] })));
  const entering = await running();
  await page.keyboard.press('Escape');
  const leaving = await running();
  check([...entering, ...leaving].every(isCalm) && hasFade(entering), 'CA-8 mouvement réduit : un fondu de 200 ms sur place (n° 43)', j([entering, leaving]));
});

for (const theme of [LIGHT, DARK]) {
  await step(`CA-9 ${theme.name}`, { theme }, async (page) => {
    await show(page);
    await page.evaluate(axeSource);
    const violations = await axeRun(page, { resultTypes: ['violations'] }, undefined, '.lc-popover-overlay');
    check(violations.length === 0, `CA-9 ${theme.name} : axe, panneau ouvert`, j(violations));
  });
}

await browser.close();
server.close();
process.exit(failures ? 1 : 0);
