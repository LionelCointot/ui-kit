import type { LcValueFormat } from '@lionelcointot/ui-angular';
import { LcTableColumn } from './table-model';
import { DestroyRef } from '@angular/core';
import { LC_MOTION_MAX_ROWS } from '@lionelcointot/ui-angular';
import { ariaSort, cellClass, cellText, guardLeavingRows, sortDirection, sortIcon } from './table-shared';

const column: LcTableColumn<{ amount: number }> = {
  id: 'amount',
  header: 'Montant',
  value: (row) => row.amount,
  format: 'money',
  sortable: true,
};
const rows = [{ amount: 300 }];

describe('aides communes aux tableaux', () => {
  it('cellClass : alignement et colonne collée', () => {
    expect(cellClass(column)).toBe('lc-table__cell lc-table__cell--end');
    expect(cellClass({ ...column, format: 'text', sticky: 'start' })).toBe(
      'lc-table__cell lc-table__cell--start lc-table__cell--sticky-start',
    );
  });

  it('sortDirection : direction de la colonne triée seulement', () => {
    expect(sortDirection({ columnId: 'amount', direction: 'desc' }, 'amount')).toBe('desc');
    expect(sortDirection({ columnId: 'amount', direction: 'desc' }, 'other')).toBeNull();
    expect(sortDirection(null, 'amount')).toBeNull();
  });

  it('ariaSort : seulement pour la colonne triée', () => {
    expect(ariaSort(null)).toBeNull();
    expect(ariaSort('asc')).toBe('ascending');
    expect(ariaSort('desc')).toBe('descending');
  });

  it('sortIcon : une icône pour « sans tri », une flèche pour trié (le CSS la tourne en décroissant)', () => {
    expect([sortIcon(null), sortIcon('asc'), sortIcon('desc')]).toEqual([
      'arrow-up-down',
      'arrow-up',
      'arrow-up',
    ]);
  });

  it('cellText : formate la valeur de la colonne, vide sans accesseur', () => {
    const seen: unknown[] = [];
    const formatter = {
      format: (value: unknown, format?: LcValueFormat) => (
        seen.push(value),
        `${String(format)}:${value}`
      ),
    };
    expect(cellText(formatter, column, rows[0])).toBe('money:300');
    cellText(formatter, {}, rows[0]);
    expect(seen.at(-1)).toBeUndefined();
  });
});

describe('guardLeavingRows', () => {
  const setup = (rowCount: number) => {
    const body = document.createElement('tbody');
    const rows = Array.from({ length: rowCount }, (_, index) => {
      const row = document.createElement('tr');
      row.id = `r${index}`;
      row.tabIndex = 0;
      return row;
    });
    body.append(...rows);
    document.body.append(body);
    const parent = document.createElement('button');
    document.body.append(parent);
    guardLeavingRows(body, { onDestroy: () => () => undefined } as unknown as DestroyRef, () => parent);
    return { body, rows, parent };
  };
  const leave = async (rows: HTMLElement[]) => {
    rows.forEach((row) => row.classList.add('lc-leave'));
    await Promise.resolve();
  };
  afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  });

  it('rend la ligne sortante inerte, cachée et hors de la tabulation', async () => {
    const { rows } = setup(3);
    await leave([rows[1]]);
    expect([rows[1].hasAttribute('inert'), rows[1].getAttribute('aria-hidden'), rows[1].tabIndex]).toEqual([true, 'true', -1]);
    expect(rows[0].hasAttribute('inert')).toBe(false);
  });

  it('au-delà de 30 lignes sortantes d\'un même lot, les suivantes (ordre du DOM) sont retirées aussitôt', async () => {
    const { body, rows } = setup(LC_MOTION_MAX_ROWS + 5);
    await leave([...rows].reverse());
    expect(body.children).toHaveLength(LC_MOTION_MAX_ROWS);
    expect(body.lastElementChild).toBe(rows[LC_MOTION_MAX_ROWS - 1]);
  });

  it('sous mouvement réduit, toute ligne sortante est retirée aussitôt', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { body, rows } = setup(3);
    await leave([rows[0], rows[2]]);
    expect([...body.children]).toEqual([rows[1]]);
  });

  it('les lignes ajoutées ensuite sont observées aussi', async () => {
    const { body } = setup(1);
    const added = document.createElement('tr');
    body.append(added);
    await Promise.resolve();
    await leave([added]);
    expect(added.hasAttribute('inert')).toBe(true);
  });

  it('une ligne sortante qui avait le focus le passe à la ligne parente', async () => {
    const { rows, parent } = setup(2);
    rows[1].focus();
    await leave([rows[1]]);
    expect(document.activeElement).toBe(parent);
  });
});
