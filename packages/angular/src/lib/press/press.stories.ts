import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcPressDirective } from './press.directive';

/**
 * Gives an application's own card or row the kit's answer to a press: a `card` sinks like a linked `lc-card`, a `row` is tinted without sinking.
 * Put it on the link or button itself, or on the box that holds the stretched link; other buttons inside the box do not make it react.
 * A card takes the resting shadow and line of `lc-card`: give it a background and a radius, no `box-shadow`.
 * Import: `import { LcPressDirective } from '@lionelcointot/ui-angular';`.
 */
const meta: Meta<LcPressDirective> = {
  title: 'Foundations/Press',
  component: LcPressDirective,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [LcPressDirective] })],
  argTypes: { lcPress: { control: 'inline-radio', options: ['card', 'row'] } },
  args: { lcPress: 'card' },
};

export default meta;
type Story = StoryObj<LcPressDirective>;

const surface = 'display: block; padding: var(--lc-sys-space-4); border: 0; border-radius: var(--lc-sys-radius-xl); background: var(--lc-sys-color-surface-raised); color: var(--lc-sys-color-on-surface); font: inherit; text-align: start; inline-size: 100%';

export const Playground: Story = {
  render: (args) => ({
    props: { ...args },
    template: `<button type="button" [lcPress]="lcPress" style="${surface}">Projet Atlas</button>`,
  }),
};

/** A card with a stretched link, and a card of rows. */
export const CardAndRows: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display: grid; gap: var(--lc-sys-space-4)">
        <div lcPress style="${surface}; position: relative; box-sizing: border-box">
          Tâches en cours
          <a href="#" aria-label="Ouvrir les tâches en cours" style="position: absolute; inset: 0; border-radius: inherit"></a>
        </div>
        <div style="${surface}; box-sizing: border-box">
          <a lcPress="row" href="#" style="display: block; padding: var(--lc-sys-space-default); border-radius: var(--lc-sys-radius-md); color: inherit">Projet Atlas</a>
          <button lcPress="row" type="button" style="display: block; inline-size: 100%; padding: var(--lc-sys-space-default); border: 0; border-radius: var(--lc-sys-radius-md); background: transparent; color: inherit; font: inherit; text-align: start">Projet Boréal</button>
        </div>
      </div>`,
  }),
};
