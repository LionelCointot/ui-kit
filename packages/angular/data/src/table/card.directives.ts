import { Directive, TemplateRef, inject } from '@angular/core';
import { LcCellDirective } from './cell.directive';

export interface LcCardContext<T> {
  readonly $implicit: T;
}

/** Titre d'une carte de `lc-table` avec `cards` : `<ng-template lcCardTitle let-row>…</ng-template>`. Attendu avec `cards`. */
@Directive({ selector: 'ng-template[lcCardTitle]' })
export class LcCardTitleDirective<T = unknown> {
  readonly template = inject<TemplateRef<LcCardContext<T>>>(TemplateRef);
}

/** Résumé facultatif d'une carte de `lc-table`, affiché sous le titre quand la carte est repliée. */
@Directive({ selector: 'ng-template[lcCardSummary]' })
export class LcCardSummaryDirective<T = unknown> {
  readonly template = inject<TemplateRef<LcCardContext<T>>>(TemplateRef);
}

/** Désigne la colonne d'action (une seule) : `<ng-template lcCell="remove" lcCardAction let-row>…</ng-template>`. À poser sur un gabarit `lcCell`, dont `lc-table` lit l'identifiant de colonne. */
@Directive({ selector: 'ng-template[lcCell][lcCardAction]' })
export class LcCardActionDirective<T = unknown> {
  readonly cell = inject<LcCellDirective<T>>(LcCellDirective, { self: true });
}
