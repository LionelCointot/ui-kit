// Acceptation navigateur de docs/specs/2026-12-depot-de-fichier-en-ligne.md (v5, lc-file-slot ; Chromium, Storybook statique dist/storybook ; STORYBOOK_DIR pour une autre construction).
//   node tools/qa/file-slot-browser.mjs behaviour|style|axe|all
//   behaviour : CA-4 (filechooser) CA-6 CA-22 · style : CA-15 CA-16 CA-17 CA-18 CA-20 CA-28 CA-32 CA-33 · axe : CA-19
// Harnais : story QA/Forms/File slot (id qa-forms-file-slot--acceptance, packages/angular/forms/src/stories/file-slot.acceptance.qa.stories.ts) ; état piloté par window.__slot, sorties lues dans window.__qa.events.
// Stories du produit lues (écrites par le développeur) : Forms/File slot, ids forms-file-slot--list (« Liste ») et forms-file-slot--situations (« Situations »).
// Écrit AVANT le code (T0) : rouge attendu tant que lc-file-slot manque. Code de sortie 1 au moindre échec.
// Limites : le glisser est simulé par des événements synthétiques avec un vrai DataTransfer, pas un vrai glisser depuis le bureau ; Chromium seul.
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';
import { launch } from './launch.mjs';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook');
const axeSource = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');
const server = await staticServer(dir, { base: null });
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (name, ok, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${name}${ok ? '' : ` : ${detail}`}`); };
const rest = (page) => calm(page, 100).then((ok) => ok || check('animations finies encore en cours après 15 s', false));
const near = (a, b, eps = 1) => Math.abs(a - b) <= eps;
const sec = async (label, fn) => { try { await fn(); } catch (e) { check(`${label} : exception`, false, String(e.message).split('\n')[0]); } };

const HARNESS = 'qa-forms-file-slot--acceptance';
const LIST = 'forms-file-slot--list';
const SITUATIONS = 'forms-file-slot--situations';
const S = (p = {}) => ({ label: 'Pièce d\'identité', files: [], maxFiles: 1, accept: '.pdf', rejectionMessage: null, disabled: false, ...p });
const f = (name, detail) => ({ name, size: 2048, ...(detail ? { detail } : {}) });
const LONG = 'x'.repeat(80);
const PAIR = [S({ files: [f('cni.pdf', 'déposé le 2 décembre')] }), S({ label: 'Justificatif de domicile', rejectionMessage: 'Fichier trop lourd, 5 Mo au maximum.' })];
const PAIR_LONG = [S({ label: LONG, files: [f(`${LONG}.pdf`, LONG)] }), S({ label: LONG, rejectionMessage: 'Fichier trop lourd, 5 Mo au maximum.' })];
const MULTI_LONG = [S({ label: LONG, maxFiles: 3, files: [f(`${LONG}.pdf`), f(`${LONG}2.pdf`)] }), S({ label: LONG, maxFiles: 3, rejectionMessage: 'Trois fichiers au plus.' })];
const ALL = [...PAIR, S({ maxFiles: 3, files: [f('a.pdf'), f('b.pdf')] }), S({ maxFiles: 3 })];

async function open(ctx, id = HARNESS, theme = 'default') {
  const page = await ctx.newPage(); page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`);
  await page.waitForSelector('lc-file-slot', { state: 'attached', timeout: 15000 }); // en attente du code : le composant n'existe pas encore
  if (id === HARNESS) await page.evaluate(() => window.__slot.reset());
  await rest(page);
  return page;
}
const withPage = async (label, opts, fn, id, theme) => { const c = await browser.newContext(opts); try { await fn(await open(c, id, theme)); } catch (e) { check(`${label} : exception`, false, String(e.message).split('\n')[0]); } finally { await c.close(); } };
const patch = async (page, p) => { await page.evaluate((x) => window.__slot.patch(x), p); await rest(page); };

