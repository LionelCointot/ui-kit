import { Component, computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcCardActionDirective, LcCardTitleDirective } from './card.directives';
import { LcCellDirective } from './cell.directive';
import { LcSort, LcTableColumn, LcTableGrouping } from './table-model';
import { LcTableComponent } from './table.component';

// Tests d'acceptation de docs/specs/2026-12-cartes-repliables-dans-le-tableau.md, écrits depuis la spec seule (jsdom ne mesure rien : DOM et émissions).

interface Row { id: string; name: string }

@Component({
  imports: [LcTableComponent, LcCardTitleDirective, LcCellDirective],
  template: `<lc-table cards caption="Lignes" [data]="data" [columns]="columns" [trackBy]="trackBy" [collapsedRows]="collapsed()" (collapsedRowsChange)="onChange($event)">
    <ng-template lcCardTitle let-row>{{ row.name }}</ng-template>
  </lc-table>`,
})
class HostComponent {
  readonly data: readonly Row[] = [{ id: 'a', name: 'Alpha' }, { id: 'b', name: 'Bravo' }, { id: 'c', name: 'Charlie' }];
  readonly columns: readonly LcTableColumn<Row>[] = [{ id: 'name', header: 'Nom', value: (row) => row.name }];
  readonly trackBy = (row: Row) => row.id;
  readonly collapsed = signal<ReadonlySet<unknown>>(new Set());
  readonly emitted: ReadonlySet<unknown>[] = [];
  onChange(value: ReadonlySet<unknown>): void {
    this.emitted.push(value);
    this.collapsed.set(value);
  }
}

