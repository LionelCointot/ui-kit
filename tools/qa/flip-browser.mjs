// lcFlip en navigateur réel (spec 2026-12-mouvement-v2) : CA-17 (position visuelle à currentTime = 0 égale à l'ancienne ± 0,5 px, fin à la nouvelle place, aucun saut
// si un deuxième changement arrive en cours, 200 éléments : toutes les lectures avant la première écriture), CA-18 (entrée lcReveal et FLIP simultanés : déplacement par image ≤ FLIP seul + 0,5 px),
// CA-3 (mouvement réduit : état final immédiat, aucune animation).
// Issu de l'essai de l'étiquette `archive/spike-motion-flip` (ancienne branche `spike/motion-flip`, flip-spike.mjs), réécrit en assertions sur la future directive du kit.
//   node tools/qa/flip-browser.mjs                Storybook statique (STORYBOOK_DIR ou dist/storybook) ; BASE=http://… pour un Storybook déjà lancé
// Story attendue (à écrire par T7, `*.acceptance.qa.stories.ts`) : `qa-motion-flip-acceptance--flip`, qui lit dans l'URL `n` (nombre de lignes, 8 par défaut) et `reveal` (1 : les lignes portent aussi `lcReveal`) :
//   `#list` (porte `lcFlip`) contient les lignes `.row[data-k]` de 36 px de haut, empilées, clés 1 à n ; boutons `#reverse` (inverse), `#filter` (garde les clés paires), `#prepend` (ajoute en tête la clé 1000, puis 1001…),
//   `#shuffle` (mélange, graine fixe), `#all` (inverse, filtre et ajoute en une fois).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const storybookDir = process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook');
const STORY = 'qa-motion-flip-acceptance--flip';

const server = await staticServer(storybookDir);
const { base } = server;

const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

/** Ouvre la story ; instrumente getBoundingClientRect (R) et Element.animate (A) pour consigner leur ordre pendant `window.__seqOn`. */
async function open(params = {}, reducedMotion = 'no-preference') {
  const context = await browser.newContext({ viewport: { width: 800, height: 900 }, reducedMotion });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.__seq = [];
    window.__seqOn = false;
    const rect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () { if (window.__seqOn) window.__seq.push('R'); return rect.call(this); };
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) { if (window.__seqOn) window.__seq.push('A'); return animate.apply(this, args); };
  });
  await page.goto(`${base}/iframe.html?${new URLSearchParams({ id: STORY, viewMode: 'story', ...params })}`);
  await page.waitForSelector('#list .row', { timeout: 20000 });
  await page.waitForFunction(() => document.getAnimations().length === 0, null, { timeout: 15000 }); // fin des entrées initiales
  return { page, context, errors };
}

