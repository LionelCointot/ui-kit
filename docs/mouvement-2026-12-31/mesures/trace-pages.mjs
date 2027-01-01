// Trace des mouvements de page (spec 2027-01-mouvement-des-pages, CA-25) : node trace-pages.mjs <dossier du site> [ralenti=4]
// <dossier du site> : dist/browser du banc tools/qa/page-transitions. Une ligne par geste : du toucher à la première image (ms), image la plus longue pendant le mouvement,
// puis mises en page, calculs de style et peintures (nombre, durée) pendant le mouvement (hors première image).
import { chromium } from 'playwright';
import { staticServer } from '../../../tools/qa/static-server.mjs';

const [site, slow = '4'] = process.argv.slice(2);
const { base, close } = await staticServer(site, { spa: true, base: null });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
const calm = () => page.waitForFunction(() => !document.querySelector('[data-lc-page-copy], lc-skeleton') && !document.getAnimations().some((a) => a.playState === 'running' && Number.isFinite(a.effect.getComputedTiming().endTime)), null, { timeout: 8000 }).then(() => page.waitForTimeout(150));
const click = (selector) => page.evaluate((s) => { performance.mark('geste'); document.querySelector(s).click(); }, selector);

async function trace(name, gesture, ms = 520) {
  const events = [];
  const on = ({ value }) => events.push(...value);
  cdp.on('Tracing.dataCollected', on);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: +slow });
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink.user_timing,benchmark' });
  await gesture();
  await page.waitForTimeout(ms + 300);
  const done = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve));
  await cdp.send('Tracing.end');
  await done;
  cdp.off('Tracing.dataCollected', on);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const start = events.find((e) => e.name === 'geste')?.ts;
  const main = events.find((e) => e.name === 'geste');
  const mine = events.filter((e) => e.pid === main.pid && e.tid === main.tid && e.ts >= start).sort((a, b) => a.ts - b.ts);
  const paints = mine.filter((e) => e.name === 'Paint');
  // Première image : fin de la première peinture après le geste.
  const first = paints[0] ? paints[0].ts + (paints[0].dur ?? 0) : start;
  const end = first + ms * 1000;
  const moving = mine.filter((e) => e.ts > first + 20_000 && e.ts < end);
  const tasks = moving.filter((e) => e.name === 'RunTask').map((e) => (e.dur ?? 0) / 1000);
  const ms_ = (n) => Math.round(moving.filter((e) => e.name === n).reduce((sum, e) => sum + (e.dur ?? 0), 0) / 1000);
  const count = (n) => moving.filter((e) => e.name === n).length;
  await calm().catch(() => {});
  return { geste: name, 'départ ms': Math.round((first - start) / 1000), 'tâche max ms': Math.round(Math.max(0, ...tasks)), 'mises en page': count('Layout'), 'calculs de style': count('UpdateLayoutTree'), peintures: count('Paint'), 'mise en page ms': ms_('Layout'), 'peinture ms': ms_('Paint') };
}

const rows = [];
await page.goto(`${base}/folders`);
await page.waitForSelector('#f-3'); await calm();
rows.push(await trace('carte → fiche', () => click('#f-3 a')));
rows.push(await trace('fiche → éléments (aller)', () => click('#to-items')));
rows.push(await trace('éléments → fiche (retour)', () => page.evaluate(() => { performance.mark('geste'); history.back(); })));
rows.push(await trace('fiche → liste (retour à la carte)', () => page.evaluate(() => { performance.mark('geste'); history.back(); })));
await click('#f-3 a'); await calm();
rows.push(await trace('geste au doigt', async () => {
  await page.evaluate(() => performance.mark('geste'));
  const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === null ? [] : [{ x, y: 400 }] });
  await touch('touchStart', 5);
  for (let x = 15; x <= 300; x += 15) { await touch('touchMove', x); await page.waitForTimeout(12); }
  await touch('touchEnd', null);
}, 700));
console.table(rows);
await browser.close(); close();
