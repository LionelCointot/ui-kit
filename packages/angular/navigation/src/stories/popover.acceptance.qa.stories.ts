import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective, LcPopoverDirective } from '@lionelcointot/ui-angular/navigation';

// Fixture de la spec 2026-12-panneau-ancre, pilotée par `node tools/qa/popover-browser.mjs`, sans `play`. `window.__qa` compte les clics hors panneau.

@Component({
  selector: 'lc-qa-popover',
  imports: [LcButtonComponent, LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective, LcPopoverDirective],
  template: `
    <main style="min-block-size:150vh">
      <button lcButton type="button" id="left" style="position:fixed;inset-block-start:var(--lc-sys-space-2);inset-inline-start:var(--lc-sys-space-4)" [lcPopover]="leftTpl" lcPopoverLabel="Panneau de gauche">Gauche</button>
      <button lcButton type="button" id="right" style="position:fixed;inset-block-start:var(--lc-sys-space-2);inset-inline-end:var(--lc-sys-space-4)" [lcPopover]="rightTpl" lcPopoverLabel="Panneau de droite">Droite</button>
      <button lcButton type="button" id="bottom" style="position:fixed;inset-block-end:var(--lc-sys-space-2);inset-inline-start:var(--lc-sys-space-4)" [lcPopover]="bottomTpl" lcPopoverLabel="Panneau du bas">Bas</button>
      <div style="display:flex;flex-wrap:wrap;gap:var(--lc-sys-space-2);padding-block-start:var(--lc-sys-space-16)">
        <button lcButton type="button" id="content" [lcPopover]="contentTpl" lcPopoverLabel="Contenu">Contenu</button>
        <button lcButton type="button" id="after">Suivant</button>
        <button lcButton type="button" id="static" [lcPopover]="staticTpl" lcPopoverLabel="Texte seul">Texte seul</button>
        <button lcButton type="button" id="after-static">Après le texte</button>
        <button lcButton type="button" id="long" [lcPopover]="longTpl" lcPopoverLabel="Contenu long">Long</button>
        <button lcButton type="button" id="witness" [lcMenuTriggerFor]="witnessMenu">Menu témoin</button>
      </div>
      <div style="position:fixed;inset-block-end:var(--lc-sys-space-2);inset-inline-end:var(--lc-sys-space-4);text-align:end">
        <p id="outside-text">Fond de page</p>
        <button lcButton type="button" id="outside" (click)="countOutside()">Ailleurs</button>
      </div>

      <lc-menu #witnessMenu ariaLabel="Menu témoin"><button lcMenuItem>Renommer</button><button lcMenuItem>Dupliquer</button></lc-menu>
      <ng-template #leftTpl><p>Contenu de gauche</p></ng-template>
      <ng-template #rightTpl><p>Contenu de droite</p></ng-template>
      <ng-template #bottomTpl><p>Contenu du bas</p><p>Deuxième ligne</p><p>Troisième ligne</p></ng-template>
      <ng-template #staticTpl><p>Rien à activer ici.</p></ng-template>
      <ng-template #longTpl>
        @for (n of lines; track n) {
          <p>Ligne {{ n }}</p>
        }
      </ng-template>
      <ng-template #contentTpl>
        <p id="inside">Titre du panneau</p>
        @if (vanish()) {
          <button type="button" id="vanish" (click)="vanish.set(false)">Masquer</button>
        }
        <a id="link" href="#section">Voir la section</a>
        <a id="blank" href="#autre" target="_blank">Ouvrir à côté</a>
        <button type="button" id="action">Tout lire</button>
        <button type="button" id="more" [lcMenuTriggerFor]="nested">Plus</button>
        <lc-menu #nested ariaLabel="Plus"><button lcMenuItem id="nested-item">Archiver</button></lc-menu>
        <fieldset>
          <legend>Filtre</legend>
          <label><input type="radio" name="filtre" id="r1" /> Tout</label>
          <label><input type="radio" name="filtre" id="r2" checked /> Récent</label>
          <label><input type="radio" name="filtre" id="r3" /> Ancien</label>
        </fieldset>
      </ng-template>
    </main>`,
})
class QaPopoverComponent {
  protected readonly lines = Array.from({ length: 60 }, (_, i) => i + 1);
  protected readonly vanish = signal(true);
  private readonly counts = { outside: 0 };

  constructor() {
    (window as unknown as { __qa: { outside: number } }).__qa = this.counts;
  }

  protected countOutside(): void {
    this.counts.outside++;
  }
}

const meta: Meta = {
  title: 'QA/Navigation/Popover',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [QaPopoverComponent] })],
};
export default meta;

export const Acceptance: StoryObj = { render: () => ({ template: '<lc-qa-popover />' }) };
