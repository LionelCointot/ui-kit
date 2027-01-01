import { Location } from '@angular/common';
import { DestroyRef, Directive, ElementRef, Injector, afterNextRender, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationCancel, NavigationCancellationCode, NavigationEnd, NavigationError, NavigationStart, ResolveEnd, Router } from '@angular/router';
import { lcAnimate, lcAnimationCount, lcPrefersReducedMotion } from '@lionelcointot/ui-angular';
import { PAGE_BACK_FLICK_WINDOW_MS, pageBackSettleMs, pageBackShouldEngage, pageBackTranslation, type LcPageSample } from './page-gesture';
import { markPageEntry, watchPageEntry } from './page-entry';
import { pageReady, rememberPage, shootPage, watchUntil, type PageLink, type PageMemory } from './page-memory';
import { pathOf } from './page-nav.direction';
import { TILE, TILE_NAME, playTile, sameName, shootText, shootTile, type TextShot, type TileShot } from './page-tile';
import { LC_PHONE_QUERY } from '../phone-query';
import { LcPageNav, type LcPageChange } from './page-nav.service';
import { COPY, PAGE_FILL, VEIL, overlay, photograph, pinFixed, showPhoto, type Photo } from './page-photo';

/** Bande du bord gauche posée par `lc-app-shell` (< 768 px, niveau ≥ 2) : seul endroit où le geste de retour démarre. */
const EDGE = 'data-lc-page-edge';
/** Liens qui changent de rubrique (menu, barre du bas, en-tête du cadre, onglets), hors des surfaces ouvertes par-dessus. */
const SECTION_LINKS = '.lc-shell__nav, lc-app-tabbar, .lc-shell__header, [role="tablist"]';
/** Une entrée de sous-menu s'ouvre hors du menu, dans un volet : elle change de rubrique, où qu'elle soit. */
const SUB_ITEM = '.lc-nav-sub-item';
/** Ce qui change de rubrique même sans être un lien. */
const SECTION_CONTROLS = `${SUB_ITEM}, [role="tablist"]`;
/** Un second clic dans `<main>` au même endroit, aussi vite après celui qui a ouvert la page, est un double toucher. */
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_PX = 30;
/** Au retour, durée maximale d'attente du lien d'origine quand la liste est rendue après une réponse d'API (au-delà, le focus reste sur le titre). */
export const ORIGIN_LINK_WAIT_MS = 3000;
/** Au retour, durée maximale pendant laquelle la photo laissée couvre une page qui n'a pas son contenu. */
export const COVER_MAX_MS = 2000;

/** `value` (« 16px », « 30% ») avec le signe `sign` ; 0 si le token est absent. */
function signed(value: string, sign: number): string {
  const amount = parseFloat(value);
  return Number.isFinite(amount) ? `${sign * amount}${value.trim().replace(/^[-+\d.]+/, '')}` : '0px';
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
  readonly photo: Photo;
  /** Position et opacité affichées de la page quittée si elle était encore en entrée : départ de sa copie (sinon sa place finale). */
  readonly start: Keyframe | null;
  /** Tuile touchée, et le rang de son nom dans la page (pour le retrouver dans la copie) ; hors de la page (rangs à -1), son nom lui-même. */
  readonly tile: { readonly shot: TileShot; readonly nameIndex: number; readonly rank: number; readonly name?: HTMLElement | null } | null;
  /** Titre de la page quittée : il rejoint sa tuile au retour. */
  readonly title: TextShot | null;
  /** Où en était la page quittée, pour la retrouver. */
  readonly place: Pick<PageMemory, 'scroll' | 'height' | 'shot'>;
  /** La navigation défait l'empilement en cours : ce qu'il affiche, et la part du chemin entier à refaire. */
  readonly reverse: { readonly arriving: Pick<Keyframe, 'translate' | 'opacity'>; readonly veil: string | null; readonly share: number } | null;
}

/** Empilement en cours, `from` → `to` : de quoi repartir de l'affiché si la navigation inverse arrive avant sa fin. */
interface Moving {
  readonly from: string;
  readonly to: string;
  readonly forward: boolean;
  /** Part du chemin entier que ce mouvement parcourt (1, moins s'il en défaisait déjà un). */
  readonly share: number;
  readonly animation: Animation | undefined;
  /** Page quittée, dans sa copie. */
  readonly inner: HTMLElement;
  readonly veil: HTMLElement | null;
}

