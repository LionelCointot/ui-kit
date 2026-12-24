// Tests unitaires du contrôle de contraste de la matière et du décor (les critères CA-10 et CA-11 sont dans effets-decor-contrast.acceptance.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backgroundSamples, checkComponentContrast, checkMaterialContrast, mixToward, themeContrastIssues } from './check-theme.js';
import { fillSolid } from './material.js';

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
  assert.ok(base.some((issue) => issue.code === 'contrast-insufficient' && issue.path === 'color.on-surface-muted' && /^Contraste insuffisant \(contrast-insufficient\) : sys\.color\.on-surface-muted/.test(issue.message)));
  const glass = themeContrastIssues({ extends: 'default', overrides: { 'color.on-surface-muted': '#5b6670', 'material.content.fill': 'rgba(255, 255, 255, 0.4)', 'decor.background-image': 'linear-gradient(#1a1a2e 0%, #1a1a2e 100%)' } });
  assert.ok(glass.some((issue) => issue.code === 'contrast-translucent' && /#1a1a2e/.test(issue.message)));
});

// En-tête flottant (décision 167) : sombre, à texte clair, posé sur un `on-surface` sombre.
const HEADER = { 'material.chrome.header-fill': 'rgba(20, 30, 60, 0.85)', 'color.on-surface': '#111111', 'color.focus-ring': '#8ab4f8' };
const headerLines = (overrides, header) => checkMaterialContrast((tokenPath) => ({ ...BASE, ...HEADER, ...overrides })[tokenPath], (tokenPath) => Object.hasOwn({ ...HEADER, ...overrides }, tokenPath), header);

test('en-tête sombre à texte clair : accepté sur on-surface, refusé avec le texte du corps', () => {
  const light = [{ path: 'shell.header-color', value: '#ffffff' }, { path: 'shell.header-color-muted', value: '#ffffff', mix: 15 }, { path: 'sys.color.border-strong', value: '#ffffff', mix: 65 }];
  assert.deepEqual(headerLines({}, light).filter((line) => !line.ok), []);
  assert.ok(headerLines({}).some((line) => !line.ok && /sur sys\.color\.on-surface/.test(line.backgroundPath)));
});

test('border-strong de l\'en-tête : valeur recalculée par la portée quand les textes d\'en-tête sont fournis', () => {
  const line = (header) => find(headerLines({ 'color.border-strong': '#222222' }, header), 'sys.color.border-strong', 'header-fill');
  assert.equal(line(undefined).ok, false);
  assert.equal(line([{ path: 'shell.header-color', value: '#ffffff' }, { path: 'sys.color.border-strong', value: '#ffffff', mix: 65 }]).ok, true);
  assert.equal(line([{ path: 'shell.header-color', value: '#ffffff' }, { path: 'sys.color.border-strong', value: '#ffffff', mix: 5 }]).ok, false);
});

test('anneau de focus de l\'en-tête : celui de la portée (texte d\'en-tête), pas celui de la page', () => {
  const overrides = { 'material.chrome.header-fill': 'rgba(8, 12, 24, 0.95)', 'color.focus-ring': '#1e3a8a' };
  const ring = (text) => find(headerLines(overrides, [{ path: 'shell.header-color', value: text }]), 'sys.color.focus-ring', 'header-fill');
  assert.equal(ring('#ffffff').ok, true);
  assert.equal(ring('#0d1426').ok, false);
  assert.equal(find(headerLines(overrides), 'sys.color.focus-ring', 'header-fill').ok, false);
});

test('shell.header-background réglé : header-fill n\'est plus contrôlé', () => {
  assert.deepEqual(headerLines({ 'shell.header-background': '#ffffff' }), []);
});

test('themeContrastIssues : l\'en-tête flottant à texte du corps clair est accepté à l\'exécution', () => {
  const issues = themeContrastIssues({ extends: 'dark', overrides: { 'material.chrome.header-fill': 'rgba(20, 30, 60, 0.85)', 'color.focus-ring': '#8ab4f8' } });
  assert.deepEqual(issues.filter((issue) => /header-fill/.test(issue.message)), []);
});

test('en-tête : textes atténués et contour se mélangent vers la teinte sur color.background (--_h-solid), quel que soit le fond du décor', () => {
  const tint = 'rgba(20, 30, 60, 0.3)';
  const solid = fillSolid(tint, BASE['color.background']);
  const header = [{ path: 'shell.header-color', value: '#ffffff' }, { path: 'shell.header-color-muted', value: '#ffffff', mix: 15 }, { path: 'sys.color.border-strong', value: '#ffffff', mix: 65 }];
  const result = headerLines({ 'material.chrome.header-fill': tint, 'decor.background-image': 'linear-gradient(#000000, #000000)' }, header);
  assert.equal(find(result, 'shell.header-color-muted', 'header-fill').foregroundValue, mixToward('#ffffff', solid, 15));
  assert.equal(find(result, 'sys.color.border-strong', 'header-fill').foregroundValue, mixToward(solid, '#ffffff', 65));
});

// Couleurs de composant réglables : le texte est celui que lit la feuille du composant, l'absent des deux prend sa valeur de repli. Base « default ».
const componentIssues = (overrides) => themeContrastIssues({ extends: 'default', overrides }).map(({ path, code }) => `${path} ${code}`);

test('couleurs de composant : un fond trop proche de son texte est refusé, chaque texte posé dessus est contrôlé', () => {
  for (const [token, texts] of Object.entries({
    'input.background': ['color.on-surface', 'color.on-surface-subtle'],
    'message-composer.background': ['color.on-surface', 'color.on-surface-muted'],
    'table.header-background': ['color.on-surface', 'color.on-surface-muted'],
    'data-table.chip-background': ['color.on-secondary-container'],
    'nav-item.badge-background': ['color.on-secondary-container'],
    'segmented-control.pill-bg': ['color.on-surface'],
  })) assert.deepEqual(componentIssues({ [token]: '#333333' }), texts.map((text) => `${text} contrast-insufficient`), token);
  assert.deepEqual(componentIssues({ 'tabbar.active-background': '#ffffff' }), ['color.on-primary contrast-insufficient']);
});

test('couleurs de composant : texte seul contrôlé sur le fond de repli, texte et fond réglés contrôlés ensemble', () => {
  assert.deepEqual(componentIssues({ 'segmented-control.pill-fg': '#ffffff' }), ['segmented-control.pill-fg contrast-insufficient']);
  assert.deepEqual(componentIssues({ 'segmented-control.pill-fg': '#ffffff', 'segmented-control.pill-bg': '#34506a' }), []);
  assert.deepEqual(componentIssues({ 'tabbar.active-color': '#0b0b0b', 'tabbar.active-background': '#0b0b0b' }), ['tabbar.active-color contrast-insufficient']);
});

test('couleurs de composant : translucide ignoré comme dans les paires de base, jeton absent sans paire de plus', () => {
  assert.deepEqual(componentIssues({ 'input.background': 'rgba(0, 0, 0, 0.9)', 'segmented-control.pill-fg': 'rgba(255, 255, 255, 0.9)' }), []);
  assert.deepEqual(checkComponentContrast(() => '#ffffff', () => false), []);
});
