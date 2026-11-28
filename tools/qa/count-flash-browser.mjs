// lcCountUp et lcFlash en navigateur réel, temps contrôlé (spec 2026-12-tests-mouvement, T3 : horloge simulée `page.clock` pour le rAF, sonde WAAPI pour le flash ; spec 2026-12-mouvement-v2, T5) : CA-3, CA-14, CA-15, CA-38 (stories Animation).
// Les valeurs attendues viennent de la spec (§5.2, §5.3) : textes calculés par Intl (fr-FR, EUR), durées et couleurs lues dans les tokens, jamais recopiées de la sortie du code.
//   node tools/qa/count-flash-browser.mjs        Storybook statique (STORYBOOK_DIR ou dist/storybook)
// Stories (packages/angular/src/lib/motion/stories/count-flash.acceptance.qa.stories.ts, titre QA/Motion/Count flash acceptance) :
//   count : `#show` / `#hide` (zone `#zone`), `#to-1850` (1200 → 1850) ; `#cu` (number, porte `data-sample`, dans `#live[aria-live=polite]`), `#cu-int`, `#cu-pct` (12), `#cu-money`, `#cu-fn` (« #<valeur> »)
//   flash : `#show`, `#bump` (+1), `#same` (même valeur) ; `#fl` (72) dans `#wrap` (couleur rgb(10, 20, 30))
// Contrat pour le développeur (choix où la spec ne tranche pas) :
//   - `lcFlash` : l'hôte porte la classe `lc-flash` tant que la directive est posée (sélecteur de la liste blanche de CA-5) ; l'animation (CSS ou WAAPI) porte sur l'hôte, `color` seulement,
//     de `--lc-sys-color-primary` vers la couleur héritée, durée `--lc-flash-duration`, courbe `--lc-flash-easing` ; un nouveau changement pendant un flash le relance (jamais deux animations en même temps).
//   - `lcCountUp` : durée `--lc-count-up-duration` (1200 ms), courbe `--lc-sys-easing-out` ; aucune région `aria-live`, aucun attribut ARIA ajouté.
//   - stories Animation : `layout-count-up--animation` (élément `[data-sample]` au repos sur sa valeur finale, bouton « Rejouer » qui recompte) et `layout-flash--animation` (« Rejouer » change la valeur).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';
import { installProbe, probe, still } from './motion-probe.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const storybookDir = process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook');
const story = (name) => `qa-motion-count-flash-acceptance--${name}`;

const server = await staticServer(storybookDir);
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const near = (a, b, tol = 0.5) => Math.abs(a - b) <= tol;
const section = async (name, fn) => { try { await fn(); } catch (error) { check(false, `${name} : le bloc a levé`, String(error.message).split('\n')[0]); } };

const INIT = () => {
  // Suivi de requestAnimationFrame / cancelAnimationFrame (CA-14 : annulation à la destruction) ; posé après l'horloge simulée, il enveloppe donc ses images simulées.
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
  const pending = new Set(); const cancelled = [];
  window.requestAnimationFrame = (cb) => { const id = raf((t) => { pending.delete(id); cb(t); }); pending.add(id); return id; };
  window.cancelAnimationFrame = (id) => { if (pending.delete(id)) cancelled.push(id); caf(id); };
  window.__raf = { pending, cancelled };
  const ms = (name) => { const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); if (!/^-?[\d.]+m?s$/.test(v)) throw new Error(`durée illisible : ${name}="${v}"`); return v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000; };
  const flat = (s) => { const n = s.match(/-?\d*\.?\d+/g); return n ? n.map(Number).join(',') : s.trim(); };
  const color = (value) => { const p = document.createElement('span'); p.style.color = value; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; };
  const live = () => [...document.querySelectorAll('[aria-live],[role=status],[role=alert],[role=log],[aria-atomic],[aria-busy]')].map((e) => `${e.tagName}#${e.id}:${[...e.attributes].map((a) => `${a.name}=${a.value}`).sort().join(',')}`);
  window.__qa = { ms, flat, color, live };
};

