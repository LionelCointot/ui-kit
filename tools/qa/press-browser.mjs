// Appui propre au thème et segment lisible (docs/specs/2026-12-theme-relief-surfaces.md, § 15, CA-34 à CA-38), en navigateur réel.
//   node tools/qa/press-browser.mjs [dossier de captures]        Storybook statique (STORYBOOK_DIR ou dist/storybook), story qa-press--acceptance
// Avec un dossier : étapes de l'appui et du segment, images figées aux temps donnés.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDtcg, renderThemeCss } from '../../packages/tokens/theme/index.js';
import { launch } from './launch.mjs';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const shots = process.argv[2];
if (shots) await mkdir(shots, { recursive: true });
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

const LABEL = '.lc-choice-card__label';
/** Surface pressée → élément qui porte les deux couches. */
const RELIEF = { '#solid': '#solid > .lc-press-layers', '#error': '#error > .lc-press-layers', '#outline': '#outline > .lc-press-layers', '#icon': '#icon > .lc-press-layers', '#loading': '#loading > .lc-press-layers', '#card': '#card', '#kpi': '#kpi', '#kpi-solid': '#kpi-solid',
  [`lc-choice-card:last-of-type ${LABEL}`]: `lc-choice-card:last-of-type ${LABEL} > .lc-press-layers` };
const GLOW = { '#solid': '#solid > .lc-press-layers', '#outline': '#outline > .lc-press-layers', '#flat': '#flat > .lc-press-layers', '#icon': '#icon > .lc-press-layers' };

const INIT = () => {
  window.layers = (selector) => {
    const e = document.querySelector(selector);
    const [up, down] = ['::before', '::after'].map((p) => { const s = getComputedStyle(e, p); return { content: s.content, opacity: Number(s.opacity), shadow: s.boxShadow, duration: s.transitionDuration, easing: s.transitionTimingFunction, property: s.transitionProperty }; });
    return { up, down, isolation: getComputedStyle(e.classList.contains('lc-press-layers') ? e.parentElement : e).isolation };
  };
  // Échantillonne à chaque image l'opacité du creux et l'échelle de la surface, et note ce qui s'anime.
  window.record = (selector, surface) => {
    const e = document.querySelector(selector), host = document.querySelector(surface);
    const samples = [], animated = new Set();
    let on = true;
    const step = () => {
      samples.push({ t: performance.now(), down: Number(getComputedStyle(e, '::after').opacity), up: Number(getComputedStyle(e, '::before').opacity), transform: getComputedStyle(host).transform });
      for (const a of document.getAnimations()) animated.add(a.transitionProperty ?? a.animationName);
      if (on) requestAnimationFrame(step);
    };
    step();
    window.stopRecord = () => { on = false; return { samples, animated: [...animated] }; };
  };
  /** Bords visibles, en pixels de l'écran : de la pastille, et de l'encre du texte si elle se voit. */
  window.segmentEdges = () => {
    const inset = (e) => { const v = getComputedStyle(e).clipPath.match(/inset\(([^)]*?)(?: round.*)?\)/)?.[1].split(' ').map(parseFloat) ?? [0]; return { right: v[1] ?? v[0], left: v[3] ?? v[1] ?? v[0] }; };
    const pill = document.querySelector('.lc-segmented-control__indicator'), box = pill.getBoundingClientRect();
    const ink = document.querySelector('.lc-segmented-control__ink');
    const shown = ink?.checkVisibility({ visibilityProperty: true });
    const start = ink?.getBoundingClientRect(), end = ink?.firstElementChild?.getBoundingClientRect();
    return { pill: [box.left, box.right - inset(pill).right], ink: shown ? [start.left + inset(ink).left, end.right - inset(ink.firstElementChild).right] : null };
  };
  /** Contraste le plus fort de chaque morceau de 14 px de chaque libellé, entre l'image et la même sans texte. */
  window.pieces = async (images) => {
    const [a, b] = await Promise.all(images.map(async (source) => { const i = new Image(); i.src = `data:image/png;base64,${source}`; await i.decode(); const x = new OffscreenCanvas(i.width, i.height).getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height); }));
    const light = (d, i) => { const [r, g, c] = [0, 1, 2].map((k) => { const v = d[i + k] / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * c; };
    const origin = document.querySelector('lc-segmented-control').getBoundingClientRect();
    return [...document.querySelectorAll('.lc-segmented-control__option > span')].flatMap((label, index) => {
      const range = document.createRange(); range.selectNodeContents(label);
      const box = range.getBoundingClientRect(), found = [];
      for (let x = Math.ceil(box.left - origin.left); x + 14 <= box.right - origin.left; x += 14) {
        let ratio = 1;
        for (let y = Math.ceil(box.top - origin.top); y < box.bottom - origin.top; y++) for (let k = x; k < x + 14; k++) { const i = (y * a.width + k) * 4, p = light(a.data, i), q = light(b.data, i); ratio = Math.max(ratio, (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05)); }
        found.push({ index, x, ratio: Math.round(ratio * 100) / 100 });
      }
      return found;
    });
  };
};

