import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcSheetComponent } from '@lionelcointot/ui-angular/overlay';

// Fixture de la spec 2026-12-cadre-telephone, CT-CA-8 (`fullHeight`) : pilotée par `node tools/qa/cadre-telephone-browser.mjs`, sans `play`.

/** Deux feuilles au même contenu court : `#open-full` (fullHeight) et `#open-auto`. */
@Component({
  selector: 'lc-sheet-full-height-qa',
  imports: [LcSheetComponent],
  template: `<div style="padding:8px">
    <button id="open-full" type="button" (click)="full.set(true)">Pleine hauteur</button>
    <button id="open-auto" type="button" (click)="auto.set(true)">Hauteur du contenu</button>
    <lc-sheet [(open)]="full" title="Pleine" [fullHeight]="true"><p style="margin:16px">Court</p></lc-sheet>
    <lc-sheet [(open)]="auto" title="Auto"><p style="margin:16px">Court</p></lc-sheet>
  </div>`,
})
class SheetFullHeightQaComponent {
  protected readonly full = signal(false);
  protected readonly auto = signal(false);
}

const meta: Meta = {
  title: 'QA/Overlays/Sheet full height',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [SheetFullHeightQaComponent] })],
};
export default meta;
type Story = StoryObj;

export const Acceptance: Story = { render: () => ({ template: `<lc-sheet-full-height-qa />` }) };
