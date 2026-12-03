// Acceptation navigateur de docs/specs/2026-12-erreur-de-formulaire.md (Chromium, Storybook statique dist/storybook ; STORYBOOK_DIR pour une autre construction).
//   node tools/qa/form-errors-browser.mjs
//   CA-1 (secousse : translateX, durée et distance des jetons, mouvement réduit) · CA-2 (rejeu) · CA-4 (formulaire valide) · CA-5 (carte puis ligne de tableau repliées) · CA-7 (défilement après l'ouverture)
//   CA-8 (blur) · CA-14 (deux envois d'affilée) ; CA-3 : message-composer-browser.mjs (CA-C8, jeton lu sur --lc-shake-*) ; CA-15 et CA-16 : statique, form-errors.static.test.mjs.
// Harnais : story QA/Forms/Form errors (id qa-forms-form-errors--acceptance, packages/angular/forms/src/stories/form-errors.acceptance.qa.stories.ts) ; sa disposition et `window.__qa` sont décrits dans son en-tête.
// Valeurs attendues : jetons --lc-shake-duration et --lc-shake-distance lus dans le navigateur par un élément témoin, jamais recopiés.
// Écrit AVANT le code (T0) : rouge attendu tant que lcShake et LcFormErrorsDirective manquent. Code de sortie 1 au moindre échec. Limite : Chromium seul.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';
import { launch } from './launch.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook');
const server = await staticServer(dir, { base: null });
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (name, ok, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${name}${ok ? '' : ` : ${detail}`}`); };
const near = (a, b, eps = 1) => Math.abs(a - b) <= eps;
const sec = async (label, fn) => { try { await fn(); } catch (e) { check(`${label} : exception`, false, String(e.message).split('\n')[0]); } };

const HARNESS = 'qa-forms-form-errors--acceptance';

async function open(opts) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage(); page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(`${base}/iframe.html?id=${HARNESS}&viewMode=story`);
  await page.waitForSelector('lc-card#card lc-form-field#ff-name', { state: 'attached', timeout: 15000 });
  await calm(page, 100);
  return { page, ctx };
}
const MOBILE = { viewport: { width: 390, height: 800 } };

// ---------- CA-1 : lc-shake et lcShake ----------
await sec('CA-1', async () => {
  const { page, ctx } = await open({ viewport: { width: 1280, height: 800 } });
  const tok = await page.evaluate(() => { const p = document.createElement('div'); p.style.cssText = 'position:absolute;transition-duration:var(--lc-shake-duration);inline-size:var(--lc-shake-distance)'; document.body.append(p); const s = getComputedStyle(p); const r = { ms: parseFloat(s.transitionDuration) * 1000, px: parseFloat(s.width) }; p.remove(); return r; });
  check('CA-1 précondition : jetons --lc-shake-duration et --lc-shake-distance définis', tok.ms > 0 && tok.px > 0, JSON.stringify(tok));
  const r = await page.evaluate(async () => {
    const el = document.querySelector('#probe'); window.__qa.shake(el); await new Promise((f) => requestAnimationFrame(f));
    const a = el.getAnimations(); const t = a[0]?.effect.getComputedTiming().duration; let max = 0; let other = 0;
    if (a[0]) { for (let ms = 0; ms <= t; ms += t / 40) { a[0].pause(); a[0].currentTime = ms; const m = new DOMMatrix(getComputedStyle(el).transform); max = Math.max(max, Math.abs(m.m41)); other = Math.max(other, Math.abs(m.m42), Math.abs(m.m43), Math.abs(m.m11 - 1), Math.abs(m.m22 - 1)); } a[0].play(); }
    return { n: a.length, t, max, other, cls: el.classList.contains('lc-shake') };
  });
  check('CA-1 secousse : une animation, durée = --lc-shake-duration, amplitude = --lc-shake-distance, translateX seulement', r.n === 1 && near(r.t, tok.ms, 0.5) && near(r.max, tok.px, 0.6) && r.other < 0.001, JSON.stringify({ r, tok }));
  check('CA-1 la classe lc-shake est posée pendant la secousse', r.cls);
  await calm(page, 100);
  check('CA-1 la classe est retirée à la fin de l\'animation', await page.evaluate(() => !document.querySelector('#probe').classList.contains('lc-shake')));
  await ctx.close();
  const red = await open({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const q = await red.page.evaluate(async () => {
    const el = document.querySelector('#probe'); el.classList.add('lc-shake'); const name = getComputedStyle(el).animationName; el.classList.remove('lc-shake');
    window.__qa.shake(el); await new Promise((f) => requestAnimationFrame(f));
    return { name, cls: el.classList.contains('lc-shake'), n: el.getAnimations().length };
  });
  check('CA-1 mouvement réduit : animation-name vaut none', q.name === 'none', q.name);
  check('CA-1 mouvement réduit : lcShake ne laisse ni classe ni animation', !q.cls && q.n === 0, JSON.stringify(q));
  check('CA-1 aucune erreur de page', page.errors.length === 0 && red.page.errors.length === 0, [...page.errors, ...red.page.errors].join(" | "));
  await red.ctx.close();
});

// ---------- CA-2 : rejeu ----------
await sec('CA-2', async () => {
  const { page, ctx } = await open({ viewport: { width: 1280, height: 800 } });
  const n = await page.evaluate(async () => { const q = window.__qa; q.shaken.length = 0; const el = document.querySelector('#probe'); q.shake(el); await new Promise((f) => setTimeout(f, 60)); q.shake(el); await new Promise((f) => setTimeout(f, 400)); return q.shaken.length; });
  check('CA-2 lcShake appelé deux fois de suite (le second pendant la première secousse) : deux animationstart', n === 2, String(n));
  await ctx.close();
});

// ---------- CA-4 : formulaire valide ----------
await sec('CA-4', async () => {
  const { page, ctx } = await open(MOBILE);
  await page.evaluate(() => window.__qa.fill());
  await page.locator('#submit').focus();
  await page.locator('#submit').click();
  await calm(page, 300);
  const s = await page.evaluate(() => ({ y: scrollY, active: document.activeElement?.id, ...window.__qa, shaken: window.__qa.shaken.length, expanded: window.__qa.expanded(), collapsed: window.__qa.collapsed() }));
  check('CA-4 formulaire valide : l\'action est appelée une fois', s.submits === 1, String(s.submits));
  check('CA-4 aucune ouverture (carte et lignes repliées comme au départ)', !s.expanded && s.collapsed.length === 3, JSON.stringify(s.collapsed));
  check('CA-4 aucun défilement, aucune secousse, le focus ne bouge pas', s.y === 0 && s.scrolls === 0 && s.shaken === 0 && s.active === 'submit', JSON.stringify({ y: s.y, scrolls: s.scrolls, shaken: s.shaken, active: s.active }));
  await ctx.close();
});

// ---------- CA-5 et CA-7 : carte puis ligne repliées, défilement ----------
await sec('CA-5/CA-7', async () => {
  const { page, ctx } = await open(MOBILE);
  const before = await page.evaluate(() => ({ y: scrollY, top: document.querySelector('#card').getBoundingClientRect().top, vh: innerHeight, expanded: window.__qa.expanded(), collapsed: window.__qa.collapsed() }));
  check('CA-7 précondition : carte repliée, hors de la vue avant l\'envoi', before.y === 0 && before.top > before.vh && !before.expanded && before.collapsed.length === 3, JSON.stringify(before));
  await page.evaluate(() => { window.__runningAtScroll = []; const o = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (...a) { window.__runningAtScroll.push(document.getAnimations().filter((x) => (x.playState === 'running' || x.pending) && Number.isFinite(x.effect?.getComputedTiming().endTime)).length); return o.apply(this, a); }; });
  await page.locator('#submit').click();
  await calm(page, 400);
  const after = await page.evaluate(() => { const i = document.querySelector('#ff-name input'); const r = i.getBoundingClientRect(); return { expanded: window.__qa.expanded(), collapsed: window.__qa.collapsed(), active: document.activeElement === i, centre: r.top + r.height / 2, vh: innerHeight, shaken: [...window.__qa.shaken], scrolls: window.__qa.scrolls, running: window.__runningAtScroll }; });
  check('CA-5 la carte repliée s\'ouvre (expanded vrai côté application)', after.expanded, JSON.stringify(after));
  check('CA-5 la ligne de tableau en erreur (r2) s\'ouvre, les lignes valides restent repliées', JSON.stringify([...after.collapsed].sort()) === '["r1","r3"]', JSON.stringify(after.collapsed));
  check('CA-5 document.activeElement est le premier champ en erreur (Nom)', after.active);
  check('CA-5 seul le lc-form-field du premier champ est secoué', JSON.stringify(after.shaken) === '["ff-name"]', JSON.stringify(after.shaken));
  check('CA-7 le premier champ en erreur est centré dans la vue (± 4 px) une fois les animations finies', near(after.centre, after.vh / 2, 4), `${after.centre} / ${after.vh / 2}`);
  check('CA-7 le défilement a lieu après la fin de l\'animation d\'ouverture (aucune animation finie en cours à l\'appel de scrollIntoView)', after.scrolls === 1 && after.running.every((n) => n === 0), JSON.stringify({ scrolls: after.scrolls, running: after.running }));
  await page.waitForTimeout(300);
  const later = await page.evaluate(() => { const r = document.querySelector('#ff-name input').getBoundingClientRect(); return r.top + r.height / 2; });
  check('CA-7 la position ne bouge plus ensuite (position finale)', near(later, after.centre, 1), `${later} / ${after.centre}`);
  check('CA-5 aucune erreur de page', page.errors.length === 0, page.errors.join(' | '));
  await ctx.close();
});

// ---------- CA-5 : tableau large (rien à ouvrir), mouvement réduit ----------
await sec('CA-5 large', async () => {
  const { page, ctx } = await open({ viewport: { width: 1280, height: 800 } });
  await page.locator('#submit').click();
  await calm(page, 400);
  const s = await page.evaluate(() => ({ collapsed: window.__qa.collapsed(), expanded: window.__qa.expanded(), active: document.activeElement?.closest('lc-form-field')?.id }));
  check('CA-5 en tableau large : collapsedRows n\'est pas modifié, la carte du kit s\'ouvre et reçoit le focus', s.collapsed.length === 3 && s.expanded && s.active === 'ff-name', JSON.stringify(s));
  await ctx.close();
});
await sec('CA-1 réduit', async () => {
  const { page, ctx } = await open({ ...MOBILE, reducedMotion: 'reduce' });
  await page.locator('#submit').click();
  await calm(page, 400);
  const s = await page.evaluate(() => { const i = document.querySelector('#ff-name input'); return { shaken: window.__qa.shaken.length, active: document.activeElement === i, described: !!i.getAttribute('aria-describedby'), cls: document.querySelector('#ff-name').classList.contains('lc-shake') }; });
  check('CA-1 mouvement réduit à l\'envoi : aucune secousse, le focus est sur le champ, relié à son message par aria-describedby', s.shaken === 0 && !s.cls && s.active && s.described, JSON.stringify(s));
  await ctx.close();
});

// ---------- CA-8 : blur ----------
await sec('CA-8', async () => {
  const { page, ctx } = await open(MOBILE);
  await page.locator('#card lc-card-header button').click();
  await calm(page, 300);
  await page.locator('#ff-name input').focus();
  await page.locator('#probe').click();
  await calm(page, 300);
  const s = await page.evaluate(() => ({ invalid: document.querySelector('#ff-name input').getAttribute('aria-invalid'), shaken: window.__qa.shaken.length, scrolls: window.__qa.scrolls, collapsed: window.__qa.collapsed().length }));
  check('CA-8 précondition : le champ quitté est invalide et touché (aria-invalid)', s.invalid === 'true', JSON.stringify(s));
  check('CA-8 quitter un champ invalide : ni secousse, ni défilement, ni ouverture de ligne', s.shaken === 0 && s.scrolls === 0 && s.collapsed === 3, JSON.stringify(s));
  await ctx.close();
});

// ---------- CA-14 : deux envois d'affilée ----------
await sec('CA-14', async () => {
  const { page, ctx } = await open(MOBILE);
  await page.evaluate(() => { const b = document.querySelector('#submit'); b.click(); b.click(); });
  await calm(page, 500);
  const s = await page.evaluate(() => ({ scrolls: window.__qa.scrolls, shaken: window.__qa.shaken.length }));
  check('CA-14 deux envois d\'affilée : un seul défilement et une seule secousse', s.scrolls === 1 && s.shaken === 1, JSON.stringify(s));
  await ctx.close();
});

await browser.close();
server.close?.();
process.exit(failures > 0 ? 1 : 0);
