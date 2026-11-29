// lc-card-stack et lc-list-editor triable en navigateur réel (spec 2026-12-pile-et-liste-triable, §9) : le doigt avance et recule la pile,
// au bout la page défile (CA-2, CA-6b) ; un vrai glisser par la poignée réordonne la liste (CA-10).
//   node tools/qa/card-stack-sortable-browser.mjs      Storybook statique (STORYBOOK_DIR ou dist/storybook)
// Stories : QA/Layout/Card stack acceptance (`#stack`, 5 liens), QA/Forms/List editor sortable acceptance (`#order`, `#moves`).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const url = (id) => `${server.base}/iframe.html?id=${id}&viewMode=story`;

/** Glisse un doigt réel (CDP) de (x, y0) à (x, y1) en 10 pas. */
async function swipe(page, cdp, x, y0, y1) {
  const point = (y) => [{ x, y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(y0) });
  for (let i = 1; i <= 10; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(y0 + ((y1 - y0) * i) / 10) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(400);
}

{
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await page.goto(url('qa-layout-card-stack-acceptance--stack'));
  await page.waitForSelector('#stack [lcCardStackItem]', { timeout: 20000 });
  const hidden = () => page.$$eval('#stack [lcCardStackItem]', (els) => els.map((e) => e.hasAttribute('inert')));
  const box = await (await page.$('#stack')).boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  check(eq(await hidden(), [false, false, false, true, true]), 'CA-2 repos : 3 rangées visibles, 2 cartes empilées inert', JSON.stringify(await hidden()));
  await swipe(page, cdp, x, y + 30, y - 30);
  check(eq(await hidden(), [true, false, false, false, true]), 'CA-2 doigt vers le haut : la pile avance d\'une rangée', JSON.stringify(await hidden()));
  await swipe(page, cdp, x, y - 30, y + 30);
  check(eq(await hidden(), [false, false, false, true, true]), 'CA-2 doigt vers le bas : la pile recule d\'une rangée', JSON.stringify(await hidden()));
  const scrolled = () => page.evaluate(() => window.scrollY);
  await swipe(page, cdp, x, y + 30, y - 30);
  await swipe(page, cdp, x, y + 30, y - 30);
  const end = await hidden();
  const before = await scrolled();
  await swipe(page, cdp, x, y + 30, y - 30);
  check(eq(await hidden(), end) && (await scrolled()) > before, 'CA-2 au bout : la pile ne bouge plus et la page défile', `inert=${JSON.stringify(await hidden())} scrollY ${before} -> ${await scrolled()}`);
  await context.close();
}

{
  const context = await browser.newContext({ viewport: { width: 1100, height: 800 } });
  const page = await context.newPage();
  await page.goto(url('qa-forms-list-editor-sortable-acceptance--sortable'));
  await page.waitForSelector('.lc-list-editor__row .cdk-drag-handle', { timeout: 20000 });
  const handles = page.locator('.lc-list-editor__row .cdk-drag-handle');
  const from = await handles.nth(0).boundingBox();
  const to = await page.locator('.lc-list-editor__row').nth(2).boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2, from.y + 20, { steps: 5 });
  await page.mouse.move(from.x + from.width / 2, to.y + to.height - 4, { steps: 15 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const order = await page.textContent('#order');
  const moves = await page.textContent('#moves');
  check(order === 'b,c,a' && moves === '1', 'CA-10 vrai glisser par la poignée : la première ligne passe en dernier, un seul move', `ordre=${order} moves=${moves}`);
  await context.close();
}

await browser.close();
server?.close();
process.exit(failures > 0 ? 1 : 0);
