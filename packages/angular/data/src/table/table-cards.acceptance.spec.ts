import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcCardTitleDirective } from './card.directives';
import { LcCellDirective } from './cell.directive';
import { LcTableColumn } from './table-model';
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
