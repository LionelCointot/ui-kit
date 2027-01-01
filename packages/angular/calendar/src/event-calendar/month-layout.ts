// Placement d'un mois : fonctions pures, sans Angular ni DOM. Dates « AAAA-MM-JJ », années 1000 à 9999.
import { lcAddDays, lcAddMonths, lcIsValidIsoDate } from '@lionelcointot/ui-angular';
import type { LcCalendarEvent } from './types';

const MOMENT = /^(\d{4}-\d{2}-\d{2})(?:T((?:[01]\d|2[0-3]):[0-5]\d))?$/;

/** Événement lu : jours occupés (compris) et heures murales, `null` pour une journée entière. */
export interface CalendarItem<T = unknown> {
  readonly event: LcCalendarEvent<T>;
  readonly from: string;
  readonly to: string;
  readonly time: string | null;
  /** `null` sans `end` : un instant ou une journée. */
  readonly endTime: string | null;
  /** Jour écrit dans `end` (il diffère de `to` pour une fin à 00:00). */
  readonly endDay: string;
  /** Tenu par le pointeur : son double suit la main, sa place n'est qu'un tracé. */
  readonly held?: boolean;
}

/** Portion d'un événement dans une case ; `lane` : sa rangée, la même sur toute la semaine. */
export interface Segment<T = unknown> {
  readonly item: CalendarItem<T>;
  readonly lane: number;
  /** Première case de la semaine : elle porte la barre visible, sur `span` cases. */
  readonly head: boolean;
  readonly span: number;
  readonly continuesBefore: boolean;
  readonly continuesAfter: boolean;
}

export interface DayLayout<T = unknown> {
  /** `null` : hors des années 1000 à 9999. */
  readonly date: string | null;
  /** Triés par rangée : l'ordre affiché. */
  readonly segments: readonly Segment<T>[];
}

function moment(value: string): { day: string; time: string | null } | null {
  const match = MOMENT.exec(value);
  return match && lcIsValidIsoDate(match[1]) ? { day: match[1], time: match[2] ?? null } : null;
}

function readEvent<T>(event: LcCalendarEvent<T>): CalendarItem<T> | null {
  const start = moment(event.start);
  const end = event.end === undefined ? start : moment(event.end);
  if (!start || !end || (start.time === null) !== (end.time === null) || (event.end ?? event.start) < event.start) return null;
  const midnight = end.time === '00:00' && end.day > start.day;
  return {
    event,
    from: start.day,
    to: midnight ? lcAddDays(end.day, -1) : end.day,
    time: start.time,
    endTime: event.end === undefined ? null : end.time,
    endDay: end.day,
  };
}

/** Écarte les dates impossibles, les formes mêlées, les fins avant le début et les `id` répétés. */
export function readEvents<T>(events: readonly LcCalendarEvent<T>[]): { items: CalendarItem<T>[]; ignored: string[] } {
  const items: CalendarItem<T>[] = [];
  const ignored: string[] = [];
  const seen = new Set<string>();
  for (const event of events) {
    const item = seen.has(event.id) ? null : readEvent(event);
    if (!item) ignored.push(event.id);
    else {
      seen.add(event.id);
      items.push(item);
    }
  }
  return { items, ignored };
}

/** Semaines entières (lundi en premier) du mois de `date` ; `null` hors des années traitées. */
export function monthWeeks(date: string): (string | null)[][] {
  const month = date.slice(0, 7);
  const first = `${month}-01`;
  const offset = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  // Le 31 ramené au dernier jour du mois : pas de passage par le mois suivant, qui n'existe pas après 9999-12.
  const length = Number(lcAddMonths(`${month}-31`, 0).slice(8));
  return Array.from({ length: Math.ceil((offset + length) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      const day = lcAddDays(first, week * 7 + weekday - offset);
      return lcIsValidIsoDate(day) ? day : null;
    }),
  );
}

const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** Plusieurs jours d'abord (début, puis le plus long), puis sans heure, puis par heure, titre ; le tri stable garde l'ordre d'entrée. */
const order = (titles: Intl.Collator) => (a: CalendarItem, b: CalendarItem): number => {
  const multiA = a.from !== a.to;
  const multiB = b.from !== b.to;
  if (multiA !== multiB) return multiA ? -1 : 1;
  if (multiA) {
    const span = compare(a.from, b.from) || compare(b.to, a.to);
    if (span) return span;
  }
  return compare(a.time ?? '', b.time ?? '') || titles.compare(a.event.title, b.event.title);
};

/** Une rangée par événement et par semaine : la première libre sur tous ses jours. Les titres sont classés selon `locale`. */
export function layoutMonth<T>(
  items: readonly CalendarItem<T>[],
  weeks: readonly (readonly (string | null)[])[],
  locale?: string,
): DayLayout<T>[][] {
  const days = weeks.flat().filter((day): day is string => day !== null);
  const [from, to] = [days[0], days[days.length - 1]];
  const visible = items.filter((item) => item.to >= from && item.from <= to).sort(order(new Intl.Collator(locale)));
  return weeks.map((week) => {
    const cells: Segment<T>[][] = week.map(() => []);
    // Rangées prises par case : une recherche dans la liste des portions coûterait le cube des événements d'un jour.
    const taken = week.map(() => new Set<number>());
    for (const item of visible) {
      const covered = week.flatMap((day, index) => (day !== null && day >= item.from && day <= item.to ? [index] : []));
      if (!covered.length) continue;
      let lane = 0;
      while (covered.some((index) => taken[index].has(lane))) lane++;
      covered.forEach((index) => taken[index].add(lane));
      const continuesBefore = item.from < week[covered[0]]!;
      const continuesAfter = item.to > week[covered[covered.length - 1]]!;
      covered.forEach((index, i) => cells[index].push({ item, lane, head: i === 0, span: covered.length, continuesBefore, continuesAfter }));
    }
    return week.map((date, index) => ({ date, segments: cells[index].sort((a, b) => a.lane - b.lane) }));
  });
}

/** Un mois de la suite : `before` compte les rangées de tous les mois d'avant, ce qui donne sa place. */
export interface FlowMonth {
  /** `AAAA-MM`. */
  readonly month: string;
  readonly index: number;
  readonly before: number;
  readonly weeks: number;
}

/** Mois comptés depuis janvier de l'an 0 : pour comparer et avancer sans date. */
export function monthNumber(date: string): number {
  return Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;
}

/** Combien de rangées séparent deux semaines de la suite, chacune donnée par son mois et son rang. */
export function rowsBetween(from: { readonly month: string; readonly week: number }, to: { readonly month: string; readonly week: number }): number {
  const flow = monthFlow(from.month, Math.abs(monthNumber(to.month) - monthNumber(from.month)));
  const at = ({ month, week }: typeof from) => (flow.find((one) => one.month === month)?.before ?? 0) + week;
  return at(to) - at(from);
}

/** Les mois de `span` avant à `span` après celui d'`origin`, dans les années traitées (1000 à 9999). */
export function monthFlow(origin: string, span: number): FlowMonth[] {
  const middle = monthNumber(origin);
  const first = Math.max(1000 * 12, middle - span);
  const last = Math.min(10_000 * 12 - 1, middle + span);
  let before = 0;
  return Array.from({ length: last - first + 1 }, (_, index) => {
    const number = first + index;
    const month = `${Math.floor(number / 12)}-${String((number % 12) + 1).padStart(2, '0')}`;
    const weeks = monthWeeks(`${month}-01`).length;
    const flow = { month, index, before, weeks };
    before += weeks;
    return flow;
  });
}
