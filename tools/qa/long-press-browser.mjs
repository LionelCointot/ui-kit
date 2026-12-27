// `[lcLongPress]` (docs/specs/2026-12-appui-maintenu.md, CA-1 à 4 (2 bis compris), 6, 9 à 12) sur le rendu réel : souris, clavier et toucher par CDP.
//   node tools/qa/long-press-browser.mjs   Storybook statique (STORYBOOK_DIR ou dist/storybook) ; Chromium seul (CDP)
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

const HINT = 'Maintenir appuyé';
const relief = (name, base) => {
  const source = JSON.parse(readFileSync(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8'));
  return { name, base, css: renderThemeCss({ ...fromDtcg(source, { name, extends: base }), name, extends: base }) };
};
const LIGHT = { name: 'clair', base: 'default' }, DARK = { name: 'sombre', base: 'dark' };
const THEMES = [LIGHT, DARK, relief('relief-clair', 'default'), relief('relief-sombre', 'dark')];

/** Une étape qui échoue (élément absent, délai) devient un KO et la suite continue. */
const step = async (label, { width = 1280, theme = LIGHT, motion = 'no-preference', touch = false, forced = 'none' }, run) => {
  const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: motion, hasTouch: touch, forcedColors: forced });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(4000);
    await page.goto(`${server.base}/iframe.html?id=qa-overlays-long-press--acceptance&viewMode=story&globals=theme:${theme.base}`);
    await page.waitForSelector('#plain', { timeout: 8000 });
    if (theme.css) {
      await page.addStyleTag({ content: theme.css });
      await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme.name);
    }
    await calm(page, 100);
    await run(page, context);
  } catch (e) {
    check(false, label, String(e.message).split('\n')[0]);
  }
  await context.close();
};

