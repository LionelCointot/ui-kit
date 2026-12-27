// `lc-code-input` (docs/specs/2026-12-champ-de-code.md, CA-2 à CA-6, CA-8, CA-9) sur le rendu réel : vrai presse-papiers, vraies touches et vrais clics.
//   node tools/qa/code-input-browser.mjs   Storybook statique (STORYBOOK_DIR ou dist/storybook) ; presse-papiers : Chromium seul
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDtcg, renderThemeCss } from '../../packages/tokens/theme/index.js';
import { axeRun } from './axe.mjs';
import { engine, launch, NOT_RUN } from './launch.mjs';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';

if (engine !== 'chromium') { console.log('non lancé : les permissions du presse-papiers n\'existent que sous Chromium'); process.exit(NOT_RUN); }

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const j = JSON.stringify;
const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

const input = (id) => `#${id} input.lc-code-input__field`;
const cellsOf = (id) => `#${id} .lc-code-input__cell`;
const FULL = 'ABCDEFGHJKMNPQRS';

async function open(width = 1280, base = 'default', story = 'acceptance', first = 'u1') {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  await page.goto(`${server.base}/iframe.html?id=qa-forms-code-input--${story}&viewMode=story&globals=theme:${base}`);
  await page.waitForSelector(input(first), { timeout: 20000 });
  await calm(page);
  return { context, page };
}
const state = (page, id = 'u1') => page.evaluate(([s, id]) => {
  const i = document.querySelector(s);
  const cells = [...document.querySelectorAll(`#${id} .lc-code-input__cell`)];
  const marked = (name) => cells.flatMap((c, n) => (c.classList.contains(`lc-code-input__cell--${name}`) ? [n] : []));
  return { text: i.value, model: window.__qa.value()[id], shown: cells.map((c) => c.textContent.trim()).join(''), start: i.selectionStart, end: i.selectionEnd, active: marked('active'), selected: marked('selected') };
}, [input(id), id]);
const same = (r, code) => r.text === code && r.model === code && r.shown === code;
const fill = async (page, code, id = 'u1') => { await page.evaluate(([k, v]) => window.__qa.set(k, v), [id, code]); await calm(page, 50); };
/** Curseur posé aux touches, comme l'utilisateur. */
const caret = async (page, at, id = 'u1') => {
  await page.focus(input(id));
  await page.keyboard.press('Home');
  for (let i = 0; i < at; i += 1) await page.keyboard.press('ArrowRight');
  await calm(page, 50);
};
const paste = async (page, text) => { await page.evaluate((t) => navigator.clipboard.writeText(t), text); await page.keyboard.press('Control+v'); await calm(page, 50); };
/** Clic au centre de la case `n` (depuis 0), là où l'input transparent la couvre ; on quitte d'abord le champ pour que deux clics ne fassent pas un double clic. */
const clickCell = async (page, n, id = 'u1') => {
  await page.click('#after');
  const cell = page.locator(cellsOf(id)).nth(n);
  await cell.scrollIntoViewIfNeeded();
  const b = await cell.boundingBox();
  await page.waitForTimeout(550);
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await calm(page, 50);
};

const { context, page } = await open();

// CA-2 : coller au clavier.
for (const pasted of ['123456', '123 456', '123-456']) {
  for (const [label, start, at] of [['vide', '', 0], ['partiel, curseur au milieu', '12', 1], ['partiel, curseur à la fin', '12', 2], ['plein, curseur au début', '999999', 0], ['plein, curseur au milieu', '999999', 3], ['plein, curseur à la fin', '999999', 6]]) {
    await fill(page, start);
    await caret(page, at);
    await paste(page, pasted);
    const r = await state(page);
    check(same(r, '123456'), `CA-2 coller « ${pasted} » : ${label}`, j(r));
  }
}
for (const [cell, pasted] of [[5, '654321'], [2, '345678']]) {
  await fill(page, '123456');
  await clickCell(page, cell);
  await paste(page, pasted);
  const r = await state(page);
  check(same(r, pasted), `CA-2 code plein, case ${cell + 1} cliquée, coller « ${pasted} »`, j(r));
}
for (const [label, pasted] of [['tirets', 'abcd-efgh\u2013jkmn\u2011pqrs'], ['espaces', 'abcd efgh\u00a0jkmn\u202fpqrs'], ['espace fine et tabulation', '\tabcd\u2009efgh\tjkmn pqrs ']]) {
  await fill(page, '', 'u2');
  await page.focus(input('u2'));
  await paste(page, pasted);
  const r = await state(page, 'u2');
  check(same(r, FULL), `CA-2 U2 collage avec ${label}`, j(r));
}