async function mount() {
  const fixture = TestBed.createComponent(HostComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  const el: HTMLElement = fixture.nativeElement;
  const toggles = () => Array.from(el.querySelectorAll<HTMLButtonElement>('button.lc-table__card-toggle'));
  const click = async (index: number) => {
    expect(toggles()[index], `bouton de repli de la ligne ${index}`).toBeDefined();
    toggles()[index].click();
    fixture.detectChanges();
    await fixture.whenStable();
  };
  return { fixture, host: fixture.componentInstance, toggles, click };
}

describe('lc-table cards : acceptation de l\'état replié', () => {
  it('CA-11 : collapsedRows est vide par défaut et chaque ligne a un bouton de repli', async () => {
    const { host, toggles } = await mount();
    expect(host.collapsed().size).toBe(0);
    expect(toggles()).toHaveLength(3);
  });

  it('CA-11 : un clic émet un nouveau Set qui contient la clé trackBy de la ligne, et seulement elle en plus ; un second clic la retire', async () => {
    const { host, click } = await mount();
    await click(1);
    expect(host.emitted).toHaveLength(1);
    expect([...host.emitted[0]]).toEqual(['b']);
    await click(1);
    expect(host.emitted).toHaveLength(2);
    expect(host.emitted[1]).not.toBe(host.emitted[0]);
    expect(host.emitted[1].size).toBe(0);
  });

  it('CA-11 : avec une autre clé déjà repliée, le clic ajoute seulement la clé de sa ligne, dans un nouveau Set', async () => {
    const { fixture, host, click } = await mount();
    host.collapsed.set(new Set(['c']));
    fixture.detectChanges();
    await fixture.whenStable();
    const before = host.collapsed(); // la référence lue AVANT le clic
    await click(0);
    expect(host.emitted).toHaveLength(1);
    expect(host.emitted[0]).not.toBe(before);
    expect([...host.emitted[0]].sort()).toEqual(['a', 'c']);
  });
});

// ---------- CA-1, CA-39, CA-40, CA-49, CA-52 : un hôte dont chaque entrée se règle ----------

interface Item { id: string; name: string; group: string }

@Component({
  imports: [LcTableComponent, LcCardTitleDirective, LcCellDirective, LcCardActionDirective],
  template: `<lc-table [cards]="cards()" [showCollapseAll]="showAll()" caption="Lignes" [data]="data()" [columns]="columns()" [trackBy]="trackBy" [groupBy]="grouping()" [footer]="footer()"
    [selectable]="selectable()" [stickyHeader]="stickyHeader()" [(sort)]="sort" [(selection)]="selection" [(collapsedRows)]="collapsed" (sortChange)="sorts.push($event)" (selectionChange)="selections.push($event)">
    @if (withTitle()) {
      <ng-template lcCardTitle let-row>{{ row.name }}</ng-template>
    }
    <ng-template lcCell="act1" lcCardAction let-row><button type="button" class="act">Un {{ row.id }}</button></ng-template>
    @if (secondAction()) {
      <ng-template lcCell="act2" lcCardAction let-row><button type="button" class="act">Deux {{ row.id }}</button></ng-template>
    }
  </lc-table>`,
})
class ConfigHost {
  readonly cards = signal(true);
  readonly showAll = signal(true);
  readonly withTitle = signal(true);
  readonly secondAction = signal(false);
  readonly grouping = signal<LcTableGrouping<Item> | undefined>(undefined);
  readonly footer = signal<Readonly<Record<string, unknown>> | undefined>(undefined);
  readonly selectable = signal(false);
  readonly stickyHeader = signal(false);
  readonly sort = signal<LcSort | null>(null);
  readonly selection = signal<ReadonlySet<unknown>>(new Set());
  readonly collapsed = signal<ReadonlySet<unknown>>(new Set());
  readonly data = signal<readonly Item[]>([{ id: 'c', name: 'Charlie', group: 'G1' }, { id: 'a', name: 'Alpha', group: 'G1' }, { id: 'b', name: 'Bravo', group: 'G2' }]);
  readonly sorts: (LcSort | null)[] = [];
  readonly selections: ReadonlySet<unknown>[] = [];
  readonly actionColumn = signal<Partial<LcTableColumn<Item>>>({});
  readonly columns = computed<readonly LcTableColumn<Item>[]>(() => [
    { id: 'name', header: 'Nom', value: (row) => row.name, sortable: true, sticky: 'start' },
    { id: 'act1', header: 'Action', value: () => '', ...this.actionColumn() },
    { id: 'act2', header: 'Autre', value: () => '' },
  ]);
  readonly trackBy = (row: Item) => row.id;
}

async function config(setup: (host: ConfigHost) => void = () => undefined) {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const fixture = TestBed.createComponent(ConfigHost);
  setup(fixture.componentInstance);
  fixture.detectChanges();
  await fixture.whenStable();
  const el: HTMLElement = fixture.nativeElement;
  const settle = async () => { fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges(); };
  const dataRows = () => Array.from(el.querySelectorAll('tbody tr'));
  const titles = () => Array.from(el.querySelectorAll('tbody .lc-table__card-title')).map((t) => t.textContent?.trim());
  const warnings = () => warn.mock.calls.map((call) => String(call[0]));
  return { fixture, host: fixture.componentInstance, el, warn, warnings, settle, dataRows, titles };
}
afterEach(() => vi.restoreAllMocks());

describe('lc-table sans cards (CA-1)', () => {
  it('CA-1 : sans cards, aucun élément .lc-table__card-header, aucune classe lc-table__row, l\'hôte sans lc-table--cards', async () => {
    const { el, dataRows } = await config((host) => host.cards.set(false));
    expect(dataRows(), 'les trois lignes de données sont rendues').toHaveLength(3);
    expect(el.querySelector('.lc-table__card-header')).toBeNull();
    expect(el.querySelector('.lc-table__row')).toBeNull();
    expect(el.querySelector('lc-table')?.classList.contains('lc-table--cards')).toBe(false);
  });
});

describe('lc-table cards : entrées ignorées et avertissements (CA-39, CA-40)', () => {
  it('CA-39 : avec cards, selectable, une colonne sortable, une colonne sticky et stickyHeader : aucun avertissement', async () => {
    const { el, warnings, dataRows } = await config((host) => { host.selectable.set(true); host.stickyHeader.set(true); });
    expect(el.querySelector('lc-table')?.classList.contains('lc-table--cards')).toBe(true);
    expect(dataRows()).toHaveLength(3);
    expect(warnings()).toEqual([]);
  });

  it('CA-39 : groupBy est ignoré (aucune ligne de groupe) avec un avertissement', async () => {
    const { warnings, dataRows } = await config((host) => host.grouping.set({ key: (row) => row.group, label: (key) => key, initiallyExpanded: true }));
    expect(dataRows(), 'trois lignes de données, aucune ligne de groupe').toHaveLength(3);
    expect(warnings()).toHaveLength(1);
  });

  it('CA-39 : footer est ignoré (aucun tfoot) avec un avertissement', async () => {
    const { el, warnings, dataRows } = await config((host) => host.footer.set({ name: 'Total' }));
    expect(dataRows()).toHaveLength(3);
    expect(el.querySelector('tfoot')).toBeNull();
    expect(warnings()).toHaveLength(1);
  });

  it('CA-39 : une seconde lcCardAction est ignorée : une seule action par ligne dans la tête, un avertissement', async () => {
    const { el, warnings, dataRows } = await config((host) => host.secondAction.set(true));
    expect(dataRows()).toHaveLength(3);
    expect(el.querySelectorAll('td.lc-table__card-header .lc-table__card-action')).toHaveLength(3);
    expect(el.querySelectorAll('td.lc-table__card-header .lc-table__card-action button')).toHaveLength(3);
    expect(el.querySelector('td.lc-table__card-header .lc-table__card-action')?.textContent).toContain('Un');
    expect(warnings()).toHaveLength(1);
  });

  it('CA-39 : les trois causes ensemble donnent trois avertissements distincts', async () => {
    const { warnings, dataRows } = await config((host) => {
      host.secondAction.set(true);
      host.footer.set({ name: 'Total' });
      host.grouping.set({ key: (row) => row.group, label: (key) => key });
    });
    expect(dataRows()).toHaveLength(3);
    expect(warnings()).toHaveLength(3);
    expect(new Set(warnings()).size).toBe(3);
  });

  it('CA-39 (T4b) : une colonne d\'action déclarée sticky: start ou align: center donne un avertissement ; sans ces valeurs, ou avec align: end, aucun', async () => {
    const actionWarnings = async (column: Partial<LcTableColumn<Item>>) => {
      vi.restoreAllMocks(); // `config` réarme l'espion à chaque appel : sans cela les avertissements s'accumulent d'un cas à l'autre
      const { warnings } = await config((host) => host.actionColumn.set(column));
      return warnings().filter((message) => /action/i.test(message));
    };
    expect(await actionWarnings({ sticky: 'start' }), 'sticky: start').toHaveLength(1);
    expect(await actionWarnings({ align: 'center' }), 'align: center').toHaveLength(1);
    expect(await actionWarnings({}), 'ni sticky ni align').toEqual([]);
    expect(await actionWarnings({ align: 'end' }), 'align: end').toEqual([]);
  });

  it('CA-40 : avec cards et sans gabarit lcCardTitle, un avertissement en développement', async () => {
    const { warnings, dataRows } = await config((host) => host.withTitle.set(false));
    expect(dataRows()).toHaveLength(3);
    expect(warnings()).toHaveLength(1);
  });

  it('CA-40 : avec cards, deux lignes de même clé trackBy : l\'avertissement existant, même sans cases à cocher', async () => {
    const same = await config();
    expect(same.warnings().filter((message) => message.includes('trackBy'))).toEqual([]);
    const dup = await config((host) => host.data.set([{ id: 'a', name: 'Alpha', group: 'G1' }, { id: 'a', name: 'Bis', group: 'G1' }]));
    expect(dup.dataRows()).toHaveLength(2);
    expect(dup.warnings().filter((message) => message.includes('trackBy'))).toHaveLength(1);
  });
});

describe('lc-table cards : tri, cases et tout replier (CA-49, CA-52)', () => {
  it('CA-49 : avec cards, selectable et une colonne sortable : le clic sur le bouton de tri émet sort et réordonne ; la case d\'une ligne émet selection ; la case d\'en-tête coche tout', async () => {
    const { host, el, settle, titles } = await config((h) => h.selectable.set(true));
    expect(titles()).toEqual(['Charlie', 'Alpha', 'Bravo']);
    el.querySelector<HTMLButtonElement>('thead th button')!.click();
    await settle();
    expect(host.sorts).toEqual([{ columnId: 'name', direction: 'asc' }]);
    expect(titles()).toEqual(['Alpha', 'Bravo', 'Charlie']);
    el.querySelectorAll<HTMLInputElement>('tbody input[type=checkbox]')[1].click();
    await settle();
    expect(host.selections).toHaveLength(1);
    expect([...host.selections[0]]).toEqual(['b']);
    el.querySelector<HTMLInputElement>('thead input[type=checkbox]')!.click();
    await settle();
    expect([...host.selections[1]].sort()).toEqual(['a', 'b', 'c']);
  });

  it('CA-52 : avec showCollapseAll faux, aucun bouton « tout » ; les boutons de repli sont là et collapsedRows écrit par l\'application replie les cartes', async () => {
    const shown = await config();
    expect(shown.el.querySelector('button.lc-table__cards-toggle-all'), 'témoin : par défaut le bouton existe').not.toBeNull();
    const { host, el, settle, warnings } = await config((h) => h.showAll.set(false));
    expect(el.querySelector('button.lc-table__cards-toggle-all')).toBeNull();
    const toggles = () => Array.from(el.querySelectorAll<HTMLButtonElement>('button.lc-table__card-toggle'));
    expect(toggles()).toHaveLength(3);
    expect(toggles().map((b) => b.getAttribute('aria-expanded'))).toEqual(['true', 'true', 'true']);
    host.collapsed.set(new Set(['a']));
    await settle();
    expect(toggles().map((b) => b.getAttribute('aria-expanded'))).toEqual(['true', 'false', 'true']);
    expect(warnings()).toEqual([]);
  });

  it('CA-52 : sans cards, quelle que soit la valeur de showCollapseAll : aucun bouton et aucun avertissement', async () => {
    for (const value of [true, false]) {
      const { el, warnings, dataRows } = await config((h) => { h.cards.set(false); h.showAll.set(value); });
      expect(dataRows()).toHaveLength(3);
      expect(el.querySelector('button.lc-table__cards-toggle-all')).toBeNull();
      expect(warnings()).toEqual([]);
      vi.restoreAllMocks();
    }
  });
});
