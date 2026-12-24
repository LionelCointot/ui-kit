import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, afterNextRender, afterRenderEffect, booleanAttribute, computed, contentChild, contentChildren, effect, inject, input, isDevMode,
  linkedSignal, model, output, signal, untracked, viewChild,
} from '@angular/core';
import {
  LC_LABELS, LC_MOTION_MAX_ROWS, LC_REVEAL_ERROR, type LcRevealErrorDetail, LcButtonComponent, LcFlipDirective, LcFormatService, LcIconComponent, LcRevealDirective, LcSkeletonComponent, lcDataState, lcPrefersReducedMotion,
} from '@lionelcointot/ui-angular';
import { LcCardActionDirective, LcCardSummaryDirective, LcCardTitleDirective } from './card.directives';
import { LcCellDirective } from './cell.directive';
import { LcTableFooterDirective } from './table-footer.directive';
import {
  LC_TABLE_MAX_ROWS, LcSort, LcTableColumn, LcTableGrouping, LcTableSelectable, buildTableModel, nextSort,
} from './table-model';
import { focusAfterRowLeaves, followCardsPresentation } from './table-cards-focus';
import { TOGGLING, type CardStart, playCard, readCardEnd, readCardStart } from './table-cards-motion';
import { ariaSort, cellClass, cellText, dropLeavingRows, guardLeavingRows, sortDirection, sortIcon, trackStickyStartSize } from './table-shared';

let nextId = 0;

/**
 * Tableau de données : `<table>` natif, tri côté client par défaut, ou émis seulement avec `sortMode="external"` (en-tête-bouton, `aria-sort`, `[(sort)]`), groupes repliables
 * avec sous-totaux, ligne de totaux, en-tête et première colonne collants. Limité à 2 000 lignes (ADR-0004).
 * Cellules personnalisées par `<ng-template lcCell="idColonne" let-row>`.
 * Mode `cards` (lignes de saisie) : sous 50rem de large, chaque ligne devient une carte repliable (animée) ; au-dessus, le tableau habituel. Gabarits : `lcCardTitle` (titre, dans le bouton de repli ;
 * attendu), `lcCardSummary` (résumé, visible carte repliée ; facultatif) et `lcCardAction` posé sur le `lcCell` de la colonne d'action (une seule ; en tableau elle est rendue en dernier, collante en fin, quelle que soit sa place dans `columns`). Avec `cards`, la `width` d'une colonne est aussi sa largeur minimale en tableau. État : `[(collapsedRows)]` (clés `trackBy` repliées ; vide :
 * tout déplié), bouton « Tout replier / Tout déplier » masquable par `showCollapseAll`. Règle : chaque contrôle d'une cellule est dans un `lc-form-field`, dont le libellé sert de titre du champ
 * en cartes et reste le nom du contrôle, masqué à l'œil, en tableau ; sans `lc-form-field`, un champ en erreur ne peut pas se signaler par le contour de la carte et reste sans libellé en cartes.
 * Une carte qui contient un `[aria-invalid='true']` prend un contour d'erreur et la mention « à corriger » dans le nom de son bouton. `groupBy` et `footer` sont ignorés en cartes (avertissement
 * en développement) ; tri, cases à cocher et colonnes collantes ne se voient et ne se manient qu'en tableau (leurs réglages sont gardés en cartes).
 * Pied libre : `<ng-template lcTableFooter>` est rendu sous la boîte qui défile, en tableau comme en cartes et dans tous les états ; `stickyFooter` le garde visible au bas de la page.
 * Titre de carte (`lcCardTitle`) sur une ligne, coupé par « … » ; pour qu'il défile au survol ou au focus du bouton de la carte (zone `data-lc-truncate-zone`), l'application pose `lcTruncate` sur son texte. L'action garde sa taille.
 * Espacement horizontal des cellules : variable CSS `--lc-table-cell-padding-inline` (défaut `space-default`, `space-tight` en `compact`), à poser sur `lc-table` ou un ancêtre.
 */
