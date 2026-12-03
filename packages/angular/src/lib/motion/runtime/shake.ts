const active = new WeakMap<HTMLElement, () => void>();

/** Secousse commune (classe `lc-shake`) : rejouée si elle tourne déjà, classe retirée à la fin ; sans animation (mouvement réduit) la classe n'est pas gardée. */
export function lcShake(element: HTMLElement): void {
  active.get(element)?.(); // détache la secousse précédente : son animationcancel tardif ne doit pas retirer la nouvelle classe
  const stop = () => {
    active.delete(element);
    element.classList.remove('lc-shake');
    element.removeEventListener('animationend', onEnd);
    element.removeEventListener('animationcancel', onEnd);
  };
  // Les animations des descendants remontent jusqu'ici : seule celle de l'élément termine la secousse.
  const onEnd = (event: Event) => {
    if (event.target === element) stop();
  };
  void element.offsetWidth; // reflow : relance l'animation
  element.classList.add('lc-shake');
  // Aucune animation démarrée (mouvement réduit) : pas d'événement de fin à attendre. Les transitions en cours de l'élément ne comptent pas.
  const started = element.getAnimations?.().some((a) => typeof CSSTransition === 'undefined' || !(a instanceof CSSTransition));
  if (started === false) return stop();
  active.set(element, stop);
  element.addEventListener('animationend', onEnd);
  element.addEventListener('animationcancel', onEnd);
}