/** Page neuve à horloge simulée (`page.clock`, posée avant la page : ses images et ses minuteries sont simulées) ; `probe` : enregistreur de la sonde WAAPI posé aussi. */
async function open(id, { reduced = false, width = 1280, wait = '#storybook-root > *', probe = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await context.newPage();
  await page.clock.install();
  await context.addInitScript(INIT);
  if (probe) await installProbe(page);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`);
  await page.waitForSelector(wait, { timeout: 20000 });
  return { page, context, errors };
}
/** Horloge arrêtée : plus rien n'avance que par `runFor`. Elle court en temps réel jusqu'ici : si la machine est lente entre la lecture de l'heure et l'arrêt, l'heure visée est déjà passée, on relit avec une marge plus large. */
const freeze = async (page) => {
  for (const margin of [200, 1000, 5000]) {
    try { return await page.clock.pauseAt((await page.evaluate(() => Date.now())) + margin); } catch (error) { if (!/fast-forward to the past/.test(error.message)) throw error; }
  }
  throw new Error('horloge simulée : arrêt impossible');
};
const click = (page, id) => page.evaluate((b) => document.getElementById(b).click(), id);
const STEP = 16; // une image simulée
const texts = (page, selectors) => page.evaluate((s) => s.map((q) => document.querySelector(q)?.textContent ?? null), selectors);
/** Clique `button` (horloge arrêtée) puis avance l'horloge image par image pendant `duration` ms simulées ; relève le texte de chaque sélecteur (null : absent) ; `t` est le temps simulé depuis le clic. */
async function sample(page, button, selectors, duration) {
  if (button) await click(page, button);
  const out = [];
  for (let t = 0; t <= duration; t += STEP) { out.push({ t, texts: await texts(page, selectors) }); await page.clock.runFor(STEP); }
  return out;
}

/** Textes attendus, calculés par Intl (fr-FR, EUR) : « number » = 2 décimales, « integer » = 0, comme `lc-data-table` ; « percent » : 12 → « 12,00 % ». */
const EXPECTED = (page, value) => page.evaluate((v) => {
  const f = (o) => new Intl.NumberFormat('fr-FR', o).format(v);
  return { number: f({ minimumFractionDigits: 2, maximumFractionDigits: 2 }), integer: f({ minimumFractionDigits: 0, maximumFractionDigits: 0 }), money: f({ style: 'currency', currency: 'EUR' }),
    percent: new Intl.NumberFormat('fr-FR', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(12 / 100), fn: `#${v}` };
}, value);
const num = (t) => parseFloat(t.replace(/[^\d,.-]/g, '').replace(',', '.'));
const monotone = (list) => list.every((v, i) => i === 0 || v >= list[i - 1]);