@Component({
  selector: 'lc-table',
  imports: [NgTemplateOutlet, LcButtonComponent, LcFlipDirective, LcIconComponent, LcRevealDirective, LcSkeletonComponent],
  template: `
    @if (showAllButton()) {
      <div class="lc-table__cards-bar">
        <button type="button" lcButton fillMode="flat" class="lc-table__cards-toggle-all" (click)="toggleAllCards()">{{ allCollapsed() ? labels.tableExpandAll : labels.tableCollapseAll }}</button>
      </div>
    }
    <div class="lc-table__scroll" data-lc-material="content" tabindex="0" role="region" [attr.aria-label]="caption()">
      <table class="lc-table__table">
        <caption class="lc-table__caption" [class.lc-table__caption--hidden]="captionHidden()">{{ caption() }}</caption>
        <thead>
          <tr>
            @if (cards()) {
              <th scope="col" class="lc-table__card-header"></th>
            }
            @if (selectSettings()) {
              <th scope="col" class="lc-table__cell lc-table__select">
                <label class="lc-table__select-hit">
                  <input type="checkbox" class="lc-checkbox" [attr.aria-label]="selectSettings()?.label ?? labels.selectAll"
                    [attr.aria-describedby]="selectSettings()?.selectAllHint ? hintId : null" [checked]="headerState().checked"
                    [indeterminate]="headerState().indeterminate" [disabled]="selectableKeys().length === 0" (change)="toggleAll()" />
                </label>
              </th>
            }
            @for (column of renderedColumns(); track column.id) {
              <th scope="col" [class]="cellClass(column)" [class.lc-table__cell--card-action]="cards() && column.id === actionCell()?.column.id" [style.width]="column.width ?? null" [style.min-width]="cards() ? (column.width ?? null) : null" [attr.aria-sort]="ariaSort(sortDirection(column))">
                @if (column.sortable) {
                  <button type="button" class="lc-table__sort" (click)="toggleSort(column)">
                    <span>{{ column.header }}</span>
                    <lc-icon class="lc-table__sort-icon" [name]="sortIcon(sortDirection(column))" />
                  </button>
                } @else if (cards() && column.id === actionCell()?.column.id) {
                  <!-- Le titre de la colonne d'action reste lu, masqué à l'œil (la corbeille se passe de titre). -->
                  <span class="lc-table__sr-only">{{ column.header }}</span>
                } @else {
                  {{ column.header }}
                }
              </th>
            }
          </tr>
        </thead>
        <tbody #body [lcFlip]="flipItems()">
          @if (state() === 'loading') {
            @for (row of skeletonRows; track row) {
              <tr class="lc-table__skeleton-row">
                <td [attr.colspan]="columns().length + (selectSettings() ? 1 : 0)"><lc-skeleton /></td>
              </tr>
            }
          } @else {
          @for (item of model().items; track item.id; let index = $index) {
            @if (item.kind === 'group') {
              <tr class="lc-table__group" [lcReveal]="entryRank(index) === null ? null : ''" [lcRevealIndex]="entryRank(index) ?? undefined">
                @if (selectSettings()) {
                  <td class="lc-table__cell lc-table__select"></td>
                }
                @for (column of columns(); track column.id; let first = $first) {
                  <td [class]="cellClass(column)">
                    @if (first) {
                      <button type="button" class="lc-table__toggle" [attr.aria-expanded]="item.expanded"
                        [attr.aria-label]="(item.expanded ? labels.collapseGroup : labels.expandGroup) + ' ' + item.label"
                        (click)="toggleGroup(item.key, item.expanded)">
                        <lc-icon [name]="item.expanded ? 'chevron-down' : 'chevron-right'" />
                        <span [class.lc-reloading__value]="reloading()">{{ item.label }}</span>
                      </button>
                    } @else {
                      <span [class.lc-reloading__value]="reloading()">{{ summaryText(column, item.summary) }}</span>
                    }
                  </td>
                }
              </tr>
            } @else {
              <tr [class]="rowClasses(item.row)" [class.lc-table__row]="cards()" [class.lc-table__row--collapsed]="cards() && isCollapsed(item.row)"
                [lcReveal]="entryRank(index) === null ? null : ''" [lcRevealIndex]="entryRank(index) ?? undefined">
                @if (cards()) {
                  <td class="lc-table__card-header">
                    <button type="button" class="lc-table__card-toggle" data-lc-truncate-zone [attr.aria-expanded]="!isCollapsed(item.row)" (click)="toggleCollapsed(item.row)">
                      <lc-icon class="lc-table__card-chevron" data-lc-turn name="chevron-down" aria-hidden="true" />
                      <span class="lc-table__card-title">
                        @if (cardTitle(); as title) {
                          <ng-container [ngTemplateOutlet]="title.template" [ngTemplateOutletContext]="{ $implicit: item.row }" />
                        }
                      </span>
                      <span class="lc-table__card-needs-fix">{{ labels.tableCardNeedsFix }}</span>
                      @if (cardSummary(); as summary) {
                        <span class="lc-table__card-summary">
                          <ng-container [ngTemplateOutlet]="summary.template" [ngTemplateOutletContext]="{ $implicit: item.row }" />
                        </span>
                      }
                    </button>
                    @if (actionCell(); as action) {
                      <span class="lc-table__card-action">
                        <ng-container [ngTemplateOutlet]="action.template" [ngTemplateOutletContext]="{ $implicit: item.row, column: action.column }" />
                      </span>
                    }
                  </td>
                }
                @if (selectSettings()) {
                  <td class="lc-table__cell lc-table__select">
                    <label class="lc-table__select-hit">
                      <input type="checkbox" class="lc-checkbox" [attr.aria-label]="selectSettings()?.rowLabel?.(item.row) ?? labels.selectRow"
                        [checked]="selection().has(trackBy()(item.row))" [disabled]="!(selectSettings()?.isRowSelectable?.(item.row) ?? true)" (change)="toggleRow(item.row)" />
                    </label>
                  </td>
                }
                @for (column of renderedColumns(); track column.id) {
                  <td [class]="cellClass(column)" [class.lc-table__cell--card-action]="cards() && column.id === actionCell()?.column.id" [style.flex-basis]="cards() ? (column.width ?? null) : null">
                    @if (cellTemplates().get(column.id); as template) {
                      <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="{ $implicit: item.row, column: column }" />
                    } @else {
                      @if (cards()) {
                        <span class="lc-table__cell-label">{{ column.header }}</span>
                      }
                      <!-- Texte simple seulement : un span en ligne, de la largeur du texte, porte le reflet. Une cellule à modèle (lcCell) garde son DOM et ne brille pas. -->
                      <span [class.lc-reloading__value]="reloading()">{{ cellText(format, column, item.row) }}</span>
                    }
                  </td>
                }
              </tr>
            }
          } @empty {
            <tr class="lc-table__empty">
              <td [attr.colspan]="columns().length + (selectSettings() ? 1 : 0)">{{ emptyMessage() || labels.noData }}</td>
            </tr>
          }
          }
        </tbody>
        @if (state() !== 'loading' && usedFooter(); as totals) {
          <tfoot>
            <tr>
              @if (selectSettings()) {
                <td class="lc-table__cell lc-table__select"></td>
              }
              @for (column of columns(); track column.id; let first = $first) {
                <td [class]="cellClass(column)">
                  @if (totals[column.id] !== undefined) {
                    <span [class.lc-reloading__value]="reloading()">{{ summaryText(column, totals) }}</span>
                  } @else if (first) {
                    <span [class.lc-reloading__value]="reloading()">{{ labels.total }}</span>
                  }
                </td>
              }
            </tr>
          </tfoot>
        }
      </table>
    </div>
    @if (freeFooter(); as free) {
      <div class="lc-table__footer">
        <ng-container [ngTemplateOutlet]="free.template" />
      </div>
    }
    @if (selectSettings()) {
      @if (selectSettings()?.selectAllHint; as hint) {
        <p class="lc-table__notice" [class.lc-table__select-hint]="cards()" [id]="hintId">{{ hint }}</p>
      }
      <p class="lc-table__sr-only" aria-live="polite">{{ announcement() }}</p>
    }
    @if (model().truncated) {
      <p class="lc-table__notice" role="status">{{ labels.truncatedRows(maxRows) }}</p>
    }
  `,
  styleUrls: ['./table.component.css', './table-cards.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'lc-table',
    '[class.lc-table--cards]': 'cards()',
    '[class.lc-table--sticky-header]': 'stickyHeader()',
    '[class.lc-table--sticky-footer]': 'stickyFooter()',
    '[class.lc-table--selectable]': 'selectSettings()',
    '[class.lc-table--compact]': "density() === 'compact'",
    '[class.lc-table--stale]': 'reloading()',
    '[class.lc-reloading]': 'reloading()',
    '[attr.aria-busy]': "state() === 'loading' || reloading() ? 'true' : null",
  },
})
export class LcTableComponent<T> {
  protected readonly labels = inject(LC_LABELS);
  protected readonly format = inject(LcFormatService);
  protected readonly cellClass = cellClass;
  protected readonly ariaSort = ariaSort;
  protected readonly cellText = cellText;
  protected readonly sortIcon = sortIcon;

