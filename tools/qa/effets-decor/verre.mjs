// Thème de test et page ouverte sous ce thème (spec 2026-12-effets-et-decor, T4 : CA-5, CA-7, CA-14, CA-23, CA-25).
// Le thème « Verre » est livré en T6 ; ici `theme-test.tokens.json` règle les trois familles (alpha < 1, flou, reflet) et le décor, construit par `lc-tokens build`
// puis chargé après les feuilles du kit, comme le fait une application. La zone de contenu transparente (`shell.content-background`) n'est pas un jeton de thème
// (le build la refuse) : elle s'écrit comme une surcharge de variable de composant, dans la même feuille. Rejoué en T6 avec « Verre » : CA-19, CA-20.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { staticServer } from '../static-server.mjs';
import { calm } from '../wait.mjs';
import { fixtures, root } from './lib.mjs';
import { renderThemeCss } from '../../../packages/tokens/theme/index.js';
import { STORY_ID } from './surfaces.mjs';

const here = path.dirname(new URL(import.meta.url).pathname);
export const THEME_FILE = path.join(here, 'theme-test.tokens.json');
export const THEME_NAME = 'verre-test';
/** Décor du thème de test, tel qu'écrit dans le fichier (le navigateur en calcule la valeur de référence). */
export const DECOR = JSON.parse(readFileSync(THEME_FILE, 'utf8')).sys.decor['background-image'].$value;

/** Feuille du thème de test (sans décor si `decor` est faux) : sortie de `lc-tokens build` plus la zone de contenu transparente. */
export function verreCss({ decor = true } = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'lc-verre-'));
  try {
    const theme = JSON.parse(readFileSync(THEME_FILE, 'utf8'));
    if (!decor) delete theme.sys.decor;
    const file = path.join(dir, 'theme.tokens.json');
    writeFileSync(file, JSON.stringify(theme));
    execFileSync('node', [path.join(root, 'packages', 'tokens', 'bin', 'lc-tokens.mjs'), 'build', '--theme', file, '--name', THEME_NAME, '--out', path.join(dir, 'theme.css'), '--extends', 'default'], { stdio: 'pipe' });
    return `${readFileSync(path.join(dir, 'theme.css'), 'utf8')}\n[data-theme="${THEME_NAME}"] { --lc-shell-content-background: rgba(0, 0, 0, 0); }\n`;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

const FAMILIES = ['chrome', 'content', 'layer'];
/**
 * Feuille du thème de test réglé pour T5 (CA-3, CA-4, CA-15, CA-16, CA-24), rendue par `renderThemeCss` (même cœur que le build, sans le contrôle de contraste :
 * CA-4 impose des teintes d'alpha 0,3 que `lc-tokens build` refuse). `only` : familles gardées ; `alpha` : alpha de toutes les teintes ; `set` : surcharges (`material.<f>.<jeton>`) ;
 * `unset` : jetons retirés. Même zone de contenu transparente que `verreCss`.
 */
export function overrideCss({ only = FAMILIES, alpha, set = {}, unset = [] } = {}) {
  const sys = JSON.parse(readFileSync(THEME_FILE, 'utf8')).sys;
  const overrides = {};
  for (const family of only) for (const [token, { $value }] of Object.entries(sys.material[family])) overrides[`material.${family}.${token}`] = alpha !== undefined && token.endsWith('fill') ? `rgba(255, 255, 255, ${alpha})` : $value;
  overrides['decor.background-image'] = sys.decor['background-image'].$value;
  for (const name of unset) delete overrides[name];
  const css = renderThemeCss({ name: THEME_NAME, extends: 'default', overrides: { ...overrides, ...set } });
  return `${css}\n[data-theme="${THEME_NAME}"] { --lc-shell-content-background: rgba(0, 0, 0, 0); }\n`;
}

/** Ouvre la page de test (story `story`) sous le thème de test (ou sous la feuille `css`) ; `forcedColors: 'active'` pour CA-7. Rend `{ page, close }`. */
export async function openVerre(browser, { viewport = { width: 1280, height: 900 }, decor = true, forcedColors, css, story = STORY_ID, onPage } = {}) {
  const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
  const context = await browser.newContext({ viewport, ...(forcedColors ? { forcedColors } : {}) });
  const page = await context.newPage();
  onPage?.(page); // écouteurs posés avant la navigation (CA-20)
  await page.goto(`${server.base}/iframe.html?id=${encodeURIComponent(story)}&viewMode=story&globals=theme:default`);
  await page.waitForSelector('[data-qa="shell"]', { timeout: 20000 });
  await page.addStyleTag({ content: css ?? verreCss({ decor }) });
  await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), THEME_NAME);
  await calm(page);
  return { page, close: async () => { await context.close(); server.close(); } };
}

