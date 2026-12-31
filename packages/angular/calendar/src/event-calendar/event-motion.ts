import { lcAnimate, lcPrefersReducedMotion } from '@lionelcointot/ui-angular';

/**
 * Un événement qu'on déplace : son double se soulève, suit la main, puis se pose à sa place, ou y revient en glissant si le dépôt est refusé.
 * Un événement déplacé, retiré ou ajouté par l'application : il glisse, s'efface ou revient sur place. `transform` et `opacity` seulement.
 */

const LIFTED = 'scale(var(--lc-event-calendar-lift-scale))';
const SMALL = 'scale(var(--lc-event-calendar-removed-scale))';

/** Le double d'un événement, posé dans le calendrier par-dessus les vues. */
interface Double {
  readonly box: HTMLElement;
  /** Porte l'échelle : `box` ne fait que se déplacer. */
  readonly inner: HTMLElement;
  readonly shade: HTMLElement;
  readonly copy: HTMLElement;
  readonly rect: DOMRect;
  /** Place du calendrier à ce moment : la page a pu défiler depuis. */
  readonly frame: DOMRect;
  /** Ce qui joue pour le poser. */
  landing: Animation[];
}

/** Copie sans repère, sans focus et sans lecture : un décor. */
function decor(element: HTMLElement): HTMLElement {
  const copy = element.cloneNode(true) as HTMLElement;
  for (const name of ['data-event-id', 'aria-label', 'aria-current']) copy.removeAttribute(name);
  copy.setAttribute('aria-hidden', 'true');
  copy.setAttribute('inert', '');
  return copy;
}

export class EventMotion {
  private readonly doubles = new Map<string, Double>();

  constructor(private readonly host: HTMLElement) {}

  /** Sort le double de `element` là où il est à l'écran ; un double encore en route garde sa place. */
  take(id: string, element: HTMLElement): void {
    if (this.doubles.has(id)) return;
    const { ownerDocument: document } = this.host;
    const rect = element.getBoundingClientRect();
    const frame = this.host.getBoundingClientRect();
    const box = document.createElement('div');
    box.setAttribute('aria-hidden', 'true');
    Object.assign(box.style, {
      position: 'absolute', zIndex: '6',pointerEvents: 'none',
      top: `${rect.top - frame.top - this.host.clientTop}px`, left: `${rect.left - frame.left - this.host.clientLeft}px`, width: `${rect.width}px`, height: `${rect.height}px`,
    });
    // Une barre tient ses styles de la rangée qui la porte.
    const row = element.closest('.lc-event-calendar__events');
    const inner = row ? (row.cloneNode(false) as HTMLElement) : document.createElement('div');
    Object.assign(inner.style, { position: 'absolute', inset: '0' });
    const shade = document.createElement('div');
    Object.assign(shade.style, { position: 'absolute', inset: '0', opacity: '0', borderRadius: getComputedStyle(element).borderRadius, boxShadow: 'var(--lc-sys-shadow-3)' });
    const copy = decor(element);
    Object.assign(copy.style, { position: 'absolute', inset: '0', inlineSize: '100%', blockSize: '100%' });
    inner.append(shade, copy);
    box.append(inner);
    this.host.append(box);
    this.doubles.set(id, { box, inner, shade, copy, rect, frame, landing: [] });
  }

  /** L'événement est pris en main, sous le pointeur en `x`, `y`. */
  lift(id: string, element: HTMLElement, x: number, y: number): void {
    this.drop(id);
    this.take(id, element);
    const { inner, shade, rect } = this.doubles.get(id)!;
    Object.assign(inner.style, { transform: LIFTED, transformOrigin: `${x - rect.left}px ${y - rect.top}px` });
    shade.style.opacity = '1';
    lcAnimate(inner, [{ transform: 'none' }, { transform: LIFTED }], { duration: 'fast', easing: 'out' });
    lcAnimate(shade, [{ opacity: 0 }, { opacity: 1 }], { duration: 'fast', easing: 'out' });
  }

  follow(id: string, dx: number, dy: number): void {
    const double = this.doubles.get(id);
    if (double) double.box.style.transform = this.shift(double, dx, dy);
  }

