// axe-core dans la page (window.axe déjà injecté) avec reprise : l'addon a11y de Storybook lance son propre `axe.run`, et un second appel pendant le premier lève « Axe is already running ». On attend (10 s au plus) puis on relance ; toute autre erreur remonte.

/** Résumé commun des violations, exécuté dans la page. */
export const summary = (run) => run.violations.map((x) => ({ id: x.id, impact: x.impact, n: x.nodes.length, t: x.nodes[0]?.target?.join(' ') }));

/** Lance `axe.run(contexte, options)` dans `page` et rend `post(run)` (fonction sérialisée, exécutée dans la page ; `summary` par défaut). */
export const axeRun = (page, options, post = summary, context = '#storybook-root') => page.evaluate(`(async () => {
  for (let i = 0; ; i += 1) {
    try {
      const run = await window.axe.run(document.querySelector(${JSON.stringify(context)}), ${JSON.stringify(options)});
      return (${post})(run);
    } catch (error) {
      if (i >= 50 || !String(error?.message).includes('already running')) throw error;
      await new Promise((r) => setTimeout(r, 200));
    }
  }
})()`);
