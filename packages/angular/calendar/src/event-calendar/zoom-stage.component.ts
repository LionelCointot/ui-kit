import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, TemplateRef, computed, inject, input, signal } from '@angular/core';
import { LC_LOCALE, LcIconComponent, lcAddDays, lcIsValidIsoDate } from '@lionelcointot/ui-angular';
import type { LcCalendarEventContext } from './calendar-event.directive';
import { TAG_LANES, Tag, dotsOf, tagsOf } from './day-marks';
import type { Look } from './event-look';
import { LcCalendarHoursComponent } from './hours-view.component';
import { CalendarItem, layoutMonth, monthFlow, monthWeeks } from './month-layout';
import { weekdayNames } from './month-view.component';
import { LcCalendarPagerComponent } from './pager.component';
import { LcCalendarWeekStripComponent } from './week-strip.component';

/** Une semaine de la suite : son mois (`AAAA-MM`) et son rang dans ce mois. */
export interface ZoomWeek {
  readonly month: string;
  readonly week: number;
}

/** La semaine sous les doigts, et le jour visé. */
export interface ZoomAim extends ZoomWeek {
  readonly aimed: string;
}

/** Ce que l'image montre, quel que soit l'endroit où les doigts se poseront : préparé au repos. */
export interface ZoomScene {
  /** La vue au-delà des titres ; `null` : les titres sont le bout. */
  readonly pane: 'week' | 'day' | null;
  /** Place et taille de l'image, dans le calendrier. */
  readonly top: number;
  readonly height: number;
  /** Les rangées : autour de celle-ci, tant avant que tant après. */
  readonly middle: ZoomWeek;
  readonly reach: number;
  readonly items: readonly CalendarItem[];
}

/** Coins d'une case ; chacun a aussi sa pièce droite, pour un bord coupé par la grille d'heures. */
const CORNERS = ['start-start', 'start-end', 'end-start', 'end-end'];

interface StageDay {
  readonly date: string;
  readonly number: number;
  readonly weekend: boolean;
  readonly lines: ReturnType<typeof dotsOf>['lines'];
  readonly dots: readonly Look[];
  readonly overflow: boolean;
  readonly hidden: number;
  /** Sa barre ou son titre, par rangée. */
  readonly lanes: readonly (Tag | undefined)[];
}

/** Une semaine d'un mois ; `row` et `name` : combien de rangées et de noms de mois la précèdent. */
export interface StageRow {
  readonly key: string;
  readonly month: string;
  readonly week: number;
  readonly row: number;
  readonly name: number;
  readonly days: readonly (StageDay | null)[];
  readonly lines: boolean;
  readonly more: boolean;
  /** Rangées qui portent quelque chose. */
  readonly lanes: readonly number[];
}

/**
 * L'image du calendrier pendant un zoom qui suit les doigts, quand les mois se suivent. Elle reprend les gabarits et les styles des vraies vues, mais chaque
 * morceau est un calque peint d'avance, que `ZoomPainter` ne fait que déplacer et fondre : ni mise en page ni repaint sous les doigts.
 * Visible le temps du geste et de la pose seulement. Au toucher, elle est préparée au repos, mise en page mais pas peinte : rien n'attend quand les doigts
 * se posent. Décor pur, hors du focus et de la lecture.
 */
