import { Component, HostListener, inject, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcDialogComponent, LcDialogService, LcSheetComponent } from '@lionelcointot/ui-angular/overlay';

/**
 * Support de CA-7, CA-8 et CA-9 de la spec 2026-12-corrections-audit-j1e (O4) ; piloté par `node tools/qa/sheet-lock-browser.mjs`.
 * Page de 4000 px de haut. `#open-a` ouvre la feuille A (et empile une entrée d'historique : le retour du navigateur la ferme) ;
 * `#open-b` (dans A) ouvre la feuille B, que `#close-b` ferme ; `#focus-target` (dans A) reçoit le focus sans réagir à Espace.
 * `#close-same-task` ouvre un dialogue puis appelle `ref.close()` dans la même tâche : `window.__qa.results` reçoit ['same-task', résultat] quand `closed` se résout.
 */
const qa = () => ((window as unknown as { __qa?: { results: unknown[][] } }).__qa ??= { results: [] });

@Component({ selector: 'lc-qa-lock-dialog', imports: [LcDialogComponent], template: `<lc-dialog title="Dialogue QA"><p>Contenu</p></lc-dialog>` })
class QaLockDialogComponent {}

@Component({
  selector: 'lc-qa-sheet-lock',
  imports: [LcSheetComponent],
  template: `
    <div style="height:4000px">
      <button id="open-a" type="button" style="position:fixed;left:8px;top:8px" (click)="openA()">Ouvrir A</button>
      <button id="close-same-task" type="button" style="position:fixed;left:8px;top:48px" (click)="closeSameTask()">Ouvrir et fermer aussitôt</button>
    </div>
    <lc-sheet [(open)]="a" title="Feuille A">
      <p id="focus-target" tabindex="-1">Feuille A</p>
      <button id="open-b" type="button" (click)="b.set(true)">Ouvrir B</button>
    </lc-sheet>
    <lc-sheet [(open)]="b" title="Feuille B">
      <button id="close-b" type="button" (click)="b.set(false)">Fermer B</button>
    </lc-sheet>`,
})
class QaSheetLockComponent {
  private readonly dialogs = inject(LcDialogService);
  protected readonly a = signal(false);
  protected readonly b = signal(false);
  protected openA(): void { history.pushState({ qa: 'sheet-a' }, ''); this.a.set(true); }
  @HostListener('window:popstate') protected onBack(): void { this.a.set(false); }
  protected async closeSameTask(): Promise<void> {
    const ref = this.dialogs.open(QaLockDialogComponent, { size: 'small' });
    ref.close('fermé');
    qa().results.push(['same-task', await ref.closed]);
  }
}

const meta: Meta = {
  title: 'QA/Overlays/Sheet lock',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [QaSheetLockComponent] })],
  render: () => ({ template: '<lc-qa-sheet-lock />' }),
};
export default meta;
export const Acceptance: StoryObj = {};
