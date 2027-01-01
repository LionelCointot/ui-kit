import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { LC_LOCALE, lcPrefersReducedMotion } from '@lionelcointot/ui-angular';
import { FlowMonth, CalendarItem, monthFlow, monthNumber, monthWeeks } from './month-layout';
import { LcCalendarMonthComponent, weekdayNames } from './month-view.component';
import type { LcCalendarDaySelect, LcCalendarDensity, LcCalendarRange } from './types';

/** Mois avant et après celui de l'ouverture ; au-delà du seuil, la suite est recentrée. */
const SPAN = 60;
const RECENTER = 48;
/** Les sondes font autant de rangées : lue seule, une rangée est arrondie au soixante-quatrième de pixel, et l'erreur s'ajoute de mois en mois. */
export const PROBED = 64;
/** Le défilement est fini quand il n'envoie plus rien depuis ce temps (ms) : `scrollend` n'est pas requis (ADR 0009). */
const QUIET = 120;
/** Mois de marge de la plage à charger, de chaque côté des mois dessinés. */
const MARGIN = 2;

interface Size {
  /** Hauteur d'une rangée, écart compris, et du nom d'un mois, en pixels ; 0 sans mesure. */
  readonly row: number;
  readonly name: number;
  readonly height: number;
}

/** L'endroit gardé quand la géométrie change : le jour choisi s'il est à l'écran, sinon l'endroit lu. */
type Anchor = DayPin | { readonly month: string; readonly rows: number };

/** La rangée d'un jour, à cette distance du haut de l'écran. */
export interface DayPin {
  readonly day: string;
  readonly offset: number;
}