// Rectangles des parties de chaque ligne, mesurés dans la page.
const measure = (page) => page.evaluate(() => {
  const R = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, cy: b.top + b.height / 2 }; };
  return {
    doc: document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    rows: [...document.querySelectorAll('lc-file-slot')].map((h) => ({
      host: R(h), scroll: h.scrollWidth <= h.clientWidth,
      choose: R(h.querySelector('.lc-file-slot__actions button')),
      ...Object.fromEntries(['status', 'label', 'file', 'actions', 'message'].map((p) => [p, R(h.querySelector(`.lc-file-slot__${p}`))])),
      outside: [...h.querySelectorAll('*')].filter((e) => !e.matches('input[type="file"]')).filter((e) => { const b = e.getBoundingClientRect(); const hb = h.getBoundingClientRect(); return (b.width || b.height) && (b.left < hb.left - 0.5 || b.right > hb.right + 0.5); }).map((e) => e.className || e.tagName),
      offscreen: [...h.querySelectorAll('button')].filter((b) => { const x = b.getBoundingClientRect(); return x.left < 0 || x.right > innerWidth; }).length,
    })),
  };
});
const WIDE_KEYS = ['status', 'label', 'file'];
function wide(m, tag) { // CA-15 : une seule ligne par emplacement, colonnes alignées d'une ligne à l'autre
  const bad = [];
  m.rows.forEach((r, i) => {
    const cys = ['status', 'label', 'file', 'actions'].map((p) => r[p]?.cy);
    if (cys.some((c) => c === undefined) || Math.max(...cys) - Math.min(...cys) > 4) bad.push(`ligne ${i} : centres ${cys}`);
    if (r.message && !near(r.message.l, r.label.l)) bad.push(`ligne ${i} : message ${r.message.l} ≠ label ${r.label.l}`);
    if (!r.scroll) bad.push(`ligne ${i} : l'hôte défile`);
    if (r.outside.length) bad.push(`ligne ${i} : déborde ${r.outside}`);
    if (r.offscreen) bad.push(`ligne ${i} : bouton hors fenêtre`);
  });
  for (const k of WIDE_KEYS) if (m.rows.some((r) => !near(r[k].l, m.rows[0][k].l))) bad.push(`bord gauche de ${k} : ${m.rows.map((r) => r[k].l)}`);
  if (!m.doc) bad.push('le document défile');
  check(tag, bad.length === 0, bad.join(' ; '));
}
function narrow(m, tag) { // CA-16 : pile verticale
  const bad = [];
  m.rows.forEach((r, i) => {
    if (!r.status || !r.actions) { bad.push(`ligne ${i} : partie absente`); return; }
    if (!r.choose || Math.abs(r.status.cy - r.choose.cy) > 4) bad.push(`ligne ${i} : centre de l'état ${r.status.cy} / du bouton de choix ${r.choose?.cy}`);
    if (r.label.t < r.status.b - 0.5) bad.push(`ligne ${i} : label ${r.label.t} < bas de l'état ${r.status.b}`);
    if (r.file.t < r.label.b - 0.5) bad.push(`ligne ${i} : fichier ${r.file.t} < bas du label ${r.label.b}`);
    if (r.message) {
      if (r.message.t < r.file.b - 0.5) bad.push(`ligne ${i} : message ${r.message.t} < bas du fichier ${r.file.b}`);
      if (!near(r.message.l, r.status.l)) bad.push(`ligne ${i} : message ${r.message.l} ≠ état ${r.status.l}`);
    }
    if (!r.scroll) bad.push(`ligne ${i} : l'hôte défile`);
    if (r.outside.length) bad.push(`ligne ${i} : déborde ${r.outside}`);
    if (r.offscreen) bad.push(`ligne ${i} : bouton hors fenêtre`);
  });
  if (!m.doc) bad.push('le document défile');
  check(tag, bad.length === 0, bad.join(' ; '));
}
const at = (w, fn, id) => withPage(`${w} px`, { viewport: { width: w, height: 900 } }, fn, id);