// CA-3 : tout sélectionner se voit, copier, effacer.
for (const [id, code] of [['u1', '123456'], ['u2', FULL]]) {
  await fill(page, code, id);
  await page.evaluate(() => navigator.clipboard.writeText('x'));
  await caret(page, 0, id);
  const look = () => page.locator(cellsOf(id)).evaluateAll((es) => es.map((e) => { const s = getComputedStyle(e); return [s.backgroundColor, s.backgroundImage, s.boxShadow, s.borderTopColor, s.color].join(); }));
  const before = await look();
  await page.keyboard.press('Control+a');
  await calm(page, 50);
  const after = await look();
  let r = await state(page, id);
  check(r.selected.length === code.length && after.slice(1).every((v, i) => v !== before[i + 1]), `CA-3 ${id} : tout sélectionner se voit sur toutes les cases`, j([r.selected, before[1], after[1]]));
  await page.keyboard.press('Control+c');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  check(copied === code, `CA-3 ${id} : copier rend le code sans séparateur`, j(copied));
  await page.keyboard.press('Backspace');
  await calm(page, 50);
  r = await state(page, id);
  check(same(r, '') && r.selected.length === 0, `CA-3 ${id} : tout sélectionner puis effacer vide le champ`, j(r));
}
await fill(page, '123456');
await page.click('#after');
await page.locator(cellsOf('u1')).nth(2).boundingBox().then((b) => page.mouse.dblclick(b.x + b.width / 2, b.y + b.height / 2));
await calm(page, 50);
let r = await state(page);
check(r.start === 0 && r.end === 6 && r.selected.length === 6, 'CA-3 double clic : tout est sélectionné', j(r));

// CA-4 : corriger.
await fill(page, '123456');
await clickCell(page, 2);
r = await state(page);
check(r.start === 2 && r.end === 3 && j(r.selected) === '[2]', 'CA-4 clic sur la 3e case : son signe est sélectionné', j(r));
await page.keyboard.type('a');
await calm(page, 50);
r = await state(page);
check(same(r, '123456') && r.start === 2 && r.end === 3, 'CA-4 signe refusé sur une case sélectionnée : valeur et sélection inchangées', j(r));
await page.keyboard.type('9');
await calm(page, 50);
r = await state(page);
check(same(r, '129456') && r.start === 3 && r.end === 3 && j(r.active) === '[3]', 'CA-4 puis « 9 » : 129456, la 4e case devient active', j(r));
for (const [code, at, typed, want] of [['123456', 2, '9', '129456'], ['113456', 1, '1', '113456']]) {
  await fill(page, code);
  await caret(page, at);
  await page.keyboard.type(typed);
  await calm(page, 50);
  r = await state(page);
  check(same(r, want) && r.start === at + 1 && r.end === at + 1, `CA-4 « ${code} », curseur ${at} sans sélection, taper « ${typed} » remplace le suivant`, j(r));
}
await fill(page, '123456');
await caret(page, 3);
await page.keyboard.press('Backspace');
await page.keyboard.type('7');
await calm(page, 50);
r = await state(page);
check(same(r, '127456') && r.start === 3, 'CA-4 Retour arrière au milieu puis un signe', j(r));
await fill(page, '123456');
await caret(page, 6);
await page.keyboard.type('7a');
await calm(page, 50);
r = await state(page);
check(same(r, '123456') && r.start === 6, 'CA-4 signe de trop et signe refusé à la fin ignorés', j(r));
await fill(page, '12');
await clickCell(page, 4);
r = await state(page);
check(r.start === 2 && r.end === 2 && j(r.active) === '[2]', 'CA-4 clic sur une case vide : curseur à la fin du code', j(r));

