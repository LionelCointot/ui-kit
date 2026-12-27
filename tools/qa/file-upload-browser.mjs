// Acceptation navigateur de docs/specs/2026-12-zone-de-fichier-cliquable.md (lc-file-upload ; Chromium, Storybook statique dist/storybook ; STORYBOOK_DIR pour une autre construction).
//   node tools/qa/file-upload-browser.mjs
// CA-1 CA-2 CA-3 CA-6 CA-7 (critères N), plus le bord d'erreur et la limite (CA-5) et les deux ordres réels (CA-8).
// Story forms-file-upload--playground, args posés par le canal de Storybook (chooseText, items, maxFiles, disabled, multiple) ; --in-a-field pour l'erreur.
// Limite : le glisser est simulé par des événements synthétiques avec un vrai DataTransfer, pas un vrai glisser depuis le bureau.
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

const relief = (name, base) => {
  const source = JSON.parse(readFileSync(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8'));
  return { name, base, css: renderThemeCss({ ...fromDtcg(source, { name, extends: base }), name, extends: base }) };
};
const LIGHT = { name: 'clair', base: 'default' }, DARK = { name: 'sombre', base: 'dark' };
const THEMES = [LIGHT, DARK, relief('relief-clair', 'default'), relief('relief-sombre', 'dark')];

const PLAYGROUND = 'forms-file-upload--playground';
const BUTTON = 'lc-file-upload .lc-file-upload__choose';
const TEXT = 'Joindre des photos';
const LONG = 'Joindre les photographies de la pièce et tous les justificatifs demandés par le gestionnaire';
const RELEASE = 'Relâcher pour joindre';
const FILES = [{ id: 'a', name: 'a.pdf', size: 2000, status: 'done' }, { id: 'b', name: 'b.pdf', size: 2000, status: 'done' }];

/** Pose des args de la story ; `filesAdded` et `remove` sont remplacés pour relever les sorties et retirer vraiment la ligne. */
const args = async (page, updatedArgs) => {
  await page.evaluate(({ storyId, updatedArgs }) => {
    const channel = window.__STORYBOOK_ADDONS_CHANNEL__;
    if (updatedArgs.items) window.__items = updatedArgs.items;
    const send = (a) => channel.emit('updateStoryArgs', { storyId, updatedArgs: a });
    send({
      ...updatedArgs,
      filesAdded: (files) => window.__added.push(files.map((f) => f.name)),
      remove: (id) => { window.__items = window.__items.filter((i) => i.id !== id); send({ items: window.__items }); },
    });
  }, { storyId: PLAYGROUND, updatedArgs });
  await calm(page, 100);
};

const step = async (label, { width = 1280, theme = LIGHT, forcedColors = 'none', story = PLAYGROUND, set = {} }, run) => {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', forcedColors });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${server.base}/iframe.html?id=${story}&viewMode=story&globals=theme:${theme.base}`);
    await page.waitForSelector(BUTTON);
    if (theme.css) {
      await page.addStyleTag({ content: theme.css });
      await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme.name);
    }
    await page.evaluate(() => {
      window.__added = [];
      window.__opened = 0; // clics reçus par l'input natif : un double appel compte 2, même si le navigateur n'ouvre qu'une fois
      document.addEventListener('click', (e) => { if (e.target.matches?.('input[type="file"]')) window.__opened += 1; }, true);
    });
    if (story === PLAYGROUND) await args(page, { items: [], maxFiles: null, disabled: false, multiple: true, chooseText: TEXT, ...set });
    await calm(page, 100);
    page.choosers = 0;
    page.on('filechooser', () => { page.choosers += 1; });
    await run(page);
    check(errors.length === 0, `${label} : aucune erreur de page`, errors.join(' | '));
  } catch (e) {
    check(false, label, String(e.message).split('\n')[0]);
  }
  await context.close();
};

const opens = async (page, label, act) => {
  await page.evaluate(() => { window.__opened = 0; });
  page.choosers = 0;
  await act();
  await page.waitForTimeout(400); // laisse arriver une éventuelle seconde ouverture
  const n = await page.evaluate(() => window.__opened);
  check(n === 1 && page.choosers === 1, label, j({ clicsSurInput: n, selecteurs: page.choosers }));
};

/** Glisser d'un fichier, sur l'élément réellement sous le point (coin de la zone) ; `outside` : la zone est quittée vers la page. */
const drag = async (page, types, at, outside = false) => {
  await page.evaluate(({ types, at, outside }) => {
    const data = new DataTransfer();
    data.items.add(new File(['x'], 'a.png', { type: 'image/png' }));
    const target = document.elementFromPoint(at.x, at.y);
    for (const type of types) target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, composed: true, dataTransfer: data, clientX: outside ? 1 : at.x, clientY: outside ? 1 : at.y, relatedTarget: type === 'dragleave' ? (outside ? document.body : target.parentElement.closest('button') ?? target) : null }));
  }, { types, at, outside });
  await calm(page, 100);
};

