import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';
import { LcAppShellComponent } from '@lionelcointot/ui-angular/layout';
import { LC_DIALOG_DATA, LcDialogComponent, LcDialogService, LcLongPressDirective, LcSheetComponent, LcTooltipDirective } from '@lionelcointot/ui-angular/overlay';

// Fixture de la spec 2026-12-appui-maintenu, pilotée par `node tools/qa/long-press-browser.mjs`, sans `play`. `window.__qa` compte les émissions, clics et envois.

interface Counts { done: Record<string, number>; clicks: number; submits: number; held: number }

@Component({
  selector: 'lc-qa-long-press-dialog',
  imports: [LcButtonComponent, LcDialogComponent, LcLongPressDirective],
  template: `<lc-dialog title="Liste"><button lcButton id="in-dialog" (lcLongPress)="done()">Vider</button></lc-dialog>`,
})
class QaLongPressDialogComponent {
  protected readonly done = inject<() => void>(LC_DIALOG_DATA);
}

@Component({
  selector: 'lc-qa-long-press',
  imports: [LcButtonComponent, LcIconComponent, LcLongPressDirective, LcSheetComponent, LcTooltipDirective],
  template: `
    <main style="min-block-size:200vh;display:flex;flex-direction:column;gap:var(--lc-sys-space-6);padding:var(--lc-sys-space-4)">
      <button lcButton themeColor="neutral" id="plain" style="align-self:start" (lcLongPress)="done('plain')" (click)="counts.clicks = counts.clicks + 1">Supprimer</button>

      @for (mode of modes; track mode) {
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--lc-sys-space-4)">
          @for (size of sizes; track size) {
            <button lcButton [fillMode]="mode" [size]="size" [id]="mode + '-' + size" data-variant (lcLongPress)="done(mode + '-' + size)">Retirer</button>
            <button lcButton iconOnly [fillMode]="mode" [size]="size" [id]="mode + '-' + size + '-icon'" data-variant aria-label="Retirer" (lcLongPress)="done(mode + '-' + size + '-icon')"><lc-icon name="trash-2" /></button>
          }
        </div>
      }

      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--lc-sys-space-4)">
        <button lcButton iconOnly themeColor="neutral" id="tip" aria-label="Retirer la ligne" lcTooltip="Retirer la ligne" (lcLongPress)="done('tip')"><lc-icon name="trash-2" /></button>
        <button lcButton id="long" style="--lc-long-press-duration:2000ms" (lcLongPress)="done('long')">Deux secondes</button>
        <button lcButton id="opens" (lcLongPress)="open()">Ouvrir après l'appui</button>
      </div>

      <form style="display:flex;flex-wrap:wrap;gap:var(--lc-sys-space-4)" (submit)="counts.submits = counts.submits + 1; $event.preventDefault()">
        <label>Nom <input id="field" /></label>
        <!-- Second champ : avec un seul et sans bouton d'envoi, le navigateur envoie de lui-même le formulaire sur Entrée. -->
        <label>Prénom <input /></label>
        <!-- Type « submit » écrit exprès (CA-6) : la directive doit l'emporter. -->
        <button lcButton type="submit" id="in-form" (lcLongPress)="done('in-form')" (click)="counts.clicks = counts.clicks + 1">Effacer le brouillon</button>
      </form>

      <div style="display:flex;flex-wrap:wrap;gap:var(--lc-sys-space-6)">
        <button lcButton id="busy" [loading]="busy()" (lcLongPress)="done('busy')">Chargement posé</button>
        <button lcButton id="in-dialog-open" type="button" (click)="openLcDialog()">Ouvrir un lc-dialog</button>
      </div>

      <div id="scroller" tabindex="0" style="max-block-size:8rem;overflow:auto">
        <table><tbody>
          @for (row of rows; track row) {
            <tr><td>Ligne {{ row }}</td><td style="padding:var(--lc-sys-space-2)"><button lcButton size="small" [id]="'row-' + row" (lcLongPress)="done('row-' + row)">Retirer</button></td></tr>
          }
        </tbody></table>
      </div>

      <p id="text">Texte de la page, qui défile quand un doigt part du bouton.</p>

      <!-- CA-3 bis : la suite pose #under exactement sous #in-sheet, que l'action fait disparaître avec la feuille. -->
      <button lcButton type="button" id="sheet-open" style="align-self:start" (click)="sheet.set(true)">Ouvrir la feuille</button>
      <button lcButton type="button" id="under" style="align-self:start" (click)="done('under')">Bouton dessous</button>
      <lc-sheet title="Liste" [(open)]="sheet">
        <button lcButton id="in-sheet" (lcLongPress)="done('in-sheet'); sheet.set(false)">Vider la liste</button>
      </lc-sheet>

      <dialog #dialog aria-label="Fenêtre ouverte">
        <p>Fenêtre ouverte par l'appui.</p>
        <button lcButton type="button" id="held" (click)="counts.held = counts.held + 1">Continuer</button>
      </dialog>
    </main>`,
})
class QaLongPressComponent {
  protected readonly modes = ['solid', 'outline', 'flat'] as const;
  protected readonly sizes = ['small', 'medium', 'large'] as const;
  protected readonly counts: Counts = { done: {}, clicks: 0, submits: 0, held: 0 };
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly rows = [1, 2, 3, 4, 5, 6, 7, 8];
  protected readonly busy = signal(false);
  protected readonly sheet = signal(false);
  private readonly dialogs = inject(LcDialogService);

  constructor() {
    Object.assign(window, { __qa: this.counts, __qaBusy: this.busy });
  }

  protected openLcDialog(): void {
    this.dialogs.open(QaLongPressDialogComponent, { data: () => this.done('in-dialog') });
  }

  protected done(id: string): void {
    this.counts.done[id] = (this.counts.done[id] ?? 0) + 1;
  }

  protected open(): void {
    this.done('opens');
    this.dialog().nativeElement.showModal();
  }
}

@Component({
  selector: 'lc-qa-long-press-drawer',
  imports: [LcAppShellComponent, LcButtonComponent, LcLongPressDirective],
  template: `
    <lc-app-shell navMode="drawer" navLabel="Menu">
      <div lcShellNav><button lcButton id="in-drawer" (lcLongPress)="done()">Vider</button></div>
      <p>Page</p>
    </lc-app-shell>`,
})
class QaLongPressDrawerComponent {
  private readonly counts: Counts = { done: {}, clicks: 0, submits: 0, held: 0 };

  constructor() {
    Object.assign(window, { __qa: this.counts });
  }

  protected done(): void {
    this.counts.done['in-drawer'] = (this.counts.done['in-drawer'] ?? 0) + 1;
  }
}

const meta: Meta = {
  title: 'QA/Overlays/Long press',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [QaLongPressComponent, QaLongPressDrawerComponent] })],
};
export default meta;

export const Acceptance: StoryObj = { render: () => ({ template: '<lc-qa-long-press />' }) };
export const Drawer: StoryObj = { parameters: { layout: 'fullscreen' }, render: () => ({ template: '<lc-qa-long-press-drawer />' }) };
