import { Component, inject, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcToastOutletComponent, LcToastService } from '@lionelcointot/ui-angular/feedback';

/**
 * Support de CA-5 et CA-6 de la spec 2026-12-corrections-audit-j1e (O3) : trois toasts « Toast 1 » à « Toast 3 » (`#qa-show-3`),
 * fermeture du plus récent par le service (`#qa-dismiss-newest`). Piloté par `tools/qa/overlays-motion-browser.mjs` (CA-5) et `tools/qa/flip-browser.mjs` (CA-6).
 */
@Component({
  selector: 'lc-qa-toast-leave',
  imports: [LcButtonComponent, LcToastOutletComponent],
  template: `
    <button lcButton id="qa-show-3" type="button" style="position:fixed;left:16px;top:16px" (click)="show3()">Trois toasts</button>
    <button lcButton id="qa-dismiss-newest" type="button" style="position:fixed;left:16px;top:72px" (click)="dismissNewest()">Fermer le plus récent</button>
    <button lcButton id="qa-show-action" type="button" style="position:fixed;left:16px;top:128px" (click)="showAction()">Toast avec action</button>
    <output id="qa-undone" style="position:fixed;left:16px;top:184px">{{ undone() }}</output>
    <lc-toast-outlet />`,
})
class QaToastLeaveComponent {
  private readonly toasts = inject(LcToastService);
  protected show3(): void {
    for (const n of [1, 2, 3]) this.toasts.show({ kind: 'info', message: `Toast ${n}`, durationMs: 600_000 });
  }
  // CA-3 de la spec 2026-12-duree-des-toasts-et-retour-de-page : durée courte, pour la dépasser au clavier.
  protected readonly undone = signal('');
  protected showAction(): void {
    this.toasts.show({ kind: 'info', message: 'Élément retiré.', durationMs: 600, action: { label: 'Annuler', run: () => this.undone.set('annulé') } });
  }
  protected dismissNewest(): void {
    const ids = this.toasts.toasts().map((t) => t.id);
    this.toasts.dismiss(Math.max(...ids));
  }
}

const meta: Meta = {
  title: 'QA/Feedback/Toast leave',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [QaToastLeaveComponent] })],
  render: () => ({ template: '<lc-qa-toast-leave />' }),
};
export default meta;
export const Acceptance: StoryObj = {};
