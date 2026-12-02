// Tests d'acceptation J1f-1, CA-5 (O5) : contrat de colonne commun, comportement. Le volet de types (`LcColumnBase`, `@ts-expect-error`
// sur `key` et `label`) est dans `tools/qa/restructure.static.test.mjs` : un `@ts-expect-error` ici casserait la compilation de tout Vitest avant T2.
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcDataTableComponent } from './data-table/data-table.component';
import { LcTableComponent } from './table/table.component';

interface Row { id: number; name: string; state: string }
const ROWS: readonly Row[] = [{ id: 1, name: 'Bravo', state: 'Close' }, { id: 2, name: 'Alpha', state: 'Nouvelle' }];

/** Un même tableau de colonnes, nommé `id` et `header` ; `as never` : le type de `LcDataColumn` change à T2, ce spec doit compiler avant. */
const COLUMNS = [
  { id: 'name', header: 'Objet', sortable: true, value: (row: Row) => row.name },
  { id: 'state', header: 'État', value: (row: Row) => row.state },
];

@Component({
  imports: [LcTableComponent, LcDataTableComponent],
  template: `
    <lc-table caption="Simple" [data]="rows" [columns]="columns" [trackBy]="trackBy" />
    <lc-data-table caption="Riche" [source]="rows" [columns]="columns" [trackBy]="trackBy" [(query)]="query" />
  `,
})
class SharedColumnsHostComponent {
  readonly rows = ROWS;
  readonly columns = COLUMNS as never;
  readonly trackBy = (row: Row) => row.id;
  readonly query = signal<{ filters: Record<string, never>; sort: { columnId: string; direction: 'asc' | 'desc' } | null }>({ filters: {}, sort: null });
}

@Component({
  imports: [LcDataTableComponent],
  template: `<lc-data-table caption="Sans value" [source]="rows" [columns]="columns" [trackBy]="trackBy" />`,
})
class NoValueHostComponent {
  readonly rows = [{ id: 1, name: 'Bravo' }, { id: 2, name: 'Alpha' }];
  readonly columns = [{ id: 'name', header: 'Objet' }] as never;
  readonly trackBy = (row: { id: number }) => row.id;
}

const headers = (root: HTMLElement, selector: string) => Array.from(root.querySelectorAll(`${selector} thead th`)).map((th) => th.textContent?.trim());

describe('CA-5 [J1f-1] contrat de colonne commun', () => {
  it('CA-5 [J1f-1] le même tableau de colonnes (`id`, `header`, `value`) s\'affiche dans lc-table et dans lc-data-table', async () => {
    const fixture = TestBed.createComponent(SharedColumnsHostComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(headers(root, 'lc-table')).toEqual(expect.arrayContaining(['Objet', 'État']));
    expect(headers(root, 'lc-data-table')).toEqual(expect.arrayContaining(['Objet', 'État']));
    expect(root.querySelector('lc-data-table tbody')!.textContent).toContain('Bravo');
  });

  it('CA-5 [J1f-1] une colonne de lc-data-table sans `value` affiche `row[id]`', async () => {
    const fixture = TestBed.createComponent(NoValueHostComponent);
    await fixture.whenStable();
    const cells = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr td')).map((td) => td.textContent?.trim());
    expect(cells).toEqual(expect.arrayContaining(['Bravo', 'Alpha']));
  });

  it('CA-5 [J1f-1] le tri de lc-data-table garde `columnId` (l\'identifiant de la colonne)', async () => {
    const fixture = TestBed.createComponent(SharedColumnsHostComponent);
    await fixture.whenStable();
    const sort = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('lc-data-table .lc-data-table__sort')!;
    sort.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.query().sort).toEqual({ columnId: 'name', direction: 'asc' });
  });
});
