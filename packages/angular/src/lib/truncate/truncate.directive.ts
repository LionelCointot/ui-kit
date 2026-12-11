import { DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';
import { lcPrefersReducedMotion } from '../motion/runtime/reduced-motion';
import { LcTextScroller, lcReadTextScrollTrigger, type LcTextScrollSettings, type LcTextScrollTrigger } from '../motion/runtime/text-scroll';

/** Réglages d'un texte coupé : ceux du défilement, plus ce qui le démarre (`hover` : survol et focus ; `visible` : visible à l'écran, sans pointeur). */
export interface LcTruncateSettings extends LcTextScrollSettings {
  readonly trigger?: LcTextScrollTrigger;
}

/**
 * Texte sur une seule ligne, tronqué par « … » ; au survol et au focus clavier (si l'élément est focalisable), il défile
 * à vitesse constante jusqu'à la fin puis revient, selon son mode (`loop` par défaut : en boucle tant que le pointeur reste ;
 * un clic l'arrête, un autre le relance). Le défilement ne se déclenche pas au toucher : l'élément doit alors afficher son texte entier
 * ailleurs (ligne de détail, élément sélectionné, passage à la ligne).
 * Réglages : jetons `truncate.mode|speed|pause|trigger` du thème, ou l'objet de l'élément : `[lcTruncate]="{ mode: 'once' }"` ; une entrée absente prend le thème.
 * Avec `trigger: 'visible'`, il défile sans pointeur ni focus tant qu'il est visible à l'écran (IntersectionObserver ; absent, comme `hover`).
 * Rien ne bouge s'il ne déborde pas. Avec `prefers-reduced-motion: reduce`, pas de défilement :
 * `title` donne le texte entier, seulement s'il déborde. Styles : feuille globale `ui-angular.css`.
 */
@Directive({
  selector: '[lcTruncate]',
  host: {
    class: 'lc-truncate',
    '(mouseenter)': 'setHovered(true)',
    '(mouseleave)': 'setHovered(false)',
    '(focusin)': 'setFocused(true)',
    '(focusout)': 'setFocused(false)',
    '(click)': 'toggle()',
  },
})
export class LcTruncateDirective {
  readonly lcTruncate = input<LcTruncateSettings | ''>('');
  private readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private hovered = false;
  private focused = false;
  /** Visible à l'écran ; ne compte que pour `trigger: 'visible'`. */
  private visible = false;
  private ownsTitle = false;
  private ownedTitle = '';
  /** Arrêté par un clic (mode `loop`) : le défilement reste arrêté jusqu'au prochain clic ou à la sortie du pointeur. */
  private paused = false;
  private readonly scroller = new LcTextScroller(this.element, 'textIndent', (px) => `${-px}px`, 'truncate', () => this.element.classList.remove('lc-truncate--scrolling'));

  constructor() {
    const destroyRef = inject(DestroyRef);
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => this.sync());
    resize?.observe(this.element);
    const intersection = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => this.setVisible(entries.at(-1)!.isIntersecting));
    intersection?.observe(this.element);
    const mutation = new MutationObserver(() => this.sync());
    mutation.observe(this.element, { childList: true, characterData: true, subtree: true });
    destroyRef.onDestroy(() => {
      this.scroller.stop();
      resize?.disconnect();
      intersection?.disconnect();
      mutation.disconnect();
    });
  }

  protected setHovered(hovered: boolean): void {
    this.hovered = hovered;
    if (!hovered && this.trigger() === 'hover') this.paused = false;
    this.sync();
  }

  private setVisible(visible: boolean): void {
    this.visible = visible;
    const byVisibility = this.trigger() === 'visible';
    // Devenir visible ne démarre rien hors `visible` ; sortir de l'écran met toujours à jour (le jeton a pu changer en route).
    if (visible && !byVisibility) return;
    if (!visible && byVisibility) this.paused = false;
    this.sync();
  }

  private trigger(): LcTextScrollTrigger {
    const settings = this.lcTruncate();
    return lcReadTextScrollTrigger(this.element, 'truncate', settings === '' ? undefined : settings.trigger);
  }

  protected setFocused(focused: boolean): void {
    this.focused = focused;
    this.sync();
  }

  /** Un clic arrête le défilement en boucle, un autre le relance (les autres modes ne s'arrêtent pas : ils finissent seuls). */
  protected toggle(): void {
    if (!this.scroller.running && !this.paused) return;
    if (this.scroller.mode !== 'loop') return;
    this.paused = !this.paused;
    this.sync();
  }

  /** Mesure le débordement et aligne `title` et classe, relance le défilement. Le mouvement réduit est relu à chaque appel. */
  private sync(): void {
    const el = this.element;
    // Un text-indent négatif fausse scrollWidth : on mesure à l'arrêt, puis on reprend le défilement si besoin.
    this.scroller.stop();
    el.classList.remove('lc-truncate--scrolling');
    const overflow = el.scrollWidth - el.clientWidth;
    const reduced = lcPrefersReducedMotion();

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

    if ((this.hovered || this.focused || (this.visible && this.trigger() === 'visible')) && !this.paused && !reduced && overflow > 0) {
      el.classList.add('lc-truncate--scrolling');
      if (!this.scroller.start(overflow, this.lcTruncate() || {})) el.classList.remove('lc-truncate--scrolling');
    }
  }
}