// ---------- comportement : CA-4 CA-6 CA-22 ----------
async function behaviour() {
  await sec('CA-4 / CA-6', () => withPage('filechooser', { viewport: { width: 1280, height: 800 } }, async (page) => {
    const chooseBtn = page.locator('lc-file-slot').nth(1).locator('.lc-file-slot__actions button').first();
    const file = { name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('contenu') };
    const [chooser] = await Promise.all([page.waitForEvent('filechooser', { timeout: 5000 }), chooseBtn.click()]);
    const input = await page.evaluate(() => { const i = document.querySelectorAll('lc-file-slot')[1].querySelector('input[type="file"]'); return { multiple: i.multiple, accept: i.getAttribute('accept') }; });
    check('CA-4 le bouton de choix déclenche un filechooser, sans multiple, accept = l\'entrée', !chooser.isMultiple() && !input.multiple && input.accept === '.pdf', JSON.stringify(input));
    await chooser.setFiles(file);
    await rest(page);
    const value = () => page.evaluate(() => document.querySelectorAll('lc-file-slot')[1].querySelector('input[type="file"]').value);
    const added = () => page.evaluate(() => window.__qa.events.filter((e) => e.type === 'filesAdded'));
    let ev = await added();
    check('CA-5 / CA-6 un fichier choisi émet filesAdded une fois (ligne 2, a.pdf)', ev.length === 1 && ev[0].slot === 1 && ev[0].detail.length === 1 && ev[0].detail[0].name === 'a.pdf', JSON.stringify(ev));
    check('CA-6 après le choix, input.value === \'\'', (await value()) === '', await value());
    const [again] = await Promise.all([page.waitForEvent('filechooser', { timeout: 5000 }), chooseBtn.click()]);
    await again.setFiles(file);
    await rest(page);
    ev = await added();
    check('CA-6 le même fichier choisi deux fois émet filesAdded deux fois', ev.length === 2, JSON.stringify(ev));
    check('CA-6 aucune erreur de page', page.errors.length === 0, page.errors.join(' | '));
  }));

  await sec('CA-22 Liste', () => withPage('Liste', { viewport: { width: 1280, height: 900 } }, async (page) => {
    const r = await page.evaluate(() => {
      const slots = [...document.querySelectorAll('lc-file-slot')];
      const list = slots[0]?.closest('ul, ol, [role="list"]');
      const statuses = slots.map((s) => s.querySelector('.lc-file-slot__status')?.textContent ?? '');
      return { n: slots.length, inList: !!list && slots.every((s) => list.contains(s)), missing: statuses.filter((t) => t.includes('Manquant')).length, provided: statuses.filter((t) => t.includes('Fourni')).length, alerts: document.querySelectorAll('lc-file-slot [role="alert"]').length };
    });
    check('CA-22 story « Liste » : six lc-file-slot dans une liste, au moins un Manquant, un Fourni et une alerte', r.n === 6 && r.inList && r.missing >= 1 && r.provided >= 1 && r.alerts >= 1, JSON.stringify(r));
  }, LIST));

  await sec('CA-22 Situations', () => withPage('Situations', { viewport: { width: 1280, height: 900 } }, async (page) => {
    const r = await page.evaluate(() => [...document.querySelectorAll('lc-file-slot')].map((s) => ({
      status: s.querySelector('.lc-file-slot__status')?.textContent.trim() ?? '', alert: !!s.querySelector('[role="alert"]'),
      allDisabled: [...s.querySelectorAll('button')].length > 0 && [...s.querySelectorAll('button')].every((b) => b.disabled),
    })));
    const ok = r.length === 5 && /Manquant/.test(r[0].status) && /Fourni/.test(r[1].status) && /Manquant/.test(r[2].status) && r[2].alert && /Fourni/.test(r[3].status) && r[3].alert && r[4].allDisabled && !r[0].alert && !r[1].alert;
    check('CA-22 story « Situations » : vide, fourni, vide avec refus, fourni avec refus, inactif', ok, JSON.stringify(r));
  }, SITUATIONS));
}

