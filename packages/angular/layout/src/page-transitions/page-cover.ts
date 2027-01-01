// La page revenue : hauteur tenue, défilements remis, et la photo laissée par-dessus tant que son contenu manque (spec 2027-01-mouvement-des-pages, §4).
import { pageReady, shootPage, watchUntil, type PageMemory } from './page-memory';
import { inlineStyles, showPhoto, type Photo } from './page-photo';

/** Au retour, durée maximale pendant laquelle une page sans contenu est couverte et tenue à sa hauteur. */
export const COVER_MAX_MS = 2000;

export interface Held {
  /** La photo à l'écran ; `null` sans elle, ou après le premier geste. */
  readonly cover: ReturnType<typeof showPhoto> | null;
  /** Ce qu'on avait de la page, tant que la personne n'y a pas touché. */
  readonly page: PageMemory | null;
  check(): void;
  stop(): void;
}

/**
 * Le kit remet lui-même le défilement, avant la première image : le navigateur ne le fait qu'au rechargement. Rend de quoi le lui rendre.
 * Limite : avec `scrollPositionRestoration` `'enabled'` ou `'top'`, le routeur d'Angular prend la main dès le démarrage et le rechargement revient en haut, avec ou sans le kit.
 */
export function takeScrollRestoration(view: Window): () => void {
  const manual = () => (view.history.scrollRestoration = 'manual');
  const auto = () => (view.history.scrollRestoration = 'auto');
  // Après `load` seulement : prise avant, le navigateur ne rend pas la place d'une page rechargée.
  if (view.document.readyState === 'complete') manual();
  else view.addEventListener('load', () => setTimeout(manual), { once: true });
  view.addEventListener('pagehide', auto);
  view.addEventListener('pageshow', manual);
  return () => {
    view.removeEventListener('pagehide', auto);
    view.removeEventListener('pageshow', manual);
    auto();
  };
}

/** Les défilements intérieurs de la photo, remis sur les mêmes éléments de la page revenue (même chemin, même balise). */
export function restoreScrolls(photo: Photo, pages: readonly Element[]): void {
  for (const [clone, left, top] of photo.scrolls) {
    const path: number[] = [];
    let node = clone;
    while (node.parentElement && !(photo.pages as readonly Element[]).includes(node)) {
      path.unshift([...node.parentElement.children].indexOf(node));
      node = node.parentElement;
    }
    const target = path.reduce<Element | undefined>((element, index) => element?.children[index], pages[(photo.pages as readonly Element[]).indexOf(node)]);
    if (target?.localName !== clone.localName) continue;
    target.scrollLeft = left;
    target.scrollTop = top;
  }
}

/**
 * Hauteur de `<main>` tenue et défilement remis avant la première image. Sans son contenu, la photo laissée couvre la page jusqu'à ce qu'il soit là, `COVER_MAX_MS`
 * au plus, ou le premier geste de la personne : la hauteur, elle, reste tenue jusqu'au contenu, pour que la page ne saute pas sous son doigt.
 * `busy` : un mouvement est en cours, rien n'est retiré sous lui. `uncovered` : la photo s'en va ; `ended` : plus rien n'est tenu. `null` si la page est déjà prête.
 */
export function holdPage(host: HTMLElement, pages: () => readonly Element[], page: PageMemory, busy: () => boolean, uncovered: () => void, ended: () => void): Held | null {
  const view = host.ownerDocument.defaultView;
  if (!view) return null;
  const scroll = () => {
    if (view.scrollY !== page.scroll) view.scrollTo({ left: 0, top: page.scroll, behavior: 'instant' });
  };
  const inner = () => page.photo && restoreScrolls(page.photo, pages());
  const height = inlineStyles();
  height.set(host, 'min-height', `${page.height}px`);
  scroll();
  const ready = () => pageReady(page.shot, shootPage(pages()), page.scroll, view.innerHeight);
  if (ready()) {
    height.restore();
    inner();
    return null;
  }
  let cover = page.photo && showPhoto(host, page.photo, 1);
  const hidden = inlineStyles();
  if (cover) for (const element of pages() as readonly HTMLElement[]) hidden.set(element, 'opacity', '0'); // `opacity` : le focus y reste possible
  let covered = true;
  let moved = false;
  const uncover = () => {
    if (!covered) return;
    covered = false;
    cover?.copy.remove();
    cover = null;
    hidden.restore();
    uncovered();
  };
  const watch = watchUntil(host, () => !busy() && ready(), COVER_MAX_MS, (stopped) => {
    const untouched = !moved && !stopped;
    moved = true;
    uncover();
    height.restore();
    if (untouched) {
      scroll();
      inner();
    }
    ended();
  }, {
    perFrame: true,
    gesture: () => {
      moved = true;
      uncover();
      watch.check();
    },
  });
  return {
    get cover() { return cover; },
    get page() { return moved ? null : page; },
    ...watch,
  };
}
