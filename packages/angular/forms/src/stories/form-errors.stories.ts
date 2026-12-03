import { Component, signal } from '@angular/core';
import { FormField, FormRoot, applyEach, form, required } from '@angular/forms/signals';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fixedExample } from '@lc/storybook';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcCardTitleDirective, LcCellDirective, LcTableComponent, type LcTableColumn } from '@lionelcointot/ui-angular/data';
import { LcFormErrorsDirective, LcFormFieldComponent, LcInputDirective } from '@lionelcointot/ui-angular/forms';
import { LcCardComponent, LcCardHeaderComponent } from '@lionelcointot/ui-angular/layout';

interface Line { id: string; quantity: string }

@Component({
  selector: 'lc-form-errors-demo',
  imports: [FormRoot, FormField, LcFormErrorsDirective, LcFormFieldComponent, LcInputDirective, LcButtonComponent, LcCardComponent, LcCardHeaderComponent, LcTableComponent, LcCellDirective, LcCardTitleDirective],
  template: `
    <form [formRoot]="f" style="display: grid; gap: var(--lc-sys-space-4); inline-size: 24rem; max-inline-size: 100%">
      <lc-card collapsible [(expanded)]="expanded">
        <lc-card-header title="Identité" />
        <lc-form-field label="Nom"><input lcInput [formField]="f.name" /></lc-form-field>
      </lc-card>
      <lc-table cards caption="Lignes" [data]="model().lines" [columns]="columns" [trackBy]="trackBy" [(collapsedRows)]="collapsed">
        <ng-template lcCardTitle let-row>Ligne {{ row.id }}</ng-template>
        <ng-template lcCell="quantity" let-row>
          <lc-form-field label="Quantité"><input lcInput [formField]="lineField(row)" /></lc-form-field>
        </ng-template>
      </lc-table>
      <button lcButton type="submit">Valider</button>
    </form>`,
})
class FormErrorsDemoComponent {
  protected readonly columns: readonly LcTableColumn<Line>[] = [{ id: 'quantity', header: 'Quantité', value: (row) => row.quantity }];
  protected readonly trackBy = (row: Line) => row.id;
  protected readonly expanded = signal(false);
  protected readonly collapsed = signal<ReadonlySet<unknown>>(new Set(['1', '2']));
  protected readonly model = signal({ name: '', lines: [{ id: '1', quantity: '2' }, { id: '2', quantity: '' }] });
  protected readonly f = form(this.model, (path) => {
    required(path.name, { message: 'Le nom est obligatoire.' });
    applyEach(path.lines, (line) => required(line.quantity, { message: 'La quantité est obligatoire.' }));
  }, { submission: { action: async () => undefined } });

  protected lineField(row: Line) {
    return this.f.lines[this.model().lines.findIndex((line) => line.id === row.id)].quantity;
  }
}

/**
 * A refused submit opens what is collapsed, focuses the first field in error, scrolls it to the centre and shakes it (nothing moves under `prefers-reduced-motion`).
 * `formRoot` on the form is all it takes: the cards, rows and field messages come from the kit.
 *
 * Import: `import { LcFormErrorsDirective } from '@lionelcointot/ui-angular/forms';`
 */
const meta: Meta = {
  title: 'Forms/Form errors',
  decorators: [moduleMetadata({ imports: [FormErrorsDemoComponent] })],
};
export default meta;

/** The card and the second table row start collapsed and hold an empty required field: press "Valider". */
export const OnSubmit: StoryObj = {
  name: 'Erreur à la validation',
  parameters: fixedExample,
  render: () => ({ template: `<lc-form-errors-demo />` }),
};
