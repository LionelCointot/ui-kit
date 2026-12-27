// Placement de la grille d'heures : fonctions pures, sans Angular ni DOM. Heures murales, en minutes depuis minuit.
import type { CalendarItem } from './month-layout';

const DAY_MINUTES = 24 * 60;
/** Durée comptée au moins, pour la hauteur d'un bloc comme pour les chevauchements. */
const MIN_MINUTES = 45;
/** Au-delà, un événement tardif n'allonge plus la part montrée de la journée. */
const SHOWN_END_LIMIT = 21 * 60;

export interface Block<T = unknown> {
  readonly item: CalendarItem<T>;
  /** Minutes depuis minuit ; `end` est la fin dessinée. */
  readonly start: number;
  readonly end: number;
  /** Colonne prise, parmi les `columns` de son groupe de chevauchement. */
  readonly column: number;
  readonly columns: number;
  readonly continuesBefore: boolean;
  readonly continuesAfter: boolean;
}

const minutes = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

/** La bande du haut : ce qui n'a pas d'heure, ou dure 24 heures et plus. */
export function isBandItem(item: CalendarItem): boolean {
  if (item.time === null) return true;
  const start = Date.parse(`${item.from}T${item.time}Z`);
  const end = Date.parse(`${item.endDay}T${item.endTime ?? item.time}Z`);
  return (end - start) / 60_000 >= DAY_MINUTES;
}

type Placed<T> = { -readonly [K in keyof Block<T>]: Block<T>[K] };

/** Un bloc par jour et par événement à heure ; `days` : les jours montrés, `null` hors des années traitées. */
export function layoutHours<T>(items: readonly CalendarItem<T>[], days: readonly (string | null)[], locale?: string): Block<T>[][] {
  const titles = new Intl.Collator(locale);
  const timed = items.filter((item) => !isBandItem(item));
  return days.map((day) => {
    if (day === null) return [];
    const blocks: Placed<T>[] = timed
      .filter((item) => day >= item.from && day <= item.to)
      .map((item) => {
        // Près de minuit, le bloc remonte pour garder sa hauteur ; l'heure écrite reste celle de l'événement.
        const start = Math.min(day === item.from ? minutes(item.time!) : 0, DAY_MINUTES - MIN_MINUTES);
        const end = day === item.endDay ? minutes(item.endTime ?? item.time!) : DAY_MINUTES;
        return {
          item,
          start,
          end: Math.min(DAY_MINUTES, Math.max(end, start + MIN_MINUTES)),
          column: 0,
          columns: 1,
          continuesBefore: day > item.from,
          continuesAfter: day < item.to,
        };
      })
      // Début, puis le plus long, puis le titre ; le tri stable garde l'ordre d'entrée.
      .sort((a, b) => a.start - b.start || b.end - a.end || titles.compare(a.item.event.title, b.item.event.title));
    let group: Placed<T>[] = [];
    let ends: number[] = [];
    const close = () => group.forEach((block) => (block.columns = ends.length));
    for (const block of blocks) {
      if (ends.every((end) => end <= block.start)) {
        close();
        group = [];
        ends = [];
      }
      const free = ends.findIndex((end) => end <= block.start);
      block.column = free < 0 ? ends.length : free;
      ends[block.column] = block.end;
      group.push(block);
    }
    close();
    return blocks;
  });
}

/** Heures montrées à l'ouverture : des entiers, `0 ≤ start < end ≤ 24` ; sinon 8 et 19. */
export function shownHours(start: number, end: number): { start: number; end: number; valid: boolean } {
  const valid = Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start < end && end <= 24;
  return valid ? { start, end, valid } : { start: 8, end: 19, valid };
}

/** Fin montrée, en minutes : `dayEnd`, ou la fin du dernier bloc de la période, comptée jusqu'à 21 h. */
export function shownEnd(columns: readonly (readonly Block[])[], dayEnd: number): number {
  const last = Math.max(0, ...columns.flat().map((block) => block.end));
  return Math.max(dayEnd * 60, Math.min(SHOWN_END_LIMIT, last));
}