/** Page revenue sans son contenu : la photo laissée (`cover`) la couvre. */
interface Held {
  readonly page: PageMemory;
  readonly cover: ReturnType<typeof showPhoto> | null;
  check(): void;
  stop(): void;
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
 * Transitions entre pages, posée par `lc-app-shell` sur `<main>` : à chaque `LcPageNav.change`, une photo de la page quittée (`page-photo.ts`, prise au `ResolveEnd`,
 * posée au `NavigationEnd`) et la nouvelle page s'empilent. Le sens vient du geste, et le mouvement du sens, à toutes les tailles : à l'aller la photo est dessous, au retour dessus. Changement de rubrique (`section` :
 * lien du menu, de la barre du bas ou de l'en-tête du cadre) ou retour déjà animé par le navigateur : immédiat. Sous mouvement réduit : un fondu. Un lien de `[lcPageBack]` est un retour. Une tuile marquée par l'application (`data-lc-page-tile` sur la carte, `data-lc-page-name` sur son nom) devient la page qu'ouvre son lien, et la page redevient
 * sa tuile quand on revient d'où elle a été ouverte (`page-tile.ts`), quel que soit le niveau des deux adresses. Une page déjà vue retrouve son défilement, et sa photo la couvre tant que son contenu manque (`page-memory.ts`) ; une tuile d'un tiroir ou d'une feuille devient aussi sa page, sans retour dans la tuile. Le focus va sur le `h1` de la nouvelle page (repli sur `<main>`), même sans animation. Sans routeur actif, rien ne se passe.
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
export class LcPageTransitionsDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly nav = inject(LcPageNav);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly injector = inject(Injector);
  private snapshot: Snapshot | null = null;
  private settle: () => void = () => {};
  private moving: Moving | null = null;
  /** Par entrée d'historique quittée : de quoi la retrouver (`page-memory.ts`). */
  private readonly memory = new Map<number, PageMemory>();
  private held: Held | null = null;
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
  /** Vrai tant qu'une tuile et sa page passent de l'une à l'autre. */
  private traveling = false;
  /** Titre arrivé par le nom de sa tuile (`data-lc-still`). */
  private arrivedTitle: HTMLElement | null = null;
  /** Vrai entre l'engagement du geste et le rendu de la page précédente : la navigation finale ne rejoue pas la transition. */
  private silent = false;
  /** Dernier clic, puis celui qui a ouvert la page affichée (double toucher). */
  private click: MouseEvent | null = null;
  private openingClick: MouseEvent | null = null;
  /** Précédent déjà animé par le navigateur : annoncé par `popstate`, consommé par sa navigation, qui est alors immédiate. */
  private uaAnimated = false;
  private instant = false;
  private finishGesture: () => void = () => {};
  /** Arrête le guet de l'arrivée en cours (`page-entry.ts`). */
  private stopEntryWatch: () => void = () => {};
  /** Arrête l'attente du lien d'origine en cours (observateur, délai, écoute des gestes), s'il y en a une. */
  private stopOriginWait: () => void = () => {};

  constructor() {
    let seen = this.nav.change();
    this.takeScroll();
    // À la descente : `routerLink` navigue au clic, et la page est capturée avant que le clic remonte. Sur le document : un tiroir ou une feuille s'ouvre hors de `<main>`.
    const doc = this.host.ownerDocument;
    const note = (event: Event) => this.noteLink(event);
    doc.addEventListener('click', note, { capture: true });
    inject(DestroyRef).onDestroy(() => doc.removeEventListener('click', note, { capture: true }));
    // Les flèches changent d'onglet sans clic.
    const arrow = ({ key, target }: KeyboardEvent) => {
      if (/^(Arrow|Home$|End$)/.test(key) && target instanceof Element && target.closest('[role="tablist"]')) this.nav.announce('section');
    };
    doc.addEventListener('keydown', arrow, { capture: true });
    inject(DestroyRef).onDestroy(() => doc.removeEventListener('keydown', arrow, { capture: true }));
    // En capture sur `window` : avant le routeur, qui navigue dès ce `popstate`.
    const pop = (event: Event) => (this.uaAnimated = (event as PopStateEvent).hasUAVisualTransition === true);
    doc.defaultView?.addEventListener('popstate', pop, { capture: true });
    inject(DestroyRef).onDestroy(() => doc.defaultView?.removeEventListener('popstate', pop, { capture: true }));
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.instant = event.navigationTrigger !== 'imperative' && this.uaAnimated;
        this.uaAnimated = false;
        // Un `?query` n'ouvre pas une page : deux touchers de suite sur une pagination restent deux.
        if (pathOf(event.url) !== pathOf(this.router.url)) [this.openingClick, this.click] = [this.click, null];
      }
      // Un lien cliqué sans navigation (`target=_blank`, `preventDefault`) ne doit pas servir à une navigation par programme vers une autre URL.
      if (event instanceof NavigationStart && this.clickedHref !== null && this.router.serializeUrl(this.router.parseUrl(this.clickedHref)) !== event.url) this.clickedHref = null;
      // Refusée ou en erreur : le clic n'a rien ouvert, il ne dit rien de la navigation suivante. Remplacée par une autre : le clic de celle-ci est déjà noté.
      if (event instanceof NavigationError || (event instanceof NavigationCancel && event.code === NavigationCancellationCode.GuardRejected)) this.clickedHref = null;
      if (event instanceof ResolveEnd) {
        this.capture(event.urlAfterRedirects);
        this.markEntry(event.urlAfterRedirects); // après la photo : les marques changent le style de la page quittée
      } else if (event instanceof NavigationEnd) {
        // shortcut: toute navigation sans transition (aussi un simple changement de `?query`) coupe la sortie en cours ; à affiner si cela se voit.
        if (this.nav.upcoming() === null) { if (this.traveling) this.settle(); if (!this.silent) this.clearOverlays(); }
        else if (!this.silent && this.animates()) this.resetScroll();
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.stopOriginWait();
      this.held?.stop();
      this.stopEntryWatch();
      this.settle(); // écouteurs et styles du mouvement en cours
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

  /** Le kit remet lui-même le défilement, avant la première image : le navigateur ne le fait qu'au rechargement. */
  private takeScroll(): void {
    const view = this.host.ownerDocument.defaultView;
    if (!view?.history) return;
    const manual = () => (view.history.scrollRestoration = 'manual');
    const auto = () => (view.history.scrollRestoration = 'auto');
    manual();
    view.addEventListener('pagehide', auto);
    view.addEventListener('pageshow', manual);
    inject(DestroyRef).onDestroy(() => {
      view.removeEventListener('pagehide', auto);
      view.removeEventListener('pageshow', manual);
      auto();
    });
  }

  /** Retire copies et voiles d'une navigation interrompue : jamais deux à l'écran. */
  private clearOverlays(): void {
    // Le voyage d'une carte pose aussi des copies à côté de `<main>`.
    for (const node of (this.host.parentElement ?? this.host).querySelectorAll(`[${COPY}], [${VEIL}]`)) if (node !== this.held?.cover?.copy) node.remove();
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

  /** Zone des pages : celle de `<main>`, mais depuis le haut de la première page (un contenu avant l'outlet la décale). */
  private area(pages: readonly Element[]): DOMRect {
    const host = this.host.getBoundingClientRect();
    const top = pages[0]?.getBoundingClientRect().top;
    return top === undefined ? host : new DOMRect(host.left, top, host.width, host.bottom - top);
  }

  /** Avant la création de la page : comment ses entrées arrivent. Un `?query` n'ouvre pas une page. */
  private markEntry(url: string): void {
    if (this.nav.upcoming() === null) return; // `?query`, `skipLocationChange`, `lcPageTransition: false` : les marques restent
    this.stopEntryWatch();
    const direction = this.nav.upcoming();
    const still = lcPrefersReducedMotion();
    // « Suivant » vers une page en mémoire : déjà vue, rien ne rejoue non plus.
    const back = direction === 'back' || this.memory.has(this.nav.upcomingKey()!);
    const tile = !back && !still && !!this.snapshot?.tile;
    markPageEntry(this.host, { back, tile, wait: direction === 'forward' && !tile && !still && !this.instant });
  }

  private capture(url: string): void {
    this.stopOriginWait();
    this.snapshot = null;
    const view = this.host.ownerDocument.defaultView;
    // Partie avant que son contenu n'arrive : ce qu'on avait d'elle vaut toujours, sa photo comprise.
    const held = this.held?.page;
    const scroll = held?.scroll ?? view?.scrollY ?? 0;
    const height = held?.height ?? this.host.getBoundingClientRect().height;
    if (pathOf(url) !== pathOf(this.router.url)) this.held?.stop();
    const direction = this.nav.upcoming();
    if (!this.animates() || direction === null) return;
    const pages = this.pages();
    if (!pages.length) return; // sans page (pas d'outlet enfant direct) : ni copie ni voile
    // Lectures de position de la transition : avant toute écriture.
    const entering = lcAnimationCount(pages[0]);
    const shown = getComputedStyle(pages[0]);
    const start = entering ? { translate: shown.translate, opacity: shown.opacity } : null;
    if (this.traveling) this.settle(); // une tuile voyage encore : son nom et le titre, cachés, ne doivent pas l'être dans la copie
    const href = this.clickedHref;
    const shot = href !== null ? this.clickedShot : null;
    const tile = href !== null && !shot && this.clickedTile?.isConnected ? this.clickedTile : null;
    this.snapshot = {
      start,
      reverse: this.reversing(url, direction),
      // Hors de la page, ni nom à retrouver dans la copie, ni tuile où revenir : le retour garde la transition habituelle.
      tile: shot ? { shot, nameIndex: -1, rank: -1, name: this.clickedTile?.querySelector<HTMLElement>(TILE_NAME) } : tile && { shot: shootTile(tile), nameIndex: pages.flatMap((page) => [...page.querySelectorAll(TILE_NAME)]).indexOf(tile.querySelector(TILE_NAME)!), rank: this.tilesTo(href!).indexOf(tile) },
      // Ouverte par une carte : son titre y retournera.
      title: [...this.memory.values()].some(({ link }) => link?.card && link.opened === pathOf(this.router.url)) ? shootText(this.heading()) : null,
      place: { scroll, height, shot: held?.shot ?? shootPage(pages) },
      // Aussi quand rien ne bouge (rubrique) : c'est elle qu'on retrouvera.
      photo: held?.photo ?? photograph(pages, this.area(pages)),
    };
  }

  private reversing(url: string, direction: string): Snapshot['reverse'] {
    const moving = this.moving;
    if (!moving?.inner.isConnected || direction !== (moving.forward ? 'back' : 'forward') || pathOf(url) !== moving.from || pathOf(this.router.url) !== moving.to) return null;
    const { translate, opacity } = getComputedStyle(moving.inner);
    const progress = moving.animation?.effect?.getComputedTiming().progress ?? 1;
    return { arriving: { translate, opacity }, veil: moving.veil && getComputedStyle(moving.veil).opacity, share: 1 - moving.share * (1 - progress) };
  }

  /**
   * Page entrante, dès son insertion : défilement à 0 avant la première image. Le routeur ne le remet qu'après (`setTimeout` ou image, le premier qui répond) ;
   * entre-temps le navigateur ramène `scrollY` à la hauteur maximale de la page courte, qui apparaît défilée. Un retour arrière (position mémorisée),
   * une adresse à fragment et `scroll: 'manual'` restent au routeur.
   * shortcut: remet le défilement à 0 sur une navigation animée même si scrollPositionRestoration est 'disabled' (configuration du routeur non lisible) ; à lever si Angular l'expose.
   */
  private resetScroll(): void {
    const navigation = this.router.lastSuccessfulNavigation();
    if (navigation?.trigger === 'popstate' || navigation?.finalUrl?.fragment || navigation?.extras.scroll === 'manual') return;
    const view = this.host.ownerDocument.defaultView;
    if (view?.scrollY) view.scrollTo({ left: 0, top: 0, behavior: 'instant' });
  }

  /**
   * Page en mémoire : hauteur tenue et défilement remis avant la première image. Sans son contenu, la photo laissée la couvre, jusqu'à ce qu'il soit là, `COVER_MAX_MS`
   * au plus, ou le premier geste de la personne. `released` : appelé quand la photo s'en va.
   */
  private hold(page: PageMemory, released: () => void): void {
    const view = this.host.ownerDocument.defaultView;
    if (!view) return;
    const scroll = () => { if (view.scrollY !== page.scroll) view.scrollTo({ left: 0, top: page.scroll, behavior: 'instant' }); };
    const { set, restore } = inlineStyles();
    set(this.host, 'min-height', `${page.height}px`);
    scroll();
    const ready = () => pageReady(page.shot, shootPage(this.pages()), page.scroll, view.innerHeight);
    if (ready()) return restore();
    const cover = page.photo && showPhoto(this.host, page.photo, 1);
    if (cover) for (const element of this.pages() as HTMLElement[]) set(element, 'opacity', '0'); // `opacity` : le focus y reste possible
    // Jamais retirée en plein mouvement : la carte qui se pose est peut-être la sienne.
    const watch = watchUntil(this.host, () => !this.traveling && !this.moving && ready(), COVER_MAX_MS, (moved) => {
      this.held = null;
      cover?.copy.remove();
      restore();
      if (!moved) scroll();
      released();
    }, true);
    this.held = { page, cover, ...watch };
  }

  private originLink(href: string): HTMLElement | null {
    return this.pages().map((page) => page.querySelector<HTMLElement>(`a[href="${CSS.escape(href)}"]`)).find(Boolean) ?? null;
  }

  /** Liste rendue après une réponse d'API : le lien d'origine n'est pas encore là au retour ; on le guette (au plus `ORIGIN_LINK_WAIT_MS`, jusqu'au premier geste de l'utilisateur) et il prend le focus à son apparition. */
  private waitForOriginLink(href: string, focused: HTMLElement | null): void {
    const doc = this.host.ownerDocument;
    this.stopOriginWait = watchUntil(this.host, () => {
      const link = this.originLink(href);
      // Si la page a déplacé le focus elle-même entre-temps (champ de recherche, `lcOwnFocus`), on ne le lui reprend pas.
      const active = doc.activeElement;
      if (link && (!active || active === doc.body || active === focused)) link.focus({ preventScroll: true });
      return !!link;
    }, ORIGIN_LINK_WAIT_MS, () => (this.stopOriginWait = () => {})).stop;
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

  /** Second toucher au même endroit, juste après celui qui a ouvert la page : il viserait ce qui vient d'arriver. Jamais au clavier (`detail` 0). */
  private doubleTap(event: MouseEvent): boolean {
    const first = this.openingClick;
    return !!first && event.detail !== 0 && this.host.contains(event.target as Node) && event.timeStamp - first.timeStamp < DOUBLE_TAP_MS && Math.hypot(event.clientX - first.clientX, event.clientY - first.clientY) <= DOUBLE_TAP_PX;
  }

  private noteLink(event: Event): void {
    const { ctrlKey, metaKey, shiftKey, target } = event as MouseEvent;
    if (!(target instanceof Element)) return;
    if (this.doubleTap(event as MouseEvent)) {
      event.preventDefault();
      event.stopPropagation(); // capture sur le document : ni `routerLink` ni la page ne le voient
      return;
    }
    this.click = event as MouseEvent;
    // Clic modifié : le lien s'ouvre ailleurs, rien ne navigue ici.
    const link = ctrlKey || metaKey || shiftKey ? null : target.closest('a[href]');
    if (link && this.noteGesture(event, link)) {
      this.clickedHref = this.clickedTile = this.clickedShot = null;
      return;
    }
    if (!link && target.closest(SECTION_CONTROLS) && this.changesSection(target)) this.nav.announce('section');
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

  /** Annonce le geste que porte le lien ; vrai si le kit l'a pris à son compte (retour dans l'historique au lieu d'empiler). */
  private noteGesture(event: Event, link: Element): boolean {
    if (link.closest('[lcPageBack]')) {
      // La page d'avant, avec son `?query` ou nue (un filtre n'est pas une page) ; `prepareExternalUrl` : l'adresse telle que `routerLink` l'écrit (`<base href>`, ancre).
      const href = link.getAttribute('href');
      if ([this.nav.previousHref(), this.nav.previousUrl()].some((previous) => previous !== null && href === this.location.prepareExternalUrl(previous))) {
        event.preventDefault();
        event.stopPropagation(); // capture sur le document : `routerLink` ne le voit pas
        void this.nav.back();
        return true;
      }
      this.nav.announce('back');
    } else if (this.changesSection(link)) this.nav.announce('section');
    return false;
  }

  private changesSection(target: Element): boolean {
    return !!target.closest(SUB_ITEM) || (!!target.closest(SECTION_LINKS) && !target.closest('dialog, [popover]'));
  }

  /** Les tuiles dont le lien a cet `href`, dans la page affichée ou dans `scope` (la photo qui la couvre). */
  private tilesTo(href: string, scope: readonly Element[] = this.pages()): HTMLElement[] {
    const link = `[href="${CSS.escape(href)}"]`;
    return scope.flatMap((page) => [...page.querySelectorAll<HTMLElement>(`${TILE} a${link}, a${TILE}${link}`)].map((found) => found.closest<HTMLElement>(TILE)!));
  }

  /** Le titre de l'en-tête de page (`lcPageHeaderTitle`, dans la barre de page de `<main>`, avant l'outlet) passe avant le `h1` de la page. */
  private heading(): HTMLElement | null {
    const inBar = this.host.ownerDocument.querySelector<HTMLElement>('.lc-shell__page-bar h1.lc-page-header__title');
    return inBar ?? this.pages().map((page) => page.querySelector<HTMLElement>('h1')).find(Boolean) ?? null;
  }

  /** La tuile qui a ouvert la page quittée, si elle est à l'écran : dans la photo tant que la page revenue n'a pas son contenu. */
  private tileBack(link: PageLink | null): HTMLElement | null {
    const view = this.host.ownerDocument.defaultView;
    if (!link?.card || !view) return null;
    const cover = this.held?.cover;
    const tile = this.tilesTo(link.href, cover ? [cover.inner] : undefined)[link.rank];
    if (!tile) return null;
    const { top, bottom } = tile.getBoundingClientRect();
    return bottom > Math.max(0, this.host.getBoundingClientRect().top) && top < view.innerHeight ? tile : null;
  }

  /** Une tuile devient sa page, ou la page redevient sa tuile (`page-tile.ts`) ; faux si rien ne s'y prête : la transition habituelle joue. */
  private playTile(change: LcPageChange, snapshot: Snapshot | null, opener: PageLink | null): boolean {
    if (!snapshot || lcPrefersReducedMotion()) return false;
    const into = snapshot.tile !== null;
    const back = into ? null : this.tileBack(opener);
    const tile = snapshot.tile?.shot ?? (back && shootTile(back));
    if (!tile) return false;
    this.settle();
    const pages = this.pages() as HTMLElement[];
    const heading = into ? this.heading() : null;
    const title = into ? shootText(heading) : snapshot.title;
    const page = into ? this.area(pages) : snapshot.photo.rect;
    const top = Math.max(0, page.top);
    const view = new DOMRect(page.left, top, page.width, Math.max(1, innerHeight - top));
    const { set, restore } = inlineStyles();
    set(this.host, 'overflow-x', 'clip');
    // À l'aller `<main>` est la fenêtre du voyage : la photo de la page quittée est à côté de lui, dessous.
    const { copy, inner } = showPhoto(into ? this.host.parentElement ?? this.host : this.host, snapshot.photo, into ? 1 : 3);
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
    const { animations, remove } = playTile(this.host, { into, tile, view, title, pages, copy, inner, set });
    const settle = () => {
      this.settle = () => {};
      this.traveling = false;
      for (const animation of animations) animation.cancel();
      copy.remove();
      remove();
      restore();
      this.held?.check();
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
    const watchEntry = () => (this.stopEntryWatch = watchPageEntry(this.host));
    if (change.from === null) { watchEntry(); return; } // premier affichage
    // Une page réemployée pour l'adresse suivante rejoue son titre ; après la photo, qui le prendrait en train de rejouer.
    this.arrivedTitle?.removeAttribute('data-lc-still');
    this.arrivedTitle = null;
    const href = this.clickedHref;
    this.clickedHref = null;
    this.clickedTile = null;
    this.clickedShot = null;
    // Lue avant de ranger la page quittée, qui peut en chasser la photo.
    const page = this.memory.get(change.toKey);
    if (snapshot && change.fromKey !== null) {
      const known = this.memory.get(change.fromKey)?.link;
      const rank = snapshot.tile?.rank ?? -1;
      // Par l'historique (Précédent, Suivant), ce qui avait ouvert la même page vaut toujours ; une navigation neuve sans lien touché n'en a pas.
      const history = this.router.lastSuccessfulNavigation()?.trigger === 'popstate';
      const opened = href !== null ? { href, rank: Math.max(0, rank), card: rank >= 0, opened: change.to } : history && known?.opened === change.to ? known : null;
      rememberPage(this.memory, change.fromKey, { ...snapshot.place, link: opened, photo: snapshot.photo });
    }
    // Revenue de la page que son lien avait ouverte, la personne retrouve ce lien.
    const opener = page?.link?.opened === change.from ? page.link : null;
    const link = opener && this.originLink(opener.href);
    // Le retour au lien d'origine prime sur `lcOwnFocus` (`change.ownFocus`).
    let focused: HTMLElement | null = null;
    this.focusTarget = null;
    if (link) this.focusPage(link);
    else if (!change.ownFocus) {
      focused = this.heading() ?? this.host;
      this.focusPage(focused);
    }
    if (opener && !link) this.waitForOriginLink(opener.href, focused);
    // Restes d'une transition interrompue : retirés avant d'ajouter la nouvelle copie, jamais deux à l'écran. Le geste retire les siens une fois la page couverte.
    if (!silent) {
      this.clearOverlays();
      this.settle();
    }
    if (page) this.hold(page, watchEntry);
    if (!this.held) watchEntry();
    if (silent) return this.finishGesture(); // le geste a déjà montré la page précédente
    if (!this.animates() || change.direction === 'section' || this.instant) return;
    if (this.playTile(change, snapshot, opener)) return;

    const style = getComputedStyle(this.host);
    const token = (name: string) => style.getPropertyValue(name).trim();
    const forward = change.direction !== 'back';
    // Fondu sous mouvement réduit seulement, empilement sinon : page qui arrive dessus à l'aller, photo dessus au retour, voile entre les deux.
    const mode = lcPrefersReducedMotion() ? 'fade' : 'stack';
    const [pageZ, photoZ] = forward ? [3, 1] : [1, 3];
    const width = `${this.host.getBoundingClientRect().width}px`; // largeur de `<main>` : `100 %` serait faux pour une page à `max-width` centrée
    const pages = this.pages();
    const recede = signed(token('--lc-page-stack-recede'), -1);
    const dim = parseFloat(token('--lc-page-stack-dim')) || 0;

    const { set, restore } = inlineStyles();
    set(this.host, 'overflow-x', 'clip'); // l'empilement ne crée pas de défilement horizontal de la page
    // Un composant routé sans sélecteur s'affiche dans `<ng-component>`, `inline` : `translate` n'y a aucun effet.
    for (const page of pages as HTMLElement[]) if (getComputedStyle(page).display === 'inline') set(page, 'display', 'block');
    if (mode === 'stack') {
      // Une page plus courte que la photo la laisserait voir dessous : elle va jusqu'au bas de la fenêtre.
      const heights = forward ? pages.map((page) => Math.max(0, innerHeight - page.getBoundingClientRect().top)) : [];
      (pages as HTMLElement[]).forEach((page, index) => {
        set(page, 'position', 'relative');
        set(page, 'z-index', `${pageZ}`);
        set(page, 'background', PAGE_FILL);
        if (forward) set(page, 'min-block-size', `${heights[index]}px`);
      });
    }
    const unpin = mode === 'stack' ? pinFixed(pages as HTMLElement[], set) : () => {};

    const timing = mode === 'stack' ? ({ duration: '--lc-page-stack-duration', easing: '--lc-page-stack-easing' } as const) : ({ duration: 'exit', easing: 'standard' } as const);
    const reverse = snapshot?.reverse;
    /** Navigation inverse : la course ne dure que le chemin à refaire. */
    const play = (element: Element, keyframes: Keyframe[]) => {
      const animation = lcAnimate(element, keyframes, timing);
      if (reverse && mode === 'stack') animation.effect?.updateTiming({ duration: pageBackSettleMs(reverse.share, Number(animation.effect.getTiming().duration) || 0) });
      return animation;
    };
    const entry: Keyframe = mode === 'fade' ? { opacity: reverse?.arriving.opacity ?? 0 } : { translate: reverse?.arriving.translate ?? (forward ? `${width} 0` : `${recede} 0`) };
    // La photo qui couvre la page (« Suivant » compris) arrive avec elle ; sous un fondu, elle est déjà là.
    const cover = mode === 'stack' ? this.held?.cover : null;
    cover?.copy.style.setProperty('z-index', `${pageZ}`);
    const entering = [...pages, ...(cover ? [cover.inner] : [])].map((element) => play(element, [entry, mode === 'fade' ? { opacity: 1 } : { translate: '0 0' }]));

    const removeAt = (animation: Animation, node: Element) => {
      const remove = () => node.remove();
      animation.finished.then(remove, remove);
    };
    if (snapshot) {
      const { copy, inner } = showPhoto(this.host, snapshot.photo, mode === 'stack' ? photoZ : 2);
      const leaving: Keyframe[] = mode === 'fade' ? [{ opacity: 1 }, { opacity: 0 }] : [{ translate: '0 0' }, { translate: forward ? `${recede} 0` : `${width} 0` }];
      if (snapshot.start) leaving[0] = { ...leaving[0], ...snapshot.start };
      removeAt(play(inner, leaving), copy);
      let veil: HTMLElement | null = null;
      if (mode === 'stack') {
        veil = stackVeil(snapshot.photo.rect, 2);
        this.host.append(veil);
        removeAt(play(veil, [{ opacity: reverse?.veil ?? (forward ? 0 : dim) }, { opacity: forward ? dim : 0 }]), veil);
      }
      this.moving = { from: change.from, to: change.to, forward, share: reverse?.share ?? 1, animation: entering[0], inner, veil };
    }

    const settle = () => {
      this.moving = null;
      for (const animation of entering) animation.cancel();
      unpin();
      restore();
      this.held?.check();
    };
    this.settle = settle;
    void Promise.allSettled(entering.map((animation) => animation.finished)).then(() => {
      if (this.settle === settle) settle();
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

  /** La cible de `LcPageNav.back()` : la page d'avant, sinon le parent ou la rubrique. */
  private backTarget(): string | null {
    return this.nav.previousUrl() ?? this.nav.backTarget().url;
  }

  /** Sans cible de retour connue, le geste n'est pas armé : le bouton garde `Location.back()`. */
  protected onDown(event: PointerEvent): void {
    const edge = (event.target as Element).closest?.(`[${EDGE}]`);
    const target = this.backTarget();
    const pages = this.pages() as HTMLElement[];
    if (!edge || this.drag || target === null || !pages.length || !event.isPrimary || event.pointerType === 'mouse' || !this.animates() || lcPrefersReducedMotion() || !matchMedia(LC_PHONE_QUERY).matches || this.blocked()) return;
    this.settle();
    this.clearOverlays(); // geste pris pendant un empilement : sa photo et son voile ne restent pas sous ceux du geste
    const rect = this.area(pages);
    const style = getComputedStyle(this.host);
    const styles = inlineStyles();
    styles.set(this.host, 'overflow-x', 'clip');
    for (const page of pages) {
      if (getComputedStyle(page).display === 'inline') styles.set(page, 'display', 'block'); // `<ng-component>` : `translate` n'agit pas sur un élément `inline`
      styles.set(page, 'translate', '0px 0'); // `paint` l'écrase ; `restore` rend la valeur d'origine
      styles.set(page, 'position', 'relative');
      styles.set(page, 'z-index', '3');
      styles.set(page, 'background', PAGE_FILL);
    }
    // Sous la page : la photo de la page visée si on l'a, sinon un fond neutre qui porte son titre.
    const known = this.memory.get(this.nav.previousKey()!)?.photo;
    const { copy: under, inner } = showPhoto(this.host, known ?? { rect, pages: [], scrolls: [], pinned: [], sheets: [] }, 1);
    if (!known) {
      for (const [name, value] of Object.entries({ padding: 'var(--lc-sys-space-4)', 'box-sizing': 'border-box', color: 'var(--lc-sys-color-on-surface-variant)', 'font-weight': 'var(--lc-sys-font-weight-semibold)' })) inner.style.setProperty(name, value);
      inner.textContent = this.nav.backTarget().label;
    }
    const veil = stackVeil(rect, 2);
    this.host.append(veil);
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
