import { ChangeDetectionStrategy, Component, TemplateRef, input, output } from '@angular/core';
import { LcSkeletonComponent } from '@lionelcointot/ui-angular';
import type { LcCalendarEventContext } from './calendar-event.directive';
import { LcCalendarEventContentComponent } from './event-content.component';
import { EventTexts, Look, look } from './event-look';
import type { Segment } from './month-layout';
import type { LcCalendarEvent, LcCalendarEventSelect } from './types';

export interface Bar<T> extends Look {
  readonly event: LcCalendarEvent<T>;
  readonly lane: number;
  readonly head: boolean;
  readonly span: number;
  readonly time: string | null;
  readonly name: string;
  readonly context: LcCalendarEventContext;
  readonly held: boolean;
}

export function bar<T>(segment: Segment<T>, texts: EventTexts): Bar<T> {
  const { item, lane, head, span, continuesBefore, continuesAfter } = segment;
  const { event } = item;
  return {
    ...look(event),
    event,
    lane,
    head,
    span,
    time: item.time && texts.time(item.time),
    name: texts.barName(item),
    held: !!item.held,
    context: { $implicit: event, place: 'bar', continuesBefore, continuesAfter },
  };
}

/** Les barres d'un jour et son « + n » : case du mois, ou case de la bande de la grille d'heures. */
@Component({
  selector: 'lc-calendar-bars',
  imports: [LcCalendarEventContentComponent, LcSkeletonComponent],
  template: `
    <div class="lc-event-calendar__events">
      @if (loading()) {
        <lc-skeleton shape="rect" />
      }
      @for (bar of bars(); track bar.id) {
        <button type="button" [class]="'lc-event-calendar__event lc-event-calendar__tone--' + bar.themeColor" [style.--_lane]="bar.lane"
          [style.--_span]="bar.head ? bar.span : 1" [class.lc-event-calendar__event--rest]="!bar.head" [class.lc-event-calendar__event--solid]="bar.solid" [class.lc-event-calendar__event--held]="bar.held"
          [class.lc-event-calendar__mark--square]="bar.square" [class.lc-event-calendar__event--before]="bar.context.continuesBefore"
          [class.lc-event-calendar__event--after]="bar.context.continuesAfter" [class.lc-event-calendar__event--current]="bar.id === currentId()"
          [class.lc-event-calendar__event--focused]="bar.head && ringed() === ringPrefix() + bar.id" [attr.data-event-id]="bar.id"
          [attr.data-continues-before]="bar.context.continuesBefore" [attr.data-continues-after]="bar.context.continuesAfter"
          [attr.aria-current]="bar.id === currentId() ? 'true' : null" [attr.aria-label]="bar.name" [tabindex]="selected() ? 0 : -1"
          (click)="pick(bar, $event)" (focus)="ring.emit(bar.head ? null : ringPrefix() + bar.id)" (blur)="ring.emit(null)">
          <lc-calendar-event-content [context]="bar.context" [custom]="custom()" [icon]="bar.icon" [time]="bar.time" />
        </button>
      }
    </div>
    @if (hidden()) {
      <button type="button" class="lc-event-calendar__more" [attr.aria-label]="moreName()" [tabindex]="selected() ? 0 : -1"
        (click)="more.emit($event)">+{{ hidden() }}</button>
    }
  `,
  styleUrls: ['./event-shared.css', './event-bars.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': "'lc-event-calendar__bars--' + place()" },
})
export class LcCalendarBarsComponent<T = unknown> {
  readonly place = input.required<'month' | 'band'>();
  readonly bars = input.required<readonly Bar<T>[]>();
  readonly hidden = input.required<number>();
  readonly moreName = input.required<string>();
  /** Jour choisi : ses boutons sont dans la tabulation. */
  readonly selected = input.required<boolean>();
  readonly currentId = input.required<string | null>();
  readonly custom = input<TemplateRef<LcCalendarEventContext>>();
  readonly loading = input(false);
  /** Barre à cerner : le focus est sur l'un de ses boutons masqués, dans une autre case. */
  readonly ringed = input.required<string | null>();
  readonly ringPrefix = input('');

  readonly eventPick = output<LcCalendarEventSelect<T>>();
  readonly more = output<Event>();
  readonly ring = output<string | null>();

  protected pick(bar: Bar<T>, click: Event): void {
    this.eventPick.emit({ event: bar.event, origin: click.currentTarget as HTMLElement });
  }
}
