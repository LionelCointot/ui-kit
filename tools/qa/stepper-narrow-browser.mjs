// lc-stepper avec beaucoup d'étapes : tient à 360 et 320 px sans faire défiler la page, cibles de 44 px gardées (Chromium, Storybook statique ; STORYBOOK_DIR pour une autre construction).
//   node tools/qa/stepper-narrow-browser.mjs
// Story : QA/Stepper narrow (`count` et `current` par l'adresse). Les marges de Storybook (16 px) sont celles d'une page de téléphone.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';
import { launch } from './launch.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'), { base: null });
const browser = await launch();
let failures = 0;
const check = (name, ok, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${name}${ok ? '' : ` : ${detail}`}`); };
const near = (a, b, tolerance = 1) => Math.abs(a - b) <= tolerance;

/** Centres des pastilles, cibles des étapes faites et segments de piste visibles (`dir` : sens d'écriture). */
async function measure({ width, count = 8, current = count - 1, dir = 'ltr', compact = 'auto' }) {
  const context = await browser.newContext({ viewport: { width, height: 700 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${server.base}/iframe.html?id=qa-stepper-narrow--many-steps&viewMode=story&args=count:${count};current:${current}${compact === 'auto' ? '' : `;compact:!${compact}`}`);
  await page.locator('lc-stepper .lc-stepper__item').first().waitFor({ timeout: 15000 });
  await page.evaluate((value) => { document.documentElement.dir = value; }, dir);
  await calm(page, 100);
  const result = await page.evaluate(() => {
    const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, width: r.width, height: r.height, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; };
    const all = (selector) => [...document.querySelectorAll(`lc-stepper ${selector}`)].map(box);
    return {
      scroll: document.documentElement.scrollWidth,
      host: box(document.querySelector('lc-stepper')),
      items: all('.lc-stepper__item'),
      markers: all('.lc-stepper__marker'),
      buttons: all('button'),
      segments: all('.lc-stepper__segment'),
    };
  });
  await context.close();
  return result;
}

const rowsOf = (markers) => markers.reduce((rows, m) => { const row = rows.find((r) => near(r[0].y, m.y)); if (row) row.push(m); else rows.push([m]); return rows; }, []);
/** Chaque segment visible relie deux pastilles voisines de la même rangée, de centre à centre et à leur hauteur. */
function trackDetail({ markers, segments }) {
  return segments.flatMap((segment, i) => {
    const [a, b] = [markers[i], markers[i + 1]];
    if (!near(a.y, b.y)) return segment.width < 0.5 ? [] : [`segment ${i + 1} visible entre deux rangées (${segment.width})`];
    const ok = near(segment.left, Math.min(a.x, b.x)) && near(segment.right, Math.max(a.x, b.x)) && near(segment.y, a.y);
    return ok ? [] : [`segment ${i + 1} : ${JSON.stringify(segment)} entre ${a.x},${a.y} et ${b.x},${b.y}`];
  });
}

const CASES = [
  { width: 360, rows: [4, 4] }, { width: 320, rows: [4, 4] }, { width: 390, rows: [8] }, { width: 1440, rows: [8] },
  { width: 360, count: 9, rows: [5, 4] }, { width: 320, count: 12, rows: [6, 6] }, { width: 360, count: 5, rows: [5] }, { width: 320, count: 7, rows: [4, 3] },
  { width: 384, rows: [8] }, { width: 383, rows: [4, 4] }, { width: 360, dir: 'rtl', rows: [4, 4] }, { width: 1440, compact: true, rows: [8] },
];
for (const { rows, ...options } of CASES) {
  const label = `${options.width} px, ${options.count ?? 8} étapes${options.dir ? `, ${options.dir}` : ''}${options.compact ? ', compact' : ''}`;
  const m = await measure(options);
  check(`${label} : la page ne défile pas de côté`, m.scroll <= options.width, `${m.scroll} px`);
  check(`${label} : chaque étape reste dans le fil`, m.items.every((i) => i.left >= m.host.left - 0.5 && i.right <= m.host.right + 0.5), JSON.stringify(m.host));
  check(`${label} : cibles d'au moins 44 × 44 px, sans chevauchement`, m.buttons.length > 0 && m.buttons.every((b, i) => b.width >= 43.9 && b.height >= 44 && m.buttons.every((o, j) => i === j || !near(o.y, b.y) || o.left >= b.right - 0.5 || o.right <= b.left + 0.5)), JSON.stringify(m.buttons));
  check(`${label} : rangées ${rows.join(' + ')}`, JSON.stringify(rowsOf(m.markers).map((r) => r.length)) === JSON.stringify(rows), JSON.stringify(rowsOf(m.markers).map((r) => r.length)));
  check(`${label} : la piste relie les pastilles de chaque rangée`, trackDetail(m).length === 0, trackDetail(m).join(' | '));
}

await browser.close();
server.close();
process.exit(failures ? 1 : 0);
