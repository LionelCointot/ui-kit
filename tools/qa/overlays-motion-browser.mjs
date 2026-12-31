// Acceptation navigateur de la tâche T9a de docs/specs/2026-12-mouvement-v2.md (Chromium, Storybook statique dist/storybook ; STORYBOOK_DIR pour une autre construction).
//   node tools/qa/overlays-motion-browser.mjs      CA-23 (présentation en lc-sheet à 767 / 768 px, origine du dialogue souris et clavier)
// Story : QA/Overlays/Motion v2 (`qa-overlays-motion-v2--overlays`). Les valeurs attendues viennent de la spec (§5.4.1), pas du code.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './launch.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = await new Promise((ok) => { const s = createServer(async (rq, rs) => { try { const f = path.join(dir, path.normalize(decodeURIComponent(new URL(rq.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '')); const body = await readFile(f); rs.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' }).end(body); } catch { rs.writeHead(404).end(); } }); s.listen(0, '127.0.0.1', () => ok(s)); });
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await launch();
let failures = 0;
const check = (name, ok, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${name}${ok ? '' : ` : ${detail}`}`); };
const near = (a, b, eps = 0.5) => Math.abs(a - b) <= eps;
const STORY = 'qa-overlays-motion-v2--overlays';

async function open(width, reducedMotion = 'no-preference') {
  const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/iframe.html?id=${STORY}&viewMode=story`);
  await page.waitForSelector('#qa-open-dialog', { timeout: 20000 });
  return { context, page, errors };
}
const results = (page) => page.evaluate(() => (window.__qa?.results ?? []).map((r) => r.slice()));