  /** `undefined` : squelette ; `null` ou `[]` : état vide. */
  readonly data = input.required<readonly T[] | null | undefined>();
  /** Squelette même avec des données. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Rechargement : données gardées, fine barre de progression en haut. Sans effet pendant le squelette. */
  readonly stale = input(false, { transform: booleanAttribute });
  readonly columns = input.required<readonly LcTableColumn<T>[]>();
  readonly trackBy = input.required<(row: T) => unknown>();
  readonly caption = input.required<string>();
  readonly captionHidden = input(false, { transform: booleanAttribute });
  readonly groupBy = input<LcTableGrouping<T>>();
  readonly footer = input<Readonly<Record<string, unknown>>>();
  readonly sort = model<LcSort | null>(null);
  /** `client` (défaut) : le tableau trie `data` selon `sort`. `external` : il n'émet que le tri demandé (tri fait par le serveur) et affiche `data` dans son ordre. */
  readonly sortMode = input<'client' | 'external'>('client');
  readonly stickyHeader = input(false, { transform: booleanAttribute });
  /**
   * Pied libre (`lcTableFooter`) toujours visible : il colle au bas de la zone qui défile de la page tant que le tableau est à l'écran, au-dessus de la barre d'onglets de `lc-app-shell`
   * (`--lc-shell-tabbar-space`) et de la zone sûre. Sans effet sur le pied par colonnes `footer`, qui ne colle jamais. Limite : un ancêtre de `lc-table` à `overflow` autre que `visible`
   * (carte, dialogue, volet) devient la zone de collage, ou le pied se comporte comme un pied normal. Pour un contenu qui change, poser `role="status"` dans le gabarit.
   */
  readonly stickyFooter = input(false, { transform: booleanAttribute });
  readonly density = input<'comfortable' | 'compact'>('comfortable');
  /** Texte de l'état vide (défaut ou chaîne vide : `LC_LABELS.noData`). */
  readonly emptyMessage = input<string>();
  /** Colonne de cases à cocher en tête : `true` (défauts), `false`, ou réglages (`LcTableSelectable`). L'attribut nu `selectable` vaut `true`. */
  readonly selectable = input<boolean | LcTableSelectable<T>, boolean | LcTableSelectable<T> | ''>(false, {
    transform: (value) => (value === '' ? true : value),
  });
  /** Clés `trackBy` des lignes cochées (nouveau `Set` à chaque changement). */
  readonly selection = model<ReadonlySet<unknown>>(new Set());
  /** Réglages de sélection actifs, ou `null` si la colonne est coupée. */
  protected readonly selectSettings = computed<LcTableSelectable<T> | null>(() => {
    const value = this.selectable();
    return value === false ? null : value === true ? {} : value;
  });
  /** Cartes repliables : sous 50rem de large, chaque ligne devient une carte que l'on replie et déplie. Sans effet sur le rendu tant que l'entrée est fausse. */
  readonly cards = input(false, { transform: booleanAttribute });
  /** Avec `cards` : affiche le bouton « Tout replier / Tout déplier » au-dessus des cartes. */
  readonly showCollapseAll = input(true, { transform: booleanAttribute });
  /** Avec `cards` : clés `trackBy` des lignes repliées (nouveau `Set` à chaque changement). Vide : tout est déplié. */
  readonly collapsedRows = model<ReadonlySet<unknown>>(new Set());
  /** Classes posées sur la ligne de données (pas sur les groupes ni le pied). Pour un fond, poser `--lc-table-row-background` : le survol du kit s'y mélange. */
  readonly rowClass = input<(row: T) => string | readonly string[] | null>();
  readonly groupToggled = output<{ key: string; expanded: boolean }>();

