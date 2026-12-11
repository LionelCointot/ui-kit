#!/usr/bin/env node
// CLI des thèmes produit : lc-tokens spacing <dossier ou fichier>… | build | check --theme <fichier.tokens.json> [--name <nom>] [--selector <sélecteur CSS, remplace [data-theme="<nom>"] ; --name devient facultatif>] [--extends default|dark] [--out <fichier.css>]
import { copyFile, mkdtemp, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { addMaterial, buildCss, productThemeFilter } from '../lib/tokens.mjs';
import { checkTheme } from '../lib/check.mjs';
import { checkSpacingPaths } from '../lib/spacing.mjs';
import { THEME_NAME_PATTERN } from '../theme/index.js';

const USAGE = `Usage :
  lc-tokens spacing <dossier ou fichier>… (.css, .scss, .ts : écarts hors de la grille d'espacement)
  lc-tokens check --theme <fichier.tokens.json> [--extends default|dark]
  lc-tokens build --theme <fichier.tokens.json> --name <nom> --out <fichier.css> [--extends default|dark]
  lc-tokens build --theme <fichier.tokens.json> --selector '<sélecteur CSS>' --out <fichier.css> [--name <nom>] [--extends default|dark]`;

function parseArguments(argv) {
  const [command, ...rest] = argv;
  const options = { extends: 'default' };
  for (let i = 0; i < rest.length; i += 2) {
    const key = rest[i]?.replace(/^--/, '');
    if (!key || rest[i + 1] === undefined) throw new Error(`Option incomplète : ${rest[i] ?? ''}`);
    options[key] = rest[i + 1];
  }
  return { command, options };
}

try {
  if (process.argv[2] === 'spacing') {
    const targets = process.argv.slice(3);
    if (targets.length === 0) throw new Error(USAGE);
    const { errors, files } = await checkSpacingPaths(targets);
    for (const error of errors) console.error(error);
    if (errors.length > 0) {
      console.error(`${errors.length} écart(s) hors grille dans ${files} fichier(s).`);
      process.exit(1);
    }
    console.log(`Grille d'espacement respectée (${files} fichier(s)).`);
    process.exit(0);
  }
  const { command, options } = parseArguments(process.argv.slice(2));
  if (!['build', 'check'].includes(command) || !options.theme) throw new Error(USAGE);
  const themeFile = path.resolve(options.theme);
  const { errors, report } = await checkTheme(options.extends, themeFile);
  for (const line of report) {
    console.log(`${line.ok ? 'OK ' : 'KO '} ${line.ratio.toFixed(2).padStart(5)}:1 (min ${line.minimum}) ${line.foregroundPath} / ${line.backgroundPath}`);
  }
  if (errors.length > 0) {
    for (const error of errors) console.error(`Erreur : ${error}`);
    process.exit(1);
  }
  if (command === 'build') {
    const custom = options.selector !== undefined;
    if (!options.out || (!custom && !options.name)) throw new Error(USAGE);
    if (custom && (!options.selector.trim() || /[{};]/.test(options.selector))) {
      throw new Error('--selector doit être un sélecteur CSS non vide, sans « { », « } » ni « ; ».');
    }
    if (options.name && (!THEME_NAME_PATTERN.test(options.name) || ['default', 'dark'].includes(options.name))) {
      throw new Error('Le nom du thème doit commencer par une lettre minuscule, puis lettres minuscules, chiffres ou tirets (48 caractères au plus), hors « default » et « dark ».');
    }
    const out = path.resolve(options.out);
    if ((await stat(out).catch(() => null))?.isDirectory()) throw new Error(`--out doit être un fichier .css, pas un dossier : ${out}`);
    const target = {
      baseTheme: options.extends,
      themeFile,
      selector: custom ? options.selector : `[data-theme="${options.name}"]`,
      destination: path.basename(out),
    };
    // Construit dans un dossier temporaire : si la matière ou un contrôle échoue, rien n'est écrit à `--out`.
    const work = await mkdtemp(path.join(os.tmpdir(), 'lc-tokens-'));
    try {
      await buildCss({ ...target, buildPath: work, filter: productThemeFilter(themeFile) });
      await addMaterial({ ...target, buildPath: work });
      await copyFile(path.join(work, target.destination), out);
    } finally {
      await rm(work, { recursive: true, force: true });
    }
    console.log(`Thème${options.name ? ` « ${options.name} »` : ''} écrit dans ${out}`);
  } else {
    console.log('Thème valide.');
  }
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
