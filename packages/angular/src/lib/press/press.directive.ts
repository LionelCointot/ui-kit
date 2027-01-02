import { Directive, input } from '@angular/core';

/** `card` : la surface s'enfonce ; `row` : la ligne se teinte, sans se creuser. */
export type LcPress = 'card' | 'row';

/**
 * Réponse à l'appui d'une carte ou d'une ligne écrite par l'application (styles : feuille globale `ui-angular.css`).
 * À poser sur le lien ou le bouton, ou sur la boîte qui contient le lien étiré : un bouton à l'intérieur ne la fait pas réagir, désactivé ne réagit pas.
 * Une carte-bouton `aria-expanded="true"` ou `aria-pressed="true"` reste enfoncée.
 */
@Directive({
  selector: '[lcPress]',
  host: {
    class: 'lc-press',
    '[class.lc-press--card]': "lcPress() !== 'row'",
    '[class.lc-press--row]': "lcPress() === 'row'",
  },
})
export class LcPressDirective {
  /** Sans valeur : `card`. */
  readonly lcPress = input<LcPress | ''>('');
}
