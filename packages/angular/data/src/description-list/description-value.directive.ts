import { Directive, TemplateRef, inject, input } from '@angular/core';
import type { LcDescriptionItem } from './description-list.component';

export interface LcDescriptionValueContext {
  /** L'élément de la ligne. */
  readonly $implicit: LcDescriptionItem;
}

/**
 * Modèle de valeur : `<ng-template lcDescriptionValue="adresse" let-item>…</ng-template>` dans `lc-description-list`, pour l'élément dont l'`id` est `adresse`.
 * Le dernier modèle de même valeur gagne ; un `id` sans modèle (ou sans élément) garde la valeur par défaut, sans avertissement.
 * Le composant n'enveloppe pas le contenu dans `lcTruncate` : l'application pose `lcTruncate` sur son texte, une pastille ou un lien voisin garde sa taille (`flex: none`).
 */
@Directive({ selector: 'ng-template[lcDescriptionValue]' })
export class LcDescriptionValueDirective {
  readonly lcDescriptionValue = input.required<string>();
  readonly template = inject<TemplateRef<LcDescriptionValueContext>>(TemplateRef);
}