  protected readonly hintId = `lc-table-hint-${nextId++}`;
  protected readonly skeletonRows = [0, 1, 2];
  protected readonly state = computed(() => lcDataState(this.data(), this.loading()));
  protected readonly reloading = computed(() => this.stale() && this.state() === 'ready');
  private readonly rows = computed(() => this.data() ?? []);
  /** Dernier texte annoncé : écrit seulement par un geste dans le tableau, jamais par `selection.set` du parent ni par `data`. */
  protected readonly announcement = signal('');
  /** Clés des lignes cochables de tout `data` (groupes repliés compris). */
  protected readonly selectableKeys = computed(() => {
    const keyOf = this.trackBy();
    const test = this.selectSettings()?.isRowSelectable ?? (() => true);
    const keys = this.rows().filter((row) => test(row)).map((row) => keyOf(row));
    return keys;
  });
  private readonly selectedCount = computed(() => this.selectableKeys().filter((key) => this.selection().has(key)).length);
  protected readonly headerState = computed(() => {
    const count = this.selectedCount();
    return { checked: count > 0 && count === this.selectableKeys().length, indeterminate: count > 0 && count < this.selectableKeys().length };
  });
  private readonly warnDuplicateKeys = effect(() => {
    if (!isDevMode() || !(this.selectSettings() || this.cards())) return;
    const keyOf = this.trackBy();
    const keys = this.rows().map((row) => keyOf(row));
    if (new Set(keys).size !== keys.length) console.warn('lc-table: `trackBy` renvoie deux fois la même clé, la sélection et le repli sont ambigus.');
  });
  /** Avec `cards` : `groupBy` et `footer` n'ont pas de dessin en cartes, ils sont ignorés ; le titre manque ; une seconde `lcCardAction` ; `sticky: 'start'` ou un `align` autre que `end` sur la colonne d'action. Un avertissement par cause. */
  private readonly warnCardsUsage = effect(() => {
    if (!isDevMode() || !this.cards()) return;
    if (this.groupBy()) console.warn('lc-table: `groupBy` est ignoré avec `cards`.');
    if (this.footer()) console.warn('lc-table: `footer` est ignoré avec `cards`.');
    if (this.cardActions().length > 1) console.warn('lc-table: une seule `lcCardAction` est prise en compte, les suivantes sont ignorées.');
    const action = this.actionCell()?.column;
    if (action && (action.sticky === 'start' || (action.align && action.align !== 'end'))) console.warn('lc-table: la colonne d\'action de `cards` est toujours collante en fin et alignée en fin : `sticky` et `align` y sont ignorés.');
    if (!this.cardTitle()) console.warn('lc-table: `cards` attend un gabarit `lcCardTitle` : sans lui le bouton de repli n\'a pas de nom.');
  });
  protected readonly usedFooter = computed(() => (this.cards() ? undefined : this.footer()));
  protected readonly maxRows = LC_TABLE_MAX_ROWS;
  protected readonly cellTemplates = computed(() => new Map(this.cells().map((cell) => [cell.lcCell(), cell.template])));
  private readonly cells = contentChildren(LcCellDirective);
  private readonly expandedOverrides = signal<ReadonlyMap<string, boolean>>(new Map());

