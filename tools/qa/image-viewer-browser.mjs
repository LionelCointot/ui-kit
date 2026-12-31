// Acceptation navigateur de docs/specs/2026-12-visionneuse-et-vignette.md (critères N : CA-1, CA-2, CA-3, CA-6, CA-9, CA-10, plus CA-5 et CA-7 sur le rendu).
//   node tools/qa/image-viewer-browser.mjs   Storybook statique (STORYBOOK_DIR ou dist/storybook). Chromium seul (balayage par CDP).
// Stories de la visionneuse : cinq images (claire, sombre, très large, très haute, en échec), ouvertes par des boutons « Ouvrir {nom} » ;
// `from-overlays` : un bouton « …dialogue… » et un bouton « …feuille… », chacun montrant les mêmes boutons « Ouvrir ».
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDtcg, renderThemeCss } from '../../packages/tokens/theme/index.js';
import { axeRun } from './axe.mjs';
import { isCalm } from './reduced.mjs';
import { launch } from './launch.mjs';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dist = process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook');
const server = await staticServer(dist);
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const j = JSON.stringify;
const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

const relief = (name, base) => {
  const source = JSON.parse(readFileSync(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8'));
  return { name, base, css: renderThemeCss({ ...fromDtcg(source, { name, extends: base }), name, extends: base }) };
};
const LIGHT = { name: 'clair', base: 'default' }, DARK = { name: 'sombre', base: 'dark' };
const THEMES = [LIGHT, DARK, relief('relief-clair', 'default'), relief('relief-sombre', 'dark')];

// Ids des stories : ceux de la vignette sont retrouvés dans l'index de Storybook.
const PLAYGROUND = 'overlay-image-viewer--playground';
const OVERLAYS = 'overlay-image-viewer--from-overlays';
const ids = Object.keys((await (await fetch(`${server.base}/index.json`)).json()).entries);
const GRID = ids.find((id) => id.endsWith('thumbnail--grid')) ?? 'data-thumbnail--grid';

const VIEWER = 'dialog[open]:not(.lc-sheet__dialog)';
const OPENER = '#storybook-root button[aria-label^="Ouvrir "]';

const step = async (label, { story = PLAYGROUND, width = 1280, height = 800, theme = LIGHT, motion = 'reduce', forcedColors = 'none', touch = false }, run) => {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: motion, forcedColors, hasTouch: touch, isMobile: touch });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [], outside = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(server.base)) outside.push(r.url()); });
    await page.goto(`${server.base}/iframe.html?id=${story}&viewMode=story&globals=theme:${theme.base}`);
    await page.waitForSelector('#storybook-root button, #storybook-root img');
    if (theme.css) {
      await page.addStyleTag({ content: theme.css });
      await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme.name);
    }
    await calm(page, 100);
    await run(page, context);
    check(errors.length === 0, `${label} : aucune erreur de page`, errors.join(' | '));
    check(outside.length === 0, `${label} : aucune requête vers une autre origine`, outside.join(' '));
  } catch (e) {
    check(false, label, String(e.message).split('\n')[0]);
  }
  await context.close();
};

const settle = (page) => calm(page, 250);
const isOpen = async (page) => { await settle(page); return (await page.locator(VIEWER).count()) === 1; };
const closed = (page) => page.waitForSelector(VIEWER, { state: 'detached', timeout: 2000 }).then(() => true, async () => (await page.locator(VIEWER).count()) === 0);
const openAt = async (page, i = 0) => {
  await page.locator(OPENER).nth(i).click();
  await page.waitForSelector(VIEWER);
  await settle(page);
};

