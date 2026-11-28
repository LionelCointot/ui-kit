import { Component, input, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcTableComponent, type LcTableColumn, type LcTableGrouping } from '@lionelcointot/ui-angular/data';

interface Row { id: string; group: string; name: string; n: number }
const make = (group: string, count: number): Row[] => Array.from({ length: count }, (_, i) => ({ id: `${group}-${i + 1}`, group, name: `${group} ${i + 1}`, n: (i * 7) % 11 }));
/** Groupes repliés au départ : Alpha (8 lignes), Beta (40, au-delà du plafond de 30 lignes animées), Gamma (6, derrière Beta). */
const GROUPED: readonly Row[] = [...make('Alpha', 8), ...make('Beta', 40), ...make('Gamma', 6)];
const FLAT: readonly Row[] = make('Ligne', 50);
const COLUMNS: readonly LcTableColumn<Row>[] = [
  { id: 'name', header: 'Nom', value: (row) => row.name, sortable: true },
  { id: 'n', header: 'Valeur', value: (row) => row.n, format: 'integer', sortable: true },
];
const GROUPING: LcTableGrouping<Row> = { key: (row) => row.group, label: (key) => key, initiallyExpanded: false };

/** Preuve Chromium de 2026-12-mouvement-complements CA-2 et CA-5 (`lc-table`) : `grouped` = trois groupes repliés (8, 40 et 6 lignes), `flat` = 50 lignes sans groupe.
 *  `#qa-reload` fait revenir les données par un squelette (`undefined` puis les lignes 150 ms plus tard). Le bouton est hors flux pour ne pas déplacer le tableau. */
@Component({
  selector: 'lc-qa-motion-table-groups',
  imports: [LcTableComponent],
  template: `
    <button id="qa-reload" type="button" style="position: fixed; inset-block-start: 0; inset-inline-end: 0" (click)="reload()">Recharger</button>
    <lc-table caption="Lignes" [data]="data()" [columns]="columns" [trackBy]="trackBy" [groupBy]="mode() === 'grouped' ? grouping : undefined" />`,
})
class MotionTableGroupsComponent {
  readonly mode = input<'grouped' | 'flat'>('grouped');
  protected readonly data = signal<readonly Row[] | undefined>(undefined);
  protected readonly columns = COLUMNS;
  protected readonly grouping = GROUPING;
  protected readonly trackBy = (row: Row) => row.id;
  constructor() { queueMicrotask(() => this.data.set(this.mode() === 'grouped' ? GROUPED : FLAT)); }
  protected reload(): void {
    const rows = this.mode() === 'grouped' ? GROUPED : FLAT;
    this.data.set(undefined);
    setTimeout(() => this.data.set(rows), 150);
  }
}

const meta: Meta = {
  title: 'QA/Motion/Table',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [MotionTableGroupsComponent] })],
};
export default meta;

export const Grouped: StoryObj = { render: () => ({ template: '<lc-qa-motion-table-groups mode="grouped" />' }) };
export const Flat: StoryObj = { render: () => ({ template: '<lc-qa-motion-table-groups mode="flat" />' }) };
