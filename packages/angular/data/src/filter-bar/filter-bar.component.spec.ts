import { LiveAnnouncer } from '@angular/cdk/a11y';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, Injectable, inject, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { LcDataTableComponent } from '../data-table/data-table.component';
import { LcDataColumn, LcDataSource, LcDistinctValue, LcFilterCount, LcTableQuery, lcLocalSource } from '../data-table/data-table-model';
import { LcFilterBarComponent } from './filter-bar.component';

interface Product { id: number; name: string; category: string; stock: string }

const PRODUCTS: readonly Product[] = [
  { id: 1, name: 'Lampe', category: 'Bureau', stock: 'oui' },
  { id: 2, name: 'Chaise', category: 'Bureau', stock: 'non' },
  { id: 3, name: 'Vase', category: 'Salon', stock: 'oui' },
];

const COLUMNS: readonly LcDataColumn<Product>[] = [
  { id: 'name', header: 'Produit', sortable: true, value: (row) => row.name },
  { id: 'category', header: 'Catégorie', value: (row) => row.category, filter: { type: 'multi' } },
  { id: 'stock', header: 'En stock', value: (row) => row.stock, filter: { type: 'multi' } },
];

@Component({
  imports: [LcFilterBarComponent, LcDataTableComponent],
  template: `
    <lc-filter-bar [source]="source()" [columns]="columns()" [(query)]="query" />
    @if (withTable()) {
      <lc-data-table caption="Produits" chips="always" [source]="source()" [columns]="columns()" [trackBy]="trackBy" [(query)]="query" />
    }
  `,
})
class HostComponent {
  readonly source = signal<LcDataSource<Product> | readonly Product[]>(PRODUCTS);
  readonly columns = signal(COLUMNS);
  readonly query = signal<LcTableQuery>({ filters: {}, sort: null });
  readonly withTable = signal(false);
  readonly trackBy = (row: Product) => row.id;
}

/** Service de page : garde les choix, et un compte venu d'ailleurs. */
@Injectable()
class OrderFilters {
  readonly query = signal<LcTableQuery>({ filters: {}, sort: null });
  readonly count = signal<LcFilterCount | null | undefined>(undefined);
  readonly emitted: LcTableQuery[] = [];
  choose(query: LcTableQuery): void {
    this.emitted.push(query);
    this.query.set(query);
  }
}

@Component({
  imports: [LcFilterBarComponent],
  providers: [OrderFilters],
  template: `<lc-filter-bar [source]="source" [columns]="columns" [query]="filters.query()" (queryChange)="filters.choose($event)" [count]="filters.count()" />`,
})
class ServiceHostComponent {
  readonly filters = inject(OrderFilters);
  readonly columns = COLUMNS;
  readonly local = lcLocalSource(PRODUCTS, COLUMNS);
  readonly source = { rows: vi.fn((query: LcTableQuery) => this.local.rows(query)), distinct: (key: string, query: LcTableQuery) => this.local.distinct(key, query) };
}

