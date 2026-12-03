import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcCardActionDirective, LcCardTitleDirective } from './card.directives';
import { LcCellDirective } from './cell.directive';
import { firstReachable } from './table-cards-focus';
import { LcTableColumn } from './table-model';
import { LcTableComponent } from './table.component';

interface Row { id: string }

@Component({
  imports: [LcTableComponent, LcCardTitleDirective],
  template: `<lc-table cards caption="Lignes" [data]="data()" [columns]="columns" [trackBy]="trackBy" [(collapsedRows)]="collapsed">
    <ng-template lcCardTitle let-row>{{ row.id }}</ng-template>
  </lc-table>`,
})
class Host {
  readonly data = signal<readonly Row[]>([{ id: 'a' }, { id: 'b' }]);
  readonly collapsed = signal<ReadonlySet<unknown>>(new Set());
  readonly columns: readonly LcTableColumn<Row>[] = [{ id: 'id', header: 'Id', value: (row) => row.id }];
  readonly trackBy = (row: Row) => row.id;
}

async function mount() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  const settle = async () => { fixture.detectChanges(); await fixture.whenStable(); };
  const button = () => fixture.nativeElement.querySelector('button.lc-table__cards-toggle-all') as HTMLButtonElement | null;
  return { host: fixture.componentInstance, button, settle };
}

describe('lc-table cards : bouton « Tout replier / Tout déplier »', () => {
  it('le bouton bascule entre tout replier (clés de data) et tout déplier (vide), et son texte suit', async () => {
    const { host, button, settle } = await mount();
    expect(button()?.textContent?.trim()).toBe('Tout replier');
    button()!.click();
    await settle();
    expect([...host.collapsed()]).toEqual(['a', 'b']);
    expect(button()?.textContent?.trim()).toBe('Tout déplier');
    button()!.click();
    await settle();
    expect(host.collapsed().size).toBe(0);
  });

  it('une clé qui n\'est plus dans data ne compte pas, et « Tout replier » la purge', async () => {
    const { host, button, settle } = await mount();
    host.collapsed.set(new Set(['a', 'zombie']));
    await settle();
    expect(button()?.textContent?.trim()).toBe('Tout replier');
    button()!.click();
    await settle();
    expect([...host.collapsed()]).toEqual(['a', 'b']);
  });

  it('une seule ligne : pas de bouton', async () => {
    const { host, button, settle } = await mount();
    host.data.set([{ id: 'a' }]);
    await settle();
    expect(button()).toBeNull();
  });
});

describe('lc-table cards : bouton de repli d\'une ligne', () => {
  it('un clic ajoute la clé de la ligne à collapsedRows, un second la retire', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    const toggle = () => fixture.nativeElement.querySelectorAll('button.lc-table__card-toggle')[1] as HTMLButtonElement;
    toggle().click();
    fixture.detectChanges();
    expect([...fixture.componentInstance.collapsed()]).toEqual(['b']);
    toggle().click();
    fixture.detectChanges();
    expect(fixture.componentInstance.collapsed().size).toBe(0);
  });
});

describe('firstReachable', () => {
  it('saute le désactivé, le tabindex négatif et le caché, et rend le premier élément atteignable de la ligne', () => {
    // jsdom ne connaît pas `checkVisibility` : le caché est simulé par l'attribut `hidden`.
    const proto = HTMLElement.prototype as { checkVisibility?: () => boolean };
    proto.checkVisibility = function (this: HTMLElement) { return !this.hidden; };
    try {
      const row = document.createElement('tr');
      row.innerHTML = '<td><button disabled></button><input tabindex="-1"><button hidden></button><input id="ok"><button></button></td>';
      expect(firstReachable(row)?.id).toBe('ok');
      expect(firstReachable(document.createElement('tr'))).toBeNull();
    } finally {
      delete proto.checkVisibility;
    }
  });
});

@Component({
  imports: [LcTableComponent, LcCardTitleDirective, LcCardActionDirective, LcCellDirective],
  template: `<lc-table [cards]="cards()" caption="Lignes" [data]="data" [columns]="columns" [trackBy]="trackBy">
    <ng-template lcCardTitle let-row>{{ row.id }}</ng-template>
    <ng-template lcCell="act" lcCardAction let-row><button type="button">Agir {{ row.id }}</button></ng-template>
  </lc-table>`,
})
class ActionHost {
  readonly cards = signal(true);
  readonly data: readonly Row[] = [{ id: 'a' }];
  readonly columns: readonly LcTableColumn<Row>[] = [
    { id: 'id', header: 'Id', width: '12rem', value: (row) => row.id },
    { id: 'act', header: 'Action', value: () => '' },
    { id: 'n', header: 'Nom', value: (row) => `n${row.id}` },
  ];
  readonly trackBy = (row: Row) => row.id;
}