@Component({
  selector: 'lc-calendar-zoom-stage',
  imports: [NgTemplateOutlet, LcCalendarHoursComponent, LcCalendarPagerComponent, LcCalendarWeekStripComponent, LcIconComponent],
  template: `
    <ng-template #plates let-row>
      @for (day of row.days; track $index) {
        @if (day) {
          <span class="lc-event-calendar__cell" [style.grid-column]="$index + 1" [class.lc-event-calendar__cell--weekend]="day.weekend"></span>
        }
      }
    </ng-template>
    <ng-template #tagged let-day="day" let-lane="lane" let-column="column" let-text="text">
      @if (day?.lanes[lane]; as tag) {
        <span class="lc-zoom__slot" [style.grid-column]="column">
          <span [class]="'lc-event-calendar__tag lc-event-calendar__tone--' + tag.themeColor" [style.--_span]="tag.span" [attr.data-alone]="alone(tag) ? '' : null"
            [class.lc-event-calendar__tag--solid]="tag.solid" [class.lc-event-calendar__mark--square]="tag.square"
            [class.lc-event-calendar__tag--before]="tag.before" [class.lc-event-calendar__tag--after]="tag.after">{{ text ? tag.title : '' }}</span>
        </span>
      }
    </ng-template>

    <div class="lc-event-calendar__weekdays lc-zoom__layer lc-zoom__weekdays">
      @for (weekday of weekdays; track weekday.long) {
        <span>
          <span class="lc-event-calendar__weekday-short">{{ weekday.short }}</span>
          <span class="lc-event-calendar__weekday-narrow">{{ weekday.narrow }}</span>
        </span>
      }
    </div>
    <div class="lc-zoom__body">
      <div class="lc-event-calendar__months lc-zoom__field">
        @for (density of ['dots', 'bars', 'titles']; track density) {
          <span [class]="'lc-zoom__probe lc-zoom__probe--' + density"></span>
          <span [class]="'lc-event-calendar__grid lc-zoom__pitch'" [attr.data-density]="density"><span></span></span>
        }
        <span class="lc-event-calendar__name-probe"></span>
        <span class="lc-zoom__unit"></span>

        @for (row of rows(); track row.key) {
          <div class="lc-zoom__row">
            <div class="lc-zoom__window" data-part="top">
              <div class="lc-zoom__half"><div class="lc-zoom__cells"><ng-container [ngTemplateOutlet]="plates" [ngTemplateOutletContext]="{ $implicit: row }" /></div></div>
            </div>
            <div class="lc-zoom__window" data-part="bottom">
              <div class="lc-zoom__half lc-zoom__half--bottom"><div class="lc-zoom__cells"><ng-container [ngTemplateOutlet]="plates" [ngTemplateOutletContext]="{ $implicit: row }" /></div></div>
            </div>
            <div class="lc-zoom__layer lc-zoom__cells" data-part="numbers">
              @for (day of row.days; track $index) {
                @if (day) {
                  <span class="lc-event-calendar__day lc-zoom__day" [style.grid-column]="$index + 1" [attr.data-day]="day.date"
                    [class.lc-event-calendar__day--today]="day.date === today()" [class.lc-event-calendar__day--selected]="day.date === chosen()">
                    <span class="lc-event-calendar__number">{{ day.number }}</span>
                  </span>
                }
              }
            </div>
            <div class="lc-zoom__layer lc-zoom__cells lc-zoom__cells--dots" data-part="dots">
              @for (day of row.days; track $index) {
                @if (day && (day.dots.length || day.overflow)) {
                  <span class="lc-event-calendar__day lc-zoom__day" [style.grid-column]="$index + 1">
                    <span class="lc-event-calendar__number lc-zoom__blank"></span>
                    <span class="lc-event-calendar__marks">
                      <span class="lc-event-calendar__dots">
                        @for (dot of day.dots; track dot.id) {
                          @if (dot.icon) {
                            <lc-icon [name]="dot.icon" [class]="'lc-event-calendar__dot-icon lc-event-calendar__tone--' + dot.themeColor" />
                          } @else {
                            <span [class]="'lc-event-calendar__dot lc-event-calendar__tone--' + dot.themeColor"
                              [class.lc-event-calendar__dot--solid]="dot.solid" [class.lc-event-calendar__mark--square]="dot.square"></span>
                          }
                        }
                        @if (day.overflow) {
                          <span class="lc-event-calendar__overflow">+</span>
                        }
                      </span>
                    </span>
                  </span>
                }
              }
            </div>
            @if (row.lines) {
              <div class="lc-zoom__layer lc-zoom__cells lc-zoom__cells--dots" data-part="lines">
                @for (day of row.days; track $index) {
                  <!-- Sept cases : le trait du dimanche s'arrête au bord. -->
                  <span class="lc-event-calendar__cell lc-zoom__cell--empty">
                    @if (day?.lines?.length) {
                      <span class="lc-event-calendar__day lc-zoom__day">
                        <span class="lc-event-calendar__number lc-zoom__blank"></span>
                        <span class="lc-event-calendar__marks">
                          @for (line of day!.lines; track line.id) {
                            <span [class]="'lc-event-calendar__line lc-event-calendar__tone--' + line.themeColor" [style.grid-row]="line.lane + 3"
                              [class.lc-event-calendar__line--starts]="line.starts" [class.lc-event-calendar__line--ends]="line.ends"
                              [class.lc-event-calendar__line--solid]="line.solid" [class.lc-event-calendar__mark--square]="line.square"></span>
                          }
                        </span>
                      </span>
                    }
                  </span>
                }
              </div>
            }
            @for (lane of row.lanes; track lane) {
              @for (density of ['bars', 'titles']; track density) {
                <div class="lc-zoom__layer lc-event-calendar__grid lc-zoom__cells lc-zoom__lane" [attr.data-part]="density" [attr.data-density]="density" [attr.data-lane]="lane">
                  @for (day of row.days; track $index) {
                    <ng-container [ngTemplateOutlet]="tagged" [ngTemplateOutletContext]="{ day, lane, column: $index + 1, text: density === 'titles' }" />
                  }
                </div>
              }
            }
            @if (row.more) {
              <div class="lc-zoom__layer lc-zoom__cells" data-part="more">
                @for (day of row.days; track $index) {
                  @if (day?.hidden) {
                    <span class="lc-event-calendar__tags-more" [style.grid-area]="'1 / ' + ($index + 1)">+{{ day!.hidden }}</span>
                  }
                }
              </div>
            }
          </div>
        }
      </div>

      @if (scene().pane; as pane) {
        <!-- La semaine visée s'ouvre en grille d'heures : ses jours deviennent des colonnes, la vraie vue est découverte dessous. -->
        <div class="lc-zoom__open">
          @for (date of opened(); track $index) {
            @if (date) {
              <div class="lc-zoom__plate" [attr.data-plate]="date" [class.lc-zoom__plate--weekend]="weekend(date)">
                @for (piece of pieces; track piece) {
                  <span [class]="'lc-zoom__layer lc-zoom__piece lc-zoom__piece--' + piece"></span>
                }
              </div>
            }
          }
          @for (day of focus().days; track $index) {
            @if (day) {
              <div class="lc-zoom__layer lc-zoom__side" [attr.data-side]="$index" [class.lc-zoom__side--plated]="opened().includes(day.date)">
                <span class="lc-event-calendar__cell" [class.lc-event-calendar__cell--weekend]="day.weekend"></span>
                @for (lane of focus().lanes; track lane) {
                  <div class="lc-event-calendar__grid lc-zoom__tag" data-density="titles" [style.--_lane]="lane">
                    <ng-container [ngTemplateOutlet]="tagged" [ngTemplateOutletContext]="{ day, lane, text: true }" />
                  </div>
                }
                @if (day.hidden) {
                  <div class="lc-event-calendar__grid lc-zoom__tag" data-density="titles" [style.--_lane]="laneCount"><span class="lc-event-calendar__tags-more">+{{ day.hidden }}</span></div>
                }
              </div>
            }
          }
          <div class="lc-zoom__window lc-zoom__from">
            <div class="lc-zoom__window lc-zoom__to">
              <div class="lc-zoom__layer lc-zoom__pane">
                @if (pane === 'day') {
                  <!-- Une seule page, gardée quand le jour visé change : ses heures sont déjà en place. -->
                  <lc-calendar-pager [pages]="['zoom']" current="zoom" period="zoom" [pageDates]="false">
                    <ng-template>
                      <lc-calendar-hours view="day" [dates]="opened()" [around]="around()" [week]="weekDates()" [items]="scene().items" [loading]="false" [busy]="false"
                        [today]="today()" [date]="aim().aimed" [now]="now()" [dayStart]="dayStart()" [dayEnd]="dayEnd()" [maxRows]="maxRows()" [currentId]="currentId()" [custom]="custom()" label="" />
                    </ng-template>
                  </lc-calendar-pager>
                } @else {
                  <lc-calendar-hours data-period="zoom" view="week" [dates]="weekDates()" [week]="weekDates()" [items]="scene().items" [loading]="false" [busy]="false"
                    [today]="today()" [date]="aim().aimed" [now]="now()" [dayStart]="dayStart()" [dayEnd]="dayEnd()" [maxRows]="maxRows()" [currentId]="currentId()" [custom]="custom()" label="" />
                }
              </div>
            </div>
          </div>
          @for (move of travellers(); track move.key) {
            <div class="lc-zoom__layer lc-event-calendar__grid lc-zoom__traveller" data-density="titles" [attr.data-event]="move.tag.id" [attr.data-from]="move.index" [style.--_lane]="move.tag.lane">
              <span class="lc-zoom__slot"><span [class]="'lc-event-calendar__tag lc-event-calendar__tone--' + move.tag.themeColor" style="--_span: 1"
                [class.lc-event-calendar__tag--solid]="move.tag.solid" [class.lc-event-calendar__mark--square]="move.tag.square">{{ move.tag.title }}</span></span>
            </div>
          }
          @for (date of weekDates(); track $index) {
            @if (date) {
              <div class="lc-zoom__layer lc-zoom__number" [attr.data-number]="$index">
                <span class="lc-event-calendar__day" [attr.data-day]="date" [class.lc-event-calendar__day--today]="date === today()" [class.lc-event-calendar__day--selected]="date === chosen()">
                  <span class="lc-event-calendar__number">{{ number(date) }}</span>
                </span>
              </div>
            }
          }
        </div>
        @if (pane === 'day') {
          <lc-calendar-week-strip class="lc-zoom__layer lc-zoom__strip" [date]="aim().aimed" [today]="today()" />
        }
      }

      <div class="lc-event-calendar__months lc-zoom__names">
        @for (month of months(); track month.month) {
          <div class="lc-zoom__layer lc-event-calendar__month-name" [attr.data-name]="month.name">{{ month.title }}</div>
        }
      </div>
    </div>
  `,
  styleUrls: ['./event-shared.css', './month-view.component.css', './months-view.component.css', './zoom-stage.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    inert: '',
    '[style.inset-block-start.px]': 'scene().top',
    '[style.block-size.px]': 'scene().height',
  },
})
export class LcCalendarZoomStageComponent {
  readonly scene = input.required<ZoomScene>();
  readonly aim = input.required<ZoomAim>();
  readonly today = input.required<string>();
  readonly now = input.required<number>();
  readonly dayStart = input.required<number>();
  readonly dayEnd = input.required<number>();
  readonly maxRows = input.required<number>();
  readonly currentId = input.required<string | null>();
  readonly custom = input<TemplateRef<LcCalendarEventContext>>();
  /** Jour choisi au départ. */
  readonly date = input.required<string>();