  /** Liste donnée à `lcFlip` : renouvelée quand des lignes apparaissent ou disparaissent, pas à un tri (2 000 glissements d'un coup n'ont aucun sens).
   * Égalité par longueur : un tri garde les mêmes lignes, donc la même longueur. shortcut: un changement qui garde autant de lignes qu'il en retire (remplacement) ne fait pas glisser, à revoir si un consommateur le demande. */
  protected readonly flipItems = computed(() => this.model().items, { equal: (a, b) => a.length === b.length });
  /** Première ligne de la cascade d'entrée : 0 à l'arrivée des données, sous l'en-tête d'un groupe qui s'ouvre. */
  private readonly revealFrom = linkedSignal<'loading' | 'empty' | 'ready', number>({ source: this.state, computation: () => 0 });
  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Un `ResizeObserver` de plus, seulement avec `cards` : le focus suit le passage d'une présentation à l'autre. */
  private readonly followPresentation = effect((onCleanup) => {
    if (this.cards() && typeof ResizeObserver !== 'undefined') onCleanup(followCardsPresentation(this.host));
  });
  protected readonly freeFooter = contentChild(LcTableFooterDirective);
  protected readonly cardTitle = contentChild(LcCardTitleDirective);
  protected readonly cardSummary = contentChild(LcCardSummaryDirective);
  private readonly cardActions = contentChildren(LcCardActionDirective);
  /** Colonne désignée par `lcCardAction` (la première dans l'ordre du DOM) et son gabarit : rendue dans la tête de carte, et dans sa colonne seulement en tableau. */
  protected readonly actionCell = computed(() => {
    const cell = this.cardActions()[0]?.cell;
    const column = cell && this.columns().find((candidate) => candidate.id === cell.lcCell());
    return cell && column ? { template: cell.template, column } : undefined;
  });
  /** Colonnes dessinées (titres et cellules). Avec `cards` et `lcCardAction` : la colonne d'action en dernier, collante en fin et calée en fin (D14) ; sinon `columns` tel quel.
   * Les boucles du pied et des groupes lisent `columns()` : elles sont inertes avec `cards`. Le gabarit `lcCell` de l'action reçoit en `column` cette copie (`sticky: 'end'`, `align: 'end'`), pas l'objet de l'application. */
  protected readonly renderedColumns = computed(() => {
    const action = this.cards() ? this.actionCell()?.column : undefined;
    const columns = this.columns();
    return action ? [...columns.filter((column) => column !== action), { ...action, sticky: 'end' as const, align: 'end' as const }] : columns;
  });
  /** Faux jusqu'à la première image dessinée : un changement de `collapsedRows` fait avant ne s'anime pas (le premier rendu). */
  private painted = false;

