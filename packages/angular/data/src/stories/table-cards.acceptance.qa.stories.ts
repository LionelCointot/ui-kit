import { Component, Injector, computed, inject, input, runInInjectionContext, signal, type WritableSignal } from '@angular/core';
import { FormField, form, required, type FieldTree } from '@angular/forms/signals';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';
import { LcCardActionDirective, LcCardSummaryDirective, LcCardTitleDirective, LcCellDirective, LcTableComponent, type LcSort, type LcTableColumn } from '@lionelcointot/ui-angular/data';
import { LcComboboxComponent, LcFormFieldComponent, LcInputDirective } from '@lionelcointot/ui-angular/forms';
import { LcCardComponent, LcCardHeaderComponent } from '@lionelcointot/ui-angular/layout';
import { LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective } from '@lionelcointot/ui-angular/navigation';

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

interface Model { name: string; value: string; note: string; detail: string }
interface RichRow { id: string; title: string; summary: string; free: string; fail: WritableSignal<boolean>; f: FieldTree<Model> }
const CHOICES = ['Alpha', 'Bravo', 'Charlie'];
const RICH_COLUMNS = (select: boolean): readonly LcTableColumn<RichRow>[] => [
  { id: 'name', header: 'Nom', width: '8rem', value: (r) => r.f.name().value(), sortable: select, sticky: select ? 'start' : undefined },
  { id: 'value', header: 'Valeur', width: '6rem', value: (r) => r.f.value().value() },
  { id: 'note', header: 'Note', width: '10rem', value: (r) => r.f.note().value() },
  { id: 'detail', header: 'Détail', width: '10rem', value: (r) => r.f.detail().value() },
  { id: 'choice', header: 'Choix', width: '10rem', value: () => '' },
  { id: 'free', header: 'Libre', width: '8rem', value: (r) => r.free },
  { id: 'remove', header: 'Retirer', value: () => '' },
];

/**
 * Harnais riche (T0b) : cinq lignes aux champs Signal Forms dans `lc-form-field` (la 1 au contenu long, la 2 en erreur, la 4 repliée dès le montage), un `lc-combobox`, une cellule sans
 * `lc-form-field` (colonne « Libre »), une action en bouton à icône seule qui retire sa ligne, un `lc-card` repliable en élévation 1 à côté. Les lignes ajoutées par `addRow` ont un champ requis vide jamais touché.
 * `window.__qa` : `events` (collapsedRows reçus), `sorts`, `selections`, `setWidth(px)`, `addRow()`, `removeRow(clé)`, `reduceTo(n)`, `load(n)`, `setCollapsed(clés)`, `setError(clé, bool)`,
 * `touchAll()`, `setSort(colonne, sens | null)`, `setSelection(clés)`, `setCaptionHidden(bool)`, `setLoading(bool)`, `setEmpty(bool)`, `keys()`.
 * Entrées : `select` (cases, tri sur « Nom », colonne « Nom » collante, `stickyHeader`), `cards` (faux : le même tableau sans le mode), `summary` (faux : aucun gabarit de résumé).
 */