/** Ce que la visionneuse montre : rang (« n sur 5 »), image au centre de l'écran, sa partie réellement peinte, nombre d'images demandées. */
const state = (page) => page.evaluate((s) => {
  const d = document.querySelector(s);
  const cx = innerWidth / 2;
  const imgs = [...d.querySelectorAll('img[src]')];
  const img = imgs.find((i) => { const r = i.getBoundingClientRect(); return r.width > 0 && r.left <= cx && r.right >= cx && getComputedStyle(i).visibility !== 'hidden'; });
  let painted = null;
  if (img?.naturalWidth) {
    const r = img.getBoundingClientRect(), fit = getComputedStyle(img).objectFit;
    let w = r.width, h = r.height;
    if (fit === 'contain' || fit === 'scale-down') {
      const k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight, fit === 'scale-down' ? 1 : Infinity);
      w = img.naturalWidth * k; h = img.naturalHeight * k;
    }
    painted = { l: r.left + (r.width - w) / 2, t: r.top + (r.height - h) / 2, w, h, nw: img.naturalWidth, nh: img.naturalHeight };
  }
  const rank = d.textContent.match(/(\d+) sur (\d+)/);
  return { rank: rank ? Number(rank[1]) : null, alt: img?.alt ?? null, painted, loaded: imgs.length, neighboursInert: imgs.filter((i) => i !== img).every((i) => i.closest('[inert]')), currentInert: !!img?.closest('[inert]') };
}, VIEWER);
const rank = async (page) => { await settle(page); return (await state(page)).rank; };
const button = (page, name) => page.locator(VIEWER).getByRole('button', { name });
const nav = { previous: /précédent/i, next: /suivant/i, close: /^Fermer/ };

/** Un point du fond : hors de l'image peinte et hors des commandes. */
const band = async (page) => {
  const point = await page.evaluate(({ s, p }) => {
    const d = document.querySelector(s);
    const tries = [[p.l / 2, innerHeight * 0.75], [innerWidth - p.l / 2, innerHeight * 0.75], [innerWidth * 0.25, (p.t + p.h + innerHeight) / 2], [innerWidth * 0.25, p.t - 12]];
    for (const [x, y] of tries) {
      const inImage = x > p.l - 4 && x < p.l + p.w + 4 && y > p.t - 4 && y < p.t + p.h + 4;
      const e = document.elementFromPoint(x, y);
      if (!inImage && x > 2 && y > 2 && x < innerWidth - 2 && y < innerHeight - 2 && e && d.contains(e) && !e.closest('button, a, header')) return { x, y };
    }
    return null;
  }, { s: VIEWER, p: (await state(page)).painted });
  if (!point) throw new Error('aucun point de fond à côté de l\'image');
  return point;
};
const center = (p) => ({ x: p.l + p.w / 2, y: p.t + p.h / 2 });
const press = async (page, from, to) => {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 5 });
  await page.mouse.up();
};

await step('CA-1 ouvrir et fermer', {}, async (page) => {
  const names = await page.locator(OPENER).evaluateAll((l) => l.map((b) => b.getAttribute('aria-label').replace('Ouvrir ', '')));
  check(names.length === 5, 'CA-1 la story propose cinq images', j(names));
  for (let i = 0; i < 4; i += 1) {
    await openAt(page, i);
    const s = await state(page), p = s.painted;
    check(s.rank === i + 1 && s.alt === names[i], `CA-1 ouvrir au rang ${i + 1} montre cette image`, j(s));
    const whole = p && p.l >= -0.5 && p.t >= -0.5 && p.l + p.w <= 1280.5 && p.t + p.h <= 800.5 && p.w <= p.nw + 0.5 && p.h <= p.nh + 0.5 && Math.abs(p.w / p.h - p.nw / p.nh) / (p.nw / p.nh) < 0.01;
    check(whole, `CA-1 rang ${i + 1} : image entière, ni déformée ni agrandie`, j(p));
    await button(page, nav.close).click();
    check(await closed(page), `CA-1 rang ${i + 1} : la croix ferme`, 'restée ouverte');
  }
  await openAt(page);
  await page.keyboard.press('Escape');
  check(await closed(page), 'CA-1 Échap ferme', 'restée ouverte');
  for (const [i, kind] of [[2, 'très large'], [3, 'très haute']]) {
    await openAt(page, i);
    const point = await band(page);
    await page.mouse.click(point.x, point.y);
    check(await closed(page), `CA-1 image ${kind} : un clic dans la bande à côté ferme`, j(point));
  }
  await openAt(page, 3);
  const image = center((await state(page)).painted), out = await band(page);
  await page.mouse.click(image.x, image.y);
  check(await isOpen(page), 'CA-1 un clic sur l\'image ne ferme pas', 'fermée');
  await press(page, image, out);
  check(await isOpen(page), 'CA-1 un appui sur l\'image relâché dehors ne ferme pas', 'fermée');
  await press(page, out, image);
  check(await isOpen(page), 'CA-1 un appui dehors relâché sur l\'image ne ferme pas', 'fermée');
  await press(page, out, { x: out.x + 30, y: out.y - 40 });
  check(await isOpen(page), 'CA-1 un glissement dans le fond ne ferme pas', 'fermée');
  await button(page, nav.previous).click();
  check(await isOpen(page), 'CA-1 un clic sur une commande ne ferme pas', 'fermée');
});

