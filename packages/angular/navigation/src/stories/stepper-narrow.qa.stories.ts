import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcStepperComponent, type LcStep } from '@lionelcointot/ui-angular/navigation';

// Fixture de `node tools/qa/stepper-narrow-browser.mjs` : nombre d'étapes et étape en cours réglés par l'adresse (`&args=count:8;current:3`).

interface Args {
  readonly count: number;
  readonly current: number;
  readonly compact: 'auto' | boolean;
}

const steps = ({ count, current }: Args): LcStep[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `step-${index + 1}`,
    label: `Étape ${index + 1}`,
    state: index < current ? 'done' : index === current ? 'current' : 'upcoming',
  }));

const meta: Meta<Args> = {
  title: 'QA/Stepper narrow',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [LcStepperComponent] })],
  argTypes: { compact: { control: 'inline-radio', options: ['auto', true, false] } },
  args: { count: 8, current: 3, compact: 'auto' },
};
export default meta;

export const ManySteps: StoryObj<Args> = {
  render: (args) => ({
    props: { steps: steps(args), compact: args.compact },
    template: `<lc-stepper ariaLabel="Progression du parcours" [steps]="steps" [compact]="compact" />`,
  }),
};
