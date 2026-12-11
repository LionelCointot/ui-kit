// Prise de l'instantané « avant » (spec 2026-12-effets-et-decor, T0), à relancer seulement sur le kit tel qu'à 4362f6f :
//   node tools/qa/effets-decor/snapshot-avant.mjs variables     valeurs calculées des --lc-* par thème -> packages/tokens/test-fixtures/snapshots/variables.json
//   node tools/qa/effets-decor/snapshot-avant.mjs page          fonds et flou de la page de test (Storybook construit, STORYBOOK_DIR ou dist/storybook) -> snapshots/page.json
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { launch } from '../launch.mjs';
import { computedVariables, launchOptions, snapshots, THEMES } from './lib.mjs';

const what = process.argv[2];
const write = (file, data) => { mkdirSync(snapshots, { recursive: true }); writeFileSync(path.join(snapshots, file), `${JSON.stringify(data, null, 1)}\n`); console.log(`écrit ${file}`); };
const browser = await launch(launchOptions);
try {
  if (what === 'variables') {
    const out = {};
    for (const theme of THEMES) { out[theme.name] = await computedVariables(browser, theme); console.log(`${theme.name} : ${Object.keys(out[theme.name]).length} variables`); }
    write('variables.json', out);
  } else if (what === 'page') {
    const { measurePage } = await import('./page.mjs');
    write('page.json', await measurePage(browser));
  } else { console.error('Usage : snapshot-avant.mjs variables|page'); process.exit(2); }
} finally { await browser.close(); }
