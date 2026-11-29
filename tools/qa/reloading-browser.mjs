// Reflet de rechargement (docs/specs/2026-12-reflet-rechargement.md §9) en navigateur réel, un passage par thème : CA-1, CA-2, CA-3 (mouvement normal, réduit et contraste forcé), CA-4 (pas de relayout).
//   node tools/qa/reloading-browser.mjs        Storybook statique (STORYBOOK_DIR ou dist/storybook)
// Story attendue, dans packages/angular/data/src/stories/reloading.qa.stories.ts (titre « QA/Motion/Reloading ») :
//   qa-motion-reloading--tous : en `stale` permanent, `lc-kpi-card` (sparkline en `lcKpiVisual`) et sept `lc-kpi-card[data-color]` pleines (une par couleur), `lc-table`, `lc-tree-table`,
//   `lc-description-list`, `lc-timeline-bar`, `lc-message-thread` (une bulle reçue, une bulle envoyée) et `lc-line-chart`.
//   qa-motion-reloading--modele : `lc-table#qa-template-table` dont la colonne `status` est une cellule à modèle (`lc-status-badge` et un bloc `.qa-block`), `stale` vrai au départ, `button#qa-stale-toggle`.
// Contraste : une zone marquée passe de la couleur du texte (`ink`) à `--lc-shimmer-peak` ; les deux couleurs et leur mélange à 50 % (milieu de la transition) doivent tenir 4,5:1 sur le fond réel de la zone,
// ce qui borne tout pixel du passage. Relayout : compteur `LayoutCount` de Chromium (CDP) pendant 1,5 s d'animation.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';
import { engine, launch } from './launch.mjs';

const dir = process.env.STORYBOOK_DIR ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist', 'storybook');
const server = await staticServer(dir);
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const SHIMMER = 'lc-reloading-shimmer';
const COLORS = ['primary', 'secondary', 'success', 'warning', 'error', 'highlight', 'neutral'];
// Zones marquées lues par composant (la première suffit pour le contraste ; toutes pour l'animation).
const HOSTS = [
  ['lc-kpi-card', 'lc-kpi-card:not([data-color])'], ['lc-table', 'lc-table'], ['lc-tree-table', 'lc-tree-table'], ['lc-description-list', 'lc-description-list'],
  ['lc-timeline-bar', 'lc-timeline-bar'], ['lc-message-thread', 'lc-message-thread'], ['lc-line-chart (légende)', 'lc-line-chart'],
];

// Dans la page : couleurs normalisées en [r, g, b, a], contraste WCAG, fond opaque réel d'un élément.
const INIT = () => {
  // Toute syntaxe de couleur (hex, rgb(), color(srgb …), color-mix) normalisée par un canvas en [r, g, b, a].
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  window.rgba = (value) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = value; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  window.ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  window.backdrop = (el) => { for (let n = el; n; n = n.parentElement) { const c = window.rgba(getComputedStyle(n).backgroundColor); if (c[3] === 1) return c; } return window.rgba('white'); };
};

async function open(theme, reduced, { forced = false, story = 'tous' } = {}) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 1500 }, reducedMotion: reduced ? 'reduce' : 'no-preference', forcedColors: forced ? 'active' : 'none', colorScheme: theme === 'dark' ? 'dark' : 'light' })).newPage();
  await page.addInitScript(INIT);
  await page.goto(`${server.base}/iframe.html?id=qa-motion-reloading--${story}&viewMode=story&globals=theme:${theme}`);
  await page.waitForSelector(story === 'tous' ? 'lc-kpi-card' : 'lc-table td', { timeout: 20000 });
  await calm(page);
  return page;
}

