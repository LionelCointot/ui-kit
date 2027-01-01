import { DestroyRef, Directive, ElementRef, Injector, OnInit, afterNextRender, effect, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationCancel, NavigationCancellationCode, NavigationEnd, NavigationError, NavigationSkipped, NavigationStart, ResolveEnd, Router, Scroll } from '@angular/router';
import { LC_REVEAL_ANIMATION, lcAnimate, lcAnimationCount, lcAnimationsSettled, lcPrefersReducedMotion, type LcMotionToken } from '@lionelcointot/ui-angular';
import { PAGE_BACK_FLICK_WINDOW_MS, pageBackSettleMs, pageBackShouldEngage, pageBackTranslation, type LcPageSample } from './page-gesture';
import { pathOf, type LcNavBy } from './page-nav.direction';
import { TILE, TILE_NAME, playTile, sameName, shootText, shootTile, type TextShot, type TileShot } from './page-tile';
import { LC_PHONE_QUERY } from '../phone-query';
import { LcPageNav, type LcPageChange } from './page-nav.service';

const COPY = 'data-lc-page-copy';
const VEIL = 'data-lc-page-veil';
/** Bande du bord gauche posée par `lc-app-shell` (< 768 px, niveau ≥ 2) : seul endroit où le geste de retour démarre. */
const EDGE = 'data-lc-page-edge';
/** Posé sur `<main>` quand la page n'a pas son entrée complète (retour, ou `pageEntry="once"` après la première page) : `arriving` le temps de sa création, puis `fade`, ce qui arrive plus tard le fait en fondu (`motion.css`). */
const ENTRY = 'data-lc-page-entry';
/** Posé sur `<main>` tant que la page affichée l'est par un retour : ce qu'elle montre à son arrivée est déjà là, rien ne rejoue (`motion.css`, `lc-chart`). */
const RETURN = 'data-lc-page-return';
/** Entrées du menu et onglets : un clic y change de rubrique. Une entrée de sous-menu s'ouvre hors du menu. */
const SECTIONS = '.lc-shell__nav, lc-app-tabbar, lc-nav-list, .lc-nav-sub-item, [role="tablist"]';
/** Un clic dans le menu qui n'a déclenché aucune navigation dans ce temps (ms) n'en a pas déclenché. */
const SAY_MS = 1000;
/** Retour de l'application, à gauche du titre de `lc-page`. */
const RETURNS = '.lc-page__back, [lcPageBack]';
/** Clé de `sessionStorage` : une première page a été montrée dans cet onglet. */
const ENTERED = 'lc-page-entered';
/** Posée sur `<main>` pendant qu'une page arrive : le temps qu'elle soit presque en place, ajouté au délai de ses cascades (`motion.css`). */
const FADE_DELAY = '--lc-page-fade-delay';
/** Animations des cascades d'entrée (`lcReveal`, `lcSplitText`) et propriétés des transitions de jauges (`lcFill`, `lcDraw`) : celles qui lisent `FADE_DELAY`. */
const CASCADES = [LC_REVEAL_ANIMATION, 'lc-split-char-in']; // shortcut: le nom de l'animation des lettres n'a pas de constante (CSS seul), à exporter si une seconde lecture apparaît
const GAUGES = ['scale', 'stroke-dashoffset'];
const WAITED = [...CASCADES, ...GAUGES];
/** Au retour, durée maximale d'attente du lien d'origine quand la liste est rendue après une réponse d'API (au-delà, le focus reste sur le titre). */
export const ORIGIN_LINK_WAIT_MS = 3000;
/** Nombre de pages dont le lien d'origine est gardé : une navigation longue ne fait pas grossir la mémoire. */
export const OPENED_BY_MAX = 50;

/** Note le lien qui a ouvert la page `page` ; au-delà de `OPENED_BY_MAX`, la plus ancienne entrée est oubliée (une page revisitée repasse parmi les récentes). @internal */
export function rememberOpener<T>(openedBy: Map<string, T>, page: string, opener: T): void {
  openedBy.delete(page);
  openedBy.set(page, opener);
  if (openedBy.size > OPENED_BY_MAX) openedBy.delete(openedBy.keys().next().value!);
}

/** Premiers gestes de l'utilisateur : l'attente du lien s'arrête, le focus ne lui est plus pris. */
const USER_GESTURES = ['wheel', 'touchstart', 'keydown', 'pointerdown'];

/** `value` (« 16px », « 30% ») avec le signe `sign` ; 0 si le token est absent. */
function signed(value: string, sign: number): string {
  const amount = parseFloat(value);
  return Number.isFinite(amount) ? `${sign * amount}${value.trim().replace(/^[-+\d.]+/, '')}` : '0px';
}

/** Copie figée d'une page : sans `id` ni `name` (doublons, gestionnaires de mots de passe), médias en pause, aucun `innerHTML`. */
function frozenCopy(page: Element): Element {
  const copy = page.cloneNode(true) as Element;
  for (const node of [copy, ...copy.querySelectorAll('[id], [name]')]) {
    node.removeAttribute('id');
    node.removeAttribute('name');
  }
  for (const media of copy.querySelectorAll<HTMLMediaElement>('audio, video')) {
    media.removeAttribute('autoplay');
    media.pause();
  }
  return copy;
}

/** Élément `position: fixed` aux dimensions `rect`, au-dessus de la page courante (`z-index`), qui ne reçoit ni clic ni focus. */
function overlay(attribute: string, rect: DOMRect, zIndex: number): HTMLElement {
  const element = document.createElement('div');
  element.setAttribute(attribute, '');
  element.setAttribute('aria-hidden', 'true');
  for (const [name, value] of Object.entries({ position: 'fixed', margin: '0', 'pointer-events': 'none', 'z-index': `${zIndex}`, top: `${rect.top}px`, left: `${rect.left}px`, width: `${rect.width}px`, height: `${rect.height}px` })) {
    element.style.setProperty(name, value);
  }
  return element;
}

