import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fixedExample } from '@lc/storybook';
import { LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';
import { LcCardActionDirective, LcCardSummaryDirective, LcCardTitleDirective, LcCellDirective, LcTableComponent, type LcTableColumn } from '@lionelcointot/ui-angular/data';
import { LcFormFieldComponent, LcInputDirective } from '@lionelcointot/ui-angular/forms';

interface Line { id: string; title: string; summary: string; name: string; quantity: string; note: string; error?: string }

const lines: Line[] = [
  { id: 'l1', title: 'Ligne 1', summary: 'Alpha, 2 unités', name: 'Alpha', quantity: '2', note: 'À livrer lundi' },
  { id: 'l2', title: 'Ligne 2', summary: 'Bravo, 0 unité', name: 'Bravo', quantity: '0', note: '', error: 'La quantité doit être supérieure à zéro.' },
  { id: 'l3', title: 'Ligne 3', summary: 'Charlie, 5 unités', name: 'Charlie', quantity: '5', note: 'Fragile' },
  { id: 'l4', title: 'Ligne 4', summary: 'Delta, 1 unité', name: 'Delta', quantity: '1', note: '' },
];

const columns: LcTableColumn<Line>[] = [
  { id: 'name', header: 'Nom', width: '10rem', value: (row) => row.name },
  { id: 'quantity', header: 'Quantité', width: '6rem', value: (row) => row.quantity },
  { id: 'note', header: 'Note', width: '12rem', value: (row) => row.note },
  { id: 'remove', header: 'Retirer', value: () => '' },
];

/**
 * Data-entry table whose rows become collapsible cards on a narrow container (below 50rem), with the kit's card animation; wider, it is the usual table.
 * The table states the rule for its cells: every control sits in an `lc-form-field`, whose label titles the field in cards and stays the control's accessible name (visually hidden) in the table.
 *
 * Import: `import { LcTableComponent, LcCellDirective, LcCardTitleDirective, LcCardSummaryDirective, LcCardActionDirective } from '@lionelcointot/ui-angular/data';`
 */
const meta: Meta<LcTableComponent<Line>> = {
  title: 'Data/Table/Collapsible cards',
  component: LcTableComponent,
  decorators: [moduleMetadata({ imports: [LcTableComponent, LcCellDirective, LcCardTitleDirective, LcCardSummaryDirective, LcCardActionDirective, LcFormFieldComponent, LcInputDirective, LcButtonComponent, LcIconComponent] })],
  argTypes: { data: { control: false }, columns: { control: false }, trackBy: { control: false }, groupBy: { control: false }, footer: { control: false }, sort: { control: false } },
};
export default meta;
type Story = StoryObj<LcTableComponent<Line>>;

/**
 * Four lines in a 24rem container (drag its lower-right corner past 50rem to get the table). Line 3 starts collapsed and shows its summary; line 2 has a field in error, so its card is outlined and
 * its toggle is named "Ligne 2, à corriger". `[(collapsedRows)]` holds the collapsed keys, "Tout replier / Tout déplier" writes them, and the icon-only button (`lcCardAction`) removes its line.
 */
export const CollapsibleCards: Story = {
  parameters: fixedExample,
  render: () => ({
    props: {
      rows: lines, columns, trackBy: (row: Line) => row.id, collapsed: new Set<unknown>(['l3']),
      without: (rows: readonly Line[], id: string) => rows.filter((row) => row.id !== id),
    },
    template: `<div style="inline-size: 24rem; max-inline-size: 100%; padding: var(--lc-sys-space-2); resize: horizontal; overflow: auto">
      <lc-table cards caption="Lignes de saisie" [data]="rows" [columns]="columns" [trackBy]="trackBy" [(collapsedRows)]="collapsed">
        <ng-template lcCardTitle let-row>{{ row.title }}</ng-template>
        <ng-template lcCardSummary let-row>{{ row.summary }}</ng-template>
        <ng-template lcCell="name" let-row>
          <lc-form-field label="Nom"><input lcInput [value]="row.name" /></lc-form-field>
        </ng-template>
        <ng-template lcCell="quantity" let-row>
          <lc-form-field label="Quantité" [errors]="row.error ? [row.error] : []"><input lcInput inputmode="numeric" [value]="row.quantity" /></lc-form-field>
        </ng-template>
        <ng-template lcCell="note" let-row>
          <lc-form-field label="Note"><input lcInput [value]="row.note" /></lc-form-field>
        </ng-template>
        <ng-template lcCell="remove" lcCardAction let-row>
          <button lcButton iconOnly size="small" fillMode="flat" themeColor="neutral" type="button" [attr.aria-label]="'Retirer ' + row.title" (click)="rows = without(rows, row.id)"><lc-icon name="trash-2" /></button>
        </ng-template>
      </lc-table>
    </div>`,
  }),
};
