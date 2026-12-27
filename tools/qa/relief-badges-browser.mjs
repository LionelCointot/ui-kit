// Étiquettes creusées et avatar de l'en-tête sous un thème en relief (docs/specs/2026-12-theme-relief-surfaces.md, § 16, CA-39 à CA-41, CA-43 et CA-44) ; icônes en relief (§ 17, CA-45 à CA-49), en navigateur réel.
//   node tools/qa/relief-badges-browser.mjs [dossier de captures]        Storybook statique (STORYBOOK_DIR ou dist/storybook)
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDtcg, renderThemeCss } from '../../packages/tokens/theme/index.js';
import { engine, launch } from './launch.mjs';
import { withColouredHeader } from './coloured-header.mjs';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const shots = process.argv[2];
if (shots) await mkdir(shots, { recursive: true });
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`}`); };

const example = async (name, base) => {
  const source = JSON.parse(await readFile(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8'));
  delete source.shell?.['content-background']; // variable de composant, pas un jeton de thème (test-fixtures/README.md)
  return { name, base, css: renderThemeCss({ ...fromDtcg(source.shell?.['header-fade'] ? withColouredHeader(source, base === 'dark' ? 'sombre' : 'clair') : source, { name, extends: base }), name, extends: base }) };
};
const RELIEF = [await example('relief-clair', 'default'), await example('relief-sombre', 'dark')];
const OTHERS = [{ name: 'default', base: 'default', css: '' }, { name: 'dark', base: 'dark', css: '' }, await example('verre-clair', 'default'), await example('verre-sombre', 'dark')];
const FLAT = [['contraste élevé', { contrast: 'more' }], ['couleurs forcées', { forcedColors: 'active' }], ['impression', { media: 'print' }]].filter(([, media]) => !(media.forcedColors && engine === 'webkit'));

async function open(theme, story, ready, { query = '', ...context } = {}) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'no-preference', deviceScaleFactor: 1, ...context })).newPage();
  await page.addInitScript(() => {
    window.shadowOf = (value) => { const e = document.createElement('i'); e.style.boxShadow = value; document.body.append(e); const v = getComputedStyle(e).boxShadow; e.remove(); return v; };
    window.look = (e) => { const s = getComputedStyle(e); return { shadow: s.boxShadow, clip: s.backgroundClip, bordered: s.borderTopWidth !== '0px' }; };
    // Éléments dont on lit les pixels ; le texte, son encre et ses icônes sont effacés pour lire le fond.
    window.MARKS = 'lc-badge, .lc-nav-item__badge, .lc-file-slot__status, .lc-kpi-card__delta';
  });
  await page.goto(`${server.base}/iframe.html?id=${story}&viewMode=story&globals=theme:${theme.base}&${query}`);
  await page.waitForSelector(ready, { timeout: 20000 });
  if (theme.css) {
    await page.addStyleTag({ content: theme.css });
    await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme.name);
  }
  await calm(page, 300);
  return page;
}
const close = () => Promise.all(browser.contexts().map((context) => context.close()));
const BADGES = 'qa-badges-relief--acceptance';
const ICONS = 'qa-icons-relief--acceptance';
const FRAME = 'qa-navigation-floating-frame--frame';

/**
 * Contraste le plus faible du texte de chaque étiquette sur les pixels de fond qu'il couvre vraiment, creux compris : deux images, avec et sans texte ; là où elles diffèrent, l'encre passe.
 * `flat` : le même, sans le creux, pour savoir ce que celui-ci coûte.
 */
