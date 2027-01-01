// Lecture des gestes de zoom : molette, pavé tactile, deux doigts. Sans Angular ; le composant décide de ce qu'ils changent.

/** Entrer d'un niveau, en ressortir, ou passer à la période d'avant ou d'après. */
export type WheelMove = 'in' | 'out' | 'before' | 'after';

/** Sans événement depuis ce temps (ms), le geste est fini : l'inertie d'un pavé tactile en envoie sans arrêt. */
export const QUIET = 150;
/** Deux crans de souris ne se suivent jamais de si près. */
const NOTCH_GAP = 30;
/** Chemin d'un doigt sur le pavé, de côté, avant de changer de période. */
const FAR = 40;
/** Chemin (px) qui dit dans quel sens va le geste. */
const TELLING = 4;
/** Ce que vaut un pixel de molette, et de pincement du pavé, en logarithme de l'écart des doigts. */
const PULL = 0.004;
const PINCH_PULL = 0.011;

/** Un cran (`notch`) ou un geste entier, de côté : un changement. Sinon, un morceau du geste à suivre : `pull`, positif pour entrer. */
export type WheelRead = { readonly move: WheelMove } | { readonly pull: number };

/**
 * Lit la molette et le pavé. Un cran de souris est un changement ; un geste du pavé est suivi, inertie comprise, jusqu'à son silence (`QUIET`).
 * Ce que fait un geste se décide à son début : sans rien à faire (`can`), il reste au navigateur jusqu'au bout.
 */
export class WheelGesture {
  private last = -Infinity;
  private pinch = false;
  private x = 0;
  private y = 0;
  private state: 'page' | 'open' | 'pulling' | 'done' = 'page';

  /** Le reste du geste est retenu sans effet : il est allé au bout. */
  finish(): void {
    this.state = 'done';
  }

  read(event: WheelEvent, inside: boolean, can: (move: WheelMove) => boolean): WheelRead | undefined {
    const gap = event.timeStamp - this.last;
    this.last = event.timeStamp;
    const notch = isNotch(event) && gap > NOTCH_GAP;
    const fresh = gap > QUIET || event.ctrlKey !== this.pinch;
    if (fresh) this.state = inside ? 'open' : 'page';
    if (fresh || notch) this.x = this.y = 0;
    this.pinch = event.ctrlKey;

    // Maj + molette : selon le système, le navigateur donne le défilement de côté ou laisse cela à la page.
    const sideways = event.shiftKey && !event.deltaX;
    this.x += sideways ? event.deltaY : event.deltaX;
    this.y += sideways ? 0 : event.deltaY;
    const aside = Math.abs(this.x) > Math.abs(this.y);
    const move = aside ? (this.x > 0 ? 'after' : 'before') : this.y < 0 ? 'in' : 'out';
    // Un pincement ne revient jamais au navigateur, qui agrandirait la page.
    if (fresh && !this.pinch && !can(move)) this.state = 'page';
    if (this.state === 'page') return undefined;

    event.preventDefault();
    const pull = -event.deltaY * (this.pinch ? PINCH_PULL : PULL);
    if (this.state === 'pulling') return { pull };
    if (notch && can(move)) {
      this.state = 'done';
      return { move };
    }
    if (this.state === 'done' || !can(move)) return undefined;
    if (!aside && Math.abs(this.y) >= (this.pinch ? 0 : TELLING)) {
      this.state = 'pulling';
      return { pull: -this.y * (this.pinch ? PINCH_PULL : PULL) };
    }
    if (!aside || Math.abs(this.x) < FAR) return undefined;
    this.state = 'done';
    return { move };
  }
}

/**
 * Une molette à crans compte en lignes, ou par multiples de 120, divisés par l'échelle de l'écran ; un pavé tactile donne trois fois son
 * déplacement (`wheelDelta`, hors norme mais présent partout). Un cran mal reconnu passe pour un geste court : il agit quand même.
 */
function isNotch(event: WheelEvent): boolean {
  if (event.deltaMode !== 0) return true;
  const { wheelDeltaX, wheelDeltaY } = event as WheelEvent & { readonly wheelDeltaX?: number; readonly wheelDeltaY?: number };
  const wheel = wheelDeltaY || wheelDeltaX;
  if (!wheel || wheel === -3 * (wheelDeltaY ? event.deltaY : event.deltaX)) return false;
  return [1, globalThis.devicePixelRatio || 1].some((scale) => {
    const notches = (wheel * scale) / 120;
    return Math.round(notches) !== 0 && Math.abs(notches - Math.round(notches)) < 0.02;
  });
}

/** Un élément entre le pointeur et la page peut encore défiler dans ce sens : le geste est pour lui. */
export function canScroll(target: Element, move: WheelMove): boolean {
  const sideways = move === 'before' || move === 'after';
  const back = move === 'in' || move === 'before';
  const root = target.ownerDocument.documentElement;
  for (let element: Element | null = target; element; element = element.parentElement) {
    if (element !== root && !/auto|scroll/.test(getComputedStyle(element)[sideways ? 'overflowX' : 'overflowY'])) continue;
    const position = sideways ? element.scrollLeft : element.scrollTop;
    const room = sideways ? element.scrollWidth - element.clientWidth : element.scrollHeight - element.clientHeight;
    if (back ? position > 0 : position < room - 1) return true;
  }
  return false;
}

/** Deux doigts posés : leur milieu à l'écran, et l'instant du point. */
export interface Pinch {
  readonly x: number;
  readonly y: number;
  readonly time: number;
}

/** Ce qu'un pincement fait ; `change` : logarithme du rapport des écarts depuis le point d'avant. */
export interface PinchHandler {
  start(pinch: Pinch): void;
  move(pinch: Pinch, change: number): void;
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
 */
export function watchPinch(element: HTMLElement, handler: PinchHandler): () => void {
  /** Logarithme du dernier écart ; `null` : pas de pincement en cours. */
  let last: number | null = null;
  const read = (event: TouchEvent): { pinch: Pinch; far: number } => {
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
  const pad = (act: (pinch: Pinch, event: GestureEvent) => void) => (event: Event) => {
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

/** L'élément sous ce point, ou le plus proche (entre deux cases, au-dessus d'une colonne). */
export function nearest(elements: Iterable<HTMLElement>, x: number, y: number): HTMLElement | undefined {
  let found: HTMLElement | undefined;
  let best = Infinity;
  for (const element of elements) {
    const box = element.getBoundingClientRect();
    const far = Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));
    if (far < best) [found, best] = [element, far];
  }
  return found;
}