  /** Décalage du double, compté dans la fenêtre depuis sa prise ; ce que la page a défilé depuis est rattrapé. */
  private shift({ frame }: Double, dx: number, dy: number): string {
    const { left, top } = this.host.getBoundingClientRect();
    return `translate(${dx + frame.left - left}px, ${dy + frame.top - top}px)`;
  }

  /** Les heures écrites suivent la place proposée. */
  write(id: string, element: HTMLElement | undefined): void {
    const double = this.doubles.get(id);
    if (double && element) double.copy.replaceChildren(...decor(element).childNodes);
  }

  /**
   * Le double rejoint l'événement, puis lui laisse la place ; il s'efface si l'événement n'est plus à l'écran. `elements` : ses boutons, un par semaine :
   * il va au plus proche de la main (`normal`, déposé) ou de son départ (`enter`, refusé ou déplacé par l'application).
   */
  land(id: string, elements: readonly HTMLElement[] = [], duration: 'normal' | 'enter'): void {
    const double = this.doubles.get(id);
    if (!double) return;
    const { box, inner, shade, rect, frame } = double;
    const host = this.host.getBoundingClientRect();
    const near = duration === 'normal' ? box.getBoundingClientRect() : { left: rect.left + host.left - frame.left, top: rect.top + host.top - frame.top };
    const away = (element: HTMLElement) => {
      const { left, top } = element.getBoundingClientRect();
      return Math.hypot(left - near.left, top - near.top);
    };
    const [element] = [...elements].sort((a, b) => away(a) - away(b));
    this.write(id, element);
    // Lus avant d'arrêter ce qui joue : un double déjà en route repart d'où il est.
    const [here, scale, shadow] = [getComputedStyle(box).transform, getComputedStyle(inner).transform, getComputedStyle(shade).opacity];
    double.landing.forEach((animation) => animation.cancel());
    box.style.transform = here;
    const to = element?.getBoundingClientRect();
    if (element && to?.width) {
      const landing = { duration, easing: 'stack', fill: 'forwards' } as const;
      double.landing = [
        lcAnimate(box, [{ transform: here }, { transform: this.shift(double, to.left - rect.left, to.top - rect.top) }], landing),
        lcAnimate(inner, [{ transform: scale }, { transform: 'none' }], landing),
        lcAnimate(shade, [{ opacity: shadow }, { opacity: 0 }], landing),
        // La vraie place reste vide jusqu'à l'arrivée du double.
        lcAnimate(element, [{ opacity: 0 }, { opacity: 0 }], { duration, easing: 'stack' }),
      ];
    } else double.landing = [lcAnimate(box, [{ opacity: 1 }, { opacity: 0 }], { duration: 'exit', easing: 'exit', fill: 'forwards' })];
    const { landing } = double;
    void Promise.allSettled(landing.map((animation) => animation.finished)).then(() => {
      if (double.landing === landing) this.drop(id);
    });
  }

  /** Retire le double sans attendre, ou tous. */
  drop(id?: string): void {
    for (const [key, { box, landing }] of this.doubles) {
      if (id !== undefined && key !== id) continue;
      landing.forEach((animation) => animation.cancel());
      box.remove();
      this.doubles.delete(key);
    }
  }
}

/** L'événement retiré s'efface à sa place. Relevé avant le rendu, joué par la fonction rendue. */
export function readRemoved(element: HTMLElement): () => void {
  const parent = element.parentElement;
  const copy = decor(element);
  return () => {
    if (!parent?.isConnected) return;
    parent.append(copy);
    const remove = () => copy.remove();
    lcAnimate(copy, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: SMALL }], { duration: 'exit', easing: 'exit', fill: 'forwards' }).finished.then(remove, remove);
  };
}

/** L'événement ajouté arrive ; `alone` : il est seul (rétabli, créé), il grandit un peu. Plusieurs à la fois viennent d'une lecture : un fondu. */
export function playAdded(element: HTMLElement, alone: boolean): void {
  if (alone) lcAnimate(element, [{ opacity: 0, transform: SMALL }, { opacity: 1, transform: 'none' }], { duration: 'enter', easing: 'pop' });
  else lcAnimate(element, [{ opacity: 0 }, { opacity: 1 }], { duration: 'exit', easing: 'standard' });
}

/** Mouvement réduit : rien ne suit la main ni ne glisse, l'événement saute de place en place. */
export const eventsTravel = (host: HTMLElement): boolean => typeof host.animate === 'function' && !lcPrefersReducedMotion();