// CA-5 : mapChar.
await fill(page, '', 'u2');
await page.focus(input('u2'));
await page.keyboard.type('a0O1ILoilb');
await calm(page, 50);
r = await state(page, 'u2');
check(same(r, 'AB'), 'CA-5 frappe : « a » devient « A », « 0 O 1 I L » refusés', j(r));
await fill(page, '', 'u2');
await page.focus(input('u2'));
await paste(page, 'a0O1ILb');
r = await state(page, 'u2');
const messages = await page.locator('#u2 .lc-form-field__errors').count();
check(same(r, 'AB') && messages === 0, 'CA-5 collage : mêmes refus, sans message', j([r, messages]));

// CA-6 : case active.
await fill(page, '12');
await page.click('#after');
await calm(page, 50); // zoneless : le rendu du blur suit d'une image
r = await state(page);
check(r.active.length === 0, 'CA-6 sans focus, aucune case active', j(r));
for (const [code, at, want] of [['12', 0, 0], ['12', 2, 2], ['123456', 3, 3], ['123456', 6, 5]]) {
  await fill(page, code);
  await caret(page, at);
  r = await state(page);
  check(j(r.active) === j([want]), `CA-6 « ${code} », curseur ${at} : case ${want + 1} seule active`, j(r.active));
}
await page.click('#after');
await calm(page, 50); // zoneless : le rendu du blur suit d'une image
r = await state(page);
check(r.active.length === 0, 'CA-6 focus perdu, plus de case active', j(r.active));
for (const key of ['End', 'Control+a']) {
  await fill(page, '123456');
  await page.focus(input('u1'));
  await page.keyboard.press(key);
  await calm(page, 50);
  await fill(page, '');
  r = await state(page);
  check(same(r, '') && j(r.active) === '[0]' && r.selected.length === 0, `CA-6 vidé par le modèle pendant le focus (après ${key}) : la première case active, aucune teintée`, j(r));
}
await context.close();

// CA-8 : 360 px et 1280 px, les trois usages et le conteneur de 280 px.
const USES = [['u1', [6]], ['u2', [4, 4, 4, 4]], ['u3', [5, 5, 5]]];
for (const width of [360, 1280]) {
  const { context, page } = await open(width);
  for (const [id, code] of [['u1', '123456'], ['u2', FULL], ['u3', FULL.slice(0, 15)]]) await fill(page, code, id);
  const layout = await page.evaluate(() => {
    const narrow = document.querySelector('#narrow');
    const rect = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width }; };
    return {
      page: document.documentElement.scrollWidth,
      narrow: narrow.scrollWidth - narrow.clientWidth,
      fields: Object.fromEntries(['u1', 'u2', 'u3', 'narrow-u1', 'narrow-u2', 'narrow-u3'].map((id) => [id, {
        limit: rect(document.getElementById(id)).r,
        host: rect(document.querySelector(`#${id} lc-code-input`)),
        groups: [...document.querySelectorAll(`#${id} .lc-code-input__group`)].map((g) => [...g.querySelectorAll('.lc-code-input__cell')].map(rect)),
      }])),
    };
  });
  check(layout.page <= width && layout.narrow <= 0, `CA-8 ${width} px : la page et le conteneur de 280 px ne débordent pas`, j([layout.page, layout.narrow]));
  for (const [prefix, [id, sizes]] of ['', 'narrow-'].flatMap((p) => USES.map((u) => [p, u]))) {
    const f = layout.fields[prefix + id];
    const cells = f.groups.flat();
    const inside = f.host.r <= f.limit + 0.5 && cells.every((c) => c.w > 0 && c.l >= f.host.l - 0.5 && c.r <= f.host.r + 0.5 && c.r <= width);
    const whole = f.groups.every((g) => g.every((c, i) => Math.abs(c.t - g[0].t) < 1 && (!i || c.l >= g[i - 1].r - 0.5)));
    check(j(f.groups.map((g) => g.length)) === j(sizes) && inside && whole, `CA-8 ${width} px, ${prefix}${id} : rien ne dépasse, aucun groupe coupé`, j(f));
    if (width === 360 && !prefix && id !== 'u1') check(cells.every((c) => c.w >= 39.5), `CA-8 360 px, ${id} : cases d'au moins 40 px`, j(cells.map((c) => c.w)));
  }
  if (width === 360) check(new Set(layout.fields.u2.groups.map((g) => Math.round(g[0].t))).size > 1, 'CA-8 360 px, u2 : les groupes passent à la ligne', j(layout.fields.u2.groups.map((g) => g[0].t)));
  else {
    const g = layout.fields.u2.groups;
    const within = g[0][1].l - g[0][0].r;
    check(new Set(g.flat().map((c) => Math.round(c.t))).size === 1 && g.slice(1).every((group, i) => group[0].l - g[i].at(-1).r > within + 1), 'CA-8 1280 px, u2 : une ligne, un espace visible entre les groupes', j(g));
  }
  if (width === 360) {
    // Case d'un groupe passé à la ligne : le clic tombe sur la bonne.
    await clickCell(page, 9, 'u2');
    await page.keyboard.type('z');
    await calm(page, 50);
    const s = await state(page, 'u2');
    check(same(s, `${FULL.slice(0, 9)}Z${FULL.slice(10)}`), 'CA-4 360 px, u2 : clic sur la 10e case (autre ligne) puis un signe la remplace', j(s));
  }
  await context.close();
}

