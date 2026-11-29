import { Directive, ElementRef, type Signal, computed, inject, InjectionToken } from '@angular/core';
import type { LcCardView } from './card-stack.logic';

/** Ce que `lc-card-stack` offre à ses cartes. @internal */
export interface LcCardStackHost {
  readonly cards: Signal<readonly LcCardStackItemDirective[]>;
  /** Un état par carte, ou null quand la pile est à plat. */
  readonly views: Signal<readonly (LcCardView & { readonly css: string; readonly inert: boolean; readonly z: number })[] | null>;
}

/** @internal */
export const LC_CARD_STACK = new InjectionToken<LcCardStackHost>('LC_CARD_STACK');

/**
 * Marque une carte de `lc-card-stack` (un lien, une `lc-kpi-card`…). La pile règle seule son `transform`, son `opacity` et son `inert` :
 * une carte de pile ne porte pas `lcReveal` (ADR 0011).
 */
@Directive({
  selector: '[lcCardStackItem]',
  host: {
    class: 'lc-card-stack__item',
    '[style.transform]': 'view()?.css ?? null',
    '[style.opacity]': 'view()?.opacity ?? null',
    '[style.z-index]': 'view()?.z ?? null',
    '[attr.inert]': "view()?.inert ? '' : null",
  },
})
export class LcCardStackItemDirective {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly stack = inject(LC_CARD_STACK, { optional: true });

  protected readonly view = computed(() => {
    const views = this.stack?.views();
    const index = this.stack?.cards().indexOf(this) ?? -1;
    return views && index >= 0 ? (views[index] ?? null) : null;
  });
}