/** Écritures de style en ligne, défaites en bloc par `restore()`. */
function inlineStyles() {
  const undo: (() => void)[] = [];
  return {
    set(element: HTMLElement, name: string, value: string): void {
      const before = element.style.getPropertyValue(name);
      element.style.setProperty(name, value);
      undo.push(() => element.style.setProperty(name, before));
    },
    restore: () => undo.splice(0).reverse().forEach((restore) => restore()),
  };
}

/** Voile de l'empilement : opaque, l'opacité animée est celle du token (Baseline 2024). */
function stackVeil(rect: DOMRect, zIndex: number): HTMLElement {
  const veil = overlay(VEIL, rect, zIndex);
  veil.style.setProperty('opacity', '0');
  veil.style.setProperty('background', 'var(--lc-sys-color-backdrop)'); // repli si la couleur relative n'est pas prise en charge
  veil.style.setProperty('background', 'rgb(from var(--lc-sys-color-backdrop) r g b / 1)');
  return veil;
}

interface Snapshot {
  readonly rect: DOMRect;
  readonly pages: readonly Element[];
  /** Position et opacité affichées de la page quittée si elle était encore en entrée : départ de sa copie (sinon sa place finale). */
  readonly start: Keyframe | null;
  /** Feuilles du `<head>` à la capture : Angular retire celles d'un composant détruit, la copie en a encore besoin pour sa sortie. */
  readonly sheets: readonly Element[];
  /** Tuile touchée, et le rang de son nom dans la page (pour le retrouver dans la copie) ; hors de la page (rangs à -1), son nom lui-même. */
  readonly tile: { readonly shot: TileShot; readonly nameIndex: number; readonly rank: number; readonly name?: HTMLElement | null } | null;
  /** Titre de la page quittée : il rejoint sa tuile au retour. */
  readonly title: TextShot | null;
  readonly scroll: number;
}

/** Une page ouverte par une tuile marquée. */
interface Opening {
  readonly from: string;
  readonly href: string;
  /** Rang de la tuile touchée parmi celles qui mènent à la même page. */
  readonly rank: number;
  readonly scroll: number;
}

/** Dernière page quittée par un empilement, gardée pour le geste de retour (la copie de la sortie est consommée par son animation). */
interface Previous {
  readonly url: string;
  readonly pages: readonly Element[];
  /** Clones des feuilles retirées du `<head>` : sans elles, la page parente sous le doigt perdrait ses styles. */
  readonly sheets: readonly Node[];
}

interface Drag {
  readonly pointerId: number;
  readonly startX: number;
  readonly width: number;
  readonly pages: readonly HTMLElement[];
  readonly under: HTMLElement;
  readonly inner: HTMLElement;
  readonly veil: HTMLElement;
  readonly styles: ReturnType<typeof inlineStyles>;
  readonly recede: string;
  readonly dim: number;
  readonly samples: LcPageSample[];
  offset: number;
  frame: number;
}

/**
 * Transitions entre pages, posée par `lc-app-shell` sur `<main>` : à chaque `LcPageNav.change`, une copie figée de la page quittée (prise au `ResolveEnd`,
 * insérée au `NavigationEnd` à sa place, `inert`) sort pendant que la nouvelle entre. Un lien du contenu empile, un retour dépile ; un changement de rubrique (menu, onglet) glisse de côté, ou se fait en fondu sur téléphone (< 768 px) et quand l'ordre est inconnu.
 * Le contenu de la page qui arrive entre en cascade quand elle est presque en place (`--lc-page-fade-delay` sur `<main>`) ; au retour, rien ne rejoue. Une tuile marquée par l'application (`data-lc-page-tile` sur la carte, `data-lc-page-name` sur son nom) devient la page qu'ouvre son lien, et la page redevient
 * sa tuile quand on revient d'où elle a été ouverte (`page-tile.ts`) ; une tuile d'un tiroir ou d'une feuille devient aussi sa page, sans retour dans la tuile. Le focus va sur le `h1` de la nouvelle page (repli sur `<main>`), même sans animation. Sans routeur actif, rien ne se passe.
 * Sur une navigation animée qui n'est ni un retour arrière, ni à fragment, ni `scroll: 'manual'`, le défilement est remis à 0 dès l'insertion de la page (le routeur le fait une image trop tard) ; limite : même si `scrollPositionRestoration` est `'disabled'`.
 * Un hôte de page `inline` (`<ng-component>`) devient `block` le temps de la transition : `translate` ne s'applique pas à un élément `inline`.
 *
 * @internal Posée par `lc-app-shell` seule : exportée par aucun point d'entrée.
 */
@Directive({
  selector: '[lcPageTransitions]',
  host: {
    '(pointerdown)': 'onDown($event)',
    '(pointermove)': 'onMove($event)',
    '(pointerup)': 'onUp($event)',
    '(pointercancel)': 'release(false)',
    '(lostpointercapture)': 'release(false)',
  },
})
export class LcPageTransitionsDirective implements OnInit {
  /** Voir `lc-app-shell`. */
  readonly pageEntry = input<'always' | 'once'>('always');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly nav = inject(LcPageNav);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private snapshot: Snapshot | null = null;
  private settle: () => void = () => {};
  /** Un seul clone de la page quittée (sans `id` ni `name`), libéré par `run()` à la navigation suivante. */
  private previous: Previous | null = null;
  private destroyed = false;
  private drag: Drag | null = null;
  /** `href` du dernier lien cliqué (null : clic ailleurs) ; consommé par la navigation qu'il déclenche. */
  private clickedHref: string | null = null;
  /** Tuile marquée (`data-lc-page-tile`) qui contient ce lien. */
  private clickedTile: HTMLElement | null = null;
  /** La même, touchée hors de `<main>` (tiroir, feuille) : relevée au clic, car sa surface se ferme pendant la navigation. */
  private clickedShot: TileShot | null = null;
  /** Ce qui doit avoir le focus dans la dernière page arrivée. */
  private focusTarget: HTMLElement | null = null;
  /** Par URL d'une page ouverte par une tuile : d'où, par quel lien, et où en était le défilement. */
  private readonly tiles = new Map<string, Opening>();
  /** Vrai tant qu'une tuile et sa page passent de l'une à l'autre. */
  private traveling = false;
  /** Titre arrivé par le nom de sa tuile (`data-lc-still`). */
  private arrivedTitle: HTMLElement | null = null;
  /** Lien qui a ouvert la page quittée, par URL de cette page : le focus y revient au retour (le lien se retrouve par son `href`, la page revenue étant recréée). */
  private readonly openedBy = new Map<string, string>();
  /** Vrai entre l'engagement du geste et le rendu de la page précédente : la navigation finale ne rejoue pas la transition. */
  private silent = false;
  /** Change à chaque navigation : seule la fin de la dernière retire `FADE_DELAY`. */
  private fadeGeneration = 0;
  private finishGesture: () => void = () => {};
  /** Arrête l'attente du lien d'origine en cours (observateur, délai, écoute des gestes), s'il y en a une. */
  private stopOriginWait: () => void = () => {};
  private sayTimer: ReturnType<typeof setTimeout> | undefined;
  /** Défilement de chaque page quittée, pour un retour qui nomme sa page (par l'historique, le routeur s'en souvient). */
  private readonly scrolls = new Map<string, number>();
  /** Celui de la page où ce retour mène. */
  private wantedScroll: number | undefined;
  /** Arrête l'attente d'une page assez haute pour son défilement, s'il y en a une. */
  private stopScrollWait: () => void = () => {};

