/** Sens d'une navigation entre pages, donné par le geste : `none` (premier affichage), `forward`, `back`, `section` (immédiat : menu, barre du bas, en-tête du cadre). */
export type LcPageDirection = 'none' | 'forward' | 'back' | 'section';

/** Une entrée de l'historique vue de l'application. `key` : identité pour le kit, jamais réemployée ; `url` : chemin seul ; `href` : adresse entière, si elle a un `?query` ou un `#` ; `id` : `navigationId` que le routeur range dans `history.state`. @internal */
export interface LcNavEntryRef {
  readonly key: number;
  readonly url: string;
  readonly href?: string;
  readonly title: string;
  readonly id: number | null;
  /** Geste qui l'a ouverte ; absent : un lien du contenu. */
  readonly gesture?: 'back' | 'section';
}

/** @internal */
export interface LcNavHistory {
  readonly entries: readonly LcNavEntryRef[];
  readonly index: number;
}

/** Une navigation : `url` est l'URL finale (après redirections). @internal */
export interface LcNavStepInput {
  readonly url: string;
  readonly title?: string;
  readonly trigger: 'imperative' | 'popstate';
  /** Geste annoncé pour une navigation impérative ; sans lui, on avance. */
  readonly gesture?: 'back' | 'section';
  readonly replace?: boolean;
  /** popstate : `navigationId` de l'entrée restaurée. */
  readonly restoredId?: number | null;
  /** `navigationId` rangé dans `history.state` après la navigation. */
  readonly id?: number | null;
}

/** Pile de départ, avant tout affichage. @internal */
export const LC_NAV_HISTORY_EMPTY: LcNavHistory = { entries: [], index: -1 };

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

/** Sens de la navigation `step` et pile mise à jour (fonction pure). @internal */
export function lcNavStep(history: LcNavHistory, step: LcNavStepInput): { direction: LcPageDirection; history: LcNavHistory } {
  const url = pathOf(step.url);
  const { entries, index } = history;
  // Plus grande que toutes les clés présentes, y compris celles qu'on va couper : une clé ne resservira pas.
  const entry: LcNavEntryRef = { key: Math.max(0, ...entries.map((e) => e.key)) + 1, url, title: step.title ?? '', id: step.id ?? null, gesture: step.gesture, ...(step.url !== url && { href: step.url }) };
  if (!entries.length) return { direction: 'none', history: { entries: [entry], index: 0 } };

  if (step.trigger === 'popstate') {
    // Le chemin confirme l'identifiant : après un rechargement, le routeur recompte depuis 1.
    let at = step.restoredId == null ? -1 : entries.findIndex((e) => e.id === step.restoredId && e.url === url);
    if (at < 0) at = entries.slice(0, index).map((e) => e.url).lastIndexOf(url);
    if (at < 0) at = entries.findIndex((e, i) => i >= index && e.url === url);
    // Inconnue (rechargement) : elle précède tout ce qu'on connaît.
    if (at < 0) return { direction: 'back', history: { entries: [entry, ...entries], index: 0 } };
    return {
      direction: at > index ? 'forward' : 'back',
      history: { entries: entries.map((e, i) => (i === at ? { ...e, href: entry.href, title: entry.title, id: entry.id } : e)), index: at },
    };
  }

  const direction = step.gesture ?? 'forward';
  // Remplacée, ou même page avec un autre filtre : l'entrée garde ce qui l'avait ouverte.
  const opened = step.replace || url === entries[index].url ? { ...entry, gesture: step.gesture ?? entries[index].gesture } : entry;
  if (step.replace) return { direction, history: { entries: entries.map((e, i) => (i === index ? opened : e)), index } };
  return { direction, history: { entries: [...entries.slice(0, index + 1), opened], index: index + 1 } };
}
