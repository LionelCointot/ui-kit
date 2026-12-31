// Créer et déplacer au pointeur : le geste, le brouillon montré pendant qu'il dure, et ce qu'il propose. Rien n'est changé ici :
// l'application reçoit les dates et décide. Sans Angular (hors le signal) : le composant public dit où l'on pointe.
import { signal } from '@angular/core';
import { lcAddDays, lcCssMs } from '@lionelcointot/ui-angular';
import type { CalendarItem } from './month-layout';
import type { LcCalendarCreateRequest, LcCalendarEvent, LcCalendarEventMove, LcCalendarMoment } from './types';

/** Repli du jeton `--lc-event-calendar-hold-duration` : durée de l'appui long au doigt. */
const DEFAULT_HOLD_MS = 500;
/** Au doigt, le `click` suit le relâchement de loin. */
const CLICK_GRACE_MS = 1000;
/** En deçà (px), c'est un clic et non un glissement. */
const DRAG_FROM = 4;
/** Tremblement d'un doigt posé ; au-delà, il fait défiler. */
const TOUCH_SLOP = 10;
/** Pas, plus courte plage tirée, et plage d'un appui long ou d'un double clic, en minutes. */
const STEP = 15;
const SHORTEST = 30;
const DEFAULT_LENGTH = 60;
const DAY_MINUTES = 24 * 60;

/** Ce qui est sous le pointeur : un jour, et dans la grille d'heures les minutes depuis minuit. */
export interface Spot {
  readonly date: string;
  readonly minutes: number | null;
  readonly element: HTMLElement;
}

/** Plage proposée ; `id` : l'événement déplacé, absent pour une création. */
export interface Draft {
  readonly id?: string;
  readonly start: LcCalendarMoment;
  readonly end?: LcCalendarMoment;
}

export interface EditingContext<T> {
  readonly host: HTMLElement;
  creatable(): boolean;
  movable(): boolean;
  /** L'année traitée et le jour sous ce point, ou le plus proche. */
  spot(x: number, y: number): Spot | undefined;
  item(id: string): CalendarItem<T> | undefined;
  create(request: LcCalendarCreateRequest): void;
  move(move: LcCalendarEventMove<T>): void;
  /** L'événement `id` quitte sa place, tenu en `x`, `y` ; puis il suit le pointeur, et il est lâché, déposé ou non. */
  lift(id: string, element: HTMLElement, x: number, y: number): void;
  follow(id: string, dx: number, dy: number): void;
  release(id: string): void;
}

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** Heure murale décalée de `days` jours et `minutes` minutes, dans la même forme ; calculée en UTC. */
export function shiftMoment(moment: LcCalendarMoment, days: number, minutes = 0): LcCalendarMoment {
  if (!moment.includes('T')) return lcAddDays(moment, days);
  return new Date(Date.parse(`${moment}Z`) + (days * DAY_MINUTES + minutes) * 60_000).toISOString().slice(0, 16);
}

const at = (date: string, minutes: number): LcCalendarMoment => shiftMoment(`${date}T00:00`, 0, minutes);

/** Plage créée en tirant de `from` à `to` : des jours au mois, des heures du jour de départ dans la grille. */
export function draggedRange(from: Spot, to: Spot): Draft {
  if (from.minutes === null) {
    const [start, end] = from.date < to.date ? [from.date, to.date] : [to.date, from.date];
    return start === end ? { start } : { start, end };
  }
  const other = to.minutes ?? from.minutes;
  const start = Math.min(Math.floor(Math.min(from.minutes, other) / STEP) * STEP, DAY_MINUTES - SHORTEST);
  const end = Math.max(start + SHORTEST, Math.ceil(Math.max(from.minutes, other) / STEP) * STEP);
  return { start: at(from.date, start), end: at(from.date, end) };
}

