// Lanceur de navigateur commun des suites : `--browser chromium|webkit` (défaut chromium) ou variable QA_BROWSER (transmise par run.mjs).
// Moteur absent (seulement) : la suite écrit « non lancé » et sort avec le code NOT_RUN, jamais un faux vert. L'option est retirée de process.argv pour que les suites ne la prennent pas pour un argument à elles.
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

/** Moteur absent du poste (Playwright : « Executable doesn't exist »), seule erreur qui vaut « non lancé ». */
export const isMissingEngine = (e) => /Executable doesn't exist/.test(String(e?.message));

/** Lance le moteur choisi : le Chromium de Playwright, sans canal (même version partout) ; QA_CHROMIUM=<exécutable> prend sa place sur un poste où Playwright ne trouve pas le sien. Une autre erreur est retentée une fois puis sort KO. `orThrow` : un moteur absent lève l'erreur au lieu de sortir (tests `node --test` qui se sautent). */
export async function launch(options = {}, { orThrow = false } = {}) {
  const type = pw[engine];
  for (let attempt = 1; ; attempt++) {
    try { return await type.launch(engine === 'chromium' && process.env.QA_CHROMIUM ? { executablePath: process.env.QA_CHROMIUM, ...options } : options); } catch (e) {
      if (isMissingEngine(e) && orThrow) throw e;
      if (isMissingEngine(e)) { console.log(`non lancé : ${engine} absent de ce poste (${String(e.message).split('\n')[0]})`); process.exit(NOT_RUN); }
      if (attempt === 2) { console.log(`KO lancement de ${engine} impossible : ${String(e.message).split('\n')[0]}`); process.exit(1); }
    }
  }
}