const done = (page, id) => page.evaluate((id) => window.__qa.done[id] ?? 0, id);
const counts = (page) => page.evaluate(() => window.__qa);
const pressing = (page, id) => page.locator(`#${id}`).evaluate((e) => e.hasAttribute('data-lc-long-press'));
const waitDone = (page, id, n) => page.waitForFunction(([id, n]) => (window.__qa.done[id] ?? 0) >= n, [id, n], { timeout: 5000 });
const bubble = (page, text = HINT) => page.locator('.lc-tooltip__box', { hasText: text });
const announced = (page, text = HINT) => page.waitForFunction((t) => [...document.querySelectorAll('[aria-live]')].some((e) => e.textContent.includes(t)), text);
const center = async (page, id) => { const b = await page.locator(`#${id}`).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
/** Durée mesurée dans la page, du début du geste à l'émission suivante de `id`. */
const timer = (page, id) => page.evaluate((id) => {
  const from = window.__qa.done[id] ?? 0;
  window.__elapsed = undefined;
  let start;
  const begin = () => { start ??= performance.now(); };
  for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, begin, { capture: true, once: true });
  const tick = () => {
    if ((window.__qa.done[id] ?? 0) > from) window.__elapsed = performance.now() - start;
    else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}, id);
const elapsed = async (page) => { await page.waitForFunction(() => window.__elapsed !== undefined, null, { timeout: 5000 }); return page.evaluate(() => window.__elapsed); };
// Borne haute large : une machine chargée retarde les images, jamais l'émission ne doit précéder la durée.
const onTime = (ms, duration = 1000) => ms >= duration - 100 && ms <= duration + 700;
const touchDriver = async (page, context) => {
  const cdp = await context.newCDPSession(page);
  const send = (type, point) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
  return { start: (p) => send('touchStart', p), move: (p) => send('touchMove', p), end: () => send('touchEnd') };
};

await step('CA-1 souris', {}, async (page) => {
  const p = await center(page, 'plain');
  await page.mouse.move(p.x, p.y);
  for (const n of [1, 2]) {
    await timer(page, 'plain');
    await page.mouse.down();
    const ms = await elapsed(page);
    check(onTime(ms), `CA-1 souris, appui ${n} : part à la durée (1000 ms), pas avant`, `${ms} ms`);
    await page.waitForTimeout(1300); // durée à observer : un appui gardé ne refait rien partir
    check(await done(page, 'plain') === n, `CA-1 souris, appui ${n} : pas deux fois en gardant l'appui`, j(await counts(page)));
    await page.mouse.up();
  }
  check((await counts(page)).clicks === 0, 'CA-6 souris : (click) de l\'application jamais déclenché', j(await counts(page)));
  await page.locator('#long').scrollIntoViewIfNeeded();
  const l = await center(page, 'long');
  await page.mouse.move(l.x, l.y);
  await timer(page, 'long');
  await page.mouse.down();
  const ms = await elapsed(page);
  check(onTime(ms, 2000), 'CA-1 durée réglée à 2000 ms sur le bouton', `${ms} ms`);
  await page.mouse.up();
});

for (const key of ['Enter', 'Space']) {
  await step(`CA-3 ${key}`, {}, async (page) => {
    await page.focus('#plain');
    await timer(page, 'plain');
    await page.keyboard.down(key);
    for (let i = 0; i < 4; i += 1) {
      await page.waitForTimeout(100);
      await page.keyboard.down(key); // répétition : `repeat` vaut true
    }
    const ms = await elapsed(page);
    check(onTime(ms), `CA-3 ${key} maintenu : part à la durée, répétitions ignorées`, `${ms} ms`);
    await page.keyboard.down(key);
    await page.keyboard.up(key);
    await calm(page, 100);
    const c = await counts(page);
    check(c.done.plain === 1 && c.clicks === 0, `CA-3 ${key} : une seule émission, aucun click au relâchement`, j(c));
    await page.focus('#opens');
    await page.keyboard.down(key);
    await page.waitForSelector('dialog[open]', { timeout: 5000 });
    await page.waitForFunction(() => document.activeElement?.id === 'held');
    for (let i = 0; i < 3; i += 1) await page.keyboard.down(key);
    await page.keyboard.up(key);
    await calm(page, 100);
    check((await counts(page)).held === 0, `CA-3 ${key} encore enfoncée après l'ouverture d'une fenêtre : rien n'est activé`, j(await counts(page)));
    await page.keyboard.press(key);
    await page.waitForFunction(() => window.__qa.held === 1, null, { timeout: 2000 }).catch(() => {});
    check((await counts(page)).held === 1, `CA-3 ${key} : après le relâchement, la touche agit de nouveau`, j(await counts(page)));
  });
}

for (const method of ['souris', 'doigt', 'clavier']) {
  await step(`CA-4 ${method}`, { touch: method === 'doigt' }, async (page, context) => {
    const finger = method === 'doigt' ? await touchDriver(page, context) : null;
    const p = await center(page, 'plain');
    await page.focus('#plain');
    const down = () => (finger ? finger.start(p) : method === 'souris' ? page.mouse.down() : page.keyboard.down('Enter'));
    const up = () => (finger ? finger.end() : method === 'souris' ? page.mouse.up() : page.keyboard.up('Enter'));
    if (method === 'souris') await page.mouse.move(p.x, p.y);
    let shownAt = 0;
    for (const n of [1, 2]) {
      await down();
      await page.waitForFunction(() => document.querySelector('#plain').hasAttribute('data-lc-long-press'));
      check(await bubble(page).count() === 0, `CA-4 ${method}, appui court ${n} : aucune bulle pendant l'appui`, 'bulle présente');
      await up();
      shownAt = Date.now();
      await bubble(page).waitFor();
      await announced(page);
      check(true, `CA-4 ${method}, appui court ${n} : « ${HINT} » visible et annoncé`);
    }
    await bubble(page).waitFor({ state: 'detached', timeout: 6000 });
    const ms = Date.now() - shownAt;
    check(ms >= 3500, `CA-4 ${method} : la bulle reste 4 s puis s'en va`, `${ms} ms`);
    const c = await counts(page);
    check(!c.done.plain && c.clicks === 0, `CA-4 ${method} : deux appuis courts, aucune émission`, j(c));
  });
}

await step('CA-6 formulaire', {}, async (page) => {
  await page.locator('#in-form').scrollIntoViewIfNeeded();
  check(await page.locator('#in-form').getAttribute('type') === 'button', 'CA-6 le bouton est de type "button"', 'autre type');
  const p = await center(page, 'in-form');
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await waitDone(page, 'in-form', 1);
  await page.mouse.up();
  await page.mouse.click(p.x, p.y);
  await page.focus('#in-form');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await page.focus('#field');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await calm(page, 200);
  const c = await counts(page);
  check(c.clicks === 0 && c.submits === 0, 'CA-6 ni (click) ni envoi du formulaire (appui, clic court, Entrée et Espace, Entrée dans un champ)', j(c));
  check(c.done['in-form'] === 1 && await bubble(page, 'Activer encore').count() === 0, 'CA-6 Entrée deux fois dans un champ : rien n\'est armé', j(c));
  // Deux clics d'assistance : l'action part, le formulaire non. Puis témoin : le compteur d'envois est bien branché.
  await page.waitForTimeout(1100); // la marque du geste réel dure une seconde : un clic plus tôt est absorbé
  await page.locator('#in-form').dispatchEvent('click');
  await page.waitForTimeout(600); // durée à observer : écart minimal entre les deux clics
  await page.locator('#in-form').dispatchEvent('click');
  await calm(page, 100);
  const d = await counts(page);
  check(d.done['in-form'] === 2 && d.submits === 0 && d.clicks === 0, 'CA-6 clic d\'assistance confirmé : émet sans envoyer le formulaire', j(d));
  await page.locator('#in-form').evaluate((e) => e.form.requestSubmit());
  await calm(page, 100);
  check((await counts(page)).submits === 1, 'CA-6 témoin : un envoi réel du formulaire est compté', j(await counts(page)));
});

// La molette fait défiler sans `pointercancel` ni `pointermove` : le bouton quitte le pointeur, l'appui doit tomber.
for (const [label, id] of [['page', 'plain'], ['conteneur', 'row-2']]) {
  await step(`CA-2 molette ${label}`, {}, async (page) => {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    const p = await center(page, id);
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    await page.waitForTimeout(300);
    await page.mouse.wheel(0, label === 'page' ? 500 : 90);
    await page.waitForTimeout(1300); // durée à observer : l'appui annulé ne part pas
    const moved = Math.abs((await center(page, id)).y - p.y);
    check(moved > 50 && await done(page, id) === 0, `CA-2 défilement à la molette (${label}) pendant l'appui : rien n'est émis`, j({ moved, ...(await counts(page)) }));
    await page.mouse.up();
  });
}

for (const label of ['blur de la fenêtre', 'relâchement caché par un parent']) {
  await step(`CA-2 bis ${label}`, {}, async (page) => {
    const p = await center(page, 'plain');
    await page.mouse.move(p.x, p.y);
    if (label !== 'blur de la fenêtre') await page.locator('#plain').evaluate((e) => e.parentElement.addEventListener('pointerup', (event) => event.stopPropagation()));
    await page.mouse.down();
    await page.waitForTimeout(300);
    if (label === 'blur de la fenêtre') await page.evaluate(() => window.dispatchEvent(new Event('blur'))); // simulé : Chromium sans tête ne perd pas le focus
    else await page.mouse.up();
    await page.waitForTimeout(1300); // durée à observer : l'appui annulé ne part pas
    check(await done(page, 'plain') === 0 && !await pressing(page, 'plain'), `CA-2 bis ${label} : rien n'est émis`, j(await counts(page)));
  });
}

// Bouton hors écran : l'armement doit rester lisible à l'écran et le second clic confirmer.
await step('CA-5 bouton hors écran', {}, async (page) => {
  await page.setViewportSize({ width: 1280, height: 360 });
  const press = () => page.locator('#in-form').evaluate((e) => e.click());
  const top = await page.locator('#in-form').evaluate((e) => e.getBoundingClientRect().top);
  await press();
  await page.waitForTimeout(700); // durée à observer : écart minimal entre les deux clics
  const box = await bubble(page, 'Activer encore').boundingBox();
  check(top >= 360 && box !== null && box.y >= 0 && box.y + box.height <= 360 && await done(page, 'in-form') === 0,
    'CA-5 bouton hors écran : le premier clic n\'émet rien et la bulle armée est visible dans la fenêtre', j({ top, box, ...(await counts(page)) }));
  await press();
  await calm(page, 100);
  check(await done(page, 'in-form') === 1, 'CA-5 bouton hors écran : le second clic d\'assistance confirme', j(await counts(page)));
});

/** Anneau et géométrie du bouton, couleurs résolues par un canevas (tout format CSS). */
const ring = (page, id) => page.evaluate((id) => {
  const e = document.getElementById(id);
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const rgba = (css) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data]; };
  const lum = ([r, g, b]) => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  let back = [255, 255, 255, 255];
  for (let n = e.parentElement; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] > 250) { back = c; break; } }
  const after = getComputedStyle(e, '::after'), own = getComputedStyle(e);
  const colors = (after.backgroundImage.match(/(?:rgba?|hsla?|oklab|oklch|lab|lch|color)\([^()]*\)/g) ?? []).map(rgba);
  const full = colors.sort((a, b) => b[3] - a[3])[0];
  // Une couleur translucide (`Highlight` de `forced-colors` : alpha 0,8 sous Chromium) se juge composée sur le fond.
  const painted = full?.slice(0, 3).map((v, i) => (v * full[3] + back[i] * (255 - full[3])) / 255);
  const [hi, lo] = painted ? [lum(painted), lum(back)].sort((a, b) => b - a) : [0, 0];
  return {
    content: after.content, opacity: Number(after.opacity), image: after.backgroundImage, color: full, back,
    contrast: painted ? (hi + 0.05) / (lo + 0.05) : 0,
    extent: -parseFloat(after.top) - parseFloat(own.borderTopWidth),
    focus: own.outlineStyle === 'none' ? 0 : parseFloat(own.outlineOffset) + parseFloat(own.outlineWidth),
    error: rgba(own.getPropertyValue('--lc-sys-color-error')),
    box: [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight],
    progress: Number(e.style.getPropertyValue('--_long-press-progress')),
  };
}, id);

