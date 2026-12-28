import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fixedExample } from '@lc/storybook';
import { LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';
import { LcFormFieldComponent, LcInputDirective, LcNumberInputComponent, LcSegmentedControlComponent, LcSwitchComponent, LcSelectDirective, LcDateInputComponent } from '@lionelcointot/ui-angular/forms';

@Component({
  selector: 'lc-forms-demo',
  imports: [LcFormFieldComponent, LcInputDirective, LcNumberInputComponent,
    LcSegmentedControlComponent, LcSwitchComponent, LcSelectDirective, LcDateInputComponent],
  template: `
    <form style="display:grid;gap:var(--lc-sys-space-4, 16px);max-width:28rem" (submit)="$event.preventDefault()">
      <lc-form-field label="Nom du projet" hint="Visible dans la liste des projets">
        <input lcInput type="text" [value]="'Refonte du site'" />
      </lc-form-field>
      <lc-form-field label="Budget" required>
        <lc-number-input format="money" [(value)]="budget" />
      </lc-form-field>
      <lc-form-field label="Remise" [errors]="discount() !== null && discount()! > 10 ? ['La remise doit rester inférieure à 10 %'] : []">
        <lc-number-input format="percent" [(value)]="discount" [decimals]="3" />
      </lc-form-field>
      <lc-form-field label="Durée">
        <lc-number-input [(value)]="months" unit="mois" [showStepper]="true" [min]="12" [max]="360" />
      </lc-form-field>
      <lc-form-field label="Date de début"><lc-date-input [(value)]="start" /></lc-form-field>
      <lc-form-field label="Type de projet">
        <select lcSelect><option>Interne</option><option>Client</option></select>
      </lc-form-field>
      <lc-segmented-control ariaLabel="Vue" [options]="views" [(value)]="view" />
      <button lcSwitch [(checked)]="notified" aria-label="Notifications par e-mail"></button>
    </form>
  `,
})
class FormsDemoComponent {
  readonly budget = signal<number | null>(250000);
  readonly discount = signal<number | null>(3.5);
  readonly months = signal<number | null>(240);
  readonly start = signal<string | null>('2026-01-15');
  readonly view = signal<string | null>('total');
  readonly notified = signal(true);
  readonly views = [{ value: 'total', label: 'Cumul' }, { value: 'team', label: 'Par équipe' }, { value: 'year', label: 'Par année' }];
}

/**
 * Wrapper that gives any form control a visible label, a hint and error messages, all linked by `aria-describedby`.
 * Wrap one control: `lcInput`, `lcSelect`, `lc-number-input`, `lc-date-input`, `lc-combobox`, `lc-slider`…
 *
 * Import: `import { LcFormFieldComponent } from '@lionelcointot/ui-angular/forms';`
 */
const meta: Meta<LcFormFieldComponent> = {
  title: 'Forms/Form field',
  component: LcFormFieldComponent,
  decorators: [moduleMetadata({ imports: [FormsDemoComponent, LcFormFieldComponent, LcInputDirective] })],
  args: { label: 'Nom du projet', hint: 'Visible dans la liste des projets', hintPlacement: 'below', labelHidden: false, required: false, layout: 'stacked', errors: [] },
  argTypes: {
    hintPlacement: { control: 'inline-radio', options: ['below', 'above'] },
    layout: { control: 'inline-radio', options: ['stacked', 'inline'] },
    errors: { control: 'object' },
    state: { control: false },
  },
};
export default meta;
type Story = StoryObj<LcFormFieldComponent>;

/** Every input is bound: change them in the Controls panel (`errors` takes a list of messages). */
export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="max-width:28rem">
        <lc-form-field [label]="label" [hint]="hint" [hintPlacement]="hintPlacement" [labelHidden]="labelHidden" [required]="required" [layout]="layout" [errors]="errors">
          <input lcInput type="text" />
        </lc-form-field>
      </div>`,
  }),
};

/** `hintPlacement="above"`: the hint reads between the label and the control (still linked by `aria-describedby`). */
export const HintAbove: Story = {
  parameters: fixedExample,
  render: () => ({
    template: `
      <div style="max-width:28rem">
        <lc-form-field label="Nom du projet" hint="Visible dans la liste des projets" hintPlacement="above">
          <input lcInput type="text" />
        </lc-form-field>
      </div>`,
  }),
};

/** `labelHidden`: the label stays the accessible name of the control but is not drawn (for a control that carries its own visual cue). */
export const LabelHidden: Story = {
  parameters: fixedExample,
  render: () => ({
    template: `
      <div style="max-width:28rem">
        <lc-form-field label="Rechercher" hint="Le libellé est lu par les lecteurs d'écran" labelHidden>
          <input lcInput type="search" placeholder="Rechercher" />
        </lc-form-field>
      </div>`,
  }),
};

/**
 * `[lcPrefix]` and `[lcSuffix]`: an ornament (icon, short text) sits inside the field box, which keeps its height, width and states;
 * a button stays beside the field.
 */
export const Affixes: Story = {
  parameters: fixedExample,
  decorators: [moduleMetadata({ imports: [LcFormFieldComponent, LcInputDirective, LcSelectDirective, LcNumberInputComponent, LcDateInputComponent, LcIconComponent, LcButtonComponent] })],
  render: () => ({
    template: `
      <div style="display:grid;gap:var(--lc-sys-space-4);max-width:20rem">
        <lc-form-field label="Sans ornement"><input lcInput id="plain" placeholder="Rechercher" /></lc-form-field>
        <lc-form-field label="Recherche"><lc-icon lcPrefix name="search" /><input lcInput id="search" type="search" placeholder="Rechercher" /></lc-form-field>
        <lc-form-field label="Loyer"><input lcInput id="money" value="850" /><span lcSuffix>€</span></lc-form-field>
        <lc-form-field label="Durée"><lc-icon lcPrefix name="clock" /><lc-number-input id="months" [value]="12" /><span lcSuffix>mois</span></lc-form-field>
        <lc-form-field label="Échéance"><lc-icon lcPrefix name="info" /><lc-date-input id="due" /></lc-form-field>
        <lc-form-field label="Unité"><select lcSelect id="unit"><option>Mètres carrés</option><option disabled>Hectares</option></select><span lcSuffix>par lot</span></lc-form-field>
        <lc-form-field label="Site"><lc-icon lcPrefix name="search" /><span lcPrefix>https://</span><input lcInput id="url" value="exemple.fr" /></lc-form-field>
        <lc-form-field label="Montant et actions">
          <input lcInput id="amount" value="120" /><span lcSuffix>€</span>
          <button lcSuffix lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" aria-label="Recalculer"><lc-icon name="rotate-ccw" /></button>
          <button lcSuffix lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" aria-label="Retirer"><lc-icon name="trash-2" /></button>
        </lc-form-field>
        <lc-form-field label="Champ nu"><lc-icon lcPrefix name="search" /><input id="bare" /></lc-form-field>
        <lc-form-field label="En erreur" [errors]="['Saisie attendue']"><lc-icon lcPrefix name="search" /><input lcInput id="invalid" /></lc-form-field>
        <lc-form-field label="Désactivé"><lc-icon lcPrefix name="search" /><input lcInput id="off" value="Figé" disabled /></lc-form-field>
        <lc-form-field label="Lecture seule"><lc-icon lcPrefix name="search" /><input lcInput id="read" value="Lu" readonly /></lc-form-field>
        <lc-form-field label="Avec un bouton">
          <input lcInput id="with-button" value="14 juillet" />
          <button lcSuffix lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" aria-label="Retirer ce jour"><lc-icon name="trash-2" /></button>
        </lc-form-field>
      </div>`,
  }),
};

/** A complete form mixing text, money, percentage, number, date, select, segmented control and switch. */
export const CompleteForm: Story = {
  parameters: fixedExample,
  render: () => ({ template: '<lc-forms-demo />' }),
};
