import { ChangeDetectionStrategy, Component, DestroyRef, ViewEncapsulation, inject, input } from '@angular/core';
import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { StoryMotionNoticeComponent, fixedExample, replayable } from '@lc/storybook';
import { LcButtonComponent, LcIconComponent, LcRevealDirective } from '@lionelcointot/ui-angular';
import { LcDialogComponent, LcDialogInitialFocusDirective, LC_DIALOG_DATA, LcDialogRef, LcDialogService, LcSheetComponent, provideLcDialogDefaults, type LcDialogConfig } from '@lionelcointot/ui-angular/overlay';
// Contexte interne : la prévisualisation statique le fournit à la main, sans ouvrir de superposition.
import { LC_DIALOG_CONTEXT } from '../dialog/dialog-ref';

interface PanelData {
  readonly title: string;
  readonly hideClose?: boolean;
}

const PARAGRAPHS = Array.from({ length: 14 }, (_, index) => `Paragraphe ${index + 1} : le contenu du corps défile sous l'en-tête et au-dessus du pied d'actions.`);

/** Composant ouvert dans le panneau latéral : il place `lc-dialog` dans son gabarit et se ferme avec un résultat. */
@Component({
  selector: 'lc-dialog-panel-demo-content',
  imports: [LcDialogComponent, LcDialogInitialFocusDirective, LcButtonComponent],
  template: `
    <lc-dialog [title]="data.title" [hideClose]="data.hideClose ?? false">
      <label for="demo-name">Nom</label>
      <input id="demo-name" lcDialogInitialFocus value="Exemple" style="display:block;margin-block:4px 16px;min-block-size:44px;inline-size:100%" />
      @for (line of paragraphs; track line) {
        <p>{{ line }}</p>
      }
      <ng-container lcDialogActions>
        <button lcButton type="button" fillMode="outline" themeColor="neutral" (click)="ref.close()">Annuler</button>
        <button lcButton type="button" (click)="ref.close('enregistré')">Enregistrer</button>
      </ng-container>
    </lc-dialog>
  `,
})
class PanelDemoContentComponent {
  protected readonly ref = inject<LcDialogRef<string>>(LcDialogRef);
  protected readonly data = inject(LC_DIALOG_DATA) as PanelData;
  protected readonly paragraphs = PARAGRAPHS;
}

@Component({
  selector: 'lc-dialog-panel-demo',
  imports: [LcButtonComponent],
  template: `
    <button lcButton type="button" (click)="open()">Ouvrir le tiroir</button>
    <p style="margin-block-start:16px">Dernier résultat : {{ result ?? 'aucun' }}</p>
  `,
})
class PanelDemoComponent {
  private readonly dialogs = inject(LcDialogService);
  protected result: string | undefined;
  readonly config = input<LcDialogConfig<PanelData>>({ placement: 'end', data: { title: 'Ajouter un élément' } });

  protected open(): void {
    void this.dialogs.open<PanelDemoContentComponent, PanelData, string>(PanelDemoContentComponent, this.config())
      .closed.then((value) => (this.result = value));
  }
}

