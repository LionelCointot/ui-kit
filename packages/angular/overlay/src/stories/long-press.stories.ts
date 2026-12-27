import { signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { commonArgTypes, fixedExample } from '@lc/storybook';
import { LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';
import { LcLongPressDirective } from '@lionelcointot/ui-angular/overlay';

/**
 * Press and hold on a kit button: `(lcLongPress)` fires once when the button has been held long enough (1000 ms, token
 * `--lc-long-press-duration`), while a ring fills around it. Releasing early, leaving the button, scrolling or Escape cancels.
 * A click without a hold (assistive technology) arms the button, a second one confirms. `(click)` is not used on such a button.
 *
 * Import: `import { LcLongPressDirective } from '@lionelcointot/ui-angular/overlay';`
 */
const meta: Meta = {
  title: 'Overlays/Long press',
  component: LcLongPressDirective,
  decorators: [moduleMetadata({ imports: [LcLongPressDirective, LcButtonComponent, LcIconComponent] })],
  args: { themeColor: 'neutral', fillMode: 'outline', size: 'medium', rounded: 'medium', disabled: false, label: 'Vider la liste' },
  argTypes: {
    themeColor: commonArgTypes.themeColor,
    fillMode: commonArgTypes.fillMode,
    size: commonArgTypes.size,
    rounded: commonArgTypes.rounded,
  },
};
export default meta;
type Story = StoryObj;

const ROW = 'display:flex;flex-wrap:wrap;gap:var(--lc-sys-space-8);align-items:center;padding:var(--lc-sys-space-8) var(--lc-sys-space-4)';

/** Hold the button: the counter goes up each time the hold reaches its end. */
export const Playground: Story = {
  render: (args) => ({
    props: { ...args, count: signal(0) },
    template: `<div style="${ROW}">
        <button lcButton [themeColor]="themeColor" [fillMode]="fillMode" [size]="size" [rounded]="rounded" [disabled]="disabled" (lcLongPress)="count.set(count() + 1)">{{ label }}</button>
        <span role="status">Actions : {{ count() }}</span>
      </div>`,
  }),
};

/** The ring is the same on every button: solid, outline, flat, each size, icon alone or with a word. */
export const Variants: Story = {
  parameters: fixedExample,
  render: () => ({
    template: `<div style="${ROW}">
      <button lcButton (lcLongPress)="(0)">Envoyer</button>
      <button lcButton fillMode="outline" themeColor="neutral" (lcLongPress)="(0)">Archiver</button>
      <button lcButton fillMode="flat" themeColor="neutral" (lcLongPress)="(0)">Ignorer</button>
      <button lcButton size="small" fillMode="outline" themeColor="neutral" (lcLongPress)="(0)">Petit</button>
      <button lcButton size="large" rounded="full" (lcLongPress)="(0)">Grand</button>
      <button lcButton iconOnly fillMode="flat" themeColor="neutral" aria-label="Envoyer" (lcLongPress)="(0)"><lc-icon name="send" /></button>
    </div>`,
  }),
};

/** The duration is a CSS token, set on the button or on a parent: 300 ms for an item removed often, longer for a heavier action. */
export const Durations: Story = {
  parameters: fixedExample,
  render: () => ({
    template: `<div style="${ROW}">
      <button lcButton fillMode="outline" themeColor="neutral" style="--lc-long-press-duration: 300ms" (lcLongPress)="(0)">300 ms</button>
      <button lcButton fillMode="outline" themeColor="neutral" (lcLongPress)="(0)">1000 ms (par défaut)</button>
      <button lcButton fillMode="outline" themeColor="neutral" style="--lc-long-press-duration: 2s" (lcLongPress)="(0)">2 s</button>
    </div>`,
  }),
};

/**
 * Deletion, two renderings. A (default): neutral outline button, the ring turns red through `--lc-long-press-color` while held.
 * B: red from rest, same ring.
 */
export const Destructive: Story = {
  parameters: fixedExample,
  render: () => ({
    template: `<div style="${ROW};--lc-long-press-color: var(--lc-sys-color-error)">
      <span>A</span>
      <button lcButton fillMode="outline" themeColor="neutral" (lcLongPress)="(0)"><lc-icon name="trash-2" /> Supprimer</button>
      <span>B</span>
      <button lcButton fillMode="solid" themeColor="error" (lcLongPress)="(0)"><lc-icon name="trash-2" /> Supprimer</button>
    </div>`,
  }),
};
