import { lcAnimateBatch, lcAnimateGesture, lcPrefersReducedMotion } from '@lionelcointot/ui-angular';
import { STEPS, flightPath } from './zoom-follow';

/**
 * Le zoom d'une vue à l'autre : ce qui existe des deux côtés voyage (la case devient colonne, le numéro monte en tête, l'événement rejoint son heure),
 * le reste s'écarte du jour visé et s'efface, ou en revient. Le texte se déplace, il n'est jamais étiré : seuls des aplats le sont.
 * `transform` et `opacity` seulement ; tout se retire à la fin, la vue reprend ses propres styles.
 */

/** Une vue relevée à l'écran, avant ou après le rendu. */
interface Scene {
  /** Par date : la case ou la colonne, et sa part visible. */
  readonly days: ReadonlyMap<string, Place>;
  /** Numéros, noms des jours et événements : ce qui voyage sans être étiré. */
  readonly marks: ReadonlyMap<string, Place>;
  /** Semaines du mois : leurs cases s'écartent ensemble. */
  readonly weeks: readonly Place[];
  /** Ce qui reste sur place : marge des heures, heure actuelle, noms des mois. */
  readonly still: readonly HTMLElement[];
  readonly scroller: HTMLElement | undefined;
}

interface Place {
  readonly element: HTMLElement;
  readonly rect: DOMRect;
}

/** Une vue qui part, relevée avant que la suivante soit rendue. */
export interface Departure {
  /** L'élément que la suivante remplace. */
  readonly root: HTMLElement;
  readonly rect: DOMRect;
  readonly scene: Scene;
}

const BOX = 'data-lc-zoom-box';
const DAYS = '.lc-event-calendar__cell[data-date], .lc-event-calendar__column[data-date]';
const NUMBERS = ':is(.lc-event-calendar__cell, .lc-event-calendar__head, .lc-event-calendar__strip-day)[data-date] .lc-event-calendar__number';
const EVENTS = '.lc-event-calendar__event[data-event-id]:not(.lc-event-calendar__event--rest)';
const NAMES = [
  '.lc-event-calendar__weekdays > span > :first-child',
  '.lc-event-calendar__head-label > span:first-child',
  '.lc-event-calendar__strip-day > span:first-child',
];
const STILL = '.lc-event-calendar__times, .lc-event-calendar__now, .lc-event-calendar__month-name';
/** Ce qui est collé au-dessus des jours. */
const HEADS = '.lc-event-calendar__top, lc-calendar-week-strip, .lc-event-calendar__weekdays';
/** Écart de ce qui s'éloigne du jour visé ou en revient. */
const AWAY = 'var(--lc-sys-space-16)';

const overlap = (a: DOMRect, b: DOMRect): DOMRect => {
  const [left, top] = [Math.max(a.left, b.left), Math.max(a.top, b.top)];
  return new DOMRect(left, top, Math.max(0, Math.min(a.right, b.right) - left), Math.max(0, Math.min(a.bottom, b.bottom) - top));
};
const seen = (rect: DOMRect): boolean => rect.width > 0 && rect.height > 0;

/** Relève la vue de `period` : une seule lecture de positions, sans écriture. Une vue encore en mouvement est lue où elle est. */
function readScene(root: HTMLElement, period: string): Scene {
  const all = (selector: string) =>
    Array.from(root.querySelectorAll<HTMLElement>(selector)).filter((element) => (element.closest<HTMLElement>('[data-period]')?.dataset['period'] ?? period) === period);
  const scroller = all('.lc-event-calendar__hours, .lc-event-calendar__months')[0];
  const top = scroller?.querySelector('.lc-event-calendar__top');
  let clip = (scroller ?? root).getBoundingClientRect();
  // Les en-têtes collés cachent le haut des colonnes.
  const cover = top?.getBoundingClientRect().height ?? 0;
  const under = new DOMRect(clip.left, clip.top + cover, clip.width, clip.height - cover);
  /** L'aplat qui voyage encore, s'il y en a un, sinon l'élément. */
  const shown = (element: HTMLElement, box: Element | null | undefined) => (box?.hasAttribute(BOX) ? box : element).getBoundingClientRect();
  const days = new Map<string, Place>();
  for (const element of all(DAYS)) {
    const rect = overlap(shown(element, element.firstElementChild), under);
    if (seen(rect)) days.set(element.dataset['date']!, { element, rect });
  }
  const marks = new Map<string, Place>();
  const add = (key: string, element: HTMLElement, rect = element.getBoundingClientRect()) => {
    if (seen(overlap(rect, root.getBoundingClientRect())) && !marks.has(key)) marks.set(key, { element, rect });
  };
  for (const element of all(NUMBERS)) add(`number:${element.closest<HTMLElement>('[data-date]')!.dataset['date']}`, element);
  for (const selector of NAMES) all(selector).forEach((element, index) => add(`name:${index}`, element));
  clip = under;
  for (const element of all(EVENTS)) {
    const rect = shown(element, element.previousElementSibling);
    // Dans la grille, un événement défilé hors de l'écran ne voyage pas ; ceux de la bande sont dans ce qui est collé.
    if (element.matches('.lc-event-calendar__block') && !seen(overlap(rect, clip))) continue;
    add(`event:${element.closest<HTMLElement>('[data-date]')!.dataset['date']}:${element.dataset['eventId']}`, element, rect);
  }
  const weeks = all('.lc-event-calendar__week').map((element) => ({ element, rect: element.getBoundingClientRect() })).filter(({ rect }) => seen(overlap(rect, clip)));
  return { days, marks, weeks, still: all(STILL), scroller };
}

