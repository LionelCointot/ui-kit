// Couleurs de l'en-tête de lc-app-shell (spec 2026-12-cadre-couleurs-d-entete) : CA-1 et CA-2 (rien ne change), puis CA-3 et suivants (T0b). Chromium (WebKit : non prouvé).
// Harnais : tools/qa/cadre-couleurs/ (paramètres d'URL : contrat en tête de src/main.ts).
// CA-1 et CA-2 passent avant et après le code : les valeurs calculées sont comparées à tools/qa/cadre-couleurs/reference.json, capturé sur le code d'avant T1.
//   node tools/qa/cadre-couleurs-browser.mjs [--browser chromium|webkit]   (`npm run build` doit avoir produit dist/ui-angular et packages/tokens/dist)
//   node tools/qa/cadre-couleurs-browser.mjs --capture   réécrit reference.json : seulement sur le code d'avant T1, jamais pour faire passer une régression
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';
import { calm } from './wait.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.join(here, 'cadre-couleurs');
const referenceFile = path.join(app, 'reference.json');
const bypassCss = readFileSync(path.join(app, 'contournement.css'), 'utf8');
const capture = process.argv.includes('--capture');

try {
  execFileSync('npx', ['ng', 'build'], { cwd: app, stdio: 'pipe', encoding: 'utf8' });
} catch (error) {
  console.log(`KO  construction du harnais (dist/ui-angular et packages/tokens/dist à jour ? \`npm run build\`) : ${`${error.stdout}${error.stderr}`.split('\n').filter((l) => /error|erreur/i.test(l)).slice(0, 3).join(' | ')}`);
  process.exit(1);
}

const server = await staticServer(path.join(app, 'dist', 'browser'), { spa: true, base: null });
const { base } = server;
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };

const ROLES = ['surface', 'surface-raised', 'surface-sunken', 'on-surface', 'on-surface-muted', 'on-surface-subtle', 'border', 'line', 'border-strong', 'primary', 'primary-container', 'on-primary', 'on-primary-container', 'focus-ring'];
const VIEWPORTS = { 1280: { width: 1280, height: 720 }, 360: { width: 360, height: 740 } };
const VARIANTS = { base: [], 'header-bg': ['--lc-shell-header-background=#101828'], 'input-bg': ['--lc-input-background=#fde68a'] };

/** Ouvre le harnais (`vars` : propriétés posées sur <html> ; `bypass` : feuille de contournement servie par le banc), une fois le cadre rendu et les animations finies. */
async function open({ theme, viewport, vars = [], bypass = false, extra = '' }) {
  const context = await browser.newContext({ viewport: VIEWPORTS[viewport] ?? viewport, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.route('**/contournement.css', (route) => route.fulfill({ contentType: 'text/css', body: bypassCss }));
  const query = new URLSearchParams([['data-theme', theme], ['bar', ''], ['sub', ''], ...vars.map((v) => ['v', v]), ...(bypass ? [['css', '/contournement.css']] : [])]);
  await page.goto(`${base}/?${query}${extra}`);
  await page.waitForSelector('header.lc-shell__header', { state: 'attached' });
  await calm(page, 250);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  return { context, page };
}

/** Valeurs calculées : les rôles `sys` de couleur et `color` de l'en-tête, de la barre de page et de l'hôte, plus fond, bordure et texte du champ. Chaque valeur est lue par une sonde (`background: var(--jeton)`) puis normalisée en RGBA 8 bits par un canvas. */
const measure = (page) => page.evaluate((roles) => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const rgba = (value) => { context.clearRect(0, 0, 1, 1); context.fillStyle = '#000'; context.fillStyle = value; context.fillRect(0, 0, 1, 1); return [...context.getImageData(0, 0, 1, 1).data].join(','); };
  const scope = (element) => {
    if (!element) return null;
    const probe = document.createElement('span');
    probe.style.transition = 'none'; // une transition de fond renverrait la valeur de départ
    element.append(probe);
    const out = { color: rgba(getComputedStyle(element).color) };
    for (const role of roles) { probe.style.background = `var(--lc-sys-color-${role})`; out[role] = rgba(getComputedStyle(probe).backgroundColor); }
    probe.remove();
    return out;
  };
  const input = document.querySelector('header.lc-shell__header input.qa-input');
  const style = input && getComputedStyle(input);
  return {
    host: scope(document.querySelector('lc-app-shell')),
    header: scope(document.querySelector('header.lc-shell__header')),
    pageBar: scope(document.querySelector('.lc-shell__page-bar')),
    input: style && { background: rgba(style.backgroundColor), border: rgba(style.borderTopColor), color: rgba(style.color) },
    pageBarTop: !!document.querySelector('.lc-shell__page-bar--top'),
  };
}, ROLES);

const results = {};
for (const bypass of [false, true]) {
  for (const theme of ['default', 'dark']) {
    for (const viewport of Object.keys(VIEWPORTS)) {
      for (const [variant, vars] of Object.entries(VARIANTS)) {
        const key = `${bypass ? 'bypass' : 'plain'}/${theme}/${viewport}/${variant}`;
        const { context, page } = await open({ theme, viewport, vars, bypass });
        results[key] = await measure(page);
        await context.close();
      }
    }
  }
}

if (capture) {
  writeFileSync(referenceFile, `${JSON.stringify(results, null, 2)}\n`);
  console.log(`reference.json écrit : ${Object.keys(results).length} cas`);
} else {
  const reference = JSON.parse(readFileSync(referenceFile, 'utf8'));
  const diff = (a, b, at = '') => (a && b && typeof a === 'object' ? [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => diff(a[k], b[k], `${at}/${k}`)) : a === b ? [] : [`${at} ${b} -> ${a}`]);
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  for (const key of Object.keys(results)) {
    const id = key.startsWith('bypass') ? 'CA-2' : 'CA-1';
    const d = diff(results[key], reference[key]);
    check(d.length === 0, `${id} ${key} : valeurs égales à la référence`, d.slice(0, 4).join(' | '));
  }
  for (const key of Object.keys(results).filter((k) => k.startsWith('plain'))) {
    const { host, header, pageBar } = results[key];
    check(same(header, host) && same(pageBar, host), `CA-1 ${key} : rôles et couleur de l'en-tête et de la barre de page égaux à ceux de l'hôte`, `${JSON.stringify({ host, header, pageBar })}`);
  }
  check(Object.keys(reference).length === Object.keys(results).length, 'CA-1 la référence couvre tous les cas', `${Object.keys(reference).length} contre ${Object.keys(results).length}`);
}

await browser.close();
server.close();
console.log(failures ? `\n${failures} échec(s)` : '\nOK');
process.exit(failures ? 1 : 0);
