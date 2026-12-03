// Focus de `lc-table` avec `cards` : au passage d'une présentation à l'autre et au retrait d'une ligne (spec 5.5). Hors API publique.
// Contrat du focus : champs et boutons (`button, input, select, textarea, [tabindex]`) ; les liens et les `contenteditable` ne sont pas cherchés.
const FOCUSABLE = 'button, input, select, textarea, [tabindex]';

const reachable = (el: HTMLElement) => el.tabIndex >= 0 && !(el as HTMLButtonElement).disabled && el.checkVisibility();

/** Premier élément atteignable d'une ligne, dans l'ordre du DOM. */
export function firstReachable(row: Element): HTMLElement | null {
  return Array.from(row.querySelectorAll<HTMLElement>(FOCUSABLE)).find(reachable) ?? null;
}

/** Où va le focus d'une ligne de carte qui sort : la ligne suivante qui ne sort pas, sinon la précédente, sinon la zone du tableau. */
export function focusAfterRowLeaves(row: HTMLElement): HTMLElement | null {
  for (const step of ['nextElementSibling', 'previousElementSibling'] as const) {
    for (let sibling = row[step]; sibling; sibling = sibling[step]) {
      const target = sibling.matches('.lc-table__row:not(.lc-leave)') ? firstReachable(sibling) : null;
      if (target) return target;
    }
  }
  return row.closest<HTMLElement>('.lc-table__scroll');
}

/** Héritier du focus d'un élément que le passage de présentation vient de cacher. */
function heir(host: HTMLElement, lost: HTMLElement, nowCards: boolean): HTMLElement | null {
  const row = lost.closest('.lc-table__row');
  if (!row) return host.querySelector<HTMLElement>('.lc-table__scroll');
  const action = lost.closest('.lc-table__card-action, .lc-table__cell--card-action');
  if (!action) return nowCards ? row.querySelector<HTMLElement>('.lc-table__card-toggle') : firstReachable(row);
  // L'action existe deux fois : le même élément dans l'autre instance.
  const index = Array.from(action.querySelectorAll(FOCUSABLE)).indexOf(lost);
  const other = row.querySelector(nowCards ? '.lc-table__card-action' : '.lc-table__cell--card-action');
  return other?.querySelectorAll<HTMLElement>(FOCUSABLE)[index] ?? null;
}

/**
 * Suit la présentation (la rangée de titres est cachée en cartes seulement) et, quand elle change, redonne le focus à l'héritier de l'élément qui l'avait et n'est plus affiché.
 * Le navigateur retire le focus d'un élément caché avant que l'observateur parle : le dernier élément focalisé est retenu ici, et oublié dès que la personne passe ailleurs.
 * Renvoie la fonction qui arrête tout.
 */
export function followCardsPresentation(host: HTMLElement): () => void {
  let focused: HTMLElement | null = null;
  let cards: boolean | undefined;
  const onIn = (event: FocusEvent) => { focused = event.target as HTMLElement; };
  const onOut = (event: FocusEvent) => { if ((event.target as HTMLElement).checkVisibility()) focused = null; };
  host.addEventListener('focusin', onIn);
  host.addEventListener('focusout', onOut);
  const observer = new ResizeObserver(() => {
    const head = host.querySelector('thead');
    const now = !!head && getComputedStyle(head).display === 'none';
    const changed = cards !== undefined && now !== cards;
    cards = now;
    const lost = focused;
    if (changed && lost?.isConnected && !lost.checkVisibility()) heir(host, lost, now)?.focus();
  });
  observer.observe(host);
  return () => { observer.disconnect(); host.removeEventListener('focusin', onIn); host.removeEventListener('focusout', onOut); };
}