/** Sur un calendrier étroit, les mois se suivent de haut en bas. Seuls les mois proches de l'écran sont dessinés, chacun à sa place calculée. */
@Component({
  selector: 'lc-calendar-months',
  imports: [LcCalendarMonthComponent],
  template: `
    <div class="lc-event-calendar__weekdays" aria-hidden="true">
      @for (weekday of weekdays; track weekday.long) {
        <span>
          <span class="lc-event-calendar__weekday-short">{{ weekday.short }}</span>
          <span class="lc-event-calendar__weekday-narrow">{{ weekday.narrow }}</span>
        </span>
      }
    </div>
    <div #scroller class="lc-event-calendar__months" [attr.data-density]="density()" (scroll)="onScroll()" (wheel)="take()"
      (touchstart)="onTouch($event)" (touchend)="onTouch($event)" (touchcancel)="onTouch($event)" (keydown)="byPerson = false">
      <span #rowProbe class="lc-event-calendar__row-probe" aria-hidden="true"></span>
      <span #nameProbe class="lc-event-calendar__name-probe" aria-hidden="true"></span>
      <div class="lc-event-calendar__track" [style.--_months]="months().length" [style.--_rows]="rows()">
        @for (month of drawn(); track month.month) {
          <div class="lc-event-calendar__flow-month" [style.--_index]="month.index" [style.--_before]="month.before">
            <div class="lc-event-calendar__month-name" aria-hidden="true">{{ title(month.month) }}</div>
            <lc-calendar-month [shown]="month.month" [density]="density()" [ariaLabel]="title(month.month)" [items]="items()" [loading]="loading()"
              [busy]="busy()" [today]="today()" [date]="date()" [maxRows]="0" [currentId]="null" [motion]="still" (dayActivate)="dayActivate.emit($event)"
              (dateRequest)="dateRequest.emit($event)" (resized)="resized.emit()" />
          </div>
        }
      </div>
    </div>
  `,
  styleUrls: ['./month-view.component.css', './months-view.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LcCalendarMonthsComponent<T = unknown> {
  readonly items = input.required<readonly CalendarItem<T>[]>();
  readonly loading = input.required<boolean>();
  readonly busy = input.required<boolean>();
  readonly today = input.required<string>();
  /** Jour choisi, valide. */
  readonly date = input.required<string>();
  readonly density = input.required<LcCalendarDensity>();
  /** Où un zoom vient de poser ce jour : il y reste, sans défiler. */
  readonly pin = input<DayPin | null>(null);

  readonly dayActivate = output<LcCalendarDaySelect<T>>();
  readonly dateRequest = output<(from: string) => string>();
  /** Le mois lu (`AAAA-MM`), pendant le défilement. */
  readonly read = output<string>();
  /** Le mois lu à l'arrêt. */
  readonly stopped = output<string>();
  /** Défilé par la personne et arrêté, le jour choisi hors de l'écran : le jour à choisir, sans défiler. */
  readonly settled = output<string>();
  /** Jours à charger. */
  readonly range = output<LcCalendarRange>();
  readonly resized = output<void>();

  private readonly locale = inject(LC_LOCALE).locale;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly rowProbe = viewChild.required<ElementRef<HTMLElement>>('rowProbe');
  private readonly nameProbe = viewChild.required<ElementRef<HTMLElement>>('nameProbe');
  private readonly monthName = new Intl.DateTimeFormat(this.locale, { month: 'long', timeZone: 'UTC' });

  protected readonly weekdays = weekdayNames(this.locale);
  /** Les mois de la suite ne glissent pas : ils défilent. */
  protected readonly still = { enter: () => undefined, leave: () => undefined };

  private readonly origin = linkedSignal<string, string>({
    source: () => this.date().slice(0, 7),
    computation: (month, previous) => (previous && Math.abs(monthNumber(month) - monthNumber(previous.value)) < RECENTER ? previous.value : month),
  });
  protected readonly months = computed(() => monthFlow(this.origin(), SPAN));
  protected readonly rows = computed(() => this.months().reduce((sum, month) => sum + month.weeks, 0));

  private readonly size = signal<Size>({ row: 0, name: 0, height: 0 });
  /** Premier et dernier mois à moins d'un écran du visible (index). */
  private readonly near = signal<readonly [number, number] | null>(null);
  /** Mois sous le doigt : retiré du document, il n'enverrait pas la fin du geste. */
  private readonly touched = signal<string | null>(null);
  protected readonly drawn = computed(() => {
    const [first, last] = this.near() ?? [1, 0];
    const kept = [this.date().slice(0, 7), this.touched()];
    return this.months().filter((month) => (month.index >= first && month.index <= last) || kept.includes(month.month));
  });

  /** Le défilement en cours vient du doigt ou de la molette : ni du clavier ni du code. */
  protected byPerson = false;
  private touching = false;
  private quiet: ReturnType<typeof setTimeout> | undefined;
  private reading = '';
  /** Jour choisi par le défilement : il ne fait pas défiler. */
  private chosen = '';
  private given = { from: '', to: '' };
  /** Ce qui reste à l'écran quand la taille change ; `null` : le mois du jour choisi, à sa place de départ. */
  private anchor: Anchor | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => clearTimeout(this.quiet));
    afterNextRender(() => {
      this.measure();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.measure());
      for (const element of [this.scroller(), this.rowProbe(), this.nameProbe()]) observer.observe(element.nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });

    let before: { origin: string; size: Size; date: string; pin: DayPin | null } | undefined;
    afterRenderEffect(() => {
      const seen = { origin: this.origin(), size: this.size(), date: this.date(), pin: this.pin() };
      untracked(() => {
        const from = before;
        const pinned = seen.pin !== null && seen.pin !== from?.pin;
        // Posée par un zoom, la densité change en même temps : les rangées se mesurent avant de se placer.
        if (pinned) this.measure();
        const now = { ...seen, size: this.size() };
        if (!now.size.row || !now.size.height) return this.announce(now.date.slice(0, 7));
        before = now;
        // Géométrie changée (mesure, densité, texte, recentrage) : le même endroit reste à l'écran.
        if (pinned) this.anchor = now.pin;
        if (pinned || !from || from.size !== now.size || from.origin !== now.origin) this.restore(now.date);
        if (!pinned && from && from.date !== now.date && now.date !== this.chosen) this.bring();
        this.follow();
      });
    });
  }

  protected title(month: string): string {
    // L'année est dans l'en-tête.
    const name = this.monthName.format(new Date(`${month}-01`));
    return name.charAt(0).toLocaleUpperCase(this.locale) + name.slice(1);
  }

  /** Amène le jour choisi à l'écran s'il n'y est pas : en douceur s'il est proche, d'un coup au clavier et en mouvement réduit. */
  bring(): void {
    const { row, height } = this.size();
    if (!row || !height) return;
    const scroller = this.scroller().nativeElement;
    const date = this.date();
    this.chosen = '';
    // En points, c'est tout le mois du jour qu'on lit.
    if (this.inView(date) && (this.density() !== 'dots' || this.reading === date.slice(0, 7))) return;
    const top = this.goal(date);
    const keyboard = this.host.contains(this.host.ownerDocument.activeElement);
    const near = Math.abs(top - scroller.scrollTop) < 2 * height;
    this.release();
    scroller.scrollTo?.({ top, behavior: near && !keyboard && !lcPrefersReducedMotion() ? 'smooth' : 'instant' });
    this.follow();
  }

  /** Distance de la rangée d'un jour au haut de l'écran. */
  offsetOf(date: string): number {
    return this.rowTop(date) - this.scroller().nativeElement.scrollTop;
  }

  protected onScroll(): void {
    this.follow();
  }

  /** La personne prend la main : son défilement choisira un jour, et un mois peut se caler. */
  protected take(): void {
    this.byPerson = true;
    this.scroller().nativeElement.style.scrollSnapType = '';
  }

  /** Avant que le code défile : sinon le navigateur se recale sur le mois d'avant, retiré du document ou déplacé. */
  private release(): void {
    this.byPerson = false;
    this.scroller().nativeElement.style.scrollSnapType = 'none';
  }

  protected onTouch(event: TouchEvent): void {
    this.touching = event.touches.length > 0;
    if (event.type === 'touchstart') {
      this.take();
      this.touched.set((event.target as Element).closest<HTMLElement>('[data-month]')?.dataset['month'] ?? null);
    } else if (!this.touching) this.touched.set(null);
    this.wait();
  }

  private measure(): void {
    const next = {
      row: this.rowProbe().nativeElement.getBoundingClientRect().height / PROBED,
      name: this.nameProbe().nativeElement.getBoundingClientRect().height / PROBED,
      height: this.scroller().nativeElement.clientHeight,
    };
    const size = this.size();
    if (next.row !== size.row || next.name !== size.name || next.height !== size.height) this.size.set(next);
  }

  private monthOf(date: string): FlowMonth {
    const months = this.months();
    const index = monthNumber(date) - monthNumber(months[0].month);
    return months[Math.min(months.length - 1, Math.max(0, index))];
  }

  private top(month: FlowMonth): number {
    return month.index * this.size().name + month.before * this.size().row;
  }

  private monthAt(y: number): FlowMonth {
    const months = this.months();
    let low = 0;
    let high = months.length - 1;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (this.top(months[middle]) <= y) low = middle;
      else high = middle - 1;
    }
    return months[low];
  }

  private rowTop(date: string): number {
    const month = this.monthOf(date);
    const week = monthWeeks(date).findIndex((days) => days.includes(date));
    return this.top(month) + this.size().name + week * this.size().row;
  }

  private inView(date: string): boolean {
    const { scrollTop } = this.scroller().nativeElement;
    const { row, height } = this.size();
    const top = this.rowTop(date);
    // La rangée compte son écart, qui peut dépasser en bas.
    return top >= scrollTop - 1 && top + row * 0.9 <= scrollTop + height + 1;
  }

  /** Son mois en haut ; sa rangée au milieu si elle tombait plus bas que l'écran. */
  private goal(date: string): number {
    const month = this.top(this.monthOf(date));
    const { row, height } = this.size();
    const top = this.rowTop(date);
    return top + row <= month + height ? month : top - (height - row) / 2;
  }

  private restore(date: string): void {
    const scroller = this.scroller().nativeElement;
    const { row, name } = this.size();
    const anchor = this.anchor;
    this.release();
    if (!anchor) scroller.scrollTop = this.goal(date);
    else if ('day' in anchor) scroller.scrollTop = this.rowTop(anchor.day) - anchor.offset;
    else scroller.scrollTop = this.top(this.monthOf(`${anchor.month}-01`)) + name + anchor.rows * row;
  }

  /** Dessine les mois proches, dit le mois lu et la plage à charger, et attend l'arrêt. */
  private follow(): void {
    const { row, name, height } = this.size();
    if (!row || !height) return;
    const { scrollTop } = this.scroller().nativeElement;
    const near = [this.monthAt(scrollTop - height).index, this.monthAt(scrollTop + 2 * height).index] as const;
    if (near.some((index, side) => index !== this.near()?.[side])) this.near.set(near);
    const read = this.monthAt(scrollTop + height / 3);
    this.announce(read.month);
    const date = this.date();
    // À l'ouverture, la hauteur change souvent après la première mesure (page, légende, transition de 0,01 ms du mouvement réduit) : un mois à sa place y reste.
    if (Math.abs(scrollTop - this.goal(date)) <= 1) this.anchor = null;
    else if (this.inView(date)) this.anchor = { day: date, offset: this.rowTop(date) - scrollTop };
    else this.anchor = { month: read.month, rows: (scrollTop - this.top(read) - name) / row };
    const from = `${this.monthAt(scrollTop).month}-01`;
    const to = lastDay(this.monthAt(scrollTop + height - 1).month);
    if (from < this.given.from || to > this.given.to || !this.given.from) this.give();
    this.wait();
  }

  private announce(month: string): void {
    if (month !== this.reading) this.read.emit((this.reading = month));
  }

  private give(): void {
    const [first, last] = this.near() ?? [this.monthOf(this.date()).index, this.monthOf(this.date()).index];
    const months = this.months();
    const from = `${months[Math.max(0, first - MARGIN)].month}-01`;
    const to = lastDay(months[Math.min(months.length - 1, last + MARGIN)].month);
    if (from === this.given.from && to === this.given.to) return;
    this.given = { from, to };
    this.range.emit(this.given);
  }

  private wait(): void {
    clearTimeout(this.quiet);
    this.quiet = setTimeout(() => {
      if (this.touching) return;
      this.give();
      this.stopped.emit(this.reading);
      const person = this.byPerson;
      this.byPerson = false;
      if (!person || this.inView(this.date())) return;
      const day = this.today().startsWith(this.reading) ? this.today() : `${this.reading}-01`;
      if (day !== this.date()) this.settled.emit((this.chosen = day));
    }, QUIET);
  }
}

/** Dernier jour d'un mois `AAAA-MM`. */
function lastDay(month: string): string {
  return `${month}-${new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate()}`;
}
