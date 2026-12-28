import { Injectable, signal, type TemplateRef } from '@angular/core';

/** Un emplacement du shell rempli par un gabarit de la page affichée (barre ou volet latéral), avec la même désinscription prudente. */
class PageSlot {
  readonly template = signal<TemplateRef<unknown> | null>(null);
  /** Conteneur de l'emplacement dans le shell (posé par lui). */
  host: HTMLElement | null = null;

  register(template: TemplateRef<unknown>): void {
    this.template.set(template);
    this.host?.removeAttribute('inert');
    this.host?.removeAttribute('aria-hidden');
  }

  /**
   * La page suivante peut s'être inscrite avant la destruction de la précédente : on ne retire que son propre gabarit.
   * Le shell ne retire le gabarit qu'à son prochain rendu, une image après la page suivante : le conteneur est donc rendu inerte, masqué et `aria-hidden` tout de suite,
   * pour qu'il n'y ait jamais deux `h1` (ou deux volets) exposés à la fois.
   */
  unregister(template: TemplateRef<unknown>): void {
    if (this.template() !== template) return;
    this.template.set(null);
    this.host?.setAttribute('inert', '');
    this.host?.setAttribute('aria-hidden', 'true');
  }
}

/** Gabarits de la page affichée, lus par `lc-app-shell` : barre (`lcPageHeader`) et volet latéral (`lcPageAside`). Interne au kit : les pages passent par les directives. */
@Injectable({ providedIn: 'root' })
export class LcPageHeaderRegistry extends PageSlot {
  readonly aside = new PageSlot();
  /** Nom accessible du volet latéral (`lcPageAside="…"`). */
  readonly asideLabel = signal('');
  /** Volet en `mode="overlay"` : reste vrai après la fermeture, le temps de la sortie. */
  readonly asideOverlay = signal(false);
}