  private readonly locale = inject(LC_LOCALE).locale;
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly monthName = new Intl.DateTimeFormat(this.locale, { month: 'long', timeZone: 'UTC' });

  protected readonly weekdays = weekdayNames(this.locale);
  protected readonly laneCount = TAG_LANES;
  /** Une case sans étirer ses coins : quatre coins peints, trois aplats entre eux. */
  protected readonly pieces = CORNERS.flatMap((corner) => [`${corner}-square`, corner]).concat('over', 'middle', 'under');
  /** Le jour choisi montré : celui du départ, puis celui où le lâcher mène. */
  readonly picked = signal<string | null>(null);
  protected readonly chosen = computed(() => this.picked() ?? this.date());

  /** Toutes les rangées prêtes. */
  readonly rows = computed<StageRow[]>(() => {
    const { middle: { month, week }, reach, items } = this.scene();
    // Un mois a quatre rangées au moins.
    const flow = monthFlow(month, Math.ceil(reach / 4) + 1);
    const at = flow.find((one) => one.month === month)!.before + week;
    return flow
      .filter((one) => one.before + one.weeks > at - reach && one.before <= at + reach)
      .flatMap((one) => {
        const grid = monthWeeks(`${one.month}-01`).map((days) => days.map((day) => (day?.startsWith(one.month) ? day : null)));
        return layoutMonth(items, grid, this.locale).map((days, index): StageRow => {
          const cells = days.map(({ date, segments }): StageDay | null => {
            if (date === null) return null;
            const { tags, hidden } = tagsOf(segments);
            return {
              date,
              number: this.number(date),
              weekend: this.weekend(date),
              ...dotsOf(segments, date),
              hidden,
              lanes: Array.from({ length: TAG_LANES }, (_, lane) => tags.find((tag) => tag.lane === lane)),
            };
          });
          return {
            key: `${one.month}:${index}`,
            month: one.month,
            week: index,
            row: one.before + index,
            name: one.index,
            days: cells,
            lines: cells.some((day) => day?.lines.length),
            more: cells.some((day) => day?.hidden),
            lanes: Array.from({ length: TAG_LANES }, (_, lane) => lane).filter((lane) => cells.some((day) => day?.lanes[lane])),
          };
        });
      })
      .filter((row) => Math.abs(row.row - at) <= reach);
  });
  readonly months = computed(() =>
    [...new Map(this.rows().map((row) => [row.month, row.name])).entries()].map(([month, name]) => {
      const title = this.monthName.format(new Date(`${month}-01`));
      return { month, name, title: title.charAt(0).toLocaleUpperCase(this.locale) + title.slice(1) };
    }),
  );
  readonly focus = computed(() => this.rows().find((row) => row.month === this.aim().month && row.week === this.aim().week)!);

