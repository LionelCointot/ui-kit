import { Component, inject, signal } from '@angular/core';
import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcToastOutletComponent, LcToastService } from '@lionelcointot/ui-angular/feedback';
import { LcMessageComposerComponent } from '@lionelcointot/ui-angular/forms';
import { LcDialogComponent, LcDialogService, LcSheetComponent, provideLcDialogDefaults } from '@lionelcointot/ui-angular/overlay';

/**
 * Placement des toasts au-dessus de ce qui est ancré en bas (piloté par `node tools/qa/toast-anchors-browser.mjs`) : saisie de message, action de page
 * marquée `data-lc-toast-anchor`, pied d'un tiroir `lc-sheet` (avec sa sortie de toasts, lue au téléphone) et d'un `lc-dialog` en tiroir.
 */
@Component({ selector: 'lc-qa-anchor-dialog', imports: [LcDialogComponent, LcButtonComponent], template: `
  <lc-dialog title="Annonce"><p>Contenu</p><button lcButton lcDialogActions type="button" id="dialog-publish">Publier</button></lc-dialog>` })
class QaAnchorDialogComponent {}

@Component({
  selector: 'lc-qa-toast-anchors',
  imports: [LcButtonComponent, LcSheetComponent, LcMessageComposerComponent, LcToastOutletComponent],
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:var(--lc-sys-space-tight);padding:var(--lc-sys-space-4)">
      <button lcButton type="button" id="toast" (click)="toasts.show({ kind: 'success', message: 'Enregistré.', durationMs: 60000 })">Toast</button>
      <button lcButton type="button" id="long" (click)="long()">Toast avec action</button>
      <button lcButton type="button" id="composer" (click)="composer.set(!composer())">Saisie de message</button>
      <button lcButton type="button" id="action" (click)="action.set(!action())">Action de page</button>
      <button lcButton type="button" id="sheet" (click)="sheet.set(true)">Feuille</button>
      <button lcButton type="button" id="dialog" (click)="open()">Tiroir</button>
    </div>
    @if (composer()) {
      <div style="position:fixed;inset-inline:var(--lc-sys-space-2);inset-block-end:var(--lc-sys-space-2)"><lc-message-composer ariaLabel="Réponse" /></div>
    }
    @if (action()) {
      <div data-lc-toast-anchor style="position:fixed;inset-inline:var(--lc-sys-space-4);inset-block-end:var(--lc-sys-space-4);display:grid">
        <button lcButton type="button" id="page-action">Inviter</button>
      </div>
    }
    <lc-sheet [(open)]="sheet" title="Nouvelle annonce" fullHeight>
      <p style="padding-inline:var(--lc-sys-space-4)">Contenu</p>
      <button lcSheetFooter lcButton type="button" id="sheet-publish">Publier</button>
      <button lcSheetFooter lcButton type="button" (click)="toasts.show({ kind: 'success', message: 'Enregistré.', durationMs: 60000 })" id="sheet-toast">Enregistrer</button>
      @if (sheet()) {
        <lc-toast-outlet />
      }
    </lc-sheet>
    @if (!sheet()) {
      <lc-toast-outlet />
    }`,
})
class QaToastAnchorsComponent {
  protected readonly toasts = inject(LcToastService);
  private readonly dialogs = inject(LcDialogService);
  protected readonly composer = signal(false);
  protected readonly action = signal(false);
  protected readonly sheet = signal(false);

  protected long(): void {
    this.toasts.show({ kind: 'success', message: 'Votre demande est envoyée.', durationMs: 60000, action: { label: 'Voir la demande', run: () => undefined } });
  }

  protected open(): void {
    this.dialogs.open(QaAnchorDialogComponent);
  }
}

const meta: Meta = {
  title: 'QA/Feedback/Toast anchors',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [applicationConfig({ providers: [provideLcDialogDefaults({ placement: 'end', modal: false })] }), moduleMetadata({ imports: [QaToastAnchorsComponent] })],
};
export default meta;

export const Acceptance: StoryObj = { render: () => ({ template: '<lc-qa-toast-anchors />' }) };
