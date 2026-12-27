/*
 * @lionelcointot/ui-angular/calendar : calendrier d'événements. N'importe que le point d'entrée principal.
 */
// Les vues mois et heures restent internes.
export * from './event-calendar/types';
export { LcCalendarEventDirective, type LcCalendarEventContext } from './event-calendar/calendar-event.directive';
export * from './event-calendar/event-calendar.component';