  /** Clés des lignes de données, dans l'ordre. */
  private readonly dataKeys = computed(() => {
    if (!this.cards()) return [];
    const keyOf = this.trackBy();
    return this.model().items.flatMap((item) => (item.kind === 'row' ? [keyOf(item.row)] : []));
  });
  /** Clés des lignes que le DOM montre : lues par l'effet qui précède le rendu, quand `dataKeys` a déjà changé. */
  private renderedKeys: readonly unknown[] = [];
  private readonly trackRenderedKeys = afterRenderEffect(() => { if (this.cards()) this.renderedKeys = this.dataKeys(); });
  private previousCollapsed: ReadonlySet<unknown> | undefined;
  /** Animations en cours par ligne ; une animation plus récente de la même ligne remplace la précédente. */
  private readonly playing = new WeakMap<HTMLElement, Animation[]>();

  /** Un seul chemin pour le clic et pour une écriture de `collapsedRows` par l'application (spec 5.5). Sans `cards`, rien n'est lu ni posé. */
  private readonly animateCards = effect(() => {
    if (!this.cards()) { this.previousCollapsed = undefined; return; }
    const next = this.collapsedRows();
    untracked(() => {
      const previous = this.previousCollapsed;
      this.previousCollapsed = next;
      if (previous && previous !== next && this.painted && !lcPrefersReducedMotion()) this.startCardMotion(previous, next);
    });
  });

