import type { Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { LcDescriptionListComponent } from './description-list/description-list.component';
import { LcKpiCardComponent } from './kpi-card/kpi-card.component';
import { LcTableComponent } from './table/table.component';
import { LcTimelineBarComponent } from './timeline-bar/timeline-bar.component';
import { LcTreeTableComponent } from './tree-table/tree-table.component';

// Spec 2026-12-reflet-rechargement, CA-1 (classe des zones de valeurs) : posée en `stale` avec donnée prête, retirée ensuite, jamais en squelette ; `lc-data-table` n'a pas `stale` (ADR 0012).
interface Case { name: string; cmp: Type<unknown>; inputs: Record<string, unknown>; marked: string }

const rows = [{ id: 1, name: 'Alpha' }, { id: 2, name: 'Beta' }];
const tree = [{ id: 'a', name: 'Alpha', kids: [{ id: 'b', name: 'Beta', kids: [] }] }];
const columns = [{ id: 'name', header: 'Nom', value: (row: { name: string }) => row.name }];

const cases: Case[] = [
  { name: 'lc-kpi-card', cmp: LcKpiCardComponent, inputs: { label: 'Mensualité', value: 4200, valueText: '4 200 €' }, marked: '.lc-kpi-card__value' },
  { name: 'lc-timeline-bar', cmp: LcTimelineBarComponent, inputs: { label: 'Phases', description: 'Phases', segments: [{ id: 's', weight: 3, label: 'Phase Alpha', colorSlot: 1 }], startLabel: 'Début', endLabel: 'Fin' }, marked: '.lc-timeline-bar__entry > span:not(.lc-timeline-bar__marker), .lc-timeline-bar__bounds > span' },
  { name: 'lc-table', cmp: LcTableComponent, inputs: { caption: 'Lignes', columns, data: rows, trackBy: (row: { id: number }) => row.id }, marked: 'tbody td > span' },
  { name: 'lc-tree-table', cmp: LcTreeTableComponent, inputs: { caption: 'Arbre', columns, data: tree, trackBy: (row: { id: string }) => row.id, children: (row: { kids: unknown[] }) => row.kids }, marked: 'tbody td .lc-tree-table__content' },
  { name: 'lc-description-list', cmp: LcDescriptionListComponent, inputs: { items: [{ term: 'Terme A', value: 'Valeur A' }] }, marked: 'dd.lc-description-list__value' },
];

const VALUE = 'lc-reloading__value';
async function set(fixture: ComponentFixture<unknown>, inputs: Record<string, unknown>) {
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
}

describe.each(cases)('reflet de rechargement : $name', (c) => {
  it('pose la classe sur les zones de texte en stale, la retire ensuite, et pose lc-reloading sur l\'hôte', async () => {
    const fixture = TestBed.createComponent(c.cmp);
    await set(fixture, c.inputs);
    const host = fixture.nativeElement as HTMLElement;
    const marked = () => [...host.querySelectorAll(c.marked)];
    expect(marked().length).toBeGreaterThan(0);
    expect(marked().every((el) => !el.classList.contains(VALUE))).toBe(true);

    await set(fixture, { stale: true });
    expect(host.classList).toContain('lc-reloading');
    expect(marked().every((el) => el.classList.contains(VALUE))).toBe(true);

    await set(fixture, { stale: false });
    expect(host.classList).not.toContain('lc-reloading');
    expect(host.querySelector(`.${VALUE}`)).toBeNull();
  });

  it('ne pose pas la classe quand la donnée est en squelette (undefined)', async () => {
    const fixture = TestBed.createComponent(c.cmp);
    const blank = Object.fromEntries(Object.keys(c.inputs).filter((k) => ['value', 'valueText', 'segments', 'data', 'items'].includes(k)).map((k) => [k, undefined]));
    await set(fixture, { ...c.inputs, ...blank, stale: true });
    expect((fixture.nativeElement as HTMLElement).querySelector(`.${VALUE}`)).toBeNull();
  });
});

describe('reflet de rechargement : lc-table, groupes et totaux', () => {
  it('marque aussi les cellules de totaux et de sous-totaux, dans un span de la largeur du texte', async () => {
    const fixture = TestBed.createComponent(LcTableComponent);
    const data = [{ id: 1, g: 'A', n: 1 }, { id: 2, g: 'A', n: 2 }];
    await set(fixture, {
      caption: 'Lignes', trackBy: (row: { id: number }) => row.id, data, stale: true,
      columns: [{ id: 'g', header: 'G', value: (row: { g: string }) => row.g }, { id: 'n', header: 'N', value: (row: { n: number }) => row.n, summary: 'sum' }],
      groupBy: { key: (row: { g: string }) => row.g, label: (key: string) => key },
      footer: 'sum',
    });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('tbody td > span.lc-reloading__value').length).toBeGreaterThan(0);
    expect(host.querySelectorAll('tfoot td > span.lc-reloading__value').length).toBeGreaterThan(0);
    expect(host.querySelectorAll('td.lc-reloading__value').length).toBe(0);
  });
});
