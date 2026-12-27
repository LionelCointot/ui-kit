import { NgTemplateOutlet } from '@angular/common';
import {
  AnimationCallbackEvent,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  isDevMode,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  LC_LABELS,
  LC_LOCALE,
  LcButtonComponent,
  LcIconComponent,
  LcSkeletonComponent,
  LcThemeColor,
  LcTruncateGroupDirective,
  lcAddDays,
  lcAddMonths,
  lcAnimate,
  lcDataState,
  lcIsValidIsoDate,
  localDateToIso,
} from '@lionelcointot/ui-angular';
import { LcCalendarEventContext, LcCalendarEventDirective } from './calendar-event.directive';
import { CalendarItem, DayLayout, Segment, layoutMonth, monthWeeks, readEvents } from './month-layout';
import { LcCalendarDaySelect, LcCalendarEvent, LcCalendarEventSelect, LcCalendarRange } from './types';

const DEFAULT_MAX_PER_DAY = 3;
/** Points et traits d'une case étroite. */
const NARROW_MARKS = 3;
/** Un lundi, pour les noms des jours de la semaine. */
const MONDAY = '2026-01-05';

interface Look {
  readonly id: string;
  readonly themeColor: LcThemeColor;
  readonly solid: boolean;
  readonly square: boolean;
  readonly icon: string | undefined;
}

interface Bar<T> extends Look {
  readonly event: LcCalendarEvent<T>;
  readonly lane: number;
  readonly head: boolean;
  readonly span: number;
  readonly time: string | null;
  readonly name: string;
  readonly context: LcCalendarEventContext;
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
  /** Rangée de la grille des repères étroits : sous le dernier trait. */
  readonly dotsRow: number;
}

/** Ce qui a le focus dans la grille : un jour, un « + n » ou un événement (son `id`). */
interface Held {
  readonly element: HTMLElement;
  readonly date: string;
  readonly kind: 'day' | 'more' | 'event';
  readonly id: string | undefined;
}

interface Week<T> {
  readonly key: string;
  readonly cells: readonly (Cell<T> | null)[];
}

function look(event: LcCalendarEvent): Look {
  return {
    id: event.id,
    themeColor: event.themeColor ?? 'primary',
    solid: event.appearance === 'solid',
    square: event.marker === 'square',
    icon: event.icon,
  };
}

/**
 * Calendrier d'événements, au mois. L'application donne les événements et leur dessin ; le composant place,
 * fait naviguer et dit ce que l'on a touché. `date` est à la fois le jour choisi et celui du clavier.
 */
