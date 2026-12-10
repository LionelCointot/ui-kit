import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, provideRouter } from '@angular/router';
import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent, LcSkeletonComponent } from '@lionelcointot/ui-angular';
import { LcDataTableComponent, LcKpiCardComponent, LcTableComponent, lcLocalSource, type LcDataColumn, type LcTableColumn, type LcTableQuery } from '@lionelcointot/ui-angular/data';
import { LcBadgeComponent, LcMessageThreadComponent, LcProgressBarComponent, LcToastOutletComponent, LcToastService, type LcThreadMessage } from '@lionelcointot/ui-angular/feedback';
import { LcChoiceCardComponent, LcComboboxComponent, LcMessageComposerComponent, LcDateInputComponent, LcFormFieldComponent, LcInputDirective, LcRadioDirective, LcRadioGroupComponent, LcSegmentedControlComponent, LcSwitchComponent } from '@lionelcointot/ui-angular/forms';
import { LcAppShellComponent, LcCardComponent, LcCardHeaderComponent, LcPageAsideDirective, LcPageHeaderDirective, LcPageHeaderTitleDirective } from '@lionelcointot/ui-angular/layout';
import { LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective, LcNavItemComponent, LcNavListComponent } from '@lionelcointot/ui-angular/navigation';
import { LcDialogComponent, LcDialogService, LcSheetComponent, LcToggletipComponent, LcToggletipDirective, LcTooltipDirective } from '@lionelcointot/ui-angular/overlay';

/**
 * Page de test de docs/specs/2026-12-effets-et-decor.md (§5.1, CA-2, CA-22, CA-3 à CA-8, CA-25) : les surfaces de l'inventaire qui se rendent sans interaction,
 * puis les éléments « toujours pleins ». Chaque élément mesuré porte `data-qa` ; `tools/qa/effets-decor/surfaces.mjs` en tient la liste.
 * Ouvertes par un bouton `data-qa="open-…"` (T4) : dialogue (avec une carte dedans), tiroir, menu, liste déroulante, bulle d'aide ; le menu latéral s'ouvre sur téléphone (`navMode="auto"`).
 * T8 (CA-27 à CA-30) : fil avec saisie en pied (`thread-composer`) ; feuille ouverte (`open-sheet`) et pastille active du menu (`nav-active`) servent aussi ; `lc-data-table` passe en cartes à 390 px.
 * T5 : feuille (`open-sheet`), calendrier (bouton du champ date), panneau de filtre de colonne (entonnoir de `data-table`), toast (`open-toast`), info-bulle (`tooltip-trigger`),
 * tableau à en-tête collant et lignes sélectionnables (`table-states`), entrée de navigation active ; le volet, la barre de page et la barre du bas sont sur la story `Cadre`.
 */
