import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LC_REVEAL_ERROR, type LcRevealErrorDetail } from '@lionelcointot/ui-angular';
import { LcCardTitleDirective } from './card.directives';
import { LcCellDirective } from './cell.directive';
import type { LcTableColumn } from './table-model';
import { LcTableComponent } from './table.component';

// Acceptation de docs/specs/2026-12-erreur-de-formulaire.md (CA-5 côté tableau, contrat de 1.2 pour lc-table), écrite avant le code : rouge attendu.
// jsdom ne sait pas si la présentation est en cartes (requête de conteneur CSS) : ici on simule « cartes visibles » (checkVisibility vrai) ; la présentation large est prouvée en navigateur
// (tools/qa/form-errors-browser.mjs). Le conteneur est testé seul : l'événement est envoyé à la main depuis le champ de la ligne.

interface Row { id: string; qty: string }

@Component({
  imports: [LcTableComponent, LcCellDirective, LcCardTitleDirective],
  template: `<lc-table [cards]="cards()" caption="Lignes" [data]="data" [columns]="columns" [trackBy]="trackBy" [(collapsedRows)]="collapsed" (collapsedRowsChange)="emitted.push($event)">
    <ng-template lcCardTitle let-row>{{ row.id }}</ng-template>
    <ng-template lcCell="qty" let-row><input [id]="'q-' + row.id" aria-invalid="true" [value]="row.qty" /></ng-template>
  </lc-table>`,
})
class HostComponent {
  readonly cards = signal(true);
  readonly data: readonly Row[] = [{ id: 'a', qty: '' }, { id: 'b', qty: '' }, { id: 'c', qty: '' }];
  readonly columns: readonly LcTableColumn<Row>[] = [{ id: 'qty', header: 'Quantité', value: (r) => r.qty }];
  readonly trackBy = (r: Row) => r.id;
  readonly collapsed = signal<ReadonlySet<unknown>>(new Set(['a', 'b', 'c']));
  readonly emitted: ReadonlySet<unknown>[] = [];
}

async function mount(cards = true) {
  const fixture = TestBed.createComponent(HostComponent);
  fixture.componentInstance.cards.set(cards);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const fire = async (id: string) => {
    const event = new CustomEvent<LcRevealErrorDetail>(LC_REVEAL_ERROR, { bubbles: true, detail: { primary: true, opened: false } });
    el.querySelector(`#${id}`)!.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  };
  return { host: fixture.componentInstance, fire, settle: () => fixture.whenStable() };
}

describe('lc-table cards et lc-reveal-error', () => {
  beforeEach(() => { Element.prototype.checkVisibility = () => true; });
  afterEach(() => { delete (Element.prototype as { checkVisibility?: unknown }).checkVisibility; });

  it('en cartes : la clé trackBy de la ligne du champ quitte collapsedRows (nouveau Set, les autres clés restent), detail.opened vrai', async () => {
    const { host, fire } = await mount();
    const before = host.collapsed();
    const event = await fire('q-b');
    expect([...host.collapsed()].sort()).toEqual(['a', 'c']);
    expect(host.collapsed()).not.toBe(before);
    expect(host.emitted).toHaveLength(1);
    expect(event.detail.opened).toBe(true);
  });

  it('une ligne déjà dépliée : rien n\'est émis, opened faux', async () => {
    const { host, fire, settle } = await mount();
    host.collapsed.set(new Set(['a', 'c']));
    await settle(); // le model() lié du conteneur n'est à jour qu'après la détection
    host.emitted.length = 0;
    const event = await fire('q-b');
    expect(host.emitted).toHaveLength(0);
    expect(event.detail.opened).toBe(false);
  });

  it('sans l\'option cards : collapsedRows n\'est pas touché', async () => {
    const { host, fire } = await mount(false);
    const event = await fire('q-b');
    expect([...host.collapsed()].sort()).toEqual(['a', 'b', 'c']);
    expect(event.detail.opened).toBe(false);
  });
});
