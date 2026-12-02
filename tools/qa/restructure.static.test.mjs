// Tests d'acceptation statiques J1f-1 (docs/specs/2026-12-kit-restructure-j1f1.md, §9) : retrait des symboles fusionnés (CA-1 à CA-5, CA-8, CA-9).
// Les CHANGELOG, `docs/` et les specs sont exclus du balayage ; ce fichier aussi, puisqu'il nomme les symboles.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const kit = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const copro = path.resolve(kit, '..', 'copro-ticket', 'frontend', 'src');
const SKIP_DIRS = new Set(['node_modules', 'dist', '.angular', '.qa-logs', 'storybook-static']);
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const file = path.join(dir, e.name);
  if (e.isDirectory()) return SKIP_DIRS.has(e.name) ? [] : walk(file);
  return /\.(ts|css|html|mjs|js|md|mdx)$/.test(e.name) && !/^CHANGELOG/.test(e.name) && file !== fileURLToPath(import.meta.url) ? [file] : [];
});

/** Sélecteurs, symboles et fichiers retirés (O1 à O4). `LcStatusBadgeKind` et les classes `.lc-drawer-*` du panneau latéral restent (spec §5.1). */
const REMOVED = [
  /\blc-(?:money-input|percent-input|region-select|department-select)(?![\w-])/, /<lc-status-badge(?![\w-])/, /selector:\s*'lc-status-badge'/, /<lc-drawer(?![\w-])/, /selector:\s*'lc-drawer'/,
  /\bLc(?:MoneyInput|PercentInput|StatusBadge|RegionSelect|DepartmentSelect|DrawerInitialFocus|Drawer)Component\b/, /\bLcDrawer(?:Service|Config|Ref|Side|Size|InitialFocusDirective)\b/,
  /\bLC_DRAWER_DATA\b/, /\blcDrawer(?:InitialFocus|Actions)\b/, /\.afterClosed\(\)\s*\.subscribe\(/,
];
const REMOVED_FILES = [
  'forms/src/numeric/money-input.component.ts', 'forms/src/numeric/money-input.component.spec.ts', 'forms/src/numeric/percent-input.component.ts',
  'feedback/src/status-badge', 'geo/src/code-select/region-select.component.ts', 'geo/src/code-select/department-select.component.ts', 'overlay/src/drawer',
].map((f) => path.join(kit, 'packages', 'angular', f));
/** Colonne de `lc-data-table` encore écrite `{ key, label }` (O5), ou lue par `.key` / `.label` dans le composant. */
const OLD_COLUMN = /\{\s*key:\s*['"][\w.-]+['"]\s*,\s*label:/;
const OLD_COLUMN_READ = /\bcolumn(?:\(\))?\.(?:key|label)\b|\.column\.(?:key|label)\b/;
// La fixture de types CA-5 écrit `{ key, label }` exprès, sous @ts-expect-error : elle prouve que le contrat refuse l'ancienne forme.
const OLD_COLUMN_FIXTURE = path.join(kit, 'tools', 'qa', 'types', 'column-contract.fixture.ts');
const usesDataTable = (text) => /\bLcDataColumn\b|<lc-data-table\b/.test(text);

function offenders(files) {
  const found = [];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const re of REMOVED) if (re.test(text)) found.push(`${file} : ${re}`);
    if (file !== OLD_COLUMN_FIXTURE && usesDataTable(text) && OLD_COLUMN.test(text)) found.push(`${file} : colonne { key, label }`);
    if (/data-table[\\/](?!.*\.spec\.ts$).*\.(ts|html)$/.test(file) && OLD_COLUMN_READ.test(text)) found.push(`${file} : column.key / column.label`);
  }
  return found;
}

test('CA-1 à CA-5 [J1f-1] le kit ne contient plus aucun symbole, sélecteur ni fichier retiré', () => {
  const roots = ['packages/angular', '.storybook', 'tools/qa'].map((d) => path.join(kit, d)).filter(existsSync);
  const files = roots.flatMap(walk);
  assert.ok(files.length > 100, `${files.length} fichiers balayés`);
  const found = [...REMOVED_FILES.filter(existsSync).map((f) => `${f} : fichier ou dossier à supprimer`), ...offenders(files)];
  assert.deepEqual(found, []);
});

test('CA-8 [J1f-1] le front de copro-ticket n\'utilise plus aucun symbole retiré', { skip: !existsSync(copro) && 'dépôt voisin copro-ticket absent' }, () => {
  const files = walk(copro).filter((f) => !f.includes(`${path.sep}api${path.sep}generated`));
  assert.ok(files.length > 20, `${files.length} fichiers balayés`);
  assert.deepEqual(offenders(files), []);
});