/** Coins de tout le composant sans fichier (donc de la zone) : un bouton plus petit que la zone dessinée les manque. */
const corners = async (page) => {
  const b = await page.locator('lc-file-upload').boundingBox();
  const i = 14; // en retrait de l'arrondi
  return { 'haut gauche': { x: b.x + i, y: b.y + i }, 'haut droit': { x: b.x + b.width - i, y: b.y + i }, 'bas gauche': { x: b.x + i, y: b.y + b.height - i }, 'bas droit': { x: b.x + b.width - i, y: b.y + b.height - i } };
};

/** Texte réellement visible du bouton (les textes masqués pour l'écran sont écartés). */
const visibleText = (page) => page.evaluate((selector) => {
  const button = document.querySelector(selector);
  const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
  let out = '';
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    let shown = true;
    for (let e = node.parentElement; e && e !== button.parentElement; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0' || (s.overflow === 'hidden' && e.offsetWidth <= 1)) shown = false;
    }
    if (shown) out += node.textContent;
  }
  return out.replace(/\s+/g, ' ').trim();
}, BUTTON);

/** Éléments du composant atteints par Tab, dans l'ordre, entre deux bornes. */
const tabStops = async (page) => {
  await page.evaluate(() => {
    const host = document.querySelector('lc-file-upload');
    for (const [id, where] of [['qa-before', 'beforebegin'], ['qa-after', 'afterend']]) if (!document.getElementById(id)) host.insertAdjacentHTML(where, `<button id="${id}">borne</button>`);
  });
  await page.focus('#qa-before');
  const stops = [];
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => { const a = document.activeElement; return a.id === 'qa-after' ? null : a.matches('.lc-file-upload__choose') ? 'zone' : a.closest('.lc-file-upload__row') ? 'liste' : a.tagName; });
    if (stop === null) break;
    stops.push(stop);
  }
  return stops;
};

