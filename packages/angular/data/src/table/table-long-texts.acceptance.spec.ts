import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { LcCardActionDirective, LcCardTitleDirective } from './card.directives';
import { LcCellDirective } from './cell.directive';
import { LcTableComponent } from './table.component';

// Acceptation T6b de docs/specs/2026-12-textes-longs-et-alignement.md (CA-12 : zone de CA-4), écrite avant le code : rouge attendu. Géométrie : tools/qa/textes-longs-browser.mjs.
@Component({
  imports: [LcTableComponent, LcCellDirective, LcCardTitleDirective, LcCardActionDirective],
  template: `
    <lc-table cards caption="Cartes" [data]="rows" [columns]="columns" [trackBy]="trackBy">
      <ng-template lcCardTitle let-row><span class="title">{{ row.name }}</span></ng-template>
      <ng-template lcCell="act" lcCardAction let-row><button type="button">Action</button></ng-template>
    </lc-table>`,
})
class Host {
  readonly rows = [{ id: 1, name: 'Un' }, { id: 2, name: 'Deux' }];
  readonly columns = [{ id: 'name', header: 'Nom', value: (r: { name: string }) => r.name }, { id: 'act', header: 'Action', value: () => '' }];
  readonly trackBy = (r: { id: number }) => r.id;
}

describe('lc-table en cartes : zone de survol (T6b)', () => {
  it('CA-12 le bouton de chaque carte porte data-lc-truncate-zone', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const toggles = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button.lc-table__card-toggle'));
    expect(toggles).toHaveLength(2);
    expect(toggles.every((button) => button.hasAttribute('data-lc-truncate-zone'))).toBe(true);
  });
});
