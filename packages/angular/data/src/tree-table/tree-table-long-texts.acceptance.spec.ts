import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { LcCellDirective } from '../table/cell.directive';
import { LcTreeTableComponent } from './tree-table.component';

// Acceptation T6b de docs/specs/2026-12-textes-longs-et-alignement.md (CA-11, CA-12 : zone de CA-4), écrite avant le code : rouge attendu.
interface Node { id: string; name: string; kids?: Node[] }

@Component({
  imports: [LcTreeTableComponent, LcCellDirective],
  template: `
    <lc-tree-table caption="Arbre" [data]="data" [columns]="columns" [trackBy]="trackBy" [children]="children" expandAllInitially>
      <ng-template lcCell="tpl" let-node><span class="tplbox">{{ node.name }}</span></ng-template>
    </lc-tree-table>`,
})
class Host {
  readonly data: Node[] = [{ id: 'a', name: 'Racine', kids: [{ id: 'a1', name: 'Enfant' }] }, { id: 'b', name: 'Autre' }];
  readonly columns = [{ id: 'name', header: 'Entité', value: (n: Node) => n.name }, { id: 'tpl', header: 'Modèle', value: (n: Node) => n.name }];
  readonly trackBy = (n: Node) => n.id;
  readonly children = (n: Node) => n.kids;
}

describe('lc-tree-table : une ligne, zone de survol (T6b)', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('CA-12 chaque ligne porte data-lc-truncate-zone', async () => {
    const rows = Array.from((await render()).querySelectorAll('tbody tr.lc-tree-table__row'));
    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.hasAttribute('data-lc-truncate-zone'))).toBe(true);
  });

  it('CA-11 le modèle lcCell n\'est jamais enveloppé par lcTruncate', async () => {
    const boxes = Array.from((await render()).querySelectorAll('.tplbox'));
    expect(boxes.length).toBeGreaterThan(0);
    expect(boxes.every((box) => box.closest('.lc-truncate') === null)).toBe(true);
  });
});
