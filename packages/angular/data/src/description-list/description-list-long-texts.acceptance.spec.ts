import { Component, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import * as data from '../public-api';

// Acceptation T4 de docs/specs/2026-12-textes-longs-et-alignement.md (CA-6, CA-7, CA-15), écrite avant le code : rouge attendu.
// Contrat de nom : la directive est `LcDescriptionValueDirective` (`ng-template[lcDescriptionValue]`), exportée par `data`. Géométrie : tools/qa/textes-longs-browser.mjs.
const LONG = 'Résidence Les Tilleuls, 12 rue des Lilas, bâtiment B, escalier 2';

@Component({
  selector: 'lc-cut-host',
  imports: [data.LcDescriptionListComponent],
  template: '<lc-description-list [items]="items" />',
})
class CutHost {
  readonly items = [{ term: 'Terme du lot concerné par la résolution', value: LONG, detail: 'Détail de la ligne qui est lui aussi très long' }];
}

@Component({
  selector: 'lc-wrap-host',
  imports: [data.LcDescriptionListComponent],
  template: '<lc-description-list [items]="items" />',
})
class WrapHost {
  readonly items = [{ term: 'Adresse', value: LONG, wrap: true }];
}

// Décorateur appelé à l'exécution : la directive n'existe pas encore, une importation statique empêcherait de compiler les autres tests.
const valueDirective = (data as unknown as Record<string, Type<unknown>>)['LcDescriptionValueDirective'];
class TemplateHost {
  readonly items = [
    { id: 'adresse', term: 'Adresse', value: 'valeur brute' },
    { id: 'inconnu', term: 'Sans modèle', value: 'valeur de repli' },
    { term: 'Sans id', value: 'valeur sans id' },
  ];
}
Component({
  imports: [data.LcDescriptionListComponent, valueDirective],
  template: `
    <lc-description-list [items]="items">
      <ng-template lcDescriptionValue="adresse" let-item><b class="first">{{ item.term }} : premier</b></ng-template>
      <ng-template lcDescriptionValue="adresse" let-item><b class="last">{{ item.term }} : dernier</b></ng-template>
      <ng-template lcDescriptionValue="autre"><i class="other">autre</i></ng-template>
    </lc-description-list>
  `,
})(TemplateHost);

const render = async <T,>(type: new () => T) => {
  const fixture = TestBed.createComponent(type);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
};

describe('lc-description-list : textes coupés et modèles (T4)', () => {
  it('CA-6 terme, valeur et détail sont des lcTruncate, texte entier', async () => {
    const root = await render(CutHost);
    expect(root.querySelector('dt .lc-truncate')!.textContent!.trim()).toBe('Terme du lot concerné par la résolution');
    expect(root.querySelector('dd.lc-description-list__value > .lc-truncate, dd.lc-description-list__value .lc-truncate:not(.lc-description-list__detail)')!.textContent).toContain(LONG);
    expect(root.querySelector('.lc-description-list__detail.lc-truncate, .lc-description-list__detail .lc-truncate')).not.toBeNull();
  });

  it('CA-7 wrap : la valeur n\'est pas coupée et reste entière', async () => {
    const root = await render(WrapHost);
    const value = root.querySelector('dd.lc-description-list__value')!;
    expect(value.querySelector('.lc-truncate')).toBeNull();
    expect(value.textContent).toContain(LONG);
    expect(root.querySelector('dt .lc-truncate')).not.toBeNull();
  });

  it('CA-7 le dernier modèle de même id gagne et reçoit l\'élément', async () => {
    const root = await render(TemplateHost);
    const value = root.querySelectorAll('dd.lc-description-list__value')[0];
    expect(value.querySelector('.first')).toBeNull();
    expect(value.querySelector('.last')!.textContent).toBe('Adresse : dernier');
    expect(value.textContent).not.toContain('valeur brute');
  });

  it('CA-7 le modèle n\'est pas enveloppé dans un lcTruncate (l\'application coupe son texte)', async () => {
    const root = await render(TemplateHost);
    const value = root.querySelectorAll('dd.lc-description-list__value')[0];
    expect(value.querySelector('.last')!.closest('.lc-truncate')).toBeNull();
  });

  it('CA-7 sans modèle de même id, ou sans id : la valeur', async () => {
    const root = await render(TemplateHost);
    const values = root.querySelectorAll('dd.lc-description-list__value');
    expect(values[1].textContent).toContain('valeur de repli');
    expect(values[2].textContent).toContain('valeur sans id');
    expect(root.querySelector('.other')).toBeNull();
  });
});
