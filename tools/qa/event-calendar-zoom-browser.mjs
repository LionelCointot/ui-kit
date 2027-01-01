// Le zoom de `lc-event-calendar` qui suit le geste (docs/specs/2027-01-zoom-qui-suit-les-doigts.md, CA-70 à CA-80) sur le rendu réel. Chromium seul : doigts et trace par CDP.
//   node tools/qa/event-calendar-zoom-browser.mjs   Storybook statique (STORYBOOK_DIR ou dist/storybook) ; QA_STEP=<expression> : les seules étapes dont le libellé correspond.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './launch.mjs';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const j = JSON.stringify;
const PHONE = 'qa-calendar-zoom--phone', WIDE = 'calendar-event-calendar--playground';
const LIVE = ':is(lc-calendar-month, lc-calendar-months, .lc-event-calendar__periods)'; // la vraie vue, pas l'image du zoom
const DAY = '2026-12-16', X = 200, Y = 430;

/** Une étape qui échoue (élément absent, délai) devient un KO et la suite continue. */
const step = async (label, { story = PHONE, args, motion = 'no-preference', width = 390, height = 844, touch = true }, run) => {
  if (process.env.QA_STEP && !new RegExp(process.env.QA_STEP).test(label)) return;
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: motion, ...(touch && { hasTouch: true, isMobile: true }) });
  const errors = [];
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror', (error) => errors.push(String(error.message)));
    await page.goto(`${server.base}/iframe.html?id=${story}&viewMode=story`);
    await page.waitForFunction(() => ['finished', 'errored'].includes(window.__STORYBOOK_PREVIEW__?.currentRender?.phase));
    if (args) await page.evaluate((change) => window.__STORYBOOK_PREVIEW__.channel.emit('updateStoryArgs', change), { storyId: story, updatedArgs: args });
    await page.waitForTimeout(150);
    await calm(page, 400); // l'image du prochain pincement se prépare 250 ms après le dernier changement
    const cdp = await context.newCDPSession(page);
    const send = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const two = (far, y = Y) => [{ x: X, y: y - far / 2, id: 1 }, { x: X, y: y + far / 2, id: 2 }];
    /** Les doigts vont de `from` à `to` px d'écart, sans se lever. */
    const spread = async (from, to, { steps = 14, wait = 16, y } = {}) => {
      for (let i = 1; i <= steps; i += 1) {
        await send('touchMove', two(from * (to / from) ** (i / steps), y));
        await page.waitForTimeout(wait);
      }
    };
    await run({ page, cdp, send, two, spread, said: () => page.evaluate(() => window.__qaZoom ?? []) });
    check(errors.length === 0, `${label} : aucune erreur dans la page`, j(errors.slice(0, 2)));
  } catch (error) {
    check(false, label, String(error.message).split('\n')[0]);
  }
  await context.close();
};
/** Sur l'image du zoom : haut du numéro de ces jours. */
const tops = (page, dates) => page.evaluate((dates) => dates.map((date) => {
  const day = [...document.querySelectorAll(`lc-calendar-zoom-stage [data-part="numbers"] [data-day="${date}"]`)][0];
  return day ? day.getBoundingClientRect().top : null;
}), dates);
const zooming = (page) => page.evaluate(() => document.querySelectorAll('.lc-event-calendar--zooming').length === 1);
const settled = (page) => page.waitForFunction(() => !document.querySelector('.lc-event-calendar--zooming'), null, { timeout: 4000 }).then(() => calm(page, 200));
const view = (page) => page.evaluate((live) => {
  const host = document.querySelector('lc-event-calendar');
  const columns = host.querySelectorAll(`${live} [data-period]:not([data-period="aside"]) .lc-event-calendar__column[data-date], ${live}[data-period] .lc-event-calendar__column[data-date]`).length;
  return columns === 7 ? 'week' : columns ? 'day' : 'month';
}, LIVE);