export function readDeparture(root: HTMLElement, period: string): Departure {
  return { root, rect: root.getBoundingClientRect(), scene: readScene(root, period) };
}

/** Une étape du trajet que le geste tient : arrêtée, sur sa part du chemin. */
function hold(element: Element, frames: Keyframe[], [start, end]: readonly [number, number]): Animation {
  const placed = frames.map((frame, index) => ({ ...frame, offset: start + (end - start) * (frame.offset ?? index / (frames.length - 1)) }));
  const [first, last] = [placed[0], placed[placed.length - 1]];
  const animation = lcAnimateGesture(element, [...(start > 0 ? [{ ...first, offset: 0 }] : []), ...placed, ...(end < 1 ? [{ ...last, offset: 1 }] : [])], WHOLE);
  animation.pause();
  return animation;
}

/** Un zoom en cours. */
export interface ViewZoom {
  /** Finie : plus rien de la vue qui part n'est à l'écran. */
  readonly left: Promise<unknown>;
  /** Tout s'arrête et se retire, la vue est à sa place finale. */
  stop(): void;
  /** Tenu par un geste : l'image de cet instant du trajet, de 0 à 1. */
  seek(progress: number): void;
  /** Lâché : de `from` à un bout du trajet, à la vitesse du geste (par seconde). Tenue à l'arrivée. */
  release(from: number, speed: number, to: number): Promise<unknown>;
}

/** Durée fictive d'un trajet tenu : le geste y choisit l'instant. */
const WHOLE = 1000;
/** Part du trajet que prend chaque mouvement quand un geste le tient ; joué seul, chacun a sa durée. */
const SPANS = { leave: [0, 0.45], arrive: [0, 1], appear: [0.55, 1] } as const;

/**
 * Joue le passage de `from` à la vue `root` de `period`, autour du jour `date`. À appeler une fois la nouvelle vue rendue et mesurée.
 * `held` : un geste tient le trajet, rien ne joue avant `release`.
 */
