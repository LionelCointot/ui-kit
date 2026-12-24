import { ChangeDetectionStrategy, Component, inject, input, model } from '@angular/core';
import { LC_LABELS, LcLabels } from '@lionelcointot/ui-angular';
import { LC_EMPTY_QUERY, LcDataColumn, LcDataSource, LcTableQuery } from '../data-table/data-table-model';
import { LcDataTableComponent } from '../data-table/data-table.component';
import { LC_FILTER_BAR } from './filter-bar.token';

/** Les textes du tableau, sauf ceux qui parlent de tableau ou de lignes. */
function barLabels(): LcLabels {
  const labels = inject(LC_LABELS, { skipSelf: true });
  return { ...labels, dataTable: { ...labels.dataTable, ...labels.dataTable.bar } };
}

/**
 * Filtres sans tableau, au-dessus d'un contenu quelconque (cartes, tuiles, graphique) : un bouton par colonne qui a un `filter`, qui ouvre
 * le menu de l'entonnoir de `lc-data-table`, puis les pastilles, « Tout effacer » et le nombre de résultats. Sous 768 px : bouton
 * « Filtres (N) » et même feuille que le tableau. La page reçoit les choix par `[(query)]` (le même signal peut servir un tableau)
 * et filtre son contenu, par exemple avec `filterRows(rows, columns, query.filters)`.
 */
@Component({
  selector: 'lc-filter-bar',
  imports: [LcDataTableComponent],
  providers: [{ provide: LC_FILTER_BAR, useValue: true }, { provide: LC_LABELS, useFactory: barLabels }],
  template: `<lc-data-table caption="" chips="always" [source]="source()" [columns]="columns()" [trackBy]="trackBy" [(query)]="query" />`,
  styles: ':host { display: block; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LcFilterBarComponent<T> {
  /** Lignes locales ou source serveur : valeurs distinctes et nombre de résultats. */
  readonly source = input.required<LcDataSource<T> | readonly T[]>();
  /** Champs : seules les colonnes avec `filter` ont un bouton. */
  readonly columns = input.required<readonly LcDataColumn<T>[]>();
  /** Choix cochés ; `sort` est conservé tel quel. */
  readonly query = model<LcTableQuery>(LC_EMPTY_QUERY);

  /** La barre n'affiche aucune ligne. */
  protected readonly trackBy = (row: T) => row;
}
