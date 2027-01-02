import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { StoryMotionNoticeComponent, fixedExample, replayable } from '@lc/storybook';
import { LcButtonComponent, LcPressDirective, LcUnfoldDirective } from '@lionelcointot/ui-angular';

/** Code shown under `Animation`. */
const ANIMATION_CODE = `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { LcButtonComponent, LcUnfoldDirective } from '@lionelcointot/ui-angular';

@Component({
  selector: 'app-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LcButtonComponent, LcUnfoldDirective],
  template: \`
    <button lcButton type="button" [attr.aria-expanded]="open()" (click)="open.set(!open())">À compléter</button>
    @if (open()) {
      <ul lcUnfold="group"><li>Projet Atlas</li><li>Projet Boréal</li></ul>
    }
    <p>La suite de la page glisse.</p>\`,
})
export class ExampleComponent {
  protected readonly open = signal(false);
}`;

/** Demo of the `Animation` story: a key that stays down while its list is open, and a field added to a form. */
@Component({
  selector: 'lc-unfold-animation-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LcUnfoldDirective, LcPressDirective, LcButtonComponent, StoryMotionNoticeComponent],
  styles: `
    :host { display: block; max-inline-size: 22rem; }
    .lc-demo__key { inline-size: 100%; padding: var(--lc-sys-space-4); border: 0; border-radius: var(--lc-sys-radius-xl); background: var(--lc-sys-color-surface-raised); color: inherit; font: inherit; text-align: start; }
    .lc-demo__list { margin: 0; padding: var(--lc-sys-space-4); list-style: none; }
  `,
  template: `
    <lc-story-motion-notice />
    <h3 #root>lcUnfold <button lcButton fillMode="outline" size="small" (click)="demo.replay(root)">Rejouer</button></h3>
    <button type="button" class="lc-demo__key" lcPress [attr.aria-expanded]="open()" (click)="open.set(!open())">À compléter</button>
    @if (open()) {
      <ul class="lc-demo__list" lcUnfold="group"><li>Projet Atlas</li><li>Projet Boréal</li><li>Projet Cosmos</li></ul>
    }
    <p>La suite de la page glisse.</p>
    @if (added()) {
      <p lcUnfold>Une ligne de plus.</p>
    }
    <button lcButton fillMode="outline" (click)="added.set(!added())">{{ added() ? 'Retirer' : 'Ajouter' }}</button>`,
})
class UnfoldAnimationDemoComponent {
  protected readonly open = signal(false);
  protected readonly added = signal(false);
  /** Closes everything, then opens the list and adds the line. */
  protected readonly demo = replayable({
    destroyRef: inject(DestroyRef),
    reset: () => this.set(false),
    play: (later) => {
      this.open.set(true);
      later(600, () => this.added.set(true));
    },
  });

  private set(shown: boolean): void {
    this.open.set(shown);
    this.added.set(shown);
  }
}

/**
 * Something that appears and pushes the page (`@if`, `@for`) opens its room instead of shifting everything at once, and closes it before it leaves.
 * `field` (default, 150 ms) for a field, a row or a message; `group` (250 ms) for a list opened by a button; `null` for no motion. `lc-form-field` errors and `live` alerts already do it.
 *
 * Import: `import { LcUnfoldDirective } from '@lionelcointot/ui-angular';`
 */
const meta: Meta = {
  title: 'Layout/Unfold',
  decorators: [moduleMetadata({ imports: [UnfoldAnimationDemoComponent] })],
};
export default meta;
type Story = StoryObj;

/** Press the key, then the button below. */
export const Animation: Story = {
  parameters: { ...fixedExample, docs: { source: { code: ANIMATION_CODE } } },
  render: () => ({ template: `<lc-unfold-animation-demo />` }),
};
