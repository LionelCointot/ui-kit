import {
  AnimationCallbackEvent,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  TemplateRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  LC_LABELS,
  LC_LOCALE,
  LcIconComponent,
  LcSkeletonComponent,
  LcTruncateGroupDirective,
  lcAddDays,
  lcAddMonths,
} from '@lionelcointot/ui-angular';
import type { LcCalendarEventContext } from './calendar-event.directive';
import { LcCalendarEventContentComponent } from './event-content.component';
import { EventTexts, Look, look } from './event-look';
import { CalendarItem, DayLayout, Segment, layoutMonth, monthWeeks } from './month-layout';
import type { LcCalendarDaySelect, LcCalendarEvent, LcCalendarEventSelect } from './types';

/** Points et traits d'une case étroite. */
const NARROW_MARKS = 3;
/** Un lundi, pour les noms des jours de la semaine. */
const MONDAY = '2026-01-05';

export interface Bar<T> extends Look {
  readonly event: LcCalendarEvent<T>;
  readonly lane: number;
  readonly head: boolean;
  readonly span: number;
  readonly time: string | null;
  readonly name: string;
  readonly context: LcCalendarEventContext;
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
    context: { $implicit: event, place: 'bar', continuesBefore, continuesAfter },
  };
}

interface Line extends Look {
  readonly lane: number;
  readonly starts: boolean;
  readonly ends: boolean;
}

interface Cell<T> {
  readonly date: string;
  readonly number: number;
  readonly name: string;
  readonly outside: boolean;
  readonly weekend: boolean;
  readonly today: boolean;
  readonly selected: boolean;
  readonly events: readonly LcCalendarEvent<T>[];
  readonly bars: readonly Bar<T>[];
  readonly hidden: number;
  readonly moreName: string;
  readonly lines: readonly Line[];
  readonly dots: readonly Look[];
  readonly overflow: boolean;
}

interface Week<T> {
  readonly key: string;
  readonly cells: readonly (Cell<T> | null)[];
}