  /** Lundi à dimanche de la semaine visée, jours du mois voisin compris. */
  readonly weekDates = computed(() => {
    const { aimed } = this.aim();
    const monday = (new Date(aimed).getUTCDay() + 6) % 7;
    return Array.from({ length: 7 }, (_, index) => {
      const day = lcAddDays(aimed, index - monday);
      return lcIsValidIsoDate(day) ? day : null;
    });
  });
  protected readonly around = computed(() => [-1, 0, 1].map((days) => lcAddDays(this.aim().aimed, days)).filter((day) => lcIsValidIsoDate(day)));
  /** Les jours qui deviennent une colonne. */
  readonly opened = computed(() => (this.scene().pane === 'day' ? [this.aim().aimed] : this.weekDates()));
  /** Les titres d'un seul jour qui rejoignent leur heure. */
  protected readonly travellers = computed(() => {
    const opened = this.opened();
    return this.focus().days.flatMap((day, index) =>
      day && opened.includes(day.date)
        ? day.lanes.filter((tag): tag is Tag => !!tag && this.alone(tag)).map((tag) => ({ key: `${index}:${tag.id}`, index, tag }))
        : [],
    );
  });

  /** Mise en page, puis mise de côté sans être peinte : le navigateur garde ce qu'il a calculé, et la remontrer ne coûte presque rien. */
  sleep(): void {
    this.element.getBoundingClientRect();
    this.element.style.contentVisibility = 'hidden';
  }
  wake(): void {
    this.element.style.contentVisibility = '';
  }

  /** D'un seul jour : il peut rejoindre son heure. */
  protected alone(tag: Tag): boolean {
    return tag.span === 1 && !tag.before && !tag.after;
  }

  protected number(date: string): number {
    return new Date(date).getUTCDate();
  }

  protected weekend(date: string): boolean {
    const day = new Date(date).getUTCDay();
    return day === 0 || day === 6;
  }
}
