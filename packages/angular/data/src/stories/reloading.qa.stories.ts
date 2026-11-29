import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent, type LcThemeColor } from '@lionelcointot/ui-angular';
import { LcGridComponent } from '@lionelcointot/ui-angular/layout';
import { LcCellDirective, LcDescriptionListComponent, LcKpiCardComponent, LcTableComponent, LcTimelineBarComponent, LcTreeTableComponent, type LcTableColumn } from '@lionelcointot/ui-angular/data';
import { LcMessageThreadComponent, LcStatusBadgeComponent, type LcThreadMessage } from '@lionelcointot/ui-angular/feedback';
import { LcLineChartComponent, LcSparklineComponent, type LcCartesianData } from '@lionelcointot/ui-angular/charts';

interface Row { id: string; name: string; amount: number; status: string }
interface Node { id: string; name: string; kids: Node[] }
const ROWS: readonly Row[] = Array.from({ length: 8 }, (_, i) => ({ id: `r${i}`, name: `Contrat ${i + 1}`, amount: 1200 + i * 337, status: i % 3 ? 'Actif' : 'En attente' }));
const COLUMNS: readonly LcTableColumn<Row>[] = [
  { id: 'name', header: 'Nom', value: (row) => row.name },
  { id: 'amount', header: 'Montant', value: (row) => row.amount, format: 'money' },
  { id: 'status', header: 'Statut', value: (row) => row.status },
];
const MONTHS = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`);
const CHART: LcCartesianData = {
  categories: MONTHS,
  categoryKind: 'month',
  series: [{ id: 'a', label: 'Web', values: MONTHS.map((_, i) => 6000 + i * 450) }, { id: 'b', label: 'Magasin', values: MONTHS.map((_, i) => 8000 - i * 280) }],
};
const COLORS: readonly LcThemeColor[] = ['primary', 'secondary', 'success', 'warning', 'error', 'highlight', 'neutral'];
const TREE: readonly Node[] = [{ id: 'a', name: 'Alpha', kids: [{ id: 'b', name: 'Beta', kids: [] }] }];
const TREE_COLUMNS: readonly LcTableColumn<Node>[] = [{ id: 'name', header: 'Nom', value: (row) => row.name }];
const THREAD: readonly LcThreadMessage[] = [
  { id: '1', authorId: 'a', authorName: 'Alice', mine: false, sentAt: new Date(2026, 10, 18, 9, 0).toISOString(), text: 'Bonjour, le dossier avance.' },
  { id: '2', authorId: 'me', authorName: 'Moi', mine: true, sentAt: new Date(2026, 10, 18, 9, 5).toISOString(), text: 'Merci, je regarde cela.' },
];

/** Reflet de rechargement (2026-12-reflet-rechargement) : « Recharger » passe `stale` à vrai pendant 3 s sur une rangée de cartes, un tableau et un graphique. */
@Component({
  selector: 'lc-qa-reloading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LcButtonComponent, LcGridComponent, LcKpiCardComponent, LcTableComponent, LcLineChartComponent],
  styles: `:host { display: grid; gap: var(--lc-sys-space-4); padding: var(--lc-sys-space-4); }`,
  template: `
    <p><button lcButton id="qa-reload" type="button" (click)="reload()">Recharger</button></p>
    <lc-grid [columns]="{ sm: 2, md: 4 }" gap="4">
      <lc-kpi-card label="Commandes" [value]="1248" format="integer" [stale]="stale()" />
      <lc-kpi-card label="Panier moyen" [value]="86.4" format="money" [stale]="stale()" />
      <lc-kpi-card label="Conversion" [value]="3.2" format="percent" [stale]="stale()" />
      <lc-kpi-card label="Retours" [value]="42" format="integer" fillMode="solid" themeColor="primary" [stale]="stale()" />
    </lc-grid>
    <lc-table caption="Contrats" [data]="rows" [columns]="columns" [trackBy]="trackBy" [stale]="stale()" />
    <lc-line-chart title="Chiffre d'affaires par canal" description="Par mois, en 2026" height="240px" [data]="chart" [stale]="stale()" />`,
})
class ReloadingDemoComponent {
  protected readonly stale = signal(false);
  protected readonly rows = ROWS;
  protected readonly columns = COLUMNS;
  protected readonly chart = CHART;
  protected readonly trackBy = (row: Row) => row.id;
  protected reload(): void {
    this.stale.set(true);
    setTimeout(() => this.stale.set(false), 3000);
  }
}

/** Tous les composants de données en rechargement permanent (`stale` fixe), pour la suite navigateur `reloading` : les huit composants et une tuile pleine de chaque couleur. */
@Component({
  selector: 'lc-qa-reloading-all',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LcGridComponent, LcKpiCardComponent, LcTableComponent, LcTreeTableComponent, LcDescriptionListComponent, LcTimelineBarComponent, LcSparklineComponent, LcMessageThreadComponent, LcLineChartComponent],
  styles: `:host { display: grid; gap: var(--lc-sys-space-4); padding: var(--lc-sys-space-4); }`,
  template: `
    <lc-grid [columns]="{ sm: 2, md: 4 }" gap="4">
      <lc-kpi-card label="Commandes" [value]="1248" format="integer" [stale]="true"><lc-sparkline lcKpiVisual ariaLabel="Tendance" [values]="[1, 3, 2, 4]" [stale]="true" /></lc-kpi-card>
      @for (color of colors; track color) {
        <lc-kpi-card [label]="color" [value]="42" format="integer" fillMode="solid" [themeColor]="color" [stale]="true" [attr.data-color]="color" />
      }
    </lc-grid>
    <lc-table caption="Contrats" [data]="rows" [columns]="columns" [trackBy]="trackBy" [stale]="true" />
    <lc-tree-table caption="Arbre" [data]="tree" [columns]="treeColumns" [trackBy]="treeTrackBy" [children]="treeChildren" [stale]="true" />
    <lc-description-list [items]="[{ term: 'Terme A', value: 'Valeur A' }, { term: 'Terme B', value: 'Valeur B' }]" [stale]="true" />
    <lc-timeline-bar label="Phases" description="Phases" startLabel="Début" endLabel="Fin" [segments]="[{ id: 's', weight: 3, label: 'Phase Alpha', colorSlot: 1 }, { id: 't', weight: 2, label: 'Phase Beta', colorSlot: 2 }]" [stale]="true" />
    <lc-message-thread [messages]="thread" [stale]="true" />
    <lc-line-chart title="Chiffre d'affaires" height="200px" [data]="chart" [stale]="true" />`,
})
class ReloadingAllComponent {
  protected readonly colors = COLORS;
  protected readonly rows = ROWS;
  protected readonly columns = COLUMNS;
  protected readonly tree = TREE;
  protected readonly treeColumns = TREE_COLUMNS;
  protected readonly thread = THREAD;
  protected readonly chart = CHART;
  protected readonly trackBy = (row: Row) => row.id;
  protected readonly treeTrackBy = (row: Node) => row.id;
  protected readonly treeChildren = (row: Node) => row.kids;
}

/** Cellule à modèle (`lcCell`) avec un badge et un bloc : elle ne doit pas changer pendant le rechargement. `#qa-stale-toggle` bascule `stale` (vrai au départ). */
@Component({
  selector: 'lc-qa-reloading-template',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LcButtonComponent, LcTableComponent, LcCellDirective, LcStatusBadgeComponent],
  template: `
    <p><button lcButton id="qa-stale-toggle" type="button" (click)="stale.set(!stale())">Basculer</button></p>
    <lc-table id="qa-template-table" caption="Dossiers" [data]="rows" [columns]="columns" [trackBy]="trackBy" [stale]="stale()">
      <ng-template lcCell="status" let-row>
        <div class="qa-block"><lc-status-badge kind="success">{{ row.status }}</lc-status-badge><p class="qa-note">Note de la ligne {{ row.name }}</p></div>
      </ng-template>
    </lc-table>`,
})
class ReloadingTemplateComponent {
  protected readonly stale = signal(true);
  protected readonly rows = ROWS;
  protected readonly columns = COLUMNS;
  protected readonly trackBy = (row: Row) => row.id;
}

const meta: Meta = {
  title: 'QA/Motion/Reloading',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [ReloadingDemoComponent, ReloadingAllComponent, ReloadingTemplateComponent] })],
};
export default meta;

export const Reflet: StoryObj = { render: () => ({ template: '<lc-qa-reloading />' }) };
export const Tous: StoryObj = { render: () => ({ template: '<lc-qa-reloading-all />' }) };
export const Modele: StoryObj = { render: () => ({ template: '<lc-qa-reloading-template />' }) };
