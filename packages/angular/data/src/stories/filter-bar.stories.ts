import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fixedExample } from '@lc/storybook';
import { LcDataColumn, LcDataTableComponent, LcFilterBarComponent, LcTableQuery, filterRows } from '@lionelcointot/ui-angular/data';

/* Demo data: orders of a small shop. */
interface Order { id: number; product: string; city: string; status: string; date: string }

const CITIES = ['Annecy', 'Brest', 'Caen', 'Dijon', 'Évry', 'Fréjus', 'Gap', 'Hyères', 'Istres', 'Jarnac', 'Lens', 'Metz', 'Nancy', 'Orléans'];
const PRODUCTS = ['Lampe de bureau', 'Chaise pliante', 'Vase en grès', 'Étagère murale'];
const STATUSES = ['À préparer', 'Expédiée', 'Livrée'];

const ORDERS: readonly Order[] = Array.from({ length: 24 }, (_, i) => ({
  id: 3000 + i, product: PRODUCTS[i % 4], city: CITIES[i % CITIES.length], status: STATUSES[i % 3], date: `2026-11-${String(i + 1).padStart(2, '0')}`,
}));

const COLUMNS: readonly LcDataColumn<Order>[] = [
  { id: 'product', header: 'Produit', value: (order) => order.product, filter: { type: 'text', label: 'Nom du produit' } },
  { id: 'status', header: 'État', value: (order) => order.status, filter: { type: 'multi', order: STATUSES } },
  { id: 'city', header: 'Ville', value: (order) => order.city, filter: { type: 'multi' } },
  { id: 'date', header: 'Commandée le', chipLabel: 'Commandée', value: (order) => order.date, filter: { type: 'dateRange' } },
];

const UNFILTERED: readonly LcDataColumn<Order>[] = COLUMNS.map((column) => ({ id: column.id, header: column.header, value: column.value }));

const query = (filters: LcTableQuery['filters'] = {}): LcTableQuery => ({ filters, sort: null });

/** Tiles filtered by the bar: no table on the page. */
@Component({
  selector: 'lc-order-tiles-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LcFilterBarComponent],
  styles: `
    :host { display: grid; gap: var(--lc-sys-space-4); }
    ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr)); gap: var(--lc-sys-space-2); margin: 0; padding: 0; list-style: none; }
    li { display: grid; gap: var(--lc-sys-space-1); padding: var(--lc-sys-space-default); border: var(--lc-sys-border-width-thin) solid var(--lc-sys-color-border);
      border-radius: var(--lc-sys-radius-md); background: var(--lc-sys-color-surface-raised); }
    span { color: var(--lc-sys-color-on-surface-muted); font-size: var(--lc-sys-font-size-sm); }
  `,
  template: `
    <lc-filter-bar [source]="orders" [columns]="columns" [(query)]="query" />
    <ul>
      @for (order of shown(); track order.id) {
        <li><b>{{ order.product }}</b><span>{{ order.city }} · {{ order.status }}</span></li>
      }
    </ul>`,
})
class OrderTilesDemoComponent {
  protected readonly orders = ORDERS;
  protected readonly columns = COLUMNS;
  protected readonly query = signal<LcTableQuery>({ filters: { status: ['À préparer', 'Expédiée'] }, sort: null });
  protected readonly shown = computed(() => filterRows(this.orders, this.columns, this.query().filters));
}

/**
 * Filters without a table, above any content (cards, tiles, chart): one button per column that has a `filter`, opening the same menu as the
 * funnel of `lc-data-table`, then the chips, "Tout effacer" and the number of results. Under 768 px: a "Filtres (N)" button and the same sheet.
 * Import: `import { LcFilterBarComponent } from '@lionelcointot/ui-angular/data';`
 */
const meta: Meta<LcFilterBarComponent<Order>> = {
  title: 'Data/Filter bar',
  component: LcFilterBarComponent,
  decorators: [moduleMetadata({ imports: [LcDataTableComponent, OrderTilesDemoComponent] })],
  argTypes: { source: { control: false }, columns: { control: false }, query: { control: false }, queryChange: { action: 'queryChange' } },
};
export default meta;
type Story = StoryObj<LcFilterBarComponent<Order>>;

const bar = `<lc-filter-bar [source]="source" [columns]="columns" [(query)]="query" />`;
const alone = (columns: readonly LcDataColumn<Order>[], initial: LcTableQuery) => ({ source: ORDERS, columns, query: signal(initial) });

export const Playground: Story = {
  render: (args) => ({
    props: { ...args, ...alone(COLUMNS, query()) },
    template: `<lc-filter-bar [source]="source" [columns]="columns" [(query)]="query" (queryChange)="queryChange($event)" />`,
  }),
};

/** Two active filters: marked buttons, chips, "Tout effacer" and the count. */
export const Active: Story = {
  parameters: fixedExample,
  render: () => ({ props: alone(COLUMNS, query({ status: ['À préparer'], city: ['Brest', 'Caen', 'Dijon'] })), template: bar }),
};

/** The same `query` signal drives the bar and a table: a choice made on one side shows on the other. */
export const LinkedToTable: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { ...alone(COLUMNS, query({ status: ['Expédiée'] })), trackBy: (order: Order) => order.id },
    template: `
      ${bar}
      <br />
      <lc-data-table caption="Commandes" [source]="source" [columns]="columns" [trackBy]="trackBy" [(query)]="query" />`,
  }),
};

/** Above content that is not a table: the page filters its tiles with `filterRows`. */
export const AboveTiles: Story = {
  parameters: fixedExample,
  render: () => ({ template: `<lc-order-tiles-demo />` }),
};

/** To view under 768 px: "Filtres (4)" button, one scrolling row of chips and the sheet. */
export const Phone: Story = {
  parameters: fixedExample,
  globals: { viewport: { value: 'mobile1' } },
  render: () => ({ props: alone(COLUMNS, query({ product: 'a', status: ['À préparer', 'Expédiée'], city: ['Brest'], date: { from: '2026-11-01' } })), template: bar }),
};

/** No column has a `filter`: only the count is left. */
export const NoFilter: Story = {
  parameters: fixedExample,
  render: () => ({ props: alone(UNFILTERED, query()), template: bar }),
};

/** Fourteen cities chosen: the menu gets a search field, the chip shortens the list. */
export const ManyValues: Story = {
  parameters: fixedExample,
  render: () => ({ props: alone(COLUMNS, query({ city: CITIES })), template: bar }),
};

/** Dark theme (the toolbar switches every story). */
export const Dark: Story = {
  parameters: fixedExample,
  globals: { theme: 'dark' },
  render: () => ({ props: alone(COLUMNS, query({ status: ['Livrée'] })), template: bar }),
};