interface Row { id: number; name: string }
const columns: LcTableColumn<Row>[] = [{ id: 'name', header: 'Nom', value: (row) => row.name }];
interface Ticket { id: number; name: string; copro: string }
const tickets: Ticket[] = [{ id: 1, name: 'Fuite', copro: 'Tilleuls' }, { id: 2, name: 'Portail', copro: 'Cèdres' }, { id: 3, name: 'Interphone', copro: 'Tilleuls' }];
const dataColumns: LcDataColumn<Ticket>[] = [{ id: 'name', header: 'Demande', value: (row) => row.name }, { id: 'copro', header: 'Copropriété', value: (row) => row.copro, filter: { type: 'multi' } }];
const stateRows: Row[] = [{ id: 1, name: 'Ligne un' }, { id: 2, name: 'Ligne deux' }, { id: 3, name: 'Ligne trois' }, { id: 4, name: 'Ligne quatre' }, { id: 5, name: 'Ligne cinq' }, { id: 6, name: 'Ligne six' }];
/** Trois colonnes : avec `selectable`, les deux premières sont collantes, la dernière sert à mesurer survol et sélection (CA-24). */
const stateColumns: LcTableColumn<Row>[] = [...columns, { id: 'floor', header: 'Étage', value: (row) => String(row.id) }, { id: 'state', header: 'Statut', value: () => 'Ouvert' }];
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
    LcProgressBarComponent, LcMessageComposerComponent, LcSegmentedControlComponent, LcSwitchComponent, LcInputDirective,
    LcMenuComponent, LcMenuTriggerDirective, LcComboboxComponent, LcToggletipComponent, LcToggletipDirective,
    LcSheetComponent, LcToastOutletComponent, LcTooltipDirective, LcSkeletonComponent, LcDataTableComponent, LcDateInputComponent, LcFormFieldComponent, LcNavListComponent, LcNavItemComponent, RouterLink,
  ],
  template: `
    <lc-app-shell navMode="auto" navLabel="Navigation principale" data-qa="shell">
      <strong lcShellHeader>Application</strong>
      <lc-nav-list lcShellNav><a lcNavItem routerLink="/iframe.html" icon="house" data-qa="nav-active">Page active</a><a lcNavItem routerLink="/autre" icon="file-text">Autre page</a></lc-nav-list>
      <div style="display:grid;gap:var(--lc-sys-space-4);padding:var(--lc-sys-space-4)">
        <lc-card data-qa="card"><lc-card-header title="Carte" /><p>Contenu.</p></lc-card>
        <lc-kpi-card data-qa="kpi-card" label="Commandes" [value]="1248" format="integer" />
        <lc-table data-qa="table" caption="Tableau" [data]="rows" [columns]="columns" [trackBy]="trackBy" />
        <lc-message-thread data-qa="message-thread" ariaLabel="Conversation" [messages]="messages" />
        <div style="block-size:18rem;display:flex;flex-direction:column"><lc-message-thread data-qa="thread-composer" ariaLabel="Conversation avec saisie" [messages]="messages"><lc-message-composer lcThreadComposer ariaLabel="Votre message" placeholder="Écrivez votre message…" [attachments]="false" [(value)]="draft" /></lc-message-thread></div>
        <lc-message-composer data-qa="composer-alone" ariaLabel="Saisie seule" placeholder="Écrivez votre message…" [attachments]="false" [(value)]="draftAlone" />
        <div data-qa="floating-wrap" style="block-size:12rem;display:flex;flex-direction:column;--lc-message-thread-background:transparent;--lc-message-thread-backdrop:none;--lc-message-thread-border-width:0px;--lc-message-thread-radius:0px;--lc-message-thread-foot-border-width:0px"><lc-message-thread data-qa="thread-floating" ariaLabel="Conversation flottante" [messages]="messages" [floatingComposer]="true"><lc-message-composer lcThreadComposer ariaLabel="Votre message" placeholder="Écrivez votre message…" [attachments]="false" [(value)]="draftFloat" /></lc-message-thread></div>
        <lc-table data-qa="table-states" caption="États des lignes" [data]="stateRows" [columns]="stateColumns" [trackBy]="trackBy" selectable stickyHeader style="--lc-table-max-height: 9rem" />
        <lc-data-table data-qa="data-table" caption="Demandes" [source]="source" [columns]="dataColumns" [trackBy]="trackBy" [(query)]="query" />
        <lc-radio-group legend="Choix">
          <lc-choice-card data-qa="choice-card" title="Option" description="Description."><input type="radio" lcRadio value="a" checked /></lc-choice-card>
        </lc-radio-group>
        <section data-qa="openers" style="display:flex;flex-wrap:wrap;gap:var(--lc-sys-space-tight);align-items:center">
          <button lcButton type="button" data-qa="open-dialog" (click)="openDialog('center')">Dialogue</button>
          <button lcButton type="button" data-qa="open-drawer" (click)="openDialog('end')">Tiroir</button>
          <button lcButton type="button" data-qa="open-menu" [lcMenuTriggerFor]="menu">Menu</button>
          <lc-menu #menu ariaLabel="Actions"><button lcMenuItem>Renommer</button></lc-menu>
          <lc-combobox data-qa="combobox" ariaLabel="Ville" [options]="cities" [displayWith]="cityName" [trackBy]="cityName" />
          <button lcButton type="button" data-qa="open-toggletip" [lcToggletip]="detail">Aide</button>
          <lc-toggletip #detail>Détail de l'aide.</lc-toggletip>
          <button lcButton type="button" data-qa="open-sheet" (click)="sheetOpen.set(true)">Feuille</button>
          <button lcButton type="button" data-qa="open-toast" (click)="toasts.show({ kind: 'success', message: 'Enregistré', durationMs: 120000 })">Toast</button>
          <button lcButton type="button" data-qa="tooltip-trigger" lcTooltip="Dupliquer">Info-bulle</button>
          <lc-form-field label="Date"><lc-date-input data-qa="date-input" /></lc-form-field>
        </section>
        <section data-qa="always-full" style="display:flex;flex-wrap:wrap;gap:var(--lc-sys-space-tight);align-items:center">
          <button lcButton themeColor="primary" type="button" data-qa="button-primary">Principal</button>
          <button lcButton themeColor="primary" type="button" data-qa="button-primary-toggle" [pressed]="toggled()" (click)="toggled.set(!toggled())">Bascule</button>
          <button lcButton themeColor="primary" fillMode="outline" type="button" data-qa="button-primary-outline">Contour</button>
          <button lcButton themeColor="primary" fillMode="flat" type="button" data-qa="button-primary-flat">Texte</button>
          <button lcButton themeColor="secondary" type="button" data-qa="button-secondary">Secondaire</button>
          <button lcButton themeColor="error" type="button" data-qa="button-error">Erreur</button>
          <button lcButton themeColor="neutral" type="button" data-qa="button-neutral">Neutre</button>
          <input lcInput data-qa="input" aria-label="Champ" value="Texte" />
          <lc-badge data-qa="badge">Nouveau</lc-badge>
          <button lcSwitch data-qa="switch" [checked]="true">Interrupteur</button>
          <lc-segmented-control data-qa="segmented" ariaLabel="Mode" [options]="modes" value="a" />
          <lc-progress-bar data-qa="progress-bar" [value]="40" label="Avancement" />
          <lc-skeleton data-qa="skeleton" width="8rem" height="1rem" />
        </section>
      </div>
    </lc-app-shell>
    <section aria-label="Éléments de mesure">
    <lc-sheet data-qa="sheet" title="Feuille" [(open)]="sheetOpen"><p>Contenu de la feuille.</p><button lcSheetFooter lcButton type="button" (click)="sheetOpen.set(false)">Fermer</button></lc-sheet>
    <lc-toast-outlet />
    <div class="lc-menu-panel" data-qa="menu-panel" role="menu" aria-label="Actions"><button lcMenuItem>Renommer</button></div>
    <lc-dialog data-qa="dialog" title="Dialogue"><p>Message.</p></lc-dialog>
    <div data-qa="zone" style="--lc-sys-color-surface-raised: rgb(10, 20, 30); --lc-sys-color-surface: rgb(10, 20, 30); --lc-sys-material-layer-fill: rgb(10, 20, 30); --lc-sys-color-on-surface: #fff; color: #fff">
      <div class="lc-menu-panel" data-qa="zone-menu-panel" role="menu" aria-label="Zone"><button lcMenuItem>Zone</button></div>
      <lc-dialog data-qa="zone-dialog" title="Dialogue de la zone"><p>Message.</p></lc-dialog>
    </div>
    </section>`,
})
class QaEffetsDecorComponent {
  protected readonly rows: Row[] = [{ id: 1, name: 'Une ligne' }];
  protected readonly stateRows = stateRows;
  protected readonly stateColumns = stateColumns;
  protected readonly dataColumns = dataColumns;
  protected readonly source = lcLocalSource(tickets, dataColumns);
  protected readonly query = signal<LcTableQuery>({ filters: {}, sort: null });
  protected readonly sheetOpen = signal(false);
  protected readonly toggled = signal(false);
  protected readonly draft = signal('');
  protected readonly draftAlone = signal('');
  protected readonly draftFloat = signal('');
  protected readonly toasts = inject(LcToastService);
  protected readonly columns = columns;
  protected readonly trackBy = (row: Row) => row.id;
  protected readonly messages = messages;
  private readonly dialogs = inject(LcDialogService);
  protected readonly cities = ['Lille', 'Lyon', 'Nantes'];
  protected readonly cityName = (city: string) => city;
  protected openDialog(placement: 'center' | 'end'): void { this.dialogs.open(QaDialogBodyComponent, { placement }); }
  protected readonly modes = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
}

