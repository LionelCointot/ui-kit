// Lecture d'un pincement, sans Angular : le calendrier et la visionneuse d'images décident de ce qu'il change.

/** Deux doigts posés : leur milieu à l'écran, et l'instant du point. @internal Réservé aux points d'entrée du kit. */
export interface LcPinch {
  readonly x: number;
  readonly y: number;
  readonly time: number;
}

/** Ce qu'un pincement fait ; `change` : logarithme du rapport des écarts depuis le point d'avant. @internal Réservé aux points d'entrée du kit. */
export interface LcPinchHandler {
  start(pinch: LcPinch): void;
  move(pinch: LcPinch, change: number): void;
  end(time: number): void;
  /** Un seul doigt vient de se poser, ou le dernier de se lever. Vrai : ce toucher est pour le zoom, rien dessous ne le reçoit. */
  touch(down: boolean): boolean;
}

/** Événement de Safari, hors norme. */
type GestureEvent = MouseEvent & { readonly scale: number };

/** Deux doigts collés : leur écart ne dit plus rien. */
const CLOSEST = 40;

/**
 * Lit un pincement sur `element`, à chaque déplacement. Événements `touch` et non `pointer` : dès qu'un doigt fait défiler, le navigateur
 * annule les `pointer`, et eux seuls laissent retenir l'agrandissement de la page (`passive: false`, posé d'avance pour Safari).
 *
 * @internal Réservé aux points d'entrée du kit.
 */
export function lcWatchPinch(element: HTMLElement, handler: LcPinchHandler): () => void {
  /** Logarithme du dernier écart ; `null` : pas de pincement en cours. */
  let last: number | null = null;
  const read = (event: TouchEvent): { pinch: LcPinch; far: number } => {
    const [a, b] = [event.touches[0], event.touches[1]];
    const far = Math.log(Math.max(CLOSEST, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)));
    // L'heure du point, jamais après maintenant : certains navigateurs la donnent dans une autre échelle.
    const time = Math.min(event.timeStamp || Infinity, performance.now());
    return { far, pinch: { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, time } };
  };
  const down = (event: TouchEvent): void => {
    if (event.touches.length === 1) {
      if (handler.touch(true) && event.cancelable) event.preventDefault();
      return;
    }
    if (event.touches.length !== 2) return;
    if (event.cancelable) event.preventDefault();
    const { pinch, far } = read(event);
    last = far;
    handler.start(pinch);
  };
  const move = (event: TouchEvent): void => {
    if (event.touches.length !== 2 || last === null) return;
    if (event.cancelable) event.preventDefault();
    const { pinch, far } = read(event);
    handler.move(pinch, far - last);
    last = far;
  };
  const up = (event: TouchEvent): void => {
    if (last !== null && event.touches.length < 2) {
      last = null;
      handler.end(performance.now());
    } else if (last !== null && event.touches.length === 2) last = read(event).far; // un troisième doigt repart : l'écart est celui des deux autres
    else if (last === null && !event.touches.length) handler.touch(false);
  };
  const listeners = new AbortController();
  const options = { passive: false, signal: listeners.signal };
  element.addEventListener('touchstart', down, options);
  element.addEventListener('touchmove', move, options);
  element.addEventListener('touchend', up, options);
  element.addEventListener('touchcancel', up, options);
  // Safari envoie le pincement d'un pavé tactile autrement, et double celui des doigts : retenu pour que la page ne s'agrandisse pas.
  let scale = 1;
  const pad = (act: (pinch: LcPinch, event: GestureEvent) => void) => (event: Event) => {
    event.preventDefault();
    const gesture = event as GestureEvent;
    if (last === null) act({ x: gesture.clientX, y: gesture.clientY, time: performance.now() }, gesture);
  };
  let padding = false;
  element.addEventListener('gesturestart', pad((pinch) => {
    scale = 1;
    padding = true;
    handler.start(pinch);
  }), options);
  element.addEventListener('gesturechange', pad((pinch, event) => {
    if (padding) handler.move(pinch, Math.log(event.scale / scale));
    scale = event.scale;
  }), options);
  element.addEventListener('gestureend', pad(() => {
    if (padding) handler.end(performance.now());
    padding = false;
  }), options);
  return () => listeners.abort();
}
