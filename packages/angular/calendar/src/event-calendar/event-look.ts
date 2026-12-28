// Aspect et nom d'un événement, communs à la vue mois et à la grille d'heures.
import { LcLabels, LcThemeColor } from '@lionelcointot/ui-angular';
import type { CalendarItem } from './month-layout';
import type { LcCalendarEvent } from './types';

export interface Look {
  readonly id: string;
  readonly themeColor: LcThemeColor;
  readonly solid: boolean;
  readonly square: boolean;
  readonly icon: string | undefined;
}

export function look(event: LcCalendarEvent): Look {
  return {
    id: event.id,
    themeColor: event.themeColor ?? 'primary',
    solid: event.appearance === 'solid',
    square: event.marker === 'square',
    icon: event.icon,
  };
}

/** Dates et heures dites et écrites, en UTC : les mêmes jours et les mêmes noms sous tous les fuseaux. */
export class EventTexts {
  private readonly fullDate: Intl.DateTimeFormat;
  private readonly clock: Intl.DateTimeFormat;

  constructor(
    readonly locale: string,
    private readonly labels: LcLabels,
  ) {
    this.fullDate = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' });
    this.clock = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
  }

  date(day: string): string {
    return this.fullDate.format(new Date(day));
  }

  /** « HH:mm » écrit selon la langue. */
  time(value: string): string {
    const [hour, minute] = value.split(':').map(Number);
    return this.labels.eventCalendarTime(hour, minute, this.clock.format(new Date(`1970-01-01T${value}Z`)));
  }

  /** Heure de début et de fin d'un bloc ; le début seul pour un instant. */
  range(item: CalendarItem): string {
    const start = this.time(item.time!);
    const instant = item.endDay === item.from && item.endTime === item.time;
    return item.endTime && !instant ? `${start} – ${this.time(item.endTime)}` : start;
  }

  /** Nom d'une barre : ce qu'elle écrit sans gabarit (WCAG 2.5.3, commande vocale), puis description, dates et heure de fin. */
  barName(item: CalendarItem): string {
    const { title, detail, description } = item.event;
    return [item.time ? `${this.time(item.time)} ${title}` : title, detail, description, this.when(item)].filter(Boolean).join(', ');
  }

  /** Nom d'un bloc : d'abord ce qu'il écrit, dans son ordre (WCAG 2.5.3), puis le reste et la date. */
  blockName(item: CalendarItem, hoursShown: boolean): string {
    const { title, detail, description } = item.event;
    const dates = item.from === item.endDay ? this.date(item.from) : this.period(item.from, item.endDay);
    // Ce que le bloc écrit sous les heures : `detail`, sinon `description`.
    const written = detail ?? description;
    const middle = hoursShown ? [this.range(item), written] : [written, this.range(item)];
    return [title, ...middle, detail === undefined ? '' : description, dates].filter(Boolean).join(', ');
  }

  private period(from: string, to: string): string {
    return `${this.labels.datePeriodFrom} ${this.date(from)} ${this.labels.datePeriodTo} ${this.date(to)}`;
  }

  /** Dates et heure de fin ; l'heure de début est déjà en tête du nom. */
  private when(item: CalendarItem): string {
    if (item.time === null) return item.from === item.to ? `${this.date(item.from)}, ${this.labels.eventCalendarAllDay}` : this.period(item.from, item.to);
    // Une fin à 00:00 n'occupe pas son jour, mais c'est bien lui qui est écrit.
    const dates = item.from === item.endDay ? this.date(item.from) : this.period(item.from, item.endDay);
    const instant = item.endDay === item.from && item.endTime === item.time;
    return item.endTime && !instant ? `${dates}, ${this.labels.eventCalendarEnd(this.time(item.endTime))}` : dates;
  }
}
