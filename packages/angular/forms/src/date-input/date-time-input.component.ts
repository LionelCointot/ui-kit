import { ChangeDetectionStrategy, Component, ComponentRef, booleanAttribute, computed, effect, forwardRef, inject, input, numberAttribute, untracked } from '@angular/core';
import { LcIconComponent } from '@lionelcointot/ui-angular';
import { LC_FORM_FIELD_CONTROL, LcFormFieldControl } from '../form-field/form-field-control';
import { LcCalendarPanelComponent, type LcCalendarTime } from './calendar-panel.component';
import { LcDateInputComponent } from './date-input.component';
import { DATE_INPUT_TEMPLATE } from './date-input.template';
import { EMPTY_ZONES, MaskChange, Zones, fromIso, fromIsoDateTime, isEmpty, isIsoDateTime, parsePasteDateTime, timeOf, toIso, toIsoDateTime } from './date-mask';

const DAY_MINUTES = 24 * 60;
const MIDNIGHT = '00:00';
const clock = (minutes: number): string => [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, '0')).join(':');

/**
 * Saisie d'une date et d'une heure dans un seul champ : `lc-date-input` avec deux zones de plus (heure sur 24 heures, minutes) et une ligne
 * « Heure » sous le calendrier. Champ natif `datetime-local` là où `lc-date-input` prend `date` (`LC_DATE_PICKER`).
 * Valeur (model) : texte ISO local `AAAA-MM-JJTHH:mm`, sans fuseau (l'application pose le sien), ou `null` tant que la date ou l'heure manque.
 * `min` et `max` ont la même forme ; comme pour `lc-date-input`, ils bornent le panneau, pas la frappe : le formulaire valide.
 *
 * @example
 * <lc-form-field label="Début"><lc-date-time-input [formField]="form.start" [allDay]="allDay()" /></lc-form-field>
 */
