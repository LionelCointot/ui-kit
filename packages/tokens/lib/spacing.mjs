// Contrôle de la grille d'espacement (spec 2026-12-grille-d-espacement) : `lc-tokens spacing <dossier ou fichier>…`.
// Lit des fichiers .css, .scss et .ts (styles inline des composants Angular) et signale chaque écart hors de l'échelle du kit.
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

/** Échelle en px : cran `sys.space.<n>` = n × 4 px ; les rôles `tight`, `default`, `section` valent 8, 16 et 32 px. */
const SCALE_PX = [0, 4, 8, 16, 24, 32, 48, 64];
const ALLOWED_STEPS = new Set(['0', '1', '2', '4', '6', '8', '12', '16', 'tight', 'default', 'section']);
/** Filets : ni écart ni cran (épaisseur d'un trait, décalage d'un demi-trait). */
const HAIRLINES_PX = new Set([0.5, 1]);
const EXTENSIONS = new Set(['.css', '.scss', '.ts']);
const SKIPPED_DIRECTORIES = new Set(['node_modules', 'dist', '.angular', '.git']);
const SKIPPED_FILE = /\.(?:d|spec|test)\.ts$/;

const STEP_VARIABLE = /--lc-sys-space-([\w-]+)/g;
const SPACING_PROPERTY = /(?<![\w$@-])(gap|row-gap|column-gap|padding(?:-[a-z-]+)?|margin(?:-[a-z-]+)?|inset(?:-[a-z-]+)?)\s*:([^;}\n]*)/g;
const LENGTH = /(?<![\w.#])(\d*\.?\d+)(px|rem|em)(?![\w%])/g;
const STEP_TOKEN = { 0: 'space-0', 4: 'space-1', 8: 'space-2 ou -tight', 16: 'space-4 ou -default', 24: 'space-6', 32: 'space-8 ou -section', 48: 'space-12', 64: 'space-16' };

const blankKeepingLines = (text) => text.replace(/[^\n]/g, ' ');
/** Retire les commentaires (blocs, et lignes entières en `//`) sans décaler les numéros de ligne. */
const stripComments = (source) => source.replace(/\/\*[\s\S]*?\*\//g, blankKeepingLines).replace(/^[ \t]*\/\/.*$/gm, blankKeepingLines);
const lineOf = (source, index) => source.slice(0, index).split('\n').length;

/** « 12px : 8px (--lc-sys-space-2, tight) ou 16px (…) » : les deux crans voisins de `px`. */
function advice(px) {
  const lower = [...SCALE_PX].reverse().find((step) => step < px);
  const upper = SCALE_PX.find((step) => step > px);
  const show = (step) => `${step} px (--lc-sys-${STEP_TOKEN[step]})`;
  return upper === undefined ? `cran conseillé : ${show(lower)} au plus` : `cran conseillé : ${show(lower)} ou ${show(upper)}`;
}

/** Violations d'un texte de feuille de style : `[{ line, message }]`. */
export function scanSpacing(source) {
  const text = stripComments(source);
  const found = [];
  for (const match of text.matchAll(STEP_VARIABLE)) {
    const step = match[1];
    if (ALLOWED_STEPS.has(step)) continue;
    const advised = /^\d+$/.test(step) ? `${Number(step) * 4} px hors échelle, ${advice(Number(step) * 4)}` : 'cran inconnu';
    found.push({ line: lineOf(text, match.index), message: `--lc-sys-space-${step} n'existe pas : ${advised}.` });
  }
  for (const property of text.matchAll(SPACING_PROPERTY)) {
    // `env(safe-area-inset-*)` et ses replis ne sont pas des écarts à choisir.
    const value = property[2].replace(/env\([^)]*\)/g, '');
    const valueStart = property.index + property[0].length - property[2].length;
    for (const length of value.matchAll(LENGTH)) {
      const [raw, number, unit] = length;
      const line = lineOf(text, valueStart + length.index);
      if (unit === 'em') {
        if (Number(number) !== 0) found.push({ line, message: `${property[1]}: ${raw} : l'unité em ne se vérifie pas, prendre un cran de l'échelle.` });
        continue;
      }
      const px = Number(number) * (unit === 'rem' ? 16 : 1);
      if (SCALE_PX.includes(px) || HAIRLINES_PX.has(px)) continue;
      found.push({ line, message: `${property[1]}: ${raw} (${px} px) hors échelle, ${advice(px)}.` });
    }
  }
  return found.sort((a, b) => a.line - b.line);
}

async function filesUnder(target) {
  if ((await stat(target)).isFile()) return [target];
  const found = [];
  for (const entry of await readdir(target, { withFileTypes: true })) {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRECTORIES.has(entry.name)) found.push(...(await filesUnder(full)));
    } else if (EXTENSIONS.has(path.extname(entry.name)) && !SKIPPED_FILE.test(entry.name)) {
      found.push(full);
    }
  }
  return found;
}

/** Contrôle des dossiers ou fichiers donnés ; renvoie les lignes d'erreur « fichier:ligne : message » et le nombre de fichiers lus. */
export async function checkSpacingPaths(targets) {
  const errors = [];
  let files = 0;
  for (const target of targets) {
    for (const file of (await filesUnder(target)).sort()) {
      files += 1;
      for (const { line, message } of scanSpacing(await readFile(file, 'utf8'))) {
        errors.push(`${path.relative(process.cwd(), file) || file}:${line} : ${message}`);
      }
    }
  }
  return { errors, files };
}
