import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { LcDescriptionListComponent } from './description-list.component';
import { LcDescriptionValueDirective } from './description-value.directive';

// Modèles posés DANS la liste (contenu projeté) : un frère de `lc-description-list` n'est pas visible de la liste.
@Component({
  imports: [LcDescriptionListComponent, LcDescriptionValueDirective],
  template: `
    <lc-description-list [items]="items">
      <ng-template lcDescriptionValue="adresse" let-item><b class="first">{{ item.term }} : premier</b></ng-template>
      <ng-template lcDescriptionValue="adresse" let-item><b class="last">{{ item.term }} : dernier</b></ng-template>
      <ng-template lcDescriptionValue="autre"><i class="other">autre</i></ng-template>
    </lc-description-list>
  `,
})
class Host {
  readonly items = [
    { id: 'adresse', term: 'Adresse', value: 'valeur brute' },
    { id: 'inconnu', term: 'Sans modèle', value: 'valeur de repli' },
    { term: 'Sans id', value: 'valeur sans id' },
  ];
}

describe('lcDescriptionValue', () => {
  it('le dernier modèle de même id gagne et reçoit l\'élément ; sans modèle ou sans id, la valeur ; aucun avertissement', async () => {
    const warn = vi.spyOn(console, 'warn');
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const values = (fixture.nativeElement as HTMLElement).querySelectorAll('dd.lc-description-list__value');
    expect(values[0].querySelector('.first')).toBeNull();
    expect(values[0].querySelector('.last')!.textContent).toBe('Adresse : dernier');
    expect(values[0].textContent).not.toContain('valeur brute');
    expect(values[0].querySelector('.last')!.closest('.lc-truncate')).toBeNull();
    expect(values[1].textContent).toContain('valeur de repli');
    expect(values[2].textContent).toContain('valeur sans id');
    expect(fixture.nativeElement.querySelector('.other')).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });
});
