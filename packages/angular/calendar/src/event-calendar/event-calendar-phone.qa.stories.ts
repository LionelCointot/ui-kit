import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcEventCalendarComponent } from '@lionelcointot/ui-angular/calendar';

/**
 * L'agenda d'une application au téléphone : pleine largeur, mois qui se suivent, et une légende (`legend` px) à côté d'« Aujourd'hui » (`event-calendar-browser.mjs`, CA-62 et CA-63).
 * La page donne sa hauteur au calendrier une fois que ses mois se suivent : en mouvement réduit, où tout changement de style passe par une transition de 0,01 ms, il se mesure donc deux fois.
 */
const meta: Meta = {
  title: 'QA/Calendar phone',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [moduleMetadata({ imports: [LcEventCalendarComponent] })],
};
export default meta;

export const Legend: StoryObj = {
  args: { date: '2026-12-31', view: 'month', legend: 230 },
  render: (args) => ({
    props: { ...args },
    styles: ['.qa-phone { padding: 16px; block-size: 20rem; box-sizing: border-box; } .qa-phone:has(.lc-event-calendar--flowing) { block-size: 36rem; }'],
    template: `<div class="qa-phone">
      <lc-event-calendar ariaLabel="Agenda" [date]="date" (dateChange)="date = $event" [view]="view" (viewChange)="view = $event" [views]="['month', 'day']" [events]="[]" continuous style="block-size: 100%">
        <span lcCalendarActions data-qa-legend [style.inline-size.px]="legend" style="block-size: 44px; background: var(--lc-sys-color-surface-sunken)"></span>
      </lc-event-calendar>
    </div>`,
  }),
};