const style = (page) => page.evaluate((selector) => {
  const s = getComputedStyle(document.querySelector(selector));
  return { bg: s.backgroundColor, border: s.borderTopColor, borderStyle: s.borderTopStyle, borderWidth: s.borderTopWidth, outline: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`, shadow: s.boxShadow };
}, BUTTON);

/** Positions et ordre du document de la liste, de la zone et du texte de limite. */
const layout = (page) => page.evaluate((selector) => {
  const button = document.querySelector(selector), list = document.querySelector('lc-file-upload ul'), limit = document.querySelector('.lc-file-upload__limit');
  const host = document.querySelector('lc-file-upload');
  const r = (e) => e?.getBoundingClientRect();
  const before = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  return {
    listFirstDom: before(list, button), listFirstScreen: r(list).bottom <= r(button).top + 1, buttonFirstScreen: r(button).bottom <= r(list).top + 1,
    limitAfterList: limit ? before(list, limit) && r(list).bottom <= r(limit).top + 1 : null,
    full: Math.abs(r(button).width - r(host).width) <= 2.5, // 2 px : le bord transparent actuel du cadre, inchangé sous 768 px
    dashed: [host, ...host.querySelectorAll('*')].filter((e) => getComputedStyle(e).borderTopStyle === 'dashed' && getComputedStyle(e).borderTopColor !== 'rgba(0, 0, 0, 0)').length,
    buttonBorder: getComputedStyle(button).borderTopStyle,
  };
}, BUTTON);

await step('CA-1 ouverture', {}, async (page) => {
  for (const [name, at] of Object.entries(await corners(page))) await opens(page, `CA-1 clic au coin ${name} : une seule ouverture`, () => page.mouse.click(at.x, at.y));
  const stops = await tabStops(page);
  check(j(stops) === j(['zone']), 'CA-1 un seul arrêt au clavier', j(stops));
  for (const key of ['Enter', 'Space']) { await page.focus(BUTTON); await opens(page, `CA-1 ${key} ouvre, une seule fois`, () => page.keyboard.press(key)); }
});

await step('CA-2 dépôt', {}, async (page) => {
  const rest = await style(page);
  const restHeight = (await page.locator(BUTTON).boundingBox()).height;
  for (const [name, at] of Object.entries(await corners(page))) {
    await page.evaluate(() => { window.__added = []; });
    await drag(page, ['dragenter', 'dragover'], at);
    const over = await visibleText(page);
    check(over === RELEASE, `CA-2 survol au coin ${name} : « ${RELEASE} »`, over);
    await drag(page, ['drop'], at);
    const added = await page.evaluate(() => window.__added);
    check(j(added) === j([['a.png']]), `CA-2 dépôt au coin ${name} : filesAdded une fois`, j(added));
    const after = await visibleText(page);
    check(after === TEXT, `CA-2 après le dépôt au coin ${name} le texte revient`, after);
  }
  const at = (await corners(page))['haut gauche'];
  await drag(page, ['dragenter', 'dragover'], at);
  const over = await style(page);
  const overHeight = (await page.locator(BUTTON).boundingBox()).height;
  check(Math.abs(overHeight - restHeight) < 0.5, 'CA-2 la zone a la même hauteur au repos et au survol', j({ restHeight, overHeight }));
  check(over.bg !== rest.bg && over.border !== rest.border, 'CA-2 (spec §1) au survol, le fond et le bord changent', j({ rest, over }));
  check((await page.getByRole('button', { name: TEXT, exact: true }).count()) === 1, 'CA-2 (spec §1) le nom accessible ne change pas pendant le survol', await page.locator(BUTTON).ariaSnapshot());
  await drag(page, ['dragenter', 'dragover', 'dragleave'], at);
  check((await visibleText(page)) === RELEASE, 'CA-2 passer d’un élément à l’autre dans la zone garde « Relâcher »', await visibleText(page));
  await drag(page, ['dragleave'], at, true);
  const left = await visibleText(page);
  check(left === TEXT, 'CA-2 le fichier quitte la zone : le texte revient', left);
});

for (const width of [1280, 768]) await step(`CA-3 ${width}`, { width, set: { items: FILES, maxFiles: 5 } }, async (page) => {
  const l = await layout(page);
  check(l.listFirstDom && l.listFirstScreen, `CA-3 ${width} px : la liste précède la zone, dans le document et à l'écran`, j(l));
  const stops = await tabStops(page);
  check(j(stops) === j(['liste', 'liste', 'zone']), `CA-3 ${width} px : au clavier, la liste puis la zone`, j(stops));
});

for (const width of [767, 390]) await step(`CA-3 ${width}`, { width, set: { items: FILES, maxFiles: 5 } }, async (page) => {
  const l = await layout(page);
  check(!l.listFirstDom && l.buttonFirstScreen, `CA-3 ${width} px : le bouton précède la liste, dans le document et à l'écran`, j(l));
  check(l.full && l.dashed === 0 && l.buttonBorder !== 'dashed', `CA-3 ${width} px : bouton en pleine largeur, sans cadre`, j(l));
  const stops = await tabStops(page);
  check(j(stops) === j(['zone', 'liste', 'liste']), `CA-3 ${width} px : au clavier, le bouton puis la liste`, j(stops));
});

await step('CA-5 limite', { set: { items: FILES, maxFiles: 2 } }, async (page) => {
  const l = await layout(page);
  check(l.limitAfterList === true, 'CA-5 (spec §1) le texte de limite reste avec la zone, après la liste', j(l));
  await page.evaluate(() => { window.__opened = 0; });
  await page.locator(BUTTON).click({ force: true });
  check((await page.evaluate(() => window.__opened)) === 0, 'CA-5 limite atteinte : le clic n’ouvre rien', 'sélecteur ouvert');
});

await step('CA-5 erreur', { story: 'forms-file-upload--in-a-field' }, async (page) => {
  const s = await style(page);
  const error = await page.evaluate(() => { const p = document.createElement('i'); p.style.color = 'var(--lc-sys-color-error)'; document.querySelector('lc-file-upload').append(p); const c = getComputedStyle(p).color; p.remove(); return c; });
  check(s.border === error && parseFloat(s.borderWidth) > 0, 'CA-5 en erreur : la zone a le bord d’erreur', j({ s, error }));
});

for (const theme of THEMES) await step(`CA-6 ${theme.name}`, { theme }, async (page) => {
  await page.addScriptTag({ content: axeSource });
  const axe = async (when) => {
    const res = await axeRun(page, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] }, resultTypes: ['violations'] });
    check(res.length === 0, `CA-6 axe ${theme.name} ${when}`, j(res));
  };
  await axe('au repos');
  const rest = await style(page);
  check(rest.borderStyle === 'dashed', `CA-6 ${theme.name} (spec §1) la zone est en pointillés`, j(rest));
  if (theme.css) {
    // Ni bosse ni creux : aucune ombre visible sur le composant sans fichier, pseudo-éléments compris.
    const shadows = await page.evaluate(() => {
      const host = document.querySelector('lc-file-upload');
      return [host, ...host.querySelectorAll('*')].flatMap((e) => [null, '::before', '::after'].map((pseudo) => {
        const s = getComputedStyle(e, pseudo);
        const painted = s.boxShadow !== 'none' && (!pseudo || s.content !== 'none') && s.opacity !== '0' && !/^(rgba\(0, 0, 0, 0\)[^,]*(, |$))+$/.test(s.boxShadow);
        return painted ? `${e.className || e.tagName}${pseudo ?? ''} ${s.boxShadow}` : null;
      })).filter(Boolean);
    });
    check(shadows.length === 0, `CA-6 ${theme.name} : la zone n’a ni bosse ni creux au repos`, j(shadows));
  }
  await tabStops(page);
  await page.focus('#qa-before');
  await page.keyboard.press('Tab');
  await calm(page, 100);
  const focused = await style(page);
  check((focused.outline !== rest.outline && !focused.outline.startsWith('none')) || focused.shadow !== rest.shadow, `CA-6 ${theme.name} anneau de focus visible`, j({ rest, focused }));
  await drag(page, ['dragenter', 'dragover'], (await corners(page))['haut gauche']);
  await axe('au survol');
  await args(page, { items: FILES, maxFiles: 2 });
  await axe('limite atteinte');
});

