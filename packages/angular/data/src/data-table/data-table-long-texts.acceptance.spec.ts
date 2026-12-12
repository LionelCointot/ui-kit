import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { LcCellDirective } from '../table/cell.directive';
import { LcDataTableComponent } from './data-table.component';
import type { LcDataColumn } from './data-table-model';

// Acceptation T6a de docs/specs/2026-12-textes-longs-et-alignement.md (CA-11, CA-15), écrite avant le code : rouge attendu. Géométrie : tools/qa/textes-longs-browser.mjs.
const LONG = 'Assemblée générale extraordinaire de la copropriété Les Tilleuls, résolution sur le ravalement des façades';
interface Row { id: number; text: string; address: string; tpl: string }

@Component({
  imports: [LcDataTableComponent, LcCellDirective],
  template: `
    <lc-data-table caption="Dossiers" [source]="rows" [columns]="columns" [trackBy]="trackBy">
      <ng-template lcCell="tpl" let-row><span class="tplbox">{{ row.tpl }}</span></ng-template>
    </lc-data-table>`,
})
class Host {
  readonly rows: readonly Row[] = [{ id: 1, text: LONG, address: LONG, tpl: LONG }];
  readonly columns = [
    { id: 'text', header: 'Objet', value: (r: Row) => r.text },
    { id: 'address', header: 'Adresse', wrap: true, value: (r: Row) => r.address },
    { id: 'tpl', header: 'Modèle', value: (r: Row) => r.tpl },
  ] as readonly LcDataColumn<Row>[];
  readonly trackBy = (r: Row) => r.id;
}

describe('lc-data-table : textes coupés (T6a)', () => {
  async function cells() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('tbody tr td'));
  }

  it('CA-11 colonne texte : un span lcTruncate porte le texte entier (CA-15)', async () => {
    const [text] = await cells();
    const span = text.querySelector('span.lc-truncate');
    expect(span).not.toBeNull();
    expect(span!.textContent).toBe(LONG);
    expect(text.classList).not.toContain('lc-truncate');
  });

  it('CA-11 colonne wrap: true : aucun lcTruncate, le texte est là', async () => {
    const [, address] = await cells();
    expect(address.querySelector('.lc-truncate')).toBeNull();
    expect(address.textContent).toContain(LONG);
  });

  it('CA-11 modèle lcCell : jamais enveloppé par lcTruncate', async () => {
    const [, , tpl] = await cells();
    const box = tpl.querySelector('.tplbox')!;
    expect(box.closest('.lc-truncate')).toBeNull();
    expect(box.textContent).toBe(LONG);
  });
});