@Component({
  selector: 'lc-qa-table-cards-rich',
  imports: [LcTableComponent, LcCellDirective, LcCardTitleDirective, LcCardSummaryDirective, LcCardActionDirective, LcFormFieldComponent, LcInputDirective, FormField, LcComboboxComponent, LcButtonComponent, LcIconComponent, LcCardComponent, LcCardHeaderComponent],
  template: `
    <div id="qa-wrap" [style.width.px]="width()">
      <lc-table [cards]="cards()" [selectable]="select()" [stickyHeader]="select()" caption="Lignes" [captionHidden]="captionHidden()" [loading]="loading()" [data]="empty() ? [] : rows()" [columns]="columns()" [trackBy]="trackBy"
        [collapsedRows]="collapsed()" (collapsedRowsChange)="onCollapsed($event)" [sort]="sort()" (sortChange)="onSort($event)" [selection]="selection()" (selectionChange)="onSelection($event)">
        <ng-template lcCardTitle let-row><span class="title">{{ row.title }}</span></ng-template>
        @if (summary()) {
          <ng-template lcCardSummary let-row><span class="summary">{{ row.summary }}</span></ng-template>
        }
        <ng-template lcCell="name" let-row><lc-form-field label="Nom" [errors]="row.fail() ? ['Valeur refusée'] : []"><input lcInput [formField]="row.f.name" /></lc-form-field></ng-template>
        <ng-template lcCell="value" let-row><lc-form-field label="Valeur"><input lcInput [formField]="row.f.value" /></lc-form-field></ng-template>
        <ng-template lcCell="note" let-row><lc-form-field label="Note"><input lcInput [formField]="row.f.note" /></lc-form-field></ng-template>
        <ng-template lcCell="detail" let-row><lc-form-field label="Détail"><input lcInput [formField]="row.f.detail" /></lc-form-field></ng-template>
        <ng-template lcCell="choice" let-row><lc-form-field label="Choix"><lc-combobox [options]="choices" [displayWith]="same" [trackBy]="same" /></lc-form-field></ng-template>
        <ng-template lcCell="remove" lcCardAction let-row>
          <button lcButton iconOnly type="button" [attr.aria-label]="'Retirer ' + row.title" (click)="removeRow(row.id)"><lc-icon name="trash-2" /></button>
        </ng-template>
      </lc-table>
    </div>
    <div style="inline-size: 24rem; margin-block-start: 1rem">
      <lc-card id="qa-card" collapsible [expanded]="false" elevation="1">
        <lc-card-header title="Carte du kit" />
        <lc-form-field label="Nom"><input lcInput value="Texte" /></lc-form-field>
      </lc-card>
    </div>`,
})
class QaTableCardsRichComponent {
  readonly select = input(false);
  readonly cards = input(true);
  readonly summary = input(true);
  readonly collapsedAtStart = input<readonly string[]>(['r4']);
  private readonly injector = inject(Injector);
  protected readonly width = signal(390);
  protected readonly captionHidden = signal(false);
  protected readonly loading = signal(false);
  protected readonly empty = signal(false);
  protected readonly rows = signal<readonly RichRow[]>([]);
  protected readonly collapsed = signal<ReadonlySet<unknown>>(new Set());
  protected readonly sort = signal<LcSort | null>(null);
  protected readonly selection = signal<ReadonlySet<unknown>>(new Set());
  protected readonly choices = CHOICES;
  protected readonly same = (s: string) => s;
  protected readonly trackBy = (r: RichRow) => r.id;
  private count = 0;
  protected readonly columns = computed(() => RICH_COLUMNS(this.select()));

  private make(n: number, text: string, fail = false): RichRow {
    const f = runInInjectionContext(this.injector, () => form(signal<Model>({ name: text, value: String(n), note: `Note ${n}`, detail: `Détail ${n}` }), (p) => required(p.name, { message: 'Obligatoire' })));
    return { id: `r${n}`, title: `Ligne ${n}`, summary: `Résumé ${n}`, free: `Libre ${n}`, fail: signal(fail), f };
  }

  constructor() {
    this.rows.set([1, 2, 3, 4, 5].map((n) => this.make(n, n === 1 ? 'x'.repeat(120) : `Texte ${n}`, n === 2)));
    this.count = 5;
    queueMicrotask(() => this.collapsed.set(new Set(this.collapsedAtStart())));
    const find = (key: string) => this.rows().find((r) => r.id === key);
    (window as unknown as { __qa: unknown }).__qa = {
      events: [] as string[][], sorts: [] as unknown[], selections: [] as string[][],
      setWidth: (px: number) => this.width.set(px),
      addRow: () => this.rows.update((rows) => [...rows, this.make(++this.count, '')]),
      removeRow: (key: string) => this.rows.update((rows) => rows.filter((r) => r.id !== key)),
      reduceTo: (n: number) => this.rows.update((rows) => rows.slice(0, n)),
      load: (n: number) => { this.count = n; this.rows.set(Array.from({ length: n }, (_, i) => this.make(i + 1, `Texte ${i + 1}`))); },
      setCollapsed: (keys: string[]) => this.collapsed.set(new Set(keys)),
      setError: (key: string, on: boolean) => find(key)?.fail.set(on),
      touchAll: () => this.rows().forEach((r) => r.f().markAsTouched()),
      setSort: (columnId: string, direction: 'asc' | 'desc' | null) => this.sort.set(direction ? { columnId, direction } : null),
      setSelection: (keys: string[]) => this.selection.set(new Set(keys)),
      setCaptionHidden: (on: boolean) => this.captionHidden.set(on),
      setLoading: (on: boolean) => this.loading.set(on),
      setEmpty: (on: boolean) => this.empty.set(on),
      keys: () => this.rows().map((r) => r.id),
    };
  }

