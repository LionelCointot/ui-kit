import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { StoryMotionNoticeComponent, fixedExample, replayable } from '@lc/storybook';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcDialogComponent, LcDialogRef, LcDialogService, LcSheetComponent } from '@lionelcointot/ui-angular/overlay';

/** Confirmation opened in the "Dialog as a sheet" demo (d56). */
@Component({
  selector: 'lc-sheet-confirm-content',
  imports: [LcDialogComponent, LcButtonComponent],
  template: `
    <lc-dialog title="Réinitialiser les données ?" hideClose>
      <p id="lc-sheet-confirm-message" style="margin:0">Les séances et les tâches de démonstration seront supprimées. Cette action est irréversible.</p>
      <ng-container ngProjectAs="[lcDialogActions]">
        <button lcButton type="button" fillMode="outline" themeColor="neutral" (click)="ref.close(false)">Annuler</button>
        <button lcButton type="button" themeColor="error" (click)="ref.close(true)">Réinitialiser</button>
      </ng-container>
    </lc-dialog>`,
})
class SheetConfirmContentComponent {
  protected readonly ref = inject<LcDialogRef<boolean>>(LcDialogRef);
}

/** Demo d56: a confirmation (`alertdialog`) below 768 px is presented as a bottom sheet. "Rejouer" opens it again. */
@Component({
  selector: 'lc-sheet-confirm-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LcButtonComponent],
  template: `
    <div data-demo="d56" #root style="display:flex;gap:var(--lc-sys-space-tight);align-items:center;padding-block:var(--lc-sys-space-4)">
      <button lcButton fillMode="outline" size="small" (click)="replayer.replay(root)">Rejouer</button>
      <button lcButton type="button" themeColor="error" data-opener (click)="show()">Réinitialiser les données</button>
    </div>`,
})
class SheetConfirmDemoComponent {
  private readonly dialogs = inject(LcDialogService);
  private ref: LcDialogRef | undefined;
  protected readonly replayer = replayable({
    reset: () => this.ref?.close(),
    play: (_later, root) => {
      root.querySelector<HTMLElement>('[data-opener]')?.focus();
      this.show();
    },
    destroyRef: inject(DestroyRef),
  });

  protected show(): void {
    this.ref = this.dialogs.open(SheetConfirmContentComponent, { size: 'small', role: 'alertdialog', ariaDescribedBy: 'lc-sheet-confirm-message' });
  }
}

type Args = Pick<LcSheetComponent, 'title'> & { closeLabel: string; closeText: string; fullHeight: boolean };

/**
 * Bottom sheet on a native modal `<dialog>`: it rises from the bottom, can be pulled down by its handle or header, and never applies anything when closed
 * (close button, gesture, Escape). Above the phone width it becomes a centred card. A click on the backdrop closes it, card or phone. Footer actions go in `[lcSheetFooter]`.
 * Limit: a modal `<dialog>` lives in the top layer, so a CDK overlay opened from inside the sheet (calendar, list) can stay hidden below it.
 *
 * Import: `import { LcSheetComponent } from '@lionelcointot/ui-angular/overlay';`
 */
const meta: Meta<Args> = {
  title: 'Overlays/Sheet',
  component: LcSheetComponent,
  decorators: [moduleMetadata({ imports: [LcSheetComponent, LcButtonComponent, StoryMotionNoticeComponent, SheetConfirmDemoComponent] })],
  args: { title: 'Filtres', closeLabel: 'Fermer sans appliquer', closeText: '', fullHeight: false },
  argTypes: {
    fullHeight: { control: 'boolean', description: 'Phone sheet always as tall as its maximum height; the wide-screen card keeps its content height.' },
    closeLabel: { control: 'text', description: 'Accessible name of the close icon button.' },
    closeText: { control: 'text', description: 'Text close button before the title (iOS style, e.g. "Annuler"); replaces the icon. Empty: icon.' },
  },
};
export default meta;
type Story = StoryObj<Args>;

const LINES = Array.from({ length: 12 }, (_, index) => `Ligne ${index + 1} : le corps défile sous l'en-tête et au-dessus du pied.`);

/** Click the button to open the sheet: every control (title, close label) is applied. */
export const Playground: Story = {
  parameters: { controlsCheck: { openWith: 'button' } },
  render: (args) => ({
    props: { ...args, shown: signal(false), lines: LINES },
    template: `
      <button lcButton type="button" (click)="shown.set(true)">Ouvrir la feuille</button>
      <lc-sheet [(open)]="shown" [title]="title" [closeLabel]="closeLabel" [closeText]="closeText || undefined" [fullHeight]="fullHeight">
        @for (line of lines; track $index) {
          <p style="margin:var(--lc-sys-space-default)">{{ line }}</p>
        }
        <button lcSheetFooter lcButton type="button" fillMode="outline" themeColor="neutral" (click)="shown.set(false)">Annuler</button>
        <button lcSheetFooter lcButton type="button" (click)="shown.set(false)">Enregistrer</button>
      </lc-sheet>`,
  }),
};

