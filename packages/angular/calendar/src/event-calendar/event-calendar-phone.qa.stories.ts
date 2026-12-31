import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcEventCalendarComponent } from '@lionelcointot/ui-angular/calendar';

/** L'agenda d'une application au téléphone : pleine largeur, mois qui se suivent, et une légende de 230 px à côté d'« Aujourd'hui » (`event-calendar-browser.mjs`, CA-62 à CA-64). */
const meta: Meta = {
  title: 'QA/Calendar phone',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [moduleMetadata({ imports: [LcEventCalendarComponent] })],
};
export default meta;

export const Legend: StoryObj = {
  args: { date: '2026-12-31', view: 'month' },
  render: (args) => ({
    props: { ...args },
    template: `<div style="padding: 16px; block-size: 36rem; box-sizing: border-box">
      <lc-event-calendar ariaLabel="Agenda" [date]="date" (dateChange)="date = $event" [view]="view" (viewChange)="view = $event" [views]="['month', 'day']" [events]="[]" continuous style="block-size: 100%">
        <span lcCalendarActions data-qa-legend style="inline-size: 230px; block-size: 44px; background: var(--lc-sys-color-surface-sunken)"></span>
      </lc-event-calendar>
    </div>`,
  }),
};
