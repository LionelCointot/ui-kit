import {
  AnimationCallbackEvent,
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  Injector,
  Signal,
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
  LcPinch,
  lcAddDays,
  lcAddMonths,
  lcAnimate,
  lcDataState,
  lcFlipPlay,
  lcFlipRead,
  lcIsValidIsoDate,
  lcPrefersReducedMotion,
  lcWatchPinch,
  localDateToIso,
} from '@lionelcointot/ui-angular';
import { CalendarEditing, Spot } from './calendar-editing';
import { LcCalendarEventDirective } from './calendar-event.directive';
import { LcCalendarHoursComponent } from './hours-view.component';
import { FlowZoom, ZoomStart } from './flow-zoom';
import { CalendarItem, monthWeeks, readEvents, rowsBetween } from './month-layout';
import { LcCalendarMonthComponent } from './month-view.component';
import { DayPin, LcCalendarMonthsComponent } from './months-view.component';
import { LcCalendarPagerComponent } from './pager.component';
import { EventMotion, eventsTravel, playAdded, readRemoved } from './event-motion';
import { Departure, ViewZoom, playZoom, readDeparture } from './view-zoom';
import { LcCalendarWeekStripComponent } from './week-strip.component';
import { ViewScrub } from './view-scrub';
import { QUIET, WheelGesture, WheelMove, canScroll, nearest } from './zoom-gesture';
import { LcCalendarZoomStageComponent, ZoomAim, ZoomScene } from './zoom-stage.component';
import {
  LcCalendarCreateRequest,
  LcCalendarDaySelect,
  LcCalendarDensity,
  LcCalendarEvent,
  LcCalendarEventMove,
  LcCalendarEventSelect,
  LcCalendarRange,
  LcCalendarView,
} from './types';

const DEFAULT_MAX_PER_DAY = 3;
const MINUTE = 60_000;
/** Du plus large au plus précis. */
const LEVELS: readonly LcCalendarView[] = ['month', 'week', 'day'];
/** Calendrier étroit : 40 rem de large ou moins, comme dans les requêtes de conteneur des vues. */
const NARROW_REM = 40;
/** Ce que montre une case, du plus large au plus précis : les repos du zoom avant la grille d'heures. */
const DENSITIES: readonly LcCalendarDensity[] = ['dots', 'bars', 'titles'];
/** Rangées visibles au plus serré, borne dépassée comprise. */
const REACH = 9;
/** Rangées préparées de part et d'autre du milieu de l'écran : assez pour un pincement posé n'importe où. */
const SCENE = 10;
/** Silence (ms) après lequel la vue est au repos, et l'image du prochain zoom se prépare. */
const REST = 250;
/** En deçà (px), le pointeur n'a pas bougé depuis le dernier zoom : il vise toujours le même jour. */
const STILL = 4;

/** Ce qui a le focus dans une vue : le défileur, le bouton de niveau, un jour, son en-tête, un « + n » ou un événement. */
interface Held {
  readonly element: HTMLElement;
  readonly date: string;
  readonly kind: 'scroller' | 'up' | 'day' | 'head' | 'strip' | 'more' | 'event';
  readonly id: string | undefined;
}

const KINDS: readonly (readonly [string, Held['kind']])[] = [
  ['.lc-event-calendar__hours', 'scroller'],
  ['.lc-event-calendar__up', 'up'],
  ['.lc-event-calendar__day', 'day'],
  ['.lc-event-calendar__head', 'head'],
  ['.lc-event-calendar__strip-day', 'strip'],
  ['.lc-event-calendar__more', 'more'],
  ['.lc-event-calendar__event', 'event'],
];

/** Écart du titre qui glisse, du côté de `direction`. */
const titleOffset = (direction: number): string => `calc(${direction} * var(--lc-sys-motion-offset-lg)) 0`;

/** Jour et minutes depuis minuit, à l'heure du fuseau donné ; sans lui, ou refusé, à celle de l'appareil. */
function clockOf(now: Date, timeZone: string | undefined): { date: string; minutes: number; valid: boolean } {
  const device = { date: localDateToIso(now), minutes: now.getHours() * 60 + now.getMinutes() };
  if (!timeZone) return { ...device, valid: true };
  try {
    const format = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    const part = Object.fromEntries(format.formatToParts(now).map(({ type, value }) => [type, value]));
    return { date: `${part['year']}-${part['month']}-${part['day']}`, minutes: Number(part['hour']) * 60 + Number(part['minute']), valid: true };
  } catch {
    return { ...device, valid: false };
  }
}

/** Lundi à dimanche de la semaine de `date`, `null` hors des années traitées. */
function weekOf(date: string): (string | null)[] {
  const monday = (new Date(date).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, index) => {
    const day = lcAddDays(date, index - monday);
    return lcIsValidIsoDate(day) ? day : null;
  });
}

/**
 * Calendrier d'événements : mois, semaine ou jour. L'application donne les événements et leur dessin ; le composant place,
 * fait naviguer et dit ce que l'on a touché. `date` est à la fois le jour choisi et celui du clavier.
 * Aucun geste n'est le seul chemin : avec `creatable`, l'application fournit un bouton « Ajouter » et son formulaire ;
 * avec `movable`, le changement de date dans le détail (WCAG 2.5.7).
 */