const rings = async (label, options) => {
  await step(label, options, async (page) => {
    const ids = await page.locator('[data-variant]').evaluateAll((all) => all.map((e) => e.id));
    for (const color of ['default', 'error']) {
      if (color === 'error') await page.locator('main').evaluate((e) => e.style.setProperty('--lc-long-press-color', 'var(--lc-sys-color-error)'));
      const bad = [], moved = [];
      for (const id of ids) {
        await page.focus(`#${id}`);
        const rest = await ring(page, id);
        await page.keyboard.down('Enter');
        await page.waitForFunction((id) => Number(document.getElementById(id).style.getPropertyValue('--_long-press-progress')) > 0.02, id);
        const held = await ring(page, id);
        await page.keyboard.up('Enter');
        const visible = held.content !== 'none' && held.opacity === 1 && held.image.includes('conic-gradient');
        const wanted = color === 'default' || options.forced === 'active' || j(held.color) === j(held.error);
        if (!visible || !wanted || held.contrast < 3 || held.extent < held.focus + 2.5) bad.push({ id, visible, wanted, contrast: held.contrast.toFixed(2), extent: held.extent, focus: held.focus });
        if (j(held.box) !== j(rest.box)) moved.push({ id, rest: rest.box, held: held.box });
      }
      check(ids.length === 18 && bad.length === 0, `CA-9 ${label}, couleur ${color} : anneau visible à 3:1 au moins, au-delà de l'anneau de focus (18 variantes)`, j(bad.slice(0, 4)));
      check(moved.length === 0, `CA-9 ${label}, couleur ${color} : le bouton ne change ni de taille ni de place`, j(moved.slice(0, 4)));
    }
    await page.focus('#plain');
    await page.keyboard.down('Enter');
    await page.waitForFunction(() => Number(document.getElementById('plain').style.getPropertyValue('--_long-press-progress')) >= 0.5);
    const mid = await ring(page, 'plain');
    await waitDone(page, 'plain', 1);
    const end = await ring(page, 'plain');
    await page.keyboard.up('Enter');
    check(mid.progress < 0.9 && end.progress === 1 && end.opacity === 1 && mid.image !== end.image, `CA-9 ${label} : anneau partiel à mi-chemin, plein à la fin`, j([mid.progress, end.progress, mid.image, end.image]));
  });
};
// Contextes indépendants : en parallèle, la suite tient sous la minute.
await Promise.all([
  ...THEMES.flatMap((theme) => [390, 1280].map((width) => rings(`${theme.name} ${width} px`, { theme, width }))),
  ...[LIGHT, DARK].map((theme) => rings(`forced-colors ${theme.name}`, { theme, forced: 'active' })),
]);