async function contrast(page) {
  await page.addStyleTag({ content: '* { animation: none !important; transition: none !important; caret-color: transparent !important; }' });
  const marks = await page.evaluate(() => [...document.querySelectorAll(window.MARKS)].map((e) => {
    const box = e.getBoundingClientRect();
    return { name: `${e.className.replace(/lc-badge--?|lc-/g, '')} ${e.textContent.trim()}`.trim(), color: getComputedStyle(e).color, box: [box.left + scrollX, box.top + scrollY, box.width, box.height].map(Math.round) };
  }));
  const shot = async () => (await page.screenshot({ fullPage: true })).toString('base64');
  const written = await shot();
  const list = 'lc-badge, .lc-nav-item__badge, .lc-file-slot__status, .lc-kpi-card__delta';
  await page.addStyleTag({ content: `:is(${list}), :is(${list}) * { color: transparent !important; }` });
  const blank = await shot();
  await page.addStyleTag({ content: `:is(${list}):is(${list}):is(${list}) { box-shadow: none !important; }` });
  return page.evaluate(async ([sources, items]) => {
    const [ink, back, flat] = await Promise.all(sources.map(async (source) => {
      const image = new Image(); image.src = `data:image/png;base64,${source}`; await image.decode();
      const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d', { willReadFrequently: true });
      canvas.drawImage(image, 0, 0);
      return canvas;
    }));
    const light = (rgb) => { const [r, g, b] = rgb.map((c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return items.map(({ name, color, box }) => {
      const text = light(color.startsWith('color(') ? color.match(/[\d.]+/g).slice(0, 3).map((v) => v * 255) : color.match(/[\d.]+/g).slice(0, 3).map(Number));
      const [a, b, c] = [ink, back, flat].map((canvas) => canvas.getImageData(...box).data);
      let worst = Infinity, plain = Infinity, covered = 0;
      for (let i = 0; i < a.length; i += 4) {
        const [x, y, z] = [a, b, c].map((data) => light([data[i], data[i + 1], data[i + 2]]));
        if (ratio(x, y) < 1.5) continue; // pas d'encre ici, ou un bord de lettre à peine teinté
        covered += 1; worst = Math.min(worst, ratio(text, y)); plain = Math.min(plain, ratio(text, z));
      }
      return { name, covered, ratio: Math.round(worst * 100) / 100, flat: Math.round(plain * 100) / 100 };
    });
  }, [[written, blank, await shot()], marks]);
}

// ---------- CA-39 : étiquettes ----------
for (const theme of RELIEF) {
  let page = await open(theme, BADGES, '.lc-file-slot__status');
  const seen = await page.evaluate(() => ({ wanted: shadowOf('var(--lc-badge-shadow)'), solid: shadowOf('var(--lc-badge-solid-shadow)'), marks: [...document.querySelectorAll(window.MARKS)].map((e) => ({ name: `${e.className} ${e.textContent.trim()}`, ...look(e) })) }));
  const wrong = seen.marks.filter((mark) => mark.shadow !== (mark.name.includes('--solid') ? seen.solid : seen.wanted) || (mark.bordered && mark.clip !== 'padding-box'));
  check([seen.wanted, seen.solid].every((v) => v.split('inset').length === 3) && seen.wanted !== seen.solid && seen.marks.length === 47 && wrong.length === 0, `[${theme.name}] CA-39 : ${seen.marks.length} étiquettes, tous tons, tailles et variantes : un peu creusées, fond arrêté au bord intérieur`, { count: seen.marks.length, wanted: seen.wanted, wrong: wrong.slice(0, 4) });
  const ratios = await contrast(page);
  const low = ratios.filter(({ ratio, covered }) => ratio < 4.5 || covered < 8);
  if (process.env.DETAIL) console.table(ratios);
  check(low.length === 0, `[${theme.name}] CA-39 : texte à ${Math.min(...ratios.map(({ ratio }) => ratio))}:1 au moins, mesuré sur les pixels du creux`, low);
  await close();

  if (shots) {
    page = await open(theme, BADGES, '.lc-file-slot__status', { deviceScaleFactor: 2 });
    await page.screenshot({ path: path.join(shots, `etiquettes-${theme.name}.png`), fullPage: true });
    await close();
  }
  for (const [name, media] of FLAT) {
    page = await open(theme, BADGES, '.lc-file-slot__status');
    await page.emulateMedia(media);
    await calm(page, 100);
    const flat = await page.evaluate(() => [...document.querySelectorAll(window.MARKS)].map((e) => ({ name: e.className, ...look(e) })).filter((mark) => mark.shadow !== 'none' || mark.clip !== 'border-box'));
    check(flat.length === 0, `[${theme.name}] CA-39 : ${name}, étiquettes à plat`, flat.slice(0, 3));
    await close();
  }
}
for (const theme of OTHERS) {
  const page = await open(theme, BADGES, '.lc-file-slot__status');
  const seen = await page.evaluate(() => [...document.querySelectorAll(window.MARKS)].map((e) => look(e)).filter((mark) => mark.shadow !== 'none' || mark.clip !== 'border-box'));
  check(seen.length === 0, `[${theme.name}] CA-39 : sans réglage, étiquettes inchangées`, seen.slice(0, 3));
  await close();
}

// ---------- CA-40 et CA-41 : avatar de l'en-tête ----------
const PROFILE = '#qa-profile lc-avatar';
/** Ce que l'avatar montre : ses deux couches, leur opacité, sa face et ce qui se voit autour. */
const avatar = (page, selector = PROFILE) => page.evaluate((s) => {
  const e = document.querySelector(s);
  const layer = (pseudo) => { const v = getComputedStyle(e, pseudo); return { drawn: v.content === '""', opacity: Number(v.opacity), shadow: v.boxShadow, face: v.backgroundImage, z: v.zIndex, duration: v.transitionDuration, width: v.width }; };
  const own = getComputedStyle(e), box = e.getBoundingClientRect(), img = e.querySelector('img');
  return { up: layer('::before'), down: layer('::after'), overflow: own.overflow, size: [box.width, box.height], image: img && getComputedStyle(img).borderTopLeftRadius, scale: own.transform,
    raised: shadowOf('var(--lc-shell-header-relief-raised)'), pressed: shadowOf('var(--lc-shell-header-relief-pressed)'), page: shadowOf('var(--lc-sys-relief-raised)') };
}, selector);
const seconds = (value) => parseFloat(value) * (/ms/.test(value) ? 1 : 1000);
const hidden = (part) => !part.drawn || part.opacity === 0;

for (const theme of RELIEF) for (const [device, viewport] of [['ordinateur', { width: 1280, height: 900 }], ['téléphone', { width: 390, height: 844 }]]) for (const photo of ['', '&photo']) {
  const label = `[${theme.name}] ${device}${photo ? ', photo' : ''}`;
  const page = await open(theme, FRAME, PROFILE, { query: `profile${photo}`, viewport, deviceScaleFactor: shots ? 3 : 1 });
  const clip = async (name) => { if (!shots) return; const b = await page.locator('#qa-profile').boundingBox(); await page.screenshot({ path: path.join(shots, `avatar-${theme.name}-${device === 'téléphone' ? 'telephone' : 'ordinateur'}${photo ? '-photo' : ''}-${name}.png`), clip: { x: b.x - 60, y: Math.max(0, b.y - 24), width: Math.min(b.width + 84, viewport.width - b.x + 60), height: b.height + 48 } }); };
  const rest = await avatar(page);
  check(rest.up.drawn && rest.up.opacity === 1 && rest.up.shadow === rest.raised && rest.raised !== rest.page && hidden(rest.down) && rest.overflow === 'visible' && rest.size.join() === '40,40' && (photo || rest.up.face.includes('gradient')) && (!photo || rest.image !== '0px'),
    `${label} CA-40 : l'avatar qui ouvre un menu sort, avec le relief de l'en-tête`, rest);
  await clip('repos');
  await page.hover('#qa-profile');
  await page.mouse.down();
  const pressing = await avatar(page);
  await calm(page, 300);
  const down = await avatar(page);
  check(down.down.opacity === 1 && down.up.opacity === 0 && down.down.shadow.includes(down.pressed) && seconds(pressing.down.duration) === 100 && (!photo || Number(down.down.z) >= 0), `${label} CA-40 : il s'enfonce à l'appui en 100 ms${photo ? ', par-dessus la photo' : ''}`, { pressing, down });
  check(down.size.join() === rest.size.join() && down.scale === 'none', `${label} CA-40 : ni taille ni place ne changent`, down);
  await clip('appuye');
  await page.mouse.up();
  const releasing = await avatar(page);
  await calm(page, 400);
  const opened = await avatar(page);
  check(seconds(releasing.down.duration) === 250 && (await page.locator('[role="menu"]').count()) === 1 && opened.up.opacity === 1 && hidden(opened.down), `${label} CA-40 : il remonte en 250 ms ; menu ouvert, il reste sorti comme les autres boutons de l'en-tête`, { releasing, opened });
  await clip('menu');
  await page.keyboard.press('Escape');
  await calm(page, 300);
  await page.evaluate(() => { const e = document.querySelector('#qa-profile lc-avatar'); window.deepest = 0; const step = () => { window.deepest = Math.max(window.deepest, Number(getComputedStyle(e, '::after').opacity)); requestAnimationFrame(step); }; step(); });
  await page.hover('#qa-profile');
  await page.mouse.down();
  await page.waitForTimeout(20);
  await page.mouse.up();
  await calm(page, 300);
  const deepest = await page.evaluate(() => window.deepest);
  check(deepest > 0.5, `${label} CA-40 : un appui de 20 ms se voit`, String(deepest));
  await page.keyboard.press('Escape');
  await calm(page, 300);
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  const focus = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('#qa-profile')); return { id: document.activeElement.id, visible: document.activeElement.matches(':focus-visible'), outline: `${s.outlineStyle} ${parseFloat(s.outlineWidth)}` }; });
  check(focus.id === 'qa-profile' && focus.visible && !/^none| 0$/.test(focus.outline) && (await avatar(page)).up.opacity === 1, `${label} CA-40 : focus au clavier visible autour de l'avatar sorti`, focus);
  await clip('focus');
  const ring = await page.evaluate(() => ({ button: getComputedStyle(document.querySelector('#qa-profile')).isolation, avatar: getComputedStyle(document.querySelector('#qa-profile lc-avatar')).zIndex }));
  check(ring.button === 'isolate' && ring.avatar === '-1', `${label} CA-40 : l'anneau de focus passe devant l'ombre de l'avatar`, ring);
  await close();
}

