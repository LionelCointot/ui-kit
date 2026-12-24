import { Component } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import type { LcThemeColor } from '@lionelcointot/ui-angular';
import { LcCellDirective, LcKpiCardComponent, LcTableComponent, type LcTableColumn } from '@lionelcointot/ui-angular/data';
import { LcBadgeComponent, type LcStatusBadgeKind } from '@lionelcointot/ui-angular/feedback';
import { LcFileSlotComponent } from '@lionelcointot/ui-angular/forms';
import { LcCardComponent } from '@lionelcointot/ui-angular/layout';
import { LcNavItemComponent, LcNavListComponent } from '@lionelcointot/ui-angular/navigation';

interface Row { id: number; name: string; status: LcStatusBadgeKind; label: string }

/**
 * Harnais de docs/specs/2026-12-theme-relief-surfaces.md, § 16 (étiquettes creusées) : chaque ton, taille et variante de `lc-badge`, compteur du menu, statut dans une ligne
 * choisie, statut d'un emplacement de fichier et variation d'une carte de chiffres clés. Lu par `tools/qa/relief-badges-browser.mjs`.
 */
@Component({
  selector: 'lc-qa-badges-relief',
  imports: [LcBadgeComponent, LcCardComponent, LcCellDirective, LcFileSlotComponent, LcKpiCardComponent, LcNavItemComponent, LcNavListComponent, LcTableComponent],
  template: `
    <div style="display:grid;gap:var(--lc-sys-space-6);max-width:56rem;padding:var(--lc-sys-space-6)">
      <lc-card>
        <div id="statuses" style="display:grid;gap:var(--lc-sys-space-4)">
          @for (size of sizes; track size) {
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--lc-sys-space-2)">
              @for (item of statuses; track item.status) { <lc-badge [status]="item.status" [size]="size">{{ item.label }}</lc-badge> }
            </div>
          }
        </div>
      </lc-card>
      <lc-card>
        <div id="tones" style="display:grid;gap:var(--lc-sys-space-4)">
          @for (fill of fills; track fill) {
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--lc-sys-space-2)">
              @for (color of colors; track color) { <lc-badge [themeColor]="color" [fillMode]="fill">{{ color }}</lc-badge> }
            </div>
          }
        </div>
      </lc-card>
      <lc-table id="table" caption="Demandes" [data]="rows" [columns]="columns" [trackBy]="trackBy" selectable [selection]="selection">
        <ng-template lcCell="status" let-row><lc-badge [status]="row.status" size="small">{{ row.label }}</lc-badge></ng-template>
      </lc-table>
      <lc-nav-list id="nav" style="max-width:16rem">
        <a lcNavItem href="#one" icon="house" badge="3" [active]="true">Accueil</a>
        <a lcNavItem href="#two" icon="file-text" badge="12">Fichiers</a>
      </lc-nav-list>
      <div style="display:grid;gap:var(--lc-sys-space-4);grid-template-columns:repeat(2,1fr)">
        <lc-kpi-card label="Traitées" [value]="42" format="integer" [delta]="{ value: 4, format: 'integer', trend: 'up', sentiment: 'positive' }" />
        <lc-kpi-card label="En retard" [value]="7" format="integer" [delta]="{ value: 2, format: 'integer', trend: 'up', sentiment: 'negative' }" />
      </div>
      <lc-file-slot label="Justificatif" />
    </div>`,
})
class BadgesReliefHarnessComponent {
  protected readonly sizes = ['small', 'medium', 'large'] as const;
  protected readonly fills = ['flat', 'solid', 'outline'] as const;
  protected readonly colors: readonly LcThemeColor[] = ['neutral', 'primary', 'secondary', 'success', 'warning', 'error', 'highlight'];
  protected readonly statuses: readonly { status: LcStatusBadgeKind; label: string }[] = [
    { status: 'neutral', label: 'Reçue' }, { status: 'info', label: 'Lue' }, { status: 'success', label: 'Ouverte' },
    { status: 'warning', label: 'À compléter' }, { status: 'error', label: 'Urgente' }, { status: 'highlight', label: 'Prise en charge' },
  ];
  protected readonly rows: readonly Row[] = [{ id: 1, name: 'Première', status: 'error', label: 'Urgente' }, { id: 2, name: 'Deuxième', status: 'neutral', label: 'Reçue' }, { id: 3, name: 'Troisième', status: 'success', label: 'Ouverte' }];
  protected readonly columns: LcTableColumn<Row>[] = [{ id: 'name', header: 'Demande', value: (row) => row.name }, { id: 'status', header: 'Statut', value: (row) => row.label }];
  protected readonly trackBy = (row: Row): number => row.id;
  protected readonly selection: ReadonlySet<unknown> = new Set([1, 2]);
}

const meta: Meta<BadgesReliefHarnessComponent> = {
  title: 'QA/Badges relief',
  component: BadgesReliefHarnessComponent,
  tags: ['!autodocs'],
};
export default meta;

export const Acceptance: StoryObj<BadgesReliefHarnessComponent> = {};