// CA-23 : présentation. À 767 px le contenu est dans un `lc-sheet` ouvert ; à 768 px, aucun `lc-sheet` (carte ou panneau latéral).
for (const width of [767, 768]) {
  const sheet = width === 767;
  for (const [kind, button, ok, role] of [['dialog', '#qa-open-dialog', '#qa-dialog-ok', 'dialog'], ['drawer', '#qa-open-drawer', '#qa-drawer-ok', 'dialog'], ['confirm', '#qa-open-confirm', null, 'alertdialog']]) {
    const { context, page, errors } = await open(width);
    await page.click(button);
    await page.waitForSelector(`[role="${role}"]`, { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(800);
    const got = await page.evaluate((s) => ({ sheets: document.querySelectorAll('lc-sheet').length, openSheet: document.querySelectorAll('lc-sheet dialog[open]').length, inSheet: s.ok ? !!document.querySelector(`lc-sheet dialog[open] ${s.ok}`) : null, alert: !!document.querySelector('lc-sheet [role="alertdialog"], lc-sheet[role="alertdialog"]'), anyAlert: !!document.querySelector('[role="alertdialog"]') }), { ok });
    if (sheet) check(`CA-23 ${width} px ${kind} : présenté dans un lc-sheet ouvert`, got.openSheet === 1 && (ok ? got.inSheet : true) && (role === 'alertdialog' ? got.alert : true), JSON.stringify(got));
    else check(`CA-23 ${width} px ${kind} : pas de lc-sheet (carte ou panneau latéral)`, got.sheets === 0 && (role === 'alertdialog' ? got.anyAlert : true), JSON.stringify(got));
    // La feuille rend la valeur à la fermeture (aucune donnée perdue) ; Échap ferme aussi.
    if (ok) {
      await page.click(ok);
      await page.waitForFunction(() => (window.__qa?.results.length ?? 0) > 0, null, { timeout: 4000 }).catch(() => {});
      check(`CA-23 ${width} px ${kind} : closed émis avec la valeur`, (await results(page))[0]?.[1] === `valeur-${kind === 'drawer' ? 'tiroir' : 'dialogue'}`, JSON.stringify(await results(page)));
    } else {
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => (window.__qa?.results.length ?? 0) > 0, null, { timeout: 4000 }).catch(() => {});
      check(`CA-23 ${width} px ${kind} : Échap résout la confirmation à false`, (await results(page))[0]?.[1] === false, JSON.stringify(await results(page)));
    }
    check(`CA-23 ${width} px ${kind} : sans erreur de page`, errors.length === 0, errors.join(' ; '));
    await context.close();
  }
}

// Code exécuté dans la page : relève, à la première image où elle apparaît, l'animation d'échelle du dialogue (cible dans la surcouche, hors fond), la met à sa fin et lit son origine.
const WATCH = () => {
  const w = (window.__origin = { rec: null });
  const loop = () => {
    for (const a of document.getAnimations()) {
      const t = a.effect?.target;
      if (w.rec || !t?.closest?.('.cdk-overlay-container') || t.classList.contains('cdk-overlay-backdrop')) continue;
      const end = a.effect.getComputedTiming().endTime;
      if (!Number.isFinite(end)) continue;
      a.pause(); a.currentTime = 0;
      const r0 = t.getBoundingClientRect();
      a.currentTime = end;
      const r1 = t.getBoundingClientRect();
      if (Math.abs(r0.width - r1.width) < 1) continue; // pas l'animation d'échelle
      const cs = getComputedStyle(t);
      const [ox, oy] = cs.transformOrigin.split(' ').map(parseFloat);
      w.rec = { ox, oy, left: r1.left, top: r1.top, d: a.effect.getComputedTiming().duration, scale0: r0.width / r1.width };
      document.getAnimations().forEach((x) => { try { x.finish(); } catch { /* boucle infinie */ } });
    }
    requestAnimationFrame(loop);
  };
  loop();
};

// CA-23 : origine de transformation = centre de l'élément déclencheur (souris, clavier), mesuré à 1280 px ; deux déclencheurs éloignés l'un de l'autre.
for (const [way, button] of [['souris', '#qa-open-dialog'], ['clavier', '#qa-open-dialog-b']]) {
  const { context, page, errors } = await open(1280);
  const r = await page.locator(button).boundingBox();
  await page.evaluate(WATCH);
  if (way === 'souris') await page.click(button);
  else { await page.focus(button); await page.keyboard.press('Enter'); }
  const rec = await page.waitForFunction(() => window.__origin.rec, null, { timeout: 5000 }).then((h) => h.jsonValue()).catch(() => null);
  const cx = r.x + r.width / 2 - (rec?.left ?? 0), cy = r.y + r.height / 2 - (rec?.top ?? 0);
  check(`CA-23 ${way} : origine de transformation = centre du déclencheur`, rec !== null && near(rec.ox, cx, 1) && near(rec.oy, cy, 1), `origine=${rec?.ox},${rec?.oy} attendu ${cx},${cy} (animation d'échelle ${rec ? 'trouvée' : 'absente'})`);
  check(`CA-23 ${way} : échelle de départ 0,86 en 500 ms`, rec !== null && near(rec.scale0, 0.86, 0.005) && near(rec.d, 500), `échelle=${rec?.scale0} durée=${rec?.d}`);
  check(`CA-23 ${way} : sans erreur de page`, errors.length === 0, errors.join(' ; '));
  await context.close();
}

// La cascade du contenu du tiroir (CA-20, §5.4.1) est comparée à la démo d25 par `motion-fidelity.mjs`.

// Spec 2026-12-corrections-audit-j1e, O2 et O3. Le « [J1e] » distingue ces critères de ceux des specs précédentes qui portent le même numéro.
/** CA-4 [J1e] : entrée mise en pause à mi-course, Échap, puis la sortie part de la valeur affichée (opacité du dialogue, décalage du tiroir). Code exécuté dans la page. */
const LEAVE_FROM_SHOWN = async ({ okId }) => {
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const overlay = () => document.getAnimations().filter((a) => a.effect?.target?.closest?.('.cdk-overlay-container') && Number.isFinite(a.effect.getComputedTiming().endTime));
  const ok = () => document.getElementById(okId);
  const opacityOf = (el) => { let o = 1; for (let n = el; n && !n.classList?.contains('cdk-overlay-container'); n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity); return o; };
  const shows = () => overlay().some((a) => a.effect.target.contains(ok() ?? document.body) && a.effect.getKeyframes().some((k) => k.opacity !== undefined || k.translate !== undefined || k.transform !== undefined));
  for (let i = 0; i < 120 && !(ok() && shows()); i += 1) await frame();
  const entering = overlay();
  if (!ok() || entering.length === 0) return { error: 'aucune animation d\'entrée' };
  const at = (fraction) => entering.forEach((a) => { a.pause(); a.currentTime = a.effect.getComputedTiming().endTime * fraction; });
  at(1);
  const rest = ok().getBoundingClientRect().left;
  // « Mi-course » : le premier instant où le panneau est visiblement entre deux états (la courbe d'entrée est rapide au début, la moitié du temps est déjà presque fini).
  let fraction = 0.5;
  if (okId === 'qa-dialog-ok') for (fraction = 0.02; fraction < 0.5; fraction += 0.02) { at(fraction); if (opacityOf(ok()) <= 0.7) break; }
  at(fraction);
  const mid = { opacity: opacityOf(ok()), left: ok().getBoundingClientRect().left };
  ok().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  const immediate = { opacity: opacityOf(ok()), left: ok().getBoundingClientRect().left };
  let started = null;
  for (let i = 0; i < 60 && !started; i += 1) {
    const fresh = overlay().filter((a) => !entering.includes(a));
    if (fresh.length) { fresh.forEach((a) => { a.pause(); a.currentTime = 0; }); started = { opacity: opacityOf(ok()), left: ok().getBoundingClientRect().left }; } else await frame();
  }
  return { rest, mid, immediate, started };
};
for (const [kind, button, okId] of [['dialogue', '#qa-open-dialog', 'qa-dialog-ok'], ['tiroir', '#qa-open-drawer', 'qa-drawer-ok']]) {
  const { context, page } = await open(1280);
  const run = page.evaluate(LEAVE_FROM_SHOWN, { okId });
  await page.click(button);
  const r = await run;
  if (r.error) check(`CA-4 [J1e] ${kind} : sortie depuis l'état affiché`, false, r.error);
  else {
    const d = Math.abs(r.mid.left - r.rest);
    const shownDrop = (v) => Math.abs(v.left - r.rest);
    if (kind === 'dialogue') {
      check('CA-4 [J1e] dialogue : l\'entrée est à mi-course quand on la met en pause (opacité entre 0 et 1)', r.mid.opacity > 0.02 && r.mid.opacity < 0.9, `o = ${r.mid.opacity}`);
      check('CA-4 [J1e] dialogue : à Échap, l\'opacité calculée est inférieure ou égale à o', r.immediate.opacity <= r.mid.opacity + 0.005, `o = ${r.mid.opacity}, après Échap = ${r.immediate.opacity}`);
      check('CA-4 [J1e] dialogue : la sortie démarre à une opacité inférieure ou égale à o', r.started !== null && r.started.opacity <= r.mid.opacity + 0.005, `o = ${r.mid.opacity}, début de la sortie = ${r.started?.opacity}`);
    } else {
      check('CA-4 [J1e] tiroir : l\'entrée est à mi-course quand on la met en pause (décalage non nul)', d > 1, `d = ${d}`);
      check('CA-4 [J1e] tiroir : à Échap, le décalage calculé reste supérieur ou égal à d', shownDrop(r.immediate) >= d - 0.5, `d = ${d}, après Échap = ${shownDrop(r.immediate)}`);
      check('CA-4 [J1e] tiroir : la sortie démarre à un décalage supérieur ou égal à d', r.started !== null && shownDrop(r.started) >= d - 0.5, `d = ${d}, début de la sortie = ${r.started && shownDrop(r.started)}`);
    }
  }
  await context.close();
}
// CA-17 : mouvement réduit, aucune animation sur le dialogue et le tiroir, ouverture comme fermeture.
for (const [kind, button, okId] of [['dialogue', '#qa-open-dialog', 'qa-dialog-ok'], ['tiroir', '#qa-open-drawer', 'qa-drawer-ok']]) {
  const { context, page } = await open(1280, 'reduce');
  await page.evaluate(() => { window.__max = 0; const loop = () => { window.__max = Math.max(window.__max, document.getAnimations().filter((a) => a.effect?.target?.closest?.('.cdk-overlay-container') && a.effect.getKeyframes().some((k) => ['translate', 'transform', 'scale', 'rotate'].some((p) => k[p] !== undefined))).length); requestAnimationFrame(loop); }; loop(); });
  await page.click(button);
  await page.waitForSelector(`#${okId}`, { timeout: 5000 });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (window.__qa?.results.length ?? 0) > 0, null, { timeout: 5000 });
  check(`CA-17 [J1e] ${kind} en mouvement réduit : aucune animation de déplacement à l'ouverture ni à la fermeture (CA-4)`, await page.evaluate(() => window.__max) === 0, `${await page.evaluate(() => window.__max)} animation(s) de déplacement en même temps`);
  await context.close();
}