  protected isCollapsed(row: T): boolean {
    return this.collapsedRows().has(this.trackBy()(row));
  }

  /** Le bouton « tout » : avec `cards`, au moins deux lignes de données, hors chargement et hors état vide (la barre est cachée en tableau par le CSS). */
  protected readonly showAllButton = computed(() => this.cards() && this.showCollapseAll() && this.state() === 'ready' && this.dataKeys().length >= 2);
  /** Toutes les lignes de `data` sont repliées : les clés qui n'y sont plus ne comptent pas. */
  protected readonly allCollapsed = computed(() => this.dataKeys().every((key) => this.collapsedRows().has(key)));

  /** « Tout déplier » écrit le vide ; « Tout replier » les clés des lignes de `data` (celles de lignes disparues sont purgées). */
  protected toggleAllCards(): void {
    this.collapsedRows.set(this.allCollapsed() ? new Set() : new Set(this.dataKeys()));
  }

  /** Erreur de formulaire dans une ligne repliée : en présentation cartes seulement (le bouton de repli n'est visible que là), la ligne se déplie. L'événement continue de monter. */
  private revealRow(event: CustomEvent<LcRevealErrorDetail>): void {
    const row = (event.target as Element).closest<HTMLElement>('tr.lc-table__row');
    if (!this.cards() || !row?.querySelector('.lc-table__card-toggle')?.checkVisibility()) return;
    const rows = Array.from(this.body().nativeElement.querySelectorAll(':scope > tr.lc-table__row:not(.lc-leave)'));
    const key = this.renderedKeys[rows.indexOf(row)];
    if (!this.collapsedRows().has(key)) return;
    const next = new Set(this.collapsedRows());
    next.delete(key);
    this.collapsedRows.set(next);
    event.detail.opened = true;
  }

  protected toggleCollapsed(row: T): void {
    const key = this.trackBy()(row);
    const next = new Set(this.collapsedRows());
    if (!next.delete(key)) next.add(key);
    this.collapsedRows.set(next);
  }

  /** 1. Avant le rendu, en un seul lot de lectures : état de départ des lignes déjà à l'écran dont l'état change (les `LC_MOTION_MAX_ROWS` premières) ; puis arrête leurs animations.
   * 2. Après le rendu : `playCards`. Les lignes au-delà du plafond, ou les lignes en tableau, prennent leur état final sans mouvement. */
  private startCardMotion(previous: ReadonlySet<unknown>, next: ReadonlySet<unknown>): void {
    const rows = Array.from(this.body().nativeElement.querySelectorAll<HTMLElement>(':scope > tr.lc-table__row:not(.lc-leave)'));
    // En tableau, aucune lecture de plus : la présentation se lit sur le `display` calculé de la ligne.
    if (!rows[0] || getComputedStyle(rows[0]).display !== 'flex') return;
    const kept = new Set(untracked(this.dataKeys));
    const starts: CardStart[] = [];
    const instant: HTMLElement[] = [];
    rows.forEach((row, index) => {
      const key = this.renderedKeys[index];
      const wasCollapsed = previous.has(key);
      if (wasCollapsed === next.has(key) || !kept.has(key)) return;
      if (starts.length < LC_MOTION_MAX_ROWS) starts.push(readCardStart(row, wasCollapsed));
      else instant.push(row);
    });
    [...starts.map((start) => start.row), ...instant].forEach((row) => this.stopCardMotion(row));
    if (starts.length) afterNextRender(() => this.playCards(starts), { injector: this.injector });
  }

  private playCards(starts: readonly CardStart[]): void {
    // Toutes les lectures d'arrivée d'abord, puis toutes les animations : aucune mise en page forcée entre deux lignes.
    const connected = starts.filter(({ row }) => row.isConnected);
    const ends = connected.map(readCardEnd);
    const played = connected.map((start, index) => ({ row: start.row, animations: playCard(start, ends[index]) }));
    for (const { row, animations } of played) {
      this.playing.set(row, animations);
      row.setAttribute(TOGGLING, '');
      // Annuler une animation qui vient de finir (remplissage « both ») rend l'état de la ligne dans le même tour que le retrait de l'attribut : pas d'image intermédiaire.
      Promise.all(animations.map((animation) => animation.finished)).then(() => {
        if (this.playing.get(row) !== animations) return;
        this.stopCardMotion(row);
      }, () => undefined);
    }
  }

