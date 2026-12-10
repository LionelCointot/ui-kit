// Contour de focus au clavier seulement (docs/specs/2026-12-effets-et-decor.md, écart T12 « contour de focus ») : après un clic ou un appui du doigt, le focus
// que le code remet au déclencheur (fermeture d'une feuille, d'un menu, d'un dialogue) n'a aucun contour ; au clavier (Tab, Échap), le contour est là et suit la forme de l'élément.
//   node tools/qa/focus-modality-browser.mjs     Storybook statique (STORYBOOK_DIR ou dist/storybook) ; BASE=http://… pour un Storybook déjà lancé
// Story : QA/Overlays/Focus modality (`qa-overlays-focus-modality--acceptance`). Chaque scénario pointeur commence par une touche Tab : la personne a déjà utilisé le clavier,
// cas où le navigateur rend `:focus-visible` à un focus posé par le code (WebKit le fait même sans cela : non prouvable ici, WebKit n'est pas installé sur ce poste).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';
import { calm } from './wait.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const STORY = 'qa-overlays-focus-modality--acceptance';

async function open(mode) {
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: mode === 'touch' });
  const page = await context.newPage();
  await page.goto(`${base}/iframe.html?id=${STORY}&viewMode=story`);
  await page.waitForSelector('#open-sheet', { timeout: 20000 });
  await page.keyboard.press('Tab'); // la personne a déjà utilisé le clavier
  return { context, page };
}
const act = (page, mode, selector) => (mode === 'touch' ? page.tap(selector) : page.click(selector));
const press = (page, mode, x, y) => (mode === 'touch' ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));

/** Élément actif, contour dessiné (sur lui, ses parents ou ses enfants : piste de l'interrupteur, cadre d'un champ) et rayon de l'élément qui le porte. */
const state = (page) => page.evaluate(() => {
  const active = document.activeElement;
  const drawn = (e) => { const s = getComputedStyle(e); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 ? e : null; };
  const holder = [active, ...active.querySelectorAll('*'), ...Array.from({ length: 4 }, (_, i) => { let e = active; for (let k = 0; k <= i && e; k++) e = e.parentElement; return e; })].filter(Boolean).map(drawn).find(Boolean);
  const box = holder?.getBoundingClientRect();
  return { id: active.id || active.closest('[id]')?.id, ring: !!holder, radius: holder ? parseFloat(getComputedStyle(holder).borderTopLeftRadius) : 0, height: box?.height ?? 0, modality: document.documentElement.dataset.lcModality ?? null };
});
const settle = async (page) => { await calm(page); await page.waitForTimeout(150); };