@Component({
  selector: 'lc-date-time-input',
  imports: [LcIconComponent],
  template: DATE_INPUT_TEMPLATE,
  styleUrls: ['../shared/field-frame.css', './date-input.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: LC_FORM_FIELD_CONTROL, useFactory: () => inject(LcDateTimeInputComponent)['fieldControl'] }],
  host: { class: 'lc-date-time-input' },
})
export class LcDateTimeInputComponent extends LcDateInputComponent {
  /** Journée entière : seule la date se saisit et s'affiche. L'heure reste dans la valeur (`00:00` si elle n'a jamais été choisie) et revient avec `false`. */
  readonly allDay = input(false, { transform: booleanAttribute });
  /** Pas de la liste des heures du panneau, en minutes. La frappe reste libre à la minute ; une heure hors du pas s'ajoute à la liste. */
  readonly minuteStep = input(15, { transform: numberAttribute });

  protected override readonly valueFormat = 'AAAA-MM-JJTHH:mm';

  /** Ce que lit `lc-form-field` : l'erreur d'une saisie incomplète aussi avec `[(value)]`, sans formulaire. */
  protected readonly fieldControl: LcFormFieldControl = {
    controlId: this.controlId,
    labelable: true,
    invalid: computed(() => this.invalid() || this.parseErrors().length > 0),
    touched: computed(() => this.touched() || this.blurred()),
    errors: computed(() => [...this.errors(), ...this.parseErrors()]),
    focus: () => this.focus(),
  };

  /** Heures proposées ; `null` : pas de ligne « Heure ». */
  private readonly times = computed<readonly LcCalendarTime[] | null>(() => {
    if (this.allDay()) return null;
    const zones = this.zones();
    const [day, chosen] = [toIso(zones), timeOf(zones)];
    const [min, max] = [this.min(), this.max()];
    const step = Math.max(1, Math.floor(this.minuteStep()) || 15);
    const values = Array.from({ length: Math.ceil(DAY_MINUTES / step) }, (_, index) => clock(index * step));
    if (chosen && !values.includes(chosen)) values.push(chosen);
    return values.sort().map((value) => {
      const moment = `${day}T${value}`;
      return { value, selected: value === chosen, disabled: !!day && ((!!min && moment < min) || (!!max && moment > max)) };
    });
  });

  constructor() {
    super();
    // Passage en journée entière sur une saisie incomplète : une date sans heure devient une valeur, une heure sans date s'efface.
    effect(() => {
      if (!this.allDay() || !this.isCalendar) return;
      untracked(() => {
        const zones = this.zones();
        if (!isEmpty(zones) && !toIsoDateTime(zones)) this.commit(zones);
      });
    });
  }

  protected override withTime(): boolean {
    return !this.allDay();
  }

  protected override read(zones: Zones): string | null {
    return toIsoDateTime(zones);
  }

  protected override write(value: string | null): Zones {
    return fromIsoDateTime(value);
  }

  protected override isValid(value: string): boolean {
    return isIsoDateTime(value);
  }

  protected override parseText(text: string): MaskChange | null {
    const change = parsePasteDateTime(text, this.order(), this.zones());
    return change && { ...change, zone: this.order().includes(change.zone) ? change.zone : this.order()[2] };
  }

  protected override incompleteMessage(zones: Zones): string {
    return this.allDay() ? this.labels.dateIncomplete : toIso(zones) ? this.labels.dateTimeMissing : this.labels.dateTimeIncomplete;
  }

  protected override changeLabel(value: string): string {
    const date = this.longDate(value.slice(0, 10));
    return this.allDay() ? this.labels.dateChange(date) : this.labels.dateTimeChange(date, value.slice(11));
  }

  protected override nativeType(): string {
    return this.allDay() ? 'date' : 'datetime-local';
  }

  protected override nativeText(value: string | null | undefined): string | null {
    return value ? (this.allDay() ? value.slice(0, 10) : value) : null;
  }

  protected override fromNative(text: string): string | null | undefined {
    if (!text) return null;
    // Certains navigateurs ajoutent les secondes.
    const value = this.allDay() ? `${text}T${this.validValue()?.slice(11) ?? MIDNIGHT}` : text.slice(0, 16);
    return isIsoDateTime(value) ? value : undefined;
  }

  /** En journée entière, l'heure cachée ne bloque pas la saisie : minuit par défaut, et plus rien quand la date est vidée. */
  protected override commit(zones: Zones, error = false): void {
    if (!this.allDay()) return super.commit(zones, error);
    const [hour, minute] = (timeOf(zones) ?? MIDNIGHT).split(':');
    const visible = !!(zones.day || zones.month || zones.year);
    super.commit(visible ? { ...zones, hour, minute } : EMPTY_ZONES, error && visible);
  }

  protected override configurePanel(panel: ComponentRef<LcCalendarPanelComponent>, first: boolean): void {
    super.configurePanel(panel, first);
    panel.setInput('selection', { from: toIso(this.zones()), to: null });
    panel.setInput('min', this.min()?.slice(0, 10) ?? null);
    panel.setInput('max', this.max()?.slice(0, 10) ?? null);
    panel.setInput('times', this.times());
    if (first) panel.instance.timePicked.subscribe((time) => this.pick({ hour: time.slice(0, 2), minute: time.slice(3) }));
  }

  /** Avec l'heure, le panneau reste ouvert : il se ferme par « Terminé », Échap ou un clic à côté. */
  protected override pickDay(iso: string): void {
    this.pick(fromIso(iso));
    if (this.allDay()) this.calendar.close(true);
  }

  private pick(zones: Partial<Zones>): void {
    this.commit({ ...this.zones(), ...zones });
    this.refresh(false);
  }

  /** Panneau refermé sur une saisie incomplète : comme à la sortie du champ. */
  protected override onPanelClosed(): void {
    const zones = this.zones();
    if (!isEmpty(zones) && !toIsoDateTime(zones)) this.onBlur();
  }
}