// ---------- CA-14 : compteur, première apparition, changement, ARIA, annulation ----------
await section('CA-14', async () => {
  const { page, context, errors } = await open(story('count'), { wait: '#show' });
  await freeze(page);
  const liveBefore = await page.evaluate(() => window.__qa.live());
  const run = await sample(page, 'show', ['#cu', '#cu-int', '#cu-pct', '#cu-money', '#cu-fn'], 1600);
  const seen = run.filter((r) => r.texts[0] !== null);
  const exp = await EXPECTED(page, 1200);
  const cu = seen.map((r) => r.texts[0]);
  const values = cu.map(num);
  const distinct = new Set(cu).size;
  check(seen.length > 0 && values[0] < 0.5 * 1200, 'CA-14 première apparition : le premier texte vu est près de 0 (compte depuis 0)', `premier=${cu[0]}`);
  check(monotone(values) && distinct >= 6, 'CA-14 première apparition : échantillons rAF monotones (≥ 6 valeurs distinctes)', `distinctes=${distinct} valeurs=${[...new Set(cu)].slice(0, 12)}`);
  check(cu.at(-1) === exp.number, 'CA-14 fin à la valeur exacte formatée (number : 2 décimales)', `fin=${cu.at(-1)} attendu=${exp.number}`);
  const lastChange = seen.findLast((r, i) => i === 0 || r.texts[0] !== seen[i - 1].texts[0]);
  const dur = await page.evaluate(() => window.__qa.ms('--lc-count-up-duration'));
  // Temps simulé : le dernier changement tombe dans la durée du jeton (à une image près), pas avant 60 % (la courbe sortante aplatit la fin).
  check(lastChange && lastChange.t - seen[0].t >= 0.6 * dur && lastChange.t - seen[0].t <= dur + STEP, `CA-14 durée du compte ≈ --lc-count-up-duration (${dur} ms)`, `dernier changement à ${lastChange && Math.round(lastChange.t - seen[0].t)} ms`);
  // Arrondi selon le format, à chaque image.
  const col = (i) => run.map((r) => r.texts[i]).filter((t) => t !== null);
  check(col(1).every((t) => !/[,.]\d/.test(t.replace(/ | /g, ''))) && col(1).at(-1) === exp.integer, 'CA-14 integer : jamais de décimale, fin exacte', `fin=${col(1).at(-1)} attendu=${exp.integer}`);
  check(col(3).every((t) => /,\d{2}\D*€$/.test(t)) && col(3).at(-1) === exp.money, 'CA-14 money : 2 décimales et € à chaque image, fin exacte', `fin=${col(3).at(-1)} attendu=${exp.money}`);
  check(monotone(col(2).map(num)) && col(2).at(-1) === exp.percent, 'CA-14 percent : monotone, fin exacte (12 → « 12,00 % »)', `fin=${col(2).at(-1)} attendu=${exp.percent}`);
  check(col(4).at(-1) === exp.fn, 'CA-14 format fonction : fin = sortie de la fonction fournie', `fin=${col(4).at(-1)}`);
  // ARIA : seule la région du consommateur existe, inchangée ; la directive n'ajoute rien.
  const liveAfter = await page.evaluate(() => window.__qa.live());
  check(liveBefore.length === 0 && liveAfter.length === 1 && liveAfter[0] === 'P#live:aria-live=polite,id=live', 'CA-14 aucune région aria-live ajoutée ni modifiée (seule #live, intacte)', JSON.stringify({ liveBefore, liveAfter }));
  const attrs = await page.evaluate(() => ['cu', 'cu-int', 'cu-pct', 'cu-money', 'cu-fn'].map((id) => [...document.getElementById(id).attributes].map((a) => a.name).filter((n) => /^(aria-|role)/.test(n))));
  check(attrs.every((a) => a.length === 0), 'CA-14 aucun attribut ARIA ni role ajouté sur les éléments comptés', JSON.stringify(attrs));

  // Changement : de l'ancienne à la nouvelle valeur (1200 → 1850), sans repasser par 0.
  const change = await sample(page, 'to-1850', ['#cu'], 1600);
  const exp2 = await EXPECTED(page, 1850);
  const after = change.map((r) => r.texts[0]);
  const after1850 = after.map(num);
  check(after1850.every((v) => v >= 1200) && monotone(after1850) && new Set(after).size >= 6, 'CA-14 changement : monte de 1 200 vers 1 850, monotone, sans retour à 0', `min=${Math.min(...after1850)} distinctes=${new Set(after).size}`);
  check(after.at(-1) === exp2.number, 'CA-14 changement : fin à la nouvelle valeur exacte', `fin=${after.at(-1)} attendu=${exp2.number}`);
  check(JSON.stringify(await page.evaluate(() => window.__qa.live())) === JSON.stringify(liveAfter), 'CA-14 aucune région aria-live modifiée au changement');

  // Destruction en plein compte : cancelAnimationFrame appelé, texte figé (images simulées : le compte ne court plus après le retrait).
  await click(page, 'hide'); // retire d'abord la zone (compte terminé), puis on la recrée
  await page.clock.runFor(3 * STEP);
  await click(page, 'show');
  await page.clock.runFor(2 * STEP);
  await page.waitForSelector('#cu');
  await page.clock.runFor(300);
  const before = await page.evaluate(() => {
    window.__node = document.getElementById('cu');
    window.__pendingBefore = [...window.__raf.pending];
    window.__cancelledBefore = window.__raf.cancelled.length;
    document.getElementById('hide').click();
  });
  await page.clock.runFor(150);
  const frozen = await page.evaluate(() => window.__node.textContent);
  await page.clock.runFor(1200);
  const destroyed = await page.evaluate((frozen) => ({ connected: window.__node.isConnected, frozen, later: window.__node.textContent, cancelled: window.__raf.cancelled.slice(window.__cancelledBefore).filter((id) => window.__pendingBefore.includes(id)).length, pendingBefore: window.__pendingBefore.length }), frozen);
  check(!destroyed.connected && destroyed.pendingBefore > 0 && destroyed.cancelled > 0, 'CA-14 destruction en plein compte : cancelAnimationFrame appelé sur un rAF en attente', JSON.stringify(destroyed));
  check(destroyed.frozen === destroyed.later, 'CA-14 destruction : le texte de l\'élément retiré ne change plus', `${destroyed.frozen} → ${destroyed.later}`);
  check(errors.length === 0, 'erreurs de page (compteur)', errors.join(' ; '));
  await context.close();
});

