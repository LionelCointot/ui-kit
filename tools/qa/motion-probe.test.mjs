// Tests de la sonde elle-même (spec 2026-12-tests-mouvement, §9) : animations connues (durée, délai, courbe, distance fixées), positions attendues calculées à la main, ±1 px.
// Se sautent si le moteur est absent du poste (lanceur commun). Aucune page du kit : une page servie par `page.route` (l'enregistreur est un script d'init : il ne tourne qu'à la navigation).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, isMissingEngine, engine, NOT_RUN } from './launch.mjs';
import { installProbe, probe, still } from './motion-probe.mjs';

let browser;
let missing = false;
// Lancé seul (`node tools/qa/motion-probe.test.mjs`, comme le fait run.mjs) : moteur absent = « non lancé », code 3, jamais un vert. Sous `node --test`, ce code 3 compte comme un échec du fichier.
before(async () => { try { browser = await launch({}, { orThrow: true }); } catch (e) { if (!isMissingEngine(e)) throw e; missing = true; console.log(`non lancé : ${engine} absent de ce poste`); process.exitCode = NOT_RUN; } });
after(() => browser?.close());

const BOX = '<style>body{margin:0}.b{position:absolute;top:0;left:0;width:50px;height:50px;background:#000}</style>';
/** Page neuve avec la sonde posée, puis `fn(page)`. */
const run = (name, html, fn, context = {}, clock = false) => test(name, async (t) => {
  if (missing) return t.skip('moteur absent');
  const ctx = await browser.newContext(context);
  try { const page = await ctx.newPage(); await installProbe(page); if (clock) await page.clock.install(); await page.route('http://probe.test/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' + BOX + html })); await page.goto('http://probe.test/'); await fn(page); } finally { await ctx.close(); }
});
const lefts = (r) => r.points.map((p) => p.items[0].rect.x);
const closeTo = (got, want, label) => got.forEach((g, i) => assert.ok(Math.abs(g - want[i]) <= 1, `${label} point ${i} : ${g} attendu ${want[i]}`));
const play = (page, js) => () => page.evaluate(js);

run('WAAPI linéaire : 0 / 50 / 100 / 150 px à 0, 25, 50, 75 %', '<div id=a class=b></div>', async (page) => {
  const r = await probe(page, play(page, "document.querySelector('#a').animate({ left: ['0px', '200px'] }, { duration: 1000, easing: 'linear', fill: 'forwards' })"));
  closeTo(lefts(r), [0, 50, 100, 150], 'x');
  assert.deepEqual([r.animations[0].duration, r.animations[0].delay, r.animations[0].easing], [1000, 0, 'linear']);
  assert.equal(r.final.animations[0].playState, 'finished');
  assert.equal(r.final.targets[0].rect.x, 200); // fill forwards : l'élément reste à l'arrivée
});

// Courbe cubic-bezier(.5, 0, .5, 1), symétrique : x(s) = 1,5 s - 1,5 s² + s³, y(s) = 3 s² - 2 s³. Progression 0,25 : s ≈ 0,20195, y ≈ 0,10588 ; 0,75 : 1 - 0,10588 ; 0,5 : 0,5.
run('courbe lue et appliquée : cubic-bezier(.5, 0, .5, 1) sur 200 px', '<div id=a class=b></div>', async (page) => {
  const r = await probe(page, play(page, "document.querySelector('#a').animate({ left: ['0px', '200px'] }, { duration: 800, easing: 'cubic-bezier(.5, 0, .5, 1)' })"));
  closeTo(lefts(r), [0, 21.18, 100, 178.82], 'x');
  assert.equal(r.animations[0].easing, 'cubic-bezier(0.5, 0, 0.5, 1)');
});

run('animate() avec délai : les points suivent activeDuration, le délai est lu', '<div id=a class=b></div>', async (page) => {
  const r = await probe(page, play(page, "document.querySelector('#a').animate({ left: ['0px', '200px'] }, { duration: 1000, delay: 500, easing: 'linear', fill: 'both' })"));
  closeTo(lefts(r), [0, 50, 100, 150], 'x');
  const [a] = r.animations;
  assert.deepEqual([a.delay, a.activeDuration, a.endTime, a.fill], [500, 1000, 1500, 'both']);
});

run('transformation : le rectangle réel suit une échelle 1 → 2 (origine en haut à gauche)', '<div id=a class=b style="transform-origin: 0 0"></div>', async (page) => {
  const r = await probe(page, play(page, "document.querySelector('#a').animate({ scale: ['1', '2'] }, { duration: 1000, easing: 'linear' })"));
  closeTo(r.points.map((p) => p.items[0].rect.width), [50, 62.5, 75, 87.5], 'largeur');
});