for (const motion of ['reduce', 'no-preference']) {
  await step(`CA-10 ${motion}`, { motion }, async (page) => {
    await page.focus('#plain');
    await page.evaluate(() => {
      window.__seen = new Set();
      const e = document.getElementById('plain');
      const tick = () => { if (e.hasAttribute('data-lc-long-press')) window.__seen.add(Number(e.style.getPropertyValue('--_long-press-progress'))); requestAnimationFrame(tick); };
      tick();
    });
    await timer(page, 'plain');
    await page.keyboard.down('Enter');
    const ms = await elapsed(page);
    await page.keyboard.up('Enter');
    const seen = await page.evaluate(() => [...window.__seen]);
    const quarters = seen.every((v) => [0, 0.25, 0.5, 0.75, 1].includes(v));
    if (motion === 'reduce') check(quarters && seen.length >= 3 && onTime(ms), 'CA-10 mouvement réduit : progression par quarts, même durée et émission', j([seen, ms]));
    else check(!quarters && seen.length > 8, 'CA-10 témoin sans mouvement réduit : progression continue', j(seen));
  });
}

await step('CA-11 toucher', { width: 390, touch: true }, async (page, context) => {
  const finger = await touchDriver(page, context);
  const p = await center(page, 'plain');
  await timer(page, 'plain');
  await finger.start(p);
  await page.waitForFunction(() => document.getElementById('plain').hasAttribute('data-lc-long-press'));
  const prevented = await page.locator('#plain').evaluate((e) => !e.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
  check(prevented && await pressing(page, 'plain'), 'CA-11 pendant l\'appui au doigt : contextmenu annulé', j(prevented));
  const ms = await elapsed(page);
  check(onTime(ms), 'CA-1 doigt : part à la durée', `${ms} ms`);
  const selected = await page.evaluate(() => String(getSelection()));
  check(selected === '', 'CA-11 aucun texte sélectionné', selected);
  await finger.end();
  await calm(page, 100);
  check(await done(page, 'plain') === 1, 'CA-1 doigt : une seule émission', j(await counts(page)));
  await page.locator('#in-form').scrollIntoViewIfNeeded();
  const q = await center(page, 'in-form');
  const top = await page.evaluate(() => window.scrollY);
  await finger.start(q);
  await page.waitForFunction(() => document.getElementById('in-form').hasAttribute('data-lc-long-press'));
  for (let i = 1; i <= 10; i += 1) await finger.move({ x: q.x, y: q.y - 25 * i });
  await finger.end();
  await page.waitForFunction((top) => window.scrollY > top, top, { timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(1300); // durée à observer : l'appui annulé ne part pas
  const state = [top, await page.evaluate(() => window.scrollY), await pressing(page, 'in-form'), await done(page, 'in-form')];
  check(state[1] > top && !state[2] && state[3] === 0, 'CA-11 un défilement parti du bouton défile et annule', j(state));
});

for (const theme of [LIGHT, DARK]) {
  await step(`CA-12 ${theme.name}`, { theme }, async (page) => {
    await page.evaluate(axeSource);
    const audit = async (label, context) => {
      await calm(page, 200);
      const violations = await axeRun(page, { resultTypes: ['violations'] }, undefined, context);
      check(violations.length === 0, `CA-12 ${theme.name} : axe ${label}`, j(violations));
    };
    await audit('au repos', '#storybook-root');
    const names = () => page.locator('#plain, #tip').evaluateAll((all) => all.map((e) => [e.textContent.trim(), e.getAttribute('aria-label')]));
    const before = await names();
    await page.hover('#tip');
    await bubble(page, 'Retirer la ligne').waitFor();
    check(true, `CA-12 ${theme.name} : lcTooltip sur le même bouton s'affiche`);
    await page.locator('#plain').dispatchEvent('click'); // clic d'assistance : arme
    await bubble(page, 'Activer encore pour confirmer').waitFor();
    check(j(await names()) === j(before), `CA-12 ${theme.name} : nom accessible inchangé`, j([before, await names()]));
    await audit('armé, bulle affichée', '.cdk-overlay-container');
  });
}

// Appui court juste après l'arrivée de la souris (info-bulle en attente) puis info-bulle déjà ouverte.
for (const [label, before] of [['en attente', 100], ['ouverte', 800]]) {
  await step(`info-bulle ${label}`, {}, async (page) => {
    const p = await center(page, 'tip');
    await page.mouse.move(p.x, p.y);
    await page.waitForTimeout(before); // durée à observer : l'info-bulle s'ouvre après 500 ms
    await page.mouse.down();
    await page.waitForTimeout(100);
    await page.mouse.up();
    await bubble(page).waitFor();
    await page.waitForTimeout(800); // au-delà du délai d'ouverture de l'info-bulle
    check(await bubble(page, 'Retirer la ligne').count() === 0 && await bubble(page).count() === 1, `info-bulle ${label} : seul « ${HINT} » reste à l'écran`, await page.locator('.lc-tooltip__box').allTextContents().then(j));
    await bubble(page).waitFor({ state: 'detached', timeout: 6000 });
    await page.mouse.move(0, 0);
    await page.mouse.move(p.x, p.y);
    await bubble(page, 'Retirer la ligne').waitFor();
    check(true, `info-bulle ${label} : une nouvelle arrivée de la souris la rouvre`);
  });
}

const sheetOpen = (page) => page.evaluate(() => document.querySelector('.lc-sheet__dialog').open);
const openSheet = async (page) => {
  await page.locator('#sheet-open').click();
  await page.waitForSelector('.lc-sheet__dialog[open]');
  await calm(page, 300);
};

// Seul le doigt prouve l'avalage : sans lui, Chromium émet le clic de compatibilité sur le bouton découvert (vérifié par mutation) ;
// à la souris, le clic vise l'ancêtre commun de l'appui et du relâchement, le contrôle passe aussi sans.
for (const method of ['souris', 'doigt']) {
  await step(`CA-3 bis ${method}`, { width: 390, touch: method === 'doigt' }, async (page, context) => {
    const finger = method === 'doigt' ? await touchDriver(page, context) : null;
    await openSheet(page);
    const p = await center(page, 'in-sheet');
    // Le bouton de page vient exactement sous celui de la feuille.
    await page.locator('#under').evaluate((e, p) => Object.assign(e.style, { position: 'fixed', left: `${p.x - e.offsetWidth / 2}px`, top: `${p.y - e.offsetHeight / 2}px` }), p);
    if (finger) await finger.start(p);
    else {
      await page.mouse.move(p.x, p.y);
      await page.mouse.down();
    }
    await waitDone(page, 'in-sheet', 1);
    await page.waitForFunction(() => !document.querySelector('.lc-sheet__dialog').open);
    if (finger) await finger.end();
    else await page.mouse.up();
    await page.waitForTimeout(300); // durée à observer : le click de compatibilité du toucher suit le relâchement
    check(await done(page, 'under') === 0, `CA-3 bis ${method} : le relâchement après la fermeture de la feuille ne clique rien dessous`, j(await counts(page)));
    if (finger) {
      await finger.start(p);
      await finger.end();
    } else await page.mouse.click(p.x, p.y);
    await waitDone(page, 'under', 1).catch(() => {});
    check(await done(page, 'under') === 1, `CA-3 bis ${method} : un nouvel appui aussitôt après marche`, j(await counts(page)));
  });
}

/** Volets qui se ferment à Échap : comment les ouvrir, et s'ils sont encore ouverts. */
const PANELS = [
  { name: 'lc-sheet', target: 'in-sheet', open: openSheet, shown: sheetOpen },
  {
    name: 'lc-dialog', target: 'in-dialog',
    open: async (page) => { await page.locator('#in-dialog-open').click(); await page.locator('#in-dialog').waitFor(); await calm(page, 300); },
    shown: (page) => page.evaluate(() => !!document.getElementById('in-dialog')),
  },
  {
    name: 'tiroir', target: 'in-drawer', story: 'drawer',
    open: async (page) => { await page.locator('.lc-shell__menu').click(); await calm(page, 500); },
    shown: (page) => page.evaluate(() => document.querySelector('.lc-shell__nav').classList.contains('lc-shell__nav--open')),
  },
];
for (const panel of PANELS) {
  await step(`CA-2 ter ${panel.name}`, { width: 390 }, async (page) => {
    if (panel.story) {
      await page.goto(`${server.base}/iframe.html?id=qa-overlays-long-press--${panel.story}&viewMode=story`);
      await page.waitForSelector('.lc-shell__menu');
    }
    await panel.open(page);
    await page.focus(`#${panel.target}`);
    await page.keyboard.down('Enter');
    await page.keyboard.press('Escape');
    await page.keyboard.up('Enter');
    await page.waitForTimeout(1300); // durée à observer : ni action, ni fermeture
    check(await panel.shown(page) && await done(page, panel.target) === 0, `CA-2 ter ${panel.name} : Échap pendant l'appui n'annule que l'appui`, j(await counts(page)));
    await page.locator(`#${panel.target}`).dispatchEvent('click'); // clic d'assistance : arme
    await bubble(page, 'Activer encore pour confirmer').waitFor();
    await page.keyboard.press('Escape');
    await calm(page, 500);
    check(await panel.shown(page) && await bubble(page, 'Activer encore pour confirmer').count() === 0, `CA-2 ter ${panel.name} : Échap armé désarme sans fermer`, 'fermé ou encore armé');
    await page.keyboard.press('Escape');
    await calm(page, 800);
    check(!await panel.shown(page), `CA-2 ter ${panel.name} : l'Échap suivant ferme`, 'encore ouvert');
  });
}

await browser.close();
server.close();
process.exit(failures ? 1 : 0);