@Component({
  imports: [LcTableComponent, LcCardTitleDirective, LcCellDirective],
  template: `<lc-table cards caption="Lignes" [data]="data" [columns]="columns" [trackBy]="trackBy">
    <ng-template lcCardTitle let-row>{{ row.id }}</ng-template>
    <ng-template lcCell="act" let-row><button type="button">Agir {{ row.id }}</button></ng-template>
  </lc-table>`,
})
class NoActionHost extends ActionHost {}

describe('lc-table cards : colonne d\'action', () => {
  function order(el: HTMLElement) {
    const q = (selector: string) => [...el.querySelectorAll(selector)].filter((cell) => !cell.classList.contains('lc-table__card-header'));
    return { heads: q('thead th'), cells: q('tbody td') };
  }
  const mountAction = async (setup: (host: ActionHost) => void = () => undefined, type: typeof ActionHost = ActionHost) => {
    const fixture = TestBed.createComponent(type);
    setup(fixture.componentInstance);
    fixture.detectChanges();
    await fixture.whenStable();
    return order(fixture.nativeElement);
  };

  it('avec cards et lcCardAction : l\'action, déclarée en 2e, est dernière (titre et cellule), collante en fin et alignée en fin', async () => {
    const { heads, cells } = await mountAction();
    expect(heads.map((th) => th.textContent?.trim())).toEqual(['Id', 'Nom', 'Action']);
    expect(cells.map((td) => td.textContent?.trim())).toEqual(['Ida', 'Nomna', 'Agir a']);
    for (const cell of [heads[2], cells[2]]) {
      expect(cell.classList.contains('lc-table__cell--sticky-end')).toBe(true);
      expect(cell.classList.contains('lc-table__cell--end')).toBe(true);
    }
    for (const cell of [heads[0], heads[1], cells[0], cells[1]]) expect(cell.classList.contains('lc-table__cell--sticky-end')).toBe(false);
  });

  it('seule la colonne d\'action porte lc-table__cell--card-action (titre et cellule), pas une autre colonne collante en fin', async () => {
    const { heads, cells } = await mountAction((host) => {
      (host as unknown as { columns: LcTableColumn<Row>[] }).columns = [...host.columns.map((c) => (c.id === 'n' ? { ...c, sticky: 'end' as const } : c))];
    });
    const marked = (list: Element[]) => list.map((cell) => cell.classList.contains('lc-table__cell--card-action'));
    expect(marked(heads)).toEqual([false, false, true]);
    expect(marked(cells)).toEqual([false, false, true]);
  });

  it('sans cards : ordre et classes inchangés', async () => {
    const { heads, cells } = await mountAction((host) => host.cards.set(false));
    expect(heads.map((th) => th.textContent?.trim())).toEqual(['Id', 'Action', 'Nom']);
    expect(cells.map((td) => td.textContent?.trim())).toEqual(['a', 'Agir a', 'na']);
    expect([...heads, ...cells].some((cell) => cell.classList.contains('lc-table__cell--sticky-end'))).toBe(false);
  });

  it('avec cards mais sans lcCardAction : ordre de columns, aucune classe collante', async () => {
    const { heads, cells } = await mountAction(undefined, NoActionHost);
    expect(heads.map((th) => th.textContent?.trim())).toEqual(['Id', 'Action', 'Nom']);
    expect([...heads, ...cells].some((cell) => cell.classList.contains('lc-table__cell--sticky-end'))).toBe(false);
  });

  it('la width d\'une colonne est aussi sa largeur minimale avec cards, pas sans', async () => {
    const withCards = await mountAction();
    expect((withCards.heads[0] as HTMLElement).style.minWidth).toBe('12rem');
    expect((withCards.heads[1] as HTMLElement).style.minWidth).toBe('');
    const without = await mountAction((host) => host.cards.set(false));
    expect((without.heads[0] as HTMLElement).style.minWidth).toBe('');
  });
});
