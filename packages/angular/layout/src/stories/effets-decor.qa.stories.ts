import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcKpiCardComponent, LcTableComponent, type LcTableColumn } from '@lionelcointot/ui-angular/data';
import { LcBadgeComponent, LcMessageThreadComponent, LcProgressBarComponent, type LcThreadMessage } from '@lionelcointot/ui-angular/feedback';
import { LcChoiceCardComponent, LcComboboxComponent, LcInputDirective, LcRadioDirective, LcRadioGroupComponent, LcSegmentedControlComponent, LcSwitchComponent } from '@lionelcointot/ui-angular/forms';
import { LcAppShellComponent, LcCardComponent, LcCardHeaderComponent } from '@lionelcointot/ui-angular/layout';
import { LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective } from '@lionelcointot/ui-angular/navigation';
import { LcDialogComponent, LcDialogService, LcToggletipComponent, LcToggletipDirective } from '@lionelcointot/ui-angular/overlay';

/**
 * Page de test de docs/specs/2026-12-effets-et-decor.md (§5.1, CA-2, CA-22, CA-3 à CA-8, CA-25) : les surfaces de l'inventaire qui se rendent sans interaction,
 * puis les éléments « toujours pleins ». Chaque élément mesuré porte `data-qa` ; `tools/qa/effets-decor/surfaces.mjs` en tient la liste.
 * Ouvertes par un bouton `data-qa="open-…"` (T4) : dialogue (avec une carte dedans), tiroir, menu, liste déroulante, bulle d'aide ; le menu latéral s'ouvre sur téléphone (`navMode="auto"`).
 * Pas encore posées : volet, barre du bas, feuille, panneau de filtre de colonne, calendrier.
 */
interface Row { id: number; name: string }
const columns: LcTableColumn<Row>[] = [{ id: 'name', header: 'Nom', value: (row) => row.name }];
const messages: LcThreadMessage[] = [
  { id: '1', authorId: 'a', authorName: 'Alice Martin', mine: false, sentAt: '2026-12-01T09:00:00Z', text: 'Bonjour.' },
  { id: '2', authorId: 'b', authorName: 'Bruno Petit', mine: true, sentAt: '2026-12-01T09:05:00Z', text: 'Bonjour, je regarde.' },
];

/** Corps des dialogues ouverts par la page : une carte dans un dialogue (CA-5). */
@Component({
  selector: 'lc-qa-effets-decor-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LcDialogComponent, LcCardComponent],
  template: `<lc-dialog title="Dialogue ouvert"><lc-card data-qa="card-in-dialog">Carte dans un dialogue.</lc-card></lc-dialog>`,
})
class QaDialogBodyComponent {}

