import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fixedExample } from '@lc/storybook';
import { LcTruncateDirective } from '@lionelcointot/ui-angular';

/**
 * Single-line text cut with an ellipsis. On hover or focus the text scrolls at a constant speed to its end, then back;
 * nothing moves when it fits. With `prefers-reduced-motion: reduce` it does not scroll and `title` holds the full text, only when it overflows.
 * Three modes: `once` (there, then back without a pause at the end), `back-and-forth` (pause at the end, back, stop), `loop` (default: continuous while the pointer stays; a click stops it, another restarts it).
 * Theme: tokens `truncate.mode`, `truncate.speed` (pixels per second) and `truncate.pause` (fall back on `sys.text-scroll.*`). One text: `[lcTruncate]="{ mode: 'once', speed: 60, pause: 800 }"`; a missing entry takes the theme.
 * Trigger: `truncate.trigger` (theme) or `{ trigger }` (one text): `auto` (default: hover and focus with a fine pointer, else one pass when the text appears on screen),
 * `hover` (pointer or focus) or `visible` (scrolls while on screen, no pointer needed). Zone: hover and focus of the closest `[data-lc-truncate-zone]` ancestor (a link, a button, a card) start the scroll, else the text's own.
 * With `prefers-reduced-motion: reduce` on a device without hover, the text wraps instead of being cut.
 *
 * Import: `import { LcTruncateDirective } from '@lionelcointot/ui-angular';`
 */
const meta: Meta = {
  title: 'Layout/Truncate',
  decorators: [moduleMetadata({ imports: [LcTruncateDirective] })],
};
export default meta;
type Story = StoryObj;

const names = [
  'Résidence des Tilleuls, bâtiment B, escalier 3',
  'Marie Dupont',
  'Syndicat des copropriétaires de la résidence du Parc Montsouris',
  'Jean Roux',
  'Fuite d’eau dans le local technique du sous-sol, côté parking',
];

/** Long and short names in a narrow column: only the long ones end with an ellipsis and scroll on hover. */
export const NarrowColumn: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { names },
    template: `<ul style="width:14rem;margin:0;padding:0;list-style:none;display:grid;grid-template-columns:minmax(0,1fr);gap:var(--lc-sys-space-2)">
      @for (name of names; track name) { <li><span lcTruncate>{{ name }}</span></li> }</ul>`,
  }),
};

/** Right-to-left text scrolls in its reading direction. */
export const RightToLeft: Story = {
  parameters: fixedExample,
  render: () => ({
    template: `<div dir="rtl" style="width:10rem"><span lcTruncate>مرحبا بكم في موقع الجمعية العامة لمالكي العقار السكني</span></div>`,
  }),
};

/** `trigger: 'visible'`: the long texts scroll on their own while they are on screen (here in the mode `loop`), no hover needed. */
export const VisibleTrigger: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { names },
    template: `<ul style="width:14rem;margin:0;padding:0;list-style:none;display:grid;grid-template-columns:minmax(0,1fr);gap:var(--lc-sys-space-2)">
      @for (name of names; track name) { <li><span [lcTruncate]="{ trigger: 'visible' }">{{ name }}</span></li> }</ul>`,
  }),
};

/** The three modes on the same long text: hover (or focus) each line. */
export const Modes: Story = {
  parameters: fixedExample,
  render: () => ({
    template: `<ul style="width:14rem;margin:0;padding:0;list-style:none;display:grid;grid-template-columns:minmax(0,1fr);gap:var(--lc-sys-space-2)">
      <li><span [lcTruncate]="{ mode: 'once' }">Fuite d’eau dans le local technique du sous-sol (once)</span></li>
      <li><span [lcTruncate]="{ mode: 'back-and-forth' }">Fuite d’eau dans le local technique du sous-sol (back-and-forth)</span></li>
      <li><span [lcTruncate]="{ mode: 'loop' }">Fuite d’eau dans le local technique du sous-sol (loop, click to stop)</span></li></ul>`,
  }),
};