@Component({
  selector: 'lc-event-calendar',
  imports: [
    LcCalendarHoursComponent,
    LcCalendarMonthComponent,
    LcCalendarMonthsComponent,
    LcCalendarPagerComponent,
    LcCalendarWeekStripComponent,
    LcCalendarZoomStageComponent,
    LcButtonComponent,
    LcIconComponent,
  ],
  template: `
    <span class="lc-visually-hidden" aria-live="polite">{{ announced() }}</span>
    <span #rem class="lc-event-calendar__rem" aria-hidden="true"></span>
    @if (header()) {
      <div class="lc-event-calendar__header">
        <div class="lc-event-calendar__heading">
          @if (above()) {
            <button lcButton fillMode="flat" themeColor="neutral" iconOnly type="button" class="lc-event-calendar__up" [attr.aria-label]="levelName()" (click)="goUp()">
              <lc-icon name="chevron-left" />
            </button>
          }
          <div #titleBox class="lc-event-calendar__title" aria-hidden="true">
            @for (text of [heading()]; track text) {
              <span (animate.enter)="enterTitle($event)" (animate.leave)="leaveTitle($event)">{{ text }}</span>
            }
          </div>
        </div>
        <div class="lc-event-calendar__actions">
          <div class="lc-event-calendar__nav">
            <button lcButton fillMode="flat" themeColor="neutral" iconOnly type="button" [attr.aria-label]="stepNames().previous"
              [disabled]="!canStep(-1)" (click)="shift(-1, $event)">
              <lc-icon name="chevron-left" />
            </button>
            <button lcButton fillMode="outline" themeColor="neutral" type="button" (click)="goToday()">{{ labels.dateToday }}</button>
            <button lcButton fillMode="flat" themeColor="neutral" iconOnly type="button" [attr.aria-label]="stepNames().next"
              [disabled]="!canStep(1)" (click)="shift(1, $event)">
              <lc-icon name="chevron-right" />
            </button>
          </div>
          <ng-content select="[lcCalendarActions]" />
        </div>
      </div>
    }
    @if (flowing()) {
      <lc-calendar-months data-period="month:flow" (animate.leave)="leaveView($event)" [attr.aria-busy]="loading() || stale() ? 'true' : null" [items]="drafted()"
        [loading]="state() === 'loading'" [busy]="loading() || stale()" [today]="today()" [date]="current()" [density]="density()" [pin]="pin()"
        (dayActivate)="activate($event)" (dateRequest)="reach($event)" (read)="readMonth.set($event)" (stopped)="stoppedMonth.set($event); prepare()"
        (settled)="settle($event)" (range)="flowRange.set($event.from + '/' + $event.to)" (resized)="restoreFocus()" />
    } @else if (level() === 'month') {
      <lc-calendar-month (animate.leave)="leaveView($event)" [ariaLabel]="ariaLabel()" [items]="drafted()" [draft]="creation()" [loading]="state() === 'loading'" [busy]="loading() || stale()"
        [today]="today()" [date]="current()" [maxRows]="maxRows()" [currentId]="currentId()" [custom]="custom()?.template" [motion]="motion"
        (dayActivate)="activate($event)" (eventPick)="eventSelect.emit($event)" (dateRequest)="reach($event)" (resized)="restoreFocus()" />
    } @else if (paged()) {
      <div class="lc-event-calendar__periods" (animate.leave)="leaveView($event)">
        <lc-calendar-week-strip [date]="current()" [today]="today()" (pick)="choose($event)" (dateRequest)="reach($event)" />
        <lc-calendar-pager [pages]="nearDays()" [current]="current()" period="day:flow" (turned)="turnDay($event)" (touchstart)="align()">
          <ng-template let-day>
            <lc-calendar-hours view="day" [dates]="[day]" [around]="nearDays()" [held]="heldHour()"[week]="week()" [items]="drafted()" [draft]="creation()"
              [loading]="state() === 'loading'" [busy]="state() === 'loading' || loading() || stale()" [today]="today()" [date]="current()" [now]="now()"
              [dayStart]="dayStart()" [dayEnd]="dayEnd()" [maxRows]="maxRows()" [currentId]="currentId()" [custom]="custom()?.template"
              [label]="ariaLabel() + ', ' + dayName(day)" (dayActivate)="activate($event)" (eventPick)="eventSelect.emit($event)"
              (dateRequest)="reach($event)" (resized)="restoreFocus()" />
          </ng-template>
        </lc-calendar-pager>
      </div>
    } @else {
      <div class="lc-event-calendar__periods" (animate.leave)="leaveView($event)">
        @for (shown of [period()]; track shown) {
          <lc-calendar-hours [attr.data-period]="shown" (animate.enter)="enter($event)" (animate.leave)="leave($event)" [view]="hoursView()"
            [dates]="dates()" [week]="week()" [items]="drafted()" [draft]="creation()" [loading]="state() === 'loading'" [busy]="state() === 'loading' || loading() || stale()"
            [today]="today()" [date]="current()" [now]="now()" [dayStart]="dayStart()" [dayEnd]="dayEnd()" [maxRows]="maxRows()"
            [currentId]="currentId()" [custom]="custom()?.template" [label]="ariaLabel() + ', ' + title()" (dayActivate)="activate($event)"
            (eventPick)="eventSelect.emit($event)" (headActivate)="openDay($event)" (dateRequest)="reach($event)" (resized)="restoreFocus()" />
        }
      </div>
    }
    @if (staged(); as stage) {
      <lc-calendar-zoom-stage [scene]="stage.scene" [aim]="stage.aim" [date]="stage.chosen" [today]="today()" [now]="now()" [dayStart]="dayStart()" [dayEnd]="dayEnd()" [maxRows]="maxRows()"
        [currentId]="currentId()" [custom]="custom()?.template" />
    }
  `,
  styleUrl: './event-calendar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'lc-event-calendar',
    '[class.lc-event-calendar--flowing]': 'flowing()',
    '[class.lc-event-calendar--paged]': 'paged()',
    '[class.lc-event-calendar--zoomable]': 'zoomable()',
    '[class.lc-event-calendar--zooming]': 'zooming()',
    '[class.lc-event-calendar--editable]': 'creatable() || movable()',
    '[class.lc-event-calendar--dragging]': 'editing.draft()',
    '(pointerdown)': 'editing.pointerDown($event)',
    '(click)': 'onClick($event)',
    '(dblclick)': 'editing.doubleClick($event, clicked)',
  },
})
export class LcEventCalendarComponent<T = unknown> {
  readonly events = input<readonly LcCalendarEvent<T>[] | null | undefined>([]);
  /** Jour choisi et jour du clavier, `AAAA-MM-JJ` ; la période affichée le contient toujours. */
  readonly date = model<string>(localDateToIso(new Date()));
  readonly view = model<LcCalendarView>('month');
  /** Niveaux que le composant atteint lui-même : bouton de niveau, gestes, en-tête d'un jour. `view` écrite n'est pas limitée. */
  readonly views = input<readonly LcCalendarView[]>(LEVELS);
  /** Molette, pavé tactile et pincement : la vue suit le geste, puis se pose ; de côté, la période voisine. */
  readonly zoomable = input(false, { transform: booleanAttribute });
  /** Niveaux que le geste traverse ; par défaut ceux de `views`, sans la semaine quand les mois se suivent : ses colonnes y coupent les titres. */
  readonly zoomViews = input<readonly LcCalendarView[]>();
  /** Tirer dans le vide, double clic ou appui long au doigt : `createRequest`. */
  readonly creatable = input(false, { transform: booleanAttribute });
  /** Tirer un événement à la souris : `eventMove`. Un événement `movable: false` reste fixe. */
  readonly movable = input(false, { transform: booleanAttribute });
  /** Fuseau IANA (« Europe/Paris ») des événements, pour « aujourd'hui » et l'heure actuelle ; sinon celui de l'appareil. */
  readonly timeZone = input<string>();
  /** Part de la journée montrée à l'ouverture de la semaine et du jour, en heures entières. */
  readonly dayStart = input(8);
  readonly dayEnd = input(19);
  readonly ariaLabel = input.required<string>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly stale = input(false, { transform: booleanAttribute });
  /** Plafond de rangées par case et dans la bande ; au mois, il y en a moins si la hauteur manque. */
  readonly maxPerDay = input(DEFAULT_MAX_PER_DAY);
  /** Événement ouvert dans le volet de l'application. */
  readonly currentId = input<string | null>(null);
  /** `false` : la grille seule. */
  readonly header = input(true, { transform: booleanAttribute });

  /** Sur un calendrier étroit (40 rem ou moins), les mois se suivent de haut en bas. */
  readonly continuous = input(false, { transform: booleanAttribute });
  /** Ce que montre une case quand les mois se suivent ; le zoom la change. */
  readonly density = model<LcCalendarDensity>('dots');

  /** Premier jour du mois lu, à l'ouverture puis à chaque changement : pour un titre tenu par la page. */
  readonly shownMonthChange = output<string>();
  /** À chaque activation d'un jour au mois, ou d'un « + n ». */
  readonly daySelect = output<LcCalendarDaySelect<T>>();
  readonly eventSelect = output<LcCalendarEventSelect<T>>();
  /** Plage proposée par un geste ; rien n'est créé par le calendrier. */
  readonly createRequest = output<LcCalendarCreateRequest>();
  /** Événement déplacé au geste : il revient à sa place si l'application ne change pas `events` tout de suite. Changer `events` ici même, avant la réponse du serveur, sinon il revient puis repart. */
  readonly eventMove = output<LcCalendarEventMove<T>>();
  /** Jours à charger : à l'affichage, puis à chaque changement. */
  readonly rangeChange = output<LcCalendarRange>();

  protected readonly custom = contentChild(LcCalendarEventDirective);
  protected readonly labels = inject(LC_LABELS);
  private readonly locale = inject(LC_LOCALE).locale;
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly monthView = viewChild(LcCalendarMonthComponent);
  private readonly monthsView = viewChild(LcCalendarMonthsComponent);
  private readonly rem = viewChild.required<ElementRef<HTMLElement>>('rem');
  private readonly stage = viewChild(LcCalendarZoomStageComponent);
  private readonly application = inject(ApplicationRef);
  private readonly titleBox = viewChild<ElementRef<HTMLElement>>('titleBox');

