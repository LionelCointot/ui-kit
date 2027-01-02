import { type AnimationCallbackEvent, Directive, ElementRef, afterNextRender, inject, input } from '@angular/core';
import { lcFoldAway, lcUnfoldPlay } from '../runtime/unfold';

/** `field` : un champ, une ligne, un message (150 ms) ; `group` : une liste ou un bloc qu'un bouton déplie (250 ms) ; `null` : sans mouvement. */
export type LcUnfold = 'field' | 'group';

/**
 * Ce qui apparaît et pousse la page (`@if`, `@for`) ouvre sa place, au lieu de tout décaler d'un coup ; quand il part, sa place se referme.
 * Pour un contenu toujours présent, replié derrière un titre : `lc-disclosure`. Pour ce qui apparaît sans pousser le reste : `lcReveal`. Jamais les deux sur le même élément.
 * D'un contenu à l'autre au même endroit, le poser sur l'élément qui reste : l'échange est alors immédiat.
 * L'écart (`gap`) est compris si le conteneur est une colonne `flex` (`lc-stack`, `.lc-field-stack`) ; dans une grille, il est pris d'un coup.
 *
 * @example
 * @if (open()) { <ul lcUnfold="group">…</ul> }
 */
@Directive({ selector: '[lcUnfold]', host: { '(animate.leave)': 'leave($event)' } })
export class LcUnfoldDirective {
  /** Sans valeur : `field`. */
  readonly lcUnfold = input<LcUnfold | '' | null>('');

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      const kind = this.lcUnfold();
      if (kind !== null) lcUnfoldPlay(element, kind === 'group' ? 'normal' : 'fast');
    });
  }

  protected leave(event: AnimationCallbackEvent): void {
    if (this.lcUnfold() === null) event.animationComplete();
    else lcFoldAway(event);
  }
}
