import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent, LcTruncateDirective } from '@lionelcointot/ui-angular';
import { LcBadgeComponent } from '@lionelcointot/ui-angular/feedback';
import { LcActivityFeedComponent, LcActivityItemComponent, LcCardActionDirective, LcCardSummaryDirective, LcCardTitleDirective, LcCellDirective, LcDataTableComponent, LcTableComponent, LcTreeTableComponent } from '@lionelcointot/ui-angular/data';

/**
 * Support de docs/specs/2026-12-textes-longs-et-alignement.md (passe 2 : CA-11, CA-12, CA-16), piloté par tools/qa/textes-longs-browser.mjs (Acceptance) et tools/qa/storybook-browser.mjs perf (Perf).
 * Acceptance, un seul exemplaire de chaque composant, tous les textes sont longs :
 * `lc-data-table#dt` (colonnes `name` 12rem, `note` 10rem, `address` 10rem `wrap: true`, `free` sans largeur, `tpl` 12rem avec un modèle `lcCell` : `.tplbox` = badge + `.tpltext` en lcTruncate, `head` 6rem à en-tête long),
 * `lc-data-table#dtmin` dans 20rem (6 colonnes sans `width` ni `minWidth`), `lc-table#tc` (cartes, titre `.title` SANS lcTruncate, action `button.act`) dans 22rem,
 * `lc-tree-table#tt` dans 22rem (colonne `tpl` avec un modèle `lcCell`), `ol#af` (lcActivityFeed) dans 20rem.
 * Perf : `window.__qa.show('wrap' | 'cut' | 'span' | 'plain' | 'none')` monte un `lc-data-table` de 2000 lignes × 6 colonnes, toutes `wrap: true` ou toutes coupées (même page, même données) ; `span` : modèles `lcCell` dont le contenu est seulement `<span class="lc-truncate">`, sans directive (préalable de 5.5).
 */
const LONG = 'Assemblée générale extraordinaire de la copropriété Les Tilleuls, résolution sur le ravalement des façades';
interface Row { id: number; name: string; note: string; address: string; free: string; tpl: string; head: string }
const rows: Row[] = [1, 2, 3].map((id) => ({ id, name: `${id} ${LONG}`, note: `${id} ${LONG}`, address: `${id} ${LONG}`, free: `${id} ${LONG}`, tpl: LONG, head: 'oui' }));
const columns = [
  { id: 'name', header: 'Objet', width: '12rem', value: (r: Row) => r.name },
  { id: 'note', header: 'Note', width: '10rem', value: (r: Row) => r.note },
  { id: 'address', header: 'Adresse', width: '10rem', wrap: true, value: (r: Row) => r.address },
  { id: 'free', header: 'Libre', value: (r: Row) => r.free },
  { id: 'tpl', header: 'Modèle', width: '12rem', value: (r: Row) => r.tpl },
  { id: 'head', header: 'Date de dernière modification du dossier de la copropriété', width: '6rem', value: (r: Row) => r.head },
];
const minColumns = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].map((id) => ({ id, header: id.toUpperCase(), value: (r: Row) => `${id}-${r.id}` }));
interface Node { id: string; name: string; tpl: string; kids?: Node[] }
const tree: Node[] = [{ id: 'a', name: LONG, tpl: LONG, kids: [{ id: 'a1', name: LONG, tpl: LONG }] }, { id: 'b', name: LONG, tpl: LONG }];
const treeColumns = [
  { id: 'name', header: 'Entité', value: (n: Node) => n.name },
  { id: 'tpl', header: 'Modèle', value: (n: Node) => n.tpl },
  { id: 'plain', header: 'Texte', value: (n: Node) => n.name },
];
const cardColumns = [{ id: 'name', header: 'Nom', width: '8rem', value: (r: Row) => r.name }, { id: 'act', header: 'Action', value: () => '' }];

const meta: Meta = {
  title: 'QA/Textes longs tableaux',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [LcDataTableComponent, LcTableComponent, LcTreeTableComponent, LcActivityFeedComponent, LcActivityItemComponent, LcCellDirective, LcCardTitleDirective, LcCardSummaryDirective, LcCardActionDirective, LcBadgeComponent, LcButtonComponent, LcTruncateDirective] })],
};
export default meta;

export const Acceptance: StoryObj = {
  render: () => ({
    props: { rows, columns, minColumns, tree, treeColumns, cardColumns, trackBy: (r: { id: unknown }) => r.id, children: (n: Node) => n.kids },
    template: `
      <lc-data-table id="dt" caption="Dossiers" [source]="rows" [columns]="columns" [trackBy]="trackBy">
        <ng-template lcCell="tpl" let-row><span class="tplbox" style="display:flex;gap:.5rem"><lc-badge style="flex:none">Neuf</lc-badge><span class="tpltext" lcTruncate>{{ row.tpl }}</span></span></ng-template>
      </lc-data-table>
      <div style="width:20rem;margin-block-start:2rem"><lc-data-table id="dtmin" caption="Colonnes libres" [source]="rows" [columns]="minColumns" [trackBy]="trackBy" /></div>
      <div style="width:22rem;margin-block-start:2rem">
        <lc-table id="tc" cards caption="Cartes" [data]="rows" [columns]="cardColumns" [trackBy]="trackBy">
          <ng-template lcCardTitle let-row><span class="title">{{ row.name }}</span></ng-template>
          <ng-template lcCardSummary let-row><span>{{ row.note }}</span></ng-template>
          <ng-template lcCell="act" lcCardAction let-row><button lcButton type="button" class="act">Action</button></ng-template>
        </lc-table>
      </div>
      <div style="width:22rem;margin-block-start:2rem">
        <lc-tree-table id="tt" caption="Arbre" [data]="tree" [columns]="treeColumns" [trackBy]="trackBy" [children]="children" expandAllInitially>
          <ng-template lcCell="tpl" let-node><span class="tplbox">{{ node.tpl }}</span></ng-template>
        </lc-tree-table>
      </div>
      <div style="width:20rem;margin-block-start:2rem">
        <ol lcActivityFeed id="af"><li lcActivityItem icon="check" heading="${LONG}" date="12 mars"><span class="payload">${LONG}, ${LONG}</span></li></ol>
      </div>`,
  }),
};

