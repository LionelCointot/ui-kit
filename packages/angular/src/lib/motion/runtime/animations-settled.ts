/** Fin de toutes les animations CSS (`animationName`) et transitions CSS (`transitionProperty`) de `root` et de ses descendants dont le nom figure dans `names` ; tout de suite si aucune ne joue ou sans `getAnimations`. */
export function lcAnimationsSettled(root: Element, names: readonly string[]): Promise<unknown> {
  const waiting = (root.getAnimations?.({ subtree: true }) ?? []).filter((animation) =>
    animation instanceof CSSAnimation ? names.includes(animation.animationName) : animation instanceof CSSTransition && names.includes(animation.transitionProperty));
  return Promise.allSettled(waiting.map((animation) => animation.finished));
}
