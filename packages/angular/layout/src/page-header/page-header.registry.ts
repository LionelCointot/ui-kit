import { Injectable, signal, type TemplateRef } from '@angular/core';

/** Gabarit d'en-tête de la page affichée, lu par `lc-app-shell`. Interne au kit : les pages passent par `lcPageHeader`. */
@Injectable({ providedIn: 'root' })
export class LcPageHeaderRegistry {
  readonly template = signal<TemplateRef<unknown> | null>(null);

  register(template: TemplateRef<unknown>): void {
    this.template.set(template);
  }

  /** La page suivante peut s'être inscrite avant la destruction de la précédente : on ne retire que son propre gabarit. */
  unregister(template: TemplateRef<unknown>): void {
    if (this.template() === template) this.template.set(null);
  }
}
