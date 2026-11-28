/** Sens d'une navigation entre pages : `none` (premier affichage), `forward`, `back`, `same` (fondu, même niveau sans ordre connu). */
export type LcPageDirection = 'none' | 'forward' | 'back' | 'same';

/** Pile d'historique du navigateur vue de l'application : chemins seuls (sans `?query` ni `#fragment`). @internal */
export interface LcNavHistory {
  readonly urls: readonly string[];
  readonly index: number;
  /** Titre résolu de chaque entrée, parallèle à `urls` ; absent tant qu'aucun pas n'en fournit. */
  readonly titles?: readonly string[];
}

/** Une navigation terminée : `url` est l'URL finale (après redirections). @internal */
export interface LcNavStepInput {
  readonly url: string;
  readonly trigger: 'imperative' | 'popstate';
  readonly replace?: boolean;
  /** Titre résolu de la page : il suit l'entrée de `url` (remplacée ou empilée). */
  readonly title?: string;
}

/** Pile de départ, avant tout affichage. @internal */
export const LC_NAV_HISTORY_EMPTY: LcNavHistory = { urls: [], index: -1 };

/** @internal */
export const pathOf = (url: string): string => url.split(/[?#]/, 1)[0];
const segmentsOf = (url: string): string[] => pathOf(url).split('/').filter(Boolean);

const sectionOf = (url: string): string => pathOf(url).replace(/\/$/, '');

/** Niveau d'une page : 1 pour la rubrique exacte d'une entrée de `order`, sinon nombre de segments non vides du chemin, au moins 1. @internal */
export function lcPathLevel(url: string, order: readonly string[] = []): number {
  const path = sectionOf(url);
  if (order.some((entry) => sectionOf(entry) === path)) return 1;
  return Math.max(1, segmentsOf(url).length);
}

/** Position de la rubrique d'un chemin : entrée de `order` égale au chemin, sinon préfixe de segment le plus long ; -1 sans correspondance. */
function sectionRank(path: string, order: readonly string[]): number {
  const exact = order.findIndex((entry) => sectionOf(entry) === path);
  if (exact >= 0) return exact;
  let best = -1;
  let length = -1;
  order.forEach((entry, index) => {
    const section = sectionOf(entry);
    if (path.startsWith(section + '/') && section.length > length) [best, length] = [index, section.length];
  });
  return best;
}

function compare(from: string, to: string, order: readonly string[]): LcPageDirection {
  const levels = lcPathLevel(to, order) - lcPathLevel(from, order);
  if (levels) return levels > 0 ? 'forward' : 'back';
  const [a, b] = [sectionRank(sectionOf(from), order), sectionRank(sectionOf(to), order)];
  return a < 0 || b < 0 || a === b ? 'same' : b > a ? 'forward' : 'back';
}

/**
 * Sens de la navigation `step` et pile mise à jour (fonction pure, spec mouvement v2 §5.4.3).
 * `order` : URL des rubriques du registre dans l'ordre de l'écran (vide au rendu serveur et avec `navMode='none'`).
 * @internal
 */
export function lcNavStep(
  history: LcNavHistory,
  step: LcNavStepInput,
  order: readonly string[],
): { direction: LcPageDirection; history: LcNavHistory } {
  const path = pathOf(step.url);
  const { urls, index } = history;
  // shortcut: la pile sans titres n'existe que pour les appels sans `title` (les tests) ; le service en passe toujours un, à retirer avec ces tests.
  const tracked =history.titles !== undefined || step.title !== undefined;
  const titles = history.titles ?? urls.map(() => '');
  const stack = (nextUrls: readonly string[], nextIndex: number, nextTitles: readonly string[]): LcNavHistory =>
    tracked ? { urls: nextUrls, index: nextIndex, titles: nextTitles } : { urls: nextUrls, index: nextIndex };
  if (!urls.length) return { direction: 'none', history: stack([path], 0, [step.title ?? '']) };

  if (step.trigger === 'popstate') {
    const before = urls.slice(0, index).lastIndexOf(path);
    if (before >= 0) return { direction: 'back', history: { ...history, index: before } };
    const after = urls.indexOf(path, index + 1);
    if (after >= 0) return { direction: 'forward', history: { ...history, index: after } };
    // Entrée inconnue de la pile : on juge au niveau et on ne touche pas à la pile.
    return { direction: compare(urls[index], path, order), history };
  }

  const direction = compare(urls[index], path, order);
  const title = step.title ?? '';
  if (step.replace) return { direction, history: stack(urls.map((url, i) => (i === index ? path : url)), index, titles.map((t, i) => (i === index ? title : t))) };
  return { direction, history: stack([...urls.slice(0, index + 1), path], index + 1, [...titles.slice(0, index + 1), title]) };
}
