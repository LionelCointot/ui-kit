import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcGridComponent } from '@lionelcointot/ui-angular/layout';
import { LcKpiCardComponent, LcTableComponent, type LcTableColumn } from '@lionelcointot/ui-angular/data';
import { LcLineChartComponent, type LcCartesianData } from '@lionelcointot/ui-angular/charts';

interface Row { id: string; name: string; amount: number; status: string }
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

/** Prototype du reflet de rechargement (2026-12-reflet-rechargement T1) : « Recharger » passe `stale` à vrai pendant 3 s sur une rangée de cartes, un tableau et un graphique. */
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

const meta: Meta = {
  title: 'QA/Motion/Reloading',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [ReloadingDemoComponent] })],
};
export default meta;

export const Reflet: StoryObj = { render: () => ({ template: '<lc-qa-reloading />' }) };