await step('CA-70 suivi', { args: { density: 'dots' } }, async ({ page, send, two, spread, said }) => {
  await send('touchStart', two(100));
  const heights = [];
  for (const far of [100, 112, 125, 140, 155, 155, 140, 125, 112, 100]) {
    await send('touchMove', two(far));
    await page.waitForTimeout(120); // plus que l'image d'avance : l'image est celle des doigts
    const [a, b] = await tops(page, ['2026-12-14', '2026-12-21']);
    heights.push(b - a);
  }
  check(heights.slice(1, 5).every((h, i) => h > heights[i] + 1), 'CA-70 écarter : la semaine grandit à chaque déplacement', j(heights));
  check(heights.slice(0, 5).every((h, i) => Math.abs(h - heights[9 - i]) <= 1), 'CA-71 resserrer : le même chemin à l\'envers, au même écart la même hauteur', j(heights));
  const before = await tops(page, ['2026-12-14', '2026-12-21']);
  await page.waitForTimeout(500);
  check(j(before) === j(await tops(page, ['2026-12-14', '2026-12-21'])), 'CA-70 doigts arrêtés : plus rien ne bouge', j(before));
  await send('touchEnd');
  await settled(page);
  check((await said()).length === 0, 'CA-72 revenu d\'où il était parti : rien n\'est émis', j(await said()));
  await send('touchStart', two(100));
  await page.waitForTimeout(80);
  // La semaine sous les doigts, et la part de sa hauteur qu'ils tiennent.
  const held = () => page.evaluate((y) => {
    const tops = [...document.querySelectorAll('lc-calendar-zoom-stage [data-part="numbers"]')].map((e) => [e.querySelector('[data-day]').dataset.day, e.getBoundingClientRect().top]).sort((a, b) => a[1] - b[1]);
    const at = tops.findLastIndex(([, top]) => top <= y);
    return [tops[at][0], (y - tops[at][1]) / (tops[at + 1][1] - tops[at][1])];
  }, Y);
  const first = await held();
  await spread(100, 150);
  await page.waitForTimeout(80);
  const last = await held();
  check(first[0] === last[0] && Math.abs(first[1] - last[1]) < 0.02, 'CA-71 la semaine sous les doigts y reste, au même endroit de sa hauteur', j([first, last]));
  check((await said()).length === 0, 'CA-72 rien n\'est émis tant que les doigts sont posés', j(await said()));
  await send('touchEnd');
  await settled(page);
});

for (const [from, to, end] of [['dots', 'bars', 128], ['bars', 'titles', 130], ['titles', 'dots', 52]]) {
  await step(`CA-72 pose ${from} ${to}`, { args: { density: from } }, async ({ page, send, two, spread, said }) => {
    await send('touchStart', two(100));
    await spread(100, end);
    await page.waitForTimeout(150);
    await send('touchEnd');
    await page.waitForTimeout(100);
    // La fin du trajet, avant que la vraie vue remplace l'image.
    const days = ['2026-12-14', '2026-12-21'];
    await page.evaluate(() => { for (const a of document.getAnimations()) if (a.effect.target.closest('lc-calendar-zoom-stage')) { a.pause(); a.currentTime = a.effect.getComputedTiming().duration - 0.01; } });
    await page.waitForTimeout(400);
    const image = await tops(page, days);
    await page.evaluate(() => { for (const a of document.getAnimations()) if (a.playState === 'paused') a.play(); });
    await settled(page);
    const real = await page.evaluate((days) => days.map((day) => document.querySelector(`lc-calendar-months [data-date="${day}"] .lc-event-calendar__day`).getBoundingClientRect().top), days);
    check(image.every((top, i) => Math.abs(top - real[i]) <= 1), `CA-72 de ${from} à ${to} : la vraie vue prend la place exacte de l'image`, j({ image, real }));
    check(j(await said()) === j([`density:${to}`]), `CA-72 de ${from} à ${to} : la densité change une fois, rien d'autre`, j(await said()));
  });
}

