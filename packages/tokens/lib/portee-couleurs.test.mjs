// Portée de couleurs de l'en-tête (spec 2026-12-cadre-couleurs-d-entete) : CA-9a (le thème pose les quatre jetons) et CA-10 (contraste dans `lc-tokens check`).
// CE QUE LE TEST ATTEND DU CODE (contrat, le développeur ne le change pas, il le signale) :
//  - `lc-tokens check|build` admet, en littéraux de type couleur, exactement quatre jetons `shell.*` : header-background, header-color, header-accent, header-on-accent
//    (DTCG : { "shell": { "header-color": { "$value": "#f8fafc", "$type": "color" } } }) ; une référence `{…}` reste refusée (exit 1) ; tout autre jeton `shell.*` reste inconnu.
//  - `build` émet les quatre propriétés `--lc-shell-header-*` sous `[data-theme="<nom>"]`.
//  - quand le thème pose `shell.header-color`, `check` ajoute des lignes au rapport, dans le format existant `OK|KO <ratio>:1 (min <seuil>) <premier> / <second>`, après celles des `sys.*` :
//      `shell.header-color / shell.header-background`          texte contre fond, seuil 4.5
//      `shell.header-color-muted / shell.header-background`    texte mélangé 15 % vers le fond contre le fond, seuil 4.5
//      `shell.header-on-accent / shell.header-accent`          seulement si les deux sont posés, seuil 4.5
//    Une ligne KO fait échouer (exit 1) avec, sur stderr, `Erreur : Contraste insuffisant : <premier> (<valeur>) sur <second> (<valeur>) = <ratio>:1, minimum 4.5:1.` (même forme que les `sys.*`).
//  - sans `shell.header-color` : aucune ligne `shell.*`, rapport et sortie des `sys.*` inchangés.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PACKAGE_ROOT } from './tokens.mjs';

const CLI = path.join(PACKAGE_ROOT, 'bin', 'lc-tokens.mjs');
const shell = (values) => ({ shell: Object.fromEntries(Object.entries(values).map(([name, value]) => [name, { $value: value, $type: 'color' }])) });
const DEMO = { 'header-background': '#101828', 'header-color': '#f8fafc', 'header-accent': '#f59e0b', 'header-on-accent': '#111827' };

/** Lance le CLI sur un thème écrit en dossier temporaire ; `css` : contenu du CSS construit (commande `build`). */
function run(command, theme) {
  const directory = mkdtempSync(path.join(tmpdir(), 'lc-tokens-portee-'));
  try {
    const file = path.join(directory, 'p.tokens.json');
    const out = path.join(directory, 'p.css');
    writeFileSync(file, JSON.stringify(theme));
    const result = spawnSync(process.execPath, [CLI, command, '--theme', file, '--name', 'demo', '--out', out], { encoding: 'utf8' });
    let css = null;
    try { css = readFileSync(out, 'utf8'); } catch { /* aucun CSS écrit */ }
    return { status: result.status, stdout: result.stdout, stderr: result.stderr, css };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test('CA-9a : le thème avec les quatre jetons shell.header-* en littéraux passe check et build', () => {
  const theme = shell(DEMO);
  assert.equal(run('check', theme).status, 0, run('check', theme).stderr);
  const built = run('build', theme);
  assert.equal(built.status, 0, built.stderr);
  const block = built.css.match(/\[data-theme="demo"\]\s*\{([\s\S]*?)\}/)?.[1] ?? '';
  for (const [name, value] of Object.entries(DEMO)) {
    assert.match(block, new RegExp(`--lc-shell-${name}:\\s*${value};`), `--lc-shell-${name} sous [data-theme="demo"]`);
  }
});

test('CA-9a : une référence {…} reste refusée, comme un jeton shell.* inconnu', () => {
  assert.equal(run('check', shell({ 'header-color': '{sys.color.surface}' })).status, 1);
  assert.equal(run('check', shell({ 'nav-width-color': '#ffffff' })).status, 1);
});

test('CA-10 : texte #777777 sur fond #888888 : échec, le message nomme les deux jetons', () => {
  const theme = shell({ 'header-background': '#888888', 'header-color': '#777777' });
  for (const command of ['check', 'build']) {
    const result = run(command, theme);
    assert.equal(result.status, 1, `${command} : ${result.stdout}${result.stderr}`);
    assert.match(result.stderr, /Contraste insuffisant : shell\.header-color .*shell\.header-background/);
    assert.equal(result.css, null, 'aucun CSS écrit pour un thème refusé');
  }
});

test('CA-10 : texte #f8fafc sur fond #101828 : passe, avec une ligne de rapport pour la paire', () => {
  const result = run('check', shell({ 'header-background': '#101828', 'header-color': '#f8fafc' }));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^OK\s+16\.9\d:1 \(min 4\.5\) shell\.header-color \/ shell\.header-background$/m); // 16,96 : calcul WCAG indépendant
});

test('CA-10 : le texte discret (15 % vers le fond) est contrôlé : #7f8899 sur #101828 donne 4,97 puis 3,95 : échec', () => {
  const result = run('check', shell({ 'header-background': '#101828', 'header-color': '#7f8899' }));
  assert.equal(result.status, 1);
  assert.match(result.stdout, /^OK\s+4\.9\d:1 \(min 4\.5\) shell\.header-color \/ shell\.header-background$/m);
  assert.match(result.stderr, /Contraste insuffisant : shell\.header-color-muted .*shell\.header-background .*3\.9\d:1/);
});

test('CA-10 : le texte sur accent est contrôlé quand l\'accent est posé : #f5f5f5 sur #f59e0b échoue', () => {
  const result = run('check', shell({ ...DEMO, 'header-on-accent': '#f5f5f5' }));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Contraste insuffisant : shell\.header-on-accent .*shell\.header-accent/);
  assert.match(run('check', shell(DEMO)).stdout, /^OK\s+8\.2\d:1 \(min 4\.5\) shell\.header-on-accent \/ shell\.header-accent$/m); // 8,26
});

test('CA-10 : sans shell.header-color, aucune ligne shell.* et le rapport des sys.* est celui d\'aujourd\'hui', () => {
  const result = run('check', { sys: { color: { primary: { $value: '#0b5f5a' }, 'on-primary': { $value: '#ffffff' } } } });
  assert.equal(result.status, 0, result.stderr);
  const lines = result.stdout.trim().split('\n');
  assert.equal(lines.at(-1), 'Thème valide.');
  assert.ok(lines.length > 1 && lines.slice(0, -1).every((line) => /^(OK|KO)\s+[\d.]+:1 \(min [\d.]+\) sys\.\S+ \/ sys\.\S+$/.test(line)), result.stdout);
  // un fond d'en-tête seul (sans texte) ne déclenche rien non plus
  const background = run('check', shell({ 'header-background': '#101828' }));
  assert.equal(background.status, 0, background.stderr);
  assert.ok(!/shell\./.test(background.stdout));
});