try {
  for (const theme of ['default', 'dark']) {
    const t = (label) => `[${theme}] ${label}`;
    const run = async (name, fn) => { try { await fn(); } catch (e) { check(false, t(`${name} : exception`), String(e.message).split('\n')[0]); } };

    await run('CA-1 mouvement normal', async () => {
      const page = await open(theme, false);
      const r = await page.evaluate(({ hosts, shimmer }) => hosts.map(([name, selector]) => {
        const host = document.querySelector(selector);
        const marked = [...host.querySelectorAll('.lc-reloading__value')];
        return { name, busy: host.getAttribute('aria-busy') ?? host.querySelector('[aria-busy]')?.getAttribute('aria-busy'), marked: marked.length,
          animated: marked.filter((e) => e.getAnimations().some((a) => a.animationName === shimmer)).length, bar: getComputedStyle(host, '::after').content };
      }), { hosts: HOSTS, shimmer: SHIMMER });
      for (const c of r) {
        check(c.marked > 0 && c.animated === c.marked, t(`CA-1 ${c.name} : ${c.marked} zone(s) de valeur, toutes animées par le reflet`), JSON.stringify(c));
        check(c.bar === 'none' || c.bar === 'normal', t(`CA-1 ${c.name} : plus de barre en haut du composant (::after)`), c.bar);
        check(c.busy === 'true', t(`CA-1 ${c.name} : aria-busy posé`), String(c.busy));
      }
      const spark = await page.evaluate(() => { const s = document.querySelector('lc-sparkline'); return { cls: s.classList.contains('lc-reloading'), marked: s.querySelectorAll('.lc-reloading__value').length, opacity: getComputedStyle(s).opacity }; });
      check(spark.cls && spark.marked === 0 && Number(spark.opacity) === 0.5, t('CA-1 lc-sparkline : aucun texte à faire briller, tracé atténué à l\'opacité du jeton (0,5)'), JSON.stringify(spark));
      const colors = await page.evaluate(({ colors, shimmer }) => colors.map((c) => { const v = document.querySelector(`lc-kpi-card[data-color="${c}"] .lc-kpi-card__value`); return [c, v.getAnimations().some((a) => a.animationName === shimmer)]; }), { colors: COLORS, shimmer: SHIMMER });
      for (const [c, animated] of colors) check(animated, t(`CA-1 tuile pleine ${c} : reflet animé`));
    });

    await run('CA-2 contraste', async () => {
      const page = await open(theme, false);
      const r = await page.evaluate(({ hosts, colors }) => {
        const zone = (el) => {
          const cs = getComputedStyle(el), ink = window.rgba(cs.color), peak = window.rgba(cs.getPropertyValue('--lc-shimmer-peak').trim()), bg = window.backdrop(el);
          // Mélange de la couleur du texte vers celle du pic, de 0 à 100 % par pas de 10 % (toute la transition du dégradé).
          let mix = Infinity;
          for (let k = 0; k <= 10; k++) mix = Math.min(mix, window.ratio(ink.map((v, i) => (i < 3 ? v + (peak[i] - v) * (k / 10) : 1)), bg));
          return { ink: window.ratio(ink, bg), peak: window.ratio(peak, bg), mix, distinct: window.ratio(ink, peak) };
        };
        return [
          ...hosts.map(([name, selector]) => [name, zone(document.querySelector(`${selector} .lc-reloading__value`))]),
          ['bulle envoyée', zone(document.querySelector('.lc-message-thread__group--mine .lc-reloading__value'))],
          ['cellule de tableau', zone(document.querySelector('lc-table tbody td > .lc-reloading__value'))],
          ...colors.map((c) => [`tuile pleine ${c}`, zone(document.querySelector(`lc-kpi-card[data-color="${c}"] .lc-kpi-card__value`))]),
        ];
      }, { hosts: HOSTS, colors: COLORS });
      for (const [name, z] of r) {
        const worst = Math.min(z.ink, z.peak, z.mix);
        check(worst >= 4.5, t(`CA-2 ${name} : contraste du texte, du pic et du mélange (0 à 100 %, pas de 10 %) ≥ 4,5:1 (pire ${worst.toFixed(2)}, pic ${z.peak.toFixed(2)})`), `texte ${z.ink.toFixed(2)}, pic ${z.peak.toFixed(2)}, mélange ${z.mix.toFixed(2)}`);
      }
    });

    await run('CA-3 mouvement réduit', async () => {
      const page = await open(theme, true);
      const r = await page.evaluate(({ shimmer, hosts }) => ({
        animations: document.getAnimations().filter((a) => a.animationName === shimmer).length,
        busy: hosts.every(([, selector]) => { const h = document.querySelector(selector); return (h.getAttribute('aria-busy') ?? h.querySelector('[aria-busy]')?.getAttribute('aria-busy')) === 'true'; }),
        worst: Math.min(...[...document.querySelectorAll('.lc-reloading__value')].map((el) => {
          const cs = getComputedStyle(el), fill = window.rgba(cs.webkitTextFillColor);
          const r = fill[3] === 0 ? 0 : window.ratio([fill[0], fill[1], fill[2]], window.backdrop(el));
          return r;
        })),
      }), { shimmer: SHIMMER, hosts: HOSTS });
      check(r.animations === 0, t('CA-3 mouvement réduit : aucune animation de reflet'), String(r.animations));
      check(r.busy, t('CA-3 mouvement réduit : aria-busy présent sur chaque composant'));
      check(r.worst >= 4.5, t(`CA-3 mouvement réduit : texte visible (couleur pleine) et contraste ≥ 4,5:1 (pire ${r.worst.toFixed(2)})`));
    });

    await run('Contraste forcé', async () => {
      const page = await open(theme, false, { forced: true });
      const r = await page.evaluate((shimmer) => {
        const zones = [...document.querySelectorAll('.lc-reloading__value')];
        const fills = zones.map((el) => window.rgba(getComputedStyle(el).webkitTextFillColor)[3]);
        return { zones: zones.length, animations: document.getAnimations().filter((a) => a.animationName === shimmer).length, visible: fills.every((a) => a === 1), noImage: zones.every((el) => getComputedStyle(el).backgroundImage === 'none') };
      }, SHIMMER);
      check(r.zones > 0 && r.animations === 0, t(`CA-3 contraste forcé : ${r.zones} zone(s) marquées, aucun reflet animé`), JSON.stringify(r));
      check(r.visible && r.noImage, t('CA-3 contraste forcé : texte plein et visible, aucun dégradé'), JSON.stringify(r));
    });

    await run('Sélection', async () => {
      // Preuve par les pixels : le texte sélectionné reste visible (le remplissage transparent ne le cache pas). La capture est décodée dans la page (createImageBitmap, OffscreenCanvas), sans dépendance.
      const page = await open(theme, false);
      const box = await page.evaluate(() => {
        const el = document.querySelector('lc-table tbody td > .lc-reloading__value');
        document.getAnimations().forEach((a) => a.pause());
        getSelection().selectAllChildren(el);
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      });
      const shot = (await page.screenshot({ clip: box, scale: 'css' })).toString('base64');
      const { best, bg } = await page.evaluate(async (b64) => {
        const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
        const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
        ctx.drawImage(bitmap, 0, 0);
        const d = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
        const colors = new Map();
        for (let i = 0; i < d.length; i += 4) { const k = `${d[i]},${d[i + 1]},${d[i + 2]}`; colors.set(k, (colors.get(k) ?? 0) + 1); }
        const bg = [...colors.entries()].sort((a, c) => c[1] - a[1])[0][0].split(',').map(Number);
        return { bg, best: Math.max(...[...colors.keys()].map((k) => window.ratio(k.split(',').map(Number), bg))) };
      }, shot);
      check(best >= 4.5, t(`CA-3 texte sélectionné pendant le rechargement : lettres visibles sur le fond de sélection (meilleur contraste de pixel ${best.toFixed(2)})`), `fond ${bg.join()}`);
    });

    await run('Cellule à modèle', async () => {
      const page = await open(theme, false, { story: 'modele' });
      const read = () => page.evaluate((shimmer) => {
        const cell = document.querySelector('#qa-template-table tbody td:nth-child(3)');
        const badge = cell.querySelector('lc-status-badge'), note = cell.querySelector('.qa-note');
        return { html: cell.innerHTML, stale: document.querySelector('#qa-template-table').classList.contains('lc-reloading'), marked: cell.querySelectorAll('.lc-reloading__value').length,
          animations: cell.getAnimations({ subtree: true }).filter((a) => a.animationName === shimmer).length,
          colors: [getComputedStyle(cell.querySelector('.qa-block')).color, getComputedStyle(badge).color, getComputedStyle(badge).backgroundColor, getComputedStyle(note).color, getComputedStyle(note).webkitTextFillColor].join('|') };
      }, SHIMMER);
      const during = await read();
      await page.click('#qa-stale-toggle');
      await page.waitForFunction(() => !document.querySelector('#qa-template-table').classList.contains('lc-reloading'));
      const after = await read();
      check(during.stale && during.marked === 0 && during.animations === 0, t('Cellule à modèle (badge et bloc) : aucun reflet en rechargement'), JSON.stringify({ ...during, html: '…' }));
      check(!after.stale && during.html === after.html && during.colors === after.colors, t('Cellule à modèle : DOM et couleurs identiques en rechargement et hors rechargement'), `${during.colors} / ${after.colors}`);
    });

    await run('CA-4 relayout', async () => {
      if (engine !== 'chromium') { check(true, t(`CA-4 relayout : non mesuré sous ${engine} (compteur CDP propre à Chromium)`)); return; }
      const page = await open(theme, false);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Performance.enable');
      const layouts = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'LayoutCount').value;
      const before = await layouts();
      await page.waitForTimeout(1500);
      const delta = (await layouts()) - before;
      check(delta <= 1, t(`CA-4 aucun relayout pendant 1,5 s d'animation (${delta} passe(s) de mise en page)`), String(delta));
    });
  }
} finally {
  await browser.close();
  server.close();
}
console.log(failures === 0 ? 'Reflet de rechargement : tout est vert.' : `${failures} critère(s) en échec.`);
process.exit(failures === 0 ? 0 : 1);