  protected readonly narrow = signal(false);
  /** La vue voisine qu'un geste découvre, et le jour visé : affichés avant que `view` et `date` changent, au lâcher. */
  private readonly preview = signal<{ readonly view: LcCalendarView; readonly date: string } | null>(null);
  /** La vue affichée. */
  protected readonly level = computed(() => this.preview()?.view ?? this.view());
  protected readonly flowing = computed(() => this.level() === 'month' && this.continuous() && this.narrow());
  /** Le jour d'un calendrier étroit : la bande des sept jours, et des pages qu'on glisse. */
  protected readonly paged = computed(() => this.level() === 'day' && this.narrow());
  /** La veille, le jour et le lendemain. */
  protected readonly nearDays = computed(() => [-1, 0, 1].map((days) => lcAddDays(this.current(), days)).filter((day) => lcIsValidIsoDate(day)));
  /** Heure en haut, commune aux pages ; reprise à `dayStart` quand on revient à la vue jour. */
  protected readonly heldHour = computed(() => (this.paged(), { hour: null as number | null }));
  /** Mois lu, et celui de l'arrêt, quand les mois se suivent. */
  protected readonly readMonth = linkedSignal(() => (this.flowing(), null as string | null));
  protected readonly stoppedMonth = linkedSignal(() => this.current().slice(0, 7));
  protected readonly flowRange = linkedSignal(() => (this.flowing(), null as string | null));