  private record(list: 'events' | 'sorts' | 'selections', value: unknown): void {
    (window as unknown as Record<'__qa', Record<string, unknown[]>>).__qa[list].push(value);
  }
  protected onCollapsed(value: ReadonlySet<unknown>): void { this.collapsed.set(value); this.record('events', [...value].map(String)); }
  protected onSort(value: LcSort | null): void { this.sort.set(value); this.record('sorts', value); }
  protected onSelection(value: ReadonlySet<unknown>): void { this.selection.set(value); this.record('selections', [...value].map(String)); }
  protected removeRow(key: string): void { this.rows.update((rows) => rows.filter((r) => r.id !== key)); }
}

/** `width` n'est qu'une largeur préférée (le tableau fait 100 %, le texte passe à la ligne) : un texte en espaces insécables, sans point de coupure, force le défilement horizontal. */
const wide = (text: string): string => text.replaceAll(' ', ' ').padEnd(26, ' ');
const WIDE_COLUMNS:readonly LcTableColumn<Row>[] = [
  { id: 'name', header: 'Nom', width: '12rem', value: (r) => wide(r.name) },
  { id: 'remove', header: 'Retirer', width: '12rem', value: () => '' },
  { id: 'value', header: 'Valeur', width: '12rem', value: (r) => wide(r.value) },
  { id: 'note', header: 'Note', width: '12rem', value: (r) => wide(r.note) },
  { id: 'detail', header: 'Détail', width: '12rem', value: (r) => wide(r.detail) },
  { id: 'title', header: 'Titre', width: '12rem', value: (r) => wide(r.title) },
];

/**
 * Harnais de CA-55 (D14) : six colonnes de 12rem (1 152 px : plus que 900, moins que 1 280), la colonne « Retirer » déclarée en deuxième ; `action` (faux : aucun `lcCardAction`), `select` (cases).
 * `window.__qa` : `setWidth(px)`, `setSelection(clés)`.
 */
@Component({
  selector: 'lc-qa-table-cards-action',
  imports: [LcTableComponent, LcCellDirective, LcCardTitleDirective, LcCardActionDirective, LcButtonComponent, LcFormFieldComponent, LcInputDirective],
  template: `
    <div id="qa-wrap" [style.width.px]="width()">
      <lc-table [cards]="cards()" [selectable]="select()" caption="Lignes" [data]="rows" [columns]="columns()" [trackBy]="trackBy" [selection]="selection()" (selectionChange)="selection.set($event)">
        <ng-template lcCardTitle let-row><span class="title">{{ row.title }}</span></ng-template>
        @if (fields()) {
          <ng-template lcCell="name" let-row><lc-form-field label="Nom"><input lcInput [value]="row.name" /></lc-form-field></ng-template>
          <ng-template lcCell="value" let-row><lc-form-field label="Valeur"><input lcInput [value]="row.value" /></lc-form-field></ng-template>
          <ng-template lcCell="note" let-row><lc-form-field label="Note"><input lcInput [value]="row.note" /></lc-form-field></ng-template>
          <ng-template lcCell="detail" let-row><lc-form-field label="Détail"><input lcInput [value]="row.detail" /></lc-form-field></ng-template>
          <ng-template lcCell="title" let-row><lc-form-field label="Titre"><input lcInput [value]="row.title" /></lc-form-field></ng-template>
        }
        @if (action()) {
          <ng-template lcCell="remove" lcCardAction let-row><button lcButton type="button" [attr.aria-label]="'Retirer ' + row.title">Retirer</button></ng-template>
        } @else {
          <ng-template lcCell="remove" let-row><button lcButton type="button" [attr.aria-label]="'Retirer ' + row.title">Retirer</button></ng-template>
        }
      </lc-table>
    </div>`,
})
class QaTableCardsActionComponent {
  readonly action = input(true);
  readonly select = input(false);
  readonly cards = input(true);
  readonly fields = input(false);
  protected readonly width = signal(1280);
  protected readonly selection = signal<ReadonlySet<unknown>>(new Set());
  protected readonly rows = [1, 2, 3].map((n) => row(n));
  /** Avec des champs : 16rem par colonne, pour que les libellés masqués (position absolue, hors du défilement) tombent au-delà d'une fenêtre de 900 px. */
  protected readonly columns = computed(() => (this.fields() ? WIDE_COLUMNS.map((c) => ({ ...c, width: '16rem' })) : WIDE_COLUMNS));
  protected readonly trackBy = (r: Row) => r.id;

