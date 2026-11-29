import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { StoryMotionNoticeComponent, fixedExample } from '@lc/storybook';
import { LcCardStackComponent, LcCardStackItemDirective } from '@lionelcointot/ui-angular/layout';

/**
 * Stack of cards, iOS-notification style: the first `rows` cards sit in rows, the next ones pile up under the last row (2 edges visible)
 * and scroll one row at a time like a vertical carousel (wheel, finger, arrow keys). The height is fixed: the one of the first `rows` cards.
 * With `rows` cards or fewer, everything is laid flat. At either end the gesture goes back to the page.
 * Each card is marked `lcCardStackItem`, and must not carry `lcReveal` (the stack carries it on its host).
 *
 * Import: `import { LcCardStackComponent, LcCardStackItemDirective } from '@lionelcointot/ui-angular/layout';`
 */
const meta: Meta<LcCardStackComponent> = {
  title: 'Layout/Card stack',
  component: LcCardStackComponent,
  decorators: [moduleMetadata({ imports: [LcCardStackComponent, LcCardStackItemDirective, StoryMotionNoticeComponent] })],
  args: { rows: 3, position: 0, ariaLabel: 'À traiter' },
  argTypes: { position: { control: { type: 'number', min: 0 } }, ariaLabel: { control: 'text' } },
};
export default meta;
type Story = StoryObj<LcCardStackComponent>;

const card = `display:block;padding:var(--lc-sys-space-4);border-radius:var(--lc-sys-radius-xl);background:var(--lc-sys-color-surface-raised);box-shadow:var(--lc-sys-shadow-1);color:inherit;text-decoration:none`;
const cards = (count: number): string =>
  Array.from({ length: count }, (_, i) => `<a lcCardStackItem href="#card-${i + 1}" style="${card}"><strong>Tuile ${i + 1}</strong><br>${(i + 1) * 3} dossiers</a>`).join('\n');

/** Every input is bound: change them in the Controls panel. */
export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `<lc-card-stack style="max-width:24rem" [rows]="rows" [ariaLabel]="ariaLabel" [(position)]="position">${cards(6)}</lc-card-stack>`,
  }),
};

/** Five cards for three rows: scroll with the wheel, a finger or the arrow keys; the last two cards show as edges under the third row. */
export const FiveCards: Story = {
  parameters: fixedExample,
  render: () => ({
    template: `<lc-card-stack style="max-width:24rem" [rows]="3" ariaLabel="À traiter">${cards(5)}</lc-card-stack>`,
  }),
};

/** Three cards for three rows: laid flat, no stack, no carousel. */
export const ThreeCards: Story = {
  parameters: fixedExample,
  render: () => ({
    template: `<lc-card-stack style="max-width:24rem" [rows]="3" ariaLabel="À traiter">${cards(3)}</lc-card-stack>`,
  }),
};

const REDUCED_MOTION_CODE = `import { Component } from '@angular/core';
import { LcCardStackComponent, LcCardStackItemDirective } from '@lionelcointot/ui-angular/layout';

@Component({
  selector: 'app-example',
  imports: [LcCardStackComponent, LcCardStackItemDirective],
  template: \`
    <lc-card-stack [rows]="3" ariaLabel="À traiter">
      <!-- une carte par élément, marquée lcCardStackItem -->
    </lc-card-stack>\`,
})
export class ExampleComponent {}`;

/** With reduced motion (system setting), the stack neither follows the finger nor slides: the row changes at once. */
export const ReducedMotion: Story = {
  parameters: { ...fixedExample, docs: { source: { code: REDUCED_MOTION_CODE } } },
  render: () => ({
    template: `<lc-story-motion-notice /><lc-card-stack style="max-width:24rem" [rows]="3" ariaLabel="À traiter">${cards(5)}</lc-card-stack>`,
  }),
};
