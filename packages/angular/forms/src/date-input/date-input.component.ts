import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  afterRenderEffect,
  Component,
  ComponentRef,
  ElementRef,
  Injector,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  isDevMode,
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { transformedValue } from '@angular/forms/signals';
import type { FormValueControl, ValidationError } from '@angular/forms/signals';
import {
  LC_DEFAULTS, LC_LABELS, LC_LOCALE, LcFillMode, LcFormatService, LcIconComponent, LcRounded, LcSize, joinIds, lcIsValidIsoDate, lcUniqueId, localDateToIso,
} from '@lionelcointot/ui-angular';
import { LC_FORM_FIELD, LC_FORM_FIELD_CONTROL, LcFormFieldControl } from '../form-field/form-field-control';
import { DATE_INPUT_TEMPLATE } from './date-input.template';
import {
  EMPTY_ZONES, MaskChange, TIME_ZONES, Zone, Zones, clear, fromIso, isEmpty, neighbor, parsePaste, render, settle, step, toIso,
  typeDigit, zoneAt, zoneOrder,
} from './date-mask';
import { LcCalendarPanelComponent } from './calendar-panel.component';
import { createCalendarPanel } from './calendar-overlay';
import { LC_DATE_PART } from './date-range-part';
import { compareIso, toIsoDate } from './date-math';
import { LC_DATE_PICKER, resolveDatePickerMode } from './date-picker-mode';

/** Types de saisie qui insèrent du texte : lus par `beforeinput`, jamais laissés au navigateur. */
const INSERTIONS: ReadonlySet<string> = new Set(['insertText', 'insertFromPaste', 'insertFromDrop', 'insertReplacementText']);

/** Saisie du champ à zones vers le modèle : `iso` `undefined` laisse la valeur telle quelle ; `error` remonte par `transformedValue`. */
interface DateEntry {
  readonly iso: string | null | undefined;
  /** Date incomplète : saisie invalide (erreur `parse` ; le champ n'affiche lui-même aucun message). */
  readonly error: boolean;
  /** Texte de l'erreur ; absent pour une date seule. */
  readonly message?: string;
  /** Vrai quand la saisie vient du champ ; faux quand le modèle ou `reset()` a posé la valeur (les zones repartent d'elle). */
  readonly typed: boolean;
}

/**
 * Saisie de date : `input[type=date]` natif, ou en mode calendrier (jeton `LC_DATE_PICKER`) un champ texte à zones
 * jour, mois, année (`date-mask.ts`). Valeur (model) au format ISO `AAAA-MM-JJ` ou `null` :
 * aucun objet `Date`, donc aucun décalage de fuseau (cohérent avec `DateOnly` côté .NET).
 * Implémente `FormValueControl<string | null>` (Signal Forms) et `[(value)]`.
 */