  constructor() {
    let seen = this.nav.change();
    // À la descente : `routerLink` navigue au clic, et la page est capturée avant que le clic remonte. Sur le document : un tiroir ou une feuille s'ouvre hors de `<main>`.
    const doc = this.host.ownerDocument;
    const note = (event: Event) => this.noteLink(event);
    doc.addEventListener('click', note, { capture: true });
    // Les flèches changent d'onglet sans clic.
    const arrow = ({ key, target }: KeyboardEvent) => { if (/^(Arrow|Home$|End$)/.test(key) && target instanceof Element && target.closest('[role="tablist"]')) this.say('section'); };
    doc.addEventListener('keydown', arrow, { capture: true });
    inject(DestroyRef).onDestroy(() => {
      doc.removeEventListener('click', note, { capture: true });
      doc.removeEventListener('keydown', arrow, { capture: true });
      clearTimeout(this.sayTimer);
    });
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      // Un lien cliqué sans navigation (`target=_blank`, `preventDefault`) ne doit pas servir à une navigation par programme vers une autre URL.
      if (event instanceof NavigationStart && this.clickedHref !== null && this.router.serializeUrl(this.router.parseUrl(this.clickedHref)) !== event.url) this.clickedHref = null;
      // Refusée ou en erreur : le clic n'a rien ouvert, il ne dit rien de la navigation suivante. Remplacée par une autre : le clic de celle-ci est déjà noté.
      if (event instanceof NavigationError || (event instanceof NavigationCancel && event.code === NavigationCancellationCode.GuardRejected)) this.clickedHref = null;
      if (event instanceof NavigationStart || event instanceof NavigationSkipped) this.wantedScroll = undefined; // celui d'un retour passé ne sert plus
      // Le routeur vient de remettre le défilement d'un retour par l'historique, ou va remettre à 0 celui d'un retour par un lien.
      if (event instanceof Scroll) event.position ? this.reachScroll(event.position[1]) : this.wantedScroll !== undefined && this.reachScroll(this.wantedScroll, true);
      if (event instanceof ResolveEnd) this.capture(event.urlAfterRedirects);
      else if (event instanceof NavigationEnd) {
        if (this.host.getAttribute(ENTRY) === 'arriving') afterNextRender(() => requestAnimationFrame(() => this.host.setAttribute(ENTRY, 'fade')), { injector: this.injector });
        if (this.snapshot || this.silent) this.resetScroll();
        // shortcut: toute navigation sans transition (aussi un simple changement de `?query`) coupe la sortie en cours ; à affiner si cela se voit.
        else if (!this.silent && !this.nav.willTransition()) this.clearOverlays();
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.stopOriginWait();
      this.stopScrollWait();
      this.abort();
    });
    effect(() => {
      const change = this.nav.change();
      if (!change || change === seen) return;
      seen = change;
      // Après le rendu de la nouvelle page, avant la peinture.
      afterNextRender(() => this.run(change), { injector: this.injector });
    });
  }

  /** Retire copies et voiles d'une navigation interrompue : jamais deux à l'écran. */
  private clearOverlays(): void {
    for (const node of this.host.querySelectorAll(`[${COPY}], [${VEIL}]`)) node.remove();
  }

  private animates(): boolean {
    return typeof this.host.animate === 'function';
  }

  /** Pages affichées : frères de `<main>` qui suivent son `router-outlet` enfant direct (les composants routés s'insèrent après lui), hors copies, voiles et bords ; sans outlet, aucune. */
  private pages(): Element[] {
    const pages: Element[] = [];
    let el = [...this.host.children].find((child) => child.localName === 'router-outlet')?.nextElementSibling;
    for (; el; el = el.nextElementSibling) if (!el.hasAttribute(COPY) && !el.hasAttribute(VEIL) && !el.hasAttribute(EDGE)) pages.push(el);
    return pages;
  }

  private phone(): boolean {
    return typeof matchMedia === 'function' && matchMedia(LC_PHONE_QUERY).matches;
  }

  /** Retire `FADE_DELAY` (et rend la génération courante caduque : la fin d'une navigation précédente ne retire plus celui de la suivante). */
  private dropFadeDelay(): void {
    this.fadeGeneration++;
    this.host.style.removeProperty(FADE_DELAY);
  }

  /** Retire `FADE_DELAY` une fois les cascades et jauges de la page entrante finies (un délai qui change sous une animation en cours la ferait sauter), si aucune navigation n'a commencé entre-temps. */
  private releaseFadeDelay(generation: number): void {
    void lcAnimationsSettled(this.host, WAITED).then(() => {
      if (generation === this.fadeGeneration) this.host.style.removeProperty(FADE_DELAY);
    });
  }

  /** Zone des pages : celle de `<main>`, mais depuis le haut de la première page (un contenu avant l'outlet la décale). */
  private area(pages: readonly Element[]): DOMRect {
    const host = this.host.getBoundingClientRect();
    const top = pages[0]?.getBoundingClientRect().top;
    return top === undefined ? host : new DOMRect(host.left, top, host.width, host.bottom - top);
  }

  ngOnInit(): void {
    if (this.pageEntry() !== 'once') return;
    // Stockage refusé par le navigateur : l'entrée complète rejoue à chaque chargement.
    try {
      const storage = this.host.ownerDocument.defaultView?.sessionStorage;
      if (storage?.getItem(ENTERED)) this.host.setAttribute(ENTRY, 'fade');
      storage?.setItem(ENTERED, '1');
    } catch {}
  }

  private capture(url: string): void {
    const next = this.nav.upcoming();
    if (next) {
      rememberOpener(this.scrolls, pathOf(this.router.url), this.host.ownerDocument.defaultView?.scrollY ?? 0);
      this.wantedScroll = next.direction === 'back' && this.router.currentNavigation()?.trigger !== 'popstate' ? this.scrolls.get(pathOf(url)) : undefined;
    }
    // Posé avant la création de la page ; `arriving` coupe aussi les jauges, le temps que leur valeur soit écrite.
    if (next && this.pages().length) {
      const back = next.direction === 'back';
      this.host.toggleAttribute(RETURN, back);
      if (back || this.pageEntry() === 'once') this.host.setAttribute(ENTRY, 'arriving');
      else this.host.removeAttribute(ENTRY);
    }
    this.stopOriginWait();
    this.stopScrollWait();
    this.snapshot = null;
    this.dropFadeDelay();
    if (this.silent || !this.animates() || !this.nav.willTransition()) return;
    const pages = this.pages();
    if (!pages.length) return; // sans page (pas d'outlet enfant direct) : ni copie ni voile
    // Avant le rendu de la page entrante : ses cascades (`lcReveal`, `lcSplitText`) et jauges lisent ce délai en démarrant, elles attendent que la page soit presque en place.
    if (next && next.direction !== 'back' && !lcPrefersReducedMotion()) {
      const wait = this.phone() && next.lateral !== null ? '--lc-page-exit-duration' : '--lc-page-cascade-delay';
      this.host.style.setProperty(FADE_DELAY, getComputedStyle(this.host).getPropertyValue(wait));
    }
    // Seule lecture de position de la transition : avant toute écriture.
    const entering = lcAnimationCount(pages[0]);
    const shown = getComputedStyle(pages[0]);
    const start = entering ? { translate: shown.translate, opacity: shown.opacity } : null;
    if (this.traveling) this.settle(); // une tuile voyage encore : son nom et le titre, cachés, ne doivent pas l'être dans la copie
    const href = this.clickedHref;
    const shot = href !== null ? this.clickedShot : null;
    const tile = href !== null && !shot && this.clickedTile?.isConnected ? this.clickedTile : null;
    this.snapshot = {
      rect: this.area(pages),
      start,
      // Hors de la page, ni nom à retrouver dans la copie, ni tuile où revenir : le retour garde la transition habituelle.
      tile: shot ? { shot, nameIndex: -1, rank: -1, name: this.clickedTile?.querySelector<HTMLElement>(TILE_NAME) } : tile && { shot: shootTile(tile), nameIndex: pages.flatMap((page) => [...page.querySelectorAll(TILE_NAME)]).indexOf(tile.querySelector(TILE_NAME)!), rank: this.tilesTo(href!).indexOf(tile) },
      title: this.tiles.has(pathOf(this.router.url)) ? shootText(this.heading()) : null,
      scroll: this.host.ownerDocument.defaultView?.scrollY ?? 0,
      pages: pages.map(frozenCopy),
      sheets: [...document.head.querySelectorAll('style, link[rel="stylesheet"]')],
    };
    // Une page réemployée pour l'adresse suivante rejoue son titre.
    this.arrivedTitle?.removeAttribute('data-lc-still');
    this.arrivedTitle = null;
  }

  /**
   * Page entrante, dès son insertion : défilement à 0 avant la première image. Le routeur ne le remet qu'après (`setTimeout` ou image, le premier qui répond) ;
   * entre-temps le navigateur ramène `scrollY` à la hauteur maximale de la page courte, qui apparaît défilée. Un retour arrière (position mémorisée),
   * une adresse à fragment et `scroll: 'manual'` restent au routeur.
   * shortcut: remet le défilement à 0 sur une navigation animée même si scrollPositionRestoration est 'disabled' (configuration du routeur non lisible) ; à lever si Angular l'expose.
   */
  private resetScroll(): void {
    const navigation = this.router.lastSuccessfulNavigation();
    if (navigation?.trigger === 'popstate' || navigation?.finalUrl?.fragment || (navigation?.extras.scroll === 'manual' && this.nav.change()?.direction !== 'back')) return;
    if (this.wantedScroll !== undefined) return this.reachScroll(this.wantedScroll, true);
    const view = this.host.ownerDocument.defaultView;
    if (view?.scrollY) view.scrollTo({ left: 0, top: 0, behavior: 'instant' });
  }

  /**
   * Retour vers une page défilée dont le contenu vient d'une réponse d'API : le routeur a remis son défilement (`scrollPositionRestoration: 'enabled'`) quand elle était encore trop courte.
   * On le remet dès qu'elle est assez haute (au plus `ORIGIN_LINK_WAIT_MS`, jusqu'au premier geste de l'utilisateur).
   * `own` : le routeur ne connaît pas ce défilement (retour par un lien), il est aussi remis sur une page déjà haute.
   */
  private reachScroll(top: number, own = false): void {
    const view = this.host.ownerDocument.defaultView;
    if (!view || typeof ResizeObserver === 'undefined') return;
    this.stopScrollWait();
    const short = () => this.host.ownerDocument.documentElement.scrollHeight - view.innerHeight < top - 1;
    const reach = () => view.scrollTo({ left: 0, top, behavior: 'instant' });
    if (own) reach();
    // Une image plus tard : le routeur défile après avoir émis cet événement.
    const frame = view.requestAnimationFrame(() => {
      if (short()) return observer.observe(this.host);
      if (own) reach();
      this.stopScrollWait();
    });
    const observer = new ResizeObserver(() => {
      if (short()) return;
      this.stopScrollWait();
      reach();
    });
    const timer = setTimeout(() => this.stopScrollWait(), ORIGIN_LINK_WAIT_MS);
    const stop = () => {
      this.stopScrollWait = () => {};
      view.cancelAnimationFrame(frame);
      observer.disconnect();
      clearTimeout(timer);
      for (const gesture of USER_GESTURES) view.removeEventListener(gesture, stop, true);
    };
    for (const gesture of USER_GESTURES) view.addEventListener(gesture, stop, { capture: true, passive: true });
    this.stopScrollWait = stop;
  }

  private originLink(href: string): HTMLElement | null {
    return this.pages().map((page) => page.querySelector<HTMLElement>(`a[href="${CSS.escape(href)}"]`)).find(Boolean) ?? null;
  }

  /** Liste rendue après une réponse d'API : le lien d'origine n'est pas encore là au retour ; on le guette (au plus `ORIGIN_LINK_WAIT_MS`, jusqu'au premier geste de l'utilisateur) et il prend le focus à son apparition. */
  private waitForOriginLink(href: string, focused: HTMLElement | null): void {
    this.stopOriginWait();
    const doc = this.host.ownerDocument;
    const observer = new MutationObserver(() => {
      const link = this.originLink(href);
      if (!link) return;
      this.stopOriginWait();
      // Si la page a déplacé le focus elle-même entre-temps (champ de recherche, `lcOwnFocus`), on ne le lui reprend pas.
      const active = doc.activeElement;
      if (!active || active === doc.body || active === focused) link.focus({ preventScroll: true });
    });
    const timer = setTimeout(() => this.stopOriginWait(), ORIGIN_LINK_WAIT_MS);
    const stop = () => {
      observer.disconnect();
      clearTimeout(timer);
      for (const gesture of USER_GESTURES) doc.removeEventListener(gesture, stop, true);
      this.stopOriginWait = () => {};
    };
    observer.observe(this.host, { childList: true, subtree: true });
    for (const gesture of USER_GESTURES) doc.addEventListener(gesture, stop, { capture: true, passive: true });
    this.stopOriginWait = stop;
  }

  /** Une feuille modale encore ouverte rend la page inerte : `target` prend alors le focus quand elle se ferme, à la place du bouton de l'en-tête qui l'avait ouverte ; un élément de la page qui l'a pris le garde. */
  private focusPage(target: HTMLElement): void {
    const doc = this.host.ownerDocument;
    this.focusTarget = target;
    target.focus({ preventScroll: true });
    if (doc.activeElement === target) return;
    // Sur chaque `<dialog>` : `close` ne remonte pas, et arrive quand la feuille a déjà quitté le document.
    for (const dialog of doc.querySelectorAll('dialog[open]')) {
      dialog.addEventListener('close', () => { if (this.focusTarget === target && !this.host.contains(doc.activeElement)) target.focus({ preventScroll: true }); }, { once: true });
    }
  }

  /** Ce que dit un geste du sens de la navigation qu'il déclenche ; oublié s'il n'en déclenche aucune (entrée déjà active, réglage posé dans le menu), pour ne pas servir à une redirection bien plus tard. */
  private say(by: LcNavBy | null): void {
    clearTimeout(this.sayTimer);
    this.nav.by = by;
    if (by) this.sayTimer = setTimeout(() => { if (!this.router.currentNavigation()) this.nav.by = null; }, SAY_MS);
  }

  private noteLink(event: Event): void {
    const { ctrlKey, metaKey, shiftKey, target } = event as MouseEvent;
    if (!(target instanceof Element)) return;
    this.host.removeAttribute(RETURN); // la personne agit : ce qu'elle ouvre maintenant dans la page n'est plus le retour
    this.say(target.closest(RETURNS) ? 'back' : target.closest(SECTIONS) ? 'section' : null);
    // Clic modifié : le lien s'ouvre ailleurs, rien ne navigue ici.
    const link = ctrlKey || metaKey || shiftKey ? null : target.closest('a[href]');
    const tile = link?.closest<HTMLElement>(TILE) ?? null;
    const inside = this.host.contains(target);
    // Hors de `<main>`, seules les tuiles comptent : un lien du menu ou de l'en-tête ne dit rien du retour.
    if (!inside && !tile) {
      // Un lien suivi après une tuile dont la navigation a été refusée : il n'ouvre pas cette tuile, même vers la même page.
      if (link && this.clickedShot) this.clickedHref = this.clickedTile = this.clickedShot = null;
      return;
    }
    this.clickedHref = link?.getAttribute('href') ?? null;
    this.clickedTile = tile;
    this.clickedShot = tile && !inside ? shootTile(tile) : null;
  }

  /** Les tuiles de la page affichée dont le lien a cet `href`. */
  private tilesTo(href: string): HTMLElement[] {
    const link = `[href="${CSS.escape(href)}"]`;
    return this.pages().flatMap((page) => [...page.querySelectorAll<HTMLElement>(`${TILE} a${link}, a${TILE}${link}`)].map((found) => found.closest<HTMLElement>(TILE)!));
  }

  /** Le titre de l'en-tête de page (`lcPageHeaderTitle`, dans la barre de page de `<main>`, avant l'outlet) passe avant le `h1` de la page. */
  private heading(): HTMLElement | null {
    const inBar = this.host.ownerDocument.querySelector<HTMLElement>('.lc-shell__page-bar h1.lc-page-header__title');
    return inBar ?? this.pages().map((page) => page.querySelector<HTMLElement>('h1')).find(Boolean) ?? null;
  }

  /** La copie figée de la page quittée, à sa place, avec les feuilles qu'Angular a retirées avec elle. */
  private insertCopy(snapshot: Snapshot, zIndex: number): { readonly copy: HTMLElement; readonly inner: HTMLElement } {
    const copy = overlay(COPY, snapshot.rect, zIndex);
    copy.setAttribute('inert', '');
    copy.style.setProperty('overflow', 'clip');
    const inner = document.createElement('div');
    inner.append(...snapshot.pages);
    copy.append(inner, ...snapshot.sheets.filter((sheet) => !sheet.isConnected)); // retirées avec la copie
    this.host.append(copy);
    return { copy, inner };
  }

  /** Garde la page quittée pour le geste de retour du téléphone, avant que sa copie serve à la sortie. */
  private keepPrevious(url: string, snapshot: Snapshot): void {
    const sheets = snapshot.sheets.filter((sheet) => !sheet.isConnected);
    this.previous = { url, pages: snapshot.pages.map((page) => page.cloneNode(true) as Element), sheets: sheets.map((sheet) => sheet.cloneNode(true)) };
  }

  /** La tuile qui a ouvert la page quittée, si l'on y revient et qu'elle est à l'écran. */
  private tileBack(change: LcPageChange): HTMLElement | null {
    const opening = change.from === null || change.direction !== 'back' ? undefined : this.tiles.get(change.from);
    if (opening?.from !== change.to) return null;
    const tile = this.tilesTo(opening.href)[opening.rank];
    const view = this.host.ownerDocument.defaultView;
    if (!tile || !view) return null;
    // Retour du navigateur : le routeur ne remet le défilement qu'après l'image ; la tuile se lit à la place qu'elle aura.
    if (this.router.lastSuccessfulNavigation()?.trigger === 'popstate') view.scrollTo({ left: 0, top: opening.scroll, behavior: 'instant' });
    const { top, bottom } = tile.getBoundingClientRect();
    return bottom > Math.max(0, this.host.getBoundingClientRect().top) && top < view.innerHeight ? tile : null;
  }

  /** Une tuile devient sa page, ou la page redevient sa tuile (`page-tile.ts`) ; faux si rien ne s'y prête : la transition habituelle joue. */
  private playTile(change: LcPageChange, snapshot: Snapshot | null): boolean {
    if (!snapshot || lcPrefersReducedMotion()) return false;
    const into = snapshot.tile !== null;
    const back = into ? null : this.tileBack(change);
    const tile = snapshot.tile?.shot ?? (back && shootTile(back));
    if (!tile) return false;
    this.settle();
    const pages = this.pages() as HTMLElement[];
    const heading = into ? this.heading() : null;
    const title = into ? shootText(heading) : snapshot.title;
    const page = into ? this.area(pages) : snapshot.rect;
    const top = Math.max(0, page.top);
    const area = new DOMRect(page.left, top, page.width, Math.max(1, Math.min(page.bottom, innerHeight) - top));
    if (into && change.from && this.phone()) this.keepPrevious(change.from, snapshot);

    const { set, restore } = inlineStyles();
    set(this.host, 'overflow-x', 'clip');
    if (into) for (const element of pages) for (const [name, value] of [['position', 'relative'], ['z-index', '3']]) set(element, name, value);
    const { copy, inner } = this.insertCopy(snapshot, into ? 1 : 3);
    if (sameName(tile.name, title)) {
      // Le nom et le titre, déjà en route, ne se voient ni au départ ni à l'arrivée ; `opacity` et non `visibility`, qui ferait perdre le focus au titre.
      const [name, headingCopy] = into ? [snapshot.tile!.name ?? inner.querySelectorAll<HTMLElement>(TILE_NAME)[snapshot.tile!.nameIndex], null] : [back!.querySelector<HTMLElement>(TILE_NAME), inner.querySelector<HTMLElement>('h1')];
      if (name) set(name, 'opacity', '0');
      if (headingCopy) set(headingCopy, 'opacity', '0');
      if (heading) {
        heading.setAttribute('data-lc-still', ''); // ni lettre par lettre ni fondu d'en-tête : le titre est déjà arrivé
        set(heading, 'opacity', '0');
        this.arrivedTitle = heading;
      }
    }
    this.traveling = true;
    const animations = playTile(this.host, { into, tile, area, title, arriving: pages, leaving: inner });
    const settle = () => {
      this.settle = () => {};
      this.traveling = false;
      for (const animation of animations) animation.cancel();
      copy.remove();
      restore();
    };
    this.settle = settle;
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (this.settle === settle) settle();
    });
    return true;
  }

  private run(change: LcPageChange): void {
    if (this.destroyed) return;
    const snapshot = this.snapshot;
    const silent = this.silent;
    this.snapshot = null;
    this.silent = false;
    this.previous = null;
    const generation = this.fadeGeneration;
    if (change.from === null) return this.dropFadeDelay(); // premier affichage
    const href = this.clickedHref;
    this.clickedHref = null;
    this.clickedTile = null;
    this.clickedShot = null;
    if (change.posed !== undefined) this.openedBy.delete(change.posed); // posée par `navigateFrom` : le lien qui l'avait ouverte ne dit rien du retour
    if (change.direction !== 'back') change.direction === 'forward' && href ? rememberOpener(this.openedBy, change.from, href) : this.openedBy.delete(change.from);
    const origin = change.direction === 'back' ? this.openedBy.get(change.to) : undefined;
    if (href !== null && snapshot?.tile) rememberOpener(this.tiles, change.to, { from: change.from, href, rank: snapshot.tile.rank, scroll: snapshot.scroll });
    // Ouverte autrement depuis : la tuile d'avant ne dit plus d'où l'on vient. Y revenir, d'une sous-page ou par l'historique du navigateur, n'ouvre rien.
    else if (change.direction !== 'back' && this.router.lastSuccessfulNavigation()?.trigger !== 'popstate') this.tiles.delete(change.to);
    const link = origin === undefined ? null : this.originLink(origin);
    // Le retour au lien d'origine prime sur `lcOwnFocus` (`change.ownFocus`).
    let focused: HTMLElement | null = null;
    this.focusTarget = null;
    if (link) this.focusPage(link);
    else if (!change.ownFocus) {
      focused = this.heading() ?? this.host;
      this.focusPage(focused);
    }
    if (origin !== undefined && !link) this.waitForOriginLink(origin, focused);
    if (silent) {
      this.dropFadeDelay();
      return this.finishGesture(); // le geste a déjà montré la page précédente
    }
    // Restes d'une transition interrompue : retirés avant d'ajouter la nouvelle copie, jamais deux à l'écran.
    this.clearOverlays();
    if (!this.animates()) return this.dropFadeDelay();
    if (this.playTile(change, snapshot)) return this.releaseFadeDelay(generation);

    this.settle();
    const style = getComputedStyle(this.host);
    const token = (name: string) => style.getPropertyValue(name).trim();
    const forward = change.direction !== 'back';
    const { lateral } = change;
    const phone = this.phone();
    const phoneFade = phone && lateral !== null;
    // En profondeur : empilement. De côté (changement de rubrique) : glissement décalé, ou fondu sur téléphone et sans ordre connu. Mouvement réduit : toujours un fondu.
    // `pageEntry="once"`, après la première page : un fondu de 200 ms au lieu du glissement.
    const calm = this.pageEntry() === 'once' && this.host.hasAttribute(ENTRY);
    const mode = lcPrefersReducedMotion() ? 'fade' : lateral === null ? 'stack' : phoneFade || calm || lateral === 0 ? 'fade' : 'slide';
    const width = `${this.host.getBoundingClientRect().width}px`; // largeur de `<main>` : `100 %` serait faux pour une page à `max-width` centrée
    const pages = this.pages();
    const recede = signed(token('--lc-page-stack-recede'), -1);
    const dim = parseFloat(token('--lc-page-stack-dim')) || 0;
    const slide = { exit: signed(token('--lc-page-exit-offset'), -(lateral ?? 0)), enter: signed(token('--lc-page-enter-offset'), lateral ?? 0) };

    const { set, restore } = inlineStyles();
    set(this.host, 'overflow-x', 'clip'); // le glissement ne crée pas de défilement horizontal de la page
    // Un composant routé sans sélecteur s'affiche dans `<ng-component>`, `inline` : `translate` n'y a aucun effet.
    for (const page of pages as HTMLElement[]) if (getComputedStyle(page).display === 'inline') set(page, 'display', 'block');
    if (mode === 'stack') set(this.host, 'background', 'var(--lc-sys-color-background)'); // sur `<main>`, pas sur la page : une page à `max-width` laisserait voir la copie dans ses marges
    if (mode === 'stack' && forward) {
      for (const page of pages as HTMLElement[]) {
        set(page, 'position', 'relative');
        set(page, 'z-index', '3');
        set(page, 'background', 'var(--lc-sys-color-background)');
        // Une page plus courte que la copie laisserait voir celle-ci dessous : elle couvre la part visible de la copie.
        if (snapshot) set(page, 'min-block-size', `${Math.min(snapshot.rect.height, innerHeight - snapshot.rect.top)}px`);
      }
    }

    const rise = (duration: LcMotionToken, easing: LcMotionToken | 'exit') => ({ duration, easing });
    const exitTiming = mode === 'stack' ? rise('--lc-page-stack-duration', '--lc-page-stack-easing') : rise('--lc-page-exit-duration', 'exit');
    // Fondu entre rubriques sur téléphone : court (durée de sortie), la cascade suit (`FADE_DELAY`).
    const enterTiming = mode === 'stack' ? exitTiming : calm ? ({ duration: 'exit', easing: 'standard' } as const) : rise(phoneFade ? '--lc-page-exit-duration' : '--lc-page-enter-duration', '--lc-page-enter-easing');
    const from = { stack: forward ? `${width} 0` : `${recede} 0`, slide: `${slide.enter} 0` }[mode as 'stack' | 'slide'];
    const entering = pages.map((page) => lcAnimate(page, mode === 'fade' ? [{ opacity: 0 }, { opacity: 1 }] : mode === 'slide' ? [{ opacity: 0, translate: from }, { opacity: 1, translate: '0 0' }] : [{ translate: from }, { translate: '0 0' }], enterTiming));

    const removeAt = (animation: Animation, node: Element) => {
      const remove = () => node.remove();
      animation.finished.then(remove, remove);
    };
    if (snapshot) {
      if (phone && mode === 'stack' && forward && change.from) this.keepPrevious(change.from, snapshot);
      const { copy, inner } = this.insertCopy(snapshot, mode === 'stack' && forward ? 1 : 2);
      // Dépilée, la page quittée passe devant celle qu'elle découvre : pleine, sinon leurs textes se superposent.
      if (mode === 'stack' && !forward) for (const [name, value] of [['min-block-size', '100%'], ['background', 'var(--lc-sys-color-background)']]) inner.style.setProperty(name, value);
      const to = mode === 'stack' ? (forward ? `${recede} 0` : `${width} 0`) : `${slide.exit} 0`;
      const leaving: Keyframe[] = mode === 'fade' ? [{ opacity: 1 }, { opacity: 0 }] : mode === 'slide' ? [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: to }] : [{ translate: '0 0' }, { translate: to }];
      if (snapshot.start) leaving[0] = { ...leaving[0], ...snapshot.start };
      removeAt(lcAnimate(inner, leaving, exitTiming), copy);
      if (mode === 'stack') {
        const veil = stackVeil(snapshot.rect, forward ? 2 : 1);
        this.host.append(veil);
        removeAt(lcAnimate(veil, forward ? [{ opacity: 0 }, { opacity: dim }] : [{ opacity: dim }, { opacity: 0 }], exitTiming), veil);
      }
    }

    const settle = () => {
      for (const animation of entering) animation.cancel();
      restore();
    };
    this.settle = settle;
    void Promise.allSettled(entering.map((animation) => animation.finished)).then(() => {
      if (this.settle === settle) settle();
      if (this.settle === settle && this.host.style.getPropertyValue(FADE_DELAY)) this.releaseFadeDelay(generation);
    });
  }

  /** Geste impossible ici : feuille ouverte. Une bande de panneaux sous la bande de bord ne bloque pas : un geste parti du bord appartient au retour de page. */
  private blocked(): boolean {
    return !!document.querySelector('dialog[open]');
  }

  /** Fin brutale (destruction) : retire voile et copie, rend les styles, sans navigation. */
  private abort(): void {
    const drag = this.drag;
    this.drag = null;
    if (drag) {
      cancelAnimationFrame(drag.frame);
      drag.under.remove();
      drag.veil.remove();
      drag.styles.restore();
    }
    this.finishGesture();
  }

  /** Page vers laquelle le geste revient : celle du bouton (`LcPageNav.backTarget` : parent titré, ou rubrique sans historique), sinon l'entrée précédente de l'historique si c'est la page quittée par un empilement (`previous`). */
  private backTarget(): string | null {
    const target = this.nav.backTarget();
    if (target.url !== null) return target.url;
    const before = this.nav.previousUrl();
    return this.previous && before !== null && pathOf(this.previous.url) === before ? before : null;
  }

  /** Sans page de retour connue (ni parent titré, ni page quittée par un empilement), le geste n'est pas armé : le bouton garde `Location.back()`. */
  protected onDown(event: PointerEvent): void {
    const edge = (event.target as Element).closest?.(`[${EDGE}]`);
    const target = this.backTarget();
    const pages = this.pages() as HTMLElement[];
    if (!edge || this.drag || target === null || !pages.length || !event.isPrimary || event.pointerType === 'mouse' || !this.animates() || lcPrefersReducedMotion() || !matchMedia(LC_PHONE_QUERY).matches || this.blocked()) return;
    this.settle();
    const rect = this.area(pages);
    const style = getComputedStyle(this.host);
    const styles = inlineStyles();
    styles.set(this.host, 'overflow-x', 'clip');
    for (const page of pages) {
      if (getComputedStyle(page).display === 'inline') styles.set(page, 'display', 'block'); // `<ng-component>` : `translate` n'agit pas sur un élément `inline`
      styles.set(page, 'translate', '0px 0'); // `paint` l'écrase ; `restore` rend la valeur d'origine
      styles.set(page, 'position', 'relative');
      styles.set(page, 'z-index', '3');
      styles.set(page, 'background', 'var(--lc-sys-color-background)');
    }
    // Sous la page : sa copie figée si elle est celle de la page parente, sinon un fond neutre qui porte le titre du parent (lien direct).
    const under = overlay(COPY, rect, 1);
    under.setAttribute('inert', '');
    under.style.setProperty('overflow', 'clip');
    const inner = document.createElement('div');
    inner.style.setProperty('block-size', '100%');
    if (this.previous && pathOf(this.previous.url) === pathOf(target)) {
      inner.append(...this.previous.pages.map((page) => page.cloneNode(true)), ...this.previous.sheets.map((sheet) => sheet.cloneNode(true)));
    } else {
      for (const [name, value] of Object.entries({ padding: 'var(--lc-sys-space-4)', 'box-sizing': 'border-box', background: 'var(--lc-sys-color-background)', color: 'var(--lc-sys-color-on-surface-variant)', 'font-weight': 'var(--lc-sys-font-weight-semibold)' })) inner.style.setProperty(name, value);
      inner.textContent = this.nav.backTarget().label;
    }
    under.append(inner);
    const veil = stackVeil(rect, 2);
    this.host.append(under, veil);
    edge.setPointerCapture?.(event.pointerId);
    this.drag = { pointerId: event.pointerId, startX: event.clientX, width: rect.width, pages, under, inner, veil, styles, recede: style.getPropertyValue('--lc-page-stack-recede').trim(), dim: parseFloat(style.getPropertyValue('--lc-page-stack-dim')) || 0, samples: [], offset: 0, frame: 0 };
  }

  protected onMove(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    drag.offset = event.clientX - drag.startX;
    drag.samples.push({ time: event.timeStamp, offset: drag.offset });
    while (drag.samples.length && event.timeStamp - drag.samples[0].time > PAGE_BACK_FLICK_WINDOW_MS) drag.samples.shift();
    drag.frame ||= requestAnimationFrame(() => {
      drag.frame = 0;
      this.paint(drag);
    });
  }

  protected onUp(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    this.release(pageBackShouldEngage(drag.offset, drag.width, drag.samples, event.timeStamp));
  }

  /** Style de chaque élément du geste quand la page est tirée de la part `progress` (0 à 1) : la page suit le doigt, la précédente avance de son recul à 0, le voile s'éteint. */
  private frame(drag: Drag, progress: number): [HTMLElement, Record<string, string>][] {
    return [
      ...drag.pages.map((page): [HTMLElement, Record<string, string>] => [page, { translate: `${progress * drag.width}px 0` }]),
      [drag.inner, { translate: `${signed(drag.recede, -(1 - progress))} 0` }],
      [drag.veil, { opacity: `${drag.dim * (1 - progress)}` }],
    ];
  }

  private paint(drag: Drag): void {
    for (const [element, style] of this.frame(drag, pageBackTranslation(drag.offset, drag.width) / drag.width)) Object.assign(element.style, style);
  }

  /** Relâchement : engage (la page sort, puis navigation silencieuse vers la parente) ou ramène la page en place ; durée proportionnelle à la distance restante. */
  protected release(engage: boolean): void {
    const drag = this.drag;
    if (!drag) return;
    this.drag = null;
    cancelAnimationFrame(drag.frame);
    const progress = pageBackTranslation(drag.offset, drag.width) / drag.width;
    const to = this.frame(drag, engage ? 1 : 0);
    const animations = this.frame(drag, progress).map(([element, from], index) => lcAnimate(element, [from, to[index][1]], { duration: '--lc-page-stack-duration', easing: '--lc-page-stack-easing', fill: 'forwards' }));
    // La course entière dure `page.stack-duration` ; ici seule la part restante, sans passer sous le minimum.
    const full = Number(animations[0]?.effect?.getTiming().duration) || 0;
    for (const animation of animations) animation.effect?.updateTiming({ duration: pageBackSettleMs(engage ? 1 - progress : progress, full) });
    const cleanup = () => {
      for (const animation of animations) animation.cancel();
      drag.under.remove();
      drag.veil.remove();
      drag.styles.restore();
      this.finishGesture = () => {};
    };
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (!engage || this.destroyed) return cleanup();
      this.silent = true;
      this.finishGesture = cleanup; // appelé par `run` une fois la page précédente rendue
      const before = this.nav.change();
      const clean = () => {
        this.silent = false;
        cleanup();
      };
      // Le `change` est posé au `NavigationEnd`, avant cette résolution : s'il n'a pas bougé, aucun `run` ne viendra (route sans transition, navigation ignorée ou échouée).
      this.nav.back().then((done) => (done && this.nav.change() !== before ? undefined : clean()), clean);
    });
  }
}