  private stopCardMotion(row: HTMLElement): void {
    this.playing.get(row)?.forEach((animation) => animation.cancel());
    this.playing.delete(row);
    row.removeAttribute(TOGGLING);
  }

  constructor() {
    const destroyRef = inject(DestroyRef);
    this.host.addEventListener(LC_REVEAL_ERROR, (event) => this.revealRow(event as CustomEvent<LcRevealErrorDetail>));
    afterNextRender(() => trackStickyStartSize(this.host, destroyRef));
    // Deux images : la première rend le premier rendu, la seconde est la première où l'on peut animer. Sans `cards` (ou activé plus tard), rien à attendre.
    afterNextRender(() => {
      if (this.cards()) requestAnimationFrame(() => requestAnimationFrame(() => { this.painted = true; }));
      else this.painted = true;
    });
    afterNextRender(() => guardLeavingRows(this.body().nativeElement, destroyRef, (row) => {
      if (this.cards()) return focusAfterRowLeaves(row);
      // Ligne de groupe qui précède : son bouton reprend le focus d'une ligne qui se ferme.
      for (let previous = row.previousElementSibling; previous; previous = previous.previousElementSibling) {
        if (previous.classList.contains('lc-table__group')) return previous.querySelector<HTMLElement>('.lc-table__toggle');
      }
      return null;
    }));
  }

  protected readonly model = computed(() => buildTableModel<T>({
    data: this.rows(),
    columns: this.columns(),
    trackBy: this.trackBy(),
    sort: this.sortMode() === 'client' ? this.sort() : null,
    grouping: this.cards() ? undefined : this.groupBy(),
    expandedOverrides: this.expandedOverrides(),
  }));

  /** Rang d'entrée d'une ligne (cascade des `LC_MOTION_MAX_ROWS` premières depuis `revealFrom`), sinon `null` : pas d'entrée. */
  protected entryRank(index: number): number | null {
    const rank = index - this.revealFrom();
    return rank >= 0 && rank < LC_MOTION_MAX_ROWS ? rank : null;
  }

  protected toggleRow(row: T): void {
    const key = this.trackBy()(row);
    const next = new Set(this.selection());
    if (!next.delete(key)) next.add(key);
    this.commitSelection(next);
  }

  protected toggleAll(): void {
    const next = new Set(this.selection());
    const select = !this.headerState().checked;
    for (const key of this.selectableKeys()) select ? next.add(key) : next.delete(key);
    this.commitSelection(next);
  }

  private commitSelection(next: Set<unknown>): void {
    this.selection.set(next);
    this.announcement.set(this.labels.selectionCount(this.selectedCount(), this.selectableKeys().length));
  }

  protected rowClasses(row: T): string | readonly string[] | null {
    return this.rowClass()?.(row) ?? null;
  }

  protected summaryText(column: LcTableColumn<T>, values: Readonly<Record<string, unknown>>): string {
    const value = values[column.id];
    return value === undefined ? '' : this.format.format(value, column.format);
  }

  protected sortDirection(column: LcTableColumn<T>): LcSort['direction'] | null {
    return column.sortable ? sortDirection(this.sort(), column.id) : null;
  }

  protected toggleSort(column: LcTableColumn<T>): void {
    dropLeavingRows(this.body().nativeElement);
    this.sort.set(nextSort(this.sort(), column.id));
  }

  protected toggleGroup(key: string, expanded: boolean): void {
    const items = this.model().items;
    const start = items.findIndex((item) => item.id === `g:${key}`) + 1;
    if (!expanded) this.revealFrom.set(start);
    this.expandedOverrides.update((map) => new Map(map).set(key, !expanded));
    this.groupToggled.emit({ key, expanded: !expanded });
  }
}
