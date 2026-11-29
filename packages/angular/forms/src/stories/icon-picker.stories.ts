import { signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fixedExample } from '@lc/storybook';
import { LcFormFieldComponent, LcIconPickerComponent } from '@lionelcointot/ui-angular/forms';

/**
 * Inline icon grid (`lc-icon-picker`): the catalogue icons grouped by family, one native radio group (Tab enters, arrows move and choose).
 * No dialog or menu: the application hosts it, for example in an `lc-dialog`. The accessible name of each icon is its label.
 *
 * Import: `import { LcIconPickerComponent } from '@lionelcointot/ui-angular/forms';`
 */
const meta: Meta<LcIconPickerComponent> = {
  title: 'Forms/Icon picker',
  component: LcIconPickerComponent,
  decorators: [moduleMetadata({ imports: [LcIconPickerComponent, LcFormFieldComponent] })],
  args: { ariaLabel: 'Icône de la catégorie', families: null, disabled: false },
  argTypes: {
    families: { control: 'object' },
    value: { control: false },
    id: { control: false },
    touch: { action: 'touch' },
  },
};
export default meta;
type Story = StoryObj<LcIconPickerComponent>;

/** Every input is bound: change them in the Controls panel. */
export const Playground: Story = {
  render: (args) => ({
    props: { ...args, value: signal<string | null>('droplet') },
    template: `<div style="max-width:40rem"><lc-icon-picker [ariaLabel]="ariaLabel" [families]="families" [disabled]="disabled" [value]="value()" (valueChange)="value.set($event)" /></div>`,
  }),
};

/** All families, in the order of the catalogue. */
export const ByFamily: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { value: signal<string | null>('flame') },
    template: `
      <div style="max-width:40rem">
        <lc-form-field label="Icône de la catégorie">
          <lc-icon-picker [value]="value()" (valueChange)="value.set($event)" />
        </lc-form-field>
      </div>`,
  }),
};

/** `families` restricts the grid (and sets the order of the families). */
export const Restricted: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { families: ['water', 'electricity', 'heating'], value: signal<string | null>(null) },
    template: `<div style="max-width:40rem"><lc-icon-picker ariaLabel="Icône du lot technique" [families]="families" [value]="value()" (valueChange)="value.set($event)" /></div>`,
  }),
};