  // En UTC, comme les dates calculées : les mêmes jours et les mêmes noms sous tous les fuseaux.
  private readonly fullDate = new Intl.DateTimeFormat(this.locale, { dateStyle: 'full', timeZone: 'UTC' });
  private readonly monthTitle = new Intl.DateTimeFormat(this.locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  private readonly weekTitle = new Intl.DateTimeFormat(this.locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  protected readonly today = signal(localDateToIso(new Date()));
  protected readonly now = signal(clockOf(new Date(), undefined).minutes);
  protected readonly current = computed(() => this.preview()?.date ?? (lcIsValidIsoDate(this.date()) ? this.date() : this.today()));
  protected readonly week = computed(() => weekOf(this.current()));
  protected readonly hoursView = computed(() => (this.level() === 'day' ? 'day' : 'week'));
  protected readonly dates = computed(() => (this.level() === 'day' ? [this.current()] : this.week()));
  private readonly firstDay = computed(() => this.week().find((day) => day !== null)!);
  private readonly lastDay = computed(() => this.week().filter((day) => day !== null).pop()!);
  /** Vue et période affichées : ce qui glisse, et ce qui dit qu'un élément est parti. */
  protected readonly period = computed(() => {
    const view = this.level();
    if (this.flowing()) return 'month:flow';
    if (this.paged()) return 'day:flow';
    return `${view}:${view === 'month' ? this.current().slice(0, 7) : view === 'week' ? this.firstDay() : this.current()}`;
  });

  /** Ce que le calendrier dit au dehors : inchangé tant qu'un geste tient une vue qu'il peut encore quitter. */
  private settled(read: () => string): Signal<string> {
    return linkedSignal<{ readonly value: string; readonly held: boolean }, string>({
      source: () => ({ value: read(), held: this.preview() !== null }),
      computation: ({ value, held }, previous) => (held && previous ? previous.value : value),
    });
  }

  private monthOfTitle(month: string): string {
    return this.monthTitle.format(new Date(`${month}-01`));
  }

  protected readonly title = computed(() => {
    if (this.flowing()) return this.monthOfTitle(this.readMonth() ?? this.current().slice(0, 7));
    if (this.level() === 'month') return this.monthName();
    if (this.level() === 'week') return this.weekName();
    return this.dayName(this.current());
  });

  /** Le titre écrit : seulement ce que la vue ne montre pas déjà (nom des mois qui se suivent, jours de la semaine ou de la bande). L'annonce, elle, dit tout. */
  protected readonly heading = computed(() => {
    if (this.flowing()) return (this.readMonth() ?? this.current()).slice(0, 4);
    if (this.level() === 'week') return this.monthTitle.formatRange(new Date(this.firstDay()), new Date(this.lastDay()));
    return this.paged() ? this.monthName() : this.title();
  });

  protected dayName(date: string): string {
    const day = this.fullDate.format(new Date(date));
    return day.charAt(0).toLocaleUpperCase(this.locale) + day.slice(1);
  }
  /** Une seule annonce ; quand les mois se suivent, à l'arrêt seulement. */
  protected readonly announced = this.settled(() => (this.flowing() ? this.monthOfTitle(this.stoppedMonth()) : this.title()));
  /** Niveau où mène le bouton de niveau. */
  protected readonly above = computed(() => LEVELS.slice(0, LEVELS.indexOf(this.level())).filter((view) => this.views().includes(view)).pop());
  protected readonly levelName = computed(() => (this.above() === 'week' ? this.weekName() : this.monthName()));
  private readonly monthName = computed(() => this.monthOfTitle(this.current().slice(0, 7)));
  private readonly weekName = computed(() => this.weekTitle.formatRange(new Date(this.firstDay()), new Date(this.lastDay())));

  protected readonly stepNames = computed(() => {
    const labels = this.labels;
    if (this.level() === 'week') return { previous: labels.eventCalendarPreviousWeek, next: labels.eventCalendarNextWeek };
    if (this.level() === 'day') return { previous: labels.eventCalendarPreviousDay, next: labels.eventCalendarNextDay };
    return { previous: labels.datePreviousMonth, next: labels.dateNextMonth };
  });

  /** Une chaîne : `rangeChange` ne part que quand les jours changent. */
  private readonly range = this.settled(() => {
    // En pages, la veille et le lendemain arrivent sous le doigt : leurs événements sont à charger aussi.
    if (this.paged()) return `${this.nearDays()[0]}/${this.nearDays().at(-1)}`;
    if (this.level() === 'day') return `${this.current()}/${this.current()}`;
    if (this.level() === 'week') return `${this.firstDay()}/${this.lastDay()}`;
    const flow = this.flowing() ? this.flowRange() : null;
    if (flow) return flow;
    const days = monthWeeks(this.current())
      .flat()
      .filter((day): day is string => day !== null);
    return `${days[0]}/${days[days.length - 1]}`;
  });

  private readonly parsed = computed(() => readEvents(this.events() ?? []));
  protected readonly state = computed(() => lcDataState(this.events(), this.loading()));
  protected readonly items = computed(() => (this.state() === 'loading' ? [] : this.parsed().items));
  protected readonly editing = new CalendarEditing<T>({
    host: this.host,
    creatable: () => this.creatable(),
    movable: () => this.movable(),
    spot: (x, y) => this.spot(x, y),
    item: (id) => this.items().find((item) => item.event.id === id),
    create: (request) => this.createRequest.emit(request),
    move: (move) => this.eventMove.emit(move),
    lift: (id, element, x, y) => this.liftEvent(id, element, x, y),
    follow: (id, dx, dy) => this.eventMotion.follow(id, dx, dy),
    release: (id) => this.releaseEvent(id),
  });
  private readonly eventMotion = new EventMotion(this.host);
  /** L'événement dont le double suit la main. */
  private readonly carried = signal<string | null>(null);
  /** L'événement qu'on vient de lâcher, le temps du rendu : son double se pose tout seul. */
  private released: string | null = null;
  /** Les événements montrés : celui qu'on déplace est à sa place provisoire. */
  protected readonly drafted = computed(() => {
    const draft = this.editing.draft();
    const items = this.items();
    if (!draft?.id) return items;
    const { id, start, end } = draft;
    return items.map((item) => (item.event.id === id ? { ...(readEvents([{ ...item.event, start, end }]).items[0] ?? item), held: this.carried() === id } : item));
  });
  /** La plage qu'on crée. */
  protected readonly creation = computed(() => {
    const draft = this.editing.draft();
    return draft && !draft.id ? draft : null;
  });
  /** Jour du dernier premier clic. */
  protected clicked: string | undefined;
  protected readonly maxRows = computed(() => {
    const asked = this.maxPerDay();
    return Number.isInteger(asked) && asked >= 1 ? asked : DEFAULT_MAX_PER_DAY;
  });

  /** Sens du dernier changement de période : 0 à l'affichage et au changement de vue, qui ne bougent pas. */
  private readonly direction = linkedSignal<string, number>({
    source: this.period,
    computation: (period, previous) => {
      if (!previous || previous.source.split(':')[0] !== period.split(':')[0]) return 0;
      return period > previous.source ? 1 : -1;
    },
  });
  /** Sens du titre : celui de la période ; 0 quand la vue change (fondu seul), `null` à l'affichage et au passage à l'étroit, où rien ne joue. */
  private readonly titleDirection = linkedSignal<{ readonly view: LcCalendarView; readonly narrow: boolean; readonly at: string }, number | null>({
    source: () => ({ view: this.level(), narrow: this.narrow(), at: (this.flowing() && this.readMonth()) || this.current() }),
    computation: (now, previous) => {
      if (!previous || previous.source.narrow !== now.narrow) return null;
      if (previous.source.view !== now.view) return 0;
      return now.at > previous.source.at ? 1 : -1;
    },
  });
  protected readonly motion = {
    enter: (event: AnimationCallbackEvent) => this.enter(event),
    leave: (event: AnimationCallbackEvent) => this.leave(event),
  };

  /** Gardé tant que le focus n'est pas parti ailleurs : un nœud retiré ou déplacé le perd sans le donner à personne. */
  private held: Held | null = null;
  /** Jour et vue du dernier rendu : servent à voir qu'ils ont changé. */
  private rendered: { readonly date: string; readonly view: LcCalendarView } | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);

    const shownMonth = this.settled(() => (this.level() !== 'month' ? '' : (this.flowing() && this.readMonth()) || this.current().slice(0, 7)));
    effect(() => {
      const month = shownMonth();
      if (month) untracked(() => this.shownMonthChange.emit(`${month}-01`));
    });

    afterNextRender(() => {
      // Sans mise en page (rendu serveur, jsdom), la largeur est nulle : le calendrier reste large.
      const read = () => {
        const width = this.host.clientWidth;
        const rem = parseFloat(getComputedStyle(this.document.documentElement).fontSize) || 16;
        this.narrow.set(width > 0 && width <= NARROW_REM * rem);
      };
      read();
      if (typeof ResizeObserver === 'undefined') return;
      // La sonde suit la taille du texte, qui déplace le seuil sans changer la largeur.
      const observer = new ResizeObserver(read);
      observer.observe(this.host);
      observer.observe(this.rem().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });

    destroyRef.onDestroy(() => {
      this.dropDoubles();
      this.editing.stop();
      this.zoom?.stop();
      this.destroyed = true;
      this.scrub.destroy();
      this.flow.stop();
      clearTimeout(this.preparing);
      clearTimeout(this.silence);
    });

    // La direction se lit à chaque période, même sans animation, pour comparer à la précédente.
    effect(() => (this.direction(), this.titleDirection()));
    // Un effet passe avant le rendu : l'ancienne vue est encore à l'écran, d'où que vienne le changement (geste, bouton, jour touché, adresse).
    let shown: { readonly view: LcCalendarView; readonly period: string } | undefined;
    effect(() => {
      const [view, period] = [this.level(), this.period()];
      this.current(); // quand les jours ou les mois se suivent, la période reste la même
      const before = shown;
      shown = { view, period };
      untracked(() => {
        if (before && before.view !== view) return this.openView(before.period);
        if (this.zooming()) return;
        // Le jour ou la période change pendant un zoom : la vue est à sa place avant de glisser.
        this.zoom?.stop();
        if (before && before.period !== period) this.dropDoubles();
        // Passage à l'étroit ou au large : l'ancienne disposition ne compte plus, même le temps qu'Angular la retire.
        if (before && before.period.endsWith(':flow') !== period.endsWith(':flow')) this.hide(this.viewRoot(before.period), before.period);
      });
    });
    let known: { readonly items: readonly CalendarItem<T>[]; readonly period: string; readonly loading: boolean } | undefined;
    effect(() => {
      const before = known;
      known = { items: this.items(), period: this.period(), loading: this.state() === 'loading' };
      const { items, period, loading } = known;
      // Une autre période, ou une première lecture : tout est nouveau, rien n'a bougé.
      if (before && !before.loading && !loading && before.period === period && before.items !== items) untracked(() => this.eventsChanged(before.items, items));
    });
    // Pendant qu'on tire, le double écrit les heures de la place proposée.
    effect(() => {
      const draft = this.editing.draft();
      const id = untracked(this.carried);
      if (draft && id) afterNextRender(() => this.eventMotion.write(id, this.shownEvents().get(id)?.[0]), { injector: this.injector });
    });
    effect(() => {
      const [from, to] = this.range().split('/');
      untracked(() => {
        this.readClock();
        this.rangeChange.emit({ from, to });
      });
    });

    // Écoutés sur la fenêtre : un geste parti hors du calendrier doit se voir dès son début.
    effect((onCleanup) => {
      const view = this.document.defaultView;
      if (!this.zoomable() || !view) return;
      const wheel = (event: WheelEvent) => this.onWheel(event);
      view.addEventListener('wheel', wheel, { passive: false });
      const unwatch = lcWatchPinch(this.host, this.pinch);
      onCleanup(() => {
        view.removeEventListener('wheel', wheel);
        unwatch();
        // Coupé pendant un geste : sa fin n'arrivera plus.
        queueMicrotask(() => this.abandon());
      });
    });

    // `view`, `date` ou `density` changent pendant que les doigts tiennent l'image : cela vient de l'application, qui a le dernier mot.
    effect(() => {
      this.view();
      this.date();
      this.density();
      // Après le rendu en cours : abandonner rend la vue de départ tout de suite.
      if (untracked(() => this.flow.following || this.scrub.active)) queueMicrotask(() => this.abandon());
    });

    // Ce que l'image du prochain zoom montre a changé : elle se prépare de nouveau, au repos.
    effect(() => {
      this.zoomable();
      this.seamless();
      this.items();
      this.current();
      this.density();
      untracked(() => this.prepare());
    });

    effect(() => {
      this.timeZone();
      untracked(() => this.readClock());
    });

    // L'heure avance à chaque minute pleine, seulement quand elle est montrée.
    effect((onCleanup) => {
      if (this.level() === 'month' || !this.dates().includes(this.today())) return;
      let timer: ReturnType<typeof setTimeout>;
      const wait = () =>
        (timer = setTimeout(() => {
          this.readClock();
          wait();
        }, MINUTE - (Date.now() % MINUTE)));
      wait();
      onCleanup(() => clearTimeout(timer));
    });

    // Le focus ne part « ailleurs » que s'il arrive sur un autre élément, ou sur un appui hors de celui qui l'a.
    const onFocusIn = (event: Event) => (this.held = this.hold(event.target as HTMLElement));
    const onPointerDown = (event: Event) => {
      if (this.held && !this.held.element.contains(event.target as Node)) this.held = null;
    };
    const onVisibility = () => this.readClock();
    this.document.addEventListener('focusin', onFocusIn);
    this.document.addEventListener('pointerdown', onPointerDown, true);
    this.document.addEventListener('visibilitychange', onVisibility);
    destroyRef.onDestroy(() => {
      this.document.removeEventListener('focusin', onFocusIn);
      this.document.removeEventListener('pointerdown', onPointerDown, true);
      this.document.removeEventListener('visibilitychange', onVisibility);
    });

    afterRenderEffect(() => {
      this.level();
      this.current();
      this.items();
      this.state();
      this.maxRows();
      untracked(() => this.restoreFocus());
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

  private readClock(): void {
    const { date, minutes, valid } = clockOf(new Date(), this.timeZone());
    this.today.set(date);
    this.now.set(minutes);
    if (!valid && isDevMode()) console.warn(`[lc-event-calendar] \`timeZone\` inconnu, heure de l'appareil : ${this.timeZone()}`);
  }

  /** Le jour de la période voisine, `direction` valant -1 ou 1. */
  private stepTarget(direction: number): string {
    if (this.level() === 'month') return lcAddMonths(this.current(), direction);
    return lcAddDays(this.current(), direction * (this.level() === 'week' ? 7 : 1));
  }

  protected canStep(direction: number): boolean {
    if (this.level() !== 'month') return lcIsValidIsoDate(this.stepTarget(direction));
    const month = this.current().slice(0, 7);
    return direction < 0 ? month > '1000-01' : month < '9999-12';
  }

  protected shift(direction: number, click: Event): void {
    this.choose(this.stepTarget(direction));
    const button = click.currentTarget as HTMLButtonElement;
    afterNextRender(
      () => {
        if (button.disabled) this.fallback(this.current())?.focus();
      },
      { injector: this.injector },
    );
  }

  protected goToday(): void {
    this.readClock();
    // Déjà choisi, mais peut-être défilé hors de l'écran.
    if (this.today() === this.current()) this.monthsView()?.bring();
    this.choose(this.today());
  }

  /** Le défilement s'est arrêté ailleurs : la date suit, sans défiler ni déplacer le focus. */
  protected settle(date: string): void {
    this.rendered = { date, view: this.level() };
    this.choose(date);
  }

  protected goUp(): void {
    const level = this.above();
    if (level) this.zoomTo(level);
  }

  protected openDay(date: string): void {
    if (this.views().includes('day')) this.zoomTo('day', date);
    else this.choose(date);
  }

  protected onClick(event: MouseEvent): void {
    if (event.detail === 1) this.clicked = (event.target as Element).closest<HTMLElement>('[data-date]')?.dataset['date'];
  }

  /** La case ou la colonne sous ce point, ou la plus proche ; dans la grille d'heures, les minutes à cette hauteur. */
  private spot(x: number, y: number): Spot | undefined {
    const element = nearest(this.dayElements(), x, y);
    if (!element) return undefined;
    const date = element.dataset['date']!;
    if (!element.matches('.lc-event-calendar__column')) return { date, minutes: null, element };
    const box = element.getBoundingClientRect();
    return { date, element, minutes: box.height ? Math.min(1, Math.max(0, (y - box.top) / box.height)) * 24 * 60 : 0 };
  }

  private zoomTo(view: LcCalendarView, date?: string): void {
    if (date) this.choose(date);
    this.view.set(view);
  }

  /** La vue qui part, relevée avant le rendu ; `aside` : l'élément sorti du flux ; `done` : ce qui attend la fin de son départ. */
  private departure: (Departure & { readonly aside: HTMLElement; readonly done: (() => void)[] }) | null = null;
  private zoom: ViewZoom | null = null;

  /** Boutons visibles des événements de la période, par identifiant. */
  private shownEvents(): Map<string, HTMLElement[]> {
    const shown = new Map<string, HTMLElement[]>();
    const period = `[data-period="${this.period()}"]`;
    for (const element of this.host.querySelectorAll<HTMLElement>(`${period} .lc-event-calendar__event[data-event-id]:not(.lc-event-calendar__event--rest)`)) {
      const frame = element.closest('.lc-event-calendar__hours')?.getBoundingClientRect();
      const { top, bottom } = element.getBoundingClientRect();
      if (frame && (bottom <= frame.top || top >= frame.bottom)) continue; // défilé hors de la grille
      const id = element.dataset['eventId']!;
      shown.set(id, [...(shown.get(id) ?? []), element]);
    }
    return shown;
  }

  private liftEvent(id: string, element: HTMLElement, x: number, y: number): void {
    if (!eventsTravel(this.host)) return;
    this.carried.set(id);
    this.eventMotion.lift(id, element, x, y);
  }

  /** La vue ou la période change : plus de double. Un geste en cours continue sans lui, l'événement se montre à la place proposée. */
  private dropDoubles(): void {
    this.carried.set(null);
    this.eventMotion.drop();
  }

  /** Lâché : l'application a reçu le déplacement, ou va le recevoir ; après le rendu, l'événement est à sa nouvelle place, ou toujours à l'ancienne. */
  private releaseEvent(id: string): void {
    if (this.carried() !== id) return;
    const startOf = () => this.items().find((item) => item.event.id === id)?.event.start;
    const before = startOf();
    this.carried.set(null);
    this.released = id;
    afterNextRender(
      () => {
        this.released = null;
        this.eventMotion.land(id, this.shownEvents().get(id), startOf() === before ? 'enter' : 'normal');
      },
      { injector: this.injector },
    );
  }

  /** L'application a déplacé, retiré ou ajouté des événements de la période affichée. Appelé avant le rendu : les anciens sont encore à l'écran. */
  private eventsChanged(before: readonly CalendarItem<T>[], after: readonly CalendarItem<T>[]): void {
    if (typeof this.host.animate !== 'function') return;
    const byId = (items: readonly CalendarItem<T>[]) => new Map(items.map(({ event }) => [event.id, event]));
    const [was, now] = [byId(before), byId(after)];
    const shown = this.shownEvents();
    const removed = [...was.keys()].filter((id) => !now.has(id)).flatMap((id) => shown.get(id) ?? []).map(readRemoved);
    const arriving = [...now.keys()].filter((id) => !was.has(id));
    const alone = arriving.length === 1;
    const moved: string[] = [];
    for (const [id, { start, end }] of now) {
      const old = was.get(id);
      if (!old || id === this.released || id === this.carried() || (old.start === start && old.end === end)) continue;
      const [element] = shown.get(id) ?? [];
      if (!element || !eventsTravel(this.host)) arriving.push(id);
      else {
        this.eventMotion.take(id, element);
        moved.push(id);
      }
    }
    if (!removed.length && !arriving.length && !moved.length) return;
    const places = lcFlipRead([...shown.values()].flat());
    afterNextRender(
      () => {
        const placed = this.shownEvents();
        // Les voisins qui montent, descendent ou se resserrent glissent aussi.
        lcFlipPlay(places, lcFlipRead([...placed].filter(([id]) => !moved.includes(id)).flatMap(([, elements]) => elements)));
        for (const play of removed) play();
        for (const id of moved) this.eventMotion.land(id, placed.get(id), 'enter');
        for (const id of arriving) placed.get(id)?.forEach((element) => playAdded(element, alone));
      },
      { injector: this.injector },
    );
  }

  /** L'élément qui porte la vue d'une période. */
  private viewRoot(period: string): HTMLElement | null {
    const part = this.host.querySelector<HTMLElement>(`[data-period="${period}"]`);
    return part?.closest<HTMLElement>('lc-calendar-month, lc-calendar-months, lc-calendar-hours[data-period], .lc-event-calendar__periods') ?? null;
  }

  /** L'ancienne vue ne prend plus de place, même le temps qu'Angular la retire : la nouvelle se mesure seule. */
  private hide(root: HTMLElement | null, period: string): void {
    if (root) this.leavingBox(root, period).style.display = 'none';
  }

  /** Ce qui part avec la vue de `period`. De la semaine au jour, sur un calendrier large, la boîte des périodes reste : seules les heures partent. */
  private leavingBox(root: HTMLElement, period: string): HTMLElement {
    const periods = root.closest<HTMLElement>('.lc-event-calendar__periods');
    return !periods || (period !== 'day:flow' && this.level() !== 'month' && !this.paged()) ? root : periods;
  }

  /** Le zoom d'une vue à l'autre (`view-zoom.ts`). Appelé avant le rendu : la vue de `period` est encore à l'écran. */
  private openView(period: string): void {
    const root = this.viewRoot(period);
    // Sous l'image d'un zoom qui suit les doigts, ou revenue d'où le geste était parti, la vue change sans mouvement.
    const silent = this.zooming() || this.returning;
    const from = root && !silent && typeof root.animate === 'function' ? readDeparture(root, period) : null;
    if (silent) this.hide(root, period);
    this.zoom?.stop();
    this.dropDoubles();
    const title = this.titleBox()?.nativeElement;
    // Le bord du début de ligne : l'autre dépend de la longueur du titre.
    const startOf = (element: HTMLElement) => element.getBoundingClientRect()[getComputedStyle(element).direction === 'rtl' ? 'right' : 'left'];
    const start = title && startOf(title);
    const departure = from && { ...from, done: [], aside: this.setAside(from, period) };
    this.departure = departure;
    afterNextRender(
      () => {
        // Le bouton de niveau arrive ou s'en va : le titre glisse à sa place.
        const shift = title && start !== undefined ? start - startOf(title) : 0;
        if (shift) lcAnimate(title!, [{ transform: `translateX(${shift}px)` }, { transform: 'none' }], { duration: 'enter', easing: 'stack' });
        // Une fois tous les rendus de ce tour faits (rangées mesurées, ancienne vue mise de côté), avant l'image.
        if (departure) queueMicrotask(() => this.playView(departure));
      },
      { injector: this.injector },
    );
  }

  /** La vue qui part quitte le flux avant le rendu : la nouvelle se mesure seule, sans mettre l'ancienne en page avec elle (jusqu'à 200 ms sur un téléphone lent). */
  private setAside({ root, rect }: Departure, period: string): HTMLElement {
    // Elle glissait encore vers sa place : `rect` compte déjà le chemin qui restait.
    this.entering.get(root)?.cancel();
    const element = this.leavingBox(root, period);
    const frame = element.parentElement!.closest<HTMLElement>('.lc-event-calendar__periods') ?? this.host;
    const { top, left } = frame.getBoundingClientRect();
    Object.assign(element.style, {
      position: 'absolute', inset: 'auto', contain: 'strict', top: `${rect.top - top - frame.clientTop}px`, left: `${rect.left - left - frame.clientLeft}px`,
      width: `${rect.width}px`, height: `${rect.height}px`,
      // Rien de son contenu n'est mis en page tant que la nouvelle se mesure ; ses défilements restent.
      contentVisibility: 'hidden',
    });
    return element;
  }

  private playView(departure: NonNullable<typeof this.departure>): void {
    if (this.departure === departure) this.departure = null;
    const root = this.viewRoot(this.period());
    if (!root || this.departure) return departure.done.forEach((complete) => complete());
    this.zoom = playZoom(departure, root, this.period(), this.current(), this.preview() !== null);
    departure.aside.style.contentVisibility = '';
    void this.zoom.left.then(() => departure.done.forEach((complete) => complete()));
  }

  /** L'ancienne vue reste le temps que le zoom la vide. */
  protected leaveView(event: AnimationCallbackEvent): void {
    const { departure } = this;
    if (!departure) return event.animationComplete();
    const element = event.target as HTMLElement;
    this.retire(element);
    for (const node of [element, ...element.querySelectorAll<HTMLElement>('[data-period]')]) node.dataset['period'] = 'left';
    departure.done.push(event.animationComplete);
  }

  /** Les cases du mois ou les colonnes de la période affichée. */
  private dayElements(): HTMLElement[] {
    const period = `[data-period="${this.period()}"]`;
    return Array.from(this.host.querySelectorAll<HTMLElement>(`${period} [role=gridcell][data-date], ${period} .lc-event-calendar__column[data-date]`));
  }

  private readonly gesture = new WheelGesture();
  /** Position du pointeur au dernier zoom. */
  private aimed: { readonly x: number; readonly y: number } | null = null;

  private onWheel(event: WheelEvent): void {
    const target = event.target as Element;
    const still = this.aimed !== null && Math.hypot(event.clientX - this.aimed.x, event.clientY - this.aimed.y) < STILL;
    // `still` : la vue a changé sous un pointeur immobile, le geste suivant vise toujours le calendrier.
    const inside = !event.defaultPrevented && !this.editing.busy && (still || this.host.contains(target));
    const can = (move: WheelMove): boolean => {
      if (!event.ctrlKey && canScroll(target, move)) return false;
      if (move === 'before' || move === 'after') return this.canStep(move === 'after' ? 1 : -1);
      const direction = move === 'in' ? 1 : -1;
      return this.neighbour(direction) !== undefined || this.nextDensity(direction) !== undefined;
    };
    const read = this.gesture.read(event, inside, can);
    if (!read) return;
    const spot = { x: event.clientX, y: event.clientY, time: performance.now() };
    if ('pull' in read) return this.pull(read.pull, spot, still);
    const { move } = read;
    if (move === 'before' || move === 'after') return this.choose(this.stepTarget(move === 'after' ? 1 : -1));
    this.aimed = spot;
    const direction = move === 'in' ? 1 : -1;
    if (this.seamless() && !lcPrefersReducedMotion()) this.flow.notch(spot, direction, () => this.zoomStart(spot.x, spot.y));
    else this.step(direction, still ? undefined : this.dayAt(spot.x, spot.y));
  }

  private destroyed = false;

  /** Le geste en cours s'arrête sans rien changer. */
  private abandon(): void {
    if (this.destroyed) return;
    clearTimeout(this.silence);
    this.silence = undefined;
    this.scrub.settle();
    this.flow.stop();
  }

  /** Silence attendu pour finir un geste de molette ou de pavé, qui ne dit pas quand les doigts se lèvent. */
  private silence: ReturnType<typeof setTimeout> | undefined;

  private pull(change: number, spot: LcPinch, still: boolean): void {
    const end = () => {
      clearTimeout(this.silence);
      this.silence = undefined;
      this.pinch.end(performance.now());
    };
    if (this.silence === undefined) this.pinch.start(spot, still);
    this.aimed = spot;
    this.pinch.move(spot, change);
    clearTimeout(this.silence);
    this.silence = setTimeout(end, QUIET);
    // Arrivé au bout, l'inertie du pavé n'a plus rien à faire.
    if (!this.scrub.complete) return;
    this.gesture.finish();
    end();
  }

  /** L'image du zoom : en cours, ou prête pour le prochain (`waiting`) ; `chosen` : le jour choisi à son départ. */
  protected readonly staged = signal<{ readonly scene: ZoomScene; readonly aim: ZoomAim; readonly chosen: string; readonly waiting: boolean } | null>(null);
  protected readonly zooming = computed(() => this.staged()?.waiting === false);
  /** Où le dernier zoom a posé la suite des mois. */
  protected readonly pin = signal<DayPin | null>(null);
  /** Hauteur de la suite des mois, la dernière fois qu'elle était affichée. */
  private flowHeight = 0;
  /** Niveaux que le geste traverse. */
  private readonly levels = computed(() => {
    const asked = this.zoomViews() ?? this.views().filter((view) => view !== 'week' || !this.continuous() || !this.narrow());
    return LEVELS.filter((view) => asked.includes(view));
  });
  /** Le geste va des points à la grille d'heures, et retour, sans changer de vue en route. */
  private readonly seamless = computed(() => {
    if (!this.continuous() || !this.narrow() || !this.levels().includes('month')) return false;
    return this.level() === 'month' || this.neighbour(-1) === 'month';
  });

  /** Niveau voisin que le geste atteint : plus précis (1) ou plus large (-1). */
  private neighbour(direction: number): LcCalendarView | undefined {
    const at = LEVELS.indexOf(this.level());
    const reached = (view: LcCalendarView) => this.levels().includes(view);
    return direction > 0 ? LEVELS.slice(at + 1).find(reached) : LEVELS.slice(0, at).filter(reached).pop();
  }

  /** La densité voisine, quand les mois se suivent. */
  private nextDensity(direction: number): LcCalendarDensity | undefined {
    return this.flowing() ? DENSITIES[DENSITIES.indexOf(this.density()) + direction] : undefined;
  }

  /** D'un repos à son voisin, d'un coup : un cran de molette, ou un geste en mouvement réduit. */
  private step(direction: number, date: string | undefined): void {
    const density = this.nextDensity(direction);
    const view = this.neighbour(direction);
    if (density) {
      this.density.set(density);
      const root = this.viewRoot(this.period());
      if (root) lcAnimate(root, [{ opacity: 0 }, { opacity: 1 }], { duration: 'normal', easing: 'standard' });
    } else if (view) this.zoomTo(view, direction > 0 ? date : undefined);
  }

  /** La vue revient sans mouvement d'où le geste était parti. */
  private returning = false;
  /** Où le geste est parti, et l'heure que la grille montrait. */
  private departed: { readonly x: number; readonly y: number; readonly still: boolean; direction: number; top: number } | null = null;

  /** Hors des mois qui se suivent, le geste tient le trajet d'une vue à sa voisine. */
  private readonly scrub = new ViewScrub({
    open: (direction) => {
      const { x, y, still } = this.departed!;
      this.departed!.direction = direction;
      // De la semaine aux mois qui se suivent : c'est leur image qui suit les doigts.
      if (direction < 0 && this.seamless() && !lcPrefersReducedMotion()) {
        this.flow.grab({ y, time: performance.now() }, () => this.zoomStart(x, y));
        return false;
      }
      const view = this.neighbour(direction);
      if (lcPrefersReducedMotion()) return !!view || !!this.nextDensity(direction);
      if (!view) return false;
      this.departed!.top = this.inPeriod('.lc-event-calendar__hours')?.scrollTop ?? 0;
      this.preview.set({ view, date: (direction > 0 && !still ? this.dayAt(x, y) : undefined) ?? this.current() });
      this.application.tick();
      return true;
    },
    zoom: () => (this.preview() ? this.zoom : null),
    commit: () => {
      const preview = this.preview();
      if (!preview) return this.step(this.departed!.direction, this.departed!.still ? undefined : this.dayAt(this.departed!.x, this.departed!.y));
      this.date.set(preview.date);
      this.view.set(preview.view);
      this.preview.set(null);
    },
    cancel: () => {
      if (!this.preview()) return;
      this.returning = true;
      this.preview.set(null);
      this.application.tick();
      this.returning = false;
      // La vue de départ est neuve : elle reprend l'heure qu'elle montrait.
      const hours = this.inPeriod('.lc-event-calendar__hours');
      if (hours) hours.scrollTop = this.departed!.top;
    },
  });

  private readonly flow = new FlowZoom({
    open: (start) => {
      this.zoom?.stop();
      this.dropDoubles();
      this.stage()?.wake();
      this.staged.set({ scene: this.scene(start, Math.max(...start.reach)), aim: start, chosen: this.current(), waiting: false });
      // Tout de suite : l'image doit être peinte avant le premier déplacement.
      this.application.tick();
      return this.stage()!;
    },
    land: (rest, start, top) => {
      if (rest < DENSITIES.length) {
        this.pin.set({ day: start.aimed, offset: top });
        this.density.set(DENSITIES[rest]);
        this.view.set('month');
      } else {
        // Zoomer choisit le jour visé ; ressortir garde celui d'avant.
        if (this.level() === 'month') this.stage()?.picked.set(start.aimed);
        this.zoomTo(this.staged()!.scene.pane!, this.level() === 'month' ? start.aimed : undefined);
      }
      return new Promise<void>((resolve) => afterNextRender(() => resolve(), { injector: this.injector }));
    },
    close: () => {
      // L'en-tête a pu changer de hauteur avec la vue (précédent et suivant à la semaine) : elle glisse à sa place.
      const root = this.viewRoot(this.period());
      const { scene } = this.staged()!;
      const shift = root ? scene.top + this.host.clientTop + this.host.getBoundingClientRect().top - root.getBoundingClientRect().top : 0;
      this.staged.set(null);
      // La suite des mois a pris sa place : rouverte plus tard, elle ne doit pas y revenir.
      this.pin.set(null);
      this.prepare();
      if (root && Math.abs(shift) > 1) lcAnimate(root, [{ transform: `translateY(${shift}px)` }, { transform: 'none' }], { duration: 'normal', easing: 'stack' });
    },
  });

  private preparing: ReturnType<typeof setTimeout> | undefined;
  /** Au toucher, l'image du prochain pincement se prépare une fois la vue au repos : la bâtir quand les doigts se posent figerait deux ou trois images. */
  protected prepare(): void {
    clearTimeout(this.preparing);
    const view = this.document.defaultView;
    if (!this.zoomable() || !this.seamless() || !view?.matchMedia?.('(pointer: coarse)').matches || lcPrefersReducedMotion()) return;
    // Sans lui, l'image qui attend serait peinte : elle se bâtira au premier contact.
    if (!view.CSS?.supports('content-visibility', 'hidden')) return;
    this.preparing = setTimeout(() => {
      if (this.zooming()) return;
      const box = this.host.getBoundingClientRect();
      const start = this.zoomStart(box.left + box.width / 2, box.top + box.height / 2);
      if (!start) return;
      const scene = this.scene(start, SCENE);
      if (scene === this.staged()?.scene) return;
      this.stage()?.wake();
      this.staged.set({ scene, aim: start, chosen: this.current(), waiting: true });
      this.application.tick();
      this.stage()?.sleep();
    }, REST);
  }

  /** La scène d'un zoom : celle qui attend si elle convient encore, sinon une neuve autour de cette semaine. */
  private scene(start: ZoomStart, reach: number): ZoomScene {
    const host = this.host.getBoundingClientRect();
    const box = this.viewRoot(this.period())!.getBoundingClientRect();
    if (this.flowing()) this.flowHeight = box.height;
    const level = this.level() === 'month' ? this.neighbour(1) : this.level();
    const scene: ZoomScene = {
      pane: level === 'week' || level === 'day' ? level : null,
      top: box.top - host.top - this.host.clientTop,
      height: this.flowHeight || box.height,
      middle: start,
      reach,
      items: this.items(),
    };
    const ready = this.staged()?.scene;
    if (!ready || ready.pane !== scene.pane || ready.top !== scene.top || ready.height !== scene.height || ready.items !== scene.items) return scene;
    const away = rowsBetween(ready.middle, start);
    return away - start.reach[0] >= -ready.reach && away + start.reach[1] <= ready.reach ? ready : scene;
  }

  /** La vue affichée, relevée au départ d'un geste à cet endroit. */
  private zoomStart(x: number, y: number): ZoomStart | null {
    const root = this.viewRoot(this.period());
    const months = this.flowing() ? this.monthsView() : undefined;
    const aimed = months ? this.dayAt(x, y) : this.current();
    if (!root || !aimed) return null;
    const box = root.getBoundingClientRect();
    // Selon la hauteur des doigts, le geste découvre plus de semaines avant ou après la leur.
    const above = Math.min(1, Math.max(0, (y - box.top) / (this.flowHeight || box.height)));
    return {
      aimed,
      month: aimed.slice(0, 7),
      week: monthWeeks(aimed).findIndex((days) => days.includes(aimed)),
      rest: months ? DENSITIES.indexOf(this.density()) : DENSITIES.length,
      top: months?.offsetOf(aimed) ?? null,
      hour: months ? null : this.heldHour().hour,
      reach: [Math.ceil(REACH * above) + 2, Math.ceil(REACH * (1 - above)) + 2],
    };
  }

  private readonly pinch = {
    start: (pinch: LcPinch, still = false) => {
      this.editing.stop();
      // Des mois qui se suivent au jour, l'image suit tout de suite ; une semaine entre les deux attend de savoir où va le geste.
      const ahead = this.seamless() && !(this.level() === 'week' && this.neighbour(1));
      if (this.flow.active || (ahead && !lcPrefersReducedMotion())) this.flow.grab(pinch, () => this.zoomStart(pinch.x, pinch.y));
      else {
        this.departed = { x: pinch.x, y: pinch.y, still, direction: 0, top: 0 };
        this.scrub.grab(pinch.time);
      }
    },
    move: (pinch: LcPinch, change: number) => (this.flow.active ? this.flow.pull(change, pinch) : this.scrub.pull(change, pinch.time)),
    end: (time: number) => (this.flow.active ? this.flow.drop(time) : this.scrub.drop(time)),
    touch: (down: boolean) => this.flow.hold(down),
  };

  private dayAt(x: number, y: number): string | undefined {
    return nearest(this.dayElements(), x, y)?.dataset['date'];
  }

  protected turnDay(direction: number): void {
    this.choose(lcAddDays(this.current(), direction));
  }

  /** Avant de glisser : les pages voisines montrent la même heure en haut. */
  protected align(): void {
    const [...scrollers] = this.host.querySelectorAll<HTMLElement>('.lc-event-calendar__hours');
    const shown = scrollers.find((scroller) => scroller.closest('[data-period="day:flow"]'));
    if (shown) for (const scroller of scrollers) if (scroller !== shown) scroller.scrollTop = shown.scrollTop;
  }

  protected choose(date: string): void {
    if (date !== this.date()) this.date.set(date);
  }

  /** Jour atteint par le clavier. */
  protected reach(move: (from: string) => string): void {
    const date = move(this.current());
    if (!lcIsValidIsoDate(date)) return;
    this.choose(date);
    // Quand les mois se suivent, c'est la suite qui amène le jour à l'écran.
    afterNextRender(() => this.fallback(date)?.focus({ preventScroll: this.flowing() }), { injector: this.injector });
  }

  protected activate({ date, events, origin }: LcCalendarDaySelect<T>): void {
    const changesMonth = this.level() === 'month' && !this.flowing() && date.slice(0, 7) !== this.current().slice(0, 7);
    this.choose(date);
    if (!changesMonth) {
      this.daySelect.emit({ date, events, origin });
      return;
    }
    // La case touchée disparaît avec son mois : le focus et l'origine passent au même jour du mois affiché.
    afterNextRender(
      () => {
        const shown = this.fallback(date);
        shown?.focus();
        if (shown) this.daySelect.emit({ date, events, origin: shown });
      },
      { injector: this.injector },
    );
  }

  /** La vue de la période affichée : l'ancienne, encore là le temps de sortir, porte un autre `data-period`. */
  private inPeriod(selector: string): HTMLElement | null {
    return this.host.querySelector<HTMLElement>(`[data-period="${this.period()}"] ${selector}`);
  }

  /** Où va le focus quand sa place n'est plus : le bouton du jour, son en-tête, ou le défileur. */
  private fallback(date: string): HTMLElement | null {
    if (this.level() === 'day') {
      const strip = this.held?.kind === 'strip' ? this.inPeriod(`.lc-event-calendar__strip-day[data-date="${date}"]`) : null;
      return strip ?? this.inPeriod('.lc-event-calendar__hours');
    }
    return this.inPeriod(this.level() === 'week' ? `.lc-event-calendar__head[data-date="${date}"]` : `[data-date="${date}"] .lc-event-calendar__day`);
  }

  private hold(element: HTMLElement): Held | null {
    const kind = this.host.contains(element) ? KINDS.find(([selector]) => element.matches(selector))?.[1] : undefined;
    if (!kind) return null;
    const date = element.closest<HTMLElement>('[data-date]')?.dataset['date'] ?? this.current();
    return { element, date, kind, id: element.dataset['eventId'] };
  }

  /** Retiré, parti avec sa période, ou masqué par le calendrier étroit. */
  private gone(element: HTMLElement): boolean {
    const period = element.closest<HTMLElement>('[data-period]')?.dataset['period'];
    return !element.isConnected || (period !== undefined && period !== this.period()) || getComputedStyle(element).display === 'none';
  }

  /** L'élément qui remplace celui qui avait le focus, au même jour. */
  private successor({ date, kind, id }: Held): HTMLElement | null {
    const day = `[data-period="${this.period()}"] [data-date="${date}"]`;
    let found: HTMLElement | null | undefined = null;
    if (kind === 'more') found = this.host.querySelector<HTMLElement>(`${day} .lc-event-calendar__more`);
    if (kind === 'event') {
      found = Array.from(this.host.querySelectorAll<HTMLElement>(`${day} .lc-event-calendar__event`)).find((event) => event.dataset['eventId'] === id);
    }
    return found && !this.gone(found) ? found : null;
  }

  /** Rend le focus perdu au rendu, et le fait suivre `date` et `view` ; jamais s'il est allé ailleurs. */
  protected restoreFocus(): void {
    const date = this.current();
    const view = this.level();
    const before = this.rendered ?? { date, view };
    this.rendered = { date, view };
    const held = this.held;
    if (!held) return;
    const active = this.document.activeElement;
    if (active && active !== this.document.body && active !== held.element) return;
    const period = held.element.closest<HTMLElement>('[data-period]')?.dataset['period'];
    const newView = before.view !== view;
    // Le bouton de niveau garde le focus tant qu'il est affiché : une seconde activation monte encore d'un niveau.
    if (held.kind === 'up' && active === held.element && !this.gone(held.element)) return;
    const follow = newView || (before.date !== date && (held.kind === 'day' || held.kind === 'head' || held.kind === 'strip' ||(period !== undefined && period !== this.period())));
    if (!follow && active === held.element && !this.gone(held.element)) return;
    let next: HTMLElement | null = null;
    if (!newView && held.kind === 'scroller') next = this.inPeriod('.lc-event-calendar__hours');
    else if (!follow) next = this.successor(held);
    // Au mois, un événement retiré rend le focus au jour d'où on l'avait atteint ; à la semaine, au jour choisi.
    next ??= (!follow && view === 'month' ? this.fallback(held.date) : null) ?? this.fallback(date);
    // Rendre le focus ne déplace pas la page de la personne, qui a pu défiler.
    next?.focus({ preventScroll: true });
  }

  /** Entrées en cours, pour les arrêter quand leur période repart avant d'être arrivée. */
  private readonly entering = new WeakMap<Element, Animation>();

  /** Mouvement réduit : le glissement donne son opacité, `lcAnimate` joue le fondu à sa place. */
  private slide(element: Element, from: string, to: string, leaving = false): Animation {
    const [start, end] = lcPrefersReducedMotion() ? [Number(leaving), Number(!leaving)] : [1, 1];
    return lcAnimate(element, [{ transform: from, opacity: start }, { transform: to, opacity: end }], { duration: 'move', easing: 'stack', fill: 'both' });
  }

  /** Le titre glisse dans le sens de la période : le nouveau arrive du côté où l'on va, l'ancien part de l'autre. */
  protected enterTitle({ target, animationComplete }: AnimationCallbackEvent): void {
    const direction = this.titleDirection();
    if (direction !== null) lcAnimate(target, [{ opacity: 0, translate: titleOffset(direction) }, { opacity: 1, translate: '0 0' }], { duration: 'normal', easing: 'out' });
    animationComplete();
  }

  protected leaveTitle({ target, animationComplete }: AnimationCallbackEvent): void {
    const direction = this.titleDirection();
    if (direction === null) return animationComplete();
    const animation = lcAnimate(target, [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: titleOffset(-direction) }], { duration: 'exit', easing: 'standard', fill: 'forwards' });
    // Sans animation (rendu serveur, jsdom), l'ancien titre part tout de suite.
    if (animation.playState === 'finished') animationComplete();
    else animation.finished.then(animationComplete, animationComplete);
  }

  protected enter(event: AnimationCallbackEvent): void {
    // La période entière entre du côté où l'on va.
    if (this.direction() !== 0) {
      this.entering.set(event.target, this.slide(event.target, `translateX(${this.direction() * 100}%)`, 'translateX(0)'));
    }
    event.animationComplete();
  }

  /** Ce qui sort est un décor, hors du focus, de la lecture et des repères. */
  private retire(element: HTMLElement): void {
    element.setAttribute('inert', '');
    element.setAttribute('aria-hidden', 'true');
    element.querySelectorAll('[data-date], [data-event-id]').forEach((node) => {
      node.removeAttribute('data-date');
      node.removeAttribute('data-event-id');
    });
  }

  /** L'ancienne période sort pendant que la nouvelle entre. */
  protected leave(event: AnimationCallbackEvent): void {
    const element = event.target as HTMLElement;
    if (element === this.departure?.root) return this.leaveView(event);
    this.retire(element);
    // L'ancien mois quitte le flux : la place du nouveau change sans que la grille change de taille.
    this.monthView()?.measure();
    // Geste pendant le mouvement : il repart d'où il est, sans saut.
    const here = getComputedStyle(element).transform;
    this.entering.get(element)?.cancel();
    if (this.direction() === 0) return event.animationComplete();
    const animation = this.slide(element, here && here !== 'none' ? here : 'translateX(0)', `translateX(${this.direction() * -100}%)`, true);
    if (animation.playState === 'finished') event.animationComplete();
    else animation.finished.then(
      () => event.animationComplete(),
      () => event.animationComplete(),
    );
  }
}