/** Plage d'un appui long ou d'un double clic : le jour, ou une heure depuis la demi-heure touchée. */
export function pointedRange({ date, minutes }: Spot): Draft {
  if (minutes === null) return { start: date };
  const start = Math.min(Math.floor(minutes / SHORTEST) * SHORTEST, DAY_MINUTES - DEFAULT_LENGTH);
  return { start: at(date, start), end: at(date, start + DEFAULT_LENGTH) };
}

/** Nouveau début et nouvelle fin d'un événement saisi en `from` et lâché en `to` : la durée est gardée. */
export function movedRange(event: LcCalendarEvent, from: Spot, to: Spot): Draft {
  const days = Math.round((Date.parse(to.date) - Date.parse(from.date)) / (DAY_MINUTES * 60_000));
  let minutes = 0;
  const time = event.start.slice(11);
  if (time && from.minutes !== null && to.minutes !== null) {
    const start = Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
    // Le début reste dans le jour visé.
    minutes = clamp(Math.round((to.minutes - from.minutes) / STEP) * STEP, -start, Math.max(0, DAY_MINUTES - STEP - start));
  }
  return {
    id: event.id,
    start: shiftMoment(event.start, days, minutes),
    ...(event.end !== undefined && { end: shiftMoment(event.end, days, minutes) }),
  };
}

export class CalendarEditing<T = unknown> {
  readonly draft = signal<Draft | null>(null, { equal: (a, b) => a === b || (!!a && !!b && a.id === b.id && a.start === b.start && a.end === b.end) });
  private abort: (() => void) | null = null;

  constructor(private readonly context: EditingContext<T>) {}

  /** Un geste est en cours : ni zoom ni second geste. */
  get busy(): boolean {
    return this.abort !== null;
  }

  stop(): void {
    this.abort?.();
  }

  pointerDown(event: PointerEvent): void {
    this.stop();
    const target = this.grabbable(event);
    if (!target || event.button !== 0 || event.isPrimary === false) return;
    const touch = event.pointerType === 'touch';
    const from = this.context.spot(event.clientX, event.clientY);
    if (!from) return;
    const bar = target.closest<HTMLElement>('.lc-event-calendar__event');
    if (bar) {
      const item = this.context.item(bar.dataset['eventId']!);
      // Au doigt, le glissement fait défiler : jamais il ne déplace.
      if (touch || !item || !this.context.movable() || item.event.movable === false) return;
      this.track(event, (to) => movedRange(item.event, from, to), (draft) => {
        if (draft.start !== item.event.start) this.context.move({ event: item.event, start: draft.start, ...(draft.end && { end: draft.end }) });
      }, bar);
    } else if (this.context.creatable() && !target.closest('.lc-event-calendar__band')) {
      this.track(event, (to) => (touch ? pointedRange(from) : draggedRange(from, to)), (draft) => this.request(draft));
    }
  }

  doubleClick(event: MouseEvent, date?: string): void {
    const target = this.grabbable(event);
    if (!this.context.creatable() || !target || target.closest('.lc-event-calendar__event, .lc-event-calendar__band')) return;
    const spot = this.context.spot(event.clientX, event.clientY);
    // Au mois, le premier appui sur un jour voisin a changé le mois : le jour retenu est le sien.
    if (spot) this.request(pointedRange(spot.minutes === null && date ? { ...spot, date } : spot));
  }

  /** Une case du mois, une colonne ou une case de la bande ; ni « + n », ni en-tête, ni marge des heures. */
  private grabbable(event: Event): Element | null {
    const target = event.target as Element;
    if (target.closest('.lc-event-calendar__more')) return null;
    return target.closest('[role=gridcell][data-date], .lc-event-calendar__column[data-date], .lc-event-calendar__band[data-date]') && target;
  }

  private request(draft: Draft): void {
    const day = draft.start.slice(0, 10);
    const origin = this.context.host.querySelector<HTMLElement>(
      `[role=gridcell][data-date="${day}"], .lc-event-calendar__column[data-date="${day}"]`,
    );
    if (origin) this.context.create({ start: draft.start, ...(draft.end && { end: draft.end }), origin });
  }