for (const theme of RELIEF) {
  let page = await open(theme, FRAME, '.lc-shell__header lc-avatar');
  let seen = await avatar(page, '.lc-shell__header lc-avatar');
  check(!seen.up.drawn && !seen.down.drawn && seen.overflow === 'hidden', `[${theme.name}] CA-41 : un avatar sur lequel on n'appuie pas n'a pas de couches d'appui`, seen);
  await close();
  page = await open(theme, FRAME, PROFILE, { query: 'profile=disabled' });
  seen = await avatar(page);
  check(!seen.up.drawn && !seen.down.drawn, `[${theme.name}] CA-41 : bouton inactif, avatar plat`, seen);
  await close();
  // En-tête sans couleur, sans relief propre : celui de la page.
  page = await open({ ...theme, css: theme.css.replace(/^\s*--lc-shell-header-[\w-]+:.*$/gm, '') }, FRAME, PROFILE, { query: 'profile' });
  seen = await avatar(page);
  check(seen.up.drawn && seen.up.shadow === seen.page && seen.page !== 'none', `[${theme.name}] CA-40 : en-tête sans couleur, relief de la page`, seen);
  if (shots) await page.screenshot({ path: path.join(shots, `avatar-${theme.name}-entete-sans-couleur.png`), clip: { x: 640, y: 0, width: 640, height: 100 } });
  await close();
  page = await open(theme, FRAME, PROFILE, { query: 'profile', reducedMotion: 'reduce' });
  await page.hover('#qa-profile');
  await page.mouse.down();
  await calm(page, 60);
  seen = await avatar(page);
  check(seen.down.opacity === 1 && seconds(seen.down.duration) < 1, `[${theme.name}] CA-40 : mouvement réduit, creux posé d'un coup`, seen);
  await page.mouse.up();
  await close();
  for (const [name, media] of FLAT) {
    page = await open(theme, FRAME, PROFILE, { query: 'profile&photo' });
    await page.emulateMedia(media);
    await calm(page, 100);
    seen = await avatar(page);
    check(!seen.up.drawn && !seen.down.drawn && seen.overflow === 'hidden', `[${theme.name}] CA-41 : ${name}, avatar plat`, seen);
    await close();
  }
  page = await open(theme, FRAME, PROFILE, { query: 'profile&badges' });
  if (shots) await page.screenshot({ path: path.join(shots, `entete-${theme.name}.png`), clip: { x: 0, y: 0, width: 1280, height: 110 } });
  const tones = await page.evaluate(() => ({ tinted: look(document.querySelector('.lc-shell__header lc-badge')).shadow, neutral: look(document.querySelectorAll('.lc-shell__header lc-badge')[1]).shadow, wanted: shadowOf('var(--lc-badge-shadow)'), solid: shadowOf('var(--lc-badge-solid-shadow)') }));
  check(tones.tinted === tones.wanted && tones.neutral.startsWith(tones.solid), `[${theme.name}] CA-39 : sur l'en-tête coloré, une étiquette neutre prend le creux des surfaces pleines, une étiquette teintée garde le sien`, tones);
  const header = await contrast(page);
  check(header.length === 2 && header.every(({ ratio }) => ratio >= 4.5), `[${theme.name}] CA-39 : étiquettes sur l'en-tête coloré, texte à ${Math.min(...header.map(({ ratio }) => ratio))}:1 au moins`, header);
  await close();
}
for (const theme of OTHERS) {
  const page = await open(theme, FRAME, PROFILE, { query: 'profile&photo' });
  const seen = await avatar(page);
  check(!seen.up.drawn && !seen.down.drawn && seen.overflow === 'hidden', `[${theme.name}] CA-41 : avatar inchangé`, seen);
  await close();
}

