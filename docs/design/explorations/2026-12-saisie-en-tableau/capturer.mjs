// Captures des maquettes : `PLAYWRIGHT_BROWSERS_PATH=… node capturer.mjs` (Chromium, échelle 2).
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = dirname(fileURLToPath(import.meta.url));
const pages = {
  T1: 'T1-libelle-au-dessus', T2: 'T2-grille-deux-colonnes', T3: 'T3-resume-depliable', T4: 'T4-carte-repliable',
  F1: 'F1-ligne-bouton-droite', F2: 'F2-pastille-et-icones', F3: 'F3-deux-etages',
  C1: 'C1-chevron', C2: 'C2-relief', C3: 'C3-bandeau', C4: 'C4-fleche-et-relief',
  F2b: 'F2b-meme-icone-et-glisser', F2c: 'F2c-plusieurs-fichiers',
  F2cA: 'F2c-A-cartes-empilees', F2cB: 'F2c-B-pile-compacte', F2cC: 'F2c-C-resume-et-panneau', T4b: 'T4b-chevron-a-droite', T4c: 'T4c-chevron-a-gauche-equilibre',
};
// Arguments facultatifs : `node capturer.mjs F2cA F2cB` ne refait que ces dessins (les autres images ne sont pas touchées).
const filtre = process.argv.slice(2);
const browser = await chromium.launch();

async function prendre(cle, largeur, fichier, { dark = false, selecteur = null, hauteur = 800, etat = '', pleinePage = true } = {}) {
  if (filtre.length && !filtre.includes(cle)) return;
  const ctx = await browser.newContext({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 2, hasTouch: largeur < 600 });
  const page = await ctx.newPage();
  await page.goto('file://' + join(dir, pages[cle] + '.html') + (etat ? '?etat=' + etat : ''));
  if (dark) await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await page.evaluate(() => document.fonts.ready);
  const cible = selecteur ? page.locator(selecteur) : page;
  if (selecteur) {
    const b = await cible.boundingBox(); // marge de 16 px : l'anneau de focus et la légende ne sont pas coupés
    await page.screenshot({ path: join(dir, fichier), fullPage: true, clip: { x: Math.max(0, b.x - 16), y: Math.max(0, b.y - 16), width: Math.min(largeur, b.width + 32), height: b.height + 32 } });
  } else await page.screenshot({ path: join(dir, fichier), fullPage: pleinePage });
  const debord = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (debord > 0) console.log('DEBORDEMENT', fichier, debord);
  await ctx.close();
}

for (const k of ['T1', 'T2', 'T3']) await prendre(k, 390, `${k}-390.png`);
await prendre('T1', 1280, 'T-large-1280.png', { selecteur: '#tableau' });
for (const k of ['F1', 'F2', 'F3']) { await prendre(k, 1280, `${k}-1280.png`); await prendre(k, 390, `${k}-390.png`); }
for (const k of ['C1', 'C2', 'C3']) {
  await prendre(k, 1280, `${k}-1280.png`); await prendre(k, 390, `${k}-390.png`);
  await prendre(k, 1280, `${k}-etats.png`, { selecteur: 'section:has(.etats)' });
}
await prendre('T2', 1280, 'T2-sombre-1280.png', { dark: true });
await prendre('T2', 390, 'T2-sombre-390.png', { dark: true });
await prendre('F2', 1280, 'F2-sombre-1280.png', { dark: true });
await prendre('C1', 1280, 'C1-sombre-1280.png', { dark: true });
await prendre('C1', 1280, 'C1-etats-sombre.png', { dark: true, selecteur: 'section:has(.etats)' });
for (const l of [390, 600, 780]) await prendre('T4', l, `T4-deplie-${l}.png`);
await prendre('T4', 390, 'T4-replie-390.png', { etat: 'replie' });
await prendre('T4', 390, 'T4-une-ouverte-390.png', { etat: 'une' });
await prendre('T4', 390, 'T4-sombre-390.png', { dark: true });
await prendre('T4', 390, 'T4-replie-sombre-390.png', { dark: true, etat: 'replie' });
await prendre('C4', 1280, 'C4-etats.png', { selecteur: 'section:has(.etats)' });
await prendre('C4', 1280, 'C4-etats-sombre.png', { dark: true, selecteur: 'section:has(.etats)' });
await prendre('C4', 390, 'C4-390.png');
await prendre('T4b', 390, 'T4b-deplie-390.png');
await prendre('T4b', 390, 'T4b-replie-390.png', { etat: 'replie' });
await prendre('T4b', 390, 'T4b-une-ouverte-390.png', { etat: 'une' });
await prendre('T4b', 780, 'T4b-deplie-780.png');
await prendre('T4b', 390, 'T4b-replie-sombre-390.png', { dark: true, etat: 'replie' });
await prendre('F2b', 1280, 'F2b-1280.png');
await prendre('F2b', 1280, 'F2b-glisser-1280.png', { etat: 'glisser' });
await prendre('F2b', 390, 'F2b-390.png');
await prendre('F2b', 1280, 'F2b-sombre-glisser-1280.png', { dark: true, etat: 'glisser' });
await prendre('F2c', 1280, 'F2c-1280.png');
await prendre('F2c', 390, 'F2c-390.png');
await prendre('F2c', 1280, 'F2c-sombre-1280.png', { dark: true });
await prendre('F2c', 1280, 'F2c-glisser-1280.png', { etat: 'glisser' });
await prendre('T4c', 390, 'T4c-replie-390.png', { etat: 'replie' });
await prendre('T4c', 390, 'T4c-deplie-390.png');
await prendre('T4c', 390, 'T4c-une-ouverte-390.png', { etat: 'une' });
await prendre('T4c', 780, 'T4c-deplie-780.png');
await prendre('T4c', 390, 'T4c-erreur-ouverte-390.png', { etat: 'erreur' });
await prendre('T4c', 390, 'T4c-replie-sombre-390.png', { dark: true, etat: 'replie' });
for (const k of ['F2cA', 'F2cB', 'F2cC']) {
  await prendre(k, 1280, `${k.replace('F2c', 'F2c-')}-1280.png`);
  await prendre(k, 390, `${k.replace('F2c', 'F2c-')}-390.png`);
  await prendre(k, 1280, `${k.replace('F2c', 'F2c-')}-sombre-1280.png`, { dark: true });
  await prendre(k, 1280, `${k.replace('F2c', 'F2c-')}-glisser-1280.png`, { etat: 'glisser' });
}
// Feuille ouverte : capture de la fenêtre (pas de la page entière), la feuille est fixée à la fenêtre.
await prendre('F2cC', 1280, 'F2c-C-panneau-1280.png', { etat: 'panneau', pleinePage: false });
await prendre('F2cC', 390, 'F2c-C-panneau-390.png', { etat: 'panneau', pleinePage: false, hauteur: 844 });
await browser.close();
