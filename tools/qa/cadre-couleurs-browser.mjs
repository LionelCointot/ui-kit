// Couleurs de l'en-tête de lc-app-shell (spec 2026-12-cadre-couleurs-d-entete) : CA-1 et CA-2 (rien ne change), puis CA-3 et suivants (T0b). Chromium (WebKit : non prouvé).
// Harnais : tools/qa/cadre-couleurs/ (paramètres d'URL : contrat en tête de src/main.ts).
// CA-1 et CA-2 passent avant et après le code : les valeurs calculées sont comparées à tools/qa/cadre-couleurs/reference.json, capturé sur le code d'avant T1.
//   node tools/qa/cadre-couleurs-browser.mjs [--browser chromium|webkit]   (`npm run build` doit avoir produit dist/ui-angular et packages/tokens/dist)
//   node tools/qa/cadre-couleurs-browser.mjs --capture   réécrit reference.json : seulement sur le code d'avant T1, jamais pour faire passer une régression
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticServer } from './static-server.mjs';
import { launch } from './launch.mjs';
import { calm } from './wait.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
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

/** Ouvre le harnais (`vars` : propriétés posées sur <html> ; `bypass` : feuille de contournement ; `sheets` : autres feuilles `{ '/nom.css': contenu }` servies par le banc ; `forced` : contrastes forcés), une fois le cadre rendu et les animations finies. */
async function open({ theme, viewport, vars = [], bypass = false, sheets = {}, forced = false }) {
  const context = await browser.newContext({ viewport: VIEWPORTS[viewport] ?? viewport, reducedMotion: 'reduce', ...(forced ? { forcedColors: 'active' } : {}) });
  const page = await context.newPage();
  const served = { ...(bypass ? { '/contournement.css': bypassCss } : {}), ...sheets };
  for (const [url, body] of Object.entries(served)) await page.route(`**${url}`, (route) => route.fulfill({ contentType: 'text/css', body }));
  const query = new URLSearchParams([['data-theme', theme], ['bar', ''], ['sub', ''], ...vars.map((v) => ['v', v]), ...Object.keys(served).map((url) => ['css', url])]);
  await page.goto(`${base}/?${query}`);
  await page.waitForSelector('header.lc-shell__header', { state: 'attached' });
  await calm(page, 250);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  return { context, page };
}

/** Rôles `sys` de couleur et `color` d'un élément, lus par une sonde (`background: var(--jeton)`) puis normalisés en RGBA 8 bits par un canvas. `forced-color-adjust: none` : la sonde lit la vraie valeur même en contrastes forcés. */
const scopeAt = (page, selector) => page.evaluate(([roles, selector]) => {
  const element = document.querySelector(selector);
  if (!element) return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const rgba = (value) => { context.clearRect(0, 0, 1, 1); context.fillStyle = '#000'; context.fillStyle = value; context.fillRect(0, 0, 1, 1); return [...context.getImageData(0, 0, 1, 1).data].join(','); };
  const probe = document.createElement('span');
  probe.style.transition = 'none'; // une transition de fond renverrait la valeur de départ
  probe.style.forcedColorAdjust = 'none';
  element.append(probe);
  const out = { color: rgba(getComputedStyle(element).color) };
  for (const role of roles) { probe.style.background = `var(--lc-sys-color-${role})`; out[role] = rgba(getComputedStyle(probe).backgroundColor); }
  probe.remove();
  return out;
}, [ROLES, selector]);

/** Propriétés calculées d'un élément (couleurs normalisées en RGBA 8 bits) : `read(page, '.qa-solid', ['backgroundColor', 'color'])`. */
const read = (page, selector, properties) => page.evaluate(([selector, properties]) => {
  const element = document.querySelector(selector);
  if (!element) return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const rgba = (value) => { context.clearRect(0, 0, 1, 1); context.fillStyle = '#000'; context.fillStyle = value; context.fillRect(0, 0, 1, 1); return [...context.getImageData(0, 0, 1, 1).data].join(','); };
  const style = getComputedStyle(element);
  return Object.fromEntries(properties.map((name) => [name, name.endsWith('Style') ? style[name] : rgba(style[name])]));
}, [selector, properties]);