run('opacité calculée', '<div id=a class=b></div>', async (page) => {
  const r = await probe(page, play(page, "document.querySelector('#a').animate({ opacity: [0, 1] }, { duration: 1000, easing: 'linear' })"));
  r.points.forEach((p, i) => assert.ok(Math.abs(p.items[0].opacity - [0, 0.25, 0.5, 0.75][i]) < 0.01, `opacité point ${i} : ${p.items[0].opacity}`));
});

run('transition CSS : 800 ms linéaire, 0 → 160 px', '<style>#a{transition: left 800ms linear}#a.go{left:160px}</style><div id=a class=b></div>', async (page) => {
  const r = await probe(page, play(page, "document.querySelector('#a').classList.add('go')"));
  closeTo(lefts(r), [0, 40, 80, 120], 'x');
  assert.deepEqual([r.animations[0].kind, r.animations[0].duration], ['transition', 800]);
});

run('sortie qui retire l\'élément : vivant aux points, retiré à 100 %, focus lu', '<input id=f><div id=a class=b></div>', async (page) => {
  const js = "const el = document.querySelector('#a'); document.querySelector('#f').focus(); el.animate({ left: ['0px', '100px'] }, { duration: 400, easing: 'linear' }).finished.then(() => el.remove()); undefined"; // la promesse n'est pas rendue à evaluate : l'animation est figée, elle ne se résoudrait pas
  const r = await probe(page, play(page, js));
  closeTo(lefts(r), [0, 25, 50, 75], 'x');
  r.points.forEach((p) => assert.ok(p.items[0].rect, 'l\'élément est mesurable avant la fin'));
  assert.equal(r.final.targets[0].connected, false);
  assert.equal(r.final.targets[0].rect, null);
  assert.equal(r.final.focus, 'input#f');
});

run('cascade, instant partagé : le décalage se voit (0 et 500 ms de délai)', '<div id=a class=b></div><div id=c class=b></div>', async (page) => {
  const js = "for (const [id, delay] of [['#a', 0], ['#c', 500]]) document.querySelector(id).animate({ left: ['0px', '200px'] }, { duration: 1000, delay, easing: 'linear', fill: 'backwards' })";
  const r = await probe(page, play(page, js), { shared: true, points: [0.5] });
  // instant = 0,5 × 1 500 ms = 750 ms : #a à 75 % (150 px), #c à 25 % (50 px)
  closeTo(r.points[0].items.map((i) => i.rect.x), [150, 50], 'x');
});

run('mouvement réduit : aucune animation (JavaScript) et durée nulle (CSS), lisibles', '<style>#a{transition: left 800ms linear}@media (prefers-reduced-motion: reduce){#a{transition-duration:0s}}#a.go{left:160px}</style><div id=a class=b></div>', async (page) => {
  const js = "const el = document.querySelector('#a'); el.classList.add('go'); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) el.animate({ opacity: [0, 1] }, { duration: 500 })";
  const r = await probe(page, play(page, js), { points: [0, 0.5] });
  assert.equal(r.reduced, true);
  assert.deepEqual(r.animations, []);
  assert.ok(still(r));
  assert.equal(r.points.length, 2); // pas d'animation, pas de cible : aucune mesure à lire
  assert.deepEqual(r.points[0].items, []);
}, { reducedMotion: 'reduce' });

run('animation en chaîne : B lancée à la fin de A est vue (chained), décrite et pas mesurée', '<div id=a class=b></div><div id=c class=b></div>', async (page) => {
  const js = "document.querySelector('#a').animate({ left: ['0px', '100px'] }, { duration: 400 }).finished.then(() => document.querySelector('#c').animate({ left: ['0px', '100px'] }, { duration: 400 })); undefined";
  const r = await probe(page, play(page, js));
  assert.deepEqual(r.chained, ['div#c.b']);
  assert.equal(r.animations.length, 1);
});

