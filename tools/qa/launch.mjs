// Lanceur de navigateur commun des suites : `--browser chromium|webkit` (défaut chromium) ou variable QA_BROWSER (transmise par run.mjs).
// Moteur absent : la suite écrit « non lancé » et sort avec le code NOT_RUN, jamais un faux vert. L'option est retirée de process.argv pour que les suites ne la prennent pas pour un argument à elles.
import { createRequire } from 'node:module';

export const ENGINES = ['chromium', 'webkit'];
export const NOT_RUN = 3;
const pw = createRequire(import.meta.url)('playwright');

/** Moteur demandé : `--browser x` (retiré de argv) sinon QA_BROWSER sinon chromium ; undefined si la valeur est inconnue. */
export const parseBrowser = (argv, env = {}) => {
  const i = argv.indexOf('--browser');
  const name = i >= 0 ? argv.splice(i, 2)[1] : env.QA_BROWSER || 'chromium';
  return ENGINES.includes(name) ? name : undefined;
};
export const engine = parseBrowser(process.argv, process.env);
if (!engine) { console.error(`KO moteur inconnu (--browser ${ENGINES.join('|')})`); process.exit(2); }

/** Lance le moteur choisi ; Chrome installé de préférence pour chromium, sinon le Chromium de Playwright. */
export async function launch(options = {}) {
  try {
    if (engine === 'webkit') return await pw.webkit.launch(options);
    return await pw.chromium.launch({ ...options, channel: 'chrome' }).catch(() => pw.chromium.launch(options));
  } catch (e) {
    console.log(`non lancé : ${engine} absent de ce poste (${String(e.message).split('\n')[0]})`);
    process.exit(NOT_RUN);
  }
}
