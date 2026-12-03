import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcCardTitleDirective } from './card.directives';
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