// ---------- CA-43 et CA-44 : compteur du menu, rubrique choisie dans le tiroir ----------
const menu = (page) => page.evaluate(() => {
  const css = (selector, name, pseudo) => { const e = document.querySelector(selector); return e && getComputedStyle(e, pseudo)[name]; };
  const probe = (parent, name, value) => { const e = document.createElement('i'); e.style[name] = value; parent.append(e); const v = getComputedStyle(e)[name]; e.remove(); return v; };
  const nav = document.querySelector('.lc-shell__nav');
  return {
    chosen: css('.lc-nav-list__indicator', 'boxShadow', '::after'), sub: css('.lc-nav-sub-item--active', 'boxShadow'), counts: [...document.querySelectorAll('.lc-nav-item__badge')].map((e) => { const s = getComputedStyle(e); return { back: s.backgroundColor, shadow: s.boxShadow }; }),
    sunk: shadowOf('var(--lc-sys-relief-pressed)'), badge: { back: probe(document.body, 'backgroundColor', 'var(--lc-badge-status-neutral-bg, var(--lc-sys-color-surface-sunken))'), shadow: shadowOf('var(--lc-badge-shadow)') },
    old: probe(document.body, 'backgroundColor', 'var(--lc-sys-color-secondary-container)'),
    rest: [probe(nav, 'boxShadow', 'var(--lc-sys-relief-raised, none)'), probe(nav, 'backgroundImage', 'var(--lc-sys-relief-face, none)'), probe(nav, 'boxShadow', 'var(--lc-input-shadow, var(--lc-sys-relief-pressed, none))')],
  };
});
const PHONE = { viewport: { width: 390, height: 844 } };
const drawer = async (theme, query) => { const page = await open(theme, FRAME, '.lc-tabbar', { query, ...PHONE }); await page.locator('.lc-tabbar button').last().click(); await calm(page, 400); return page; };
for (const theme of [...RELIEF, ...OTHERS]) {
  const relief = RELIEF.includes(theme);
  let page = await open(theme, FRAME, '.lc-nav-item__badge', { query: 'counts' });
  const column = await menu(page);
  if (shots && relief) await page.screenshot({ path: path.join(shots, `menu-${theme.name}-colonne.png`), clip: { x: 0, y: 60, width: 320, height: 380 } });
  const columnText = relief ? await contrast(page) : [];
  await close();
  page = await drawer(theme, 'counts');
  const open1 = await menu(page);
  if (shots && relief) await page.screenshot({ path: path.join(shots, `menu-${theme.name}-tiroir.png`) });
  const drawerText = relief ? await contrast(page) : [];
  await close();
  const counts = [...column.counts, ...open1.counts];
  if (!relief) {
    check(counts.length === 4 && counts.every(({ back, shadow }) => back === column.old && shadow === 'none') && !open1.chosen.includes('inset') === !column.chosen.includes('inset'), `[${theme.name}] CA-43 et CA-44 : compteur et rubrique choisie inchangés`, { column, open1 });
    continue;
  }
  check(counts.length === 4 && counts.every(({ back, shadow }) => back === column.badge.back && shadow === column.badge.shadow && shadow.includes('inset')) && column.badge.back !== column.old, `[${theme.name}] CA-43 : compteur du menu au fond et au creux de l'étiquette neutre, colonne et tiroir`, { counts, wanted: column.badge });
  const texts = [...columnText, ...drawerText], worst = Math.min(...texts.map(({ ratio }) => ratio));
  check(texts.length === 4 && texts.every(({ ratio, covered }) => ratio >= 4.5 && covered >= 8), `[${theme.name}] CA-43 : chiffre à ${worst}:1 au moins, ligne choisie comprise`, texts);
  check(column.sunk.includes('inset') && open1.chosen === column.chosen && open1.chosen.endsWith(column.sunk), `[${theme.name}] CA-44 : rubrique choisie creusée dans le tiroir comme dans la colonne`, { drawer: open1.chosen, column: column.chosen });
  check(open1.rest.every((value) => value === 'none'), `[${theme.name}] CA-44 : le reste du tiroir est à plat`, open1.rest);

  page = await drawer(theme, 'detail');
  if (!(await page.locator('.lc-nav-sub-item--active').count())) { await page.locator('.lc-shell__nav lc-nav-arrow button, .lc-shell__nav .lc-nav-item__arrow').first().click(); await calm(page, 400); }
  const level = await menu(page);
  if (shots) await page.screenshot({ path: path.join(shots, `menu-${theme.name}-sous-rubriques.png`) });
  check(level.sub === level.sunk && level.sunk.includes('inset'), `[${theme.name}] CA-44 : sous-rubrique choisie creusée dans le tiroir`, { sub: level.sub, wanted: level.sunk });
  await close();
  page = await open(theme, FRAME, '.lc-nav-item__arrow', { query: 'detail' });
  await page.locator('.lc-nav-item__arrow').first().click();
  await page.waitForSelector('.lc-nav-panel .lc-nav-sub-item--active');
  check((await menu(page)).sub === 'none', `[${theme.name}] CA-44 : panneau des sous-rubriques de l'ordinateur à plat`);
  await close();
  for (const [name, media] of FLAT) {
    page = await drawer(theme, 'counts');
    await page.emulateMedia(media);
    await calm(page, 100);
    const flat = await menu(page);
    check(!`${flat.chosen}${flat.counts.map(({ shadow }) => shadow)}`.includes('inset'), `[${theme.name}] CA-43 et CA-44 : ${name}, compteur et rubrique à plat`, flat);
    await close();
  }
}

