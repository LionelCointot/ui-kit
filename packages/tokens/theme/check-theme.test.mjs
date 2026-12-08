// Tests unitaires du contrôle de contraste de la matière et du décor (les critères CA-10 et CA-11 sont dans effets-decor-contrast.acceptance.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backgroundSamples, checkMaterialContrast, themeContrastIssues } from './check-theme.js';

const BASE = { 'color.background': '#f9f9f7', 'color.on-surface': '#0b0b0b', 'color.on-surface-muted': '#52514e', 'color.border-strong': '#898781', 'color.focus-ring': '#2a78d6', 'color.on-primary': '#ffffff', 'color.surface-raised': '#ffffff', 'color.surface': '#ffffff' };
const lines = (overrides) => checkMaterialContrast((tokenPath) => ({ ...BASE, ...overrides })[tokenPath], (tokenPath) => Object.hasOwn(overrides, tokenPath));
const find = (result, foreground, background) => result.find((line) => line.foregroundPath === foreground && line.backgroundPath.includes(background));

test('un thème sans matière ni décor n\'ajoute aucune paire', () => {
  assert.deepEqual(lines({}), []);
});

test('échantillons : fond puis chaque arrêt du décor composé dessus, sans doublon', () => {
  assert.deepEqual(backgroundSamples('#f9f9f7', 'linear-gradient(rgba(0, 0, 0, 0.5) 0%, #f9f9f7 100%)'), ['#f9f9f7', '#7d7d7c']);
  assert.deepEqual(backgroundSamples('#f9f9f7', 'none'), ['#f9f9f7']);
});

test('fond de page transparent (décision 16) : aucun échantillon, donc aucune paire translucide, et aucun refus', () => {
  const overrides = { 'color.background': 'rgba(0, 0, 0, 0)', 'material.content.fill': 'rgba(255, 255, 255, 0.4)' };
  assert.deepEqual(backgroundSamples('rgba(0, 0, 0, 0)', undefined), []);
  assert.deepEqual(lines(overrides), []);
  // Un arrêt opaque du décor redevient un échantillon : la teinte est alors contrôlée dessus.
  const withDecor = lines({ ...overrides, 'decor.background-image': 'linear-gradient(#1a1a2e 0%, #1a1a2e 100%)' });
  assert.match(find(withDecor, 'sys.color.on-surface-muted', 'content.fill').backgroundPath, /#1a1a2e/);
});

test('teinte opaque sans échantillon : évaluée sur elle-même', () => {
  const result = lines({ 'color.background': 'rgba(0, 0, 0, 0)', 'material.layer.fill': '#ffffff' });
  assert.equal(find(result, 'sys.color.on-surface', 'layer.fill').ok, true);
});

test('un dégradé de surface : chaque arrêt est composé sur la teinte composée, le pire ratio compte', () => {
  const result = lines({ 'material.content.fill': 'rgba(255, 255, 255, 0.9)', 'material.content.fill-image': 'linear-gradient(#ffffff 0%, #1a1a2e 100%)' });
  const line = find(result, 'sys.color.on-surface', 'content.fill');
  assert.match(line.backgroundPath, /arrêt #1a1a2e/);
  assert.equal(line.ok, false);
});

test('surface qui flotte : la teinte est composée sur on-surface, avec on-surface dessus', () => {
  const [bad, good] = [0.3, 0.6].map((alpha) => find(lines({ 'material.layer.fill': `rgba(255, 255, 255, ${alpha})` }), 'sys.color.on-surface', 'sur sys.color.on-surface'));
  assert.equal(bad.ok, false);
  assert.equal(good.ok, true);
});

test('themeContrastIssues : paire de base en échec et teinte illisible, avec leurs codes ; thème lisible : aucun problème', () => {
  assert.deepEqual(themeContrastIssues({ extends: 'default', overrides: {} }), []);
  const base = themeContrastIssues({ extends: 'default', overrides: { 'color.on-surface-muted': '#cccccc' } });
  assert.ok(base.some((issue) => issue.code === 'contrast-insufficient'));
  const glass = themeContrastIssues({ extends: 'default', overrides: { 'color.on-surface-muted': '#5b6670', 'material.content.fill': 'rgba(255, 255, 255, 0.4)', 'decor.background-image': 'linear-gradient(#1a1a2e 0%, #1a1a2e 100%)' } });
  assert.ok(glass.some((issue) => issue.code === 'contrast-translucent' && /#1a1a2e/.test(issue.message)));
});