// fullWidth : parts égales sur toute la largeur, même hauteur, clic au bon signe (320, 390, 1280 px, texte à 200 %).
const FULL_USES = { f1: [3, 3], f2: [4, 4], f3: [3, 3, 2], f4: [4, 4, 4, 4], f5: [6] };
for (const [width, zoom] of [[320, false], [390, false], [1280, false], [390, true], [1280, true]]) {
  const label = `fullWidth ${width} px${zoom ? ', texte à 200 %' : ''}`;
  const { context, page } = await open(width, 'default', 'full-width', 'f1');
  if (zoom) {
    await page.addStyleTag({ content: 'html { font-size: 200% }' });
    await calm(page, 100);
  }
  for (const [id, sizes] of Object.entries(FULL_USES)) {
    const n = sizes.reduce((a, b) => a + b);
    const code = '1234567890123456'.slice(0, n);
    await fill(page, code, id);
    const m = await page.locator(`#${id}`).evaluate((field) => {
      const rect = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, w: b.width, h: b.height }; };
      const cells = field.querySelector('.lc-code-input__cells');
      return { host: rect(field.querySelector('lc-code-input')), input: rect(field.querySelector('input')), box: rect(cells), groups: [...cells.children].map((g) => [...g.children].map(rect)),
        side: parseFloat(getComputedStyle(field.querySelector('.lc-code-input__cell')).height), overflow: document.documentElement.scrollWidth - innerWidth };
    });
    const cells = m.groups.flat(), lines = [...new Set(cells.map((c) => Math.round(c.t)))];
    const lineEnds = lines.map((t) => Math.max(...cells.filter((c) => Math.round(c.t) === t).map((c) => c.r)));
    const whole = m.groups.every((g) => g.every((c) => Math.abs(c.t - g[0].t) < 1));
    check(j(m.groups.map((g) => g.length)) === j(sizes) && whole && m.overflow <= 0 && cells.every((c) => c.w > 0 && c.r <= m.host.r + 0.5), `${label}, ${id} : rien ne dépasse, aucun groupe coupé`, j(m));
    // Groupes inégaux (f3) : parts égales exigées seulement sur une ligne.
    const uneven = sizes.some((size) => size !== sizes[0]) && lines.length > 1;
    check((uneven || Math.max(...cells.map((c) => c.w)) - Math.min(...cells.map((c) => c.w)) <= 1) && cells.every((c) => Math.abs(c.h - m.side) < 0.5), `${label}, ${id} : cases de même largeur, hauteur inchangée`, j(cells.map((c) => [c.w, c.h])));
    // Le premier rang remplit toute la largeur ; l'input couvre tout le bloc.
    check(Math.abs(lineEnds[0] - m.host.r) <= 1 && Math.abs(m.input.w - m.host.w) <= 1 && m.input.h >= m.box.h - 0.5, `${label}, ${id} : toute la largeur, couverte par l'input`, j([lineEnds, m.host, m.input]));
    if (width === 1280) check(lines.length === 1, `${label}, ${id} : une seule ligne`, j(lines));
    for (const at of [1, n - 1]) {
      await clickCell(page, at, id);
      const s = await state(page, id);
      check(s.start === at && s.end === at + 1 && j(s.selected) === j([at]), `${label}, ${id} : clic sur la case ${at + 1}, son signe est sélectionné`, j(s));
    }
  }
  await context.close();
}