// ---------- Icônes en relief (§ 17) ----------
/** Chaque icône : ombres du dessin (ou de l'élément, s'il pivote), trait calculé, taille, et le conteneur à identifiant où elle est. */
const icons = (page) => page.evaluate(() => [...document.querySelectorAll('lc-icon')].filter((e) => e.checkVisibility()).map((host) => {
  const svg = host.querySelector('svg'), turns = host.hasAttribute('data-lc-turn');
  const relief = getComputedStyle(turns ? host : svg).filter;
  const shadows = [...relief.matchAll(/drop-shadow\((rgba?\([^)]*\)) (-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px\)/g)].map(([, color, x, y, blur]) => ({ color, x: Number(x), y: Number(y), blur: Number(blur) }));
  return { zone: host.closest('[id]:is(div, lc-segmented-control, lc-disclosure):not(#storybook-root)')?.id ?? '', size: host.offsetWidth, relief, shadows, twice: turns && getComputedStyle(svg).filter !== 'none', stroke: Number.parseFloat(getComputedStyle(svg.firstElementChild).strokeWidth) };
}));
const color = (page, name) => page.evaluate((token) => { const e = document.createElement('i'); e.style.color = `var(${token})`; document.body.append(e); const v = getComputedStyle(e).color; e.remove(); return v; }, name);
/** Éléments filtrés qui contiennent du texte : l'ombre des icônes ne doit jamais toucher un mot. */
const filteredText = (page) => page.evaluate(() => [...document.querySelectorAll('#storybook-root *')].filter((e) => getComputedStyle(e).filter.includes('drop-shadow') && e.textContent.trim()).map((e) => e.className));

