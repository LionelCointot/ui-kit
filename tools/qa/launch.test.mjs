// Choix du moteur (tools/qa/launch.mjs) et statut « non lancé » de run.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { isMissingEngine, parseBrowser } from './launch.mjs';
import { suites } from './run.mjs';

test('--browser : valeur retirée de argv, sinon variable, sinon chromium', () => {
  const argv = ['node', 'x', 'motion', '--browser', 'webkit', 'frag'];
  assert.equal(parseBrowser(argv, {}), 'webkit');
  assert.deepEqual(argv, ['node', 'x', 'motion', 'frag']);
  assert.equal(parseBrowser(['a', 'b'], { QA_BROWSER: 'webkit' }), 'webkit');
  assert.equal(parseBrowser(['a', 'b'], {}), 'chromium');
  assert.equal(parseBrowser(['a', 'b', '--browser', 'firefox'], {}), undefined);
});
test('fidelite est réservée à chromium', () => {
  assert.equal(suites.find((s) => s.nom === 'fidelite').chromiumSeul, true);
});
test('moteur inconnu : sortie 2 ; fidelite sous webkit : « non lancé », code 3', () => {
  const run = (...a) => spawnSync('node', a, { encoding: 'utf8', cwd: new URL('../..', import.meta.url) });
  assert.equal(run('tools/qa/flip-browser.mjs', '--browser', 'ie').status, 2);
  const r = run('tools/qa/motion-fidelity.mjs', '--browser', 'webkit');
  assert.equal(r.status, 3);
  assert.match(r.stdout, /non lancé/);
});
test('« non lancé » seulement pour un moteur absent, pas pour une autre erreur de lancement', () => {
  assert.ok(isMissingEngine(new Error("browserType.launch: Executable doesn't exist at /x/y")));
  assert.ok(!isMissingEngine(new Error('browserType.launch: Target page, context or browser has been closed')));
  assert.ok(!isMissingEngine(undefined));
});
