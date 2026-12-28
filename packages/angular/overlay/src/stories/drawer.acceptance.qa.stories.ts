import { Component, inject, signal, viewChild } from '@angular/core';
import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcComboboxComponent, LcDateInputComponent, LcMultiselectComponent } from '@lionelcointot/ui-angular/forms';
import { LcAppShellComponent } from '@lionelcointot/ui-angular/layout';
import { LcDialogComponent, LcDialogRef, LcDialogService, LcSheetComponent, provideLcDialogDefaults, type LcDialogConfig } from '@lionelcointot/ui-angular/overlay';

/**
 * Tiroir non modal dans un vrai `lc-app-shell` (piloté par `node tools/qa/drawer-browser.mjs`) : sous l'en-tête, largeurs par `size`, liste et
 * calendrier ouverts depuis le tiroir, garde de saisie. `#guard` refuse toute fermeture par l'utilisateur ; `#asked` compte les demandes.
 */
const CITIES = [{ value: 'lyon', label: 'Lyon' }, { value: 'lille', label: 'Lille' }, { value: 'nantes', label: 'Nantes' }];

@Component({
  selector: 'lc-qa-drawer-fields',
  imports: [LcComboboxComponent, LcDateInputComponent, LcMultiselectComponent],
  template: `
    <div style="display:grid;gap:var(--lc-sys-space-4);padding:var(--lc-sys-space-tight) 0">
      <lc-combobox id="city" ariaLabel="Ville" [options]="cities" [displayWith]="label" [trackBy]="key" />
      <lc-date-input id="day" ariaLabel="Date" />
      <lc-multiselect id="many" ariaLabel="Villes" placeholder="Choisir" [options]="cities" [displayWith]="label" [trackBy]="key" [countLabel]="count" selectAllLabel="Tout sélectionner" />
    </div>`,
})
class QaDrawerFieldsComponent {
  protected readonly count = (n: number) => `${n} villes`;
  protected readonly cities = CITIES;
  protected readonly label = (city: (typeof CITIES)[number]) => city.label;
  protected readonly key = (city: (typeof CITIES)[number]) => city.value;
}

const guard = signal(false);
const asked = signal(0);
const canClose = () => (asked.update((n) => n + 1), !guard());

@Component({
  selector: 'lc-qa-drawer-content',
  imports: [LcDialogComponent, LcSheetComponent, LcButtonComponent, QaDrawerFieldsComponent],
  template: `
    <lc-dialog title="Fiche">
      <lc-qa-drawer-fields />
      <label for="kept">Note</label>
      <input id="kept" />
      <button lcButton type="button" id="nested" (click)="nested.set(true)">Choisir</button>
      <lc-sheet [(open)]="nested" title="Choix">
        <lc-qa-drawer-fields style="display:block;padding-inline:var(--lc-sys-space-4)" />
      </lc-sheet>
    </lc-dialog>`,
})
class QaDrawerContentComponent {
  protected readonly nested = signal(false);

  constructor() {
    inject(LcDialogRef).canClose = canClose;
  }
}

/** Saisie ouverte par `LcDialogService.open()` : la question vient du `LcDialogRef`. */
@Component({
  selector: 'lc-qa-ask-content',
  imports: [LcDialogComponent, LcButtonComponent],
  template: `
    <lc-dialog title="Nouvelle annonce">
      <label for="ask-text">Texte</label> <input id="ask-text" />
      <button lcButton lcDialogActions type="button" id="publish">Publier</button>
    </lc-dialog>`,
})
class QaAskContentComponent {
  constructor() {
    const ref = inject<LcDialogRef<unknown>>(LcDialogRef);
    ref.canClose = async () =>
      (await ref.ask({ title: 'Quitter sans enregistrer ?', actions: [{ value: 'leave', label: 'Quitter', themeColor: 'error' }] })) === 'leave';
  }
}

/** Deux niveaux dans un `lc-dialog` : la liste, puis un élément, avec le retour dans l'en-tête. */
@Component({
  selector: 'lc-qa-levels-content',
  imports: [LcDialogComponent, LcButtonComponent],
  template: `
    <lc-dialog [title]="item() ? 'Coupure d’eau' : 'Les Tilleuls'" [backLabel]="item() ? 'Retour à la liste' : undefined" (back)="item.set(false)">
      @if (item()) {
        <p>Mardi de 9 h à 12 h.</p>
      } @else {
        <button lcButton type="button" id="item" (click)="item.set(true)">Coupure d’eau</button>
      }
    </lc-dialog>`,
})
class QaLevelsContentComponent {
  protected readonly item = signal(false);
}

