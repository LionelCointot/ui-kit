import { Component, input, linkedSignal, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcEventCalendarComponent, type LcCalendarEvent, type LcCalendarView } from '@lionelcointot/ui-angular/calendar';

/**
 * L'agenda d'une application au téléphone : pleine largeur, mois qui se suivent, et une légende (`legend` px) à côté d'« Aujourd'hui » (`event-calendar-browser.mjs`, CA-62, CA-63 et CA-65).
 * La page donne sa hauteur au calendrier une fois que ses mois se suivent : en mouvement réduit, où tout changement de style passe par une transition de 0,01 ms, il se mesure donc deux fois.
 * `delay` : les événements et la légende arrivent après ce temps, comme la réponse d'un serveur.
 */
@Component({
  selector: 'qa-calendar-phone',
  imports: [LcEventCalendarComponent],
  template: `
    <lc-event-calendar ariaLabel="Agenda" [(date)]="day" [(view)]="level" [views]="['month', 'week', 'day']" [events]="events()" [loading]="!arrived()" continuous style="block-size: 100%">
      @if (arrived()) {
        <span lcCalendarActions data-qa-legend [style.inline-size.px]="legend()" style="block-size: 44px; background: var(--lc-sys-color-surface-sunken)"></span>
      }
    </lc-event-calendar>
  `,
  styles: ':host { display: block; padding: 16px; block-size: 20rem; box-sizing: border-box; } :host:has(.lc-event-calendar--flowing) { block-size: 36rem; }',
})
class QaCalendarPhoneComponent {
  readonly date = input('2026-12-31');
  readonly view = input<LcCalendarView>('month');
  readonly legend = input(230);
  readonly delay = input<number>();
  protected readonly day = linkedSignal(() => this.date());
  protected readonly level = linkedSignal(() => this.view());
  protected readonly arrived = signal(true);
  protected readonly events = signal<readonly LcCalendarEvent[]>([]);

  ngOnInit(): void {
    const delay = this.delay();
    if (delay === undefined) return;
    this.arrived.set(false);
    setTimeout(() => {
      this.events.set([3, 14, 29].map((day) => ({ id: `${day}`, title: 'Atelier', start: `2026-12-${String(day).padStart(2, '0')}T09:00` })));
      this.arrived.set(true);
    }, delay);
  }
}

const meta: Meta = {
  title: 'QA/Calendar phone',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [moduleMetadata({ imports: [QaCalendarPhoneComponent] })],
};
export default meta;

export const Legend: StoryObj = {
  args: { date: '2026-12-31', view: 'month', legend: 230, delay: undefined },
  render: (args) => ({ props: { ...args }, template: '<qa-calendar-phone [date]="date" [view]="view" [legend]="legend" [delay]="delay" />' }),
};