await step('CA-73 aller et retour', { args: { density: 'dots' } }, async ({ page, send, two, spread, said }) => {
  await send('touchStart', two(70));
  await spread(70, 560, { steps: 24 });
  await send('touchEnd');
  await settled(page);
  const [date, level] = await said();
  check(/^date:2026-12-1\d$/.test(date) && level === 'view:day' && (await view(page)) === 'day', 'CA-73 un seul geste va des points au jour visé', j(await said()));
  await calm(page, 400);
  await send('touchStart', two(560));
  await spread(560, 70, { steps: 24 });
  await send('touchEnd');
  await settled(page);
  check((await said()).at(-1) === 'view:month' && (await view(page)) === 'month', 'CA-73 et du jour aux points', j(await said()));
  const back = await said();
  check(back.length === 3, 'CA-73 deux gestes, trois changements : date, vue, vue', j(back));
  const chosen = await page.evaluate((day) => { const b = document.querySelector(`lc-calendar-months [data-date="${day}"]`)?.getBoundingClientRect(); return b && b.top > 0 && b.bottom < innerHeight; }, date.slice(5));
  check(chosen, 'CA-71 au retour, le jour quitté est à l\'écran', String(chosen));
  check((await page.evaluate(() => visualViewport.scale)) === 1, 'CA-75 la page ne s\'est jamais agrandie', 'agrandie');
});

await step('CA-80 ancien zoom', { args: { density: 'dots' } }, async ({ page, send, two, spread }) => {
  await send('touchStart', two(100));
  await spread(100, 128);
  await send('touchEnd');
  await settled(page);
  for (const change of [{ view: 'day' }, { date: '2027-06-10' }, { view: 'month' }]) {
    await page.evaluate((change) => window.__STORYBOOK_PREVIEW__.channel.emit('updateStoryArgs', change), { storyId: PHONE, updatedArgs: change });
    await page.waitForTimeout(150);
    await calm(page, 300);
  }
  const seen = await page.evaluate(() => { const b = document.querySelector('lc-calendar-months [data-date="2027-06-10"]')?.getBoundingClientRect(); return Boolean(b && b.top > 0 && b.bottom <= innerHeight); });
  check(seen, 'CA-80 le mois rouvert plus tard montre le jour choisi, pas l\'endroit du dernier pincement', String(seen));
});

await step('CA-73 par la semaine', { args: { density: 'titles', zoomViews: ['month', 'week', 'day'] } }, async ({ page, send, two, spread, said }) => {
  await send('touchStart', two(90));
  await spread(90, 400, { steps: 20 });
  await send('touchEnd');
  await settled(page);
  check((await said()).includes('view:week') && (await view(page)) === 'week', 'CA-73 `zoomViews` avec la semaine : au-delà des titres, la semaine', j(await said()));
  await calm(page, 400);
  await send('touchStart', two(100));
  await spread(100, 320, { steps: 20 });
  await send('touchEnd');
  await calm(page, 400);
  check((await said()).at(-1) === 'view:day', 'CA-73 puis le jour', j(await said()));
});

await step('CA-74 reprise', { args: { density: 'dots' } }, async ({ page, send, two, spread, said }) => {
  await send('touchStart', two(80));
  await spread(80, 200);
  await send('touchEnd');
  await page.waitForTimeout(120);
  await page.evaluate(() => {
    const day = document.querySelector('lc-calendar-zoom-stage [data-part="numbers"]:has([data-day="2026-12-14"])');
    window.__qaAt = () => day.getBoundingClientRect().top;
    // Lue juste avant que le composant arrête la pose, puis juste après : aucune image entre les deux.
    window.__qaCaught = new Promise((resolve) => addEventListener('touchstart', () => { const before = window.__qaAt(); setTimeout(() => resolve([before, window.__qaAt()])); }, { capture: true, once: true }));
  });
  await send('touchStart', two(120));
  const [flying, caught] = await page.evaluate(() => window.__qaCaught);
  await page.waitForTimeout(200);
  const later = await page.evaluate(() => window.__qaAt());
  check((await zooming(page)) && Math.abs(caught - flying) <= 2 && Math.abs(later - caught) <= 1, 'CA-74 deux doigts posés pendant la pose la reprennent où elle en est', j({ flying, caught, later }));
  await spread(120, 50);
  await send('touchEnd');
  await settled(page);
  check((await said()).at(-1) === 'density:dots', 'CA-74 le geste inverse ramène aux points', j(await said()));
  await calm(page, 400);
  await send('touchStart', two(80));
  await spread(80, 200);
  await send('touchEnd');
  await page.waitForTimeout(100);
  await send('touchStart', [{ x: X, y: Y, id: 7 }]);
  const held = (await tops(page, ['2026-12-14']))[0];
  await page.waitForTimeout(400);
  check((await zooming(page)) && Math.abs((await tops(page, ['2026-12-14']))[0] - held) <= 1, 'CA-74 un seul doigt suffit à arrêter la pose', String(held));
  await send('touchEnd');
  await settled(page);
  check((await said()).at(-1).startsWith('density:') && !(await zooming(page)), 'CA-74 levé, elle finit où elle allait, sans toucher le jour qui est dessous', j(await said()));
});

