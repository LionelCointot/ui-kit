import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { LC_LABELS, LC_LOCALE, lcAddDays, lcIsValidIsoDate } from '@lionelcointot/ui-angular';
import { LcCalendarPagerComponent } from './pager.component';

/** La bande des sept jours au-dessus du jour d'un calendrier étroit : un toucher choisit, un glissement change de semaine. */
@Component({
  selector: 'lc-calendar-week-strip',
  imports: [LcCalendarPagerComponent],
  template: `
    <lc-calendar-pager [pages]="mondays()" [current]="monday()" period="day:flow" [pageDates]="false" (turned)="turn($event)">
      <ng-template let-first>
        <div class="lc-event-calendar__strip" role="group" [attr.aria-label]="weekName(first)" (keydown)="onKeydown($event)">
          @for (day of week(first); track $index) {
            @if (day) {
              <button type="button" class="lc-event-calendar__strip-day" [attr.data-date]="day" [class.lc-event-calendar__head--today]="day === today()"
                [class.lc-event-calendar__head--selected]="day === date()" [tabindex]="day === date() ? 0 : -1" [attr.aria-label]="name(day)"
                [attr.aria-current]="day === today() ? 'date' : null" (click)="pick.emit(day)">
                <span>{{ weekday(day) }}&ngsp;</span><span class="lc-event-calendar__number">{{ number(day) }}</span>
              </button>
            } @else {
              <span></span>
            }
          }
        </div>
      </ng-template>
    </lc-calendar-pager>
  `,
  styleUrls: ['./event-shared.css', './week-strip.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LcCalendarWeekStripComponent {
  readonly date = input.required<string>();
  readonly today = input.required<string>();

  /** Jour touché. */
  readonly pick = output<string>();
  /** Jour atteint au clavier ou en glissant la bande. */
  readonly dateRequest = output<(from: string) => string>();

  private readonly labels = inject(LC_LABELS);
  private readonly locale = inject(LC_LOCALE).locale;
  private readonly weekdayFormat = new Intl.DateTimeFormat(this.locale, { weekday: 'short', timeZone: 'UTC' });
  private readonly fullDate = new Intl.DateTimeFormat(this.locale, { dateStyle: 'full', timeZone: 'UTC' });
  private readonly range = new Intl.DateTimeFormat(this.locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  private readonly weekdayIndex = (date: string) => (new Date(date).getUTCDay() + 6) % 7;
  protected readonly monday = computed(() => {
    const monday = lcAddDays(this.date(), -this.weekdayIndex(this.date()));
    return lcIsValidIsoDate(monday) ? monday : this.date();
  });
  protected readonly mondays = computed(() => [-7, 0, 7].map((days) => lcAddDays(this.monday(), days)).filter((day) => lcIsValidIsoDate(day)));

  protected week(first: string): (string | null)[] {
    const monday = -this.weekdayIndex(first);
    return Array.from({ length: 7 }, (_, index) => {
      const day = lcAddDays(first, monday + index);
      return lcIsValidIsoDate(day) ? day : null;
    });
  }

  protected weekName(first: string): string {
    const days = this.week(first).filter((day): day is string => day !== null);
    return this.range.formatRange(new Date(days[0]), new Date(days[days.length - 1]));
  }

  protected weekday(day: string): string {
    return this.weekdayFormat.format(new Date(day));
  }

  protected number(day: string): number {
    return new Date(day).getUTCDate();
  }

  protected name(day: string): string {
    const name = [`${this.weekday(day)} ${this.number(day)}`, this.fullDate.format(new Date(day))];
    if (day === this.date()) name.push(this.labels.eventCalendarSelected);
    return name.join(', ');
  }

  protected turn(direction: number): void {
    this.dateRequest.emit((date) => lcAddDays(date, direction * 7));
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const by = (days: number) => (date: string) => lcAddDays(date, days);
    const moves: Record<string, (date: string) => string> = {
      ArrowLeft: by(-1),
      ArrowRight: by(1),
      Home: (date) => lcAddDays(date, -this.weekdayIndex(date)),
      End: (date) => lcAddDays(date, 6 - this.weekdayIndex(date)),
      PageUp: by(-7),
      PageDown: by(7),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    this.dateRequest.emit(move);
  }
}