/** Application réglée en tiroirs (`provideLcDialogDefaults`) : aucun appel ne précise de placement ; la suppression reste une fenêtre au centre. */
@Component({
  selector: 'lc-dialog-drawer-demo',
  imports: [LcButtonComponent, LcSheetComponent],
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:var(--lc-sys-space-tight)">
      <button lcButton type="button" id="drawer-open" (click)="open('Fiche du projet')">Ouvrir la fiche</button>
      <button lcButton type="button" id="drawer-next" fillMode="outline" (click)="open('Fiche de la tâche')">Ouvrir la tâche</button>
      <button lcButton type="button" id="drawer-sheet" fillMode="outline" (click)="filters = true">Filtres</button>
      <button lcButton type="button" id="drawer-delete" themeColor="error" (click)="remove()">Supprimer le projet</button>
    </div>
    <label for="page-note" style="display:block;margin-block-start:var(--lc-sys-space-4)">Note sur la page</label>
    <input id="page-note" />
    @for (line of paragraphs; track line) {
      <p>{{ line }}</p>
    }
    <lc-sheet [(open)]="filters" title="Filtres"><p style="padding-inline:var(--lc-sys-space-4)">Filtrer la liste des tâches.</p></lc-sheet>
  `,
})
class DrawerDemoComponent {
  private readonly dialogs = inject(LcDialogService);
  protected readonly paragraphs = PARAGRAPHS;
  protected filters = false;

  protected open(title: string): void {
    this.dialogs.open(PanelDemoContentComponent, { data: { title } });
  }

  protected remove(): void {
    void this.dialogs.confirm({ title: 'Supprimer le projet', message: 'Le projet et ses tâches sont perdus.', cancelLabel: 'Garder', confirmLabel: 'Supprimer', destructive: true });
  }
}

/** Entrées de `lc-dialog` montrées dans la démo, plus les options du service passées à `open()`. */
type Args = PanelData & Required<Pick<LcDialogConfig<PanelData>, 'placement' | 'size' | 'dismissible'>>;

/**
 * Side panel opened by `LcDialogService.open(Component, { placement: 'start' | 'end' })`: focus is trapped then restored, Escape and a click on the backdrop close it.
 * The opened component places `lc-dialog` in its template for the header, scrolling body and `lcDialogActions` footer.
 *
 * Import: `import { LcDialogComponent, LcDialogService } from '@lionelcointot/ui-angular/overlay';`
 */
const meta: Meta<Args> = {
  title: 'Overlays/Dialog side panel',
  component: LcDialogComponent,
  decorators: [moduleMetadata({ imports: [PanelDemoComponent, LcDialogComponent, LcDialogInitialFocusDirective, LcButtonComponent, LcIconComponent] })],
  args: { title: 'Ajouter un élément', hideClose: false, placement: 'end', size: 'medium', dismissible: true },
  argTypes: {
    placement: { control: 'inline-radio', options: ['start', 'end'], description: 'Service config `placement`.' },
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'], description: 'Service config `size`: 24, 32 or 40 rem.' },
    dismissible: { control: 'boolean', description: 'Service config `dismissible`: Escape, backdrop click and close button.' },
  },
};
export default meta;
type Story = StoryObj<Args>;

/** Click the button to open the side panel: every control (title, close button, placement, size, dismissal) is applied. */
export const Playground: Story = {
  // S'ouvre au clic : la vérification des contrôles clique sur le bouton avant de comparer le rendu.
  // dismissible : comportement à la fermeture, sans effet visible sur le rendu.
  parameters: { controlsCheck: { openWith: 'button', stateDependent: ['dismissible'] } },
  render: (args) => ({
    props: {
      config: {
        placement: args.placement, size: args.size, dismissible: args.dismissible,
        data: { title: args.title, hideClose: args.hideClose },
      } satisfies LcDialogConfig<PanelData>,
    },
    template: `<lc-dialog-panel-demo [config]="config" />`,
  }),
};

/** Static preview of the side layout (no backdrop): header, scrolling body, action footer. */
export const StaticPreview: Story = {
  parameters: fixedExample,
  decorators: [moduleMetadata({ providers: [{ provide: LC_DIALOG_CONTEXT, useValue: { titleId: 'lc-dialog-static-preview', placement: 'end', dismissible: true } }] })],
  render: () => ({
    template: `
      <div style="block-size:28rem;inline-size:32rem;max-inline-size:100%;display:flex">
        <lc-dialog title="Ajouter un élément">
          <p>Contenu du tiroir.</p>
          <p>Le pied porte l'action principale à droite.</p>
          <ng-container lcDialogActions>
            <button lcButton type="button" fillMode="outline" themeColor="neutral">Annuler</button>
            <button lcButton type="button">Enregistrer</button>
          </ng-container>
        </lc-dialog>
      </div>`,
  }),
};

/** Opens on the start edge, small width. */
export const OpensAtStart: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { config: { placement: 'start', size: 'small', data: { title: 'Filtres' } } satisfies LcDialogConfig<PanelData> },
    template: `<lc-dialog-panel-demo [config]="config" />`,
  }),
};

/** Not dismissible: Escape, backdrop and close button have no effect; only the actions close it. */
export const NotDismissible: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { config: { placement: 'end', size: 'large', dismissible: false, data: { title: 'Action obligatoire' } } satisfies LcDialogConfig<PanelData> },
    template: `<lc-dialog-panel-demo [config]="config" />`,
  }),
};

/**
 * With `provideLcDialogDefaults({ placement: 'end', modal: false })`: every dialog and `lc-sheet` is a non-modal side drawer (from 768 px):
 * no backdrop, the page stays usable, one drawer at a time. `confirm()` keeps the centred dialog and its backdrop.
 */
export const NonModalDrawer: Story = {
  parameters: fixedExample,
  decorators: [applicationConfig({ providers: [provideLcDialogDefaults({ placement: 'end', modal: false })] }), moduleMetadata({ imports: [DrawerDemoComponent] })],
  render: () => ({ template: `<lc-dialog-drawer-demo />` }),
};

const ANIMATION_CODE = `import { Component, inject } from '@angular/core';
import { LcButtonComponent, LcRevealDirective } from '@lionelcointot/ui-angular';
import { LcDialogComponent, LcDialogService } from '@lionelcointot/ui-angular/overlay';

// The side panel sets the cascade: every lcReveal inside it appears in turn.
@Component({
  selector: 'app-panel-content',
  imports: [LcDialogComponent, LcRevealDirective],
  template: \`
    <lc-dialog title="Détail">
      @for (line of lines; track line) {
        <p lcReveal>{{ line }}</p>
      }
    </lc-dialog>\`,
})
export class PanelContentComponent {
  protected readonly lines = ['Première ligne', 'Deuxième ligne', 'Troisième ligne'];
}

@Component({
  selector: 'app-example',
  imports: [LcButtonComponent],
  template: \`<button lcButton type="button" (click)="open()">Ouvrir le tiroir</button>\`,
})
export class ExampleComponent {
  private readonly dialogs = inject(LcDialogService);

  protected open(): void {
    this.dialogs.open(PanelContentComponent, { placement: 'end', size: 'small' });
  }
}`;

/** Content of the `Animation` panel: four lines in `lcReveal`, in cascade under the `lcStagger` that `lc-dialog` sets. */
@Component({
  selector: 'lc-dialog-panel-animation-content',
  imports: [LcDialogComponent, LcRevealDirective],
  // Demo only: 20 rem wide, like the catalogue demo d25 (the panel lives outside the component, hence the global rule).
  encapsulation: ViewEncapsulation.None,
  styles: '.lc-drawer-panel:has(lc-dialog-panel-animation-content) { inline-size: calc(var(--lc-sys-space-16) * 5); }',
  template: `
    <lc-dialog title="Détail de la tâche">
      @for (line of lines; track line) {
        <p lcReveal>{{ line }}</p>
      }
    </lc-dialog>`,
})
class PanelAnimationContentComponent {
  protected readonly lines = ['Préparer la réunion', 'Relire le compte rendu', 'Envoyer les invitations', 'Mettre à jour le planning'];
}

/** Demo of the `Animation` story: "Rejouer" closes the panel if it is open, then opens it again. */
@Component({
  selector: 'lc-dialog-panel-animation-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LcButtonComponent, StoryMotionNoticeComponent],
  template: `
    <lc-story-motion-notice />
    <div data-demo="d25" #root style="display:flex;gap:var(--lc-sys-space-tight);align-items:center;padding-block:var(--lc-sys-space-8)">
      <button lcButton fillMode="outline" size="small" (click)="replayer.replay(root)">Rejouer</button>
      <button lcButton type="button" (click)="show()">Ouvrir le tiroir</button>
    </div>`,
})
class PanelAnimationDemoComponent {
  private readonly dialogs = inject(LcDialogService);
  private ref: LcDialogRef | undefined;
  protected readonly replayer = replayable({
    reset: () => this.ref?.close(),
    play: () => this.show(),
    destroyRef: inject(DestroyRef),
  });

  protected show(): void {
    this.ref = this.dialogs.open(PanelAnimationContentComponent, { placement: 'end', size: 'small' });
  }
}

/** The side panel slides in over its whole width in 600 ms and out in 320 ms, the backdrop fades in 300 ms and out in 200 ms, and the lines of its content appear in cascade. Below 768 px it is a bottom sheet. "Rejouer" opens it again. */
export const Animation: Story = {
  parameters: { ...fixedExample, docs: { source: { code: ANIMATION_CODE } } },
  decorators: [moduleMetadata({ imports: [PanelAnimationDemoComponent] })],
  render: () => ({ template: `<lc-dialog-panel-animation-demo />` }),
};