export function playZoom(from: Departure, root: HTMLElement, period: string, date: string, held = false): ViewZoom {
  const running: Animation[] = [];
  const leaving: Animation[] = [];
  const undo: (() => void)[] = [];
  const animate = lcAnimateBatch(root);
  const timings = { leave: { duration: 'exit', easing: 'standard', fill: 'forwards' }, arrive: { duration: 'enter', easing: 'stack' }, appear: { duration: 'normal', easing: 'standard' } } as const;
  const play = (element: Element, frames: Keyframe[], kind: keyof typeof timings): void => {
    const animation = held ? hold(element, frames, SPANS[kind]) : animate(element, frames, timings[kind]);
    running.push(animation);
    if (kind === 'leave') leaving.push(animation);
  };
  const set = (element: HTMLElement, styles: Record<string, string>): void => {
    for (const [name, value] of Object.entries(styles)) {
      const before = element.style.getPropertyValue(name);
      element.style.setProperty(name, value);
      undo.push(() => element.style.setProperty(name, before));
    }
  };
  let over = false;
  const stop = (): void => {
    if (over) return;
    over = true;
    for (const animation of running) animation.cancel();
    for (const restore of undo.reverse()) restore();
  };

  if (lcPrefersReducedMotion()) {
    play(root, [{ opacity: 0 }, { opacity: 1 }], 'appear');
    play(from.root, [{ opacity: 1 }, { opacity: 0 }], 'leave');
  } else travel();
  const settled = (animations: readonly Animation[]) => Promise.allSettled(animations.map((animation) => animation.finished));
  if (!held) {
    void settled(running).then(stop);
    return { left: settled(leaving), stop, seek: () => undefined, release: () => Promise.resolve() };
  }
  let leave!: () => void;
  const left = new Promise<void>((resolve) => (leave = resolve));
  return {
    left,
    stop: () => {
      stop();
      leave();
    },
    seek: (progress) => {
      for (const animation of running) animation.currentTime = progress * WHOLE;
    },
    release: (start, speed, to) => {
      const total = STEPS[STEPS.length - 1];
      // Le ressort est dans la courbe : les mêmes étapes, parcourues à son rythme, par le compositeur.
      const easing = `linear(${flightPath(start, speed, to).map((at, index) => `${at.toFixed(4)} ${((STEPS[index] / total) * 100).toFixed(2)}%`).join(', ')})`;
      for (const animation of running) {
        animation.effect!.updateTiming({ duration: total * 1000, easing });
        animation.currentTime = 0;
        animation.play();
      }
      return settled(running).then(() => {
        if (to !== 1) return;
        stop();
        leave();
      });
    },
  };

  function travel(): void {
    const { scene } = from;
    const to = readScene(root, period);
    const aim = (scene.days.get(date) ?? to.days.get(date))?.rect ?? from.rect;
    const side = (rect: DOMRect, axis: 'x' | 'y') =>
      axis === 'x' ? Math.sign(Math.round(rect.left + rect.width / 2 - aim.left - aim.width / 2)) : Math.sign(Math.round(rect.top + rect.height / 2 - aim.top - aim.height / 2));
    const away = (rect: DOMRect, axis: 'x' | 'y') => (axis === 'x' ? `calc(${side(rect, axis)} * ${AWAY}) 0` : `0 calc(${side(rect, axis)} * ${AWAY})`);
    const leave = (element: Element, translate = '0 0') => play(element, [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate }], 'leave');
    const arrive = (element: Element, translate?: string) =>
      translate ? play(element, [{ opacity: 0, translate }, { opacity: 1, translate: '0 0' }], 'arrive') : play(element, [{ opacity: 0 }, { opacity: 1 }], 'appear');

    // Couleurs et places se lisent toutes avant la première écriture.
    const boxes = [...to.days, ...to.marks]
      .filter(([key]) => !key.startsWith('n'))
      .flatMap(([key, { element, rect }]) => {
        const start = (key.startsWith('event:') ? scene.marks : scene.days).get(key)?.rect;
        if (!start) return [];
        const { backgroundColor, boxShadow, borderRadius, zIndex } = getComputedStyle(element);
        const event = key.startsWith('event:');
        const holder = event ? element.offsetParent! : element;
        const from = holder.getBoundingClientRect();
        return [{ element, start, rect, from, event, styles: { 'background-color': backgroundColor, 'box-shadow': boxShadow, 'border-radius': borderRadius, 'z-index': event ? zIndex : 'auto' } }];
      });
    // Les numéros de la bande des jours : leur défileur les rognerait en chemin, une copie voyage à leur place.
    const lifted = [...to.marks].filter(([key, { element }]) => scene.marks.has(key) && element.closest('.lc-event-calendar__strip')).map(([key, { element }]) => {
      const { color, backgroundColor, fontWeight, boxShadow } = getComputedStyle(element);
      return { key, element, styles: { color, 'background-color': backgroundColor, 'font-weight': fontWeight, 'box-shadow': boxShadow } };
    });
    const base = root.getBoundingClientRect();
    // La vue qui arrive passe au-dessus de celle qui part.
    set(root, { position: 'relative', 'z-index': '1' });
    // Rien n'arrive de côté dans un défileur sans y ouvrir une barre, le temps du mouvement.
    const { scroller } = to;
    if (scroller?.matches('.lc-event-calendar__hours') && scroller.scrollWidth <= scroller.clientWidth) set(scroller, { 'overflow-x': 'hidden' });

    // shortcut: un événement que l'application retire pendant le zoom laisse son aplat jusqu'à la fin (450 ms au plus) ; à lever si cela se voit.
    for (const { element, start, rect, from: holder, event, styles } of boxes) {
      const box = document.createElement('span');
      box.setAttribute(BOX, '');
      box.setAttribute('aria-hidden', 'true');
      const place = { position: 'absolute', 'pointer-events': 'none', 'transform-origin': '0 0', left: `${rect.left - holder.left}px`, top: `${rect.top - holder.top}px`, width: `${rect.width}px`, height: `${rect.height}px` };
      for (const [name, value] of Object.entries({ ...place, ...styles })) box.style.setProperty(name, value);
      if (event) element.before(box);
      else element.prepend(box);
      undo.push(() => box.remove());
      set(element, { background: 'none', 'box-shadow': 'none' });
      play(box, [{ transform: `translate(${start.left - rect.left}px, ${start.top - rect.top}px) scale(${start.width / rect.width}, ${start.height / rect.height})` }, { transform: 'none' }], 'arrive');
    }
    const copies = new Map<string, HTMLElement>();
    for (const { key, element, styles } of lifted) {
      const { rect } = to.marks.get(key)!;
      const copy = element.cloneNode(true) as HTMLElement;
      copy.setAttribute(BOX, '');
      const place = { position: 'absolute', 'z-index': '6', margin: '0', left: `${rect.left - base.left}px`, top: `${rect.top - base.top}px`, 'inline-size': `${rect.width}px`, 'block-size': `${rect.height}px` };
      for (const [name, value] of Object.entries({ ...place, ...styles })) copy.style.setProperty(name, value);
      copy.setAttribute('aria-hidden', 'true');
      root.append(copy);
      undo.push(() => copy.remove());
      set(element, { visibility: 'hidden' });
      copies.set(key, copy);
    }
    for (const [key, { element, rect }] of to.marks) {
      const start = scene.marks.get(key)?.rect;
      if (!start) continue;
      const move = `translate(${start.left - rect.left}px, ${start.top - rect.top}px)`;
      const fades = key.startsWith('event:');
      play(copies.get(key) ?? element, [{ transform: move, opacity: fades ? 0 : 1 }, ...(fades ? [{ opacity: 1, offset: 0.5 }] : []), { transform: 'none', opacity: 1 }], 'arrive');
    }

    // Ce qui voyage n'est plus dans la vue qui part ; le reste s'écarte.
    const gone = new Set([...scene.marks].filter(([key]) => to.marks.has(key)).map(([, { element }]) => element));
    for (const element of gone) element.style.visibility = 'hidden';
    const apart = (one: Scene, other: Scene, move: (element: Element, translate?: string) => void, matched: (element: HTMLElement) => void) => {
      const rows = one.weeks.map((week) => ({ ...week, days: [...one.days].filter(([, day]) => week.element.contains(day.element)) }));
      const loose = [...one.days].filter(([, day]) => !rows.some((row) => row.days.some(([, inside]) => inside === day)));
      for (const row of rows) if (!row.days.some(([day]) => other.days.has(day))) move(row.element, away(row.rect, 'y'));
      for (const [day, { element, rect }] of [...rows.filter((row) => row.days.some(([key]) => other.days.has(key))).flatMap((row) => row.days), ...loose]) {
        if (other.days.has(day)) matched(element);
        else move(element, away(rect, 'x'));
      }
      for (const element of one.still) move(element);
    };
    apart(scene, to, leave, (element) => {
      // Le fond est déjà dans l'aplat qui voyage ; ce qui n'a pas de vis-à-vis (points, « + n », événement d'un jour quitté) s'efface sur place.
      Object.assign(element.style, { background: 'none', boxShadow: 'none' });
      for (const child of element.children) {
        if (child.matches('.lc-event-calendar__rules')) (child as HTMLElement).style.visibility = 'hidden';
        else if (!gone.has(child as HTMLElement)) leave(child);
      }
    });
    apart(to, scene, arrive, (element) => {
      const rules = element.querySelector('.lc-event-calendar__rules');
      if (rules) arrive(rules);
      // Dans une case qui voyage, un événement qui n'était pas à l'écran apparaît à sa place.
      for (const [key, mark] of to.marks) if (key.startsWith('event:') && element.contains(mark.element) && !scene.marks.has(key)) arrive(mark.element);
    });
    // Les en-têtes : ceux qui partent s'effacent ; ceux qui arrivent aussi, sauf si un numéro ou un nom y monte.
    from.root.querySelectorAll(HEADS).forEach((element) => leave(element));
    root.querySelectorAll(HEADS).forEach((element) => {
      if (![...to.marks].some(([key, mark]) => scene.marks.has(key) && element.contains(mark.element))) arrive(element);
    });
  }
}
