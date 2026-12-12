import { afterNextRender, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';
import { lcPrefersReducedMotion } from '../motion/runtime/reduced-motion';
import { LcTextScroller, lcReadTextScrollTrigger, type LcTextScrollSettings, type LcTextScrollTrigger } from '../motion/runtime/text-scroll';

/** Ordinateur : survol et pointeur fin. Relu à chaque décision (écran hybride), sans écouteur `change`. */
function hasFinePointer(): boolean {
  return typeof matchMedia !== 'function' || matchMedia('(hover: hover) and (pointer: fine)').matches;
}

const ZONE_EVENTS = ['mouseenter', 'mouseleave', 'focusin', 'focusout'] as const;

/** Réglages d'un texte coupé : ceux du défilement, plus ce qui le démarre (`auto` : survol et focus avec un pointeur fin, sinon un seul passage à l'apparition ; `hover` : survol et focus ; `visible` : visible à l'écran, sans pointeur). */
export interface LcTruncateSettings extends LcTextScrollSettings {
  readonly trigger?: LcTextScrollTrigger;
}

/**
 * Texte sur une seule ligne, tronqué par « … » ; il défile à vitesse constante jusqu'à la fin puis revient, selon son mode
 * (`loop` par défaut : en boucle tant que le pointeur reste ; un clic l'arrête, un autre le relance).
 * Déclencheur (jeton `truncate.trigger`, `auto` par défaut, ou `{ trigger }`) :
 * - `auto` : avec un pointeur fin, comme `hover` ; sans survol (téléphone, tablette), un seul passage quand le texte apparaît à l'écran
 *   (`once` imposé, sauf `mode` posé sur l'élément), puis il reste au début avec « … » ; il ne rejoue que s'il sort de l'écran puis revient ;
 * - `hover` : survol et focus clavier ; `visible` : défile tant qu'il est visible à l'écran (IntersectionObserver ; absent, comme `hover`, donc `auto` sur tactile ne défile pas).
 * Zone : le survol et le focus de l'ancêtre le plus proche portant `data-lc-truncate-zone` (carte cliquable, bouton, lien) déclenchent le défilement,
 * sinon ceux du texte. Quand la zone est un lien ou un bouton, un clic garde son action et n'arrête pas le défilement.
 * Réglages : jetons `truncate.mode|speed|pause|trigger` du thème, ou l'objet de l'élément : `[lcTruncate]="{ mode: 'once' }"` ; une entrée absente prend le thème.
 * Rien ne bouge s'il ne déborde pas. Avec `prefers-reduced-motion: reduce`, pas de défilement : `title` donne le texte entier, seulement s'il déborde
 * (sans appareil à survol, le texte passe à la ligne à la place : feuille globale). Styles : feuille globale `ui-angular.css`.
 * shortcut: la zone et l'`IntersectionObserver` se décident au premier rendu, un réglage `trigger` changé ensuite ne les recrée pas.
 */
@Directive({
  selector: '[lcTruncate]',
  host: {
    class: 'lc-truncate',
    '(click)': 'toggle()',
  },
})
export class LcTruncateDirective {
  readonly lcTruncate = input<LcTruncateSettings | ''>('');
  private readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private hovered = false;
  private focused = false;
  /** Visible à l'écran ; ne compte que pour `visible` et pour `auto` sans pointeur fin. */
  private visible = false;
  /** Passage déjà joué sur tactile : remis à faux seulement quand le texte sort de l'écran. */
  private played = false;
  /** Zone de déclenchement ; le texte lui-même tant que le premier rendu n'a pas eu lieu. */
  private zone: HTMLElement = this.element;
  private ownsTitle = false;
  private ownedTitle = '';
  /** Arrêté par un clic (mode `loop`) : le défilement reste arrêté jusqu'au prochain clic ou à la sortie du pointeur. */
  private paused = false;
  private readonly scroller = new LcTextScroller(this.element, 'textIndent', (px) => `${-px}px`, 'truncate', () => this.setScrolling(false));
  /** Classe `lc-truncate--scrolling` posée : évite un `classList.remove` par texte à chaque mesure (12 000 dans un grand tableau). */
  private scrolling = false;

  constructor() {
    const destroyRef = inject(DestroyRef);
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => this.sync());
    resize?.observe(this.element);
    const mutation = new MutationObserver(() => this.sync());
    mutation.observe(this.element, { childList: true, characterData: true, subtree: true });
    destroyRef.onDestroy(() => {
      this.scroller.stop();
      resize?.disconnect();
      mutation.disconnect();
    });
    // Les vues créées détachées (`@for`, `ngTemplateOutlet`) n'ont pas encore d'ancêtre ici : zone et visibilité se décident après le premier rendu.
    afterNextRender(() => {
      const zone = (this.zone = this.element.closest<HTMLElement>('[data-lc-truncate-zone]') ?? this.element);
      // Un seul objet écouteur (`handleEvent`) et un seul retrait : 12 000 textes dans un grand tableau.
      for (const type of ZONE_EVENTS) zone.addEventListener(type, this);
      destroyRef.onDestroy(() => {
        for (const type of ZONE_EVENTS) zone.removeEventListener(type, this);
      });
      const settings = this.lcTruncate();
      if (typeof IntersectionObserver === 'undefined' || (settings !== '' && settings.trigger === 'hover')) return;
      const intersection = new IntersectionObserver((entries) => this.setVisible(entries.at(-1)!.isIntersecting));
      intersection.observe(this.element);
      destroyRef.onDestroy(() => intersection.disconnect());
    });
  }

  /**
   * Écouteur des événements de la zone (`ZONE_EVENTS`).
   *
   * @internal Réservé à la directive.
   */
  handleEvent(event: Event): void {
    if (event.type === 'mouseenter' || event.type === 'mouseleave') this.setHovered(event.type === 'mouseenter');
    else this.setFocused(event.type === 'focusin');
  }

  private setHovered(hovered: boolean): void {
    this.hovered = hovered;
    if (!hovered && !this.byVisibility()) this.paused = false;
    this.sync();
  }

  private setVisible(visible: boolean): void {
    // Premier rappel d'un texte hors écran (le cas de presque tous les textes d'un grand tableau) : rien n'a changé, rien à mesurer.
    if (visible === this.visible) return;
    this.visible = visible;
    const byVisibility = this.byVisibility();
    // Devenir visible ne démarre rien hors `visible` ; sortir de l'écran met toujours à jour (le jeton a pu changer en route).
    if (visible && !byVisibility) return;
    if (!visible) {
      this.played = false;
      if (byVisibility) this.paused = false;
    }
    this.sync();
  }

  /** Sans pointeur fin, `auto` n'écoute plus le survol ni le focus : un seul passage à l'apparition. */
  private isTouch(): boolean {
    return this.trigger() === 'auto' && !hasFinePointer();
  }

  /** Le défilement part de la visibilité à l'écran (`visible`, ou `auto` sans pointeur fin). */
  private byVisibility(): boolean {
    return this.trigger() === 'visible' || this.isTouch();
  }

  private trigger(): LcTextScrollTrigger {
    const settings = this.lcTruncate();
    return lcReadTextScrollTrigger(this.element, 'truncate', settings === '' ? undefined : settings.trigger);
  }

  private setFocused(focused: boolean): void {
    this.focused = focused;
    this.sync();
  }

  /** Un clic arrête le défilement en boucle, un autre le relance (les autres modes ne s'arrêtent pas : ils finissent seuls). Ignoré dans un lien ou un bouton : le clic garde son action. */
  protected toggle(): void {
    if (this.zone.tagName === 'A' || this.zone.tagName === 'BUTTON') return;
    if (!this.scroller.running && !this.paused) return;
    if (this.scroller.mode !== 'loop') return;
    this.paused = !this.paused;
    this.sync();
  }

  /** Mesure le débordement et aligne `title` et classe, relance le défilement. Le mouvement réduit est relu à chaque appel. */
  private sync(): void {
    const el = this.element;
    // Déclencheur et requête média lus une fois par passage (getComputedStyle, matchMedia), et seulement si un défilement peut partir ou tourner :
    // le premier rappel du ResizeObserver de chaque texte d'un grand tableau n'a ni survol, ni focus, ni visibilité (12 000 passages à 2 000 lignes).
    const hot = this.hovered || this.focused || this.visible || this.scroller.running;
    const trigger = hot ? this.trigger() : 'hover';
    const touch = trigger === 'auto' && !hasFinePointer();
    const byVisibility = trigger === 'visible' || touch;
    // Un seul passage sur tactile : tant qu'il tourne, un rappel des observateurs ne l'interrompt ni ne le rejoue.
    if (touch && this.played && this.visible && this.scroller.running) return;
    // Un text-indent négatif fausse scrollWidth : on mesure à l'arrêt, puis on reprend le défilement si besoin.
    this.scroller.stop();
    this.setScrolling(false);
    const overflow = el.scrollWidth - el.clientWidth;
    const reduced = (hot || overflow > 0 || this.ownsTitle) && lcPrefersReducedMotion();

    // Un title qui ne vaut plus ce que nous avons posé est celui du consommateur : on n'y touche plus.
    if (this.ownsTitle && el.title !== this.ownedTitle) this.ownsTitle = false;
    if (reduced && overflow > 0) {
      if (!el.hasAttribute('title') || this.ownsTitle) {
        this.ownedTitle = el.title = el.textContent ?? '';
        this.ownsTitle = true;
      }
    } else if (this.ownsTitle) {
      el.removeAttribute('title');
      this.ownsTitle = false;
    }

    const byPointer = (this.hovered || this.focused) && !touch;
    const byVisible = this.visible && byVisibility && !(touch && this.played);
    if ((byPointer || byVisible) && !this.paused && !reduced && overflow > 0) {
      const settings = this.lcTruncate() || {};
      this.setScrolling(true);
      // `once` imposé sur tactile, sauf un mode posé sur l'élément.
      if (this.scroller.start(overflow, touch && !settings.mode ? { ...settings, mode: 'once' } : settings)) this.played = touch;
      else this.setScrolling(false);
    }
  }

  private setScrolling(on: boolean): void {
    if (this.scrolling === on) return;
    this.scrolling = on;
    this.element.classList.toggle('lc-truncate--scrolling', on);
  }
}