/** Sortable : `lc-data-table#st`, 6 lignes à textes longs et une colonne `rank` triable (la story « Textes longs » du produit n'a aucune colonne triable), pour prouver le passage tactile après un tri (5.5). */
const sortRows = [1, 2, 3, 4, 5, 6].map((id) => ({ id, name: `${id} ${LONG}`, rank: id }));
const sortColumns = [
  { id: 'name', header: 'Objet', width: '14rem', value: (r: (typeof sortRows)[number]) => r.name },
  { id: 'rank', header: 'Rang', width: '5rem', sortable: true, value: (r: (typeof sortRows)[number]) => String(r.rank) },
];
export const Sortable: StoryObj = {
  render: () => ({
    props: { sortRows, sortColumns, trackBy: (r: { id: unknown }) => r.id },
    template: `<lc-data-table id="st" caption="Dossiers triables" [source]="sortRows" [columns]="sortColumns" [trackBy]="trackBy" />`,
  }),
};

const PERF_ROWS = Array.from({ length: 2000 }, (_, i) => ({ id: i, c0: `Dossier ${i} de la copropriété Les Tilleuls`, c1: `Résolution ${i} sur le ravalement des façades`, c2: `Lot ${i}, bâtiment B, escalier 2, deuxième étage`, c3: `Syndic ${i} Harmonie Gestion, agence centrale`, c4: `Note ${i} : appel de fonds exceptionnel`, c5: `Référence ${i} du contrat d'entretien annuel` }));
type PerfRow = (typeof PERF_ROWS)[number];
const perfColumns = (wrap: boolean) => ['c0', 'c1', 'c2', 'c3', 'c4', 'c5'].map((id) => ({ id, header: id.toUpperCase(), width: '9rem', wrap, value: (r: PerfRow) => r[id as keyof PerfRow] }));

@Component({
  selector: 'lc-qa-perf',
  imports: [LcDataTableComponent, LcCellDirective],
  template: `
    @switch (kind()) {
      @case ('wrap') { <lc-data-table caption="Référence" [source]="rows" [columns]="wrapColumns" [trackBy]="trackBy" /> }
      @case ('cut') { <lc-data-table caption="Coupé" [source]="rows" [columns]="cutColumns" [trackBy]="trackBy" /> }
      @case ('span') {
        <lc-data-table caption="Classe seule" [source]="rows" [columns]="wrapColumns" [trackBy]="trackBy">
          <ng-template lcCell="c0" let-row><span class="lc-truncate">{{ row.c0 }}</span></ng-template>
          <ng-template lcCell="c1" let-row><span class="lc-truncate">{{ row.c1 }}</span></ng-template>
          <ng-template lcCell="c2" let-row><span class="lc-truncate">{{ row.c2 }}</span></ng-template>
          <ng-template lcCell="c3" let-row><span class="lc-truncate">{{ row.c3 }}</span></ng-template>
          <ng-template lcCell="c4" let-row><span class="lc-truncate">{{ row.c4 }}</span></ng-template>
          <ng-template lcCell="c5" let-row><span class="lc-truncate">{{ row.c5 }}</span></ng-template>
        </lc-data-table>
      }
      @case ('plain') {
        <lc-data-table caption="Modèles simples" [source]="rows" [columns]="wrapColumns" [trackBy]="trackBy">
          <ng-template lcCell="c0" let-row><span class="plain">{{ row.c0 }}</span></ng-template>
          <ng-template lcCell="c1" let-row><span class="plain">{{ row.c1 }}</span></ng-template>
          <ng-template lcCell="c2" let-row><span class="plain">{{ row.c2 }}</span></ng-template>
          <ng-template lcCell="c3" let-row><span class="plain">{{ row.c3 }}</span></ng-template>
          <ng-template lcCell="c4" let-row><span class="plain">{{ row.c4 }}</span></ng-template>
          <ng-template lcCell="c5" let-row><span class="plain">{{ row.c5 }}</span></ng-template>
        </lc-data-table>
      }
    }`,
})
class QaPerfComponent {
  protected readonly kind = signal<'wrap' | 'cut' | 'span' | 'plain' | 'none'>('none');
  protected readonly rows = PERF_ROWS;
  protected readonly wrapColumns = perfColumns(true);
  protected readonly cutColumns = perfColumns(false);
  protected readonly trackBy = (r: PerfRow) => r.id;
  constructor() {
    (window as unknown as { __qa: unknown }).__qa = { show: (kind: 'wrap' | 'cut' | 'span' | 'plain' | 'none') => this.kind.set(kind) };
  }
}

export const Perf: StoryObj = { decorators: [moduleMetadata({ imports: [QaPerfComponent] })], render: () => ({ template: '<lc-qa-perf />' }) };
