import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LC_MOTION_MAX_ROWS } from '@lionelcointot/ui-angular';
import { LcTableComponent } from './table.component';
import { LcSort, LcTableColumn, LcTableGrouping } from './table-model';

interface Row { id: number; name: string; group: string }

const make = (count: number, group = (index: number) => `G${index % 2}`): readonly Row[] =>
  Array.from({ length: count }, (_, index) => ({ id: index, name: `L${index}`, group: group(index) }));

@Component({
  imports: [LcTableComponent],
  template: `<lc-table caption="Lignes" [data]="data()" [columns]="columns" [trackBy]="trackBy" [groupBy]="grouping()" [(sort)]="sort" />`,
})
class HostComponent {
  readonly data = signal<readonly Row[] | undefined>(make(40));
  readonly columns: readonly LcTableColumn<Row>[] = [{ id: 'name', header: 'Nom', value: (row) => row.name, sortable: true }];
  readonly trackBy = (row: Row) => row.id;
  readonly sort = signal<LcSort | null>(null);
  readonly grouping = signal<LcTableGrouping<Row> | undefined>(undefined);
}

describe('LcTableComponent : mouvement des lignes', () => {
  // jsdom n'a pas `getAnimations` : le poser garde la classe d'entrée, comme une animation en cours.
  beforeEach(() => Object.defineProperty(Element.prototype, 'getAnimations', { configurable: true, value: () => [{}] }));
  afterEach(() => delete (Element.prototype as { getAnimations?: unknown }).getAnimations);

  async function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const rows = () => [...element.querySelectorAll<HTMLElement>('tbody tr')];
    const ranks = () => rows().map((row) => row.style.getPropertyValue('--lc-reveal-rank'));
    return { fixture, host: fixture.componentInstance, element, rows, ranks };
  }

  it('le plafond partagé vaut 30', () => expect(LC_MOTION_MAX_ROWS).toBe(30));

  it('à l\'arrivée, seules les 30 premières lignes entrent (rangs 0 à 29)', async () => {
    const { ranks } = await setup();
    expect(ranks().slice(0, 31)).toEqual([...Array.from({ length: 30 }, (_, index) => String(index)), '']);
  });

  it('après le squelette aussi : les données qui arrivent entrent en cascade', async () => {
    const { host, fixture, ranks } = await setup();
    host.data.set(undefined);
    await fixture.whenStable();
    host.data.set(make(3));
    await fixture.whenStable();
    expect(ranks()).toEqual(['0', '1', '2']);
  });

  it('un tri ne rejoue aucune cascade : les lignes gardent leur élément et aucune ne sort', async () => {
    const { host, fixture, rows, ranks } = await setup();
    const before = rows();
    host.sort.set({ columnId: 'name', direction: 'desc' });
    await fixture.whenStable();
    expect(rows().every((row) => before.includes(row))).toBe(true);
    expect(rows().some((row) => row.classList.contains('lc-leave'))).toBe(false);
    expect(ranks().filter(Boolean).length).toBe(30); // rangs de l'arrivée, inchangés
  });

  it('ouvrir un groupe : ses lignes entrent à partir du rang 0 (30 au plus) ; le refermer les retire', async () => {
    const { host, fixture, element, rows, ranks } = await setup();
    host.data.set(make(70, () => 'G'));
    host.grouping.set({ key: (row) => row.group, label: (key) => key });
    await fixture.whenStable();
    expect(rows()).toHaveLength(1);
    element.querySelector<HTMLElement>('.lc-table__toggle')!.click();
    await fixture.whenStable();
    expect(rows()).toHaveLength(71);
    expect(ranks().slice(1, 32)).toEqual([...Array.from({ length: 30 }, (_, index) => String(index)), '']);
    element.querySelector<HTMLElement>('.lc-table__toggle')!.click();
    await fixture.whenStable();
    expect(rows()).toHaveLength(1);
  });

  it('une ligne sortante (lc-leave) est inerte et cachée ; un tri la retire aussitôt', async () => {
    const { host, fixture, element, rows } = await setup();
    const ghost = rows()[0].cloneNode(true) as HTMLElement;
    rows()[0].after(ghost);
    ghost.classList.add('lc-leave');
    await Promise.resolve();
    expect(ghost.hasAttribute('inert')).toBe(true);
    expect(ghost.getAttribute('aria-hidden')).toBe('true');
    element.querySelector<HTMLElement>('th button')!.click();
    await fixture.whenStable();
    expect(ghost.isConnected).toBe(false);
    expect(host.sort()).not.toBeNull();
  });
});
