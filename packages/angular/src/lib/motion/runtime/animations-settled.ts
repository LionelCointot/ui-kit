/** Fin de toutes les animations CSS (`animationName`) et transitions CSS (`transitionProperty`) de `root` et de ses descendants dont le nom figure dans `names` ; tout de suite si aucune ne joue ou sans `getAnimations`. */
export function lcAnimationsSettled(root: Element, names: readonly string[]): Promise<unknown> {
  const waiting = (root.getAnimations?.({ subtree: true }) ?? []).filter((animation) =>
    animation instanceof CSSAnimation ? names.includes(animation.animationName) : animation instanceof CSSTransition && names.includes(animation.transitionProperty));
  return Promise.allSettled(waiting.map((animation) => animation.finished));
}

/** Avance de `ms` les animations CSS `name` de `root` et de ses descendants : leur délai restant en est raccourci d'autant. @internal Réservé aux points d'entrée du kit. */
export function lcSkipDelay(root: Element, name: string, ms: number): void {
  for (const animation of root.getAnimations?.({ subtree: true }) ?? []) {
    if ((animation as CSSAnimation).animationName === name) animation.currentTime = Number(animation.currentTime ?? 0) + ms;
  }
}
