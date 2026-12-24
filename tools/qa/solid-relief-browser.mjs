// Surfaces pleines sous un thème en relief (docs/specs/2026-12-theme-relief-surfaces.md, CA-10 à CA-15), en navigateur réel, thèmes d'exemple clair et sombre.
//   node tools/qa/solid-relief-browser.mjs [dossier de captures]        Storybook statique (STORYBOOK_DIR ou dist/storybook), story qa-solid-relief--acceptance
// Avec un dossier, chaque état lu est aussi capturé (1440 et 390 px).
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDtcg, renderThemeCss } from '../../packages/tokens/theme/index.js';
import { launch } from './launch.mjs';
import { PAINTED } from './painted.mjs';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const shots = process.argv[2];
if (shots) await mkdir(shots, { recursive: true });
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

const COLORS = ['primary', 'secondary', 'success', 'warning', 'error', 'highlight', 'neutral'];
const PRIMARY = 'button[data-color="primary"]';
const SEGMENT = '.lc-segmented-control__option[aria-checked="true"]';
const SURFACES = [SEGMENT, '#card', '#card-error', ...COLORS.map((color) => `button[data-color="${color}"]`)];
const INIT = () => {
  window.computed = (prop, value) => { const e = document.createElement('div'); e.style[prop] = value; document.body.append(e); const v = getComputedStyle(e)[prop]; e.remove(); return v; };
  window.look = (selector, pseudo) => { const e = document.querySelector(selector), s = getComputedStyle(e, pseudo); return { ...(pseudo ? { image: s.backgroundImage, shadow: s.boxShadow } : painted(e)), border: s.borderTopWidth, outline: s.outlineStyle, opacity: s.opacity }; };
  window.sizes = () => [...document.querySelectorAll('button, lc-kpi-card')].map((e) => [e.offsetWidth, e.offsetHeight].join('x')).join(' ');
};

/** Contraste le plus bas, au pixel, entre la couleur du texte et ce qui est peint derrière lui (texte caché le temps de la capture). */
async function worstContrast(page, surface) {
  const target = page.locator(surface);
  const text = await target.evaluate((host) => {
    const node = host.querySelector('.lc-kpi-card__value') ?? host;
    const color = getComputedStyle(node).color;
    // Zone du texte : le contenu de la carte (padding exclu) ou la ligne de texte du bouton.
    const range = document.createRange();
    range.selectNodeContents(host);
    const [box, style, line] = [host.getBoundingClientRect(), getComputedStyle(host), range.getBoundingClientRect()];
    const card = host.localName === 'lc-kpi-card';
    const zone = card ? { x: box.x + parseFloat(style.paddingLeft), y: box.y + parseFloat(style.paddingTop), width: box.width - 2 * parseFloat(style.paddingLeft), height: box.height - 2 * parseFloat(style.paddingTop) } : { x: line.x, y: line.y, width: line.width, height: line.height };
    return { color, zone };
  });
  // `currentColor` sert à la teinte de survol : la carte et le bouton gardent leur couleur, seul le tracé du texte est caché.
  const hide = await page.addStyleTag({ content: 'button[lcButton] { -webkit-text-fill-color: transparent !important; } lc-kpi-card * { color: transparent !important; } .lc-segmented-control__option > * { visibility: hidden; }' });
  const png = await page.screenshot({ clip: text.zone });
  await hide.evaluate((style) => style.remove());
  return page.evaluate(async ({ src, color }) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    const lum = (channels) => { const [r, g, b] = channels.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const ink = lum(color.match(/[\d.]+/g).slice(0, 3).map(Number));
    let worst = Infinity;
    for (let i = 0; i < data.length; i += 4) {
      const ground = lum([data[i], data[i + 1], data[i + 2]]);
      worst = Math.min(worst, (Math.max(ink, ground) + 0.05) / (Math.min(ink, ground) + 0.05));
    }
    return worst;
  }, { src: `data:image/png;base64,${png.toString('base64')}`, color: text.color });
}