/** Couleur calculée du texte grisé (`::placeholder`) d'un champ, normalisée en RGBA 8 bits comme `scopeAt` (le navigateur la rend en `color(srgb …)` après un mélange). */
const placeholderColor = (page, selector) => page.evaluate((selector) => {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  context.fillStyle = getComputedStyle(document.querySelector(selector), '::placeholder').color;
  context.fillRect(0, 0, 1, 1);
  return [...context.getImageData(0, 0, 1, 1).data].join(',');
}, selector);

/** Valeurs calculées de CA-1 et CA-2 : hôte, en-tête, barre de page, et fond, bordure et texte du champ de l'en-tête. */
const measure = async (page) => {
  const input = await read(page, 'header.lc-shell__header input.qa-input', ['backgroundColor', 'borderTopColor', 'color']);
  return {
    host: await scopeAt(page, 'lc-app-shell'),
    header: await scopeAt(page, 'header.lc-shell__header'),
    pageBar: await scopeAt(page, '.lc-shell__page-bar'),
    input: input && { background: input.backgroundColor, border: input.borderTopColor, color: input.color },
    pageBarTop: await page.evaluate(() => !!document.querySelector('.lc-shell__page-bar--top')),
  };
};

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

// ---- T0b : CA-3 à CA-9b, CA-11, CA-14 (échouent tant que la portée n'existe pas : les rôles de l'en-tête restent ceux de la page) ----
// CE QUE LE BANC ATTEND DU CODE (contrat, le développeur ne le change pas, il le signale) : avec `--lc-shell-header-color` posé sur <html> (par `?v=` ou par un thème construit), l'en-tête et la barre de page
// redéfinissent les 14 rôles de ROLES à la table 1.2 de la spec, `color` de l'en-tête vaut la couleur, et `--lc-input-background` suit le fond local ; contrat statique : tools/qa/cadre-couleurs.static.test.mjs.
if (!capture) {
  const DEMO = { bg: '#101828', fg: '#f8fafc', accent: '#f59e0b', onAccent: '#111827' };
  const demoVars = ({ bg, fg, accent, onAccent }) => [`--lc-shell-header-background=${bg}`, `--lc-shell-header-color=${fg}`, ...(accent ? [`--lc-shell-header-accent=${accent}`, `--lc-shell-header-on-accent=${onAccent}`] : [])];
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const parse = (value) => value.split(',').map(Number);
  /** `color-mix(in srgb, a, b p%)` : interpolation sRGB, calculée ici, indépendamment du code. */
  const mix = (a, b, p) => a.map((v, i) => v * (1 - p) + b[i] * p);
  const luminance = ([r, g, b]) => { const f = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const over = (top, under) => { const alpha = (top[3] ?? 255) / 255; return top.slice(0, 3).map((v, i) => v * alpha + under[i] * (1 - alpha)); }; // composition sur un fond opaque
  const within = (actual, expected, tolerance = 2) => parse(actual).slice(0, 3).every((v, i) => Math.abs(v - expected[i]) <= tolerance) && parse(actual)[3] === 255;
  /** Table 1.2 de la spec pour un fond, un texte et un accent. */
  const expectedRoles = ({ bg, fg, accent, onAccent }) => {
    const [b, f, a, o] = [rgb(bg), rgb(fg), accent && rgb(accent), onAccent && rgb(onAccent)];
    return {
      surface: b, 'surface-raised': b, 'surface-sunken': mix(b, f, 0.12), 'on-surface': f, 'on-surface-muted': mix(f, b, 0.15), 'on-surface-subtle': mix(f, b, 0.3),
      border: mix(b, f, 0.25), line: mix(b, f, 0.25), 'border-strong': mix(b, f, 0.65), 'focus-ring': f,
      ...(a ? { primary: a, 'primary-container': a, 'on-primary': o, 'on-primary-container': o } : {}),
    };
  };
  const mismatches = (scope, expected, color) => [
    ...Object.entries(expected).filter(([role, value]) => !within(scope[role], value)).map(([role, value]) => `${role} ${scope[role]} attendu ~${value.map(Math.round)}`),
    ...(color && !within(scope.color, color) ? [`color ${scope.color} attendu ~${color}`] : []),
  ];
  const scopeDiff = (scope, demo) => mismatches(scope, expectedRoles(demo), rgb(demo.fg)).slice(0, 4).join(' | ');

  // CA-3 : chaque rôle de l'en-tête vaut l'attendu du tableau 1.2 ; `color` de l'en-tête est la couleur.
  for (const t of ['default', 'dark']) {
    const { context, page } = await open({ theme: t, viewport: 1280, vars: demoVars(DEMO) });
    const diff3 = scopeDiff(await scopeAt(page, 'header.lc-shell__header'), DEMO);
    check(diff3 === '', `CA-3 ${t}/1280 : rôles et couleur de l'en-tête = tableau 1.2`, diff3);
    await context.close();
  }

  // CA-4 : contraste de 4,5 au moins (texte, texte discret, texte du champ modifiable sur son fond), dans les deux sens ; anneau de focus après un vrai Tab.
  for (const dir of [{ ...DEMO, label: 'sombre' }, { ...DEMO, bg: '#f8fafc', fg: '#101828', label: 'clair' }]) {
    const { context, page } = await open({ theme: 'default', viewport: 1280, vars: demoVars({ bg: dir.bg, fg: dir.fg }) });
    const header = await read(page, 'header.lc-shell__header', ['backgroundColor']);
    const under = over(parse(header.backgroundColor), [255, 255, 255]);
    const text = await read(page, 'header .qa-text', ['color']);
    const muted = await read(page, 'header .qa-muted', ['color']);
    const field = await read(page, 'header input.qa-input', ['color', 'backgroundColor']);
    const ratios = {
      texte: contrast(over(parse(text.color), under), under),
      discret: contrast(over(parse(muted.color), under), under),
      champ: contrast(over(parse(field.color), over(parse(field.backgroundColor), under)), over(parse(field.backgroundColor), under)),
    };
    for (const [name, ratio] of Object.entries(ratios)) check(ratio >= 4.5, `CA-4 ${dir.label} : contraste du ${name} d'au moins 4,5`, `${ratio.toFixed(2)}`);
    let focused = false;
    for (let i = 0; i < 15 && !focused; i++) { await page.keyboard.press('Tab'); focused = await page.evaluate(() => document.activeElement?.classList.contains('qa-flat') && document.activeElement.matches(':focus-visible')); }
    await calm(page, 250);
    const ring = focused ? await read(page, '.qa-flat', ['outlineColor', 'outlineStyle']) : null;
    check(!!ring && ring.outlineStyle !== 'none' && within(ring.outlineColor, rgb(dir.fg)), `CA-4 ${dir.label} : anneau de focus (Tab) de la couleur de l'en-tête`, ring ? `${ring.outlineStyle} ${ring.outlineColor} attendu ~${rgb(dir.fg)}` : 'le bouton plat n\'a pas reçu le focus clavier');
    await context.close();
  }

  // CA-4b (critique de la maquette Syndeo, décision du 2026-12-10) : le texte grisé (`::placeholder`) d'un `lcInput` de l'en-tête, mesuré sur le rendu, atteint 4,5 sur le fond réel du champ,
  // en clair comme en sombre, dont le cas Syndeo (texte #f5f8fa sur #4c657c : 3,69 avant) ; hors de l'en-tête, le champ garde le texte discret de la page.
  for (const dir of [{ ...DEMO, label: 'sombre' }, { ...DEMO, bg: '#f8fafc', fg: '#101828', label: 'clair' }, { ...DEMO, bg: '#4c657c', fg: '#f5f8fa', label: 'Syndeo' }]) {
    const { context, page } = await open({ theme: 'default', viewport: 1280, vars: demoVars({ bg: dir.bg, fg: dir.fg }) });
    const field = await read(page, 'header input.qa-input', ['backgroundColor']);
    const placeholder = await placeholderColor(page, 'header input.qa-input');
    const fieldBackground = over(parse(field.backgroundColor), rgb(dir.bg));
    const ratio = contrast(parse(placeholder), fieldBackground);
    check(ratio >= 4.5, `CA-4b ${dir.label} : contraste du texte grisé du champ de l'en-tête d'au moins 4,5 (${placeholder} sur ${field.backgroundColor})`, `${ratio.toFixed(2)}`);
    await context.close();
  }
  {
    const { context, page } = await open({ theme: 'default', viewport: 1280, vars: demoVars(DEMO) });
    const inPage = await placeholderColor(page, 'input.qa-input-page');
    const host = await scopeAt(page, 'lc-app-shell');
    check(inPage === host['on-surface-subtle'], 'CA-4b hors de l\'en-tête : le texte grisé reste celui de la page (on-surface-subtle)', `${inPage} contre ${host['on-surface-subtle']}`);
    await context.close();
  }

  // CA-5 : bouton plein et accent ; sans accent, `primary-container` et `on-primary-container` de la page. L'avatar ne lit pas l'accent (teinte catégorielle mélangée à `surface-raised`, texte `on-surface`) : seule sa lisibilité est contrôlée.
  {
    const { context, page } = await open({ theme: 'default', viewport: 1280, vars: demoVars(DEMO) });
    const solid = await read(page, 'header .qa-solid', ['backgroundColor', 'color']);
    check(within(solid.backgroundColor, rgb(DEMO.accent)) && within(solid.color, rgb(DEMO.onAccent)), 'CA-5 bouton plein : accent et texte sur accent de démonstration', `${solid.backgroundColor} / ${solid.color}`);
    const avatar = await read(page, 'header .qa-avatar', ['backgroundColor', 'color']);
    const bg = over(parse(avatar.backgroundColor), rgb(DEMO.bg));
    check(contrast(parse(avatar.color).slice(0, 3), bg) >= 4.5, 'CA-5 avatar : texte lisible sur son fond (contraste d\'au moins 4,5)', `${avatar.color} sur ${avatar.backgroundColor}`);
    await context.close();
  }
  {
    const { context, page } = await open({ theme: 'default', viewport: 1280, vars: demoVars({ bg: DEMO.bg, fg: DEMO.fg }) });
    const host = await scopeAt(page, 'lc-app-shell');
    const solid = await read(page, 'header .qa-solid', ['backgroundColor', 'color']);
    check(solid.backgroundColor === host['primary-container'] && solid.color === host['on-primary-container'], 'CA-5 sans accent : bouton plein aux rôles primary-container et on-primary-container de la page', `${solid.backgroundColor} / ${solid.color} attendu ${host['primary-container']} / ${host['on-primary-container']}`);
    await context.close();
  }

  // CA-6 : un menu ouvert depuis l'en-tête (rendu dans le body) lit les rôles de la page. Précondition : la portée est active dans l'en-tête (sinon le test serait vide).
  {
    const { context, page } = await open({ theme: 'default', viewport: 1280, vars: demoVars(DEMO) });
    check(within((await scopeAt(page, 'header.lc-shell__header'))['on-surface'], rgb(DEMO.fg)), 'CA-6 précondition : la portée est active dans l\'en-tête', 'on-surface de l\'en-tête n\'est pas la couleur du thème');
    await page.click('.qa-menu-trigger');
    await page.waitForSelector('.lc-menu-panel', { state: 'attached' });
    await calm(page, 250);
    const host = await scopeAt(page, 'lc-app-shell');
    const panel = await scopeAt(page, '.lc-menu-panel');
    const d = ROLES.filter((role) => panel[role] !== host[role]).map((role) => `${role} ${panel[role]} attendu ${host[role]}`);
    check(d.length === 0, 'CA-6 menu hors de l\'en-tête : rôles de la page', d.slice(0, 3).join(' | '));
    const item = await read(page, '.lc-menu-panel [lcMenuItem]', ['color']);
    check(item?.color === host['on-surface'], 'CA-6 entrée du menu : texte de la page', `${item?.color} attendu ${host['on-surface']}`);
    await context.close();
  }

  // CA-7 : barre de page, portée déclenchée : mêmes rôles que l'en-tête et son fond, à 360 px (elle remplace l'en-tête) et à 1280 px.
  for (const viewport of ['360', '1280']) {
    const { context, page } = await open({ theme: 'default', viewport, vars: demoVars(DEMO) });
    const header = await scopeAt(page, 'header.lc-shell__header');
    const bar = await scopeAt(page, '.lc-shell__page-bar');
    const d = [...ROLES, 'color'].filter((role) => bar[role] !== header[role]).map((role) => `${role} ${bar[role]} attendu ${header[role]}`);
    check(d.length === 0, `CA-7 ${viewport} : la barre de page a les rôles de l'en-tête`, d.slice(0, 3).join(' | '));
    const diff7 = scopeDiff(bar, DEMO);
    check(diff7 === '', `CA-7 ${viewport} : la barre de page a les rôles du tableau 1.2 (et pas ceux de la page)`, diff7);
    const fill = await read(page, '.lc-shell__page-bar', ['backgroundColor']);
    check(within(fill.backgroundColor, rgb(DEMO.bg)), `CA-7 ${viewport} : la barre de page a le fond de l'en-tête`, `${fill.backgroundColor} attendu ~${rgb(DEMO.bg)}`);
    await context.close();
  }

  // CA-8 : contrastes forcés (Chromium) : aucune couleur de portée. Précondition : la même page sans contrastes forcés a la portée active.
  {
    const normal = await open({ theme: 'default', viewport: 1280, vars: demoVars(DEMO) });
    check(within((await scopeAt(normal.page, 'header.lc-shell__header'))['on-surface'], rgb(DEMO.fg)), 'CA-8 précondition : sans contrastes forcés, la portée est active', 'on-surface de l\'en-tête n\'est pas la couleur du thème');
    await normal.context.close();
    const { context, page } = await open({ theme: 'default', viewport: 1280, vars: demoVars(DEMO), forced: true });
    const forcedMedia = await page.evaluate(() => matchMedia('(forced-colors: active)').matches);
    check(forcedMedia, 'CA-8 précondition : forced-colors est actif', 'forcedColors non appliqué');
    const host = await scopeAt(page, 'lc-app-shell');
    const header = await scopeAt(page, 'header.lc-shell__header');
    const d = ROLES.filter((role) => header[role] !== host[role]).map((role) => `${role} ${header[role]} attendu ${host[role]}`);
    check(d.length === 0, 'CA-8 contrastes forcés : rôles de l\'en-tête égaux à ceux de l\'hôte', d.slice(0, 3).join(' | '));
    check(!within(header.color, rgb(DEMO.fg), 0), 'CA-8 contrastes forcés : `color` de l\'en-tête n\'est pas la couleur du thème', header.color);
    await context.close();
  }

  // CA-9b : le CSS construit par `lc-tokens build` (quatre jetons shell.header-*), chargé seul, fait tenir CA-3. CA-14 : même thème, contraste de `lc-tokens check` contre le navigateur.
  const directory = mkdtempSync(path.join(tmpdir(), 'lc-cadre-couleurs-'));
  try {
    const themeFile = path.join(directory, 'demo.tokens.json');
    const literal = (value) => ({ $value: value, $type: 'color' });
    writeFileSync(themeFile, JSON.stringify({ shell: { 'header-background': literal(DEMO.bg), 'header-color': literal(DEMO.fg), 'header-accent': literal(DEMO.accent), 'header-on-accent': literal(DEMO.onAccent) } }));
    const cli = (args) => spawnSync(process.execPath, [path.join(root, 'packages', 'tokens', 'bin', 'lc-tokens.mjs'), ...args], { encoding: 'utf8' });
    const outFile = path.join(directory, 'demo.css');
    const built = cli(['build', '--theme', themeFile, '--name', 'demo', '--out', outFile]);
    check(built.status === 0, 'CA-9b le thème de démonstration se construit (lc-tokens build)', `${built.stderr.trim().split('\n').slice(0, 2).join(' | ')}`);
    if (built.status === 0) {
      const { context, page } = await open({ theme: 'demo', viewport: 1280, sheets: { '/theme-demo.css': readFileSync(outFile, 'utf8') } });
      const diff9 = scopeDiff(await scopeAt(page, 'header.lc-shell__header'), DEMO);
      check(diff9 === '', 'CA-9b thème construit, chargé seul : rôles et couleur de l\'en-tête = tableau 1.2 (CA-3)', diff9);
      await context.close();
    }

    const checked = cli(['check', '--theme', themeFile]);
    const ratioOf = (first, second) => Number(checked.stdout.match(new RegExp(`^(?:OK|KO)\\s+([\\d.]+):1 \\(min [\\d.]+\\) ${first} / ${second}$`, 'm'))?.[1]);
    const { context, page } = await open({ theme: 'default', viewport: 1280, vars: demoVars(DEMO) });
    const header = await scopeAt(page, 'header.lc-shell__header');
    const pairs = [
      ['texte', 'shell\\.header-color', 'shell\\.header-background', contrast(parse(header['on-surface']), parse(header.surface))],
      ['texte discret', 'shell\\.header-color-muted', 'shell\\.header-background', contrast(parse(header['on-surface-muted']), parse(header.surface))],
      ['texte sur accent', 'shell\\.header-on-accent', 'shell\\.header-accent', contrast(parse(header['on-primary']), parse(header.primary))],
    ];
    for (const [name, first, second, measured] of pairs) {
      const computed = ratioOf(first, second);
      check(Math.abs(computed - measured) < 0.1, `CA-14 ${name} : contraste de lc-tokens check et du navigateur à moins de 0,1`, `check ${computed} contre navigateur ${measured.toFixed(2)} (statut ${checked.status} ${checked.stderr.trim().split('\n')[0]})`);
    }
    await context.close();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }

  // CA-11 (navigateur) : `--lc-input-background` lu dans l'en-tête vaut le fond local quand la portée est déclenchée, celui de la page sinon et hors de l'en-tête.
  {
    const { context, page } = await open({ theme: 'default', viewport: 1280, vars: demoVars({ bg: DEMO.bg, fg: DEMO.fg }) });
    const inHeader = await read(page, 'header input.qa-input', ['backgroundColor']);
    const inPage = await read(page, 'input.qa-input-page', ['backgroundColor']);
    const host = await scopeAt(page, 'lc-app-shell');
    check(within(inHeader.backgroundColor, rgb(DEMO.bg)), 'CA-11 portée déclenchée : fond du champ de l\'en-tête = fond local', `${inHeader.backgroundColor} attendu ~${rgb(DEMO.bg)}`);
    check(inPage.backgroundColor === host['surface-raised'], 'CA-11 portée déclenchée : fond du champ hors de l\'en-tête = celui de la page', `${inPage.backgroundColor} attendu ${host['surface-raised']}`);
    await context.close();
  }
  {
    const { context, page } = await open({ theme: 'default', viewport: 1280, vars: ['--lc-shell-header-background=#101828'] });
    const inHeader = await read(page, 'header input.qa-input', ['backgroundColor']);
    const inPage = await read(page, 'input.qa-input-page', ['backgroundColor']);
    check(inHeader.backgroundColor === inPage.backgroundColor, 'CA-11 sans déclencheur : fond du champ de l\'en-tête = celui de la page', `${inHeader.backgroundColor} contre ${inPage.backgroundColor}`);
    await context.close();
  }
}

await browser.close();
server.close();
console.log(failures ? `\n${failures} échec(s)` : '\nOK');
process.exit(failures ? 1 : 0);