/** Clic programmatique (un dialogue modal ou le voile d'un menu intercepterait un clic de souris). */
export const press = (page, selector) => page.evaluate((s) => document.querySelector(s).click(), selector);

/** Alpha d'une couleur calculée (`rgb(…)`, `rgba(…)`, `color(srgb … / a)`). */
export const alphaOf = (color) => {
  const slash = /\/\s*([\d.]+)\s*\)$/.exec(color);
  if (slash) return Number(slash[1]);
  const rgba = /^rgba\(\s*[\d.]+,\s*[\d.]+,\s*[\d.]+,\s*([\d.]+)\s*\)$/.exec(color);
  if (rgba) return Number(rgba[1]);
  return /^(rgb|color)\(/.test(color) ? 1 : 0;
};

/**
 * Relevé de la couche de décor de `lc-app-shell`, sans figer son sélecteur : parmi l'hôte `[data-qa="shell"]`, ses descendants et leurs pseudo-éléments
 * `::before` / `::after`, ceux dont le `background-image` calculé égale celui du navigateur pour `DECOR`. Rend `[]` si aucun.
 */
export const findDecorLayers = (page, decor = DECOR) => page.evaluate((decor) => {
  const probe = document.createElement('div');
  probe.style.backgroundImage = decor;
  probe.style.backgroundColor = 'var(--lc-sys-color-background)';
  document.body.append(probe);
  const expected = getComputedStyle(probe).backgroundImage;
  const background = getComputedStyle(probe).backgroundColor;
  probe.remove();
  const path = (el) => { const parts = []; for (; el && el !== document.body; el = el.parentElement) parts.unshift(`${el.tagName.toLowerCase()}:nth-child(${[...el.parentElement.children].indexOf(el) + 1})`); return `body > ${parts.join(' > ')}`; };
  const shell = document.querySelector('[data-qa="shell"]');
  const found = [];
  for (const el of [shell, ...shell.querySelectorAll('*')]) {
    for (const pseudo of [null, '::before', '::after']) {
      const style = getComputedStyle(el, pseudo);
      if (pseudo && style.content === 'none') continue;
      if (style.backgroundImage === expected && expected !== 'none') found.push({ path: path(el), pseudo, element: !pseudo, backgroundColor: style.backgroundColor, pointerEvents: style.pointerEvents });
    }
  }
  return { expected, background, found };
}, decor);

// --- Thème « Verre » (T6) : thème construit par `lc-tokens build` (avec son contrôle de contraste) depuis les fichiers de packages/tokens/test-fixtures/.
// Les noms de fichier sont une proposition de la spec (§ 5.4) : un seul endroit à corriger si le développeur les range autrement.
const VERRE = { clair: { files: ['verre-clair.tokens.json', 'verre.tokens.json'], extends: 'default' }, sombre: { files: ['verre-sombre.tokens.json'], extends: 'dark' } };
export const VARIANTS = Object.keys(VERRE);
/** Fichier du thème « Verre » `variant` ; lève une erreur qui nomme le chemin attendu s'il n'existe pas. */
export function verreFile(variant) {
  const found = VERRE[variant].files.map((f) => path.join(fixtures, f)).find((f) => existsSync(f));
  if (!found) throw new Error(`Verre ${variant} absent : ${VERRE[variant].files.map((f) => path.join(fixtures, f)).join(' ou ')}`);
  return found;
}
/** Groupe `sys` du fichier (source du thème : valeurs attendues lues ici, jamais dans la feuille construite). */
export const verreSource = (variant) => JSON.parse(readFileSync(verreFile(variant), 'utf8')).sys;
/** Feuille construite du thème « Verre » `variant`, sélecteur `[data-theme="verre-test"]` (`lc-tokens build`, qui échoue si le contraste échoue). */
export function verreSheet(variant) {
  const dir = mkdtempSync(path.join(tmpdir(), 'lc-verre-'));
  try {
    execFileSync('node', [path.join(root, 'packages', 'tokens', 'bin', 'lc-tokens.mjs'), 'build', '--theme', verreFile(variant), '--name', THEME_NAME, '--out', path.join(dir, 'theme.css'), '--extends', VERRE[variant].extends], { stdio: 'pipe' });
    return readFileSync(path.join(dir, 'theme.css'), 'utf8');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
