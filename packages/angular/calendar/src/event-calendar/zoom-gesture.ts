// Lecture des gestes de zoom à la molette et au pavé tactile (deux doigts sur l'écran : `lcWatchPinch`, point d'entrée principal). Sans Angular ; le composant décide de ce qu'ils changent.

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
