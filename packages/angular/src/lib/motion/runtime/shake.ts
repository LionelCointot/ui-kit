const active = new WeakMap<HTMLElement, () => void>();

const isShake = (animation: Animation) => (animation as CSSAnimation).animationName === 'lc-shake';

/** Secousse commune (classe `lc-shake`) : rejouée si elle tourne déjà, classe retirée à la fin ; sans animation (mouvement réduit) la classe est retirée à l'image suivante. */
export function lcShake(element: HTMLElement): void {
  active.get(element)?.(); // détache la secousse précédente
  const stop = () => {
    active.delete(element);
    element.classList.remove('lc-shake');
    element.removeEventListener('animationend', onEnd);
    element.removeEventListener('animationcancel', onEnd);
  };
  // Les animations des descendants remontent jusqu'ici, et l'annulation de la secousse précédente (rejeu) arrive après la pose de la nouvelle classe :
  // la fin ne compte que pour l'élément, et si plus aucune secousse n'est en cours sur lui.
  const onEnd = (event: Event) => {
    if (event.target === element && !element.getAnimations?.().some(isShake)) stop();
  };
  void element.offsetWidth; // reflow : relance l'animation
  element.classList.add('lc-shake');
  active.set(element, stop);
  element.addEventListener('animationend', onEnd);
  element.addEventListener('animationcancel', onEnd);
  requestAnimationFrame(() => {
    // La secousse n'a pas démarré (mouvement réduit) : pas d'événement de fin à attendre. Seule la secousse compte, pas les autres animations de l'élément.
    // Sans `getAnimations` (jsdom) on ne sait pas : la classe reste jusqu'à l'événement de fin.
    const started = element.getAnimations?.().some(isShake);
    if (started === false && active.get(element) === stop) stop();
  });
}
