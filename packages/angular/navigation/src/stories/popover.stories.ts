import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { StoryMotionNoticeComponent, fixedExample, replayable } from '@lc/storybook';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcPopoverDirective } from '@lionelcointot/ui-angular/navigation';

type Args = { lcPopoverLabel: string };

/** Contenu de démonstration : le gabarit porte sa marge, le panneau n'a que celle du menu. */
const CONTENT = `
  <ng-template #content>
    <div style="display:flex;flex-direction:column;gap:var(--lc-sys-space-2);padding:var(--lc-sys-space-2)">
      <h2 style="margin:0;font-size:var(--lc-sys-font-size-md);font-weight:var(--lc-sys-font-weight-semibold)">Projets</h2>
      <p style="margin:0">Deux projets attendent une réponse.</p>
      <a href="#projets" style="color:var(--lc-sys-color-primary)">Voir les projets</a>
      <a href="#reglages" style="color:var(--lc-sys-color-primary)">Ouvrir les réglages</a>
    </div>
  </ng-template>`;

/**
 * Anchored panel with free content, opened by a button carrying `[lcPopover]="template"` and `lcPopoverLabel`. It is a non-modal dialog:
 * focus moves to the panel; Escape, a click outside, tabbing out and following a link close it and return focus to the button.
 *
 * Import: `import { LcPopoverDirective } from '@lionelcointot/ui-angular/navigation';`
 */
const meta: Meta<Args> = {
  title: 'Navigation/Popover',
  component: LcPopoverDirective as never,
  decorators: [moduleMetadata({ imports: [LcPopoverDirective, LcButtonComponent, StoryMotionNoticeComponent] })],
  args: { lcPopoverLabel: 'Projets' },
  argTypes: { lcPopover: { control: false, description: 'Template rendered inside the panel, created on open and destroyed on close.' } } as never,
};
export default meta;
type Story = StoryObj<Args>;

/** Open the panel with the button. The label is its accessible name. */
export const Playground: Story = {
  // S'ouvre au clic : la vérification des contrôles clique sur le bouton avant de comparer le rendu.
  parameters: { controlsCheck: { openWith: 'button' } },
  render: (args) => ({
    props: args,
    template: `
      <button lcButton type="button" [lcPopover]="content" [lcPopoverLabel]="lcPopoverLabel">Projets</button>${CONTENT}`,
  }),
};

const ANIMATION_CODE = `import { Component } from '@angular/core';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcPopoverDirective } from '@lionelcointot/ui-angular/navigation';

@Component({
  selector: 'app-example',
  imports: [LcPopoverDirective, LcButtonComponent],
  template: \`
    <button lcButton type="button" [lcPopover]="content" lcPopoverLabel="Projets">Projets</button>
    <ng-template #content>
      <p>Deux projets attendent une réponse.</p>
      <a href="#projets">Voir les projets</a>
    </ng-template>\`,
})
export class ExampleComponent {}`;

/** The panel moves exactly like a menu: it grows from its button and fades out faster when it closes. "Rejouer" reopens it. */
export const Animation: Story = {
  parameters: { ...fixedExample, docs: { source: { code: ANIMATION_CODE } } },
  render: () => ({
    props: { ...replayable({ play: (_later, root) => root.querySelector<HTMLElement>('[data-replay]')?.click() }) },
    template: `
      <lc-story-motion-notice />
      <div #root>
        <button lcButton fillMode="outline" size="small" style="margin-bottom:var(--lc-sys-space-4)" (click)="replay(root)">Rejouer</button>
        @for (key of keys(); track key) {
          <div>
            <button lcButton type="button" data-replay data-trigger [lcPopover]="content" lcPopoverLabel="Projets">Projets</button>${CONTENT}
          </div>
        }
      </div>`,
  }),
};