/** Saisie gardée : `canClose` pose sa question au pied de la feuille par `ask()`. */
@Component({
  selector: 'lc-sheet-ask-demo',
  imports: [LcButtonComponent, LcSheetComponent],
  template: `
    <button lcButton type="button" (click)="shown.set(true)">Écrire un message</button>
    <lc-sheet #sheet [(open)]="shown" title="Nouveau message" [canClose]="leave" (closed)="text.set('')">
      <p style="padding-inline:var(--lc-sys-space-4)">
        <label for="lc-sheet-ask-text">Texte</label>
        <input id="lc-sheet-ask-text" [value]="text()" (input)="text.set($any($event.target).value)" />
      </p>
      <button lcSheetFooter lcButton type="button" (click)="shown.set(false)">Envoyer</button>
    </lc-sheet>`,
})
class SheetAskDemoComponent {
  private readonly sheet = viewChild.required(LcSheetComponent);
  protected readonly shown = signal(false);
  protected readonly text = signal('');

  protected readonly leave = async () =>
    !this.text() ||
    (await this.sheet().ask({ title: 'Quitter sans envoyer ?', actions: [{ value: 'leave', label: 'Quitter', themeColor: 'error' }] })) === 'leave';
}

/**
 * `ask()` inside `canClose`: the question replaces the footer, the entry stays visible above. The close button or Escape means "stay".
 */
export const AskBeforeClosing: Story = {
  parameters: fixedExample,
  decorators: [moduleMetadata({ imports: [SheetAskDemoComponent] })],
  render: () => ({ template: `<lc-sheet-ask-demo />` }),
};

const ANIMATION_CODE = `import { Component, signal } from '@angular/core';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcSheetComponent } from '@lionelcointot/ui-angular/overlay';

@Component({
  selector: 'app-example',
  imports: [LcButtonComponent, LcSheetComponent],
  template: \`
    <button lcButton type="button" (click)="shown.set(true)">Ouvrir la feuille</button>
    <lc-sheet [(open)]="shown" title="Filtres">
      <p>Contenu de la feuille.</p>
      <button lcSheetFooter lcButton type="button" (click)="shown.set(false)">Fermer</button>
    </lc-sheet>
  \`,
})
export class ExampleComponent {
  protected readonly shown = signal(false);
}`;

/** On a phone the sheet rises in 550 ms and goes down in 300 ms, follows a finger pulling its handle (the backdrop follows too) and springs back if released early; on a wide screen it is a card that rises and fades. "Rejouer" reopens it. Two more sheets: one as tall as its content (d54), one with long content capped at its maximum height (d55). */
export const Animation: Story = {
  parameters: { ...fixedExample, docs: { source: { code: ANIMATION_CODE } } },
  render: () => {
    const shown = signal(false);
    const auto = signal(false);
    const long = signal(false);
    return {
      props: {
        shown, auto, long, ...replayable({ reset: () => shown.set(false), play: () => shown.set(true) }),
        d54: replayable({ reset: () => auto.set(false), play: () => auto.set(true) }),
        d55: replayable({ reset: () => long.set(false), play: () => long.set(true) }),
        lines: [...LINES, ...LINES],
      },
      template: `
        <lc-story-motion-notice />
        <div #root>
          <button lcButton fillMode="outline" size="small" (click)="replay(root)">Rejouer</button>
          @for (key of keys(); track key) {
            <lc-sheet [(open)]="shown" title="Filtres">
              <p style="margin:var(--lc-sys-space-default)">Tirez la poignée vers le bas pour fermer.</p>
              <button lcSheetFooter lcButton type="button" (click)="shown.set(false)">Fermer</button>
            </lc-sheet>
          }
        </div>
        <lc-sheet-confirm-demo />
        <div #root54 data-demo="d54">
          <button lcButton fillMode="outline" size="small" (click)="d54.replay(root54)">Rejouer</button>
          @for (key of d54.keys(); track key) {
            <lc-sheet [(open)]="auto" title="Filtres de la journée">
              <div style="block-size:222px;padding:var(--lc-sys-space-default)">Feuille à la hauteur de son contenu (300 px) : tirez la poignée vers le bas, de moins d'un tiers pour la voir revenir en ressort.</div>
            </lc-sheet>
          }
        </div>
        <div #root55 data-demo="d55" style="--lc-sheet-max-height:662.4px">
          <button lcButton fillMode="outline" size="small" (click)="d55.replay(root55)">Rejouer</button>
          @for (key of d55.keys(); track key) {
            <lc-sheet [(open)]="long" title="Détail de la séance">
              @for (line of lines; track $index) {
                <p style="margin:var(--lc-sys-space-default)">{{ line }}</p>
              }
            </lc-sheet>
          }
        </div>`,
    };
  },
};
