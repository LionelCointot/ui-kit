import type { LcThemeColor } from '@lionelcointot/ui-angular';

/** Heure murale, sans fuseau : « AAAA-MM-JJ » (journée entière) ou « AAAA-MM-JJTHH:mm ». Toute autre forme est refusée. */
export type LcCalendarMoment = string;

export interface LcCalendarEvent<T = unknown> {
  readonly id: string;
  /** Texte par défaut et début du nom lu par le lecteur d'écran. */
  readonly title: string;
  /** Sans heure : journée entière. */
  readonly start: LcCalendarMoment;
  /** Même forme que `start`. Journée entière : dernier jour compris. Avec heure : fin non comprise ; égale au début : un instant. */
  readonly end?: LcCalendarMoment;
  /** Court texte écrit sous les heures d'un bloc (lieu…). Absent : le bloc écrit `description` ; vide : rien. */
  readonly detail?: string;
  /** Lu après le titre : tout ce que le gabarit ou la couleur montre en plus. */
  readonly description?: string;
  /** Couleur de rôle ; `primary` par défaut. */
  readonly themeColor?: LcThemeColor;
  /** `soft` (défaut) : teinte pâle, point creux ; `solid` : teinte pleine, point plein. */
  readonly appearance?: 'soft' | 'solid';
  /** `circle` (défaut) : bouts ronds et point rond ; `square` : coins droits et point carré. */
  readonly marker?: 'circle' | 'square';
  /** Icône du kit devant le titre, et à la place du point. */
  readonly icon?: string;
  /** `false` : cet événement ne se déplace pas dans un calendrier `movable`. */
  readonly movable?: boolean;
  /** Objet de l'application, rendu tel quel. */
  readonly data?: T;
}

export type LcCalendarView = 'month' | 'week' | 'day';

/** Ce que montre une case quand les mois se suivent sur un calendrier étroit. */
export type LcCalendarDensity = 'dots' | 'bars' | 'titles';

/** Premier et dernier jour, compris. */
export interface LcCalendarRange {
  readonly from: string;
  readonly to: string;
}

export interface LcCalendarDaySelect<T = unknown> {
  readonly date: string;
  /** Tous les événements du jour, dans l'ordre affiché. */
  readonly events: readonly LcCalendarEvent<T>[];
  /** Élément à l'écran, pour y ancrer un panneau. */
  readonly origin: HTMLElement;
}

/** Plage proposée par un geste : des jours (`end` compris) ou des heures (`end` non comprise). Rien n'est créé par le calendrier. */
export interface LcCalendarCreateRequest {
  readonly start: LcCalendarMoment;
  readonly end?: LcCalendarMoment;
  /** Case ou colonne du jour de début, pour y ancrer un panneau. */
  readonly origin: HTMLElement;
}

/** Nouveau début et nouvelle fin d'un événement déplacé, dans la forme des siens. */
export interface LcCalendarEventMove<T = unknown> {
  readonly event: LcCalendarEvent<T>;
  readonly start: LcCalendarMoment;
  readonly end?: LcCalendarMoment;
}

export interface LcCalendarEventSelect<T = unknown> {
  readonly event: LcCalendarEvent<T>;
  readonly origin: HTMLElement;
}