// ---------- CA-3 : compteur à sa valeur finale sous mouvement réduit (360 et 1280 px) ----------
for (const width of [1280, 360]) {
  await section(`CA-3 compteur ${width}`, async () => {
    // Témoin « normal = anime » sur la même cible : le même compteur, même largeur, sans mouvement réduit, passe par des valeurs intermédiaires.
    const normal = await open(story('count'), { width, wait: '#show' });
    await freeze(normal.page);
    const witness = new Set((await sample(normal.page, 'show', ['#cu'], 1200)).map((r) => r.texts[0]).filter((t) => t !== null)).size;
    await normal.context.close();
    const { page, context } = await open(story('count'), { reduced: true, width, wait: '#show' });
    await freeze(page);
    const run = await sample(page, 'show', ['#cu', '#cu-money'], 1200);
    const exp = await EXPECTED(page, 1200);
    const seen = new Set(run.map((r) => r.texts[0]).filter((t) => t !== null));
    check(seen.size === 1 && seen.has(exp.number) && witness >= 6, `CA-3 ${width}px réduit : le compteur n'affiche que sa valeur finale (aucune valeur intermédiaire)`, JSON.stringify({ seen: [...seen], témoinNormal: witness }));
    check(new Set(run.map((r) => r.texts[1]).filter((t) => t !== null)).size === 1, `CA-3 ${width}px réduit : money, aucune valeur intermédiaire`);
    const change = await sample(page, 'to-1850', ['#cu'], 900);
    const exp2 = await EXPECTED(page, 1850);
    const shown = new Set(change.map((r) => r.texts[0]));
    check([...shown].every((t) => t === exp.number || t === exp2.number) && change.at(-1).texts[0] === exp2.number, `CA-3 ${width}px réduit : le changement saute à la nouvelle valeur finale`, JSON.stringify([...shown]));
    check(await page.evaluate(() => !document.getAnimations().some((a) => a.playState === 'running' || a.pending)), `CA-3 ${width}px réduit : aucune animation en cours`);
    await context.close();
  });
}

