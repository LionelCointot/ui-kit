import type { DestroyRef } from '@angular/core';
import { LC_MOTION_MAX_ROWS, lcPrefersReducedMotion, type LcValueFormat } from '@lionelcointot/ui-angular';
import { LcSort, LcTableColumn, columnAlign } from './table-model';

// Aides communes à lc-table, lc-tree-table et lc-data-table ; hors API publique.
/** Direction du tri d'une colonne, ou `null` si la colonne n'est pas la colonne triée. */
export function sortDirection(sort: LcSort | null, columnId: string): LcSort['direction'] | null {
  return sort?.columnId === columnId ? sort.direction : null;
}

/** Valeur de `aria-sort` pour la direction de tri d'une colonne. */
export function ariaSort(direction: LcSort['direction'] | null): 'ascending' | 'descending' | null {
  return direction === null ? null : direction === 'asc' ? 'ascending' : 'descending';
}

/** Icône de tri commune aux trois tableaux : une pour « sans tri », une flèche pour trié ; décroissant, elle fait un demi-tour (`data-lc-turn`, `table.component.css`). */
export function sortIcon(direction: LcSort['direction'] | null): 'arrow-up-down' | 'arrow-up' {
  return direction === null ? 'arrow-up-down' : 'arrow-up';
}

/** Classes d'une cellule (alignement, colonne collée). */
export function cellClass(column: Pick<LcTableColumn<unknown>, 'format' | 'align' | 'sticky'>): string {
  const sticky = column.sticky ? ` lc-table__cell--sticky-${column.sticky}` : '';
  return `lc-table__cell lc-table__cell--${columnAlign(column)}${sticky}`;
}

/** Valeur d'une cellule : `value(row)`, sinon `row[id]`. */
export function columnValue<T>(column: { readonly id?: string; readonly value?: (row: T) => unknown }, row: T): unknown {
  if (column.value) return column.value(row);
  return column.id === undefined ? undefined : (row as Record<string, unknown> | null | undefined)?.[column.id];
}

/** Texte affiché d'une cellule : valeur de la colonne formatée. */
export function cellText<T>(
  formatter: { format(value: unknown, format?: LcValueFormat): string },
  column: { readonly id?: string; readonly value?: (row: T) => unknown; readonly format?: LcValueFormat },
  row: T,
): string {
  return formatter.format(columnValue(column, row), column.format);
}

/**
 * Sous 600 px, mesure la 1re colonne de données (la 2e avec `selectable`, une de plus avec `cards`) et pose sa largeur en `--lc-table-sticky-start-size` sur l'hôte :
 * le calage horizontal s'arrête contre elle, quelle que soit sa largeur. Au-delà de 600 px, rien n'est observé.
 */
export function trackStickyStartSize(host: HTMLElement, destroyRef: DestroyRef): void {
  if (typeof ResizeObserver === 'undefined' || typeof matchMedia !== 'function') return;
  // Même seuil que table.component.css (599.98px).
  const narrow = matchMedia('(max-width: 599.98px)');
  const token = '--lc-table-sticky-start-size';
  // Avec `cards`, la cellule de tête de carte passe en premier : la première colonne de données est une cellule plus loin.
  const cell = () => host.querySelector<HTMLElement>(`thead th:nth-child(${1 + Number(host.classList.contains('lc-table--selectable')) + Number(host.classList.contains('lc-table--cards'))})`);
  const observer = new ResizeObserver(() => {
    const size = cell()?.getBoundingClientRect().width;
    if (size) host.style.setProperty(token, `${size}px`);
  });
  let observed: HTMLElement | null = null;
  const sync = () => {
    const target = narrow.matches ? cell() : null;
    if (target === observed) return;
    observer.disconnect();
    observed = target;
    if (target) observer.observe(target);
    else host.style.removeProperty(token);
  };
  narrow.addEventListener('change', sync);
  // `selectable` et `cards` changent la colonne qui compte : la cellule est re-choisie quand la classe de l'hôte change.
  const classes = new MutationObserver(sync);
  classes.observe(host, { attributes: true, attributeFilter: ['class'] });
  destroyRef.onDestroy(() => { observer.disconnect(); classes.disconnect(); narrow.removeEventListener('change', sync); });
  sync();
}

/** Lignes en cours de sortie (`animate.leave`) : celles que le clavier et le survol ignorent. */
export const LEAVING_ROWS = '.lc-leave';

/**
 * Une ligne qui sort (`.lc-leave`) reste dans le DOM le temps de son animation : inerte, cachée aux lecteurs d'écran et hors de l'ordre de tabulation.
 * Posé à la microtâche qui suit le rendu, avant tout évènement utilisateur ni image dessinée. C'est aussi l'unique endroit du plafond d'animation :
 * dans un même lot, seules les `LC_MOTION_MAX_ROWS` premières lignes sortantes (ordre du DOM) s'animent ; les autres, et toutes sous « mouvement réduit », sont retirées aussitôt
 * (Angular ne retire ensuite qu'un nœud déjà détaché). Une ligne sortante qui avait le focus le passe à `parentOf(ligne)`.
 * Deux observateurs posés une fois sur le corps (ajouts directs ; classe, tout le sous-arbre, filtrée sur les enfants directs) : observer chaque ligne coûte un `observe()` par ligne ajoutée (≈ 50 ms pour 2 000 lignes).
 */
export function guardLeavingRows(body: HTMLElement, destroyRef: DestroyRef, parentOf: (row: HTMLElement) => HTMLElement | null): void {
  if (typeof MutationObserver === 'undefined') return;
  const guard = (records: MutationRecord[]) => {
    const leaving = new Set<HTMLElement>();
    for (const { type, target, addedNodes } of records) {
      if (type === 'childList') {
        // Une ligne ajoutée peut déjà sortir (ajout et sortie dans le même tour) : sa classe est lue ici, faute de changement de classe observé après son ajout.
        addedNodes.forEach((node) => { if (node instanceof HTMLElement && node.matches(LEAVING_ROWS)) leaving.add(node); });
      } else if (target instanceof HTMLElement && target.parentElement === body && target.matches(LEAVING_ROWS)) leaving.add(target);
    }
    const instant = lcPrefersReducedMotion();
    if (!leaving.size) return;
    // Ordre du DOM par un seul parcours des enfants (un tri par `compareDocumentPosition` est bien plus lent sur 2 000 lignes).
    Array.from(body.children).filter((row): row is HTMLElement => leaving.has(row as HTMLElement)).forEach((row, rank) => {
      if (row.contains(document.activeElement)) parentOf(row)?.focus();
      if (instant || rank >= LC_MOTION_MAX_ROWS) return row.remove();
      row.setAttribute('inert', '');
      row.setAttribute('aria-hidden', 'true');
      if (row.hasAttribute('tabindex')) row.tabIndex = -1;
    });
  };
  const [added, classes] = [new MutationObserver(guard), new MutationObserver(guard)];
  added.observe(body, { childList: true });
  classes.observe(body, { attributes: true, attributeFilter: ['class'], subtree: true });
  destroyRef.onDestroy(() => { added.disconnect(); classes.disconnect(); });
}

/** Un tri pendant une sortie : les lignes sortantes sont retirées aussitôt (Angular ne retire ensuite qu'un nœud déjà détaché). */
export function dropLeavingRows(body: HTMLElement): void {
  Array.from(body.children).filter((row) => row.matches(LEAVING_ROWS)).forEach((row) => row.remove());
}