await step('CA-2 flèches et boutons', {}, async (page) => {
  await openAt(page);
  const seen = [await rank(page)];
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowLeft']) { await page.keyboard.press(key); seen.push(await rank(page)); }
  check(j(seen) === j([1, 1, 2, 3, 2]), 'CA-2 flèches : une image à la fois, dans le bon sens, sans boucle au début', j(seen));
  const s = await state(page);
  check(s.neighboursInert && !s.currentInert, 'CA-3 les images voisines sont inert, pas la courante', j(s));
  const announced = await page.locator(VIEWER).evaluate((d) => [...d.querySelectorAll('[aria-live], [role="status"]')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
  check(announced.some((t) => t.includes(`${s.alt}, 2 sur 5`)), 'CA-3 le changement est annoncé « nom, 2 sur 5 »', j([s.alt, announced]));
  await button(page, nav.next).focus();
  const forward = [];
  for (let i = 0; i < 4; i += 1) {
    await page.keyboard.press('Enter');
    forward.push(await rank(page));
    forward.push((await state(page)).loaded <= 3);
  }
  check(j(forward.filter((v) => typeof v === 'number')) === j([3, 4, 5, 5]), 'CA-2 bouton suivant : une image à la fois, sans boucle à la fin', j(forward));
  check(forward.filter((v) => typeof v === 'boolean').every(Boolean), 'CA-7 jamais plus de trois images avec un src', j(forward));
  const end = await button(page, nav.next).evaluate((b) => ({ inactive: b.disabled || b.getAttribute('aria-disabled') === 'true', focus: document.activeElement === b }));
  check(end.inactive && end.focus, 'CA-2 au bout, le bouton est inactif et garde le focus', j(end));
  const failed = await page.locator(VIEWER).evaluate((d) => ({ status: [...d.querySelectorAll('[role="status"]')].map((e) => e.textContent.trim()).join(' '), text: d.textContent }));
  check(failed.status.length > 0 && /Ouvrir|sur 5/.test(failed.text), 'CA-5 image en échec : un message en role="status"', j(failed));
  await button(page, nav.previous).click();
  check((await rank(page)) === 4, 'CA-5 depuis l\'image en échec, la précédente s\'affiche', j(await state(page)));
});

await step('CA-2 balayage et rotation', { width: 360, height: 740, touch: true }, async (page, context) => {
  await openAt(page);
  const cdp = await context.newCDPSession(page);
  // Vrai toucher point par point : `synthesizeScrollGesture` ne fait rien défiler dans ce Chromium sans écran.
  const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y: 370 }] });
  const swipe = async (dx) => {
    const from = dx < 0 ? 320 : 40;
    await touch('touchStart', from);
    for (let i = 1; i <= 14; i += 1) { await touch('touchMove', from + (dx * i) / 14); await page.waitForTimeout(16); }
    await touch('touchEnd');
    await page.waitForTimeout(700);
    return (await page.locator(VIEWER).count()) ? rank(page) : 'fermée';
  };
  const seen = [await swipe(-280), await swipe(-280), await swipe(280)];
  check(j(seen) === j([2, 3, 2]), 'CA-2 balayage : une image par geste, dans le bon sens', j(seen));
  const before = await state(page);
  await page.setViewportSize({ width: 740, height: 360 });
  await page.waitForTimeout(400);
  await settle(page);
  const after = await state(page);
  check(after.rank === before.rank && after.alt === before.alt, 'CA-2 une rotation garde l\'image', j([before, after]));
  await page.setViewportSize({ width: 360, height: 740 });
  await page.waitForTimeout(400);
  const edge = [await swipe(280), await swipe(280)];
  check(j(edge) === j([1, 1]), 'CA-2 balayage au-delà de la première : ni boucle, ni sortie de la page, ni fermeture', j(edge));
});

