import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fixedExample } from '@lc/storybook';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcCalendarEventDirective, LcEventCalendarComponent, type LcCalendarEvent, type LcCalendarView } from '@lionelcointot/ui-angular/calendar';

/** Les deux premiers n'ont ni fin ni réglage : les arguments d'URL `events[0]…` les remplacent sans reste. */
const EVENTS: LcCalendarEvent[] = [
  { id: 'e1', title: 'Réunion', start: '2026-12-02' },
  { id: 'e2', title: 'Atelier', start: '2026-12-03' },
  { id: 'e3', title: 'Atelier', start: '2026-12-11', end: '2026-12-15', themeColor: 'success' },
  { id: 'e4', title: 'Réunion', start: '2026-12-08T09:00', end: '2026-12-08T10:00' },
  { id: 'e5', title: 'Visite', start: '2026-12-08T11:30', themeColor: 'secondary', appearance: 'solid' },
  { id: 'e6', title: 'Point d’équipe', start: '2026-12-08T14:00', themeColor: 'warning', marker: 'square' },
  { id: 'e7', title: 'Livraison', start: '2026-12-08', themeColor: 'error', icon: 'triangle-alert' },
  { id: 'e8', title: 'Bilan', start: '2026-12-08T17:00', themeColor: 'neutral', description: 'Salle bleue' },
  { id: 'e9', title: 'Formation', start: '2026-12-22', end: '2026-12-23', themeColor: 'highlight' },
];

/** Semaine du 14 décembre : sans heure, plusieurs jours, trois blocs qui se chevauchent en chaîne et un qui passe minuit. */
const WEEK_EVENTS: LcCalendarEvent[] = [
  { id: 'w1', title: 'Livraison', start: '2026-12-14', themeColor: 'error', icon: 'triangle-alert' },
  { id: 'w2', title: 'Formation', start: '2026-12-15', end: '2026-12-17', themeColor: 'highlight' },
  { id: 'w3', title: 'Atelier', start: '2026-12-14T09:00', end: '2026-12-14T11:00', description: 'Salle bleue' },
  { id: 'w4', title: 'Visite', start: '2026-12-14T10:00', end: '2026-12-14T12:00', themeColor: 'secondary', appearance: 'solid' },
  { id: 'w5', title: 'Bilan', start: '2026-12-14T11:30', end: '2026-12-14T13:00', themeColor: 'success' },
  { id: 'w6', title: 'Réunion', start: '2026-12-16T14:00', end: '2026-12-16T14:30', themeColor: 'warning', marker: 'square' },
  { id: 'w7', title: 'Maintenance', start: '2026-12-14T22:00', end: '2026-12-15T02:00', themeColor: 'neutral' },
  { id: 'w8', title: 'Point d’équipe', start: '2026-12-18T09:00', end: '2026-12-18T10:00' },
];

const meta: Meta<LcEventCalendarComponent> = {
  title: 'Calendar/Event calendar',
  /**
   * A month, a week or a day of dated events: the application provides the events and how to draw them, the calendar places them,
   * navigates and reports what was activated.
   *
   * **The application must provide** a list of the chosen day (side panel or sheet, from `daySelect`): it is the only access
   * to events shown as dots and behind "+ n"; and the category in words, in that list or a legend, and in `description`,
   * because colour and shape say nothing on their own.
   *
   * **Gestures** (`zoomable`, `creatable`, `movable`) are never the only way: the application provides a view control, an “Add”
   * button with its form, and the date change in the event detail (WCAG 2.5.1, 2.5.7). The calendar invents no keyboard shortcut.
   *
   * Import: `import { LcEventCalendarComponent, LcCalendarEventDirective } from '@lionelcointot/ui-angular/calendar';`
   */
  component: LcEventCalendarComponent,
  decorators: [moduleMetadata({ imports: [LcEventCalendarComponent, LcCalendarEventDirective, LcButtonComponent] })],
  args: {
    events: EVENTS,
    date: '2026-12-14',
    ariaLabel: 'Calendrier',
    loading: false,
    stale: false,
    maxPerDay: 3,
    currentId: null,
    header: true,
    view: 'month',
    dayStart: 8,
    dayEnd: 19,
    zoomable: false,
    views: ['month', 'week', 'day'],
    creatable: false,
    movable: false,
    timeZone: undefined,
  },
  argTypes: {
    view: { control: 'select', options: ['month', 'week', 'day'] },
    viewChange: { action: 'viewChange' },
    events: { control: 'object' },
    currentId: { control: 'text' },
    dateChange: { action: 'dateChange' },
    daySelect: { action: 'daySelect' },
    eventSelect: { action: 'eventSelect' },
    rangeChange: { action: 'rangeChange' },
    createRequest: { action: 'createRequest' },
    eventMove: { action: 'eventMove' },
    shownMonthChange: { action: 'shownMonthChange' },
  },
};
export default meta;
type Story = StoryObj<LcEventCalendarComponent>;