// Pointeur (souris, toucher) : aucun contour après le retour du focus.
for (const mode of ['mouse', 'touch']) {
  const label = mode === 'touch' ? 'toucher' : 'souris';
  let ctx = await open(mode);
  await act(ctx.page, mode, '#open-sheet');
  await ctx.page.waitForSelector('lc-sheet dialog[open]'); await settle(ctx.page);
  await act(ctx.page, mode, '.lc-sheet__close'); await settle(ctx.page);
  let s = await state(ctx.page);
  check(s.id === 'open-sheet' && !s.ring, `${label} : fermer la feuille par la croix rend le focus au déclencheur, sans contour`, JSON.stringify(s));
  await ctx.context.close();

  ctx = await open(mode);
  await act(ctx.page, mode, '#info');
  await ctx.page.waitForSelector('lc-sheet dialog[open]'); await settle(ctx.page);
  await act(ctx.page, mode, '.lc-sheet__close'); await settle(ctx.page);
  s = await state(ctx.page);
  check(s.id === 'info' && !s.ring, `${label} : bouton d'icône rond, retour du focus sans contour`, JSON.stringify(s));
  await ctx.context.close();

  ctx = await open(mode);
  await act(ctx.page, mode, '#menu-trigger');
  await ctx.page.waitForSelector('#menu-item'); await settle(ctx.page);
  await act(ctx.page, mode, '#menu-item'); await settle(ctx.page);
  s = await state(ctx.page);
  check(s.id === 'menu-trigger' && !s.ring, `${label} : choisir un item du menu rend le focus au déclencheur, sans contour`, JSON.stringify(s));
  await ctx.context.close();

  for (const [trigger, target, what] of [['#plain-info', 'info', 'bouton rond'], ['#plain-sw', 'sw', 'interrupteur'], ['#plain-cb', 'cb', 'case'], ['#plain-pw-eye', 'pw', 'bouton de l\'œil, dans le cadre d\'un champ'], ['#script-btn', 'info', 'bouton rond (depuis un bouton)']]) {
    ctx = await open(mode);
    await act(ctx.page, mode, trigger); await settle(ctx.page);
    s = await state(ctx.page);
    check(s.id === target && !s.ring, `${label} : focus remis par le code après un appui sur ${trigger}, sur ${what} : sans contour`, JSON.stringify(s));
    await ctx.context.close();
  }

  ctx = await open(mode);
  await act(ctx.page, mode, '#open-dialog');
  await ctx.page.waitForSelector('[role="dialog"]'); await settle(ctx.page);
  await press(ctx.page, mode, 6, 6); await settle(ctx.page);
  s = await state(ctx.page);
  check(s.id === 'open-dialog' && !s.ring, `${label} : fermer le dialogue par le fond rend le focus au déclencheur, sans contour`, JSON.stringify(s));
  await ctx.context.close();

  ctx = await open(mode);
  for (const id of ['sw', 'cb']) {
    await act(ctx.page, mode, `#${id}`); await settle(ctx.page);
    s = await state(ctx.page);
    check(!s.ring, `${label} : #${id} (${id === 'sw' ? 'interrupteur' : 'case'}) sans contour`, JSON.stringify(s));
  }
  // Champ de texte : au doigt, sans contour (le curseur et le clavier du téléphone suffisent) ; à la souris, avec (voir quel champ est actif).
  await act(ctx.page, mode, '#text'); await settle(ctx.page);
  s = await state(ctx.page);
  check(s.id === 'text' && s.ring === (mode === 'mouse'), `${label} : le champ de texte ${mode === 'mouse' ? 'garde' : 'n\'a pas de'} contour`, JSON.stringify(s));
  await ctx.context.close();

  // Boîte de saisie de message : appui sur la zone, frappe, envoi.
  ctx = await open(mode);
  const withRing = mode === 'mouse';
  await act(ctx.page, mode, '#composer textarea'); await settle(ctx.page);
  s = await state(ctx.page);
  check(s.ring === withRing, `${label} : boîte de saisie, appui sur la zone : ${withRing ? 'contour' : 'sans contour'}`, JSON.stringify(s));
  await ctx.page.keyboard.type('Bonjour'); await settle(ctx.page);
  s = await state(ctx.page);
  check(s.ring === withRing, `${label} : boîte de saisie, pendant la frappe : ${withRing ? 'contour' : 'sans contour'}`, JSON.stringify(s));
  await act(ctx.page, mode, '#composer .lc-message-composer__send'); await settle(ctx.page);
  s = await state(ctx.page);
  check(await ctx.page.inputValue('#composer textarea') === '' && s.ring === (withRing && (await ctx.page.evaluate(() => document.activeElement?.matches('textarea')))), `${label} : boîte de saisie, après l'envoi : ${withRing ? 'contour tant que la zone a le focus' : 'sans contour'}`, JSON.stringify(s));
  await ctx.context.close();
}

// Clavier : contour là, de la forme de l'élément ; Échap rend le contour au déclencheur.
{
  const { context, page } = await open('keyboard');
  for (const id of ['open-sheet', 'info', 'menu-trigger', 'open-dialog', 'sw', 'cb', 'text']) {
    await page.focus(`#${id}`); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await settle(page);
    const s = await state(page);
    check(s.id === id && s.ring && s.modality === 'keyboard', `clavier : #${id} a son contour`, JSON.stringify(s));
    if (id === 'info') check(s.radius >= s.height / 2 - 1, `clavier : le contour du bouton rond est rond (rayon ${s.radius}, hauteur ${s.height})`);
  }
  await page.focus('#composer textarea'); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await settle(page);
  const sc = await state(page);
  check(sc.ring && sc.modality === 'keyboard', 'clavier : la boîte de saisie a son contour', JSON.stringify(sc));
  for (const [open, id] of [['#open-sheet', 'open-sheet'], ['#info', 'info'], ['#menu-trigger', 'menu-trigger'], ['#open-dialog', 'open-dialog']]) {
    await page.focus(open); await page.keyboard.press('Enter'); await settle(page);
    await page.keyboard.press('Escape'); await settle(page);
    const s = await state(page);
    check(s.id === id && s.ring, `clavier : Échap rend le focus et le contour à #${id}`, JSON.stringify(s));
  }
  await context.close();
}

await browser.close();
server.close();
process.exit(failures ? 1 : 0);
