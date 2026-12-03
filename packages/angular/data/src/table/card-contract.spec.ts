import { TestBed } from '@angular/core/testing';
import { LC_LABELS, LC_LABELS_EN } from '@lionelcointot/ui-angular';
import { LcTableComponent } from './table.component';

describe('lc-table : contrat des cartes repliables (squelette)', () => {
  it('a des valeurs par défaut sans effet sur le rendu', () => {
    const fixture = TestBed.createComponent(LcTableComponent);
    fixture.componentRef.setInput('data', []);
    fixture.componentRef.setInput('columns', []);
    fixture.componentRef.setInput('trackBy', (row: unknown) => row);
    fixture.componentRef.setInput('caption', 'Lignes');
    fixture.detectChanges();
    const table = fixture.componentInstance;
    expect(table.cards()).toBe(false);
    expect(table.showCollapseAll()).toBe(true);
    expect(table.collapsedRows().size).toBe(0);
    expect(fixture.nativeElement.querySelector('.lc-table__card-header, .lc-table__cards-bar')).toBeNull();
  });

  it('fournit les libellés en français et en anglais', () => {
    const labels = TestBed.inject(LC_LABELS);
    expect([labels.tableCardNeedsFix, labels.tableCollapseAll, labels.tableExpandAll]).toEqual([', à corriger', 'Tout replier', 'Tout déplier']);
    expect(LC_LABELS_EN.tableCollapseAll).toBe('Collapse all');
  });
});