  /**
   * Écoute le pointeur sur le document jusqu'au relâchement. Souris et stylet : le geste commence au-delà de quelques pixels.
   * Doigt : à l'échéance de l'appui long, sans avoir bougé. `bar` : l'événement qu'on déplace. Échap, `pointercancel`, second doigt et fenêtre quittée annulent.
   */
  private track(down: PointerEvent, read: (to: Spot) => Draft, commit: (draft: Draft) => void, bar?: HTMLElement): void {
    const { host } = this.context;
    const document = host.ownerDocument;
    const listeners = new AbortController();
    const options = { capture: true, signal: listeners.signal };
    const touch = down.pointerType === 'touch';
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = false;
    let held: string | undefined;
    let last = { x: down.clientX, y: down.clientY };
    const update = (x: number, y: number) => {
      last = { x, y };
      const to = this.context.spot(x, y);
      if (!to) return;
      const id = bar?.dataset['eventId'];
      if (bar && id && !active) held = (this.context.lift(id, bar, down.clientX, down.clientY), id);
      active = true;
      this.draft.set(read(to));
      if (held) this.context.follow(held, x - down.clientX, y - down.clientY);
    };
    const end = (keep: boolean) => {
      const draft = this.draft();
      clearTimeout(timer);
      listeners.abort();
      this.abort = null;
      this.draft.set(null);
      if (held) this.context.release(held);
      if (keep && active && draft) commit(draft);
    };
    const mine = (event: PointerEvent) => event.pointerId === down.pointerId;
    this.abort = () => end(false);
    if (touch) {
      const hold = lcCssMs(getComputedStyle(host), '--lc-event-calendar-hold-duration');
      timer = setTimeout(() => update(down.clientX, down.clientY), hold > 0 ? hold : DEFAULT_HOLD_MS);
    }
    document.addEventListener('pointermove', (event) => {
      if (!mine(event)) return;
      const far = Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY);
      if (touch) {
        if (far > TOUCH_SLOP) end(false);
      } else if (!event.buttons) end(false);
      else if (active || far > DRAG_FROM) update(event.clientX, event.clientY);
    }, options);
    // La page ou la grille défile sous un pointeur immobile : ce qu'il vise a changé.
    document.addEventListener('scroll', () => { if (active) update(last.x, last.y); }, options);
    document.addEventListener('pointerup', (event) => {
      if (!mine(event)) return;
      // Un geste fait n'est pas aussi un clic.
      if (active) swallowClick(document, touch);
      end(true);
    }, options);
    document.addEventListener('pointercancel', (event) => { if (mine(event)) end(false); }, options);
    document.addEventListener('pointerdown', (event) => { if (!mine(event)) end(false); }, options);
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (active) {
        // Ni le volet ni la fenêtre derrière ne se ferment ; le relâchement qui suit n'active rien.
        event.preventDefault();
        event.stopPropagation();
        document.addEventListener('pointerup', () => swallowClick(document, touch), { capture: true, once: true });
      }
      end(false);
    }, options);
    // Le menu contextuel d'un appui long couvrirait le geste.
    document.addEventListener('contextmenu', (event) => event.preventDefault(), options);
    document.defaultView?.addEventListener('blur', () => end(false), { signal: listeners.signal });
  }
}

/** Avale le `click` du relâchement en cours, et lui seul : un nouvel appui ou une touche (`detail` à 0) n'est pas le sien. */
function swallowClick(document: Document, touch: boolean): void {
  const listeners = new AbortController();
  const options = { capture: true, signal: listeners.signal };
  document.addEventListener('click', (event) => {
    if (event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
    listeners.abort();
  }, options);
  document.addEventListener('pointerdown', () => listeners.abort(), options);
  setTimeout(() => listeners.abort(), touch ? CLICK_GRACE_MS : 0);
}