async function open(name, base, context = {}, story = 'qa-press--acceptance', ready = '#kpi-solid .lc-kpi-card__value') {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference', ...context })).newPage();
  await page.addInitScript(INIT);
  await page.goto(`${server.base}/iframe.html?id=${story}&viewMode=story&globals=theme:${base}`);
  await page.waitForSelector(ready, { timeout: 20000 });
  if (name) {
    const overrides = fromDtcg(JSON.parse(await readFile(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8')), { name, extends: base });
    delete overrides.overrides['shell.content-background']; // variable de composant, hors du thème (test-fixtures/README.md)
    await page.addStyleTag({ content: renderThemeCss({ ...overrides, name, extends: base }) });
    await page.evaluate((value) => document.documentElement.setAttribute('data-theme', value), name);
  }
  await calm(page, 400);
  return page;
}

const HIT = { position: { x: 8, y: 8 } };
/** Appui de `ms` au centre haut gauche de la surface ; relâché sur elle ou ailleurs. Rend l'état tenu et les échantillons. */
async function press(page, surface, layer, ms, release = 'away') {
  await page.locator(surface).first().hover(HIT);
  await calm(page, 200);
  await page.evaluate(([l, s]) => window.record(l, s), [layer, surface]);
  const begin = await page.evaluate(() => performance.now());
  await page.mouse.down();
  await page.waitForTimeout(ms);
  const held = await page.evaluate((l) => window.layers(l), layer);
  const end = await page.evaluate(() => performance.now());
  if (release === 'away') await page.mouse.move(1, 1);
  await page.mouse.up();
  await calm(page, 200);
  return { held, begin, end, ...(await page.evaluate(() => window.stopRecord())) };
}
/**
 * Appuis très courts, relâchés à des instants différents entre deux images : chacun passe la moitié du creux (ou de la lumière) et reste visible plusieurs images,
 * sur chaque surface qui s'y prête : ni le bouton en chargement, ni la carte de choix (voir la boucle).
 * Le clic part au relâchement, sans attendre.
 */
async function brief(page, surfaces, t, criterion) {
  const list = [...Array.from({ length: 12 }, (_, i) => ['#outline', 16 + i * 3]), ...Object.keys(surfaces).map((surface) => [surface, 40])];
  const seen = [];
  await page.evaluate(() => {
    window.stopBrief = new AbortController();
    const options = { capture: true, signal: window.stopBrief.signal };
    addEventListener('pointerup', () => { window.upAt = performance.now(); }, options);
    addEventListener('click', (event) => { event.preventDefault(); window.wait = performance.now() - window.upAt; }, options);
  });
  for (const [surface, ms] of list) {
    if (surface === '#loading' || surface.startsWith('lc-choice-card')) continue; // chargement : le clic ne part pas ; carte de choix : elle reste creusée une fois choisie
    const tap = await press(page, surface, surfaces[surface], ms, 'on');
    const visible = tap.samples.filter((s) => s.down > 0.15);
    seen.push({ surface, ms, peak: Math.max(...tap.samples.map((s) => s.down)), shown: visible.length ? visible.at(-1).t - visible[0].t : 0, wait: await page.evaluate(() => window.wait) });
  }
  await page.evaluate(() => window.stopBrief.abort());
  const lost = seen.filter(({ peak, shown }) => !(peak > 0.5 && shown > 60));
  const [peak, shown] = ['peak', 'shown'].map((key) => Math.min(...seen.map((tap) => tap[key])));
  check(lost.length === 0, t(`${criterion} ${seen.length} appuis de 16 à 49 ms se voient, sur ${new Set(seen.map((tap) => tap.surface)).size} surfaces`), JSON.stringify(lost.slice(0, 4)));
  check(seen.every(({ wait }) => wait < 16), t(`${criterion} appui bref : le clic part au relâchement`), JSON.stringify(seen.filter(({ wait }) => !(wait < 16)).slice(0, 4)));
  console.log(`    appuis brefs : sommet ${peak.toFixed(2)} au moins, visibles ${Math.round(shown)} ms au moins`);
}
const near = (value, wanted) => Math.abs(value - wanted) < 0.02;
const scales = (samples) => Math.min(...samples.map(({ transform }) => (transform === 'none' ? 1 : Number(transform.match(/matrix\(([^,]+)/)[1]))));

try {
  // CA-36 : thèmes sans matière.
  for (const base of ['default', 'dark']) {
    const page = await open(null, base);
    const all = await page.evaluate((list) => list.map((s) => window.layers(s)), Object.values(RELIEF));
    check(all.every((l) => l.up.content === 'none' && l.down.content === 'none' && l.isolation === 'auto'), `[${base}] CA-36 aucune couche, aucun contexte d’empilement`, JSON.stringify(all[0]));
    const r = await press(page, '#solid', RELIEF['#solid'], 250);
    check(near(scales(r.samples), 0.97), `[${base}] CA-36 le bouton rétrécit à 0,97`, String(scales(r.samples)));
    await page.context().close();
  }

  // CA-34 : relief.
  for (const [name, base] of [['relief-clair', 'default'], ['relief-sombre', 'dark']]) {
    const t = (label) => `[${name}] ${label}`;
    const page = await open(name, base);
    const sizes = () => page.evaluate(() => [...document.querySelectorAll('button, lc-card, lc-kpi-card, label')].map((e) => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].join(); }).join(' '));
    const before = await sizes();
    for (const [surface, layer] of Object.entries(RELIEF)) {
      const rest = await page.evaluate((l) => window.layers(l), layer);
      check(rest.up.opacity === 1 && rest.down.opacity === 0 && rest.up.shadow !== 'none' && rest.down.shadow !== rest.up.shadow && rest.isolation === 'isolate', t(`CA-34 ${surface} : sorti au repos`), JSON.stringify(rest));
      check(rest.up.duration === '0.25s' && rest.down.duration === '0.25s' && rest.up.property === 'opacity', t(`CA-34 ${surface} : remontée en 250 ms, opacité seule`), JSON.stringify(rest.up));
      const r = await press(page, surface, layer, 220);
      check(near(r.held.up.opacity, 0) && near(r.held.down.opacity, 1) && r.held.up.duration === '0.1s' && r.held.up.easing === 'cubic-bezier(0.215, 0.61, 0.355, 1)', t(`CA-34 ${surface} : creux en 100 ms à l’appui`), JSON.stringify(r.held));
      check(scales(r.samples) === 1 || surface.startsWith('#kpi') || surface === '#card', t(`CA-34 ${surface} : sans rétrécir`), String(scales(r.samples)));
      check(!r.animated.some((p) => /shadow|width|height|inset|top|left|margin|padding|filter|image/.test(p)), t(`CA-34 ${surface} : ni ombre ni mise en page animées`), r.animated.join());
    }
    await page.mouse.move(1, 1);
    await calm(page, 200);
    check(await sizes() === before, t('CA-34 aucune taille ni position ne change'));

    await brief(page, RELIEF, t, 'CA-34');

    // La bascule et la carte de choix restent creusées après le relâchement, sans repasser par l'état sorti.
    const toggle = await press(page, '#toggle', '#toggle > .lc-press-layers', 200, 'on');
    check(near(toggle.samples.at(-1).down, 1) && toggle.samples.filter((s) => s.t > toggle.end).every((s) => s.down > 0.95), t('CA-34 bascule : reste creusée au relâchement'), JSON.stringify(toggle.samples.at(-1)));
    check(await page.evaluate(() => getComputedStyle(document.querySelector('#toggle > .lc-press-layers'), '::after').boxShadow.startsWith(getComputedStyle(document.querySelector('#toggle')).boxShadow)), t('CA-34 bascule : anneau au-dessus du creux'));
    const choice = `lc-choice-card:last-of-type ${LABEL}`;
    const chosen = await press(page, choice, RELIEF[choice], 200, 'on');
    check(chosen.samples.filter((s) => s.t > chosen.end).every((s) => s.down > 0.95), t('CA-34 carte de choix : reste creusée une fois choisie'), JSON.stringify(chosen.samples.at(-1)));
    const disabled = await page.evaluate(() => window.layers('#disabled > .lc-press-layers'));
    check(disabled.up.shadow === 'none' && disabled.down.opacity === 0, t('CA-34 bouton désactivé : à plat'), JSON.stringify(disabled));
    const spinner = await page.evaluate(() => getComputedStyle(document.querySelector('#loading'), '::after').animationName);
    check(spinner.includes('spin'), t('CA-34 chargement : l’anneau tourne toujours'), spinner);

    for (const [label, media] of [['contraste élevé', { contrast: 'more' }], ['couleurs forcées', { forcedColors: 'active' }], ['impression', { media: 'print' }]]) {
      await page.emulateMedia(media);
      await calm(page, 100);
      const flat = await page.evaluate((list) => list.map((s) => window.layers(s)), Object.values(RELIEF));
      check(flat.every((l) => l.up.content === 'none' && l.down.content === 'none'), t(`CA-34 ${label} : aucune couche`), JSON.stringify(flat[0]));
      await page.emulateMedia({ media: null, contrast: null, forcedColors: null });
    }
    await page.context().close();

    const still = await open(name, base, { reducedMotion: 'reduce' });
    const r = await press(still, '#solid', RELIEF['#solid'], 120);
    check(near(r.held.down.opacity, 1) && !r.animated.includes('opacity') && r.samples.every((s) => s.down === 0 || s.down === 1), t('CA-34 mouvement réduit : l’état change sans transition'), JSON.stringify(r.animated));
    await still.context().close();

    const table = await open(name, base, {}, 'data-data-table--always-chips', '.lc-data-table__chip');
    const chip = '.lc-data-table__chip';
    const chipRest = await table.evaluate((l) => window.layers(l), chip);
    const c = await press(table, `${chip} button`, chip, 220);
    check(chipRest.up.opacity === 1 && near(c.held.down.opacity, 1) && c.held.down.shadow.includes('inset'), t('CA-34 pastille de filtre : s’enfonce tout entière'), JSON.stringify(c.held));
    await table.context().close();
    const frame = await open(name, base, {}, 'qa-navigation-floating-frame--frame', '#qa-flat');
    const h = await press(frame, '#qa-flat', '#qa-flat > .lc-press-layers', 220);
    const wanted = await frame.evaluate(() => { const e = document.createElement('i'); e.style.boxShadow = 'var(--lc-sys-relief-pressed)'; document.querySelector('.lc-shell__header').append(e); const s = getComputedStyle(e).boxShadow; e.remove(); return s; });
    check(near(h.held.down.opacity, 1) && h.held.down.shadow.endsWith(wanted) && wanted.includes('inset'), t('CA-34 bouton plat de l’en-tête sans plaque : creux de la page'), JSON.stringify(h.held));
    await frame.context().close();
  }

  // CA-35 : verre, une lumière à l'appui ; ni flou animé, ni relief.
  for (const [name, base] of [['verre-clair', 'default'], ['verre-sombre', 'dark']]) {
    const t = (label) => `[${name}] ${label}`;
    const page = await open(name, base);
    for (const [surface, layer] of Object.entries(GLOW)) {
      const rest = await page.evaluate((l) => window.layers(l), layer);
      check(rest.up.content === 'none' && rest.down.opacity === 0 && rest.down.duration === '0.22s', t(`CA-35 ${surface} : éteint au repos`), JSON.stringify(rest));
      const r = await press(page, surface, layer, 220);
      check(near(r.held.down.opacity, 1) && r.held.down.duration === '0.1s' && r.held.down.shadow.includes('255, 255, 255'), t(`CA-35 ${surface} : s’éclaire en 100 ms, s’éteint en 220`), JSON.stringify(r.held));
      check(!r.animated.some((p) => /filter|shadow/.test(p)), t(`CA-35 ${surface} : ni flou ni ombre animés`), r.animated.join());
    }
    await brief(page, GLOW, t, 'CA-35');
    // La lumière dit l'appui, pas le choix : une bascule choisie garde son rendu, sans second anneau par-dessus le sien.
    const toggled = await press(page, '#toggle', '#toggle > .lc-press-layers', 220, 'on');
    check(near(toggled.held.down.opacity, 1) && near(toggled.samples.at(-1).down, 0), t('CA-35 bascule choisie : éclairée à l’appui, puis éteinte'), JSON.stringify(toggled.samples.at(-1)));
    const cards = await page.evaluate(() => ['#card', '#kpi', '#kpi-solid'].map((s) => window.layers(s)));
    check(cards.every((l) => l.up.content === 'none' && l.down.content === 'none'), t('CA-35 cartes : inchangées'), JSON.stringify(cards[0]));
    await page.context().close();
  }

  // Captures des étapes de l'appui et de la remontée, figées (dossier demandé).
  if (shots) for (const [name, base] of [['relief-clair', 'default'], ['relief-sombre', 'dark'], ['verre-clair', 'default'], ['verre-sombre', 'dark']]) {
    const page = await open(name, base, { deviceScaleFactor: 2 });
    for (const [surface] of [['#solid'], ...(name.startsWith('relief') ? [['#card'], ['#kpi-solid'], [`lc-choice-card:last-of-type ${LABEL}`]] : [['#outline'], ['#flat']])]) {
      const target = page.locator(surface).first();
      const box = await target.boundingBox();
      const label = surface.includes('choice') ? 'carte-de-choix' : surface.slice(1);
      const freeze = async (phase, times) => {
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => { window.held = document.getAnimations(); for (const a of window.held) a.pause(); done(); })));
        for (const at of times) {
          await page.evaluate((value) => { for (const a of window.held) a.currentTime = value; }, at);
          await page.screenshot({ path: path.join(shots, `${name}-${label}-${phase}-${String(at).padStart(3, '0')}ms.png`), clip: { x: Math.max(box.x - 24, 0), y: Math.max(box.y - 24, 0), width: Math.min(box.width, 420) + 48, height: box.height + 48 } });
        }
        await page.evaluate(() => { for (const a of window.held) { try { a.finish(); } catch { /* animation sans fin */ } } });
        await calm(page, 60);
      };
      await target.hover(HIT);
      await calm(page, 200);
      await page.mouse.down();
      await freeze('1-appui', [0, 30, 60, 100]);
      await page.mouse.move(1, 1);
      await page.mouse.up();
      await freeze('2-relache', name.startsWith('relief') ? [0, 80, 160, 250] : [0, 70, 140, 220]);
    }
    await page.context().close();
  }

  // CA-37 et CA-38 : segment. Sous une pastille foncée, chaque morceau de libellé reste lisible à chaque instant du trajet, et l'encre suit la pastille.
  for (const [name, base] of [['relief-clair', 'default'], ['relief-sombre', 'dark'], [null, 'default'], [null, 'dark']]) for (const [from, to] of name ? [[0, 1], [0, 2], [2, 0]] : [[0, 2]]) {
    const t = (label) => `[${name ?? base}] ${label} (${from + 1} vers ${to + 1})`;
    const page = await open(name, base);
    const option = page.locator('.lc-segmented-control__option');
    let worst = { ratio: 99 }, gap = 0, inked = false;
    for (const at of [0, 60, 120, 180, 240, 300, 360, 420, 480]) {
      await option.nth(from).click();
      await page.mouse.move(1, 1);
      await calm(page, 200);
      await page.evaluate(({ at, to }) => { document.querySelectorAll('.lc-segmented-control__option')[to].click(); return new Promise((done) => requestAnimationFrame(() => { window.held = document.getAnimations(); for (const a of window.held) { a.pause(); a.currentTime = at; } done(); })); }, { at, to }); // gardées : une transition en pause après sa fin sort de `getAnimations()`
      const edges = await page.evaluate(() => window.segmentEdges());
      inked ||= edges.ink !== null;
      if (edges.ink) gap = Math.max(gap, Math.abs(edges.ink[0] - edges.pill[0]), Math.abs(edges.ink[1] - edges.pill[1]));
      const png = async () => (await page.locator('lc-segmented-control').screenshot()).toString('base64');
      const shown = await png();
      if (shots && name && to === 2) await writeFile(path.join(shots, `segment-${name}-${String(at).padStart(3, '0')}ms.png`), Buffer.from(shown, 'base64'));
      const hide = await page.addStyleTag({ content: '.lc-segmented-control__option > *, .lc-segmented-control__ink * { visibility: hidden !important }' });
      const bare = await png();
      await hide.evaluate((e) => e.remove());
      for (const piece of await page.evaluate((images) => window.pieces(images), [shown, bare])) if (piece.ratio < worst.ratio) worst = { at, ...piece };
      await page.evaluate(() => { for (const a of window.held) { try { a.finish(); } catch { /* animation sans fin */ } } });
    }
    check(worst.ratio >= 3, t('CA-37 libellés lisibles pendant tout le trajet'), JSON.stringify(worst));
    check(name ? inked && gap < 0.6 : !inked, t(name ? 'CA-38 l’encre suit les deux bords de la pastille' : 'CA-38 thème du kit : aucune encre'), `encre ${inked}, écart ${gap}`);
    await page.waitForFunction(() => !document.querySelector('.lc-segmented-control--gliding'), null, { timeout: 2000 }).catch(() => check(false, t('CA-38 l’encre s’efface à l’arrivée')));
    if (name && to === 2) {
      // Changement d'avis en route, animations réelles : l'encre repart avec la pastille. Une image d'écart admise : le bord à peine parti revient en 5 ms, et le navigateur peut dater les deux départs à une image près.
      const drift = await page.evaluate(async () => {
        const options = document.querySelectorAll('.lc-segmented-control__option');
        let late = 0, seen = 0;
        options[0].click();
        await new Promise((done) => setTimeout(done, 700));
        const start = performance.now();
        options[2].click();
        let back = false;
        while (performance.now() - start < 800) {
          await new Promise(requestAnimationFrame);
          if (!back && performance.now() - start > 130) { options[0].click(); back = true; }
          const { ink, pill } = window.segmentEdges();
          if (ink) { seen++; if (Math.max(Math.abs(ink[0] - pill[0]), Math.abs(ink[1] - pill[1])) > 0.6) late++; }
        }
        return { late, seen };
      });
      check(drift.seen > 5 && drift.late <= 1, t('CA-38 demi-tour en plein trajet : l’encre suit encore'), JSON.stringify(drift));
    }
    await page.context().close();
  }
  for (const media of [{ reducedMotion: 'reduce' }, { forcedColors: 'active' }]) {
    const page = await open('relief-clair', 'default', media);
    await page.locator('.lc-segmented-control__option').nth(2).click();
    check(await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => done(window.segmentEdges().ink === null)))), `[relief-clair] CA-38 ${Object.keys(media)[0]} : aucune encre`);
    await page.context().close();
  }
  // CA-42 : une seule forme pendant le trajet. Le relief de la pastille du segment et le creux du menu suivent les deux bords : aucune arête au milieu, et chaque bout garde son dessin du repos.
  const GLIDES = {
    segment: { story: undefined, axis: 'x', host: 'lc-segmented-control', items: '.lc-segmented-control__option', indicator: '.lc-segmented-control__indicator', pairs: [[0, 1], [0, 2], [2, 0]], times: [40, 90, 140, 200, 300] },
    menu: { story: ['qa-motion-navigation--nav', 'lc-nav-list a'], axis: 'y', host: 'lc-nav-list', items: 'lc-nav-list a[lcNavItem], lc-nav-list a.lc-nav-item', indicator: '.lc-nav-list__indicator', pairs: [[0, 1], [1, 0]], times: [60, 120, 180, 240, 320] },
  };
  for (const [kind, { story, axis, host, items, indicator, pairs, times }] of Object.entries(GLIDES)) for (const [name, base] of [['relief-clair', 'default'], ['relief-sombre', 'dark']]) {
    const page = await open(name, base, { deviceScaleFactor: 2 }, ...(story ?? []));
    await page.addStyleTag({ content: `${items.split(', ').map((item) => `${item} > *`).join(', ')}, .lc-segmented-control__ink { visibility: hidden !important } ${indicator.replace('indicator', 'indicator::before')} { ${kind === 'menu' ? 'visibility: hidden !important' : ''} } ${items} { outline-color: transparent !important }` });
    const go = (index) => page.evaluate(({ items, index }) => document.querySelectorAll(items)[index].click(), { items, index });
    const profile = async (label) => {
      const at = await page.evaluate(({ indicator, host, axis }) => {
        const r = document.querySelector(indicator).getBoundingClientRect(), h = document.querySelector(host).getBoundingClientRect();
        const v = getComputedStyle(document.querySelector(indicator)).clipPath.match(/inset\(([^)]*?)(?: round.*)?\)/)[1].split(' ').map(parseFloat);
        return axis === 'x' ? [r.left - h.left, r.right - (v[1] ?? v[0]) - h.left, r.top - h.top, r.height] : [r.top - h.top, r.bottom - (v[2] ?? v[0]) - h.top, r.left - h.left, r.width];
      }, { indicator, host, axis });
      const png = await page.locator(host).screenshot();
      if (shots && label) await writeFile(path.join(shots, `trajet-${kind}-${name}-${label}.png`), png);
      // Moyenne de chaque rang de pixels le long du trajet, sur deux bandes : le milieu de la forme, et son bord (arête et ombre). Position en demi-pixels.
      return page.evaluate(async ({ data, axis, at: [start, end, side, breadth] }) => {
        const i = new Image(); i.src = `data:image/png;base64,${data}`; await i.decode();
        const x = new OffscreenCanvas(i.width, i.height).getContext('2d'); x.drawImage(i, 0, 0);
        const bands = [[side + breadth * 0.35, breadth * 0.3], [side + 1, 3]].map((band) => band.map((v) => Math.round(v * 2))), line = [];
        const a = Math.max(Math.round(start * 2), 0), b = Math.min(Math.round(end * 2), axis === 'x' ? i.width : i.height);
        for (let p = a; p < b; p++) {
          line.push(bands.flatMap(([from, size]) => {
            const d = (axis === 'x' ? x.getImageData(p, from, 1, size) : x.getImageData(from, p, size, 1)).data;
            return [0, 1, 2].map((c) => { let sum = 0; for (let k = c; k < d.length; k += 4) sum += d[k]; return sum / size; });
          }));
        }
        return line;
      }, { data: png.toString('base64'), axis, at });
    };
    const apart = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
    let edge = { jump: 0 }, ends = { gap: 0 }, longest = 0, restLength = 0;
    for (const [from, to] of pairs) {
      await go(from);
      await page.mouse.move(1, 1);
      await calm(page, 700);
      const rest = await profile();
      restLength = rest.length;
      for (const at of times) {
        await go(from);
        await calm(page, 700);
        await page.evaluate(({ items, to, at }) => { document.querySelectorAll(items)[to].click(); return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => { window.held = document.getAnimations(); for (const a of window.held) { a.pause(); a.currentTime = at; } done(); }))); }, { items, to, at });
        const line = await profile(`${from + 1}-vers-${to + 1}-${String(at).padStart(3, '0')}ms`);
        longest = Math.max(longest, line.length);
        const margin = 24; // 12 px : la lumière et l'ombre des bouts
        for (let p = margin; p < line.length - margin; p++) { const jump = apart(line[p], line[p - 1]); if (jump > edge.jump) edge = { jump: Math.round(jump * 10) / 10, from, to, at, p: p / 2 }; }
        // Bouts : le milieu seulement ; au bord, l'arrondi tombe entre deux pixels.
        for (let p = 3; p < margin; p++) for (const [side, a, b] of [['début', line[p], rest[p]], ['fin', line.at(-1 - p), rest.at(-1 - p)]]) { const gap = apart(a.slice(0, 3), b.slice(0, 3)); if (gap > ends.gap) ends = { gap: Math.round(gap * 10) / 10, side, from, to, at, p: p / 2 }; }
        await page.evaluate(() => { for (const a of window.held) { try { a.finish(); } catch { /* animation sans fin */ } } });
      }
    }
    check(longest > restLength * 1.2, `[${name}] CA-42 ${kind} : la forme s’étire pendant le trajet`, `${restLength / 2} px au repos, ${longest / 2} au plus`);
    // Sur 255, d'un demi-pixel au suivant : de 5 à 64 avec deux formes emboîtées.
    check(edge.jump <= 4, `[${name}] CA-42 ${kind} : aucune arête au milieu de la forme étirée`, JSON.stringify(edge));
    check(ends.gap <= 8, `[${name}] CA-42 ${kind} : chaque bout garde son relief du repos`, JSON.stringify(ends));
    await page.context().close();
  }
} finally { await browser.close(); server.close(); }
console.log(failures ? `${failures} échec(s)` : 'tout est vert');
process.exit(failures > 0 ? 1 : 0);