@Component({
  selector: 'lc-date-input',
  imports: [LcIconComponent],
  template: DATE_INPUT_TEMPLATE,
  styleUrls: ['../shared/field-frame.css', './date-input.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: LC_FORM_FIELD_CONTROL, useExisting: forwardRef(() => LcDateInputComponent) }],
  host: {
    class: 'lc-date-input',
    '[class]': 'frameClasses()',
    '[class.lc-field--invalid]': 'showInvalid()',
    '[class.lc-field--disabled]': 'disabled()',
    '[class.lc-field--readonly]': 'readonly()',
    '[class.lc-date-input--calendar]': 'isCalendar',
  },
})
export class LcDateInputComponent implements FormValueControl<string | null>, LcFormFieldControl {
  private readonly defaults = inject(LC_DEFAULTS);
  private readonly field = inject(LC_FORM_FIELD, { optional: true });
  /** Présent quand le champ est une moitié de `lc-date-range-input` : pas de bouton, et la période décide de l'admissibilité. */
  protected readonly part = inject(LC_DATE_PART, { optional: true });

  readonly value = model<string | null>(null);
  /** Date minimale ISO (AAAA-MM-JJ). */
  readonly min = input<string | undefined>(undefined);
  /** Date maximale ISO (AAAA-MM-JJ). */
  readonly max = input<string | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  readonly size = input<LcSize | undefined>(undefined);
  readonly fillMode = input<LcFillMode | undefined>(undefined);
  readonly rounded = input<LcRounded | undefined>(undefined);
  readonly inputId = input<string>(lcUniqueId('date'));
  readonly ariaLabel = input<string>();
  readonly touch = output<void>();

  readonly controlId = computed(() => this.inputId());
  readonly labelable = true;

  private repeated = false;
  /** Zone que le dernier chiffre a remplie en passant seul à la suivante ; `null` après tout autre geste (Maj, qui tape « / » sur un clavier français, n'en est pas un). */
  private advancedFrom: Zone | null = null;
  private readonly doc = inject(DOCUMENT);
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly isCalendar = resolveDatePickerMode(inject(LC_DATE_PICKER), this.doc) === 'calendar';
  protected readonly labels = inject(LC_LABELS);
  // Tout ce qui sert au champ à zones n'est construit qu'en mode calendrier.
  private readonly locale = this.isCalendar ? inject(LC_LOCALE).locale : '';
  private readonly dateOrder: readonly Zone[] = this.isCalendar ? zoneOrder(this.locale) : [];
  protected readonly order = computed(() => (this.withTime() ? [...this.dateOrder, ...TIME_ZONES] : this.dateOrder));
  protected readonly hintId = lcUniqueId('date-hint');
  private readonly entry = this.isCalendar
    ? transformedValue<string | null, DateEntry>(this.value, {
        parse: ({ iso, error, message }) => ({ value: iso, error: error ? { kind: 'parse', ...(message && { message }) } : undefined }),
        format: (iso) => ({ iso, error: false, typed: false }),
      })
    : undefined;

  /** Zones affichées : celles de la saisie tant qu'elle vient du champ (une date incomplète garde ses zones) ; sinon la valeur du modèle. */
  protected readonly zones = linkedSignal<DateEntry | undefined, Zones>({
    source: () => this.entry?.(),
    computation: (entry, previous) =>
      !entry || (entry.typed && previous) ? (previous?.value ?? EMPTY_ZONES) : this.write(entry.iso ?? null),
  });
  /** Zone active ; elle revient à la première si l'heure, où elle était, n'est plus montrée. */
  private readonly active = linkedSignal<readonly Zone[], Zone>({
    source: this.order,
    computation: (order, previous) => (previous && order.includes(previous.value) ? previous.value : order[0]),
  });
  protected readonly announcement = signal('');
  protected readonly mask = computed(() =>
    render(this.zones(), this.order(), {
      day: this.labels.dateZoneDay, month: this.labels.dateZoneMonth, year: this.labels.dateZoneYear,
      hour: this.labels.dateZoneHour, minute: this.labels.dateZoneMinute,
    }));
  protected readonly parseErrors = computed(() => this.entry?.parseErrors() ?? []);
  /** Date incomplète : le cadre est invalide. */
  private readonly hasParseError = computed(() => this.parseErrors().length > 0);

  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly blurred = signal(false);

  // Overlay et LcFormatService ne sont demandés qu'à l'usage : le mode natif n'en construit aucun.
  protected readonly injector = inject(Injector);
  private readonly buttonRef = viewChild<ElementRef<HTMLButtonElement>>('calendarButton');
  protected readonly calendar = createCalendarPanel({
    origin: () => this.host,
    button: () => this.buttonRef()?.nativeElement,
    configure: (panel, first) => this.configurePanel(panel, first),
    inert: () => this.disabled() || this.readonly(),
    closed: () => this.onPanelClosed(),
  });
  /** Calendrier ouvert : on y compose encore, l'erreur attend. */
  readonly composing = computed(() => this.calendar.isOpen());
  /** Valeur ISO valide, sinon `null` : une valeur illisible laisse le champ et le panneau vides. */
  protected readonly validValue = computed(() => {
    const value = this.value();
    return value && this.isValid(value) ? value : null;
  });
  protected readonly buttonName = computed(() => {
    const value = this.validValue();
    return value ? this.changeLabel(value) : this.withTime() ? this.labels.dateTimeChoose : this.labels.dateChoose;
  });
  protected readonly hint = computed(() => (this.withTime() ? this.labels.dateTimeInputHint : this.labels.dateInputHint));

  // --- Ce que `lc-date-time-input` remplace : la forme de la valeur. Des méthodes, car les champs d'une classe dérivée n'existent pas encore ici.

  protected readonly valueFormat: string = 'AAAA-MM-JJ';

  /** Vrai quand l'heure se saisit après la date. */
  protected withTime(): boolean {
    return false;
  }

  /** Zones vers la valeur ; `null` tant que la saisie est incomplète. */
  protected read(zones: Zones): string | null {
    return toIso(zones);
  }

  /** Valeur vers les zones. */
  protected write(value: string | null): Zones {
    return fromIso(value);
  }

  protected isValid(value: string): boolean {
    return lcIsValidIsoDate(value);
  }

  /** Bornes à la forme de la valeur. */
  protected lowest(): string | undefined {
    return this.min();
  }

  protected highest(): string | undefined {
    return this.max();
  }

  protected parseText(text: string): MaskChange | null {
    return parsePaste(text, this.order());
  }

  protected incompleteMessage(_zones: Zones): string | undefined {
    return undefined;
  }

  protected changeLabel(value: string): string {
    return this.labels.dateChange(this.longDate(value));
  }

  /** Type et texte du champ natif, et retour vers la valeur (`undefined` : illisible, valeur inchangée). */
  protected nativeType(): string {
    return 'date';
  }

  protected nativeText(value: string | null | undefined): string | null {
    return value ?? null;
  }

  protected fromNative(text: string): string | null | undefined {
    return toIsoDate(text);
  }

  /** Jour choisi dans le panneau. */
  protected pickDay(iso: string): void {
    this.choose(fromIso(iso));
  }

  protected onPanelClosed(): void {}

  constructor() {
    // La zone active reste sélectionnée tant que le champ a le focus, aussi après un rendu ou une valeur posée par le code.
    // mode natif : pas de champ à zones, ni masque ni panneau du kit
    if (!this.isCalendar) return;
    afterRenderEffect(() => {
      this.mask();
      this.active();
      this.selectActive();
    });
    if (isDevMode()) {
      effect(() => {
        const [min, max] = [this.lowest(), this.highest()];
        if (min && max && this.isValid(min) && this.isValid(max) && compareIso(min, max) > 0) {
          console.warn(`[${this.host.localName}] \`min\` (${min}) est postérieur à \`max\` (${max}) : aucune date ne peut être choisie.`);
        }
      });
      effect(() => {
        const value = this.value();
        if (value && !this.isValid(value)) console.warn(`[${this.host.localName}] \`value\` doit être une date ISO ${this.valueFormat} valide, reçu : ${value}`);
      });
    }
  }

  protected configurePanel(panel: ComponentRef<LcCalendarPanelComponent>, first: boolean): void {
    panel.setInput('selection', { from: this.validValue(), to: null });
    panel.setInput('min', this.min() ?? null);
    panel.setInput('max', this.max() ?? null);
    panel.setInput('required', this.isRequired());
    if (!first) return;
    panel.instance.picked.subscribe((iso) => this.pickDay(iso));
    panel.instance.cleared.subscribe(() => this.choose(EMPTY_ZONES));
  }

  /** Jour choisi ou date effacée : le texte du champ est remis en forme (aussi une date incomplète), le panneau se ferme. */
  protected choose(zones: Zones): void {
    this.commit(zones);
    this.refresh(false);
    this.calendar.close(true);
  }

  protected longDate(iso: string): string {
    return this.injector.get(LcFormatService).date(iso, 'long');
  }

  protected readonly showInvalid = computed(() =>
    this.hasParseError() || (this.field ? this.field.showInvalid() : this.invalid() && (this.touched() || this.blurred()) && !this.composing()));
  protected readonly isRequired = computed(() => this.required() || (this.field?.isRequired() ?? false));
  protected readonly describedBy = computed(() =>
    joinIds(this.field?.describedBy(), this.isCalendar && this.hintId));
  protected readonly frameClasses = computed(() => {
    const size = this.size() ?? this.defaults.size;
    const fillMode = this.fillMode() ?? this.defaults.fillMode;
    const rounded = this.rounded() ?? this.defaults.rounded;
    return `lc-field lc-field--${size} lc-field--${fillMode} lc-field--rounded-${rounded}`;
  });

  focus(options?: FocusOptions): void {
    this.inputRef().nativeElement.focus(options);
  }

  protected onInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value.trim();
    const iso = this.fromNative(text);
    if (iso !== undefined && iso !== this.value()) {
      this.value.set(iso);
    }
  }

  protected onBlur(): void {
    if (this.isCalendar && !this.readonly()) this.leave();
    this.blurred.set(true);
    this.touch.emit();
  }

  /** Sortie du champ : la zone en cours est mise en forme ; une date incomplète vaut `null`, invalide, sans message. */
  private leave(): void {
    this.advancedFrom = null;
    const zones = settle(this.zones(), this.active());
    const incomplete = !isEmpty(zones) && this.read(zones) === null;
    if (zones !== this.zones() || incomplete) this.commit(zones, incomplete);
    this.refresh(false);
  }

  protected onFocus(): void {
    this.refresh();
  }

  protected onClick(): void {
    const el = this.inputRef().nativeElement;
    if (this.readonly() || el.selectionStart !== el.selectionEnd) return;
    this.goTo(zoneAt(this.mask().ranges, this.order(), el.selectionStart ?? 0));
  }

  /**
   * Toute la saisie passe par `keydown` (retenu plutôt que `beforeinput` : un seul gestionnaire pour chiffres, flèches
   * et effacements, `beforeinput` ne voyant pas les flèches). Collage et remplissage automatique arrivent par `paste` et `beforeinput` ; `input` n'est qu'un repli.
   */
  protected onKeydown(event: KeyboardEvent): void {
    const { key } = event;
    if (this.readonly() || key === 'Tab') return;
    if (event.altKey && key === 'ArrowDown') {
      event.preventDefault();
      this.calendar.open();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      // Couper et effacer un mot détruiraient le masque : ni message ni changement.
      if (/^x$/i.test(key) || key === 'Backspace' || key === 'Delete') event.preventDefault();
      return;
    }
    const zones = this.zones();
    const zone = this.active();
    const order = this.order();
    if (/^\d$/.test(key)) this.typeDigit(key);
    else if (key === '/' || key === '.' || key === '-' || (this.withTime() && /^[ :h]$/i.test(key))) {
      // Une zone pleine a déjà avancé seule : le séparateur tapé ensuite désigne la zone qui la suit, pas une de plus.
      const next = neighbor(order, this.advancedFrom ?? zone, 1);
      if (this.advancedFrom && next === zone) this.advancedFrom = null;
      else this.goTo(next);
    } else if (key === 'ArrowRight') this.goTo(neighbor(order, zone, 1));
    else if (key === 'ArrowLeft') this.goTo(neighbor(order, zone, -1));
    else if (key === 'ArrowUp' || key === 'ArrowDown') {
      this.apply(step(settle(zones, zone), zone, key === 'ArrowUp' ? 1 : -1, this.today()));
    } else if (key === 'Backspace' || key === 'Delete') this.apply({ zones: clear(zones, zone), zone });
    else if (key.length !== 1) return;
    event.preventDefault();
  }

  /**
   * Texte inséré d'un coup (frappe de clavier virtuel, collage, glisser-déposer, remplissage automatique, `fill()`) : un seul
   * chiffre vaut une frappe ; une date entière lisible remplace TOUT le champ, quelle que soit la sélection ; le reste est ignoré.
   */
  protected onBeforeInput(event: InputEvent): void {
    if (this.readonly() || !event.cancelable || !INSERTIONS.has(event.inputType)) return;
    event.preventDefault();
    this.insert(event.data ?? event.dataTransfer?.getData('text/plain') ?? '');
  }

  /** Collage : lu ici, avant `beforeinput`, pour que la sélection (la zone active, toujours) ne limite pas le remplacement. */
  protected onPaste(event: ClipboardEvent): void {
    if (this.readonly()) return;
    event.preventDefault();
    this.insert(event.clipboardData?.getData('text') ?? '');
  }

  private insert(text: string): void {
    const trimmed = text.trim();
    if (/^\d$/.test(trimmed)) return this.typeDigit(trimmed);
    const change = trimmed.length > 1 ? this.parseText(trimmed) : null;
    if (change) this.apply(change); // texte illisible : ignoré en silence
  }

  /** Seul un remplacement de tout le texte (collage, remplissage automatique) est lu ; le reste (composition, touche morte, coupe) est annulé sans message. */
  protected onText(event: Event): void {
    const text = (event.target as HTMLInputElement).value.trim();
    const type = (event as InputEvent).inputType;
    const wholeText = !type || type === 'insertFromPaste' || type === 'insertFromDrop' || type === 'insertReplacementText';
    if (wholeText && text !== this.mask().text) {
      const change = text === '' ? { zones: EMPTY_ZONES, zone: this.order()[0] } : this.parseText(text);
      if (change) this.apply(change); // texte illisible : ignoré en silence, `refresh` remet le texte du champ
    }
    this.refresh(false);
  }

  private typeDigit(digit: string): void {
    const zone = this.active();
    const change = typeDigit(this.zones(), zone, digit, this.order());
    this.apply(change);
    if (change.zone !== zone) this.advancedFrom = zone;
  }

  private goTo(zone: Zone): void {
    this.advancedFrom = null;
    const zones = settle(this.zones(), this.active());
    if (zones !== this.zones()) this.commit(zones);
    this.active.set(zone);
    this.refresh();
  }

  private apply(change: MaskChange): void {
    this.advancedFrom = null;
    this.active.set(change.zone);
    this.commit(change.zones);
    this.refresh(true, change.clamped);
  }

  /** Les zones font foi : la valeur du modèle suit (`null` tant que la date est incomplète). */
  protected commit(zones: Zones, error = false): void {
    const iso = this.read(zones);
    const rejected = !!iso && !!this.part?.rejects(this, iso);
    this.zones.set(zones);
    this.entry!.set({ iso: rejected ? null : iso, error: error || rejected, message: error ? this.incompleteMessage(zones) : undefined, typed: true });
    this.part?.entered(this, rejected ? 'order' : error || (!isEmpty(zones) && iso === null) ? 'incomplete' : null, iso);
  }

  /** Réécrit le texte (un collage illisible est annulé), sélectionne la zone active et l'annonce. */
  protected refresh(announce = true, clamped?: MaskChange['clamped']): void {
    const el = this.inputRef().nativeElement;
    el.value = this.mask().text;
    this.selectActive();
    if (!announce || this.doc.activeElement !== el) return;
    const text = clamped
      ? this.labels.dateDayClamped(clamped.day, this.monthName(clamped.month))
      : this.zoneAnnouncement(this.zones(), this.active());
    // Une annonce identique ne changerait pas le texte de la zone `aria-live` et ne serait pas relue : une espace insécable en fin de texte alterne à chaque annonce.
    this.repeated = !this.repeated;
    this.announcement.set(this.repeated ? `${text} ` : text);
  }

  private selectActive(): void {
    const el = this.inputRef().nativeElement;
    if (this.doc.activeElement !== el) return;
    const [start, end] = this.mask().ranges[this.active()];
    el.setSelectionRange(start, end);
  }

  private monthName(month: number): string {
    return new Intl.DateTimeFormat(this.locale, { month: 'long' }).format(new Date(2026, month - 1, 1));
  }

  private zoneAnnouncement(zones: Zones, zone: Zone): string {
    const digits = zones[zone];
    const names = {
      day: this.labels.dateDayName, month: this.labels.dateMonthName, year: this.labels.dateYearName,
      hour: this.labels.dateHourName, minute: this.labels.dateMinuteName,
    };
    const shown = !digits
      ? null
      : zone === 'month' && digits.length === 2
        ? this.monthName(Number(digits))
        : zone === 'year'
          ? digits
          : String(Number(digits));
    return this.labels.dateZoneAnnounce(names[zone], shown);
  }

  /** Départ d'une flèche dans une zone vide : aujourd'hui, à l'heure en cours, minutes à 00. */
  private today(): Zones {
    const now = new Date();
    return { ...fromIso(localDateToIso(now)), hour: String(now.getHours()), minute: '0' };
  }
}