describe('LcFilterBarComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let el: HTMLElement;

  async function setup(options: {
    narrow?: boolean; withTable?: boolean; query?: LcTableQuery; columns?: readonly LcDataColumn<Product>[]; source?: LcDataSource<Product>;
  } = {}) {
    TestBed.configureTestingModule({
      providers: [
        { provide: LiveAnnouncer, useValue: { announce: vi.fn().mockResolvedValue(undefined) } },
        { provide: BreakpointObserver, useValue: { observe: () => of({ matches: !!options.narrow, breakpoints: {} }) } },
      ],
    });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    if (options.withTable) host.withTable.set(true);
    if (options.query) host.query.set(options.query);
    if (options.columns) host.columns.set(options.columns);
    if (options.source) host.source.set(options.source);
    el = fixture.nativeElement as HTMLElement;
    document.body.append(el);
    await stable();
  }

  const stable = async () => {
    await fixture.whenStable();
    await fixture.whenStable();
  };
  const click = async (node: Element) => {
    (node as HTMLElement).click();
    await stable();
  };
  const bar = () => el.querySelector<HTMLElement>('lc-filter-bar')!;
  const fields = () => [...bar().querySelectorAll<HTMLButtonElement>('.lc-data-table__field')];
  const menu = () => document.querySelector<HTMLElement>('.lc-data-table__menu');
  const count = () => bar().querySelector('.lc-data-table__count')!.textContent!.replace(/\s+/g, ' ').trim();
  const clearAll = () => [...bar().querySelectorAll<HTMLButtonElement>('.lc-data-table__chips button')].find((b) => b.textContent!.includes('Tout effacer'))!;
  const check = async (root: ParentNode, label: string) => {
    const option = [...root.querySelectorAll('.lc-column-filter__option')].find((o) => o.querySelector('.lc-column-filter__label')!.textContent!.trim() === label)!;
    await click(option.querySelector('input')!);
  };

  afterEach(() => {
    fixture?.destroy();
    el.remove();
    document.querySelectorAll('.cdk-overlay-container').forEach((node) => node.remove());
  });

  it('CA-1 : aucun tableau, un bouton par champ filtrable', async () => {
    await setup();
    expect(bar().querySelector('table')).toBeNull();
    expect(fields().map((field) => field.textContent!.trim())).toEqual(['Catégorie', 'En stock']);
    expect(fields()[0].getAttribute('aria-label')).toBe('Filtrer : Catégorie');
    expect(count()).toBe('3 résultats');
  });

  it('CA-2 : le bouton ouvre le menu, « Appliquer » écrit la requête ; Échap ferme et rend le focus', async () => {
    await setup();
    await click(fields()[0]);
    expect(fields()[0].getAttribute('aria-expanded')).toBe('true');
    await check(menu()!, 'Bureau');
    await click(menu()!.querySelectorAll('.lc-data-table__menu-foot button')[1]);
    expect(host.query().filters).toEqual({ category: ['Bureau'] });
    expect(fields()[0].classList).toContain('lc-data-table__field--on');
    expect(fields()[0].getAttribute('aria-label')).toBe('Modifier le filtre Catégorie : Bureau');
    expect(bar().querySelector('.lc-data-table__chip')!.textContent).toContain('Bureau');
    expect(count()).toBe('2 résultats sur 3');

    await click(fields()[1]);
    menu()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await stable();
    expect(document.activeElement).toBe(fields()[1]);
    expect(fields()[1].getAttribute('aria-expanded')).toBe('false');
  });

  it('CA-3 : « Tout effacer » garde le tri et rend le focus au premier bouton', async () => {
    const sort = { columnId: 'name', direction: 'desc' } as const;
    await setup({ query: { filters: { category: ['Bureau'], stock: ['oui'] }, sort } });
    await click(clearAll());
    expect(host.query()).toEqual({ filters: {}, sort });
    expect(document.activeElement).toBe(fields()[0]);
  });

  it('CA-3 : la dernière pastille retirée rend le focus au bouton de son champ', async () => {
    await setup({ query: { filters: { stock: ['oui'] }, sort: null } });
    await click(bar().querySelector('.lc-data-table__chip-remove')!);
    expect(host.query().filters).toEqual({});
    expect(document.activeElement).toBe(fields()[1]);
  });

  it('CA-4 : sur téléphone, « Filtres (n) » et la feuille du tableau, sans boutons par champ ni tri', async () => {
    await setup({ narrow: true, query: { filters: { stock: ['oui'] }, sort: null } });
    expect(fields()).toHaveLength(0);
    expect(bar().querySelector('select')).toBeNull();
    const button = bar().querySelector<HTMLButtonElement>('.lc-data-table__tools button')!;
    expect(button.textContent!.trim()).toBe('Filtres (1)');
    await click(button);
    await click(bar().querySelector('.lc-data-table__section-toggle')!);
    await check(bar().querySelector('.lc-data-table__section')!, 'Salon');
    await click(bar().querySelector('.lc-data-table__panel-apply')!);
    expect(host.query().filters).toEqual({ stock: ['oui'], category: ['Salon'] });
  });

  it('CA-5 : barre et tableau sur le même signal', async () => {
    await setup({ withTable: true });
    const table = () => el.querySelectorAll('lc-data-table')[1];
    const rows = () => table().querySelectorAll('tbody tr:not(.lc-data-table__state)').length;
    await click(fields()[0]);
    await check(menu()!, 'Salon');
    await click(menu()!.querySelectorAll('.lc-data-table__menu-foot button')[1]);
    expect(rows()).toBe(1);
    await click(table().querySelector('.lc-data-table__chip-remove')!);
    expect(bar().querySelector('.lc-data-table__chip')).toBeNull();
    expect(count()).toBe('3 résultats');
  });

  it('CA-6 : sans champ filtrable, seul le compte reste', async () => {
    await setup({ columns: COLUMNS.map(({ filter, ...column }) => column) });
    expect(bar().querySelectorAll('.lc-data-table__field, .lc-data-table__tools button, .lc-data-table__chips button')).toHaveLength(0);
    expect(bar().querySelector('.lc-data-table__no-filter')).toBeNull();
    expect(count()).toBe('3 résultats');
  });

  it('CA-7 : source en erreur : alerte avec « Réessayer »', async () => {
    const failing = { rows: vi.fn(() => throwError(() => new Error('x'))), distinct: () => of([]) };
    await setup({ source: failing });
    const retry = [...bar().querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent!.includes('Réessayer'))!;
    await click(retry);
    expect(failing.rows).toHaveBeenCalledTimes(2);
  });

  it('CA-9 : les textes de la barre ne parlent ni de tableau ni de lignes, ceux du tableau ne changent pas', async () => {
    await setup({ withTable: true });
    await click(fields()[0]);
    expect(menu()!.querySelector('.lc-data-table__menu-head p')!.textContent).toBe('Valeurs disponibles, selon les autres filtres.');
    menu()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await stable();
    await click(el.querySelector('.lc-data-table__funnel')!);
    expect([...document.querySelectorAll('.lc-data-table__menu-head p')].map((p) => p.textContent)).toContain('Valeurs présentes dans le tableau, selon les autres filtres.');
  });

  it.each([
    ['valeurs vides', () => of([]), 'Les autres filtres actifs ne laissent aucun résultat.'],
    ['valeurs en erreur', () => throwError(() => new Error('x')), 'Les filtres ne sont pas modifiés.'],
  ] satisfies [string, () => Observable<readonly LcDistinctValue[]>, string][])('CA-9 : %s : texte de la barre', async (_, distinct, expected) => {
    await setup({ source: { rows: (query) => lcLocalSource(PRODUCTS, COLUMNS).rows(query), distinct } });
    await click(fields()[0]);
    expect(menu()!.textContent).toContain(expected);
  });

  it('CA-9 : erreur de chargement : « résultats », pas « lignes »', async () => {
    await setup({ source: { rows: () => throwError(() => new Error('x')), distinct: () => of([]) } });
    expect(bar().querySelector('.lc-data-table__bar-error')!.textContent).toContain('Impossible de charger les résultats.');
  });

  it('CA-12 : sans pastille, pas de région « Filtres actifs »', async () => {
    await setup();
    expect(bar().querySelector('[role="region"]')).toBeNull();
    host.query.set({ filters: { stock: ['oui'] }, sort: null });
    await stable();
    expect(bar().querySelector('[role="region"]')!.getAttribute('aria-label')).toBe('Filtres actifs');
  });

  describe('compte fourni et service (CA-11)', () => {
    let page: ServiceHostComponent;
    let announce: ReturnType<typeof vi.fn>;

    async function mount(narrow = false) {
      announce = vi.fn().mockResolvedValue(undefined);
      TestBed.configureTestingModule({
        providers: [
          { provide: LiveAnnouncer, useValue: { announce } },
          { provide: BreakpointObserver, useValue: { observe: () => of({ matches: narrow, breakpoints: {} }) } },
        ],
      });
      const mounted = TestBed.createComponent(ServiceHostComponent);
      fixture = mounted as unknown as ComponentFixture<HostComponent>;
      page = mounted.componentInstance;
      el = mounted.nativeElement as HTMLElement;
      document.body.append(el);
      await stable();
    }

    const countLine = () => bar().querySelector('.lc-data-table__count')!;

    it('un choix = une émission ; une écriture du service = aucune ; source.rows jamais appelé', async () => {
      await mount();
      expect(countLine().textContent!.trim()).toBe('');
      page.filters.count.set({ shown: 4000, total: 9000 });
      await stable();
      expect(count()).toBe('4000 résultats');
      expect(bar().querySelector('.lc-data-table__notice')).toBeNull();

      await click(fields()[0]);
      await check(menu()!, 'Bureau');
      await click(menu()!.querySelectorAll('.lc-data-table__menu-foot button')[1]);
      expect(page.filters.emitted).toEqual([{ filters: { category: ['Bureau'] }, sort: null }]);
      expect(announce).toHaveBeenCalledWith('Filtre Catégorie appliqué.', 'polite');

      page.filters.count.set(null);
      await stable();
      expect(countLine().getAttribute('aria-busy')).toBe('true');
      expect(count()).toBe('4000 résultats sur 9000');
      page.filters.count.set({ shown: 2, total: 9000 });
      await stable();
      expect(countLine().getAttribute('aria-busy')).toBeNull();
      expect(count()).toBe('2 résultats sur 9000');
      expect(announce).toHaveBeenCalledWith('Filtre Catégorie appliqué. 2 résultats.', 'polite');

      page.filters.query.set({ filters: { stock: ['oui'] }, sort: { columnId: 'name', direction: 'asc' } });
      await stable();
      expect(page.filters.emitted).toHaveLength(1);
      expect(page.source.rows).not.toHaveBeenCalled();
    });

    it('téléphone : la feuille propose « Appliquer » sans nombre et ne compte pas', async () => {
      await mount(true);
      await click(bar().querySelector('.lc-data-table__tools button')!);
      await click(bar().querySelector('.lc-data-table__section-toggle')!);
      await check(bar().querySelector('.lc-data-table__section')!, 'Salon');
      const apply = bar().querySelector<HTMLButtonElement>('.lc-data-table__panel-apply')!;
      expect(apply.textContent!.trim()).toBe('Appliquer');
      await click(apply);
      expect(page.filters.emitted).toEqual([{ filters: { category: ['Salon'] }, sort: null }]);
      expect(page.source.rows).not.toHaveBeenCalled();
    });
  });
});
