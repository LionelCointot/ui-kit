import { Injectable, signal, type TemplateRef } from '@angular/core';

/** Gabarit d'en-tête de la page affichée, lu par `lc-app-shell`. Interne au kit : les pages passent par `lcPageHeader`. */
@Injectable({ providedIn: 'root' })
export class LcPageHeaderRegistry {
  readonly template = signal<TemplateRef<unknown> | null>(null);
  /** Conteneur de l'en-tête dans le shell (posé par lui). */
  host: HTMLElement | null = null;

  register(template: TemplateRef<unknown>): void {
    this.template.set(template);
    this.host?.removeAttribute('inert');
    this.host?.removeAttribute('aria-hidden');
  }

  /**
   * La page suivante peut s'être inscrite avant la destruction de la précédente : on ne retire que son propre gabarit.
   * Le shell ne retire l'en-tête qu'à son prochain rendu, une image après la page suivante : le conteneur est donc rendu inerte, masqué et `aria-hidden` tout de suite,
   * pour qu'il n'y ait jamais deux `h1` exposés à la fois.
   */
  unregister(template: TemplateRef<unknown>): void {
    if (this.template() !== template) return;
    this.template.set(null);
    this.host?.setAttribute('inert', '');
    this.host?.setAttribute('aria-hidden', 'true');
  }
}