// ---------- style : CA-15 CA-16 CA-17 CA-18 CA-20 CA-28 CA-32 CA-33 ----------
async function style() {
  // CA-15 / CA-16 / CA-17, aux quatre largeurs.
  for (const w of [1280, 768, 767, 390]) await sec(`${w} px`, () => at(w, async (page) => {
    const isWide = w >= 768;
    const layout = (m, tag) => (isWide ? wide(m, tag) : narrow(m, tag));
    await patch(page, { width: w, slots: PAIR });
    layout(await measure(page), `CA-${isWide ? 15 : 16} ${w} px : ${isWide ? 'une ligne, colonnes alignées, message sous le nom' : 'pile verticale (état et bouton de choix centrés l’un sur l’autre), message sous le fichier'}`);
    await patch(page, { slots: PAIR_LONG });
    layout(await measure(page), `CA-${isWide ? 15 : 16} ${w} px, noms de 80 caractères sans espace : rien ne déborde, boutons dans la fenêtre`);
    await patch(page, { slots: MULTI_LONG });
    layout(await measure(page), `CA-33 ${w} px, plusieurs fichiers et noms longs : mêmes mesures`);

    await patch(page, { slots: PAIR });
    const words = await page.evaluate(() => [...document.querySelectorAll('lc-file-slot')].map((h) => { const [choose, remove] = h.querySelectorAll('.lc-file-slot__actions button'); return { text: choose.innerText, title: choose.getAttribute('title'), remove: remove?.getAttribute('title') ?? null }; }));
    const expected = ['Remplacer', 'Déposer'];
    const ok = words.every((x, i) => x.text === (isWide ? '' : expected[i]) && x.title === expected[i]) && words[0].remove === 'Retirer';
    check(`CA-17 ${w} px (iconOnly vrai) : innerText ${isWide ? 'vide' : 'égal au mot'}, title = mot, « Retirer » titré`, ok, JSON.stringify(words));
  }));

  // CA-32 : iconOnly faux, 1280 px.
  await sec('CA-32', () => at(1280, async (page) => {
    await patch(page, { width: 1280, iconOnly: false, slots: PAIR });
    const texts = await page.evaluate(() => [...document.querySelectorAll('lc-file-slot')].map((h) => h.querySelector('.lc-file-slot__actions button').innerText.trim()));
    check('CA-32 iconOnly faux, 1280 px : le bouton de choix écrit son mot', texts[0] === 'Remplacer' && texts[1] === 'Déposer', JSON.stringify(texts));
  }));

  // CA-18 : cibles de 44 px.
  for (const w of [1280, 390]) await sec(`CA-18 ${w}`, () => at(w, async (page) => {
    await patch(page, { width: w, slots: ALL });
    const sizes = await page.evaluate(() => [...document.querySelectorAll('lc-file-slot button')].map((b) => { const r = b.getBoundingClientRect(); return { n: (b.getAttribute('aria-label') ?? b.textContent).trim(), w: r.width, h: r.height }; }));
    const small = sizes.filter((s) => s.w < 44 || s.h < 44);
    check(`CA-18 ${w} px : chaque bouton mesure au moins 44 × 44 px (${sizes.length} boutons : Remplacer, Retirer, Déposer, Gérer, Ajouter)`, sizes.length === 5 && small.length === 0, JSON.stringify(small));
  }));

  // CA-20 : contrastes forcés.
  await sec('CA-20', () => withPage('forced', { viewport: { width: 1280, height: 800 }, forcedColors: 'active' }, async (page) => {
    await patch(page, { width: 1280, slots: PAIR });
    const r = await page.evaluate(() => {
      const hosts = [...document.querySelectorAll('lc-file-slot')];
      const box = (e) => { const b = e?.getBoundingClientRect(); return !!b && b.width > 0 && b.height > 0; };
      const st = hosts[0].querySelector('.lc-file-slot__status'); const cs = getComputedStyle(st);
      return { forced: matchMedia('(forced-colors: active)').matches, bw: parseFloat(cs.borderTopWidth), bs: cs.borderTopStyle, bc: cs.borderTopColor, icon: box(st.querySelector('lc-icon')), msgIcon: box(hosts[1].querySelector('.lc-file-slot__message lc-icon')) };
    });
    check('CA-20 contrastes forcés : pastille bordée (largeur, style, couleur) avec une icône visible, message avec icône', r.forced && r.bw > 0 && r.bs !== 'none' && !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(r.bc) && r.icon && r.msgIcon, JSON.stringify(r));
  }));

  // CA-28 : ligne survolée par un fichier (F2b).
  await sec('CA-28', () => at(1280, async (page) => {
    await patch(page, { width: 1280, slots: PAIR });
    const state = () => page.evaluate(() => {
      const h = [...document.querySelectorAll('lc-file-slot')];
      const look = (e) => { const c = getComputedStyle(e); return `${c.borderTopWidth}|${c.borderTopStyle}|${c.borderTopColor}`; };
      const bg = (e) => getComputedStyle(e).backgroundColor;
      return h.map((x) => { const row = x.querySelector('.lc-file-slot__row'); return { border: [look(x), look(row)], bg: [bg(x), bg(row)], text: x.innerText.replace(/\s+/g, ' ').trim(), dragging: x.classList.contains('lc-file-slot--dragging') }; });
    });
    const before = await state();
    await page.evaluate(() => { const d = new DataTransfer(); d.items.add(new File([new Uint8Array(4)], 'x.pdf', { type: 'application/pdf' })); const t = document.querySelectorAll('lc-file-slot')[1].querySelector('.lc-file-slot__row'); t.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: d })); t.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: d })); });
    await rest(page);
    const after = await state();
    const differs = (k) => before[1][k].some((v, i) => v !== after[1][k][i]);
    check('CA-28 ligne survolée : bordure et fond différents du repos, classe lc-file-slot--dragging', differs('border') && differs('bg') && after[1].dragging, JSON.stringify({ before: before[1], after: after[1] }));
    check('CA-28 le texte d\'invite du dessin F2b apparaît (le texte de la ligne change)', after[1].text !== before[1].text, after[1].text);
    check('CA-28 la ligne voisine ne change pas', JSON.stringify(before[0]) === JSON.stringify(after[0]), JSON.stringify({ before: before[0], after: after[0] }));
  }));
}

