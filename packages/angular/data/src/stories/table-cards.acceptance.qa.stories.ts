import { Component, input, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcCardActionDirective, LcCardSummaryDirective, LcCardTitleDirective, LcCellDirective, LcTableComponent, type LcTableColumn } from '@lionelcointot/ui-angular/data';
import { LcFormFieldComponent, LcInputDirective } from '@lionelcointot/ui-angular/forms';
import { LcCardComponent, LcCardHeaderComponent } from '@lionelcointot/ui-angular/layout';

interface Row { id: string; title: string; summary: string; name: string; value: string; note: string; detail: string }
const row = (n: number, text = `Texte ${n}`): Row => ({ id: `r${n}`, title: `Ligne ${n}`, summary: `Résumé ${n}`, name: text, value: String(n), note: `Note ${n}`, detail: `Détail ${n}` });
const COLUMNS: readonly LcTableColumn<Row>[] = [
  { id: 'name', header: 'Nom', width: '8rem', value: (r) => r.name },
  { id: 'value', header: 'Valeur', width: '6rem', value: (r) => r.value },
  { id: 'note', header: 'Note', width: '10rem', value: (r) => r.note },
  { id: 'detail', header: 'Détail', width: '10rem', value: (r) => r.detail },
  { id: 'remove', header: 'Retirer', value: () => '' },
];

/**
 * Harnais d'acceptation de 2026-12-cartes-repliables-dans-le-tableau.md (T0a : mouvement) : un `lc-table` en cartes dans un `div` de largeur pilotée
 * (`window.__qa.setWidth`), et à côté un `lc-card` repliable en élévation 1, sans résumé, replié au départ, aux mêmes champs.
 * `window.__qa` : `events` (les `collapsedRows` reçus, en listes de clés), `setWidth(px)`, `addRow()`, `load(n)`, `setCollapsed(clés)`, `keys()`.
 * Ne dépend d'aucun comportement du composant : tout est lu côté script par le contrat de structure de la spec (5.3).
 */
@Component({
  selector: 'lc-qa-table-cards',
  imports: [LcTableComponent, LcCellDirective, LcCardTitleDirective, LcCardSummaryDirective, LcCardActionDirective, LcFormFieldComponent, LcInputDirective, LcButtonComponent, LcCardComponent, LcCardHeaderComponent],
  template: `
    <div id="qa-wrap" [style.width.px]="width()">
      <lc-table cards caption="Lignes" [data]="rows()" [columns]="columns" [trackBy]="trackBy" [collapsedRows]="collapsed()" (collapsedRowsChange)="onCollapsed($event)">
        <ng-template lcCardTitle let-row><span class="title">{{ row.title }}</span></ng-template>
        <ng-template lcCardSummary let-row><span class="summary">{{ row.summary }}</span></ng-template>
        <ng-template lcCell="name" let-row><lc-form-field label="Nom"><input lcInput [value]="row.name" /></lc-form-field></ng-template>
        <ng-template lcCell="value" let-row><lc-form-field label="Valeur"><input lcInput [value]="row.value" /></lc-form-field></ng-template>
        <ng-template lcCell="note" let-row><lc-form-field label="Note"><input lcInput [value]="row.note" /></lc-form-field></ng-template>
        <ng-template lcCell="detail" let-row><lc-form-field label="Détail"><input lcInput [value]="row.detail" /></lc-form-field></ng-template>
        <ng-template lcCell="remove" lcCardAction let-row><button lcButton type="button" [attr.aria-label]="'Retirer ' + row.title">Retirer</button></ng-template>
      </lc-table>
    </div>
    <div id="qa-card-wrap" style="inline-size: 24rem; margin-block-start: 1rem">
      <lc-card id="qa-card" collapsible [expanded]="false" elevation="1">
        <lc-card-header title="Carte du kit" />
        <lc-form-field label="Nom"><input lcInput value="Texte" /></lc-form-field>
        <lc-form-field label="Valeur"><input lcInput value="1" /></lc-form-field>
        <lc-form-field label="Note"><input lcInput value="Note" /></lc-form-field>
        <lc-form-field label="Détail"><input lcInput value="Détail" /></lc-form-field>
      </lc-card>
    </div>`,
})
class QaTableCardsComponent {
  readonly initialWidth = input(390);
  readonly collapsedAtStart = input<readonly string[]>([]);
  protected readonly width = signal(390);
  protected readonly rows = signal<readonly Row[]>([1, 2, 3, 4, 5].map((n) => row(n, n === 1 ? 'x'.repeat(120) : `Texte ${n}`)));
  protected readonly collapsed = signal<ReadonlySet<unknown>>(new Set());
  protected readonly columns = COLUMNS;
  protected readonly trackBy = (r: Row) => r.id;
  private count = 5;

  constructor() {
    queueMicrotask(() => {
      this.width.set(this.initialWidth());
      this.collapsed.set(new Set(this.collapsedAtStart()));
    });
    (window as unknown as { __qa: unknown }).__qa = {
      events: [] as string[][],
      setWidth: (px: number) => this.width.set(px),
      addRow: () => this.rows.update((rows) => [...rows, row(++this.count, '')]),
      load: (n: number) => { this.count = n; this.rows.set(Array.from({ length: n }, (_, i) => row(i + 1))); },
      setCollapsed: (keys: string[]) => this.collapsed.set(new Set(keys)),
      keys: () => this.rows().map((r) => r.id),
    };
  }

  protected onCollapsed(value: ReadonlySet<unknown>): void {
    this.collapsed.set(value);
    (window as unknown as { __qa: { events: string[][] } }).__qa.events.push([...value].map(String));
  }
}

const meta: Meta = {
  title: 'QA/Data/Table cards',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [QaTableCardsComponent] })],
};
export default meta;

/** Cinq lignes toutes ouvertes, conteneur de 390 px. */
export const Acceptance: StoryObj = { render: () => ({ template: '<lc-qa-table-cards />' }) };
/** La ligne 3 est repliée dès le montage. */
export const Collapsed: StoryObj = { render: () => ({ template: `<lc-qa-table-cards [collapsedAtStart]="['r3']" />` }) };
