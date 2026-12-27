import { Directive, TemplateRef, inject } from '@angular/core';
import type { LcCalendarEvent } from './types';

export interface LcCalendarEventContext {
  // `any` : le gabarit lit `data`, dont seul l'hôte connaît le type, qu'une directive sans entrée ne peut pas inférer.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly $implicit: LcCalendarEvent<any>;
  /** Seul `bar` est donné au mois. */
  readonly place: 'bar' | 'block';
  readonly continuesBefore: boolean;
  readonly continuesAfter: boolean;
}

/** Dessin d'un événement ; le composant garde le bouton, son nom et son focus : rien d'interactif dans le gabarit. */
@Directive({ selector: 'ng-template[lcCalendarEvent]' })
export class LcCalendarEventDirective {
  readonly template = inject<TemplateRef<LcCalendarEventContext>>(TemplateRef);

  static ngTemplateContextGuard(_: LcCalendarEventDirective, context: unknown): context is LcCalendarEventContext {
    return true;
  }
}
