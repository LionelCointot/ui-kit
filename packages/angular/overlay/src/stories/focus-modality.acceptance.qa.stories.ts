import { Component, inject, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';
import { LcCheckboxDirective, LcInputDirective, LcMessageComposerComponent, LcPasswordInputComponent, LcSwitchComponent } from '@lionelcointot/ui-angular/forms';
import { LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective } from '@lionelcointot/ui-angular/navigation';
import { LcDialogComponent, LcDialogService, LcSheetComponent } from '@lionelcointot/ui-angular/overlay';

/**
 * Support de la spec 2026-12-effets-et-decor (écart T12, contour de focus au clavier seulement) ; piloté par `node tools/qa/focus-modality-browser.mjs`.
 * `#open-sheet` ouvre une feuille (croix `.lc-sheet__close`), `#menu-trigger` un menu (`#menu-item`), `#open-dialog` un dialogue (`#dialog-close`),
 * `#info` est un bouton d'icône rond et `#pw` un champ mot de passe (bouton dans un cadre), que des textes ou `#script-btn` refocalisent par le code ; `#sw`, `#cb` et `#text` complètent : interrupteur, case, champ de texte ; `#composer` est la boîte de saisie de message (l'envoi vide la zone). Le focus revient au déclencheur à la fermeture ; `#plain-<cible>` (texte) et `#script-btn` reproduisent le cas d'un focus posé par le code après un appui, que le navigateur rend visible si le clavier a servi avant.
 */
@Component({ selector: 'lc-qa-focus-dialog', imports: [LcDialogComponent, LcButtonComponent], template: `<lc-dialog title="Dialogue QA"><button id="dialog-close" lcButton type="button">Fermer</button></lc-dialog>` })
class QaFocusDialogComponent {}

@Component({
  selector: 'lc-qa-focus-modality',
  imports: [LcSheetComponent, LcButtonComponent, LcIconComponent, LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective, LcSwitchComponent, LcCheckboxDirective, LcInputDirective, LcPasswordInputComponent, LcMessageComposerComponent],
  template: `
    <div style="display:flex;gap:16px;flex-wrap:wrap;padding:16px;align-items:center">
      <button id="open-sheet" lcButton type="button" (click)="sheet.set(true)">Feuille</button>
      <button id="info" lcButton type="button" iconOnly rounded="full" fillMode="flat" themeColor="neutral" aria-label="Informations" (click)="sheet.set(true)"><lc-icon name="info" /></button>
      <button id="menu-trigger" lcButton type="button" [lcMenuTriggerFor]="menu">Menu</button>
      <button id="open-dialog" lcButton type="button" (click)="openDialog()">Dialogue</button>
      <button id="sw" lcSwitch type="button" aria-label="Interrupteur"></button>
      <input id="cb" type="checkbox" lcCheckbox aria-label="Case" />
      <input id="text" lcInput type="text" aria-label="Texte" />
      <lc-password-input id="pw" aria-label="Mot de passe" />
      <lc-message-composer id="composer" ariaLabel="Message" [(value)]="draft" (send)="draft.set('')" style="flex-basis:100%" />
      @for (target of targets; track target) {
        <p [id]="'plain-' + target" style="margin:0;padding:8px;border:1px dashed" (click)="focusTarget(target)">Texte : un appui remet le focus à #{{ target }} par le code</p>
      }
      <button id="script-btn" lcButton type="button" fillMode="outline" (click)="focusTarget('info')">Bouton : remet le focus au bouton rond par le code</button>
    </div>
    <lc-menu #menu ariaLabel="Actions"><button id="menu-item" lcMenuItem>Renommer</button></lc-menu>
    <lc-sheet [(open)]="sheet" title="Feuille QA"><p>Contenu</p></lc-sheet>`,
})
class QaFocusModalityComponent {
  private readonly dialogs = inject(LcDialogService);
  protected readonly sheet = signal(false);
  protected readonly draft = signal('');
  protected readonly targets = ['info', 'sw', 'cb', 'pw-eye'];
  protected focusTarget(id: string): void {
    // `pw-eye` : le bouton de l'œil du mot de passe, un bouton dans un cadre de champ.
    (id === 'pw-eye' ? document.querySelector<HTMLElement>('#pw button') : document.getElementById(id))?.focus();
  }
  protected openDialog(): void { this.dialogs.open(QaFocusDialogComponent, { size: 'small' }); }
}

const meta: Meta = {
  title: 'QA/Overlays/Focus modality',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [QaFocusModalityComponent] })],
  render: () => ({ template: '<lc-qa-focus-modality />' }),
};
export default meta;
export const Acceptance: StoryObj = {};