// CA-5 [J1e] : le toast qui sort ne reçoit plus de clic ; mouvement réduit : rien ne s'anime et le toast retiré n'est pas touchable.
const TOAST = 'qa-feedback-toast-leave--acceptance';
for (const reducedMotion of ['no-preference', 'reduce']) {
  const mode = reducedMotion === 'reduce' ? ' en mouvement réduit' : '';
  const context = await browser.newContext({ viewport: { width: 800, height: 800 }, reducedMotion });
  const page = await context.newPage();
  await page.goto(`${base}/iframe.html?id=${TOAST}&viewMode=story`);
  await page.waitForSelector('#qa-show-3', { timeout: 20000 });
  await page.click('#qa-show-3');
  await page.waitForFunction(() => document.querySelectorAll('.lc-toast').length === 3, null, { timeout: 5000 });
  await page.waitForFunction(() => !document.getAnimations().some((a) => Number.isFinite(a.effect?.getComputedTiming().endTime) && (a.playState === 'running' || a.pending)), null, { timeout: 5000 });
  const r = await page.evaluate(async () => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const leaving = () => [...document.querySelectorAll('.lc-toast')].find((t) => t.textContent.includes('Toast 3'));
    document.getElementById('qa-dismiss-newest').click();
    let anims = 0, el = null;
    for (let i = 0; i < 60; i += 1) {
      el = leaving();
      anims = Math.max(anims, document.getAnimations().filter((a) => a.effect?.target?.closest?.('.lc-toast') && a.effect.getKeyframes().some((k) => ['translate', 'transform', 'scale', 'rotate'].some((p) => k[p] !== undefined))).length);
      if (!el || el.getAnimations().length) break;
      await frame();
    }
    if (!el) return { gone: true, anims };
    el.getAnimations().forEach((a) => { a.pause(); a.currentTime = a.effect.getComputedTiming().endTime / 2; });
    const box = el.getBoundingClientRect();
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return { gone: false, anims, hitsLeaving: !!hit && (hit === el || el.contains(hit)) };
  });
  if (reducedMotion === 'reduce') check(`CA-17 [J1e] toast${mode} : aucune animation de déplacement, le toast retiré n'est pas touchable (CA-5)`, r.anims === 0 && (r.gone || !r.hitsLeaving), JSON.stringify(r));
  else {
    check('CA-5 [J1e] toast : la sortie est animée (le toast reste à l\'écran pendant sa sortie)', !r.gone, JSON.stringify(r));
    check('CA-5 [J1e] toast : au centre du toast sortant, elementFromPoint ne rend ni lui ni l\'un de ses descendants', !r.gone && !r.hitsLeaving, JSON.stringify(r));
  }
  await context.close();
}