@Component({
  selector: 'lc-event-calendar',
  imports: [NgTemplateOutlet, LcButtonComponent, LcIconComponent, LcSkeletonComponent, LcTruncateGroupDirective],
  template: `
    <span class="lc-visually-hidden" aria-live="polite">{{ title() }}</span>
    @if (header()) {
      <div class="lc-event-calendar__header">
        <div class="lc-event-calendar__title" aria-hidden="true">{{ title() }}</div>
        <div class="lc-event-calendar__actions">
          <div class="lc-event-calendar__nav">
            <button lcButton fillMode="flat" themeColor="neutral" iconOnly type="button" [attr.aria-label]="labels.datePreviousMonth"
              [disabled]="month() <= '1000-01'" (click)="shift(-1, $event)">
              <lc-icon name="chevron-left" />
            </button>
            <button lcButton fillMode="outline" themeColor="neutral" type="button" (click)="goToday()">{{ labels.dateToday }}</button>
            <button lcButton fillMode="flat" themeColor="neutral" iconOnly type="button" [attr.aria-label]="labels.dateNextMonth"
              [disabled]="month() >= '9999-12'" (click)="shift(1, $event)">
              <lc-icon name="chevron-right" />
            </button>
          </div>
          <ng-content select="[lcCalendarActions]" />
        </div>
      </div>
    }
    <div class="lc-event-calendar__grid" role="grid" [attr.aria-label]="ariaLabel()" [attr.aria-busy]="loading() || stale() ? 'true' : null"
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
          <div class="lc-event-calendar__month" role="rowgroup" [attr.data-month]="shown" (animate.enter)="enter($event)" (animate.leave)="leave($event)">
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
                            <span [class]="'lc-event-calendar__line lc-event-calendar__tone--' + line.themeColor" [style.grid-row]="line.lane + 1"
                              [class.lc-event-calendar__line--starts]="line.starts" [class.lc-event-calendar__line--ends]="line.ends"
                              [class.lc-event-calendar__line--solid]="line.solid" [class.lc-event-calendar__mark--square]="line.square"></span>
                          }
                          <span class="lc-event-calendar__dots" [style.grid-row]="cell.dotsRow">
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
                        @if (state() === 'loading') {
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
                            @if (bar.icon) {
                              <lc-icon [name]="bar.icon" />
                            }
                            <span class="lc-event-calendar__text lc-truncate">
                              @if (custom(); as custom) {
                                <ng-container *ngTemplateOutlet="custom.template; context: bar.context" />
                              } @else {
                                @if (bar.time) {
                                  <span class="lc-event-calendar__time">{{ bar.time }}</span>
                                }
                                {{ bar.event.title }}
                              }
                            </span>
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
  styleUrl: './event-calendar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'lc-event-calendar' },
})
export class LcEventCalendarComponent<T = unknown> {
  readonly events = input<readonly LcCalendarEvent<T>[] | null | undefined>([]);
  /** Jour choisi et jour du clavier, `AAAA-MM-JJ` ; la période affichée le contient toujours. */
  readonly date = model<string>(localDateToIso(new Date()));
  readonly ariaLabel = input.required<string>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly stale = input(false, { transform: booleanAttribute });
  /** Plafond de rangées par case ; il y en a moins si la hauteur manque. */
  readonly maxPerDay = input(DEFAULT_MAX_PER_DAY);
  /** Événement ouvert dans le volet de l'application. */
  readonly currentId = input<string | null>(null);
  /** `false` : la grille seule. */
  readonly header = input(true, { transform: booleanAttribute });

  /** À chaque activation d'un jour ou de son « + n ». */
  readonly daySelect = output<LcCalendarDaySelect<T>>();
  readonly eventSelect = output<LcCalendarEventSelect<T>>();
  /** Jours à charger : à l'affichage, puis à chaque changement. */
  readonly rangeChange = output<LcCalendarRange>();

  protected readonly custom = contentChild(LcCalendarEventDirective);
  protected readonly labels = inject(LC_LABELS);
  private readonly locale = inject(LC_LOCALE).locale;
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');
  private readonly probe = viewChild.required<ElementRef<HTMLElement>>('probe');

  // En UTC, comme les dates calculées : les mêmes jours et les mêmes noms sous tous les fuseaux.
  private readonly fullDate = new Intl.DateTimeFormat(this.locale, { dateStyle: 'full', timeZone: 'UTC' });
  private readonly monthTitle = new Intl.DateTimeFormat(this.locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  private readonly clock = new Intl.DateTimeFormat(this.locale, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
  protected readonly weekdays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(lcAddDays(MONDAY, index));
    const format = (weekday: 'narrow' | 'short' | 'long') => new Intl.DateTimeFormat(this.locale, { weekday, timeZone: 'UTC' }).format(date);
    return { narrow: format('narrow'), short: format('short'), long: format('long') };
  });

  private readonly today = signal(localDateToIso(new Date()));
  private readonly current = computed(() => (lcIsValidIsoDate(this.date()) ? this.date() : this.today()));
  protected readonly month = computed(() => this.current().slice(0, 7));
  protected readonly title = computed(() => this.monthTitle.format(new Date(`${this.month()}-01`)));
  private readonly grid = computed(() => monthWeeks(`${this.month()}-01`));
  /** Une chaîne : `rangeChange` ne part que quand les jours changent. */
  private readonly range = computed(() => {
    const days = this.grid().flat().filter((day): day is string => day !== null);
    return `${days[0]}/${days[days.length - 1]}`;
  });

  private readonly parsed = computed(() => readEvents(this.events() ?? []));
  protected readonly state = computed(() => lcDataState(this.events(), this.loading()));
  private readonly layout = computed(() => layoutMonth(this.state() === 'loading' ? [] : this.parsed().items, this.grid(), this.locale));

  /** Rangées que la hauteur permet ; `null` sans mesure (rendu serveur, jsdom). */
  private readonly fitting = signal<number | null>(null);
  private readonly rows = computed(() => {
    const asked = this.maxPerDay();
    const max = Number.isInteger(asked) && asked >= 1 ? asked : DEFAULT_MAX_PER_DAY;
    return Math.min(max, this.fitting() ?? max);
  });

  protected readonly weeks = computed<Week<T>[]>(() =>
    this.layout().map((days, index) => ({
      key: this.grid()[index].find((day) => day !== null)!,
      cells: days.map((day) => this.cell(day)),
    })),
  );

  /** Sens du dernier changement de mois : 0 à l'affichage, qui ne bouge pas. */
  private readonly direction = linkedSignal<string, number>({
    source: this.month,
    computation: (month, previous) => (previous ? (month > previous.source ? 1 : -1) : 0),
  });

  /** Barre cernée quand le focus est sur l'un de ses boutons masqués. */
  protected readonly ringed = signal<string | null>(null);
  /** Gardé tant que le focus n'est pas parti ailleurs : un nœud retiré ou déplacé le perd sans le donner à personne. */
  private held: Held | null = null;
  /** Jour affiché au dernier rendu : sert à voir qu'il a changé. */
  private rendered: string | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);

    // La direction se lit à chaque mois, même sans animation, pour comparer au mois précédent.
    effect(() => this.direction());
    effect(() => {
      const [from, to] = this.range().split('/');
      untracked(() => {
        this.today.set(localDateToIso(new Date()));
        this.rangeChange.emit({ from, to });
      });
    });

    // Le focus ne part « ailleurs » que s'il arrive sur un autre élément, ou sur un appui hors de celui qui l'a.
    const onFocusIn = (event: Event) => (this.held = this.hold(event.target as HTMLElement));
    const onPointerDown = (event: Event) => {
      if (this.held && !this.held.element.contains(event.target as Node)) this.held = null;
    };
    this.document.addEventListener('focusin', onFocusIn);
    this.document.addEventListener('pointerdown', onPointerDown, true);
    destroyRef.onDestroy(() => {
      this.document.removeEventListener('focusin', onFocusIn);
      this.document.removeEventListener('pointerdown', onPointerDown, true);
    });

    const onVisibility =() => this.today.set(localDateToIso(new Date()));
    this.document.addEventListener('visibilitychange', onVisibility);
    destroyRef.onDestroy(() => this.document.removeEventListener('visibilitychange', onVisibility));

    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => {
        this.measure();
        this.restoreFocus(false);
      });
      observer.observe(this.body().nativeElement);
      observer.observe(this.probe().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    afterRenderEffect(() => {
      this.weeks();
      const current = this.current();
      untracked(() => {
        const moved = this.rendered !== null && this.rendered !== current;
        this.rendered = current;
        this.measure();
        this.restoreFocus(moved);
      });
    });

    if (isDevMode()) {
      effect(() => {
        const { ignored } = this.parsed();
        if (ignored.length) console.warn(`[lc-event-calendar] Événements ignorés (date ou \`id\` refusé) : ${ignored.join(', ')}`);
      });
      effect(() => {
        if (!lcIsValidIsoDate(this.date())) console.warn(`[lc-event-calendar] \`date\` doit être une date AAAA-MM-JJ valide, reçu : ${this.date()}`);
      });
      effect(() => {
        const max = this.maxPerDay();
        if (!Number.isInteger(max) || max < 1) console.warn(`[lc-event-calendar] \`maxPerDay\` doit être un entier d'au moins 1, reçu : ${max}`);
      });
    }
  }

  private cell(day: DayLayout<T>): Cell<T> | null {
    const { date, segments } = day;
    if (date === null) return null;
    const utc = new Date(date);
    const long = this.fullDate.format(utc);
    const rows = this.rows();
    const hidden = segments.filter((segment) => segment.lane >= rows).length;
    const multi = segments.filter((segment) => segment.item.from !== segment.item.to);
    const single = segments.filter((segment) => segment.item.from === segment.item.to);
    return {
      date,
      number: utc.getUTCDate(),
      name: this.state() === 'loading' ? long : `${long}, ${this.labels.eventCalendarCount(segments.length)}`,
      outside: date.slice(0, 7) !== this.month(),
      weekend: utc.getUTCDay() === 0 || utc.getUTCDay() === 6,
      today: date === this.today(),
      selected: date === this.current(),
      events: segments.map((segment) => segment.item.event),
      bars: segments.filter((segment) => segment.lane < rows).map((segment) => this.bar(segment)),
      hidden,
      moreName: this.labels.eventCalendarMore(hidden, long),
      lines: multi
        .filter((segment) => segment.lane < NARROW_MARKS)
        .map((segment) => ({ ...look(segment.item.event), lane: segment.lane, starts: segment.item.from === date, ends: segment.item.to === date })),
      dots: single.slice(0, NARROW_MARKS).map((segment) => look(segment.item.event)),
      overflow: single.length > NARROW_MARKS || multi.some((segment) => segment.lane >= NARROW_MARKS),
      // Les rangées vides au-dessus d'un trait gardent leur place : il reste à la même hauteur d'une case à l'autre.
      dotsRow: Math.max(0, ...multi.filter((segment) => segment.lane < NARROW_MARKS).map((segment) => segment.lane + 1)) + 1,
    };
  }

  private bar(segment: Segment<T>): Bar<T> {
    const { item, lane, head, span, continuesBefore, continuesAfter } = segment;
    const { event } = item;
    const time = item.time && this.time(item.time);
    return {
      ...look(event),
      event,
      lane,
      head,
      span,
      time,
      // Le nom commence par ce que la barre écrit sans gabarit (WCAG 2.5.3, commande vocale).
      name: [time ? `${time} ${event.title}` : event.title, event.description, this.when(item)].filter(Boolean).join(', '),
      context: { $implicit: event, place: 'bar', continuesBefore, continuesAfter },
    };
  }

  private time(value: string): string {
    return this.clock.format(new Date(`1970-01-01T${value}Z`));
  }

  /** Dates et heure de fin, dites après la description ; l'heure de début est déjà en tête du nom. */
  private when(item: CalendarItem): string {
    const date = (day: string) => this.fullDate.format(new Date(day));
    const period = (to: string) => `${this.labels.datePeriodFrom} ${date(item.from)} ${this.labels.datePeriodTo} ${date(to)}`;
    if (item.time === null) return item.from === item.to ? `${date(item.from)}, ${this.labels.eventCalendarAllDay}` : period(item.to);
    // Une fin à 00:00 n'occupe pas son jour, mais c'est bien lui qui est écrit.
    const dates = item.from === item.endDay ? date(item.from) : period(item.endDay);
    const instant = item.endDay === item.from && item.endTime === item.time;
    return item.endTime && !instant ? `${dates}, ${this.labels.eventCalendarEnd(this.time(item.endTime))}` : dates;
  }

  protected shift(months: number, click: Event): void {
    this.choose(lcAddMonths(this.current(), months));
    const button = click.currentTarget as HTMLButtonElement;
    afterNextRender(
      () => {
        if (button.disabled) this.focusDay(this.current());
      },
      { injector: this.injector },
    );
  }

  protected goToday(): void {
    this.today.set(localDateToIso(new Date()));
    this.choose(this.today());
  }

  private choose(date: string): void {
    if (date !== this.date()) this.date.set(date);
  }

  protected activate(cell: Cell<T>, click: Event): void {
    const { date, events } = cell;
    const changesMonth = date.slice(0, 7) !== this.month();
    this.choose(date);
    if (!changesMonth) {
      this.daySelect.emit({ date, events, origin: click.currentTarget as HTMLElement });
      return;
    }
    // La case touchée disparaît avec son mois : le focus et l'origine passent au même jour du mois affiché.
    afterNextRender(
      () => {
        const origin = this.focusDay(date);
        if (origin) this.daySelect.emit({ date, events, origin });
      },
      { injector: this.injector },
    );
  }

  protected pick(bar: Bar<T>, click: Event): void {
    this.eventSelect.emit({ event: bar.event, origin: click.currentTarget as HTMLElement });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || !(event.target as Element).matches('.lc-event-calendar__day')) return;
    const date = this.current();
    const weekday = (new Date(date).getUTCDay() + 6) % 7;
    const page = (direction: number) => lcAddMonths(date, direction * (event.shiftKey ? 12 : 1));
    const targets: Record<string, () => string> = {
      ArrowLeft: () => lcAddDays(date, -1),
      ArrowRight: () => lcAddDays(date, 1),
      ArrowUp: () => lcAddDays(date, -7),
      ArrowDown: () => lcAddDays(date, 7),
      Home: () => lcAddDays(date, -weekday),
      End: () => lcAddDays(date, 6 - weekday),
      PageUp: () => page(-1),
      PageDown: () => page(1),
    };
    const target = targets[event.key]?.();
    if (target === undefined) return;
    event.preventDefault();
    if (!lcIsValidIsoDate(target)) return;
    this.choose(target);
    afterNextRender(() => this.focusDay(target), { injector: this.injector });
  }

  /** La grille du mois affiché : l'ancien, encore là le temps de sortir, porte un autre `data-month`. */
  private inMonth<E extends Element>(selector: string): E | null {
    return this.host.querySelector<E & HTMLElement>(`[data-month="${this.month()}"] ${selector}`);
  }

  private focusDay(date: string): HTMLElement | null {
    const day = this.inMonth<HTMLElement>(`[data-date="${date}"] .lc-event-calendar__day`);
    day?.focus();
    return day;
  }

  private hold(element: HTMLElement): Held | null {
    const date = element.closest<HTMLElement>('[data-date]')?.dataset['date'];
    if (!date || !this.host.contains(element)) return null;
    const kind = element.matches('.lc-event-calendar__day') ? 'day' : element.matches('.lc-event-calendar__more') ? 'more' : 'event';
    return { element, date, kind, id: element.dataset['eventId'] };
  }

  /** Retiré, parti avec son mois, ou masqué par le calendrier étroit. */
  private gone(element: HTMLElement): boolean {
    const month = element.closest<HTMLElement>('[data-month]');
    return !element.isConnected || month?.dataset['month'] !== this.month() || getComputedStyle(element).display === 'none';
  }

  /** L'élément qui remplace celui qui avait le focus, dans la même case. */
  private successor({ date, kind, id }: Held): HTMLElement | null {
    if (kind === 'day') return null;
    const cell = this.inMonth(`[data-date="${date}"]`);
    const found =
      kind === 'more'
        ? cell?.querySelector<HTMLElement>('.lc-event-calendar__more')
        : Array.from(cell?.querySelectorAll<HTMLElement>('.lc-event-calendar__event') ?? []).find((event) => event.dataset['eventId'] === id);
    return found && !this.gone(found) ? found : null;
  }

  /** Rend le focus perdu au rendu, et le fait suivre `date` ; jamais s'il est allé ailleurs. */
  private restoreFocus(dateMoved: boolean): void {
    const held = this.held;
    if (!held) return;
    const active = this.document.activeElement;
    if (active && active !== this.document.body && active !== held.element) return;
    const month = held.element.closest<HTMLElement>('[data-month]')?.dataset['month'];
    const follow = dateMoved && (held.kind === 'day' || month !== this.month());
    if (!follow && active === held.element && !this.gone(held.element)) return;
    const next = follow ? null : this.successor(held);
    if (next) next.focus();
    else if (follow || !this.focusDay(held.date)) this.focusDay(this.current());
  }

  /** Rangées qui tiennent sous le numéro : la sonde a la hauteur d'une rangée et de son écart. */
  private measure(): void {
    const box = this.inMonth<HTMLElement>('.lc-event-calendar__events');
    const probe = this.probe().nativeElement;
    const step = probe.offsetHeight;
    const available = box?.clientHeight ?? 0;
    // 1 px de marge : les hauteurs lues sont arrondies à l'entier.
    this.fitting.set(step > 0 && available > 0 ? Math.floor((available + (parseFloat(getComputedStyle(probe).paddingTop) || 0) + 1) / step) : null);
  }

  /** Entrées en cours, pour les arrêter quand leur mois repart avant d'être arrivé. */
  private readonly entering = new WeakMap<Element, Animation>();

  private slide(element: Element, from: string, to: string): Animation {
    return lcAnimate(element, [{ transform: from }, { transform: to }], { duration: 'move', easing: 'stack', fill: 'both' });
  }

  protected enter(event: AnimationCallbackEvent): void {
    // Le mois entier entre du côté où l'on va.
    if (this.direction() !== 0) {
      this.entering.set(event.target, this.slide(event.target, `translateX(${this.direction() * 100}%)`, 'translateX(0)'));
    }
    event.animationComplete();
  }

  /** L'ancien mois sort pendant que le nouveau entre : décor, hors du focus, de la lecture et des repères. */
  protected leave(event: AnimationCallbackEvent): void {
    const element = event.target as HTMLElement;
    element.setAttribute('inert', '');
    element.setAttribute('aria-hidden', 'true');
    element.querySelectorAll('[data-date], [data-event-id]').forEach((node) => {
      node.removeAttribute('data-date');
      node.removeAttribute('data-event-id');
    });
    // L'ancien mois quitte le flux : la place du nouveau change sans que la grille change de taille.
    this.measure();
    // Geste pendant le mouvement : il repart d'où il est, sans saut.
    const here = getComputedStyle(element).transform;
    this.entering.get(element)?.cancel();
    const animation = this.slide(element, here && here !== 'none' ? here : 'translateX(0)', `translateX(${this.direction() * -100}%)`);
    if (animation.playState === 'finished') event.animationComplete();
    else animation.finished.then(
      () => event.animationComplete(),
      () => event.animationComplete(),
    );
  }
}