await step('CA-75 bornes', { args: { density: 'dots' } }, async ({ page, send, two, spread, said }) => {
  const height = async () => { const [a, b] = await tops(page, ['2026-12-14', '2026-12-21']); return b - a; };
  await send('touchStart', two(300));
  await page.waitForTimeout(80);
  const rest = await height();
  await spread(300, 150);
  await page.waitForTimeout(120);
  const near = await height();
  await spread(150, 60);
  await page.waitForTimeout(120);
  const far = await height();
  check(near < rest && near > rest * 0.6 && far > rest * 0.7 && far <= near, 'CA-75 au plus large, resserrer encore résiste de plus en plus', j({ rest, near, far }));
  await send('touchEnd');
  await settled(page);
  check((await said()).length === 0, 'CA-75 et revient, sans rien émettre', j(await said()));
});

for (const [name, args, from, to] of [['des points au jour', { density: 'dots' }, 70, 560], ['du jour aux points', { view: 'day' }, 560, 70]]) {
  await step(`CA-76 ${name}`, { args }, async ({ page, cdp, send, two, spread }) => {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
    const events = [];
    cdp.on('Tracing.dataCollected', ({ value }) => events.push(...value));
    const done = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve));
    await send('touchStart', two(from));
    await page.waitForTimeout(600);
    await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'blink.user_timing'] } });
    await page.evaluate(() => performance.mark('qa-start'));
    await spread(from, to, { steps: 60, wait: 8 });
    await page.evaluate(() => performance.mark('qa-end'));
    await cdp.send('Tracing.end');
    await done;
    await send('touchEnd');
    const at = (name) => events.find((event) => event.name === name).ts;
    const inside = events.filter((event) => event.ts > at('qa-start') && event.ts < at('qa-end'));
    const count = (name) => inside.filter((event) => event.name === name).length;
    check(count('FireAnimationFrame') > 30, `CA-76 ${name} : la trace couvre le geste`, String(count('FireAnimationFrame')));
    check(count('Layout') === 0 && count('Paint') === 0, `CA-76 ${name}, processeur ralenti six fois : aucune mise en page, aucun repaint`, j({ layout: count('Layout'), paint: count('Paint') }));
  });
}