// CA-3 (2026-12-duree-des-toasts-et-retour-de-page) : au clavier, un toast à action dépasse sa durée (600 ms), « Annuler » s'atteint par Tab et s'exécute.
{
  const context = await browser.newContext({ viewport: { width: 800, height: 800 } });
  const page = await context.newPage();
  await page.goto(`${base}/iframe.html?id=${TOAST}&viewMode=story`);
  await page.locator('#qa-show-action').focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('.lc-toast__action', { timeout: 5000 });
  await page.waitForTimeout(1800);
  const onAction = () => page.evaluate(() => !!document.activeElement?.matches('.lc-toast__action'));
  for (let i = 0; i < 6 && !(await onAction()); i += 1) await page.keyboard.press('Tab');
  const reached = await onAction();
  if (reached) await page.keyboard.press('Enter');
  // Le rendu suit la touche d'une image ou plus sur une machine chargée ; le texte reste exigé juste après.
  await page.waitForFunction(() => document.querySelector('#qa-undone')?.textContent === 'annulé', null, { timeout: 5000 }).catch(() => {});
  const undone = await page.locator('#qa-undone').textContent();
  check('CA-3 toast au clavier : encore là après sa durée, « Annuler » atteint par Tab et exécuté', reached && undone === 'annulé', JSON.stringify({ reached, undone }));
  await context.close();
}

// K-05 : au doigt, l'action et la croix du toast font au moins 44 px ; à la souris, 36 px ; le toast ne grandit pas.
{
  const sizes = {};
  for (const [kind, options] of [['souris', {}], ['doigt', { hasTouch: true, isMobile: true }]]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 800 }, ...options });
    const page = await context.newPage();
    await page.goto(`${base}/iframe.html?id=${TOAST}&viewMode=story`);
    await page.click('#qa-show-action');
    await page.waitForSelector('.lc-toast__action', { timeout: 5000 });
    sizes[kind] = await page.evaluate(() => {
      const size = (s) => { const e = document.querySelector(s); return [e.offsetWidth, e.offsetHeight]; };
      return { coarse: matchMedia('(pointer: coarse)').matches, action: size('.lc-toast__action'), close: size('.lc-toast__close'), toast: size('.lc-toast')[1] };
    });
    await context.close();
  }
  const { souris, doigt } = sizes;
  check('K-05 précondition : pointeur fin à la souris, grossier au doigt', !souris.coarse && doigt.coarse, JSON.stringify(sizes));
  check('K-05 toast à la souris : action de 36 px de haut, croix de 36 × 36 px', souris.action[1] === 36 && souris.close.join() === '36,36', JSON.stringify(souris));
  check('K-05 toast au doigt : action et croix de 44 × 44 px au moins', doigt.action[0] >= 44 && doigt.action[1] >= 44 && doigt.close[0] >= 44 && doigt.close[1] >= 44, JSON.stringify(doigt));
  check('K-05 toast au doigt : pas plus haut qu\'à la souris', doigt.toast === souris.toast, JSON.stringify(sizes));
}

await browser.close();
server.close();
console.log(failures ? `${failures} échec(s)` : 'tout est vert');
process.exit(failures > 0 ? 1 : 0);