await step('CA-3 focus et page', {}, async (page) => {
  await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<div style="height:3000px"></div>'));
  await openAt(page, 1);
  const focused = () => page.evaluate((s) => { const a = document.activeElement; return { name: a.getAttribute('aria-label') ?? a.textContent.trim(), inside: !!a.closest(s), body: a === document.body }; }, VIEWER);
  const first = await focused();
  check(first.inside && /^Fermer/.test(first.name), 'CA-3 à l\'ouverture, le focus est sur la croix', j(first));
  const out = [];
  for (const key of [...Array(8).fill('Tab'), ...Array(8).fill('Shift+Tab')]) {
    await page.keyboard.press(key);
    const f = await focused();
    if (!f.inside && !f.body) out.push(f.name);
  }
  check(out.length === 0, 'CA-3 le focus est piégé', j(out));
  const y = await page.evaluate(() => scrollY);
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(300);
  check((await page.evaluate(() => scrollY)) === y, 'CA-3 la page ne défile pas derrière', j([y, await page.evaluate(() => scrollY)]));
  await page.keyboard.press('Escape');
  await closed(page);
  await settle(page);
  check(await page.locator(OPENER).nth(1).evaluate((b) => b === document.activeElement), 'CA-3 le focus est rendu à la vignette', j(await focused()));
  await page.mouse.wheel(0, 500);
  const moved = await page.waitForFunction((y0) => scrollY > y0, y, { timeout: 2000 }).then(() => true, () => false);
  check(moved, 'CA-3 la page défile de nouveau après', 'bloquée');
  await page.evaluate(() => { scrollTo(0, 0); history.pushState({}, '', `${location.search}#visite`); });
  await openAt(page);
  await page.goBack();
  check(await closed(page), 'CA-3 une navigation (retour) ferme', 'restée ouverte');
  await openAt(page, 2);
  await page.locator(OPENER).nth(2).evaluate((b) => b.remove());
  await page.keyboard.press('Escape');
  check(await closed(page), 'CA-3 vignette disparue : la fermeture passe sans erreur', 'restée ouverte');
});

for (const [label, trigger, host] of [['un dialogue', /dialogue/i, '.cdk-overlay-container [role="dialog"]'], ['une feuille', /feuille/i, 'dialog.lc-sheet__dialog[open]']]) {
  await step(`CA-3 depuis ${label}`, { story: OVERLAYS }, async (page) => {
    await page.getByRole('button', { name: trigger }).first().click();
    await page.waitForSelector(host);
    await settle(page);
    const opener = page.locator(host).locator('button[aria-label^="Ouvrir "]').first();
    await opener.click();
    await page.waitForSelector(VIEWER);
    await settle(page);
    const top = await page.evaluate((s) => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest(s), VIEWER);
    check(top, `CA-3 depuis ${label} : la visionneuse est au-dessus`, 'recouverte');
    await page.keyboard.press('Escape');
    const gone = await closed(page);
    await settle(page);
    const kept = (await page.locator(host).count()) === 1;
    check(gone && kept, `CA-3 depuis ${label} : Échap ne ferme que la visionneuse`, j({ gone, kept }));
    check(kept && await opener.evaluate((b) => b === document.activeElement), `CA-3 depuis ${label} : focus rendu à la vignette`, 'ailleurs');
  });
}

