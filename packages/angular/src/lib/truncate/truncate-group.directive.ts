import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { lcCssMs } from '../motion/runtime/motion-tokens';
import { lcPrefersReducedMotion } from '../motion/runtime/reduced-motion';
import { LcTextScroller, lcHasFinePointer, lcMeasureOverflow, lcReadTextScroll, lcReadTextScrollTrigger, lcSyncTitle, lcTouchSettings, type LcTextScrollSettings } from '../motion/runtime/text-scroll';

const EVENTS = ['mouseover', 'mouseout', 'focusin', 'focusout'] as const;
/** Élément répété (ligne, carte) que l'hôte marque : sur tactile, un observateur suit cet élément et non chacun de ses textes. */
const ITEM = '[data-lc-truncate-item]';
/** Un texte du groupe : la classe seule, sans directive (un `lcTruncate` garde ses propres écouteurs). */
const TEXT = '.lc-truncate:not([data-lc-truncate-own])';

/**
 * Fait défiler les textes `.lc-truncate` d'un ensemble (un tableau de 2 000 lignes) avec un seul jeu d'écouteurs, au lieu d'une directive `lcTruncate` par texte
 * (12 000 directives : 2 à 2,3 fois plus lent). Mêmes jetons `truncate.*` que `lcTruncate`, aucune entrée.
 * Ordinateur : survol et focus d'une zone (`[data-lc-truncate-zone]` le plus proche dans le groupe, sinon le texte) font défiler ses textes qui débordent ; mouvement réduit : `title` le temps de la zone.
 * Sans survol : un seul passage quand le texte entre à l'écran (un `IntersectionObserver` et un `MutationObserver` pour tout le groupe), rejoué après une sortie de l'écran.
 * Sans survol, l'observateur suit l'élément répété qui contient le texte (`data-lc-truncate-item`, posé par l'hôte : une ligne ou une carte), sinon le texte : 2 000 cibles au lieu de 12 000 dans `lc-data-table`.
 * Les textes portant `data-lc-truncate-own` (posé par `lcTruncate`) sont ignorés.
 * shortcut: pas de clic de pause, un seul état « zone survolée ou focalisée » (sortir du survol arrête même si le focus reste), les observateurs se décident au premier rendu ;
 * à revoir si une liste hors `lc-data-table` en a besoin.
 *
 * @internal Réservé aux points d'entrée du kit.
 */
