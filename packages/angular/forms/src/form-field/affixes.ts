import { type DestroyRef, Directive } from '@angular/core';

/**
 * Contenu placé avant le contrôle dans `lc-form-field`. Un ornement (icône, texte court, rien à actionner) se pose **dans** la boîte du champ,
 * et le texte commence après lui ; un bouton ou un lien reste **à côté** du champ.
 */
@Directive({ selector: '[lcPrefix]', host: { class: 'lc-form-field-prefix' } })
export class LcPrefixDirective {}

/** Comme `lcPrefix`, après le contrôle (ex. « € », « mois » dans la boîte ; une corbeille à côté). */
@Directive({ selector: '[lcSuffix]', host: { class: 'lc-form-field-suffix' } })
export class LcSuffixDirective {}

const INTERACTIVE = 'a, button, input, select, textarea';

/**
 * Marque les ornements d'une rangée de champ (`lc-form-field-ornament`) et donne leur largeur au CSS (`--_lc-prefix`, `--_lc-suffix`).
 * Lu dans le DOM : une application peut écrire `lcPrefix` sans importer la directive. @internal
 */
export function lcOrnaments(row: HTMLElement, destroyRef: DestroyRef): void {
  const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver((entries) => {
    for (const { target } of entries) {
      row.style.setProperty(target.matches('[lcPrefix]') ? '--_lc-prefix' : '--_lc-suffix', `${(target as HTMLElement).offsetWidth}px`);
    }
  });
  const mark = () => {
    for (const child of row.children) {
      if (!child.matches('[lcPrefix], [lcSuffix]') || child.matches(INTERACTIVE) || child.querySelector(INTERACTIVE)) continue;
      child.classList.add('lc-form-field-ornament');
      sizes?.observe(child);
    }
  };
  // Un ornement qui apparaît plus tard (`@if`).
  const added = new MutationObserver(mark);
  added.observe(row, { childList: true });
  mark();
  destroyRef.onDestroy(() => {
    added.disconnect();
    sizes?.disconnect();
  });
}