// CA-17 : à currentTime = 0, chaque ligne conservée est à son ancienne place ; à la fin, à la nouvelle.
for (const button of ['reverse', 'filter', 'prepend', 'shuffle']) {
  const { page, context, errors } = await open({ n: '8' });
  const r = await page.evaluate(async (button) => {
    const rows = () => [...document.querySelectorAll('#list > .row')];
    const before = new Map(rows().map((el) => [el.dataset.k, el.getBoundingClientRect().top]));
    const keysBefore = rows().map((el) => el.dataset.k).join();
    document.getElementById(button).click();
    for (let i = 0; i < 10 && rows().map((el) => el.dataset.k).join() === keysBefore; i += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const kept = rows().filter((el) => before.has(el.dataset.k));
    const start = kept.map((el) => { el.getAnimations().forEach((a) => { a.pause(); a.currentTime = 0; }); return [el.dataset.k, el.getBoundingClientRect().top - before.get(el.dataset.k)]; });
    rows().forEach((el) => el.getAnimations().forEach((a) => a.finish()));
    const listTop = document.getElementById('list').getBoundingClientRect().top;
    const end = rows().map((el, i) => [el.dataset.k, el.getBoundingClientRect().top - (listTop + i * 36)]);
    return { start, end, kept: kept.length };
  }, button);
  check(r.kept > 0 && r.start.every(([, dy]) => Math.abs(dy) <= 0.5), `CA-17 ${button} : à currentTime = 0 chaque ligne conservée est à son ancienne place (±0,5 px)`, JSON.stringify(r.start.filter(([, dy]) => Math.abs(dy) > 0.5).slice(0, 4)));
  check(r.end.every(([, dy]) => Math.abs(dy) <= 0.5), `CA-17 ${button} : chaque ligne finit à sa nouvelle place`, JSON.stringify(r.end.filter(([, dy]) => Math.abs(dy) > 0.5).slice(0, 4)));
  check(errors.length === 0, `erreurs de page ${button}`, errors.join(' ; '));
  await context.close();
}

// CA-17 : 200 éléments, toutes les lectures de position avant la première écriture.
for (const button of ['reverse', 'shuffle', 'all']) {
  const { page, context } = await open({ n: '200' });
  const seq = await page.evaluate(async (button) => {
    window.__seq = [];
    window.__seqOn = true;
    document.getElementById(button).click();
    for (let i = 0; i < 4; i += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
    window.__seqOn = false;
    return window.__seq.join('');
  }, button);
  const firstWrite = seq.indexOf('A');
  check(firstWrite >= 0 && !seq.slice(firstWrite).includes('R'), `CA-17 200 éléments ${button} : toutes les lectures avant la première écriture`, `${(seq.match(/R/g) ?? []).length} lecture(s), ${(seq.match(/A/g) ?? []).length} écriture(s), première écriture en position ${firstWrite}`);
  await context.close();
}

// CA-17 : un deuxième changement en cours de glissement ne provoque aucun saut.
{
  const { page, context } = await open({ n: '8' });
  const r = await page.evaluate(async () => {
    const list = document.getElementById('list');
    const centres = () => Object.fromEntries([...list.children].map((el) => { const b = el.getBoundingClientRect(); return [el.dataset.k, b.top + b.height / 2]; }));
    const frames = [];
    const run = async (count) => { for (let i = 0; i < count; i += 1) { await new Promise((resolve) => requestAnimationFrame(resolve)); frames.push(centres()); } };
    document.getElementById('reverse').click();
    await run(6);
    document.getElementById('reverse').click();
    await run(40);
    const jumps = frames.slice(1).map((frame, i) => Math.max(...Object.keys(frame).map((k) => Math.abs(frame[k] - frames[i][k]))));
    const top = list.getBoundingClientRect().top;
    return { atSwitch: Math.max(...jumps.slice(5, 8)), before: Math.max(...jumps.slice(0, 5)), finalOk: Object.entries(frames.at(-1)).every(([k, cy]) => Math.abs(cy - (top + (+k - 1) * 36 + 18)) <= 0.5), animations: [...list.children].reduce((n, el) => n + el.getAnimations().length, 0) };
  });
  check(r.atSwitch <= r.before + 0.5, 'CA-17 deuxième changement en cours : aucun saut à l\'image du changement', `déplacement à l'image du changement ${r.atSwitch.toFixed(1)} px, maximum avant ${r.before.toFixed(1)} px`);
  check(r.finalOk && r.animations === 0, 'CA-17 deuxième changement en cours : état final exact, aucune animation restante', JSON.stringify(r));
  await context.close();
}

// CA-18 : entrée lcReveal + FLIP sur le même élément, comparée au FLIP seul.
const worstJump = async (reveal) => {
  const { page, context } = await open({ n: '4', reveal: reveal ? '1' : '0' });
  await page.evaluate(() => document.getElementById('prepend').click());
  await page.waitForFunction(() => [...document.getElementById('list').children].some((el) => el.getAnimations().length > 0)); // le premier ajout est en cours : le deuxième le pousse à mi-chemin
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const worst = await page.evaluate(async () => {
    const el = document.querySelector('#list [data-k="1000"]');
    const cy = () => { const b = el.getBoundingClientRect(); return b.top + b.height / 2; };
    const samples = [cy()];
    document.getElementById('prepend').click(); // le deuxième ajout pousse l'élément pendant son entrée
    await new Promise((resolve) => requestAnimationFrame(resolve)); // les animations du deuxième ajout sont créées
    // Pas de 1/60 s sur les horloges des animations (en pause) : le maximum ne dépend plus de la fluidité des images du navigateur (le test comparait deux passages de durées d'image différentes : instable).
    const anims = document.getElementById('list').getAnimations({ subtree: true }).filter((a) => Number.isFinite(a.effect.getComputedTiming().endTime));
    const base = anims.map((a) => { a.pause(); return a.currentTime; });
    samples.length = 0;
    for (let i = 0; i < 80; i += 1) { anims.forEach((a, j) => { a.currentTime = base[j] + i * (1000 / 60); }); samples.push(cy()); }
    anims.forEach((a) => a.finish());
    return Math.max(...samples.slice(1).map((v, i) => Math.abs(v - samples[i])));
  });
  await context.close();
  return worst;
};
try {
  const [alone, together] = [await worstJump(false), await worstJump(true)];
  check(together <= alone + 0.5, 'CA-18 lcReveal + lcFlip : déplacement maximal par image ≤ FLIP seul + 0,5 px', `ensemble ${together.toFixed(1)} px, FLIP seul ${alone.toFixed(1)} px`);
} catch (error) { check(false, 'CA-18 lcReveal + lcFlip : le premier ajout doit animer (un FLIP en cours à pousser)', String(error.message).split('\n')[0]); }

// CA-3 : mouvement réduit.
{
  const { page, context } = await open({ n: '8' }, 'reduce');
  const r = await page.evaluate(async () => {
    const list = document.getElementById('list');
    const top = list.getBoundingClientRect().top;
    document.getElementById('reverse').click();
    let animations = 0;
    for (let i = 0; i < 20; i += 1) { await new Promise((resolve) => requestAnimationFrame(resolve)); animations = Math.max(animations, document.getAnimations().filter((a) => a.playState === 'running' || a.pending).length); }
    return { animations, atFinal: [...list.children].every((el, i) => Math.abs(el.getBoundingClientRect().top - (top + i * 36)) <= 0.5) };
  });
  check(r.animations === 0 && r.atFinal, 'CA-3 lcFlip sous mouvement réduit : état final immédiat, aucune animation en cours', JSON.stringify(r));
  await context.close();
}

// CA-4 de 2026-12-mouvement-complements : lc-list-editor (story « Forms/List editor — Interactive »), Alt + flèche haut sur la poignée de la troisième ligne : les lignes déplacées glissent (début à l'ancienne place, fin à la nouvelle, ± 0,5 px) et la ligne déplacée garde le focus.
{
  const context = await browser.newContext({ viewport: { width: 800, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${base}/iframe.html?id=forms-list-editor--interactive&viewMode=story`);
  await page.waitForSelector('lc-list-editor li[data-id="c"]', { timeout: 20000 });
  await page.waitForFunction(() => document.getAnimations().length === 0, null, { timeout: 15000 });
  await page.evaluate(() => { window.__rows = [...document.querySelectorAll('lc-list-editor li[data-id]')]; window.__before = window.__rows.map((r) => r.getBoundingClientRect().top); window.__order = window.__rows.map((r) => r.dataset.id).join(); });
  await page.locator('lc-list-editor li[data-id="c"] button[data-command="handle"]').focus();
  await page.keyboard.press('Alt+ArrowUp');
  const r = await page.evaluate(async () => {
    const order = () => [...document.querySelectorAll('lc-list-editor li[data-id]')].map((x) => x.dataset.id).join();
    for (let i = 0; i < 10 && order() === window.__order; i += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const rows = window.__rows, top = (row) => row.getBoundingClientRect().top;
    const byId = Object.fromEntries(rows.map((row) => [row.dataset.id, row]));
    const anims = rows.flatMap((row) => row.getAnimations());
    const animated = ['b', 'c'].map((id) => byId[id].getAnimations().length); // compté avant cancel() : une animation annulée n'est plus listée
    anims.forEach((a) => { a.pause(); a.currentTime = 0; });
    const start = rows.map((row, i) => Math.abs(top(row) - window.__before[i]));
    anims.forEach((a) => a.finish());
    const finished = rows.map(top);
    anims.forEach((a) => a.cancel());
    const natural = rows.map(top);
    return { order: order(), animated, start, end: finished.map((v, i) => Math.abs(v - natural[i])), moved: Math.abs(natural[2] - window.__before[2]), focusInRow: byId.c.contains(document.activeElement), active: document.activeElement?.outerHTML.slice(0, 80) };
  });
  check(r.order === 'a,c,b,p' && r.moved > 1, 'CA-4 lc-list-editor : la ligne « Troisième » est montée d\'un rang', JSON.stringify({ ordre: r.order, déplacement: r.moved }));
  check(r.animated.every((n) => n > 0) && r.start.every((d) => d <= 0.5), 'CA-4 lc-list-editor : les deux lignes déplacées glissent depuis leur ancienne place (± 0,5 px)', JSON.stringify({ animations: r.animated, écarts: r.start }));
  check(r.end.every((d) => d <= 0.5), 'CA-4 lc-list-editor : fin du glissement exactement à la nouvelle place (± 0,5 px)', JSON.stringify(r.end));
  check(r.focusInRow, 'CA-4 lc-list-editor : la ligne déplacée garde le focus', r.active);
  await context.close();
}

// CA-6 [J1e] (spec 2026-12-corrections-audit-j1e, O3) : trois toasts, on ferme le plus récent ; chacun des deux restants glisse (translation initiale non nulle vers 0).
// CA-17 : en mouvement réduit, aucune animation sur les toasts. Le relevé se fait image par image, de la fermeture à la sortie complète du toast fermé.
for (const reducedMotion of ['no-preference', 'reduce']) {
  const context = await browser.newContext({ viewport: { width: 800, height: 800 }, reducedMotion });
  const page = await context.newPage();
  await page.goto(`${base}/iframe.html?${new URLSearchParams({ id: 'qa-feedback-toast-leave--acceptance', viewMode: 'story' })}`);
  await page.waitForSelector('#qa-show-3', { timeout: 20000 });
  await page.click('#qa-show-3');
  await page.waitForFunction(() => document.querySelectorAll('.lc-toast').length === 3, null, { timeout: 5000 });
  await page.waitForFunction(() => !document.getAnimations().some((a) => Number.isFinite(a.effect?.getComputedTiming().endTime) && (a.playState === 'running' || a.pending)), null, { timeout: 5000 });
  const seen = await page.evaluate(async () => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const toast = (n) => [...document.querySelectorAll('.lc-toast')].find((t) => t.textContent.includes(`Toast ${n}`));
    const numbers = (v) => (String(v ?? '').match(/-?\d*\.?\d+/g) ?? []).map(Number);
    const out = { 1: { anims: 0, slides: false }, 2: { anims: 0, slides: false }, gone: false };
    document.getElementById('qa-dismiss-newest').click();
    for (let i = 0, extra = 0; i < 400 && extra < 3; i += 1) {
      for (const n of [1, 2]) {
        for (const a of toast(n)?.getAnimations() ?? []) {
          out[n].anims += 1;
          const kf = a.effect.getKeyframes(), key = (k) => k.translate ?? k.transform;
          if (numbers(key(kf[0])).some((x) => x !== 0) && numbers(key(kf.at(-1))).every((x) => x === 0)) out[n].slides = true;
        }
      }
      if (!toast(3)) { out.gone = true; extra += 1; }
      await frame();
    }
    return out;
  });
  if (reducedMotion === 'reduce') check(seen[1].anims === 0 && seen[2].anims === 0, 'CA-17 [J1e] toasts en mouvement réduit : aucune animation sur les toasts restants (CA-6)', JSON.stringify(seen));
  else {
    check(seen.gone, 'CA-6 [J1e] le toast fermé finit par sortir du DOM', JSON.stringify(seen));
    check(seen[1].slides && seen[2].slides, 'CA-6 [J1e] chacun des deux toasts restants porte une animation de translation initiale non nulle vers 0', JSON.stringify(seen));
  }
  await context.close();
}

await browser.close();
server?.close();
process.exit(failures > 0 ? 1 : 0);
