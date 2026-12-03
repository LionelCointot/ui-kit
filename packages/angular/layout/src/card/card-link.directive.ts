import { Directive, ElementRef, afterNextRender, inject, isDevMode } from '@angular/core';

/**
 * Ancre qui rend toute la carte `lc-card` cliquable (avec `routerLink` ou `href`, le kit ne dépend pas du routeur).
 * Projetée dans la carte ; la zone cliquable est l'ancre elle-même, posée sur la carte (feuille globale `ui-angular.css`).
 * Son nom accessible est son texte ou son `aria-label`, écrits par l'application.
 */
@Directive({
  selector: 'a[lcCardLink]',
  host: { class: 'lc-card-link' },
})
export class LcCardLinkDirective {
  constructor() {
    const anchor = inject<ElementRef<HTMLAnchorElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      const named = anchor.textContent?.trim() || anchor.getAttribute('aria-label')?.trim();
      if (isDevMode() && !named) {
        console.warn('[lcCardLink] Ancre sans nom accessible : écrire un texte ou un aria-label.', anchor);
      }
    });
  }
}
