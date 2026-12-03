// docs/specs/2026-12-erreur-de-formulaire.md, CA-1 (feuille et jetons), CA-3 (plus de secousse propre au composant), CA-15 (architecture) et CA-16 (story), écrit avant le code : rouge attendu.
// Imports entre points d'entrée : `entrypoint-imports.test.mjs` couvre déjà la liste des exceptions ; `npm run catalogue:check` et `npm run tokens:build` se lancent à part (CA-15, vérification).
// Noms attendus : LC_REVEAL_ERROR (= 'lc-reveal-error'), LcRevealErrorDetail, lcShake, lcRevealFirstError (principal) ; LcFormErrorsDirective (forms) ; classe lc-shake ; jetons --lc-shake-duration, --lc-shake-distance.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '../..');
const angular = join(root, 'packages/angular');
const uncomment = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const read = (p) => readFileSync(join(root, p), 'utf8');
const walk = (dir) => readdirSync(dir, { withFileTypes: true, recursive: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name));
const production = (dir) => walk(dir).filter((f) => /\.ts$/.test(f) && !/\.(spec|stories)\.ts$|\.qa\.stories\.ts$/.test(f));
const entry = (name) => join(angular, name === 'main' ? 'src' : `${name}/src`);

test('CA-1 motion.css : classe lc-shake en translateX aux jetons, sans animation sous prefers-reduced-motion: reduce', () => {
  const css = uncomment(read('packages/angular/styles/motion.css'));
  assert.match(css, /\.lc-shake\b/, 'motion.css ne définit pas .lc-shake');
  assert.match(css, /--lc-shake-duration/);
  assert.match(css, /--lc-shake-distance/);
  assert.match(css, /translateX/);
  const reduced = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?\n\})/g)?.find((b) => /\.lc-shake/.test(b));
  assert.ok(reduced, 'aucun bloc prefers-reduced-motion: reduce ne traite .lc-shake');
  assert.match(reduced, /animation(-name)?:\s*none/);
});

test('CA-1 motion.tokens.json : groupe shake (duration = sys.duration.normal, distance = sys.space.1)', () => {
  const tokens = JSON.parse(read('packages/tokens/src/components/motion.tokens.json'));
  assert.equal(tokens.shake?.duration?.$value, '{sys.duration.normal}');
  assert.equal(tokens.shake?.distance?.$value, '{sys.space.1}');
});

test('CA-3 plus aucune règle, keyframes ni jeton de secousse propre à lc-message-composer ; le composant emploie lc-shake', () => {
  const dir = join(angular, 'forms/src/message-composer');
  for (const f of walk(dir).filter((p) => /\.(css|ts)$/.test(p) && !/\.spec\.ts$/.test(p))) {
    const src = uncomment(readFileSync(f, 'utf8')).replace(/lc-shake|lcShake/g, '');
    assert.doesNotMatch(src, /shake/i, `${f} garde une secousse propre au composant`);
  }
  const ts = readFileSync(join(dir, 'message-composer.component.ts'), 'utf8');
  assert.match(ts, /lcShake|lc-shake/, 'le composant n\'emploie pas la secousse commune');
  assert.doesNotMatch(ts, /offsetWidth/, 'le reflow privé (void offsetWidth) doit disparaître');
  assert.doesNotMatch(read('packages/tokens/src/components/message-composer.tokens.json'), /shake/);
  assert.doesNotMatch(read('packages/tokens/src/components/motion.tokens.json'), /"message-composer"\s*:\s*\{[^}]*shake/);
});