/** Calendrier large : où en est le trajet, d'après un numéro qui voyage. */
const wide = (label, args, run) => step(label, { story: WIDE, width: 1280, height: 900, touch: false, args: { view: 'month', date: '2026-12-14', events: [], zoomable: true, ...args } }, run);
const number = (page, day) => page.evaluate((day) => [...document.querySelectorAll(`[data-date="${day}"] .lc-event-calendar__number`)].at(-1)?.getBoundingClientRect().top ?? null, day);
/** Un pavé tactile sous le pointeur. Pas `mouse.wheel` : Playwright y met toujours la marque d'un cran de souris (`wheelDelta` 120). */
const pad = (page, { x, y }, deltas, more = {}) => page.evaluate(async ({ x, y, deltas, more }) => {
  for (const deltaY of deltas) {
    document.elementFromPoint(x, y).dispatchEvent(new WheelEvent('wheel', { deltaY, wheelDeltaY: -3 * deltaY, clientX: x, clientY: y, bubbles: true, cancelable: true, ...more }));
    await new Promise((resolve) => setTimeout(resolve, 16));
  }
}, { x, y, deltas, more });
const middle = ({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 });
await wide('CA-77 molette continue', {}, async ({ page }) => {
  const cell = await page.locator('[role=gridcell][data-date="2026-12-23"]').boundingBox();
  const at = middle(cell);
  const start = await number(page, '2026-12-23');
  const seen = [];
  for (let i = 0; i < 5; i += 1) { await pad(page, at, [-14, -14]); seen.push(await number(page, '2026-12-23')); }
  check(seen.every((top, i) => top !== null && top < (i ? seen[i - 1] : start)), 'CA-77 au pavé, le jour visé monte avec le geste', j({ start, seen }));
  await pad(page, at, Array(10).fill(14));
  await page.waitForTimeout(1300);
  check((await view(page)) === 'month' && Math.abs((await number(page, '2026-12-23')) - start) <= 1, 'CA-77 revenu en arrière dans le même geste : le mois, à sa place', j([await view(page), start, await number(page, '2026-12-23')]));
  const left = await page.evaluate(() => document.querySelectorAll('[data-lc-zoom-box], [data-period="left"], lc-event-calendar > [inert]').length);
  check(left === 0, 'CA-80 rien de l\'autre vue ne reste', String(left));
  await pad(page, at, Array(14).fill(-16));
  await page.waitForTimeout(1300);
  check((await view(page)) === 'week', 'CA-77 mené au bout : la semaine', await view(page));
});
await wide('CA-77 pincement du pavé', {}, async ({ page }) => {
  const cell = await page.locator('[role=gridcell][data-date="2026-12-09"]').boundingBox();
  await pad(page, middle(cell), Array(16).fill(-6), { ctrlKey: true });
  await page.waitForTimeout(1300);
  check((await view(page)) === 'week', 'CA-77 pincer au pavé entre dans la semaine visée', await view(page));
  await pad(page, middle(cell), Array(16).fill(6), { ctrlKey: true });
  await page.waitForTimeout(1300);
  check((await view(page)) === 'month', 'CA-77 et en ressort', await view(page));
});

