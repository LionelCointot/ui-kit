/**
 * Sens d'une navigation entre pages, d'après ce qui l'a déclenchée et jamais d'après les adresses : `none` (premier affichage), `forward` (lien ou bouton du contenu, avance du navigateur),
 * `back` (retour : bouton, navigateur, glissement), `side` (menu ou onglet : changement de rubrique).
 */
export type LcPageDirection = 'none' | 'forward' | 'back' | 'side';

/** Déclencheur d'une navigation par adresse, quand ce n'est ni un lien ni un bouton du contenu : `section` (menu, onglet), `back` (retour qui nomme sa page). @internal */
export type LcNavBy = 'section' | 'back';

/** Pile d'historique du navigateur vue de l'application : chemins seuls (sans `?query` ni `#fragment`). @internal */
export interface LcNavHistory {
  readonly urls: readonly string[];
  readonly index: number;
  /** Titre résolu de chaque entrée, parallèle à `urls` ; absent tant qu'aucun pas n'en fournit. */
  readonly titles?: readonly string[];
  /** Ce qui a mené à chaque entrée, parallèle à `urls` ; absent tant qu'aucune n'est venue d'ailleurs que du contenu. */
  readonly bys?: readonly (LcNavBy | undefined)[];
  /** Identifiant de la navigation du routeur qui a posé chaque entrée, parallèle à `urls` : il la retrouve quand la même adresse est là deux fois. */
  readonly ids?: readonly (number | undefined)[];
}

/** Une navigation terminée : `url` est l'URL finale (après redirections). @internal */
export interface LcNavStepInput {
  readonly url: string;
  readonly trigger: 'imperative' | 'popstate';
  readonly replace?: boolean;
  readonly by?: LcNavBy | null;
  readonly id?: number;
  /** `popstate` : identifiant que porte l'entrée rejointe (`NavigationStart.restoredState`). */
  readonly restored?: number;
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

/** Sens de côté entre deux pages : 1 vers une rubrique plus bas à l'écran, -1 plus haut, 0 même rubrique ou ordre inconnu. */
function side(from: string, to: string, order: readonly string[]): -1 | 0 | 1 {
  const [a, b] = [sectionRank(sectionOf(from), order), sectionRank(sectionOf(to), order)];
  return a < 0 || b < 0 || a === b ? 0 : b > a ? 1 : -1;
}

/** Vrai si `url` est dans une rubrique du registre, autre que celle de `than` quand elle est donnée. @internal */
export function lcInSection(url: string, order: readonly string[], than?: string): boolean {
  const rank = sectionRank(sectionOf(url), order);
  return rank >= 0 && (than === undefined || rank !== sectionRank(sectionOf(than), order));
}

/**
 * Mouvement de la navigation `step` et pile mise à jour (fonction pure, `docs/specs/2027-01-sens-des-pages-et-arrivee.md`).
 * `lateral` : null, la page bouge en profondeur (empilement) ; sinon elle change de rubrique, de côté. Un retour refait à l'envers le mouvement qui avait mené à la page quittée.
 * `order` : URL des rubriques du registre dans l'ordre de l'écran (vide au rendu serveur et avec `navMode='none'`).
 * @internal
 */
export function lcNavStep(
  history: LcNavHistory,
  step: LcNavStepInput,
  order: readonly string[],
): { direction: LcPageDirection; lateral: -1 | 0 | 1 | null; history: LcNavHistory } {
  const path = pathOf(step.url);
  const { urls, index } = history;
  // shortcut: la pile sans titres n'existe que pour les appels sans `title` (les tests) ; le service en passe toujours un, à retirer avec ces tests.
  const tracked = history.titles !== undefined || step.title !== undefined;
  const titles = history.titles ?? urls.map(() => '');
  const bys = history.bys ?? urls.map(() => undefined);
  const ids = history.ids ?? urls.map(() => undefined);
  const title = step.title ?? '';
  type Entry = { readonly url: string; readonly title: string; readonly by: LcNavBy | undefined; readonly id: number | undefined };
  const entries = urls.map((url, i): Entry => ({ url, title: titles[i], by: bys[i], id: ids[i] }));
  const stack = (next: readonly Entry[], nextIndex: number): LcNavHistory => ({
    urls: next.map((entry) => entry.url),
    index: nextIndex,
    ...(tracked && { titles: next.map((entry) => entry.title) }),
    ...(next.some((entry) => entry.by) && { bys: next.map((entry) => entry.by) }),
    ...(next.some((entry) => entry.id !== undefined) && { ids: next.map((entry) => entry.id) }),
  });
  const arrived: Entry = { url: path, title, by: undefined, id: step.id };
  if (!urls.length) return { direction: 'none', lateral: null, history: stack([arrived], 0) };

  const from = urls[index];
  if (step.trigger === 'popstate') {
    const known = step.restored === undefined ? -1 : entries.findIndex((entry) => entry.id === step.restored && entry.url === path);
    const before = urls.slice(0, index).lastIndexOf(path);
    const at = known >= 0 ? known : before >= 0 ? before : urls.indexOf(path, index + 1);
    if (at >= 0) {
      const back = at < index;
      // Le routeur réécrit l'identifiant de l'entrée rejointe.
      const next = step.id === undefined ? history : stack(entries.map((entry, i) => (i === at ? { ...entry, id: step.id } : entry)), at);
      return { direction: back ? 'back' : 'forward', lateral: bys[back ? index : at] === 'section' ? side(from, path, order) : null, history: { ...next, index: at } };
    }
    // Entrée d'avant un rechargement : la pile ne la connaît pas. C'est un retour, sauf très rare « suivant » juste après le rechargement ; elle prend sa place avant la page quittée.
    return { direction: 'back', lateral: null, history: stack([arrived, ...entries.slice(index)], 0) };
  }

  const by = step.by ?? undefined;
  const direction = by === 'section' ? 'side' : (by ?? 'forward');
  const lateral = by === 'section' ? side(from, path, order) : null;
  // Remplacée par un lien, ou même page avec un autre filtre : l'entrée garde ce qui avait mené à elle, le retour saute toujours au même endroit.
  const entry: Entry = { ...arrived, by: step.replace || path === from ? (by ?? bys[index]) : by };
  return { direction, lateral, history: step.replace ? stack(entries.map((old, i) => (i === index ? entry : old)), index) : stack([...entries.slice(0, index + 1), entry], index + 1) };
}
