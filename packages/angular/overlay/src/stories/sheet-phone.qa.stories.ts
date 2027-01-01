import { Component, OnInit, inject, input, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fixedExample } from '@lc/storybook';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcDialogComponent, LcDialogService, LcSheetComponent } from '@lionelcointot/ui-angular/overlay';

type Kind = 'short' | 'full' | 'dialog';

const FIELDS = ['Nom', 'Adresse', 'Numéro', 'Note'];
const FIELD = `
  <label style="display:block;margin:var(--lc-sys-space-default)">{{ field }}
    <input style="display:block;box-sizing:border-box;inline-size:100%;min-block-size:44px" />
  </label>`;

@Component({
  selector: 'lc-sheet-phone-dialog',
  imports: [LcButtonComponent, LcDialogComponent],
  template: `
    <lc-dialog title="Nouveau projet">
      @for (field of fields; track field) {${FIELD}}
      <ng-container lcDialogActions>
        <button lcButton type="button" fillMode="outline" themeColor="neutral">Annuler</button>
        <button lcButton type="button">Enregistrer</button>
      </ng-container>
    </lc-dialog>`,
})
class PhoneDialogComponent {
  protected readonly fields = FIELDS;
}

/** Une des trois présentations, ouverte d'emblée dans son cadre. */
@Component({
  selector: 'lc-sheet-phone-frame',
  imports: [LcButtonComponent, LcSheetComponent],
  template: `
    @if (kind() !== 'dialog') {
      <lc-sheet [(open)]="open" title="Nouveau projet" [fullHeight]="kind() === 'full'">
        @for (field of fields; track field) {${FIELD}}
        <button lcSheetFooter lcButton type="button" fillMode="outline" themeColor="neutral">Annuler</button>
        <button lcSheetFooter lcButton type="button">Enregistrer</button>
      </lc-sheet>
    }`,
})
class PhoneFrameComponent implements OnInit {
  readonly kind = input<Kind>('short');
  protected readonly open = signal(true);
  protected readonly fields = FIELDS;
  private readonly dialogs = inject(LcDialogService);

  ngOnInit(): void {
    if (this.kind() === 'dialog') this.dialogs.open(PhoneDialogComponent, { placement: 'end' });
  }
}

const meta: Meta = {
  title: 'QA/Overlays/Sheet phone',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [PhoneFrameComponent] })],
};
export default meta;
type Story = StoryObj;

export const Frame: Story = {
  args: { kind: 'short' },
  render: (args) => ({ props: args, template: `<lc-sheet-phone-frame [kind]="kind" />` }),
};

// Un `<dialog>` modal occupe toute sa fenêtre : un cadre de téléphone (sous 768 px) par présentation et par thème, adresses écrites en dur.
const frame = (kind: Kind, theme: 'default' | 'dark') =>
  `<iframe title="${kind}, ${theme}" src="iframe.html?id=qa-overlays-sheet-phone--frame&viewMode=story&args=kind:${kind}&globals=theme:${theme}"
    style="inline-size:393px;block-size:852px;border:var(--lc-sys-border-width-thin) solid var(--lc-sys-color-border)"></iframe>`;

/** Feuille courte, feuille `fullHeight`, `lc-dialog` en tiroir, en clair puis en sombre. */
export const Trio: Story = {
  parameters: fixedExample,
  render: () => ({
    template: `
      <div style="display:grid;grid-template-columns:repeat(3,393px);gap:var(--lc-sys-space-default)">
        ${(['default', 'dark'] as const).map((theme) => (['short', 'full', 'dialog'] as const).map((kind) => frame(kind, theme)).join('')).join('')}
      </div>`,
  }),
};