async function open(kind, base, context) {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...context })).newPage();
  await page.addInitScript(PAINTED);
  await page.addInitScript(INIT);
  await page.goto(`${server.base}/iframe.html?id=qa-solid-relief--acceptance&viewMode=story&globals=theme:${base}`);
  await page.waitForSelector('#card .lc-kpi-card__value', { timeout: 20000 });
  await calm(page);
  const before = await page.evaluate(() => ({ sizes: sizes(), button: look('button[data-color="primary"]'), card: look('#card'), segment: look('.lc-segmented-control__indicator', '::before') }));
  const name = `relief-${kind}`;
  const overrides = fromDtcg(JSON.parse(await readFile(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8')), { name, extends: base });
  await page.addStyleTag({ content: renderThemeCss({ ...overrides, name, extends: base }) });
  await page.evaluate((value) => document.documentElement.setAttribute('data-theme', value), name);
  await calm(page);
  return { page, before };
}
const shot = (page, name) => shots && page.screenshot({ path: path.join(shots, `${name}.png`), fullPage: true });
/** Appui tenu à la souris sur `selector` pendant `read`, relâché ailleurs (aucun clic). */
async function pressing(page, selector, read) {
  await page.hover(selector, { position: { x: 8, y: 8 } });
  await page.mouse.down();
  await calm(page);
  const result = await read();
  await page.mouse.move(1, 1);
  await page.mouse.up();
  return result;
}

try {
  for (const [kind, base] of [['clair', 'default'], ['sombre', 'dark']]) {
    const t = (label) => `[${kind}] ${label}`;
    const { page, before } = await open(kind, base);
    const expected = await page.evaluate(() => Object.fromEntries([['face', 'backgroundImage'], ['pressed-face', 'backgroundImage'], ['raised', 'boxShadow'], ['pressed', 'boxShadow']]
      .map(([token, prop]) => [token, computed(prop, `var(--lc-sys-relief-solid-${token})`)]).concat([['card', computed('boxShadow', 'var(--lc-kpi-card-solid-shadow)')]])));
    const look = (selector, pseudo) => page.evaluate(([s, p]) => window.look(s, p), [selector, pseudo]);

    check(Object.values(expected).every((value) => value !== 'none'), t('CA-10 le thème d’exemple règle chaque jeton des surfaces pleines'), JSON.stringify(expected));
    check(before.button.image === 'none' && before.button.shadow === 'none' && before.button.border === '1px' && before.card.image === 'none' && before.segment.image === 'none' && before.segment.shadow === 'none', t('CA-10 sans thème en relief : ni face ni ombre sur les surfaces pleines'), JSON.stringify(before));

    const rest = { buttons: await Promise.all(COLORS.map((color) => look(`button[data-color="${color}"]`))), card: await look('#card'), error: await look('#card-error'), plain: await look('#card-plain') };
    check(rest.buttons.every((s) => s.image === expected.face && s.shadow === expected.raised), t('CA-10 boutons pleins des 7 couleurs : face et sortie teintées'), JSON.stringify(rest.buttons));
    check([rest.card, rest.error].every((s) => s.image === expected.face && s.shadow === expected.card), t('CA-10 cartes pleines : face et ombre ample, sans filet'), JSON.stringify(rest));
    check(rest.plain.image === 'none' && rest.plain.shadow !== expected.card, t('CA-10 carte non pleine : inchangée'), JSON.stringify(rest.plain));

    // CA-11 : segment choisi, relief sur la seule zone visible à chaque position.
    for (const [index, label] of ['Jour', 'Semaine', 'Mois'].entries()) {
      await page.locator('.lc-segmented-control__option').nth(index).click();
      await calm(page);
      const r = await page.evaluate((i) => {
        const indicator = document.querySelector('.lc-segmented-control__indicator'), s = getComputedStyle(indicator, '::before');
        return { ...window.look('.lc-segmented-control__indicator', '::before'), width: parseFloat(s.width), wanted: document.querySelectorAll('.lc-segmented-control__option')[i].offsetWidth };
      }, index);
      check(r.image === expected.face && r.shadow === expected.raised && Math.abs(r.width - r.wanted) <= 1, t(`CA-11 segment « ${label} » : face et arêtes sur la zone visible`), JSON.stringify(r));
    }
    await page.mouse.move(1, 1);

    // CA-12 : l'arête est au bord du bouton, sans changer sa taille.
    const edge = { solid: rest.buttons[0].border, outline: (await look('#outline')).border, toggle: (await look('#toggle')).border };
    check(edge.solid === '0px' && edge.outline === '1px' && edge.toggle === '1px', t('CA-12 bouton plein sans bordure, contour et bascule avec la leur'), JSON.stringify(edge));
    check(await page.evaluate(() => sizes()) === before.sizes, t('CA-12 tailles inchangées avec et sans le relief'), `${before.sizes} → ${await page.evaluate(() => sizes())}`);

    // CA-13 : survol au-dessus de la face, appui en creux.
    await page.hover('#card', { position: { x: 8, y: 8 } });
    await calm(page);
    const cardHover = await look('#card');
    check(cardHover.image.endsWith(`, ${expected.face}`) && cardHover.shadow === expected.card, t('CA-13 carte survolée : la teinte passe au-dessus de la face'), JSON.stringify(cardHover));
    for (const [name, selector] of [['carte', '#card'], ['bouton', PRIMARY], ['bouton de danger', 'button[data-color="error"]']]) {
      const pressed = await pressing(page, selector, () => look(selector));
      check(pressed.image === expected['pressed-face'] && pressed.shadow === expected.pressed, t(`CA-13 appui (${name}) : creux et face inversée`), JSON.stringify(pressed));
    }

    // CA-14 : texte lisible au pixel sur toute la face, au repos, au survol et à l'appui.
    const lowest = {};
    for (const surface of SURFACES) {
      await page.mouse.move(1, 1);
      await calm(page, 100);
      const values = { repos: await worstContrast(page, surface) };
      await page.hover(surface, { position: { x: 8, y: 8 } });
      await calm(page, 100);
      values.survol = await worstContrast(page, surface);
      values.appui = await pressing(page, surface, () => worstContrast(page, surface));
      for (const [state, ratio] of Object.entries(values)) {
        lowest[`${surface} ${state}`] = ratio.toFixed(2);
        if (ratio < 4.5) check(false, t('CA-14 texte à 4,5:1 au pixel'), `${surface} ${state} ${ratio.toFixed(2)}`);
      }
    }
    check(Object.keys(lowest).length === SURFACES.length * 3, t('CA-14 texte à 4,5:1 au pixel : toutes les surfaces mesurées'));
    console.log(`    ${Object.entries(lowest).map(([name, ratio]) => `${name} ${ratio}`).join(' · ')}`);

    // CA-15 : états et replis.
    const disabled = await look('#disabled');
    check(disabled.image === 'none' && disabled.shadow === 'none', t('CA-15 bouton désactivé : ni face ni ombre'), JSON.stringify(disabled));
    const loading = await look('#loading');
    check(loading.image === expected.face && loading.shadow === expected.raised, t('CA-15 bouton en chargement : relief gardé'), JSON.stringify(loading));
    await page.locator('#card a').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    check((await look('#card a')).outline !== 'none', t('CA-15 anneau de focus visible sur la carte'));
    await page.locator(PRIMARY).focus();
    const focused = await look(PRIMARY);
    check(focused.outline !== 'none' && focused.shadow === expected.raised, t('CA-15 anneau de focus visible sur le bouton, relief gardé'), JSON.stringify(focused));
    await page.evaluate(() => document.activeElement.blur());
    for (const [name, media] of [['contraste élevé', { contrast: 'more' }], ['couleurs forcées', { forcedColors: 'active' }], ['impression', { media: 'print' }]]) {
      await page.emulateMedia(media);
      await calm(page, 100);
      const flat = [await look(PRIMARY), await look('#card'), await look('.lc-segmented-control__indicator', '::before')];
      check(flat.every((s) => s.image === 'none' && ![expected.raised, expected.card].includes(s.shadow)) && flat[0].border === '1px', t(`CA-15 ${name} : à plat, bordure du bouton rendue`), JSON.stringify(flat));
      // Couleurs forcées : la carte prend une bordure, sa taille change donc, avec ou sans relief.
      if (name !== 'couleurs forcées') check(await page.evaluate(() => sizes()) === before.sizes, t(`CA-15 ${name} : tailles inchangées`));
      await shot(page, `${kind}-1440-${{ contrast: 'contraste', forcedColors: 'couleurs-forcees', media: 'impression' }[Object.keys(media)[0]]}`);
      await page.emulateMedia({ media: null, contrast: null, forcedColors: null });
    }
    await page.context().close();

    if (shots) {
      for (const [width, height] of [[1440, 900], [390, 844]]) {
        const { page: view } = await open(kind, base, { viewport: { width, height } });
        await shot(view, `${kind}-${width}-repos`);
        for (const [name, selector] of [['carte', '#card'], ['bouton', PRIMARY]]) {
          await view.hover(selector, { position: { x: 8, y: 8 } });
          await calm(view);
          await shot(view, `${kind}-${width}-${name}-survol`);
          await pressing(view, selector, () => shot(view, `${kind}-${width}-${name}-appui`));
        }
        await view.context().close();
      }
    }
  }
} finally { await browser.close(); server.close(); }
console.log(failures ? `${failures} échec(s)` : 'tout est vert');
process.exit(failures > 0 ? 1 : 0);