// ---------- axe : CA-19 ----------
async function axe() {
  for (const [w, h] of [[1280, 900], [390, 800]]) for (const theme of ['default', 'dark']) {
    const c = await browser.newContext({ viewport: { width: w, height: h } });
    try {
      const page = await open(c, SITUATIONS, theme);
      await page.addScriptTag({ content: axeSource });
      const res = await page.evaluate(async () => { const run = await window.axe.run(document.querySelector('#storybook-root'), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] }, resultTypes: ['violations'] }); return run.violations.map((x) => ({ id: x.id, impact: x.impact, n: x.nodes.length, t: x.nodes[0]?.target?.join(' ') })); });
      check(`CA-19 axe ${w} px ${theme.padEnd(7)} story « Situations »`, res.length === 0 && page.errors.length === 0, JSON.stringify({ res, errors: page.errors }));
    } catch (e) { check(`CA-19 axe ${w} px ${theme} : exception`, false, String(e.message).split('\n')[0]); } finally { await c.close(); }
  }
}

try {
  const modes = { behaviour, style, axe };
  const [mode = 'all'] = process.argv.slice(2);
  for (const m of mode === 'all' ? Object.keys(modes) : [mode]) { if (!modes[m]) { console.error(`Usage : file-slot-browser.mjs ${Object.keys(modes).join('|')}|all`); failures += 1; break; } console.log(`# ${m}`); try { await modes[m](); } catch (e) { failures += 1; console.log(`KO  ${m} : exception ${String(e.message).split('\n')[0]}`); } }
} finally { await browser.close(); server.close(); }
console.log(failures ? `${failures} échec(s)` : 'tout est vert');
process.exit(failures > 0 ? 1 : 0);
