import { ChangeDetectionStrategy, Component, booleanAttribute, computed, effect, forwardRef, input, isDevMode, numberAttribute } from '@angular/core';
import { LcIconComponent, LcValueFormat } from '@lionelcointot/ui-angular';
import { LC_FORM_FIELD_CONTROL } from '../form-field/form-field-control';
import { LcNumericInputBase, NUMERIC_INPUT_HOST, NUMERIC_INPUT_TEMPLATE } from './numeric-input-base';

export type LcNumberInputFormat = Extract<LcValueFormat, 'number' | 'money' | 'percent'>;

/** Valeur absente : le défaut dépend du format. */
const optionalNumber = (value: unknown): number | undefined => (value == null ? undefined : numberAttribute(value));

/**
 * Saisie numérique selon `format` :
 * - `number` (défaut) : 0 décimale, pas 1, unité (ex. « mois ») et boutons − et + facultatifs ;
 * - `money` : 2 décimales, symbole de la devise configurée, pas de pas (« 250 000 € ») ;
 * - `percent` : points de pourcentage, 2 décimales, « % », pas 0,05 (3.5 = « 3,5 % »).
 * `decimals` et `step` explicites l'emportent ; `unit` et `showStepper` sont ignorés hors `number` (avertissement en développement).
 */
@Component({
  selector: 'lc-number-input',
  imports: [LcIconComponent],
  template: NUMERIC_INPUT_TEMPLATE,
  styleUrl: '../shared/field-frame.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: LC_FORM_FIELD_CONTROL, useExisting: forwardRef(() => LcNumberInputComponent) }],
  host: { ...NUMERIC_INPUT_HOST, class: 'lc-number-input' },
})
export class LcNumberInputComponent extends LcNumericInputBase {
  readonly format = input<LcNumberInputFormat>('number');
  /** Décimales conservées à la sortie du champ (défaut : 0 en `number`, 2 sinon). */
  readonly decimals = input(undefined, { transform: optionalNumber });
  /** Pas des flèches et des boutons (défaut : 1 en `number`, 0,05 en `percent`, aucun en `money`). */
  readonly step = input(undefined, { transform: optionalNumber });
  /** Unité affichée après la valeur (ex. « mois »), `number` seulement. */
  readonly unit = input<string>();
  /** Boutons − et + (avec aria-label), `number` seulement. */
  readonly showStepper = input(false, { transform: booleanAttribute });

  protected readonly decimalPlaces = computed(() => this.decimals() ?? (this.format() === 'number' ? 0 : 2));
  protected readonly unitText = computed(() => {
    switch (this.format()) {
      case 'money': return this.formatService.currencySymbol;
      case 'percent': return '%';
      default: return this.unit() || null;
    }
  });
  protected readonly stepValue = computed(() => {
    const format = this.format();
    return format === 'money' ? null : (this.step() ?? (format === 'percent' ? 0.05 : 1));
  });
  protected override readonly stepperVisible = computed(() => this.format() === 'number' && this.showStepper());

  constructor() {
    super();
    if (isDevMode()) {
      effect(() => {
        if (this.format() === 'number') return;
        if (this.unit()) console.warn(`[lc-number-input] \`unit\` est ignoré avec format="${this.format()}".`);
        if (this.showStepper()) console.warn(`[lc-number-input] \`showStepper\` est ignoré avec format="${this.format()}".`);
      });
    }
  }
}
