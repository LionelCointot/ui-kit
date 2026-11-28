/** Éléments sortants (animation de sortie en cours) : jamais pris pour voisin. */
const LEAVING = '[data-leaving], .lc-leave';

/**
 * Cible du focus après le retrait d'un élément : le bouton de l'élément suivant (sa place dans la liste), à défaut du précédent ;
 * `undefined` si la liste est vide. Les éléments sortants (`[data-leaving]`, `.lc-leave`) et la ligne retirée elle-même sont ignorés.
 */
export function neighbourAfterRemoval(removedRow: Element | null, index: number, buttons: readonly HTMLElement[]): HTMLElement | undefined {
  const live = buttons.filter((button) => !button.closest(LEAVING) && !removedRow?.contains(button));
  return live[Math.min(index, live.length - 1)];
}