  constructor() {
    (window as unknown as { __qa: unknown }).__qa = {
      setWidth: (px: number) => this.width.set(px),
      setSelection: (keys: string[]) => this.selection.set(new Set(keys)),
    };
  }
}

/**
 * Harnais de CA-57 (D16) : trois champs de 16rem (plus larges que 900 px : la cellule d'action est collante) et une action ; la ligne 2 a un champ en erreur (message affiché, ligne plus haute).
 * `kind` : `small` (icône seule `small`), `medium` (icône seule moyenne, témoin), `menu` (déclencheur de menu `small` seul, avec deux items). `window.__qa` : `setWidth(px)`, `picked` (items cliqués).
 */
@Component({
  selector: 'lc-qa-table-cards-small',
  imports: [LcTableComponent, LcCellDirective, LcCardTitleDirective, LcCardActionDirective, LcButtonComponent, LcIconComponent, LcFormFieldComponent, LcInputDirective, LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective],
  template: `
    <div id="qa-wrap" [style.width.px]="width()">
      <lc-table cards caption="Lignes" [data]="rows" [columns]="columns" [trackBy]="trackBy">
        <ng-template lcCardTitle let-row><span class="title">{{ row.title }}</span></ng-template>
        <ng-template lcCell="name" let-row><lc-form-field label="Nom" [errors]="row.id === 'r2' ? ['Valeur refusée'] : []"><input lcInput [value]="row.name" /></lc-form-field></ng-template>
        <ng-template lcCell="value" let-row><lc-form-field label="Valeur"><input lcInput [value]="row.value" /></lc-form-field></ng-template>
        <ng-template lcCell="note" let-row><lc-form-field label="Note"><input lcInput [value]="row.note" /></lc-form-field></ng-template>
        <ng-template lcCell="remove" lcCardAction let-row>
          @switch (kind()) {
            @case ('medium') { <button lcButton iconOnly fillMode="flat" themeColor="neutral" type="button" [attr.aria-label]="'Retirer ' + row.title"><lc-icon name="trash-2" /></button> }
            @case ('menu') {
              <button lcButton iconOnly fillMode="flat" themeColor="neutral" size="small" type="button" [lcMenuTriggerFor]="menu" [attr.aria-label]="'Autres actions ' + row.title"><lc-icon name="ellipsis-vertical" /></button>
              <lc-menu #menu ariaLabel="Autres actions">
                <button lcMenuItem (click)="pick(row.id + ':renommer')">Renommer</button>
                <button lcMenuItem (click)="pick(row.id + ':supprimer')">Supprimer</button>
              </lc-menu>
            }
            @default { <button lcButton iconOnly fillMode="flat" themeColor="neutral" size="small" type="button" [attr.aria-label]="'Retirer ' + row.title"><lc-icon name="trash-2" /></button> }
          }
        </ng-template>
      </lc-table>
    </div>`,
})
class QaTableCardsSmallComponent {
  readonly kind = input<'small' | 'medium' | 'menu'>('small');
  protected readonly width = signal(900);
  protected readonly rows = [1, 2, 3].map((n) => row(n));
  protected readonly columns: readonly LcTableColumn<Row>[] = [
    { id: 'name', header: 'Nom', width: '16rem', value: (r) => r.name },
    { id: 'value', header: 'Valeur', width: '16rem', value: (r) => r.value },
    { id: 'note', header: 'Note', width: '16rem', value: (r) => r.note },
    { id: 'remove', header: 'Action', value: () => '' },
  ];
  protected readonly trackBy = (r: Row) => r.id;
  private readonly picked: string[] = [];