@Directive({ selector: '[lcTruncateGroup]' })
export class LcTruncateGroupDirective {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Textes en train de défiler, avec leur défilement (créé à la demande). */
  private readonly running = new Map<HTMLElement, LcTextScroller>();
  /** Textes dont le passage tactile est joué : retirés quand ils sortent de l'écran. */
  private readonly played = new WeakSet<HTMLElement>();
  /** `title` posé par le groupe (mouvement réduit). */
  private readonly titles = new WeakMap<HTMLElement, string>();
  /** Cibles entrées à l'écran pendant un défilement, dont le passage attend l'arrêt. */
  private readonly pending = new Set<HTMLElement>();
  private lastScroll = -Infinity;
  private timer: ReturnType<typeof setTimeout> | 0 = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    for (const type of EVENTS) this.element.addEventListener(type, this);
    destroyRef.onDestroy(() => {
      for (const type of EVENTS) this.element.removeEventListener(type, this);
      for (const text of [...this.running.keys()]) this.release(text);
    });
    // Le tableau n'a pas encore ses lignes au constructeur : les observateurs se créent après le premier rendu.
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined' || !this.byVisibility()) return;
      const intersection = new IntersectionObserver((entries) => this.onVisibility(entries));
      // Lignes recréées par un tri, un filtre ou un chargement : on observe les nouvelles cibles, on lâche celles qui sont parties (un nœud déplacé est de nouveau connecté).
      const mutation = new MutationObserver((records) => {
        for (const { removedNodes, addedNodes } of records) {
          removedNodes.forEach((node) => this.each(node, `${TEXT}, ${ITEM}`, (target) => {
            if (target.isConnected) return;
            intersection.unobserve(target);
            this.release(target);
          }));
          addedNodes.forEach((node) => this.each(node, TEXT, (text) => { if (text.isConnected) intersection.observe(this.targetOf(text)); }));
        }
      });
      this.element.querySelectorAll<HTMLElement>(TEXT).forEach((text) => intersection.observe(this.targetOf(text)));
      mutation.observe(this.element, { childList: true, subtree: true });
      // Un seul écouteur passif pour tout défilement (capture : un conteneur défilant ne remonte pas `scroll`).
      const onScroll = () => (this.lastScroll = performance.now());
      document.addEventListener('scroll', onScroll, { capture: true, passive: true });
      destroyRef.onDestroy(() => {
        document.removeEventListener('scroll', onScroll, { capture: true });
        clearTimeout(this.timer);
        intersection.disconnect();
        mutation.disconnect();
      });
    });
  }

  /**
   * Écouteur des événements du groupe (`EVENTS`) : un seul objet pour tout le tableau.
   *
   * @internal Réservé à la directive.
   */
  handleEvent(event: Event): void {
    if (!(event.target instanceof Element)) return;
    const zone = this.zoneOf(event.target);
    if (!zone) return;
    // Passer d'un enfant à l'autre de la zone ne relance ni n'arrête rien.
    const related = (event as MouseEvent | FocusEvent).relatedTarget;
    if (related instanceof Node && zone.contains(related)) return;
    if (this.byVisibility()) return;
    if (event.type === 'mouseover' || event.type === 'focusin') this.start(zone);
    else this.stop(zone);
  }

  /** Le `[data-lc-truncate-zone]` le plus proche contenu dans le groupe, sinon le texte (un tableau dans une carte cliquable ne fait pas tout défiler). */
  private zoneOf(target: Element): HTMLElement | null {
    const zone = target.closest<HTMLElement>('[data-lc-truncate-zone]');
    if (zone && zone !== this.element && this.element.contains(zone)) return zone;
    const text = target.closest<HTMLElement>('.lc-truncate');
    return text && this.element.contains(text) && !text.hasAttribute('data-lc-truncate-own') ? text : null;
  }

  /** Sans survol, le texte défile à l'apparition (`auto`) ; `visible` aussi avec un pointeur ; `hover` jamais. Relu à chaque décision, comme `lcTruncate`. */
  private byVisibility(): boolean {
    const trigger = lcReadTextScrollTrigger(this.element, 'truncate');
    return trigger === 'visible' || (trigger === 'auto' && !lcHasFinePointer());
  }

  private texts(zone: HTMLElement): readonly HTMLElement[] {
    return zone.matches(TEXT) ? [zone] : Array.from(zone.querySelectorAll<HTMLElement>(TEXT));
  }

  private each(node: Node, selector: string, action: (element: HTMLElement) => void): void {
    if (!(node instanceof Element)) return;
    if (node.matches(selector)) action(node as HTMLElement);
    node.querySelectorAll<HTMLElement>(selector).forEach(action);
  }

  /** Ce que l'observateur d'intersection suit pour un texte : l'élément répété qui le contient (`data-lc-truncate-item`, dans le groupe), sinon le texte (2 000 lignes au lieu de 12 000 textes). */
  private targetOf(text: HTMLElement): HTMLElement {
    const item = text.closest<HTMLElement>(ITEM);
    return item && item !== this.element && this.element.contains(item) ? item : text;
  }

  /** Les textes qui défilent pour une cible : elle-même, ou ceux de l'élément répété. */
  private textsOf(target: HTMLElement): readonly HTMLElement[] {
    return target.matches(TEXT) ? [target] : Array.from(target.querySelectorAll<HTMLElement>(TEXT));
  }

  private start(zone: HTMLElement): void {
    const reduced = lcPrefersReducedMotion();
    // Un texte retiré pendant qu'il défilait (tri) ne finit jamais en mode `loop` et, au bureau, aucun observateur ne le voit partir.
    for (const text of this.running.keys()) if (!text.isConnected) this.release(text);
    for (const text of this.texts(zone)) {
      if (this.running.has(text)) continue;
      const overflow = lcMeasureOverflow(text);
      if (reduced) this.setTitle(text, overflow > 0);
      else if (overflow > 0) this.scroll(text, overflow);
    }
  }

  private stop(zone: HTMLElement): void {
    for (const text of this.texts(zone)) {
      this.release(text);
      this.setTitle(text, false);
    }
  }

  private scroll(text: HTMLElement, overflow: number, settings?: LcTextScrollSettings): boolean {
    const scroller = new LcTextScroller(text, 'textIndent', (px) => `${-px}px`, 'truncate', () => this.release(text));
    if (!scroller.start(overflow, settings)) return false;
    this.running.set(text, scroller);
    text.classList.add('lc-truncate--scrolling');
    return true;
  }

  /** Arrête le défilement d'un texte, s'il en a un. */
  private release(text: HTMLElement): void {
    this.running.get(text)?.stop();
    if (this.running.delete(text)) text.classList.remove('lc-truncate--scrolling');
  }

  private setTitle(text: HTMLElement, wanted: boolean): void {
    if (!wanted && !this.titles.has(text)) return;
    const owned = lcSyncTitle(text, this.titles.get(text) ?? null, wanted);
    if (owned === null) this.titles.delete(text);
    else this.titles.set(text, owned);
  }

  private onVisibility(entries: readonly IntersectionObserverEntry[]): void {
    if (!this.byVisibility()) return;
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) continue;
      this.pending.delete(target as HTMLElement);
      this.played.delete(target as HTMLElement);
      for (const text of this.textsOf(target as HTMLElement)) this.release(text);
    }
    // Un seul passage tant que la cible reste à l'écran : un rappel de l'observateur ne le rejoue pas.
    const entering = entries.filter((entry) => entry.isIntersecting && !this.played.has(entry.target as HTMLElement)).map((entry) => entry.target as HTMLElement);
    // Pendant un défilement de la page, l'entrée est notée et le passage part à l'arrêt : des dizaines de défilements par image coûteraient plus que le défilement lui-même.
    const wait = this.remainingWait();
    if (wait > 0) {
      for (const target of entering) this.pending.add(target);
      this.settle(wait);
    } else this.play(entering);
  }

  /** Reste de l'attente (ms) tant que la page ou un conteneur a défilé dans le dernier `--lc-sys-duration-fast` ; 0 si non, ou si le jeton est absent : le passage part tout de suite. */
  private remainingWait(): number {
    const ms = lcCssMs(getComputedStyle(this.element), '--lc-sys-duration-fast');
    return ms > 0 ? Math.max(0, ms - (performance.now() - this.lastScroll)) : 0;
  }

  /** Relance les passages notés quand le défilement s'est arrêté ; un seul minuteur à la fois. */
  private settle(wait: number): void {
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = 0;
      const again = this.remainingWait();
      if (again > 0) return this.settle(again);
      const items = [...this.pending].filter((target) => target.isConnected);
      this.pending.clear();
      if (this.byVisibility()) this.play(items);
    }, wait);
  }

  private play(entering: readonly HTMLElement[]): void {
    // Toutes les lectures (débordements, jetons) avant la première écriture : un défilement lancé entre deux mesures forcerait une mise en page par texte.
    const settings = entering.length && !lcPrefersReducedMotion() ? lcReadTextScroll(this.element, 'truncate', lcTouchSettings({}, true)) : null;
    const measured = settings ? entering.map((target) => this.textsOf(target).map((text) => [text, lcMeasureOverflow(text)] as const)) : [];
    entering.forEach((target, i) => {
      let started = false;
      for (const [text, overflow] of measured[i] ?? []) if (overflow > 0 && !this.running.has(text) && this.scroll(text, overflow, settings!)) started = true;
      if (started) this.played.add(target);
    });
  }
}