// ---------- CA-15 : lcFlash ----------
await section('CA-15', async () => {
  const { page, context, errors } = await open(story('flash'), { wait: '#show', probe: true });
  const own = () => page.evaluate(() => document.getElementById('fl').getAnimations().map((a) => ({ state: a.playState })));
  await freeze(page);
  // Première valeur : aucun flash pendant 1,2 s simulées (couleur constante, aucune animation).
  await click(page, 'show');
  const first = { seen: false, colors: new Set(), max: 0, hasClass: undefined };
  for (let t = 0; t < 1200; t += STEP) {
    await page.clock.runFor(STEP);
    const now = await page.evaluate(() => { const el = document.getElementById('fl'); return el && { color: getComputedStyle(el).color, n: el.getAnimations().length, hasClass: el.classList.contains('lc-flash') }; });
    if (now) { first.seen = true; first.colors.add(now.color); first.max = Math.max(first.max, now.n); first.hasClass = now.hasClass; }
  }
  const firstOut = { ...first, colors: [...first.colors] };
  check(first.seen && first.max === 0 && firstOut.colors.length === 1 && firstOut.colors[0] === 'rgb(10, 20, 30)', 'CA-15 première valeur : aucun flash (aucune animation, couleur du texte constante)', JSON.stringify(firstOut));
  check(first.hasClass === true, 'CA-15 l\'hôte porte la classe lc-flash (sélecteur de la liste blanche de CA-5)', String(first.hasClass));

  // Même valeur : pas de flash.
  await click(page, 'same');
  await page.clock.runFor(4 * STEP);
  check((await own()).length === 0, 'CA-15 même valeur réécrite : aucun flash');

  // Changement : un flash, couleur et durée des tokens (sonde WAAPI : temps posé, couleur lue à 0 et à la fin).
  await page.clock.resume();
  const bump = () => click(page, 'bump');
  const r = await probe(page, bump, { select: '#fl', styles: ['color'], points: [0, 0.5] });
  const m = await page.evaluate(() => {
    const { ms, flat, color } = window.__qa;
    const root = getComputedStyle(document.documentElement);
    const el = document.getElementById('fl');
    return { accent: color('var(--lc-sys-color-primary)'), token: ms('--lc-flash-duration'), tokenEasing: flat(root.getPropertyValue('--lc-flash-easing')), text: el.textContent, aria: [...el.attributes].map((x) => x.name).filter((n) => /^(aria-|role)/.test(n)) };
  });
  const [anim] = r.animations;
  const startColor = r.points[0]?.items[0]?.styles.color;
  const midColor = r.points[1]?.items[0]?.styles.color;
  const endColor = r.final.targets[0]?.styles.color;
  // « color seulement » : la cible ne bouge ni ne s'efface à aucun point, seule sa couleur change.
  const stays = r.points.every((p) => p.items.every((i) => i.opacity === 1 && JSON.stringify(i.rect) === JSON.stringify(r.final.targets[0].rect)));
  const detail = JSON.stringify({ anim, startColor, midColor, endColor, m, chained: r.chained });
  check(r.animations.length === 1 && stays && startColor !== endColor && r.chained.length === 0, 'CA-15 un changement : une animation sur l\'hôte, propriété color seulement', detail);
  check(!!anim && startColor === m.accent && m.accent !== 'rgb(10, 20, 30)', 'CA-15 le flash part de la couleur d\'accent (--lc-sys-color-primary)', detail);
  check(!!anim && endColor === 'rgb(10, 20, 30)' && midColor !== m.accent && midColor !== endColor, 'CA-15 le flash revient à la couleur du texte', detail);
  check(!!anim && near(anim.duration, m.token, 0.5) && m.token === 950, `CA-15 durée = --lc-flash-duration (950 ms)`, detail);
  check(!!anim && anim.easing.match(/-?\d*\.?\d+/g)?.map(Number).join(',') === m.tokenEasing, 'CA-15 courbe = --lc-flash-easing', detail);
  check(!!anim && m.text === '73' && m.aria.length === 0, 'CA-15 le texte n\'est pas touché et aucun attribut ARIA n\'est ajouté', detail);

  // Un flash à chaque changement, relancé (jamais empilé) si un changement arrive pendant le flash.
  const second = await probe(page, bump, { select: '#fl', points: [0] });
  check(second.animations.length === 1 && second.chained.length === 0, 'CA-15 second changement : un nouveau flash');
  // Un changement pendant un flash en cours (l'ancien flash est remplacé, le nouveau repart de 0, une seule animation) : la première animation est avancée à 500 ms par la sonde (temps posé, aucune attente), puis relancée.
  await click(page, 'bump');
  await page.waitForFunction(() => document.getElementById('fl').getAnimations().length > 0);
  const advanced = await page.evaluate(() => { const a = document.getElementById('fl').getAnimations()[0]; a.pause(); a.currentTime = 500; window.__first = a; return a.currentTime; });
  const third = await probe(page, bump, { select: '#fl', points: [0] });
  const old = await page.evaluate(() => ({ state: window.__first.playState, time: window.__first.currentTime }));
  check(advanced === 500 && third.animations.length === 1 && third.chained.length === 0 && (old.state === 'idle' || old.time < 500), 'CA-15 changement pendant un flash : relancé, une seule animation en cours', JSON.stringify({ advanced, old, animations: third.animations.length }));
  check(errors.length === 0, 'erreurs de page (flash)', errors.join(' ; '));
  await context.close();
});

