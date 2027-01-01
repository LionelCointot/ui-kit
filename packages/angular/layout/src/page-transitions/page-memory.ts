// Ce que le kit garde de chaque entrée d'historique quittée, et comment il juge que la page revenue a son contenu (spec 2027-01-mouvement-des-pages, §4).
import type { Photo } from './page-photo';

export const MEMORY_MAX = 50;
/** Une photo est un arbre de nœuds entier : seules les dernières pages quittées gardent la leur. */
export const PHOTO_MAX = 5;
/** Premiers gestes de la personne : plus rien ne lui est repris (photo, défilement, focus). */
const USER_GESTURES = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
const PENDING = '[aria-busy="true"], lc-skeleton, lc-spinner';
const STATE = 'lc-empty-state, lc-error-state';

/** Ce qu'une page montre : éléments en attente visibles, longueur du texte, bas dans le document, état vide ou d'erreur, textes des alertes. */
export interface PageShot {
  readonly pending: number;
  readonly text: number;
  readonly bottom: number;
  readonly state: boolean;
  readonly alerts: readonly string[];
}

/** Le lien touché sur la page quittée, et le chemin de la page qu'il a ouverte. */
export interface PageLink {
  readonly href: string;
  /** Rang de la carte parmi celles qui mènent à la même page. */
  readonly rank: number;
  readonly card: boolean;
  readonly opened: string;
}

export interface PageMemory {
  readonly scroll: number;
  /** Hauteur de `<main>`, tenue au retour tant que le contenu manque. */
  readonly height: number;
  readonly shot: PageShot;
  readonly link: PageLink | null;
  readonly photo: Photo | null;
}

export function shootPage(pages: readonly Element[]): PageShot {
  const view = pages[0]?.ownerDocument.defaultView;
  const shown = (selector: string) => pages.flatMap((page) => [...page.querySelectorAll(selector)]).filter((element) => element.checkVisibility?.() ?? true);
  return {
    pending: shown(PENDING).length,
    state: shown(STATE).length > 0,
    alerts: shown('[role="alert"]').map((element) => element.textContent?.trim() ?? '').filter(Boolean),
    text: pages.reduce((length, page) => length + (page.textContent ?? '').replace(/\s+/g, '').length, 0),
    bottom: Math.max(0, ...pages.map((page) => page.getBoundingClientRect().bottom + (view?.scrollY ?? 0))),
  };
}

/** Vrai quand la page revenue (`now`) peut se montrer à la place de celle qu'on a laissée (`left`), au défilement `scroll` dans un écran haut de `view`. */
export function pageReady(left: PageShot, now: PageShot, scroll: number, view: number): boolean {
  // Une erreur ou un état vide est la réponse, même bien plus court que ce qu'on a laissé : jamais caché.
  if (!now.pending && (now.state || now.alerts.some((alert) => !left.alerts.includes(alert)))) return true;
  return now.pending <= left.pending && now.text >= left.text / 2 && (!scroll || now.bottom >= Math.min(left.bottom, scroll + view) - 1);
}

/**
 * Le focus revient au lien touché quand il apparaît (liste rendue après une réponse d'API), au plus `ms` et jusqu'au premier geste ; si la page a déplacé le focus
 * elle-même entre-temps (champ de recherche, `lcOwnFocus`), on ne le lui reprend pas. `focused` : ce que le kit avait mis au focus. Rend l'arrêt.
 */
export function focusWhenRendered(root: Element, find: () => HTMLElement | null, focused: Element | null, ms: number): () => void {
  const doc = root.ownerDocument;
  return watchUntil(root, () => {
    const link = find();
    const active = doc.activeElement;
    if (link && (!active || active === doc.body || active === focused)) link.focus({ preventScroll: true });
    return !!link;
  }, ms, () => {}).stop;
}

/** Range `page` comme la plus récemment quittée ; oublie la plus ancienne entrée, et les photos au-delà de `PHOTO_MAX`. */
export function rememberPage(memory: Map<number, PageMemory>, key: number, page: PageMemory): void {
  memory.delete(key);
  memory.set(key, page);
  if (memory.size > MEMORY_MAX) memory.delete(memory.keys().next().value!);
  for (const [old, kept] of [...memory].slice(0, -PHOTO_MAX)) if (kept.photo) memory.set(old, { ...kept, photo: null });
}

/**
 * Guette `root` jusqu'à ce que `done` soit vrai (`perFrame` : jugé au plus une fois par image, sinon à chaque changement), `ms` écoulées ou le premier geste de la personne ; `end(moved)` n'est appelé qu'une fois,
 * `moved` vrai si elle a agi (ou si `stop` coupe le guet). `gesture` : appelé à chacun de ses gestes, à la place de l'arrêt.
 */
export function watchUntil(root: Element, done: () => boolean, ms: number, end: (moved: boolean) => void, { perFrame = false, gesture }: { perFrame?: boolean; gesture?: () => void } = {}): { check(): void; stop(): void } {
  const doc = root.ownerDocument;
  let frame = 0;
  let live = true;
  const finish = (moved: boolean) => {
    if (!live) return;
    live = false;
    observer.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    for (const type of USER_GESTURES) doc.removeEventListener(type, act, true);
    end(moved);
  };
  const stop = () => finish(true);
  const act = gesture ?? stop;
  const check = () => {
    if (live && done()) finish(false);
  };
  const observer = new MutationObserver(() => {
    if (!perFrame) return check();
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      check();
    });
  });
  const timer = setTimeout(() => finish(false), ms);
  observer.observe(root, { childList: true, subtree: true, attributes: true, characterData: true });
  for (const type of USER_GESTURES) doc.addEventListener(type, act, { capture: true, passive: true });
  return { check, stop };
}