test('CA-15 le contrat vient du point d\'entrée principal : LC_REVEAL_ERROR, LcRevealErrorDetail, lcShake, lcRevealFirstError exportés ; le nom d\'événement n\'est écrit qu\'une fois', () => {
  const sources = production(entry('main')).map((f) => uncomment(readFileSync(f, 'utf8'))).join('\n');
  for (const name of ['LC_REVEAL_ERROR', 'LcRevealErrorDetail', 'lcShake', 'lcRevealFirstError']) assert.match(sources, new RegExp(`export[^;{]*\\b${name}\\b`), `${name} n'est pas exporté par le point d'entrée principal`);
  assert.equal(sources.match(/['"]lc-reveal-error['"]/g)?.length, 1, 'le nom d\'événement doit être défini une seule fois, dans le principal');
  for (const ep of ['forms', 'layout', 'data']) {
    for (const f of production(entry(ep))) assert.doesNotMatch(uncomment(readFileSync(f, 'utf8')), /['"]lc-reveal-error['"]/, `${f} écrit le nom d'événement en dur : importer LC_REVEAL_ERROR`);
  }
});

test('CA-15 forms n\'importe ni layout ni data ; les écouteurs de layout et de data n\'importent pas forms ; LcFormErrorsDirective est exportée par forms (form[formRoot])', () => {
  const imports = (f) => [...uncomment(readFileSync(f, 'utf8')).matchAll(/from\s*['"]@lionelcointot\/ui-angular\/([\w-]+)['"]/g)].map((m) => m[1]);
  for (const f of production(entry('forms'))) for (const to of imports(f)) assert.ok(!['layout', 'data'].includes(to), `${f} importe ${to}`);
  for (const ep of ['layout', 'data']) {
    for (const f of production(entry(ep)).filter((p) => /LC_REVEAL_ERROR/.test(readFileSync(p, 'utf8')))) assert.ok(!imports(f).includes('forms'), `${f} importe forms`);
  }
  const files = production(entry('forms')).filter((f) => /LcFormErrorsDirective/.test(readFileSync(f, 'utf8')));
  assert.ok(files.length > 0, 'LcFormErrorsDirective introuvable dans forms');
  assert.match(uncomment(read('packages/angular/forms/src/public-api.ts')), /form-errors/, 'public-api de forms n\'exporte pas la directive');
  assert.ok(files.some((f) => /selector:\s*['"]form\[formRoot\]['"]/.test(readFileSync(f, 'utf8'))), 'sélecteur form[formRoot] attendu');
});

test('CA-15 lc-card, lc-disclosure et lc-table écoutent LC_REVEAL_ERROR (importé du principal)', () => {
  for (const [ep, file] of [['layout', 'card/card.component.ts'], ['layout', 'disclosure/disclosure.component.ts'], ['data', 'table/table.component.ts']]) {
    const src = uncomment(readFileSync(join(entry(ep), file), 'utf8'));
    assert.match(src, /LC_REVEAL_ERROR/, `${file} n'écoute pas l'événement`);
    assert.match(src, /import[^;]*LC_REVEAL_ERROR[^;]*from\s*['"]@lionelcointot\/ui-angular['"]/, `${file} doit importer LC_REVEAL_ERROR de @lionelcointot/ui-angular`);
  }
});

test('CA-15 aucune durée ni distance en dur dans le code de la secousse et de la révélation', () => {
  const hard = /\b\d+(\.\d+)?\s?(ms|px|rem|em|s)\b/;
  const files = [...['main', 'forms', 'layout', 'data'].flatMap((ep) => production(entry(ep)))].filter((f) => /lcShake|lcRevealFirstError|LC_REVEAL_ERROR|LcFormErrorsDirective/.test(readFileSync(f, 'utf8')));
  assert.ok(files.length >= 3, 'fichiers de la fonctionnalité introuvables');
  for (const f of files) assert.doesNotMatch(uncomment(readFileSync(f, 'utf8')).replace(/@media[^{]*/g, ''), hard, `${f} : durée ou distance en dur`);
  const rule = uncomment(read('packages/angular/styles/motion.css')).match(/\.lc-shake\b[^{]*\{[^}]*\}/g)?.join('\n') ?? '';
  assert.doesNotMatch(rule, hard, 'motion.css : durée ou distance en dur dans .lc-shake');
  const frames = uncomment(read('packages/angular/styles/motion.css')).match(/@keyframes\s+lc-shake[\s\S]*?\n\}/)?.[0] ?? '';
  assert.doesNotMatch(frames, hard, 'motion.css : distance en dur dans les keyframes de la secousse');
});

test('CA-15 le catalogue décrit lcShake et la directive (npm run catalogue:build)', () => {
  const catalogue = read('packages/angular/CATALOGUE.md');
  assert.match(catalogue, /LcFormErrorsDirective|formRoot/);
  assert.match(catalogue, /lcShake|lc-shake/);
});

test('CA-16 une story « Erreur à la validation » : lc-card repliable, lc-table en cartes, bouton « Valider », sous form[formRoot]', () => {
  const stories = walk(angular).filter((f) => /\.stories\.ts$/.test(f) && !/\.qa\.stories\.ts$/.test(f));
  const file = stories.find((f) => /name:\s*['"]Erreur à la validation['"]/.test(readFileSync(f, 'utf8')));
  assert.ok(file, 'aucune story nommée « Erreur à la validation » (propriété name)');
  const src = readFileSync(file, 'utf8');
  assert.match(src, /<lc-card[^>]*\bcollapsible\b/);
  assert.match(src, /<lc-table[^>]*\bcards\b/);
  assert.match(src, /Valider/);
  assert.match(src, /formRoot/);
});

test('CA-15 le harnais navigateur existe (story QA et suite inscrite dans run.mjs)', () => {
  assert.ok(existsSync(join(angular, 'forms/src/stories/form-errors.acceptance.qa.stories.ts')));
  assert.match(read('tools/qa/run.mjs'), /form-errors-browser\.mjs/);
});
