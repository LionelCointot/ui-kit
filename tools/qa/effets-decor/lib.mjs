// Outils communs de la spec 2026-12-effets-et-decor (T0, CA-1, CA-2, CA-22) : thèmes à mesurer, construction de leur CSS, lecture des variables calculées.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const tokens = path.join(root, 'packages', 'tokens');
export const fixtures = path.join(tokens, 'test-fixtures');
export const snapshots = path.join(fixtures, 'snapshots');
const css = (f) => readFileSync(path.join(tokens, 'dist', 'css', f), 'utf8');
// Thème d'une application qui l'applique sans attribut : la feuille construite est réécrite pour cibler <html> sans data-theme.
const GLOBAL_SELECTOR = ['[data-theme="exemple-global"] {', 'html:not([data-theme]),\nhtml[data-theme] {'];

/** Thèmes de CA-1 : `attr` = valeur de data-theme sur <html> (null : aucun attribut). Un thème figé est construit depuis son .tokens.json par lc-tokens. */
export const THEMES = [
  { name: 'default', attr: 'default' },
  { name: 'dark', attr: 'dark' },
  { name: 'exemple-clair', attr: 'exemple-clair', fixture: 'exemple-clair.tokens.json', extends: 'default' },
  { name: 'exemple-sombre', attr: 'exemple-sombre', fixture: 'exemple-sombre.tokens.json', extends: 'dark' },
  { name: 'exemple-global', attr: null, fixture: 'exemple-global.tokens.json', extends: 'default', selector: GLOBAL_SELECTOR },
];

/** Feuilles du thème, dans l'ordre de chargement des applications : lc-tokens.css, thèmes du kit, thème produit. */
export function themeCss(theme) {
  const parts = [css('lc-tokens.css'), css('theme-default.css'), css('theme-dark.css')];
  if (theme.fixture) {
    const dir = mkdtempSync(path.join(tmpdir(), 'lc-theme-'));
    try {
      const out = path.join(dir, 'theme.css');
      execFileSync('node', [path.join(tokens, 'bin', 'lc-tokens.mjs'), 'build', '--theme', path.join(fixtures, theme.fixture), '--name', theme.name, '--out', out, '--extends', theme.extends], { stdio: 'pipe' });
      let text = readFileSync(out, 'utf8');
      if (theme.selector) { if (!text.includes(theme.selector[0])) throw new Error(`sélecteur introuvable pour ${theme.name}`); text = text.replace(...theme.selector); }
      parts.push(text);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
  return parts.join('\n');
}

/** Valeur calculée de chaque variable `--lc-*` déclarée par les feuilles chargées, lue sur <html>. */
export async function computedVariables(browser, theme) {
  const page = await browser.newPage();
  try {
    await page.setContent(`<!doctype html><html${theme.attr ? ` data-theme="${theme.attr}"` : ''}><head><style>${themeCss(theme)}</style></head><body></body></html>`);
    return await page.evaluate(() => {
      const names = new Set();
      for (const sheet of document.styleSheets) for (const rule of sheet.cssRules) for (const n of rule.style ?? []) if (n.startsWith('--lc-')) names.add(n);
      const style = getComputedStyle(document.documentElement);
      return Object.fromEntries([...names].sort().map((n) => [n, style.getPropertyValue(n).trim()]));
    });
  } finally { await page.close(); }
}

/** Poste sans le Chromium attendu par Playwright : QA_CHROMIUM=<exécutable> (sans effet sinon). */
export const launchOptions = process.env.QA_CHROMIUM ? { executablePath: process.env.QA_CHROMIUM } : {};
