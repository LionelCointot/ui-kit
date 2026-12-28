// Préfixe et suffixe de lc-form-field (fiche K-03, histoire Forms/Form field « Affixes ») : un ornement est dans la boîte, qui garde la hauteur, la largeur et le
// bord d'un champ sans ornement ; un appui sur lui atteint le champ ; un bouton reste à côté. CAPTURES=<dossier> : 1280 et 360 px, clair et sombre.
//   node tools/qa/affixes-browser.mjs        Storybook statique (STORYBOOK_DIR ou dist/storybook)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';
import { calm } from './wait.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

for (const width of [1280, 360]) {
  for (const theme of ['default', 'dark']) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto(`${server.base}/iframe.html?id=forms-form-field--affixes&viewMode=story&globals=theme:${theme}`);
    await page.waitForSelector('#plain', { timeout: 20000 });
    await page.waitForSelector('.lc-form-field-ornament');
    await calm(page);
    const where = `${width} px, ${theme}`;
    const measures = await page.evaluate(() => {
      const rect = (element) => element.getBoundingClientRect();
      const plain = rect(document.querySelector('#plain'));
      return [...document.querySelectorAll('lc-form-field')].slice(1).filter((field) => !field.querySelector('#bare')).map((field) => {
        const box = rect(field.querySelector('.lc-input, .lc-select, .lc-field'));
        const inner = field.querySelector('input, select');
        const style = getComputedStyle(inner);
        const framed = inner.closest('.lc-field');
        const textStart = rect(inner).x + parseFloat(style.paddingLeft);
        const textEnd = rect(inner).right - parseFloat(style.paddingRight);
        const ornaments = [...field.querySelectorAll('.lc-form-field-ornament')].map((ornament) => {
          const r = rect(ornament);
          const prefix = ornament.matches('[lcPrefix]');
          return {
            inside: r.x >= box.x && r.right <= box.right && r.y >= box.y && r.bottom <= box.bottom,
            clear: prefix ? textStart >= r.right + 4 : textEnd <= r.x - 4,
            
            focusTarget: [r.x + r.width / 2, r.y + r.height / 2],
          };
        });
        const button = field.querySelector('button[lcSuffix]');
        const parts = [...field.querySelectorAll('[lcPrefix], [lcSuffix]')].map(rect);
        const apart = parts.every((a, i) => parts.slice(i + 1).every((b) => a.right <= b.x + 0.5 || b.right <= a.x + 0.5));
        return {
          label: field.querySelector('label').textContent.trim(), sameHeight: Math.abs(box.height - plain.height) < 1,
          sameWidth: Math.abs(box.x - plain.x) < 1 && (button ? true : Math.abs(box.width - plain.width) < 1), ornaments,
          beside: button ? [...field.querySelectorAll('button[lcSuffix]')].every((b) => rect(b).x >= box.right - 0.5 && rect(b).right <= plain.right + 1) : null, apart,
        };
      });
    });
    for (const m of measures) {
      check(m.sameHeight && m.sameWidth, `${where}, ${m.label} : hauteur, bord et largeur d'un champ sans ornement`, JSON.stringify(m));
      check(m.apart, `${where}, ${m.label} : rien ne se superpose`);
      if (m.beside !== null) check(m.beside && m.ornaments.every((o) => o.inside && o.clear), `${where}, ${m.label} : boutons à côté, ornement dans la boîte`, JSON.stringify(m));
      else check(m.ornaments.length > 0 && m.ornaments.every((o) => o.inside && o.clear), `${where}, ${m.label} : ornement dans la boîte, texte après lui`, JSON.stringify(m.ornaments));
    }
    const states = await page.evaluate(() => ({
      option: getComputedStyle(document.querySelector('lc-form-field:has(#unit) [lcSuffix]')).opacity,
      off: getComputedStyle(document.querySelector('lc-form-field:has(#off) [lcPrefix]')).opacity,
      bare: document.querySelector('lc-form-field:has(#bare) .lc-form-field-ornament') === null
        && document.querySelector('lc-form-field:has(#bare) [lcPrefix]').getBoundingClientRect().right <= document.querySelector('#bare').getBoundingClientRect().x,
    }));
    check(states.option === '1' && Number(states.off) < 1, `${where} : atténué par le contrôle désactivé, pas par une option`, JSON.stringify(states));
    check(states.bare, `${where} : devant un champ sans boîte, le préfixe reste à côté`);
    // Un appui sur la loupe place le curseur dans le champ ; la croix native d'une recherche reste atteignable.
    const icon = await page.locator('lc-form-field:has(#search) [lcPrefix]').boundingBox();
    await page.mouse.click(icon.x + icon.width / 2, icon.y + icon.height / 2);
    check(await page.evaluate(() => document.activeElement.id) === 'search', `${where} : toucher la loupe place le curseur dans le champ`);
    await page.keyboard.type('abc');
    const search = await page.locator('#search').boundingBox();
    for (let x = search.x + search.width - 6; x > search.x + search.width - 40 && (await page.inputValue('#search')) !== ''; x -= 4) await page.mouse.click(x, search.y + search.height / 2);
    check(await page.inputValue('#search') === '', `${where} : la croix de la recherche efface`);
    if (process.env.CAPTURES) {
      await page.locator('#plain').blur().catch(() => undefined);
      await page.locator('#search').focus();
      await page.screenshot({ path: path.join(process.env.CAPTURES, `prefixe-${width}-${theme === 'dark' ? 'sombre' : 'clair'}.png`), fullPage: true });
    }
    await context.close();
  }
}

{
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, forcedColors: 'active' });
  const page = await context.newPage();
  await page.goto(`${server.base}/iframe.html?id=forms-form-field--affixes&viewMode=story`);
  await page.waitForSelector('.lc-form-field-ornament', { timeout: 20000 });
  await calm(page);
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.lc-form-field-ornament')).color !== getComputedStyle(document.querySelector('#search')).backgroundColor), 'contraste forcé : l’ornement reste lisible');
  if (process.env.CAPTURES) await page.screenshot({ path: path.join(process.env.CAPTURES, 'prefixe-contraste-force.png'), fullPage: true });
  await context.close();
}

await browser.close();
server.close();
process.exit(failures > 0 ? 1 : 0);
