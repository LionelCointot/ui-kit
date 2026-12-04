import { Component, signal } from '@angular/core';
import { FormField, FormRoot, applyEach, form, required } from '@angular/forms/signals';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent, lcShake } from '@lionelcointot/ui-angular';
import { LcCellDirective, LcCardTitleDirective, LcTableComponent, type LcTableColumn } from '@lionelcointot/ui-angular/data';
import { LcFormErrorsDirective, LcFormFieldComponent, LcInputDirective } from '@lionelcointot/ui-angular/forms';
import { LcCardComponent, LcCardHeaderComponent } from '@lionelcointot/ui-angular/layout';

/**
 * Harnais de docs/specs/2026-12-erreur-de-formulaire.md (CA-1, 2, 4, 5, 7, 8, 14), piloté par tools/qa/form-errors-browser.mjs.
 * Disposition : `button#submit` « Valider » tout en haut, 1600 px de vide, `lc-card#card` repliable repliée (champ « Nom », `lc-form-field#ff-name`, vide donc invalide),
 * 400 px de vide, `lc-table#table` en cartes toutes repliées (lignes r1, r2, r3 ; champ « Quantité » `lc-form-field#ff-qty-<clé>` ; r2 vide donc invalide), 1600 px de vide.
 * `div#probe` : élément témoin de `lc-shake` et de `lcShake`.
 * `window.__qa` : `expanded()` (état de la carte), `collapsed()` (clés repliées du tableau), `fill()` rend le formulaire valide, `shake(el)` = lcShake,
 *   `shaken` (ids des `lc-form-field` ou éléments dont l'animation `lc-shake` a démarré, dans l'ordre), `scrolls` (nombre d'appels de scrollIntoView), `submits` (actions appelées).
 */
interface Row { id: string; qty: string }
interface Model { name: string; rows: Row[] }
const COLUMNS: readonly LcTableColumn<Row>[] = [{ id: 'qty', header: 'Quantité', value: (r) => r.qty }];

@Component({
  selector: 'lc-qa-form-errors',
  imports: [FormRoot, FormField, LcFormErrorsDirective, LcFormFieldComponent, LcInputDirective, LcButtonComponent, LcCardComponent, LcCardHeaderComponent, LcTableComponent, LcCellDirective, LcCardTitleDirective],
  template: `
    <form [formRoot]="f">
      <button lcButton id="submit" type="submit">Valider</button>
      <div id="probe" style="inline-size: 6rem; block-size: 2rem; margin-block-start: 1rem">Témoin</div>
      <div style="block-size: 1600px"></div>
      <lc-card id="card" collapsible [(expanded)]="expanded">
        <lc-card-header title="Identité" />
        <lc-form-field id="ff-name" label="Nom"><input lcInput [formField]="f.name" /></lc-form-field>
      </lc-card>
      <div style="block-size: 400px"></div>
      <lc-table id="table" cards caption="Lignes" [data]="model().rows" [columns]="columns" [trackBy]="trackBy" [(collapsedRows)]="collapsed">
        <ng-template lcCardTitle let-row>Ligne {{ row.id }}</ng-template>
        <ng-template lcCell="qty" let-row><lc-form-field [id]="'ff-qty-' + row.id" label="Quantité"><input lcInput [formField]="rowField(row)" /></lc-form-field></ng-template>
      </lc-table>
      <div style="block-size: 1600px"></div>
    </form>`,
})
class QaFormErrorsComponent {
  protected readonly columns = COLUMNS;
  protected readonly trackBy = (r: Row) => r.id;
  protected readonly expanded = signal(false);
  protected readonly collapsed = signal<ReadonlySet<unknown>>(new Set(['r1', 'r2', 'r3']));
  protected readonly model = signal<Model>({ name: '', rows: [{ id: 'r1', qty: '1' }, { id: 'r2', qty: '' }, { id: 'r3', qty: '3' }] });
  protected readonly f = form(this.model, (p) => {
    required(p.name, { message: 'Nom requis' });
    applyEach(p.rows, (r) => required(r.qty, { message: 'Quantité requise' }));
  }, { submission: { action: async () => { this.qa.submits += 1; return undefined; } } });
  protected rowField(row: Row) { return this.f.rows[this.model().rows.findIndex((r) => r.id === row.id)].qty; }

  private readonly qa = ((window as unknown as { __qa: unknown }).__qa = {
    expanded: () => this.expanded(),
    collapsed: () => [...this.collapsed()],
    fill: () => this.model.set({ name: 'Ada', rows: this.model().rows.map((r) => ({ ...r, qty: r.qty || '2' })) }),
    shake: (el: Element) => lcShake(el as HTMLElement),
    shaken: [] as string[],
    scrolls: 0,
    submits: 0,
  }) as { shaken: string[]; scrolls: number; submits: number };

  constructor() {
    document.addEventListener('animationstart', (e) => { const t = e.target as HTMLElement; if (t.classList.contains('lc-shake')) this.qa.shaken.push(t.id); }, true);
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element, arg?: boolean | ScrollIntoViewOptions) { (window as unknown as { __qa: { scrolls: number } }).__qa.scrolls += 1; return original.call(this, arg as ScrollIntoViewOptions); };
  }
}

const meta: Meta = {
  title: 'QA/Forms/Form errors',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [QaFormErrorsComponent] })],
  render: () => ({ template: `<lc-qa-form-errors />` }),
};
export default meta;
export const Acceptance: StoryObj = {};