/** Boîtes des commandes (boutons et liens) de la visionneuse. */
const commands = (page) => page.evaluate((s) => [...document.querySelector(s).querySelectorAll('button, a[href]')].filter((e) => e.getClientRects().length && !e.closest('[inert]')).map((e) => {
  const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return { name: e.getAttribute('aria-label') ?? e.textContent.trim(), l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, hit: e === hit || e.contains(hit) };
}), VIEWER);
const layout = async (page, label) => {
  const list = await commands(page), size = page.viewportSize(), p = (await state(page)).painted;
  const bad = list.filter((c) => c.w < 43.5 || c.h < 43.5 || c.l < -0.5 || c.t < -0.5 || c.r > size.width + 0.5 || c.b > size.height + 0.5 || !c.hit || !c.name);
  const overlap = list.some((a, i) => list.slice(i + 1).some((b) => a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5));
  check(list.length >= 3 && bad.length === 0 && !overlap, `CA-6 ${label} : commandes nommées de 44 px, dans l'écran, sans recouvrement`, j({ bad, overlap, n: list.length }));
  check(p && p.w > 20 && p.h > 20 && p.l >= -0.5 && p.t >= -0.5 && p.l + p.w <= size.width + 0.5 && p.t + p.h <= size.height + 0.5, `CA-6 ${label} : image entière à l'écran`, j([p, size]));
};

const backgrounds = [];
for (const theme of THEMES) {
  await step(`CA-6 ${theme.name}`, { theme }, async (page) => {
    await page.evaluate(axeSource);
    for (const [i, photo] of [[0, 'claire'], [1, 'sombre']]) {
      await openAt(page, i);
      const violations = await axeRun(page, { resultTypes: ['violations'] }, undefined, VIEWER);
      check(violations.length === 0, `CA-6 ${theme.name}, photo ${photo} : axe`, j(violations));
      if (i === 0) backgrounds.push(await page.locator(VIEWER).evaluate((d) => [getComputedStyle(d).backgroundColor, getComputedStyle(d, '::backdrop').backgroundColor].find((c) => c !== 'rgba(0, 0, 0, 0)') ?? 'transparent'));
      await page.keyboard.press('Escape');
      await closed(page);
    }
  });
}
check(backgrounds.length === 4 && new Set(backgrounds).size === 1 && backgrounds[0] !== 'transparent', 'CA-6 fond identique dans les quatre thèmes', j(backgrounds));

for (const [label, options, zoom] of [['320 px', { width: 320, height: 640, touch: true }], ['paysage', { width: 740, height: 360, touch: true }], ['texte à 200 %', { width: 360, height: 740 }, true], ['couleurs forcées', { forcedColors: 'active' }]]) {
  await step(`CA-6 ${label}`, options, async (page) => {
    if (zoom) await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await openAt(page);
    await layout(page, label);
  });
}

await step('CA-6 info-bulle', {}, async (page) => {
  await openAt(page);
  const probe = await page.evaluate((s) => {
    const container = document.querySelector('.cdk-overlay-container') ?? document.querySelector(s).appendChild(Object.assign(document.createElement('div'), { className: 'qa-absent' }));
    const tip = container.appendChild(Object.assign(document.createElement('div'), { textContent: 'sonde' }));
    tip.style.cssText = 'position:fixed;left:200px;top:300px;width:100px;height:40px;background:#fff;pointer-events:auto;z-index:9999';
    const seen = document.elementFromPoint(250, 320) === tip;
    tip.remove();
    return { seen, inViewer: !!container.closest(s) };
  }, VIEWER);
  check(probe.seen && probe.inViewer, 'CA-6 une info-bulle (conteneur des surcouches) reste visible au-dessus', j(probe));
});