/** La vue mois : la grille des jours, ses touches, et les rangées que sa hauteur permet. */
@Component({
  selector: 'lc-calendar-month',
  imports: [LcCalendarEventContentComponent, LcIconComponent, LcSkeletonComponent, LcTruncateGroupDirective],
  template: `
    <div class="lc-event-calendar__grid" role="grid" [attr.aria-label]="ariaLabel()" [attr.aria-busy]="busy() ? 'true' : null"
      (keydown)="onKeydown($event)">
      <div class="lc-event-calendar__weekdays" role="row">
        @for (weekday of weekdays; track weekday.long) {
          <span role="columnheader" [attr.aria-label]="weekday.long">
            <span class="lc-event-calendar__weekday-short">{{ weekday.short }}</span>
            <span class="lc-event-calendar__weekday-narrow">{{ weekday.narrow }}</span>
          </span>
        }
      </div>
      <div #body class="lc-event-calendar__body" role="presentation" lcTruncateGroup>
        <span #probe class="lc-event-calendar__probe" aria-hidden="true"></span>
        @for (shown of [month()]; track shown) {
          <div class="lc-event-calendar__month" role="rowgroup" [attr.data-month]="shown" [attr.data-period]="'month:' + shown"
            (animate.enter)="motion().enter($event)" (animate.leave)="motion().leave($event)">
            @for (week of weeks(); track week.key) {
              <div class="lc-event-calendar__week" role="row">
                @for (cell of week.cells; track $index) {
                  @if (cell) {
                    <div class="lc-event-calendar__cell" role="gridcell" [attr.data-date]="cell.date" [attr.aria-selected]="cell.selected"
                      [class.lc-event-calendar__cell--outside]="cell.outside" [class.lc-event-calendar__cell--weekend]="cell.weekend">
                      <button type="button" class="lc-event-calendar__day" [class.lc-event-calendar__day--today]="cell.today"
                        [class.lc-event-calendar__day--selected]="cell.selected" [tabindex]="cell.selected ? 0 : -1" [attr.aria-label]="cell.name"
                        [attr.aria-current]="cell.today ? 'date' : null" (click)="activate(cell, $event)">
                        <span class="lc-event-calendar__number" aria-hidden="true">{{ cell.number }}</span>
                        <span class="lc-event-calendar__marks" aria-hidden="true">
                          @for (line of cell.lines; track line.id) {
                            <span [class]="'lc-event-calendar__line lc-event-calendar__tone--' + line.themeColor" [style.grid-row]="line.lane + 3"
                              [class.lc-event-calendar__line--starts]="line.starts" [class.lc-event-calendar__line--ends]="line.ends"
                              [class.lc-event-calendar__line--solid]="line.solid" [class.lc-event-calendar__mark--square]="line.square"></span>
                          }
                          <span class="lc-event-calendar__dots">
                            @for (dot of cell.dots; track dot.id) {
                              @if (dot.icon) {
                                <lc-icon [name]="dot.icon" [class]="'lc-event-calendar__dot-icon lc-event-calendar__tone--' + dot.themeColor" />
                              } @else {
                                <span [class]="'lc-event-calendar__dot lc-event-calendar__tone--' + dot.themeColor"
                                  [class.lc-event-calendar__dot--solid]="dot.solid" [class.lc-event-calendar__mark--square]="dot.square"></span>
                              }
                            }
                            @if (cell.overflow) {
                              <span class="lc-event-calendar__overflow">+</span>
                            }
                          </span>
                        </span>
                      </button>
                      <div class="lc-event-calendar__events">
                        @if (loading()) {
                          <lc-skeleton shape="rect" />
                        }
                        @for (bar of cell.bars; track bar.id) {
                          <button type="button" [class]="'lc-event-calendar__event lc-event-calendar__tone--' + bar.themeColor" [style.--_lane]="bar.lane"
                            [style.--_span]="bar.head ? bar.span : 1" [class.lc-event-calendar__event--rest]="!bar.head" [class.lc-event-calendar__event--solid]="bar.solid"
                            [class.lc-event-calendar__mark--square]="bar.square" [class.lc-event-calendar__event--before]="bar.context.continuesBefore"
                            [class.lc-event-calendar__event--after]="bar.context.continuesAfter" [class.lc-event-calendar__event--current]="bar.id === currentId()"
                            [class.lc-event-calendar__event--focused]="bar.head && ringed() === week.key + bar.id"
                            [attr.data-event-id]="bar.id" [attr.data-continues-before]="bar.context.continuesBefore"
                            [attr.data-continues-after]="bar.context.continuesAfter" [attr.aria-current]="bar.id === currentId() ? 'true' : null"
                            [attr.aria-label]="bar.name" [tabindex]="cell.selected ? 0 : -1" (click)="pick(bar, $event)"
                            (focus)="ringed.set(bar.head ? null : week.key + bar.id)" (blur)="ringed.set(null)">
                            <lc-calendar-event-content [context]="bar.context" [custom]="custom()" [icon]="bar.icon" [time]="bar.time" />
                          </button>
                        }
                      </div>
                      @if (cell.hidden) {
                        <button type="button" class="lc-event-calendar__more" [attr.aria-label]="cell.moreName" [tabindex]="cell.selected ? 0 : -1"
                          (click)="activate(cell, $event)">+{{ cell.hidden }}</button>
                      }
                    </div>
                  } @else {
                    <div class="lc-event-calendar__cell" role="gridcell"></div>
                  }
                }
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
  styleUrls: ['./event-shared.css', './month-view.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LcCalendarMonthComponent<T = unknown> {
  /** Événements lus ; vide pendant le chargement. */
  readonly items = input.required<readonly CalendarItem<T>[]>();
  readonly loading = input.required<boolean>();
  readonly busy = input.required<boolean>();
  readonly today = input.required<string>();
  /** Jour choisi, valide : son mois est affiché. */
  readonly date = input.required<string>();
  readonly maxRows = input.required<number>();
  readonly currentId = input.required<string | null>();
  readonly custom = input<TemplateRef<LcCalendarEventContext>>();
  readonly ariaLabel = input.required<string>();
  /** Glissement d'un mois à l'autre, tenu par le composant public. */
  readonly motion = input.required<{ enter(event: AnimationCallbackEvent): void; leave(event: AnimationCallbackEvent): void }>();

  readonly dayActivate = output<LcCalendarDaySelect<T>>();
  readonly eventPick = output<LcCalendarEventSelect<T>>();
  /** Déplacement au clavier : appliqué par le composant public à son jour, en avance sur `date` tant que le rendu n'a pas suivi. */
  readonly dateRequest = output<(from: string) => string>();
  /** La grille a changé de taille : le focus est à vérifier. */
  readonly resized = output<void>();

  protected readonly labels = inject(LC_LABELS);
  private readonly locale = inject(LC_LOCALE).locale;
  private readonly texts = new EventTexts(this.locale, this.labels);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');
  private readonly probe = viewChild.required<ElementRef<HTMLElement>>('probe');

  protected readonly weekdays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(lcAddDays(MONDAY, index));
    const format = (weekday: 'narrow' | 'short' | 'long') => new Intl.DateTimeFormat(this.locale, { weekday, timeZone: 'UTC' }).format(date);
    return { narrow: format('narrow'), short: format('short'), long: format('long') };
  });

  protected readonly month = computed(() => this.date().slice(0, 7));
  private readonly grid = computed(() => monthWeeks(`${this.month()}-01`));
  private readonly layout = computed(() => layoutMonth(this.items(), this.grid(), this.locale));

  /** Rangées que la hauteur permet ; `null` sans mesure (rendu serveur, jsdom). */
  private readonly fitting = signal<number | null>(null);
  private readonly rows = computed(() => Math.min(this.maxRows(), this.fitting() ?? this.maxRows()));

  protected readonly weeks = computed<Week<T>[]>(() =>
    this.layout().map((days, index) => ({
      key: this.grid()[index].find((day) => day !== null)!,
      cells: days.map((day) => this.cell(day)),
    })),
  );

  /** Barre cernée quand le focus est sur l'un de ses boutons masqués. */
  protected readonly ringed = signal<string | null>(null);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => {
        this.measure();
        this.resized.emit();
      });
      observer.observe(this.body().nativeElement);
      observer.observe(this.probe().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    afterRenderEffect(() => {
      this.weeks();
      untracked(() => {
        this.measure();
        this.resized.emit();
      });
    });
  }

  private cell(day: DayLayout<T>): Cell<T> | null {
    const { date, segments } = day;
    if (date === null) return null;
    const utc = new Date(date);
    const long = this.texts.date(date);
    const rows = this.rows();
    const hidden = segments.filter((segment) => segment.lane >= rows).length;
    const multi = segments.filter((segment) => segment.item.from !== segment.item.to);
    const single = segments.filter((segment) => segment.item.from === segment.item.to);
    return {
      date,
      number: utc.getUTCDate(),
      name: this.loading() ? long : `${long}, ${this.labels.eventCalendarCount(segments.length)}`,
      outside: date.slice(0, 7) !== this.month(),
      weekend: utc.getUTCDay() === 0 || utc.getUTCDay() === 6,
      today: date === this.today(),
      selected: date === this.date(),
      events: segments.map((segment) => segment.item.event),
      bars: segments.filter((segment) => segment.lane < rows).map((segment) => bar(segment, this.texts)),
      hidden,
      moreName: this.labels.eventCalendarMore(hidden, long),
      lines: multi
        .filter((segment) => segment.lane < NARROW_MARKS)
        .map((segment) => ({ ...look(segment.item.event), lane: segment.lane, starts: segment.item.from === date, ends: segment.item.to === date })),
      dots: single.slice(0, NARROW_MARKS).map((segment) => look(segment.item.event)),
      overflow: single.length > NARROW_MARKS || multi.some((segment) => segment.lane >= NARROW_MARKS),
    };
  }

  protected activate(cell: Cell<T>, click: Event): void {
    this.dayActivate.emit({ date: cell.date, events: cell.events, origin: click.currentTarget as HTMLElement });
  }

  protected pick(bar: Bar<T>, click: Event): void {
    this.eventPick.emit({ event: bar.event, origin: click.currentTarget as HTMLElement });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || !(event.target as Element).matches('.lc-event-calendar__day')) return;
    const weekday = (date: string) => (new Date(date).getUTCDay() + 6) % 7;
    const page = (direction: number) => (date: string) => lcAddMonths(date, direction * (event.shiftKey ? 12 : 1));
    const moves: Record<string, (date: string) => string> = {
      ArrowLeft: (date) => lcAddDays(date, -1),
      ArrowRight: (date) => lcAddDays(date, 1),
      ArrowUp: (date) => lcAddDays(date, -7),
      ArrowDown: (date) => lcAddDays(date, 7),
      Home: (date) => lcAddDays(date, -weekday(date)),
      End: (date) => lcAddDays(date, 6 - weekday(date)),
      PageUp: page(-1),
      PageDown: page(1),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    this.dateRequest.emit(move);
  }

  /** Rangées qui tiennent sous le numéro : la sonde a la hauteur d'une rangée et de son écart. */
  measure(): void {
    const box = this.host.querySelector<HTMLElement>(`[data-month="${this.month()}"] .lc-event-calendar__events`);
    const probe = this.probe().nativeElement;
    const step = probe.offsetHeight;
    const available = box?.clientHeight ?? 0;
    // 1 px de marge : les hauteurs lues sont arrondies à l'entier.
    this.fitting.set(step > 0 && available > 0 ? Math.floor((available + (parseFloat(getComputedStyle(probe).paddingTop) || 0) + 1) / step) : null);
  }
}
