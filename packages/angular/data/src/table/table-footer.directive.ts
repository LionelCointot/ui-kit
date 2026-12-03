import { Directive, TemplateRef, inject } from '@angular/core';

/**
 * Pied libre de `lc-table` : `<ng-template lcTableFooter>…</ng-template>`, contenu écrit par l'application (un total, son écart, sa couleur).
 * Rendu sous la boîte qui défile du tableau, dans `div.lc-table__footer`, en tableau comme en cartes et dans tous les états (chargement et vide compris) ; sans gabarit, rien n'est rendu.
 * Il s'ajoute au pied par colonnes `footer` (en tableau seulement), qui reste dans le tableau et ne colle jamais.
 * Avec `stickyFooter`, le pied reste visible au bas de la zone qui défile de la page tant que le tableau est à l'écran. Limite : si un ancêtre de `lc-table` a un `overflow` autre que `visible`,
 * il colle au bas de cet ancêtre. Pour un contenu qui change, poser `role="status"` sur l'élément annoncé.
 */
@Directive({ selector: 'ng-template[lcTableFooter]' })
export class LcTableFooterDirective {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}
