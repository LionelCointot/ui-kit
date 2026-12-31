import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  TemplateRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  isDevMode,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { LC_LABELS, LC_LOCALE, LcSkeletonComponent, LcTruncateGroupDirective, lcAddDays } from '@lionelcointot/ui-angular';
import type { Draft } from './calendar-editing';
import type { LcCalendarEventContext } from './calendar-event.directive';
import { LcCalendarEventContentComponent } from './event-content.component';
import { EventTexts, Look, look } from './event-look';
import { Block, isBandItem, layoutHours, shownEnd, shownHours } from './hours-layout';
import { CalendarItem, layoutMonth } from './month-layout';
import { Bar, LcCalendarBarsComponent, bar } from './event-bars.component';
import type { LcCalendarDaySelect, LcCalendarEvent, LcCalendarEventSelect } from './types';

/** Poids d'un jour de week-end sans événement à heure ; les autres valent 1. */
const WEEKEND_WEIGHT = 0.6;
/** Autour d'un libellé d'heure, les minutes où l'heure actuelle le couvre : la pastille est centrée sur son trait, le libellé sous le sien. */
const LABEL_COVERED = { before: 15, after: 40 };

interface Placed<T> extends Look {
  readonly block: Block<T>;
  readonly event: LcCalendarEvent<T>;
  readonly name: string;
  readonly hours: string | null;
  readonly brief: boolean;
  readonly context: LcCalendarEventContext;
  readonly held: boolean;
}

interface Day<T> {
  readonly date: string;
  readonly number: number;
  readonly weekday: string;
  readonly long: string;
  readonly name: string;
  readonly weekend: boolean;
  readonly narrow: boolean;
  readonly today: boolean;
  readonly selected: boolean;
  readonly events: readonly LcCalendarEvent<T>[];
  readonly bars: readonly Bar<T>[];
  readonly hidden: number;
  readonly moreName: string;
  readonly blocks: readonly Placed<T>[];
  /** Plage qu'on tire dans ce jour, en heures. */
  readonly drafted: { readonly start: number; readonly length: number; readonly text: string } | null;
}

const pad = (value: number): string => String(value).padStart(2, '0');