for (const theme of OTHERS) {
  const page = await open(theme, ICONS, '#turn');
  const list = await icons(page);
  check(list.length > 60 && list.every(({ relief, stroke }) => relief === 'none' && stroke === 2), `[${theme.name}] CA-45 : icônes sans filtre, trait de 2`, list.filter(({ relief, stroke }) => relief !== 'none' || stroke !== 2));
  await close();
}
for (const theme of RELIEF) {
  let page = await open(theme, ICONS, '#turn');
  const token = { light: await color(page, '--lc-icon-light'), shade: await color(page, '--lc-icon-shade'), solidLight: await color(page, '--lc-icon-solid-light'), solidShade: await color(page, '--lc-icon-solid-shade') };
  const list = await icons(page);
  const zone = (id) => list.filter((icon) => icon.zone === id);
  for (const [size, offset, stroke] of [[16, 1, 2.2], [20, 1, 2.35], [24, 1, 2.5], [40, 2, 2.5]]) {
    const row = zone(`size-${size}`);
    check(row.length === 10 && row.every(({ size: width, shadows: [light, shade], stroke: s }) => width === size && light.color === token.light && shade.color === token.shade
      && light.x === -offset && light.y === -offset && shade.x === offset && shade.y === offset && Math.abs(s - stroke) < 0.01), `[${theme.name}] CA-46 : ${size} px, reflet et ombre à ${offset} px entier, trait de ${stroke}`, row[0]);
  }
  check(zone('size-16')[0].shadows[0].blur > zone('size-24')[0].shadows[0].blur, `[${theme.name}] CA-46 : reflet plus doux à 16 px qu'à 24`);
  const page1 = ({ shadows: [light, shade] = [] }) => light?.color === token.light && shade?.color === token.shade;
  const solid = ({ shadows: [light, shade] = [] }) => light?.color === token.solidLight && shade?.color === token.solidShade;
  check(token.light !== token.solidLight && [...zone('solid'), ...zone('tinted')].length === 16 && [...zone('solid'), ...zone('tinted')].every(solid), `[${theme.name}] CA-47 : boutons pleins, avatars et étiquettes prennent les valeurs des fonds pleins`, [...zone('solid'), ...zone('tinted')]);
  check(zone('page').length === 2 && zone('page').every(page1), `[${theme.name}] CA-47 : boutons à contour et plats gardent celles de la page`, zone('page'));
  check(zone('disabled').length === 2 && zone('disabled').every(({ relief }) => relief === 'none'), `[${theme.name}] CA-48 : bouton désactivé, icône à plat`, zone('disabled'));
  check((await filteredText(page)).length === 0, `[${theme.name}] CA-48 : aucun texte sous un filtre`, await filteredText(page));

  // L'ombre d'une icône qui pivote reste où elle est : seul le dessin tourne, avec un angle intermédiaire en chemin.
  const chevron = () => page.evaluate(() => { const host = document.querySelector('#turn lc-icon'), svg = host.firstElementChild, s = getComputedStyle(host); return { shadow: s.filter, still: s.transform === 'none' && s.rotate === 'none', angle: getComputedStyle(svg).rotate, own: getComputedStyle(svg).filter }; });
  const before = await chevron();
  const during = await page.evaluate(async () => {
    document.querySelector('#turn button').click();
    const host = document.querySelector('#turn lc-icon'), svg = host.firstElementChild, seen = [];
    for (let i = 0; i < 40; i += 1) { await new Promise(requestAnimationFrame); const s = getComputedStyle(host); seen.push({ shadow: s.filter, still: s.transform === 'none' && s.rotate === 'none', angle: Number.parseFloat(getComputedStyle(svg).rotate) }); }
    return seen;
  });
  const after = await chevron();
  check(before.shadow.includes('drop-shadow') && during.every(({ shadow, still }) => still && shadow === before.shadow) && during.some(({ angle }) => angle > 1 && angle < 179) && after.angle === '180deg' && before.own === 'none',
    `[${theme.name}] CA-49 : le chevron tourne, son ombre ne bouge pas`, { before, after });
  if (shots) { await page.mouse.move(0, 0); await page.screenshot({ path: path.join(shots, `icones-${theme.name}.png`), fullPage: true }); }
  await close();

  page = await open(theme, FRAME, '.lc-shell__header lc-icon');
  const header = await page.evaluate(() => [...document.querySelectorAll('.lc-shell__header lc-icon svg')].filter((e) => e.checkVisibility()).map((e) => getComputedStyle(e).filter));
  // La portée de l'en-tête écrit la couleur par `color-mix` : seule l'opacité se compare d'une écriture à l'autre.
  const alpha = (value) => Number(value.match(/[\d.]+(?=\))/)?.[0]);
  const wanted = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--lc-shell-header-color')) ? token.solidLight : token.light;
  check(header.length > 0 && header.every((value) => Math.abs(alpha(value) - alpha(wanted)) < 0.01), `[${theme.name}] CA-47 : en-tête coloré, valeurs des fonds pleins ; sans couleur, celles de la page`, header);
  await close();

  for (const [name, media] of FLAT) {
    page = await open(theme, ICONS, '#turn');
    await page.emulateMedia(media);
    await calm(page, 100);
    const flat = await icons(page);
    check(flat.length > 60 && flat.every(({ relief, stroke }) => relief === 'none' && stroke === 2), `[${theme.name}] CA-48 : ${name}, icônes à plat`, flat.find(({ relief }) => relief !== 'none'));
    await close();
  }
}

await browser.close();
await server.close();
console.log(failures ? `\n${failures} échec(s)` : '\nTout est vert');
process.exit(failures ? 1 : 0);
