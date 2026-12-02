/** Nombre d'animations en cours sur `element` (0 sans `getAnimations`). @internal Réservé aux points d'entrée du kit. */
export function lcAnimationCount(element: Element): number {
  return element.getAnimations?.().length ?? 0;
}

/** Annule les animations de `element` (sans effet sans `getAnimations`). @internal Réservé aux points d'entrée du kit. */
export function lcCancelAnimations(element: Element): void {
  element.getAnimations?.().forEach((animation) => animation.cancel());
}
