import { signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fixedExample } from '@lc/storybook';
import { LcCodeInputComponent, LcFormFieldComponent } from '@lionelcointot/ui-angular/forms';

const keepCodeChar = (char: string) =>
  '23456789ABCDEFGHJKMNPQRSTUVWXYZ'.includes(char.toUpperCase()) ? char.toUpperCase() : null;

/**
 * Code shown as boxes, one per character (`lc-code-input`): digits by default, other characters through `mapChar`.
 * A single transparent native input covers the boxes, so pasting, copying and autofill work as usual.
 *
 * Import: `import { LcCodeInputComponent } from '@lionelcointot/ui-angular/forms';`
 */
const meta: Meta<LcCodeInputComponent> = {
  title: 'Forms/Code input',
  component: LcCodeInputComponent,
  decorators: [moduleMetadata({ imports: [LcCodeInputComponent, LcFormFieldComponent] })],
  argTypes: {
    length: { control: { type: 'number', min: 1, max: 20 } },
    groupSize: { control: { type: 'number', min: 0, max: 10 } },
    mapChar: { control: false },
  },
  args: { length: 6, groupSize: 0, fullWidth: false, disabled: false, readonly: false, required: false, invalid: false, touched: false },
};
export default meta;
type Story = StoryObj<LcCodeInputComponent>;

/** Every input is bound: change them in the Controls panel. */
export const Playground: Story = {
  // `touched` n'a d'effet qu'avec `invalid` : vérifié à la main.
  parameters: { controlsCheck: { stateDependent: ['touched'] } },
  render: (args) => ({
    props: { ...args, code: signal('123') },
    template: `
      <lc-form-field label="Code à usage unique" [errors]="invalid ? ['Code incorrect'] : []">
        <lc-code-input [(value)]="code" [length]="length" [groupSize]="groupSize" [fullWidth]="fullWidth" [disabled]="disabled" [readonly]="readonly"
          [required]="required" [invalid]="invalid" [touched]="touched" />
      </lc-form-field>`,
  }),
};

/** Empty, filled, disabled, read-only and invalid fields. */
export const States: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { empty: signal(''), code: signal('123456') },
    template: `
      <div style="display:grid;gap:var(--lc-sys-space-4)">
        <lc-form-field label="Vide"><lc-code-input [(value)]="empty" /></lc-form-field>
        <lc-form-field label="Rempli"><lc-code-input [(value)]="code" /></lc-form-field>
        <lc-form-field label="Désactivé"><lc-code-input [(value)]="code" disabled /></lc-form-field>
        <lc-form-field label="Lecture seule"><lc-code-input [(value)]="code" readonly /></lc-form-field>
        <lc-form-field label="Invalide" [errors]="['Code incorrect']"><lc-code-input [(value)]="code" /></lc-form-field>
      </div>`,
  }),
};

/** Sixteen characters in groups of four: `mapChar` upper-cases letters and drops the ones that look alike. */
export const LetterCode: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { code: signal('ABCDEF'), keepCodeChar },
    template: `
      <lc-form-field label="Code à seize signes">
        <lc-code-input [(value)]="code" [length]="16" [groupSize]="4" [mapChar]="keepCodeChar" />
      </lc-form-field>`,
  }),
};

/** Fifteen characters in groups of five; lines only break between groups. */
export const BackupCode: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { code: signal(''), keepCodeChar },
    template: `
      <lc-form-field label="Code de secours">
        <lc-code-input [(value)]="code" [length]="15" [groupSize]="5" [mapChar]="keepCodeChar" />
      </lc-form-field>`,
  }),
};

/** `fullWidth`: the boxes share the width of the field in equal parts, with or without groups. */
export const FullWidth: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { short: signal('123'), long: signal('12345678') },
    template: `
      <div style="display:grid;gap:var(--lc-sys-space-4);max-width:28rem">
        <lc-form-field label="Code à six chiffres"><lc-code-input [(value)]="short" fullWidth /></lc-form-field>
        <lc-form-field label="Code à huit chiffres"><lc-code-input [(value)]="long" [length]="8" [groupSize]="4" fullWidth /></lc-form-field>
      </div>`,
  }),
};