const calendar = (extra: string) =>
  `<lc-event-calendar [ariaLabel]="ariaLabel" [events]="events" [date]="date" (dateChange)="date = $event; dateChange($event)" ${extra}></lc-event-calendar>`;

export const Playground: Story = {
  // `dayStart` et `dayEnd` n'agissent qu'à la semaine et au jour.
  parameters: { controlsCheck: { stateDependent: ['dayStart', 'dayEnd'] } },
  render: (args) => ({
    props: { ...args },
    template: calendar(
      '[view]="view" (viewChange)="view = $event; viewChange($event)" [dayStart]="dayStart" [dayEnd]="dayEnd" [zoomable]="zoomable" [views]="views" [timeZone]="timeZone" [creatable]="creatable" [movable]="movable" (createRequest)="createRequest($event)" (eventMove)="eventMove($event)" [loading]="loading" [stale]="stale" [maxPerDay]="maxPerDay" [currentId]="currentId" [header]="header" (daySelect)="daySelect($event)" (eventSelect)="eventSelect($event)" (rangeChange)="rangeChange($event)"',
    ),
  }),
};

/** A month with a multi-day event and a busy day, a header action and a custom event template. */
export const Month: Story = {
  parameters: fixedExample,
  render: (args) => ({
    props: { ...args },
    template: `<lc-event-calendar [ariaLabel]="ariaLabel" [events]="events" [date]="date" (dateChange)="date = $event">
      <button lcButton type="button" lcCalendarActions>Ajouter</button>
      <ng-template lcCalendarEvent let-event>{{ event.title }}</ng-template>
    </lc-event-calendar>`,
  }),
};

/** The cells share the height given to the host; the number of rows follows. */
export const FillsHeight: Story = {
  parameters: fixedExample,
  render: (args) => ({
    props: { ...args },
    template: `<div data-qa-frame style="height: 48rem">${calendar('style="height: 100%"')}</div>`,
  }),
};

/** In a narrow container, events become dots and lines and the whole day is the target. */
export const Narrow: Story = {
  parameters: fixedExample,
  render: (args) => ({
    props: { ...args },
    template: `<div style="inline-size: 25rem; max-inline-size: 100%">${calendar('')}</div>`,
  }),
};

/**
 * `continuous`: on a narrow calendar the months follow each other. Scrolling by hand picks a day of the month being read;
 * the application lists the chosen day. `density`: `dots` (default), `bars` or `titles`.
 * With `zoomable`, two fingers go from dots to the day and back in one gesture: bind `[(density)]` to follow it. `zoomViews` sets the levels it goes through.
 */
export const Continuous: Story = {
  argTypes: { density: { control: 'inline-radio', options: ['dots', 'bars', 'titles'] } },
  args: { density: 'dots' },
  render: (args) => ({
    props: { ...args },
    template: `<div data-qa-frame style="inline-size: 25rem; max-inline-size: 100%; block-size: 34rem">${calendar(
      '[view]="view" (viewChange)="view = $event" continuous [density]="density" style="block-size: 100%" (daySelect)="daySelect($event)" (rangeChange)="rangeChange($event)" (shownMonthChange)="shownMonthChange($event)"',
    )}</div>`,
  }),
};

/** Loading, refreshing (stale) and empty. */
export const States: Story = {
  parameters: fixedExample,
  render: (args) => ({
    props: { ...args },
    template: `<div style="display: flex; flex-direction: column; gap: var(--lc-sys-space-section)">
      <lc-event-calendar ariaLabel="Calendrier en chargement" date="2026-12-14" loading />
      <lc-event-calendar ariaLabel="Calendrier en rafraîchissement" date="2026-12-14" [events]="events" stale />
      <lc-event-calendar ariaLabel="Calendrier vide" date="2026-12-14" [events]="[]" />
    </div>`,
  }),
};

/** A week on an hour grid: the all-day band, overlapping blocks side by side and the current time. */
export const Week: Story = {
  parameters: fixedExample,
  render: (args) => ({
    props: { ...args, events: WEEK_EVENTS, view: 'week' as LcCalendarView },
    template: calendar('[view]="view" (viewChange)="view = $event"'),
  }),
};

/** One day on the hour grid. */
export const Day: Story = {
  parameters: fixedExample,
  render: (args) => ({
    props: { ...args, events: WEEK_EVENTS, view: 'day' as LcCalendarView },
    template: calendar('[view]="view" (viewChange)="view = $event"'),
  }),
};

/** The grid alone, when the title and the buttons belong to the page. */
export const WithoutHeader: Story = {
  parameters: fixedExample,
  render: (args) => ({ props: { ...args }, template: calendar('[header]="false"') }),
};