/** La semaine et le jour : un seul défileur, les en-têtes, la bande et la marge des heures y sont collés. */
@Component({
  selector: 'lc-calendar-hours',
  imports: [LcCalendarBarsComponent, LcCalendarEventContentComponent, LcSkeletonComponent, LcTruncateGroupDirective],
  template: `
    <div #scroller class="lc-event-calendar__hours" tabindex="0" role="region" [attr.aria-label]="label()" [attr.aria-busy]="busy() ? 'true' : null"
      (keydown)="onKeydown($event)" (scroll)="onScroll()" (focusin)="reveal($event.target)">
      <div class="lc-event-calendar__sheet" lcTruncateGroup [style.grid-template-columns]="tracks()">
        <div #top class="lc-event-calendar__top">
          @if (view() === 'week') {
            <span class="lc-event-calendar__corner"></span>
            @for (day of days(); track $index) {
              @if (day) {
                <button type="button" class="lc-event-calendar__head" [attr.data-date]="day.date" [class.lc-event-calendar__head--today]="day.today"
                  [class.lc-event-calendar__head--selected]="day.selected" [tabindex]="day.selected ? 0 : -1" [attr.aria-label]="day.name"
                  [attr.aria-current]="day.today ? 'date' : null" (click)="headActivate.emit(day.date)">
                  <!-- Une seule boîte, collée de côté : elle reste visible quand le jour est plus large que l'écran. -->
                  <span class="lc-event-calendar__head-label">
                    <span>{{ day.weekday }}&ngsp;</span><span class="lc-event-calendar__number">{{ day.number }}</span>
                  </span>
                </button>
              } @else {
                <span></span>
              }
            }
          }
          @if (bandRows()) {
            <span class="lc-event-calendar__corner"></span>
            @for (day of days(); track $index) {
              @if (day) {
                <div class="lc-event-calendar__band" [attr.data-date]="day.date" [style.--_rows]="bandRows()">
                  <lc-calendar-bars place="band" [bars]="day.bars" [hidden]="day.hidden" [moreName]="day.moreName" [selected]="day.selected"
                    [currentId]="currentId()" [custom]="custom()" [ringed]="ringed()" (ring)="ringed.set($event)" (eventPick)="eventPick.emit($event)"
                    (more)="more(day, $event)" />
                </div>
              } @else {
                <span></span>
              }
            }
          }
        </div>
        <div #times class="lc-event-calendar__times" aria-hidden="true">
          @for (hour of hourLabels(); track hour.hour) {
            <span [style.--_at]="hour.hour" [class.lc-event-calendar__label--covered]="hour.covered">{{ hour.text }}</span>
          }
        </div>
        @for (day of days(); track $index) {
          <div class="lc-event-calendar__column" role="group" [style.grid-column]="$index + 2" [attr.data-date]="day?.date" [attr.aria-label]="day?.long"
            [class.lc-event-calendar__column--weekend]="day?.weekend" [class.lc-event-calendar__column--today]="day?.today">
            <span class="lc-event-calendar__rules" aria-hidden="true">
              @for (hour of rules; track hour) {
                <span class="lc-event-calendar__rule" [style.--_at]="hour"></span>
              }
            </span>
            @if (day?.drafted; as range) {
              <div class="lc-event-calendar__draft" aria-hidden="true" [style.--_start]="range.start" [style.--_length]="range.length">{{ range.text }}</div>
            }
            @if (day && loading()) {
              <div class="lc-event-calendar__ghost" [style.--_at]="ghostHour()"><lc-skeleton shape="rect" /></div>
            }
            @for (placed of day?.blocks ?? []; track placed.id) {
              <button type="button" [class]="'lc-event-calendar__event lc-event-calendar__block lc-event-calendar__tone--' + placed.themeColor"
                [style.--_start]="placed.block.start / 60" [style.--_length]="(placed.block.end - placed.block.start) / 60"
                [style.--_column]="placed.block.column" [style.--_columns]="placed.block.columns" [class.lc-event-calendar__block--brief]="placed.brief"
                [class.lc-event-calendar__event--held]="placed.held" [class.lc-event-calendar__event--solid]="placed.solid" [class.lc-event-calendar__mark--square]="placed.square"
                [class.lc-event-calendar__block--before]="placed.block.continuesBefore" [class.lc-event-calendar__block--after]="placed.block.continuesAfter"
                [class.lc-event-calendar__event--current]="placed.id === currentId()" [attr.data-event-id]="placed.id"
                [attr.data-continues-before]="placed.block.continuesBefore" [attr.data-continues-after]="placed.block.continuesAfter"
                [attr.aria-current]="placed.id === currentId() ? 'true' : null" [attr.aria-label]="placed.name" [tabindex]="day!.selected ? 0 : -1"
                (click)="pick(placed.event, $event)">
                <lc-calendar-event-content [context]="placed.context" [custom]="custom()" [icon]="placed.icon" [hours]="placed.hours" [brief]="placed.brief" />
              </button>
            }
          </div>
        }
        @if (nowLine(); as line) {
          <div class="lc-event-calendar__now" aria-hidden="true" [style.--_at]="line.minutes / 60">
            <span class="lc-event-calendar__now-time">{{ line.text }}</span>
            <span class="lc-event-calendar__now-line"></span>
            <span class="lc-event-calendar__now-today" [style.grid-column]="line.column"></span>
          </div>
        }
      </div>
    </div>
  `,
  styleUrls: ['./event-shared.css', './hours-view.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LcCalendarHoursComponent<T = unknown> {
  readonly view = input.required<'week' | 'day'>();
  /** Jours montrés : sept, ou un ; `null` hors des années traitées. */
  readonly dates = input.required<readonly (string | null)[]>();
  /** Les jours de la semaine de `date`, pour l'ordre des événements d'un jour. */
  readonly week = input.required<readonly (string | null)[]>();
  /** Événements lus ; vide pendant le chargement. */
  readonly items = input.required<readonly CalendarItem<T>[]>();
  readonly loading = input.required<boolean>();
  readonly busy = input.required<boolean>();
  readonly today = input.required<string>();
  readonly date = input.required<string>();
  /** Minutes depuis minuit, heure de l'appareil. */
  readonly now = input.required<number>();
  readonly dayStart = input.required<number>();
  readonly dayEnd = input.required<number>();
  readonly maxRows = input.required<number>();
  readonly currentId = input.required<string | null>();
  /** Plage qu'on crée en tirant. */
  readonly draft = input<Draft | null>(null);
  readonly custom = input<TemplateRef<LcCalendarEventContext>>();
  /** En pages : les jours voisins aussi, pour que toutes montrent les mêmes heures. */
  readonly around = input<readonly string[] | null>(null);
  /** Heure tenue en haut, partagée entre les pages. */
  readonly held = input<{ hour: number | null }>({ hour: null });
  /** Nom du défileur : celui du calendrier et la période. */
  readonly label = input.required<string>();

  readonly dayActivate = output<LcCalendarDaySelect<T>>();
  readonly eventPick = output<LcCalendarEventSelect<T>>();
  /** En-tête d'un jour activé : la vue jour. */
  readonly headActivate = output<string>();
  /** Déplacement au clavier : appliqué par le composant public à son jour. */
  readonly dateRequest = output<(from: string) => string>();
  readonly resized = output<void>();

  private readonly labels = inject(LC_LABELS);
  private readonly locale = inject(LC_LOCALE).locale;
  private readonly texts = new EventTexts(this.locale, this.labels);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly top = viewChild.required<ElementRef<HTMLElement>>('top');
  private readonly times = viewChild.required<ElementRef<HTMLElement>>('times');
  private readonly weekdayFormat = new Intl.DateTimeFormat(this.locale, { weekday: 'short', timeZone: 'UTC' });

  protected readonly rules = Array.from({ length: 24 }, (_, hour) => hour);
  protected readonly ringed = signal<string | null>(null);

  private readonly hours = computed(() => shownHours(this.dayStart(), this.dayEnd()));
  private readonly columns = computed(() => layoutHours(this.items(), this.dates(), this.locale));
  /** Fin montrée à l'ouverture, en heures. */
  private readonly end = computed(() => {
    const around = this.around();
    return shownEnd(around ? layoutHours(this.items(), around, this.locale) : this.columns(), this.hours().end) / 60;
  });
  private readonly band = computed(() => layoutMonth(this.items().filter(isBandItem), [this.dates()], this.locale)[0]);
  /** Tous les événements de la semaine, dans l'ordre du mois. */
  private readonly all = computed(() => layoutMonth(this.items(), [this.week()], this.locale)[0]);

  /** Rangées de la bande, « + n » compris ; 0 : elle ne prend aucune place. */
  protected readonly bandRows = computed(() => {
    const lanes = this.band().flatMap((day) => day.segments.map((segment) => segment.lane + 1));
    const rows = Math.max(0, ...lanes.map((lane) => Math.min(lane, this.maxRows())));
    return rows + (lanes.some((lane) => lane > this.maxRows()) ? 1 : 0);
  });

  protected readonly days = computed<(Day<T> | null)[]>(() =>
    this.dates().map((date, index) => (date === null ? null : this.day(date, index))),
  );

  protected readonly tracks = computed(() => {
    const columns = this.days().map((day) => {
      // Un bloc garde une largeur minimale : le jour s'élargit avec le nombre de colonnes de son plus gros groupe.
      const most = Math.max(1, ...(day?.blocks ?? []).map((placed) => placed.block.columns));
      return `minmax(max(var(--_column), ${most} * var(--_block)), ${day?.narrow ? WEEKEND_WEIGHT : 1}fr)`;
    });
    return `var(--_margin) ${columns.join(' ')}`;
  });

  protected readonly nowLine = computed(() => {
    const index = this.dates().indexOf(this.today());
    if (index < 0) return null;
    const minutes = this.now();
    return { minutes, text: this.texts.time(`${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`), column: index + 2 };
  });

  protected readonly hourLabels = computed(() => {
    const now = this.nowLine()?.minutes;
    return this.rules.slice(1).map((hour) => ({
      hour,
      text: this.texts.time(`${pad(hour)}:00`),
      covered: now !== undefined && now >= hour * 60 - LABEL_COVERED.before && now <= hour * 60 + LABEL_COVERED.after,
    }));
  });

  protected readonly ghostHour = computed(() => this.hours().start + 1);

  /** Position posée par le code : un défilement qui s'y tient n'est pas un geste. */
  private placed = 0;
  private measuredHeight = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.showDate();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => {
        this.measure();
        this.resized.emit();
      });
      observer.observe(this.scroller().nativeElement);
      observer.observe(this.top().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    afterRenderEffect(() => {
      this.days();
      this.end();
      untracked(() => {
        this.measure();
        this.resized.emit();
      });
    });
    if (isDevMode()) {
      effect(() => {
        if (!this.hours().valid) {
          console.warn(`[lc-event-calendar] \`dayStart\` et \`dayEnd\` : des heures entières, 0 ≤ début < fin ≤ 24 ; reçu ${this.dayStart()} et ${this.dayEnd()}.`);
        }
      });
    }
  }

  /** Première pose dans le rendu même qui crée la grille : attendre les rappels d'après rendu la laisserait à minuit une tâche de plus. */
  ngAfterViewInit(): void {
    this.measure();
  }

  private day(date: string, index: number): Day<T> {
    const utc = new Date(date);
    const long = this.texts.date(date);
    const weekday = this.weekdayFormat.format(utc);
    const number = utc.getUTCDate();
    const events = (this.all().find((day) => day.date === date)?.segments ?? []).map((segment) => segment.item.event);
    const segments = this.band()[index].segments;
    const hidden = segments.filter((segment) => segment.lane >= this.maxRows()).length;
    const blocks = this.columns()[index];
    const weekend = utc.getUTCDay() === 0 || utc.getUTCDay() === 6;
    const selected = date === this.date();
    const name = [`${weekday} ${number}`, long];
    if (!this.loading()) name.push(this.labels.eventCalendarCount(events.length));
    if (selected) name.push(this.labels.eventCalendarSelected);
    return {
      date,
      number,
      weekday,
      long,
      name: name.join(', '),
      weekend,
      narrow: weekend && this.view() === 'week' && !blocks.length,
      today: date === this.today(),
      selected,
      events,
      bars: segments.filter((segment) => segment.lane < this.maxRows()).map((segment) => bar(segment, this.texts)),
      hidden,
      moreName: this.labels.eventCalendarMore(hidden, long),
      blocks: blocks.map((block) => this.block(block)),
      drafted: this.drafted(date),
    };
  }

  private drafted(date: string): Day<T>['drafted'] {
    const draft = this.draft();
    if (!draft?.end || draft.start.slice(0, 10) !== date) return null;
    const minutes = (moment: string) => Date.parse(`${moment}Z`) / 60_000;
    const start = (minutes(draft.start) - minutes(`${date}T00:00`)) / 60;
    const text = `${this.texts.time(draft.start.slice(11))} – ${this.texts.time(draft.end.slice(11))}`;
    return { start, length: (minutes(draft.end) - minutes(draft.start)) / 60, text };
  }

  private block(block: Block<T>): Placed<T> {
    const { item, continuesBefore, continuesAfter } = block;
    const { event } = item;
    const length = block.end - block.start;
    return {
      ...look(event),
      block,
      event,
      name: this.texts.blockName(item, length > 60),
      hours: length > 60 ? this.texts.range(item) : null,
      brief: length <= 45,
      held: !!item.held,
      context: { $implicit: event, place: 'block', continuesBefore, continuesAfter },
    };
  }

  protected pick(event: LcCalendarEvent<T>, click: Event): void {
    this.eventPick.emit({ event, origin: click.currentTarget as HTMLElement });
  }

  protected more(day: Day<T>, click: Event): void {
    this.dayActivate.emit({ date: day.date, events: day.events, origin: click.currentTarget as HTMLElement });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement;
    const weekday = (date: string) => (new Date(date).getUTCDay() + 6) % 7;
    const by = (days: number) => (date: string) => lcAddDays(date, days);
    let moves: Record<string, (date: string) => string>;
    if (target.matches('.lc-event-calendar__head')) {
      const toMonday = (date: string) => lcAddDays(date, -weekday(date));
      moves = { ArrowLeft: by(-1), ArrowRight: by(1), Home: toMonday, End: (date) => lcAddDays(date, 6 - weekday(date)), PageUp: by(-7), PageDown: by(7) };
    } else if (target === this.scroller().nativeElement && this.view() === 'day') {
      // Les flèches verticales et Page restent au défilement du navigateur.
      moves = { ArrowLeft: by(-1), ArrowRight: by(1) };
    } else return;
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    this.dateRequest.emit(move);
  }

  protected onScroll(): void {
    const scroller = this.scroller().nativeElement;
    const hour = this.times().nativeElement.offsetHeight / 24;
    // Une position rognée parce que le défileur a changé de taille n'est pas un geste.
    if (scroller.clientHeight !== this.measuredHeight) return;
    if (hour > 0 && Math.abs(scroller.scrollTop - this.placed) > 1) {
      this.placed = scroller.scrollTop;
      this.held().hour = scroller.scrollTop / hour;
    }
  }

  /** Une heure prend la place qui reste sous ce qui est collé en haut, sans descendre sous son minimum ; l'heure en haut reste la même. */
  private measure(): void {
    const scroller = this.scroller().nativeElement;
    const top = this.top().nativeElement.offsetHeight;
    scroller.style.setProperty('--_top', `${top}px`);
    const fit = (scroller.clientHeight - top) / (this.end() - this.hours().start);
    this.host.style.setProperty('--_fit', `${Math.max(0, fit)}px`);
    this.measuredHeight = scroller.clientHeight;
    const hour = this.times().nativeElement.offsetHeight / 24;
    if (hour <= 0) return;
    // Heure tenue : `dayStart` à l'ouverture, puis celle où la personne a défilé.
    scroller.scrollTop = (this.held().hour ??= this.hours().start) * hour;
    this.placed = scroller.scrollTop;
  }

  /** À l'ouverture, le jour choisi est visible de côté. */
  private showDate(): void {
    const scroller = this.scroller().nativeElement;
    const column = this.host.querySelector<HTMLElement>(`.lc-event-calendar__column[data-date="${this.date()}"]`);
    if (column && column.offsetLeft + column.offsetWidth > scroller.clientWidth) {
      scroller.scrollLeft = column.offsetLeft - this.times().nativeElement.offsetWidth;
    }
  }

  /** Un événement focalisé a son début visible, hors de ce qui est collé. */
  protected reveal(target: EventTarget | null): void {
    if (!(target instanceof HTMLElement) || !target.matches('.lc-event-calendar__block')) return;
    const scroller = this.scroller().nativeElement;
    const view = scroller.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const top = view.top + this.top().nativeElement.offsetHeight;
    const start = view.left + this.times().nativeElement.offsetWidth;
    if (box.top < top) scroller.scrollTop -= top - box.top;
    else if (box.bottom > view.bottom) scroller.scrollTop += Math.min(box.top - top, box.bottom - view.bottom);
    if (box.left < start) scroller.scrollLeft -= start - box.left;
  }
}