/** Cadre complet : barre de page, volet (au-dessus de 1024 px) et barre du bas (téléphone, entrées `primary`) de `lc-app-shell`. */
@Component({
  selector: 'lc-qa-effets-decor-cadre',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LcAppShellComponent, LcNavListComponent, LcNavItemComponent, LcPageAsideDirective, LcPageHeaderDirective, LcPageHeaderTitleDirective, RouterLink],
  template: `
    <lc-app-shell navMode="auto" navLabel="Navigation principale" data-qa="shell">
      <strong lcShellHeader>Application</strong>
      <lc-nav-list lcShellNav>
        <a lcNavItem primary routerLink="/iframe.html" icon="house">Accueil</a>
        <a lcNavItem primary routerLink="/autre" icon="file-text">Demandes</a>
        <a lcNavItem primary routerLink="/troisieme" icon="activity">Activité</a>
      </lc-nav-list>
      <ng-template lcPageAside="Informations"><p>Volet.</p></ng-template>
      <ng-template lcPageHeader><h1 lcPageHeaderTitle>Titre de page</h1></ng-template>
      <div style="padding:var(--lc-sys-space-4)"><p>Contenu.</p></div>
    </lc-app-shell>`,
})
class QaCadreComponent {}

const meta: Meta = {
  title: 'QA/Thèmes/Effets et décor',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  decorators: [applicationConfig({ providers: [provideRouter([{ path: '**', children: [] }])] }), moduleMetadata({ imports: [QaEffetsDecorComponent, QaCadreComponent] })],
};
export default meta;

/** Page de test des surfaces ; l'instantané « avant » de `backdrop-filter` et `background-image` est dans `packages/tokens/test-fixtures/snapshots/`. */
export const Page: StoryObj = { render: () => ({ template: '<lc-qa-effets-decor />' }) };

/** Cadre complet, aux largeurs de bureau (volet, barre de page) et de téléphone (barre du bas) : CA-3 pour la famille cadre. */
export const Cadre: StoryObj = { render: () => ({ template: '<lc-qa-effets-decor-cadre />' }) };