@Component({
  selector: 'lc-qa-drawer',
  imports: [LcAppShellComponent, LcButtonComponent, LcSheetComponent, QaDrawerFieldsComponent],
  template: `
    <lc-app-shell>
      <strong lcShellHeader>En-tête de l'application</strong>
      <div style="display:flex;flex-wrap:wrap;gap:var(--lc-sys-space-tight);padding:var(--lc-sys-space-4)">
        <button lcButton type="button" id="small" (click)="open('small')">Petit</button>
        <button lcButton type="button" id="medium" (click)="open('medium')">Moyen</button>
        <button lcButton type="button" id="large" (click)="open('large')">Grand</button>
        <button lcButton type="button" id="sheet" (click)="sheet.set(true)">Feuille</button>
        <button lcButton type="button" id="guard" fillMode="outline" (click)="guard.set(!guard())">Garder la saisie</button>
        <output id="asked">{{ asked() }}</output>
      </div>
      <lc-sheet [(open)]="sheet" title="Filtres" [canClose]="canClose">
        <lc-qa-drawer-fields style="display:block;padding-inline:var(--lc-sys-space-4)" />
      </lc-sheet>
      <button lcButton type="button" id="draft" (click)="draft.set(true)">Nouvelle annonce</button>
      <button lcButton type="button" id="all" fillMode="outline" (click)="closeAll()">Changer de page</button>
      <button lcButton type="button" id="dialog-draft" (click)="openAsk()">Annonce en dialogue</button>
      <button lcButton type="button" id="confirm" (click)="confirm()">Retirer</button>
      <button lcButton type="button" id="levels" (click)="levels.set(true)">Copropriété</button>
      <button lcButton type="button" id="dialog-levels" (click)="openLevels()">Copropriété en dialogue</button>
      <lc-sheet [(open)]="levels" [title]="item() ? 'Coupure d’eau' : 'Les Tilleuls'" [backLabel]="item() ? 'Retour à la liste' : undefined" (back)="item.set(false)">
        <p style="padding-inline:var(--lc-sys-space-4)">
          @if (item()) {
            Mardi de 9 h à 12 h.
          } @else {
            <button lcButton type="button" id="item" (click)="item.set(true)">Coupure d’eau</button>
          }
        </p>
      </lc-sheet>
      <output id="answer">{{ answer() }}</output>
      <lc-sheet #entry [(open)]="draft" title="Nouvelle annonce" [canClose]="leave">
        <p style="padding-inline:var(--lc-sys-space-4)"><label for="text">Texte</label> <input id="text" /></p>
        <button lcSheetFooter lcButton type="button" id="publish">Publier</button>
      </lc-sheet>
    </lc-app-shell>`,
})
class QaDrawerComponent {
  private readonly dialogs = inject(LcDialogService);
  private readonly entry = viewChild.required<LcSheetComponent>('entry');
  protected readonly draft = signal(false);
  protected readonly answer = signal('');
  protected readonly leave = async () => {
    const answer = await this.entry().ask({
      title: 'Quitter sans enregistrer ?',
      actions: [{ value: 'keep', label: 'Enregistrer en brouillon' }, { value: 'leave', label: 'Quitter', themeColor: 'error' }],
    });
    this.answer.set(answer ?? 'reste');
    return answer !== undefined;
  };

  protected readonly levels = signal(false);
  protected readonly item = signal(false);

  protected confirm(): void {
    void this.dialogs.confirm({ title: 'Retirer le lot 1 ?', message: 'Ses tantièmes et ses propriétaires seront retirés avec lui.' });
  }

  protected openLevels(): void {
    this.dialogs.open(QaLevelsContentComponent);
  }

  protected openAsk(): void {
    this.dialogs.open(QaAskContentComponent);
  }

  protected closeAll(): void {
    void this.dialogs.dismissAll().then((done) => this.answer.update((text) => `${text} ${done ? 'parti' : 'retenu'}`));
  }
  protected readonly sheet = signal(false);
  protected readonly guard = guard;
  protected readonly asked = asked;
  protected readonly canClose = canClose;

  protected open(size: LcDialogConfig<unknown>['size']): void {
    this.dialogs.open(QaDrawerContentComponent, { size });
  }
}

const meta: Meta = {
  title: 'QA/Overlays/Drawer',
  tags: ['!autodocs'],
  decorators: [applicationConfig({ providers: [provideLcDialogDefaults({ placement: 'end', modal: false })] }), moduleMetadata({ imports: [QaDrawerComponent] })],
};
export default meta;

export const Acceptance: StoryObj = { render: () => ({ template: '<lc-qa-drawer />' }) };