  constructor() {
    (window as unknown as { __qa: unknown }).__qa = { setWidth: (px: number) => this.width.set(px), picked: this.picked };
  }
  protected pick(value: string): void { this.picked.push(value); }
}

const meta: Meta = {
  title: 'QA/Data/Table cards',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [QaTableCardsComponent, QaTableCardsRichComponent, QaTableCardsActionComponent, QaTableCardsSmallComponent]})],
};
export default meta;

/** Cinq lignes toutes ouvertes, conteneur de 390 px. */
export const Acceptance: StoryObj = { render: () => ({ template: '<lc-qa-table-cards />' }) };
/** La ligne 3 est repliée dès le montage. */
export const Collapsed: StoryObj = { render: () => ({ template: `<lc-qa-table-cards [collapsedAtStart]="['r3']" />` }) };
/** Harnais riche, cartes, 390 px : lignes 1 (texte long), 2 (en erreur), 4 (repliée). */
export const Form: StoryObj = { render: () => ({ template: '<lc-qa-table-cards-rich />' }) };
/** Harnais riche avec cases, tri sur « Nom », colonne « Nom » collante et `stickyHeader`. */
export const Select: StoryObj = { render: () => ({ template: '<lc-qa-table-cards-rich [select]="true" />' }) };
/** Le même tableau sans le mode `cards`. */
export const NoCards: StoryObj = { render: () => ({ template: '<lc-qa-table-cards-rich [cards]="false" />' }) };
/** CA-55 : colonne d'action déclarée en deuxième, six colonnes de 14rem, cases. */
export const ActionNotLast: StoryObj = { render: () => ({ template: '<lc-qa-table-cards-action [select]="true" />' }) };
/** CA-55 : même harnais sans `lcCardAction` (l'ordre des cellules reste celui de `columns`). */
export const ActionNone: StoryObj = { render: () => ({ template: '<lc-qa-table-cards-action [action]="false" />' }) };
/** CA-56 : cinq champs de saisie à `width` déclarée (12rem), plus l'action ; cartes. */
export const WidthMinimum: StoryObj = { render: () => ({ template: '<lc-qa-table-cards-action [fields]="true" />' }) };
/** CA-56 : même harnais sans `cards`. */
export const WidthMinimumNoCards: StoryObj = { render: () => ({ template: '<lc-qa-table-cards-action [fields]="true" [cards]="false" />' }) };
/** CA-57 : action seule, icône seule `small`, la ligne 2 a un champ en erreur. */
export const ActionSmall: StoryObj = { render: () => ({ template: '<lc-qa-table-cards-small />' }) };
/** CA-57 : même harnais, icône seule de taille moyenne (témoin de comparaison). */
export const ActionMedium: StoryObj = { render: () => ({ template: '<lc-qa-table-cards-small kind="medium" />' }) };
/** CA-57 : même harnais, déclencheur de menu `small` seul. */
export const ActionMenu: StoryObj = { render: () => ({ template: '<lc-qa-table-cards-small kind="menu" />' }) };
/** Sans gabarit de résumé, aucune ligne repliée au départ. */
export const NoSummary: StoryObj = { render: () => ({ template: `<lc-qa-table-cards-rich [summary]="false" [collapsedAtStart]="[]" />` }) };
