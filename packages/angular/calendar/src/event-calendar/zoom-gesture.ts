// Lecture des gestes de zoom : molette, pavé tactile, deux doigts. Sans Angular ; le composant décide de ce qu'ils changent.

/** Entrer d'un niveau, en ressortir, ou passer à la période d'avant ou d'après. */
export type WheelMove = 'in' | 'out' | 'before' | 'after';

/** Sans événement depuis ce temps (ms), le geste est fini : l'inertie d'un pavé tactile en envoie sans arrêt. */
const QUIET = 150;
/** Deux crans de souris ne se suivent jamais de si près. */
const NOTCH_GAP = 30;
/** Chemin d'un doigt sur le pavé avant d'agir ; un pincement envoie des pas bien plus petits. */
const FAR = 40;
const PINCH_FAR = 10;
/** Écart des deux doigts, rapporté à celui du départ, qui change de niveau. */
export const PINCH_SPREAD = 1.25;

/**
 * Un cran de souris, un changement ; un geste entier du pavé, inertie comprise, un seul. Ce que fait un geste se décide à son début :
 * sans rien à faire (`can`), il reste au navigateur jusqu'au bout.
 */
export class WheelGesture {
  private last = -Infinity;
  private pinch = false;
  private x = 0;
  private y = 0;
  private state: 'page' | 'open' | 'done' = 'page';

  read(event: WheelEvent, inside: boolean, can: (move: WheelMove) => boolean): WheelMove | undefined {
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
    const move = Math.abs(this.x) > Math.abs(this.y) ? (this.x > 0 ? 'after' : 'before') : this.y < 0 ? 'in' : 'out';
    // Un pincement ne revient jamais au navigateur, qui agrandirait la page.
    if (fresh && !this.pinch && !can(move)) this.state = 'page';
    if (this.state === 'page') return undefined;

    event.preventDefault();
    const far = Math.max(Math.abs(this.x), Math.abs(this.y)) >= (this.pinch ? PINCH_FAR : FAR);
    if (!can(move) || !(notch || (far && this.state === 'open'))) return undefined;
    this.state = 'done';
    return move;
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

/** Deux doigts posés : leur écart, rapporté à celui du départ, et leur milieu à l'écran. */
export interface Pinch {
  readonly spread: number;
  readonly x: number;
  readonly y: number;
}

/**
 * Lit un pincement sur `element`, rendu au relâchement. Événements `touch` et non `pointer` : dès qu'un doigt fait défiler, le navigateur
 * annule les `pointer`, et eux seuls laissent retenir l'agrandissement de la page (`passive: false`, posé d'avance pour Safari).
 */
export function watchPinch(element: HTMLElement, end: (pinch: Pinch) => void): () => void {
  let from = 0;
  let last: Pinch | undefined;
  const read = (event: TouchEvent): void => {
    if (event.touches.length !== 2) return;
    if (event.cancelable) event.preventDefault();
    const [a, b] = [event.touches[0], event.touches[1]];
    const far = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    if (event.type === 'touchstart' || !last) from = far;
    last = { spread: far / from, x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 };
  };
  const release = (event: TouchEvent): void => {
    const pinch = last;
    last = undefined;
    if (pinch && event.type === 'touchend') end(pinch);
  };
  const listeners = new AbortController();
  const options = { passive: false, signal: listeners.signal };
  element.addEventListener('touchstart', read, options);
  element.addEventListener('touchmove', read, options);
  element.addEventListener('touchend', release, options);
  element.addEventListener('touchcancel', release, options);
  // Safari envoie le pincement d'un pavé tactile autrement : retenu pour que la page ne s'agrandisse pas.
  element.addEventListener('gesturestart', (event) => event.preventDefault(), options);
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