const running = (page) => page.evaluate((s) => document.getAnimations().filter((a) => a.effect?.target?.closest('dialog') && Number(a.effect.getComputedTiming().duration) > 1).length, VIEWER);
for (const [motion, label] of [['reduce', 'mouvement réduit : au plus un fondu de 200 ms sur place (n° 43)'], ['no-preference', 'mouvement normal : l\'ouverture est animée (témoin)']]) {
  await step(`CA-6 ${label}`, { motion }, async (page) => {
    await page.locator(OPENER).first().click();
    await page.waitForSelector(VIEWER);
    const n = await running(page);
    const calm = motion !== 'reduce' || (await page.evaluate(() => document.getAnimations().map((a) => ({ delay: a.effect.getComputedTiming().delay, duration: a.effect.getComputedTiming().duration, props: [...new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k)))] })))).every(isCalm);
    check(motion === 'reduce' ? calm : n > 0, `CA-6 ${label}`, `${n} animation(s)`);
  });
}

// ---------- Vignette ----------
const ACTION = '#storybook-root lc-thumbnail [lcThumbnailAction]';
const WHITE = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="%23fff"/></svg>';
const BLACK = WHITE.replace('%23fff', '%23000');

/** Disque de l'action (28 px, sur le bouton ou un de ses pseudo-éléments), son trait et la couleur de l'icône, en RVBA lus par un canvas. */
const disc = (action) => action.evaluate((button) => {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data]; };
  const icon = button.querySelector('lc-icon, svg') ?? button;
  for (const e of [button, ...button.querySelectorAll('*')]) {
    for (const pseudo of [null, '::before', '::after']) {
      const s = getComputedStyle(e, pseudo);
      const outer = (size, a, b) => parseFloat(s[size]) + (s.boxSizing === 'content-box' ? parseFloat(s[`border${a}Width`]) + parseFloat(s[`border${b}Width`]) : 0);
      if (Math.abs(outer('width', 'Left', 'Right') - 28) <= 1 && Math.abs(outer('height', 'Top', 'Bottom') - 28) <= 1 && rgba(s.backgroundColor)[3] === 255) {
        return { bg: rgba(s.backgroundColor), border: rgba(s.borderTopColor), width: parseFloat(s.borderTopWidth) || (s.boxShadow !== 'none' ? 1 : 0), icon: rgba(getComputedStyle(icon).color), radius: s.borderTopLeftRadius };
      }
    }
  }
  return null;
});
const luminance = ([r, g, b]) => [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

for (const theme of THEMES) {
  await step(`CA-9 ${theme.name}`, { story: GRID, theme }, async (page) => {
    await page.evaluate(axeSource);
    const violations = await axeRun(page, { resultTypes: ['violations'] });
    check(violations.length === 0, `CA-10 ${theme.name} : axe`, j(violations));
    const action = page.locator(ACTION).first();
    for (const [photo, src, rgb] of [['blanche', WHITE, [255, 255, 255]], ['noire', BLACK, [0, 0, 0]]]) {
      await page.locator('lc-thumbnail:has([lcThumbnailAction]) img').first().evaluate((img, src) => new Promise((done) => { img.onload = done; img.src = src; }), src);
      const d = await disc(action);
      check(d && d.width > 0 && contrast(d.icon, d.bg) >= 3, `CA-9 ${theme.name} : disque de 28 px opaque et bordé, icône à 3:1 (photo ${photo})`, j(d));
      // La spec ne chiffre pas « se voit » : le fond ou le trait doit différer nettement de la photo.
      check(d && Math.max(contrast(d.bg, rgb), contrast(d.border, rgb)) >= 1.25, `CA-9 ${theme.name} : disque visible sur une photo ${photo}`, j(d));
    }
  });
}

await step('CA-9 coin, zone et menu', { story: GRID, width: 360, height: 800 }, async (page) => {
  const geometry = await page.locator('lc-thumbnail:has([lcThumbnailAction])').evaluateAll((list) => list.map((t) => {
    const action = t.querySelector('[lcThumbnailAction]');
    action.scrollIntoView({ block: 'center' });
    const a = action.getBoundingClientRect(), preview = (t.querySelector('img') ?? t.querySelector('lc-icon:not([lcThumbnailAction] lc-icon)').parentElement).getBoundingClientRect();
    const x = a.x + a.width / 2, y = a.y + a.height / 2;
    const misses = [[0, 0], [-21, 0], [21, 0], [0, -21], [0, 21]].filter(([dx, dy]) => !action.contains(document.elementFromPoint(x + dx, y + dy))).length;
    let visible = true;
    for (let e = action; e && e !== t; e = e.parentElement) { const s = getComputedStyle(e); if (s.opacity === '0' || s.visibility === 'hidden') visible = false; }
    return { dx: preview.right - x, dy: y - preview.top, misses, visible };
  }));
  check(geometry.length > 0 && geometry.every((g) => Math.abs(g.dx) <= 22 && Math.abs(g.dy) <= 22), 'CA-9 l\'action est sur le coin haut droit de l\'image', j(geometry));
  check(geometry.every((g) => g.misses === 0), 'CA-9 zone de toucher de 44 px', j(geometry));
  check(geometry.every((g) => g.visible), 'CA-9 l\'action est visible sans survol', j(geometry));
  const menu = page.locator(`${ACTION}[aria-label^="Actions pour "]`).first();
  await menu.click();
  const shown = await page.waitForSelector('[role="menu"]', { timeout: 2000 }).then(() => true, () => false);
  check(shown && (await page.locator(VIEWER).count()) === 0, 'CA-9 un lc-menu s\'accroche à l\'action, sans ouvrir l\'image', j({ shown }));
});

for (const [label, options] of [['320 px', { width: 320, height: 700 }], ['couleurs forcées', { forcedColors: 'active' }]]) {
  await step(`CA-10 ${label}`, { story: GRID, ...options }, async (page) => {
    const boxes = await page.locator('lc-thumbnail').evaluateAll((list) => list.map((t) => {
      const r = t.getBoundingClientRect(), img = t.querySelector('img')?.getBoundingClientRect();
      return { w: r.width, inside: r.left >= -0.5 && r.right <= innerWidth + 0.5, ratio: img ? img.width / img.height : null, edge: img ? Math.abs(img.width - r.width) : 0 };
    }));
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(boxes.length > 0 && wide <= 0 && boxes.every((b) => b.inside && b.w >= 87.5), `CA-10 ${label} : vignettes entières, 88 px au moins, sans défilement horizontal`, j({ wide, boxes }));
    check(boxes.every((b) => b.ratio === null || (Math.abs(b.ratio - 4 / 3) < 0.03 && b.edge <= 2.5)), `CA-10 ${label} : image bord à bord en 4/3`, j(boxes));
    if (options.forcedColors) {
      const d = await disc(page.locator(ACTION).first());
      check(d && d.width > 0 && contrast(d.icon, d.bg) >= 3, 'CA-10 couleurs forcées : disque bordé, icône à 3:1', j(d));
    }
  });
}

await step('CA-10 clavier', { story: GRID }, async (page) => {
  const expected = await page.locator('#storybook-root lc-thumbnail button').evaluateAll((list) => list.map((b, i) => { b.dataset.qa = i; return { opener: !b.hasAttribute('lcThumbnailAction'), thumb: [...document.querySelectorAll('lc-thumbnail')].indexOf(b.closest('lc-thumbnail')) }; }));
  const ordered = expected.every((b, i) => !i || b.thumb > expected[i - 1].thumb || (b.thumb === expected[i - 1].thumb && expected[i - 1].opener && !b.opener));
  await page.locator('[data-qa="0"]').focus();
  const seen = [await page.evaluate(() => document.activeElement.dataset.qa)];
  for (let i = 1; i < Math.min(4, expected.length); i += 1) {
    await page.keyboard.press('Tab');
    seen.push(await page.evaluate(() => document.activeElement.dataset.qa ?? document.activeElement.tagName));
  }
  check(expected.some((b) => b.opener) && ordered && seen.every((v, i) => v === String(i)), 'CA-10 ordre du clavier : l\'aperçu puis son action', j({ expected, seen }));
});

await browser.close();
server.close();
process.exit(failures ? 1 : 0);
