import { ChangeDetectionStrategy, Component, ComponentRef, booleanAttribute, computed, effect, inject, input, numberAttribute, untracked } from '@angular/core';
import { LcIconComponent, lcAddDays } from '@lionelcointot/ui-angular';
import { LC_FORM_FIELD_CONTROL, LcFormFieldControl } from '../form-field/form-field-control';
import { LcCalendarPanelComponent, type LcCalendarTime } from './calendar-panel.component';
import { LcDateInputComponent } from './date-input.component';
import { DATE_INPUT_TEMPLATE } from './date-input.template';
import { EMPTY_ZONES, MaskChange, Zones, fromIso, fromIsoDateTime, isEmpty, isIsoDateTime, parsePasteDateTime, timeOf, toIso, toIsoDateTime, withMidnight } from './date-mask';

const DAY_MINUTES = 24 * 60;
const DEFAULT_STEP = 15;
const MIDNIGHT = '00:00';
const LAST_MINUTE = '23:59';
/** Borne `AAAA-MM-JJTHH:mm`, ou `AAAA-MM-JJ` complétée par `time` ; `undefined` si elle est absente ou illisible. */
const bound = (value: string | undefined, time: string): string | undefined =>
  [value, `${value}T${time}`].find((moment) => !!moment && isIsoDateTime(moment));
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
  host: { class: 'lc-date-time-input', '(focusout)': 'onFocusOut($event)' },
})
export class LcDateTimeInputComponent extends LcDateInputComponent {
  /** Journée entière : seule la date se saisit et s'affiche. L'heure reste dans la valeur (`00:00` si elle n'a jamais été choisie) et revient avec `false`. */
  readonly allDay = input(false, { transform: booleanAttribute });
  /** Pas de la liste des heures du panneau, en minutes. La frappe reste libre à la minute ; une heure hors du pas s'ajoute à la liste. */
  readonly minuteStep = input(DEFAULT_STEP, { transform: numberAttribute });

  protected override readonly valueFormat = 'AAAA-MM-JJTHH:mm';

  /** Ce que lit `lc-form-field` : l'erreur d'une saisie incomplète aussi avec `[(value)]`, sans formulaire. */
  protected readonly fieldControl: LcFormFieldControl = {
    controlId: this.controlId,
    labelable: true,
    invalid: computed(() => this.invalid() || this.parseErrors().length > 0),
    touched: computed(() => this.touched() || this.parseErrors().length > 0),
    // Une saisie incomplète dit ce qui manque : « obligatoire » n'apprendrait rien de plus.
    errors: computed(() => (this.parseErrors().length ? this.parseErrors() : this.errors())),
    composing: this.composing,
    focus: () => this.focus(),
  };

  /** Heures de la liste : la journée au pas demandé, plus l'heure en cours quand elle est hors du pas. */
  private readonly clockTimes = computed(() => {
    const asked = Math.floor(this.minuteStep());
    const step = asked >= 1 && asked < DAY_MINUTES ? asked : DEFAULT_STEP;
    const values = Array.from({ length: Math.ceil(DAY_MINUTES / step) }, (_, index) => clock(index * step));
    const chosen = timeOf(this.zones());
    return chosen && !values.includes(chosen) ? [...values, chosen].sort() : values;
  });

  /** Heures proposées ; `null` : pas de ligne « Heure ». */
  private readonly times = computed<readonly LcCalendarTime[] | null>(() => {
    if (this.allDay()) return null;
    const [day, chosen] = [toIso(this.zones()), timeOf(this.zones())];
    return this.clockTimes().map((value) => ({ value, selected: value === chosen, disabled: !!day && !this.isAllowed(`${day}T${value}`) }));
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

  /** Une borne sans heure vaut toute la journée ; illisible, elle ne borne rien. */
  protected override lowest(): string | undefined {
    return bound(this.min(), MIDNIGHT);
  }

  protected override highest(): string | undefined {
    return bound(this.max(), LAST_MINUTE);
  }

  private isAllowed(moment: string): boolean {
    const [min, max] = [this.lowest(), this.highest()];
    return (!min || moment >= min) && (!max || moment <= max);
  }

  /** Jour d'une borne pour le calendrier ; il passe au voisin (`shift`) quand aucune heure de la liste n'y est permise. */
  private boundDay(moment: string | undefined, shift: 1 | -1): string | null {
    const day = moment?.slice(0, 10);
    if (!day) return null;
    return this.allDay() || this.clockTimes().some((time) => this.isAllowed(`${day}T${time}`)) ? day : lcAddDays(day, shift);
  }

  protected override parseText(text: string): MaskChange | null {
    return parsePasteDateTime(text, this.order(), this.zones());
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

  /** En journée entière, l'heure cachée ne bloque pas la saisie : ce qui manque vaut 00, et plus rien ne reste quand la date est vidée. */
  protected override commit(zones: Zones, error = false): void {
    if (!this.allDay()) return super.commit(zones, error);
    const visible = !!(zones.day || zones.month || zones.year);
    super.commit(visible ? withMidnight(zones) : EMPTY_ZONES, error && visible);
  }

  protected override configurePanel(panel: ComponentRef<LcCalendarPanelComponent>, first: boolean): void {
    // Safari ne donne pas le focus à un bouton cliqué : le champ s'est cru quitté. L'erreur attend la fermeture du panneau.
    if (first && this.parseErrors().length) this.commit(this.zones());
    super.configurePanel(panel, first);
    panel.setInput('selection', { from: toIso(this.zones()), to: null });
    panel.setInput('min', this.boundDay(this.lowest(), 1));
    panel.setInput('max', this.boundDay(this.highest(), -1));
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

  /** Le champ, son bouton et son panneau ne font qu'un : passer de l'un à l'autre n'est pas quitter le champ (`onFocusOut`). */
  protected override onBlur(): void {}

  protected onFocusOut(event: FocusEvent): void {
    if (!this.calendar.isOpen() && !this.host.contains(event.relatedTarget as Node | null)) super.onBlur();
  }

  /** Panneau refermé sur une saisie incomplète, ou par un clic ailleurs (le focus ne revient pas au bouton) : le champ est quitté. */
  protected override onPanelClosed(): void {
    const zones = this.zones();
    const incomplete = !isEmpty(zones) && !toIsoDateTime(zones);
    if (incomplete || !this.host.contains(this.host.ownerDocument.activeElement)) super.onBlur();
  }
}
