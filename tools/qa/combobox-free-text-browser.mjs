// Acceptation navigateur de docs/specs/2026-12-combobox-texte-libre.md (Chromium, Storybook statique dist/storybook ; STORYBOOK_DIR pour une autre construction).
//   node tools/qa/combobox-free-text-browser.mjs
//   CA-12 : dans un form[formRoot], taper « Autre » puis Entrée : le gestionnaire de submit lit la valeur fabriquée dans le modèle.
// Story exigée : Forms/Combobox, name 'Free text' (id forms-combobox--free-text) : un <form [formRoot]>, un lc-combobox avec customValue (valeur { id: 'custom:' + texte, name: texte }),
//   et un élément #submitted dont le texte reste vide jusqu'à l'envoi, puis reçoit JSON.stringify de la valeur du champ lue DANS le gestionnaire de submit (celui de formRoot).
// Écrit AVANT le code (T0) : rouge attendu tant que customValue et la story manquent. Code de sortie 1 au moindre échec. Limite : Chromium seul.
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

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/iframe.html?id=forms-combobox--free-text&viewMode=story`);
  await page.waitForSelector('form input[role="combobox"]', { state: 'attached', timeout: 15000 });
  await calm(page, 100);
  const field = page.locator('form input[role="combobox"]');
  await field.focus();
  await field.fill('Autre');
  await field.press('Enter');
  await calm(page, 300);
  const out = (await page.locator('#submitted').textContent()) ?? '';
  check('CA-12 Entrée dans form[formRoot] : le gestionnaire de submit lit la valeur fabriquée', out.includes('custom:Autre') && out.includes('"name":"Autre"'), out);
  check('CA-12 le champ garde le texte tapé', (await field.inputValue()) === 'Autre');
  check('CA-12 aucune erreur de page', errors.length === 0, errors.join(' | '));
  await ctx.close();
} catch (e) {
  check('CA-12 : exception', false, String(e.message).split('\n')[0]);
}
await browser.close();
await server.close?.();
process.exit(failures ? 1 : 0);