// ---------- CA-3 : lcFlash sous mouvement réduit (360 et 1280 px) ----------
for (const width of [1280, 360]) {
  await section(`CA-3 flash ${width}`, async () => {
    const run = async (reduced) => {
      const { page, context } = await open(story('flash'), { reduced, width, wait: '#show', probe: true });
      await click(page, 'show');
      await page.waitForSelector('#fl');
      const r = await probe(page, () => click(page, 'bump'), { select: '#fl', styles: ['color'], points: [0, 0.5] });
      const got = await page.evaluate(() => { const el = document.getElementById('fl'); return { anims: el.getAnimations().filter((a) => a.playState === 'running' || a.pending).length, color: getComputedStyle(el).color, text: el.textContent }; });
      await context.close();
      return { r, got };
    };
    // Témoin « normal = anime » : même cible, même largeur, une animation de couleur ; réduit : aucune animation qui dure.
    const normal = await run(false);
    const { r, got } = await run(true);
    check(got.anims === 0 && still(r) && r.chained.length === 0 && got.color === 'rgb(10, 20, 30)' && got.text === '73' && normal.r.animations.length === 1 && !still(normal.r), `CA-3 ${width}px réduit : aucun flash (rien en cours, couleur du texte, nouvelle valeur affichée)`, JSON.stringify({ got, animations: r.animations, témoinNormal: normal.r.animations.length }));
  });
}

// ---------- CA-38, CA-3, CA-5 : stories Animation (mesurées aussi par la boucle de `storybook-browser.mjs motion`) ----------
await section('CA-14, CA-15', async () => { // CA-38 (existence et « Rejouer ») : vérifié dans `storybook-browser.mjs motion`
  for (const id of ['layout-count-up--animation', 'layout-flash--animation']) {
    const { page, context } = await open(id, { probe: true });
    const replay = () => page.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.includes('Rejouer')).click());
    if (id.includes('count-up')) {
      // Le premier comptage tourne en rAF : horloge simulée, 2 s simulées l'achèvent ; le texte de repos est lu après.
      await freeze(page);
      await page.clock.runFor(2000);
      const rest = await page.locator('[data-sample]').first().textContent();
      await replay();
      const clickRun = await sample(page, null, ['[data-sample]'], 1600);
      const texts = clickRun.map((r) => r.texts[0]).filter((t) => t !== null);
      const values = texts.map(num);
      check(!!rest && texts.at(-1) === rest, 'CA-14 story Animation : « Rejouer » recompte et finit sur la valeur de repos', `repos=${rest} fin=${texts.at(-1)}`);
      const from = values.findIndex((v) => v < 0.5 * values.at(-1)); // le compte repart près de 0
      check(from >= 0 && new Set(texts.slice(from)).size >= 6 && monotone(values.slice(from)), 'CA-14 story Animation : après « Rejouer », compte de 0 à la valeur (monotone, ≥ 6 valeurs distinctes)', `départ=${from} distinctes=${new Set(texts.slice(Math.max(from, 0))).size}`);
    } else {
      const r = await probe(page, replay, { select: '.lc-flash', styles: ['color'], points: [0] });
      const start = r.points[0]?.items[0]?.styles.color, end = r.final.targets[0]?.styles.color;
      check(r.animations.length > 0 && start !== undefined && start !== end, 'CA-15 story Animation : « Rejouer » déclenche une animation de couleur (flash)', JSON.stringify({ animations: r.animations.length, start, end }));
    }
    await context.close();
  }
});

await browser.close();
server?.close();
process.exit(failures > 0 ? 1 : 0);
