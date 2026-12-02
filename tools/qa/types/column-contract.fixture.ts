// Compilé par `column-contract.types.test.mjs` (CA-5 de J1f-1) ; chaque `@ts-expect-error` doit rester utile.
import type { LcColumnBase, LcDataColumn, LcTableColumn } from '../../../packages/angular/data/src/public-api';

interface Row { name: string }
const shared = [{ id: 'name', header: 'Objet', value: (row: Row) => row.name, format: 'text', align: 'start', sortable: true, width: '8rem' }] as const;

export const forBase: readonly LcColumnBase<Row>[] = shared;
export const forTable: readonly LcTableColumn<Row>[] = shared;
export const forData: readonly LcDataColumn<Row>[] = shared;
export const withoutValue: LcDataColumn<Row> = { id: 'name', header: 'Objet' };

// @ts-expect-error `key` n'existe plus sur une colonne de lc-data-table
export const withKey: LcDataColumn<Row> = { id: 'name', header: 'Objet', key: 'name' };
// @ts-expect-error `label` n'existe plus sur une colonne de lc-data-table
export const withLabel: LcDataColumn<Row> = { id: 'name', header: 'Objet', label: 'Objet' };
// @ts-expect-error `id` et `header` sont obligatoires
export const oldShape: LcDataColumn<Row> = { key: 'name', label: 'Objet' };
// @ts-expect-error `value` reste obligatoire pour lc-table
export const tableWithoutValue: LcTableColumn<Row> = { id: 'name', header: 'Objet' };
