import { signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { commonArgTypes, fixedExample } from '@lc/storybook';
import { LcFormFieldComponent, LcMultiselectComponent } from '@lionelcointot/ui-angular/forms';

const TEAMS = [
  'Accueil', 'Achats', 'Atelier', 'Comptabilité', 'Développement', 'Direction', 'Expédition', 'Juridique', 'Logistique', 'Qualité', 'Relations', 'Support',
];
const display = (team: string) => team;
const trackBy = (team: string) => team;
const count = (n: number) => `${n} équipes`;

interface PlaygroundArgs {
  placeholder: string;
  selectAllLabel: string;
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
  touched: boolean;
  size: 'small' | 'medium' | 'large';
  fillMode: 'solid' | 'outline' | 'flat';
  rounded: 'none' | 'small' | 'medium' | 'large' | 'full';
}

/**
 * Pick several items in a searchable list with checkboxes. The closed field shows the single value, or the count given by `countLabel`.
 * The list stays open while ticking; chosen items move to the top each time it opens.
 *
 * Import: `import { LcMultiselectComponent } from '@lionelcointot/ui-angular/forms';`
 */
const meta: Meta<PlaygroundArgs> = {
  title: 'Forms/Multiselect',
  component: LcMultiselectComponent,
  decorators: [moduleMetadata({ imports: [LcMultiselectComponent, LcFormFieldComponent] })],
  args: { placeholder: 'Choisir des équipes', selectAllLabel: 'Tout sélectionner', disabled: false, readonly: false, required: false, invalid: false, touched: false, size: 'medium', fillMode: 'solid', rounded: 'medium' },
  argTypes: { size: commonArgTypes.size, fillMode: commonArgTypes.fillMode, rounded: commonArgTypes.rounded },
};
export default meta;
type Story = StoryObj<PlaygroundArgs>;

/** Every input is bound: change them in the Controls panel. */
export const Playground: Story = {
  // `invalid` et `touched` ne se voient qu'après interaction dans un champ de formulaire : vérifiés à la main.
  parameters: { controlsCheck: { stateDependent: ['selectAllLabel', 'invalid', 'touched'] } },
  render: (args) => ({
    props: { ...args, teams: TEAMS, display, trackBy, count, chosen: signal<readonly string[]>([]) },
    template: `
      <div style="max-width:24rem;min-height:26rem">
        <lc-form-field label="Équipes">
          <lc-multiselect [options]="teams" [displayWith]="display" [trackBy]="trackBy" [countLabel]="count" [(value)]="chosen"
            [placeholder]="placeholder" [selectAllLabel]="selectAllLabel" [size]="size" [fillMode]="fillMode" [rounded]="rounded"
            [disabled]="disabled" [readonly]="readonly" [required]="required" [invalid]="invalid" [touched]="touched" />
        </lc-form-field>
        <p style="margin-top:1rem">Valeur : {{ chosen().join(', ') || 'aucune' }}</p>
      </div>`,
  }),
};

/** Nothing, one value (shown as is), several values (counted). */
export const Summary: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { teams: TEAMS, display, trackBy, count, none: [], one: ['Atelier'], many: TEAMS.slice(0, 10) },
    template: `
      <div style="display:grid;gap:var(--lc-sys-space-4);max-width:24rem">
        <lc-multiselect ariaLabel="Aucune équipe" placeholder="Choisir des équipes" [options]="teams" [displayWith]="display" [trackBy]="trackBy" [countLabel]="count" [value]="none" />
        <lc-multiselect ariaLabel="Une équipe" [options]="teams" [displayWith]="display" [trackBy]="trackBy" [countLabel]="count" [value]="one" />
        <lc-multiselect ariaLabel="Plusieurs équipes" [options]="teams" [displayWith]="display" [trackBy]="trackBy" [countLabel]="count" [value]="many" />
      </div>`,
  }),
};
