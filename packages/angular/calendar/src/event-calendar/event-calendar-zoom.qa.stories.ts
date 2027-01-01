import { Component, ElementRef, afterNextRender, inject, input, linkedSignal, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcEventCalendarComponent, type LcCalendarDensity, type LcCalendarEvent, type LcCalendarView } from '@lionelcointot/ui-angular/calendar';

const TITLES = ['Atelier', 'Réunion', 'Livraison', 'Entretien', 'Formation', 'Appel'];
const COLORS = ['primary', 'success', 'warning', 'highlight'] as const;
/** Des événements inventés, les mêmes à chaque ouverture : jusqu'à quatre par jour ouvré, d'octobre à mars, et un de plusieurs jours. */
const EVENTS: readonly LcCalendarEvent[] = [
  ...Array.from({ length: 180 }, (_, day) => new Date(Date.UTC(2026, 9, 1 + day)).toISOString().slice(0, 10)).flatMap((date, day) => {
    const weekday = new Date(date).getUTCDay();
    const count = weekday === 0 || weekday === 6 ? Number(day % 5 === 0) : (day * 7) % 5;
    return Array.from({ length: count }, (_, n): LcCalendarEvent => {
      const hour = 8 + n * 3;
      const at = (value: number) => `${date}T${String(value).padStart(2, '0')}:00`;
      return {
        id: `${date}-${n}`,
        title: TITLES[(day + n * 2) % TITLES.length],
        start: at(hour),
        end: at(hour + 1 + (n % 2)),
        themeColor: COLORS[(day + n) % COLORS.length],
        appearance: n === 3 ? 'solid' : 'soft',
      };
    });
  }),
  { id: 'salon', title: 'Salon', start: '2026-12-17', end: '2026-12-22', themeColor: 'secondary' },
];

/**
 * L'agenda d'un téléphone, pleine page, dont le zoom suit les doigts (`event-calendar-zoom-browser.mjs`, CA-70 à CA-80).
 * `meter` : les mesures du dernier geste, relevées par la page et non par le composant (images par seconde, plus longue image, âge du dernier point au moment de dessiner).
 */
@Component({
  selector: 'qa-calendar-zoom',
  imports: [LcEventCalendarComponent],
  template: `
    <lc-event-calendar ariaLabel="Agenda" [(date)]="day" [(view)]="level" [(density)]="marks" [zoomViews]="zoomViews()" [events]="events" zoomable continuous style="block-size: 100%"
      (dateChange)="log('date', $event)" (viewChange)="log('view', $event)" (densityChange)="log('density', $event)" />
    @if (meter()) {
      <output data-qa-meter>{{ measure() }}</output>
    }
  `,
  styles: `
    :host { display: block; box-sizing: border-box; block-size: 100dvb; padding: var(--lc-sys-space-4); }
    output { position: fixed; inset-block-end: 0; inset-inline: 0; text-align: center; font-size: var(--lc-sys-font-size-xs); }
  `,
})
class QaCalendarZoomComponent {
  readonly date = input('2026-12-16');
  readonly view = input<LcCalendarView>('month');
  readonly density = input<LcCalendarDensity>('dots');
  readonly zoomViews = input<readonly LcCalendarView[]>();
  readonly meter = input(true);
  protected readonly day = linkedSignal(() => this.date());
  protected readonly level = linkedSignal(() => this.view());
  protected readonly marks = linkedSignal(() => this.density());
  protected readonly events = EVENTS;
  protected readonly measure = signal('Écartez deux doigts');

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      let running = 0;
      let last = 0;
      let point = 0;
      let gaps: number[] = [];
      let ages: number[] = [];
      const loop = (now: number) => {
        if (last) gaps.push(now - last);
        if (point) ages.push(performance.now() - point);
        last = now;
        running = requestAnimationFrame(loop);
      };
      host.addEventListener('touchstart', (event) => {
        if (event.touches.length !== 2 || running) return;
        [last, point, gaps, ages] = [0, 0, [], []];
        running = requestAnimationFrame(loop);
      }, { capture: true, passive: true });
      host.addEventListener('touchmove', (event) => (point = event.timeStamp), { capture: true, passive: true });
      const end = (event: TouchEvent) => {
        if (!running || event.touches.length > 1) return;
        cancelAnimationFrame(running);
        running = 0;
        const mean = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / Math.max(1, list.length);
        if (gaps.length > 5) this.measure.set(`${Math.round(1000 / mean(gaps))} images/s · plus longue ${Math.round(Math.max(...gaps))} ms · dernier point ${Math.round(mean(ages))} ms`);
      };
      host.addEventListener('touchend', end, { capture: true, passive: true });
      host.addEventListener('touchcancel', end, { capture: true, passive: true });
    });
  }

  protected log(name: string, value: string): void {
    const page = window as unknown as { __qaZoom?: string[] };
    (page.__qaZoom ??= []).push(`${name}:${value}`);
  }
}

const meta: Meta = {
  title: 'QA/Calendar zoom',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [moduleMetadata({ imports: [QaCalendarZoomComponent] })],
};
export default meta;

export const Phone: StoryObj = {
  args: { date: '2026-12-16', view: 'month', density: 'dots', zoomViews: undefined, meter: true },
  render: (args) => ({
    props: { ...args },
    template: '<qa-calendar-zoom [date]="date" [view]="view" [density]="density" [zoomViews]="zoomViews" [meter]="meter" />',
  }),
};