@Component({
  selector: 'lc-qa-effets-decor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LcAppShellComponent, LcButtonComponent, LcCardComponent, LcCardHeaderComponent, LcKpiCardComponent, LcTableComponent, LcMessageThreadComponent,
    LcChoiceCardComponent, LcRadioGroupComponent, LcRadioDirective, LcMenuItemComponent, LcDialogComponent, LcBadgeComponent,
    LcProgressBarComponent, LcSegmentedControlComponent, LcSwitchComponent, LcInputDirective,
    LcMenuComponent, LcMenuTriggerDirective, LcComboboxComponent, LcToggletipComponent, LcToggletipDirective,
  ],
  template: `
    <lc-app-shell navMode="auto" navLabel="Navigation principale" data-qa="shell">
      <strong lcShellHeader>Application</strong>
      <ul lcShellNav style="margin:0;padding:0;list-style:none"><li><a href="#">Première page</a></li></ul>
      <div style="display:grid;gap:var(--lc-sys-space-4);padding:var(--lc-sys-space-4)">
        <lc-card data-qa="card"><lc-card-header title="Carte" /><p>Contenu.</p></lc-card>
        <lc-kpi-card data-qa="kpi-card" label="Commandes" [value]="1248" format="integer" />
        <lc-table data-qa="table" caption="Tableau" [data]="rows" [columns]="columns" [trackBy]="trackBy" />
        <lc-message-thread data-qa="message-thread" ariaLabel="Conversation" [messages]="messages" />
        <lc-radio-group legend="Choix">
          <lc-choice-card data-qa="choice-card" title="Option" description="Description."><input type="radio" lcRadio value="a" checked /></lc-choice-card>
        </lc-radio-group>
        <section data-qa="openers" style="display:flex;flex-wrap:wrap;gap:var(--lc-sys-space-3);align-items:center">
          <button lcButton type="button" data-qa="open-dialog" (click)="openDialog('center')">Dialogue</button>
          <button lcButton type="button" data-qa="open-drawer" (click)="openDialog('end')">Tiroir</button>
          <button lcButton type="button" data-qa="open-menu" [lcMenuTriggerFor]="menu">Menu</button>
          <lc-menu #menu ariaLabel="Actions"><button lcMenuItem>Renommer</button></lc-menu>
          <lc-combobox data-qa="combobox" ariaLabel="Ville" [options]="cities" [displayWith]="cityName" [trackBy]="cityName" />
          <button lcButton type="button" data-qa="open-toggletip" [lcToggletip]="detail">Aide</button>
          <lc-toggletip #detail>Détail de l'aide.</lc-toggletip>
        </section>
        <section data-qa="always-full" style="display:flex;flex-wrap:wrap;gap:var(--lc-sys-space-3);align-items:center">
          <button lcButton themeColor="primary" type="button" data-qa="button-primary">Principal</button>
          <button lcButton themeColor="primary" fillMode="outline" type="button" data-qa="button-primary-outline">Contour</button>
          <button lcButton themeColor="primary" fillMode="flat" type="button" data-qa="button-primary-flat">Texte</button>
          <button lcButton themeColor="secondary" type="button" data-qa="button-secondary">Secondaire</button>
          <input lcInput data-qa="input" aria-label="Champ" value="Texte" />
          <lc-badge data-qa="badge">Nouveau</lc-badge>
          <button lcSwitch data-qa="switch" [checked]="true">Interrupteur</button>
          <lc-segmented-control data-qa="segmented" ariaLabel="Mode" [options]="modes" value="a" />
          <lc-progress-bar data-qa="progress-bar" [value]="40" label="Avancement" />
        </section>
      </div>
    </lc-app-shell>
    <div class="lc-menu-panel" data-qa="menu-panel" role="menu" aria-label="Actions"><button lcMenuItem>Renommer</button></div>
    <lc-dialog data-qa="dialog" title="Dialogue"><p>Message.</p></lc-dialog>
    <div data-qa="zone" style="--lc-sys-color-surface-raised: rgb(10, 20, 30); --lc-sys-color-surface: rgb(10, 20, 30)">
      <div class="lc-menu-panel" data-qa="zone-menu-panel" role="menu" aria-label="Zone"><button lcMenuItem>Zone</button></div>
      <lc-dialog data-qa="zone-dialog" title="Dialogue de la zone"><p>Message.</p></lc-dialog>
    </div>`,
})
class QaEffetsDecorComponent {
  protected readonly rows: Row[] = [{ id: 1, name: 'Une ligne' }];
  protected readonly columns = columns;
  protected readonly trackBy = (row: Row) => row.id;
  protected readonly messages = messages;
  private readonly dialogs = inject(LcDialogService);
  protected readonly cities = ['Lille', 'Lyon', 'Nantes'];
  protected readonly cityName = (city: string) => city;
  protected openDialog(placement: 'center' | 'end'): void { this.dialogs.open(QaDialogBodyComponent, { placement }); }
  protected readonly modes = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
}

const meta: Meta = {
  title: 'QA/Thèmes/Effets et décor',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  decorators: [moduleMetadata({ imports: [QaEffetsDecorComponent] })],
};
export default meta;

/** Page de test des surfaces ; l'instantané « avant » de `backdrop-filter` et `background-image` est dans `packages/tokens/test-fixtures/snapshots/`. */
export const Page: StoryObj = { render: () => ({ template: '<lc-qa-effets-decor />' }) };