run('chaîne en trois étapes : A, B à la fin de A, C par minuterie 300 ms après B, B et C vues, avec leur défilement', '<div id=a class=b></div><div id=c class=b></div><div id=d class=b></div>', async (page) => {
  const js = `const q = (id) => document.querySelector(id);
    q('#a').animate({ left: ['0px', '100px'] }, { duration: 200 }).finished.then(() => {
      q('#c').animate({ opacity: [1, 0.5] }, { duration: 200 }).finished.then(() => setTimeout(() => q('#d').animate({ width: ['50px', '5000px'] }, { duration: 200 }), 300));
    }); undefined`;
  const r = await probe(page, play(page, js), { overflow: true });
  assert.deepEqual(r.chained, ['div#c.b', 'div#d.b']);
  assert.deepEqual(r.chainedInfo.map((c) => c.props), [['opacity'], ['width']]);
  assert.deepEqual(r.chainedInfo[1].overflow, [false, true, false]); // la page déborde à 50 %, plus à la fin (sans fill, la largeur revient)
}, {}, true);

run('chaîne tardive : C lancée par minuterie 1,5 s après B est vue (fenêtre de 3 s simulées)', '<div id=a class=b></div><div id=c class=b></div>', async (page) => {
  const js = `const q = (id) => document.querySelector(id);
    q('#a').animate({ left: ['0px', '100px'] }, { duration: 200 }).finished.then(() => setTimeout(() => q('#c').animate({ opacity: [1, 0.5] }, { duration: 200 }), 1500)); undefined`;
  const r = await probe(page, play(page, js));
  assert.deepEqual(r.chained, ['div#c.b']);
}, {}, true);

run('sans chaîne : chained est vide', '<div id=a class=b></div>', async (page) => {
  const r = await probe(page, play(page, "document.querySelector('#a').animate({ left: ['0px', '100px'] }, { duration: 400 })"));
  assert.deepEqual(r.chained, []);
});

run('contrôle : la même page sans mouvement réduit anime', '<style>#a{transition: left 800ms linear}@media (prefers-reduced-motion: reduce){#a{transition-duration:0s}}#a.go{left:160px}</style><div id=a class=b></div>', async (page) => {
  const r = await probe(page, play(page, "document.querySelector('#a').classList.add('go')"));
  assert.equal(r.reduced, false);
  assert.ok(!still(r) && r.animations.length === 1);
}, { reducedMotion: 'no-preference' });

run('styles : une propriété calculée est lue à chaque point et à la fin (couleur 0 → 255 rouge)', '<div id=a class=b style="color: rgb(0, 0, 0)"></div>', async (page) => {
  const r = await probe(page, play(page, "document.querySelector('#a').animate({ color: ['rgb(0, 0, 0)', 'rgb(200, 0, 0)'] }, { duration: 1000, easing: 'linear' })"), { styles: ['color'] });
  assert.deepEqual(r.points.map((p) => p.items[0].styles.color), ['rgb(0, 0, 0)', 'rgb(50, 0, 0)', 'rgb(100, 0, 0)', 'rgb(150, 0, 0)']);
  assert.equal(r.final.targets[0].styles.color, 'rgb(0, 0, 0)'); // sans fill : retour à la couleur de base
});

run('match, props, pseudo, overflow : propriétés animées, sélecteurs vérifiés et défilement horizontal à chaque point', '<div id=a class=b></div><div id=wide style="position:absolute;top:100px;left:0;width:100px;height:10px"></div>', async (page) => {
  const r = await probe(page, play(page, "document.querySelector('#a').animate({ opacity: [1, 0.5], left: ['0px', '200px'] }, { duration: 1000 }); document.querySelector('#wide').animate({ width: ['100px', '5000px'] }, { duration: 1000 })"), { select: '#a, #wide', match: ['#a', '.zzz'], overflow: true, points: [0, 1 / 2 + 0.01] });
  const a = r.animations.find((x) => x.target === 'div#a.b');
  assert.deepEqual([a.props.sort(), a.pseudo, a.matches], [['left', 'opacity'], '', [true, false]]);
  assert.deepEqual(r.points.map((p) => p.overflow), [false, true]); // la page déborde dès que la largeur dépasse la fenêtre
});

run('inert, focus et comptes lus à chaque point, éléments retirés à la fin', '<div id=a class=b tabindex=0></div><div id=c class=b></div>', async (page) => {
  await page.focus('#a');
  const r = await probe(page, play(page, "(() => { const a = document.querySelector('#a'); a.inert = true; a.animate({ opacity: [1, 0] }, { duration: 1000, fill: 'forwards' }).finished.then(() => a.remove()); })()"), { points: [0, 0.5], counts: { boxes: '.b' } });
  assert.deepEqual(r.points.map((p) => [p.items[0].inert, p.counts.boxes]), [[true, 2], [true, 2]]);
  assert.deepEqual([r.final.targets[0].connected, r.final.counts.boxes], [false, 1]);
});