// CA-9 : quatre thèmes, cases, case active, sélection et erreur visibles, axe sans violation.
const relief = (name, base) => {
  const source = JSON.parse(readFileSync(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8'));
  return { name, base, css: renderThemeCss({ ...fromDtcg(source, { name, extends: base }), name, extends: base }) };
};
for (const theme of [{ name: 'clair', base: 'default' }, { name: 'sombre', base: 'dark' }, relief('relief-clair', 'default'), relief('relief-sombre', 'dark')]) {
  const { context, page } = await open(1280, theme.base);
  if (theme.css) {
    await page.addStyleTag({ content: theme.css });
    await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme.name);
    await calm(page);
  }
  /** Ce qui dessine une case. */
  const looks = () => page.locator(cellsOf('u1')).evaluateAll((es) => es.map((e) => { const s = getComputedStyle(e); return { border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`, shadow: s.boxShadow, outline: s.outlineStyle === 'none' ? 'none' : `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor}`, fill: `${s.backgroundColor} ${s.backgroundImage}`, w: e.offsetWidth, h: e.offsetHeight }; }));
  const paint = (c) => j([c.border, c.shadow, c.outline, c.fill]);
  const drawn = (c) => c.w > 0 && c.h > 0 && (c.shadow !== 'none' || (!c.border.startsWith('0px') && !/rgba\(\d+, \d+, \d+, 0\)$/.test(c.border)));
  const axe = async (label) => {
    await page.evaluate(axeSource);
    const violations = await axeRun(page, { resultTypes: ['violations'] });
    check(violations.length === 0, `CA-9 ${theme.name} : axe, ${label}`, j(violations));
  };
  await fill(page, '12');
  const rest = await looks();
  check(rest.length === 6 && rest.every(drawn), `CA-9 ${theme.name} : cases visibles`, j(rest[0]));
  await axe('au repos');
  await caret(page, 2);
  const focused = await looks();
  check(paint(focused[2]) !== paint(rest[2]) && paint(focused[2]) !== paint(focused[3]), `CA-9 ${theme.name} : case active visible`, j([focused[2], focused[3]]));
  await axe('au focus');
  await page.keyboard.press('Control+a');
  await calm(page, 100);
  const selected = await looks();
  check(selected[0].fill !== rest[0].fill && selected[0].fill !== selected[3].fill, `CA-9 ${theme.name} : sélection visible (cases teintées)`, j([selected[0], selected[3]]));
  await axe('sélection');
  await fill(page, '');
  await page.focus(input('u1'));
  await page.click('#after');
  await calm(page, 100);
  const invalid = await looks();
  const flagged = await page.locator('#u1 lc-code-input').evaluate((e) => e.classList.contains('lc-code-input--invalid'));
  check(flagged && invalid.every((c, i) => paint(c) !== paint(rest[i])), `CA-9 ${theme.name} : erreur visible sur toutes les cases`, j([flagged, invalid[0], rest[0]]));
  await axe('en erreur');
  await context.close();
}

await browser.close();
server.close();
process.exit(failures ? 1 : 0);