await step('CA-6 couleurs forcées', { forcedColors: 'active' }, async (page) => {
  const s = await style(page);
  check(s.borderStyle === 'dashed' && parseFloat(s.borderWidth) > 0 && s.border !== 'rgba(0, 0, 0, 0)', 'CA-6 couleurs forcées : la zone garde son bord', j(s));
});

for (const [label, width, zoom] of [['320 px', 320, 1], ['768 px, texte à 200 %', 768, 2], ['1280 px, texte à 200 %', 1280, 2], ['320 px, texte à 200 %', 320, 2]]) {
  await step(`CA-7 ${label}`, { width, set: { chooseText: LONG } }, async (page) => {
    if (zoom > 1) await page.addStyleTag({ content: `html { font-size: ${zoom * 100}% !important; }` });
    for (const [when, items] of [['sans fichier', []], ['avec des fichiers', FILES]]) {
      await args(page, { items });
      const r = await page.evaluate((selector) => {
        const button = document.querySelector(selector), d = document.documentElement, box = button.getBoundingClientRect();
        const range = document.createRange(); range.selectNodeContents(button);
        const out = [...range.getClientRects()].filter((x) => x.width > 1 && (x.left < box.left - 1 || x.right > box.right + 1 || x.top < box.top - 1 || x.bottom > box.bottom + 1)).length;
        return { doc: d.scrollWidth <= d.clientWidth, own: button.scrollWidth <= button.clientWidth, inView: box.left >= 0 && box.right <= d.clientWidth, out, cut: [button, ...button.querySelectorAll('*')].some((e) => getComputedStyle(e).textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth) };
      }, BUTTON);
      const text = await visibleText(page);
      check(r.doc && r.own && r.inView && r.out === 0 && !r.cut && text === LONG, `CA-7 ${label}, ${when} : aucun défilement horizontal, texte entier`, j({ ...r, text }));
    }
  });
}

// CA-8 aux deux ordres réels : la ligne est vraiment retirée.
for (const width of [1280, 390]) await step(`CA-8 ${width}`, { width, set: { items: FILES } }, async (page) => {
  const remove = page.locator('.lc-file-upload__row > button');
  const active = () => page.evaluate(() => { const a = document.activeElement; return a.matches('.lc-file-upload__choose') ? 'zone' : a.getAttribute('aria-label') ?? a.tagName; });
  await remove.first().press('Enter');
  await page.waitForFunction(() => document.querySelectorAll('.lc-file-upload__row').length === 1);
  await calm(page, 100);
  check((await active()) === 'Retirer b.pdf', `CA-8 ${width} px : le focus va à la ligne voisine`, await active());
  await remove.first().press('Enter');
  await page.waitForFunction(() => document.querySelectorAll('.lc-file-upload__row').length === 0);
  await calm(page, 100);
  check((await active()) === 'zone', `CA-8 ${width} px : sinon au bouton`, await active());
});

await step('CA-8 redimensionnement', { set: { items: FILES } }, async (page) => {
  await page.focus(BUTTON);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await calm(page, 200);
    const kept = await page.evaluate((s) => document.activeElement === document.querySelector(s), BUTTON);
    check(kept, `CA-8 passage à ${width} px : le focus reste sur le bouton`, await page.evaluate(() => document.activeElement.tagName));
  }
});

await browser.close();
server.close();
console.log(failures ? `${failures} échec(s)` : 'tout est vert');
process.exit(failures > 0 ? 1 : 0);