await step('CA-78 mouvement réduit', { args: { density: 'titles' }, motion: 'reduce' }, async ({ page, send, two, spread, said }) => {
  await send('touchStart', two(100));
  await spread(100, 260);
  check(!(await zooming(page)) && (await said()).length === 0, 'CA-78 mouvement réduit : rien ne bouge sous les doigts', j(await said()));
  await send('touchEnd');
  const moving = await page.evaluate(async () => {
    const seen = new Set();
    for (let i = 0; i < 20; i += 1) {
      for (const a of document.getAnimations()) if (a.effect.getComputedTiming().duration > 1) for (const frame of a.effect.getKeyframes()) for (const key of Object.keys(frame)) if (['transform', 'translate', 'scale'].includes(key) && !['none', '0px', '0 0'].includes(frame[key])) seen.add(`${key} ${frame[key]}`);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    return [...seen];
  });
  await calm(page, 300);
  check(moving.length === 0, 'CA-78 au lâcher, au plus un fondu', j(moving));
  check((await said()).at(-1) === 'view:day', 'CA-78 le geste change quand même de niveau', j(await said()));
});

for (const height of [360, 560, 900]) {
  await step(`CA-79 hauteurs ${height}`, { height }, async ({ page }) => {
    const rows = [];
    for (const density of ['dots', 'bars', 'titles']) {
      await page.evaluate((change) => window.__STORYBOOK_PREVIEW__.channel.emit('updateStoryArgs', change), { storyId: PHONE, updatedArgs: { density } });
      await page.waitForTimeout(200);
      await calm(page, 200);
      rows.push(await page.evaluate(() => { const [a, b] = ['2026-12-07', '2026-12-14'].map((day) => document.querySelector(`lc-calendar-months [data-date="${day}"]`).getBoundingClientRect().top); return b - a; }));
    }
    check(rows[0] < rows[1] && rows[1] < rows[2], `CA-79 à ${height} px de haut : points, puis barres, puis titres, toujours plus haut`, j(rows));
    const bars = await page.evaluate(() => { const box = document.querySelector('lc-calendar-months .lc-event-calendar__tags-more')?.getBoundingClientRect(); const cell = document.querySelector('lc-calendar-months .lc-event-calendar__tags-more')?.closest('[data-date]').getBoundingClientRect(); return box && cell.bottom - box.bottom; });
    check(bars === undefined || bars >= 0, `CA-79 à ${height} px de haut : « + n » reste dans sa case`, String(bars));
  });
}
await step('CA-79 barres visibles', { args: { density: 'bars' } }, async ({ page }) => {
  const colors = await page.evaluate(() => [...document.querySelectorAll('lc-calendar-months .lc-event-calendar__tag')].map((e) => getComputedStyle(e).backgroundColor));
  check(colors.length > 0 && !colors.includes('rgba(0, 0, 0, 0)'), 'CA-79 en barres, chaque barre a sa couleur', j([...new Set(colors)]));
});

await step('CA-80 après le geste', { args: { density: 'dots' } }, async ({ page, send, two, spread, said }) => {
  await page.locator(`lc-calendar-months [data-date="${DAY}"] button`).focus();
  await send('touchStart', two(100));
  await spread(100, 150);
  check((await page.evaluate(() => document.activeElement.closest('[data-date]')?.dataset.date)) === DAY, 'CA-80 le focus reste sur son jour pendant le geste', 'parti');
  await send('touchEnd');
  await settled(page);
  const shown = await page.evaluate(() => [...document.querySelectorAll('lc-calendar-zoom-stage')].filter((e) => getComputedStyle(e).contentVisibility !== 'hidden').length);
  check(shown === 0, 'CA-80 rien de l\'image n\'est encore montré', String(shown));
  check((await page.evaluate(() => document.activeElement.closest('[data-date]')?.dataset.date)) === DAY, 'CA-80 et après', 'parti');
  await page.locator('lc-calendar-months [data-date="2026-12-15"] button').tap();
  check((await said()).at(-1) === 'date:2026-12-15', 'CA-80 toucher un jour le choisit', j(await said()));
  const before = await page.evaluate(() => document.querySelector('lc-calendar-months .lc-event-calendar__months').scrollTop);
  await send('touchStart', [{ x: X, y: 600, id: 1 }]);
  for (let y = 600; y > 300; y -= 30) { await send('touchMove', [{ x: X, y, id: 1 }]); await page.waitForTimeout(16); }
  await send('touchEnd');
  await page.waitForTimeout(500);
  check((await page.evaluate(() => document.querySelector('lc-calendar-months .lc-event-calendar__months').scrollTop)) > before + 100, 'CA-80 un doigt fait toujours défiler les mois', String(before));
  await calm(page, 500);
  await send('touchStart', two(100));
  await page.waitForTimeout(80);
  const gap = await page.evaluate((y) => {
    const cell = [...document.querySelectorAll('lc-calendar-months [data-date]')].find((e) => { const b = e.getBoundingClientRect(); return b.top < y && b.bottom > y; });
    const image = document.querySelector(`lc-calendar-zoom-stage [data-part="numbers"] [data-day="${cell.dataset.date}"]`);
    return image ? image.getBoundingClientRect().top - cell.getBoundingClientRect().top : null;
  }, Y);
  check(gap !== null && Math.abs(gap) <= 1, 'CA-80 pincer après avoir défilé : l\'image est celle de l\'écran', String(gap));
  await send('touchEnd');
});

await browser.close();
server.close?.();
console.log(failures ? `${failures} KO` : 'tout est OK');
process.exit(failures ? 1 : 0);
