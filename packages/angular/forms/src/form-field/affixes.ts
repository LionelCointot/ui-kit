import { type DestroyRef, Directive } from '@angular/core';

/**
 * Contenu placé avant le contrôle dans `lc-form-field`. Un ornement (icône, texte court, rien à actionner) se pose **dans** la boîte d'un champ
 * simple (`lcInput`, `lcSelect`, nombre, date, mot de passe, combobox), et le texte commence après lui ; le reste (bouton, lien, `tabindex`…)
 * reste **à côté**, comme tout préfixe d'un autre contrôle.
 */
@Directive({ selector: '[lcPrefix]', host: { class: 'lc-form-field-prefix' } })
export class LcPrefixDirective {}

/** Comme `lcPrefix`, après le contrôle (ex. « € », « mois » dans la boîte ; une corbeille à côté). */
@Directive({ selector: '[lcSuffix]', host: { class: 'lc-form-field-suffix' } })
export class LcSuffixDirective {}

const INTERACTIVE = 'a, button, input, select, textarea, summary, label, [tabindex], [role=button], [role=link], [contenteditable]';
/** Les contrôles dont la boîte sait faire la place d'un ornement (`styles/ui-angular.css`). */
const BOX = ':scope > :is(.lc-input, .lc-select, .lc-field, .lc-combobox)';
const TYPED = 'input:not([type=hidden]), textarea, select, [role=combobox]';

/**
 * Range une rangée de champ : marque les ornements (`lc-form-field-ornament`), donne une colonne au contrôle et à chaque élément resté à côté, et
 * à chaque ornement son décalage dans la boîte (`--_lc-offset`, total du côté dans `--_lc-prefix` et `--_lc-suffix`). Lu dans le DOM, à chaque
 * changement : une application peut écrire `lcPrefix` sans importer la directive. @internal
 */
export function lcOrnaments(row: HTMLElement, destroyRef: DestroyRef): void {
  const control = row.querySelector<HTMLElement>(':scope > .lc-form-field__control')!;
  const layout = () => {
    const boxed = !!control.querySelector(BOX);
    const sides = [false, true].map((after) => {
      const all = [...row.children].filter((child): child is HTMLElement => child !== control && child.matches('[lcSuffix]') === after);
      for (const child of all) {
        const ornament = boxed && !child.matches(INTERACTIVE) && !child.querySelector(INTERACTIVE);
        child.classList.toggle('lc-form-field-ornament', ornament);
        if (ornament) sizes?.observe(child);
        else sizes?.unobserve?.(child); // des faux `ResizeObserver` d'essais n'ont pas `unobserve`
      }
      return {
        beside: all.filter((child) => !child.classList.contains('lc-form-field-ornament')),
        inside: all.filter((child) => child.classList.contains('lc-form-field-ornament')),
      };
    });
    const [before, after] = sides;
    const column = before.beside.length + 1;
    row.style.gridTemplateColumns = [...before.beside.map(() => 'auto'), 'minmax(0, 1fr)', ...after.beside.map(() => 'auto')].join(' ');
    before.beside.forEach((child, index) => (child.style.gridColumn = `${index + 1}`));
    after.beside.forEach((child, index) => (child.style.gridColumn = `${column + 1 + index}`));
    for (const child of [control, ...before.inside, ...after.inside]) child.style.gridColumn = `${column}`;
    // Plusieurs ornements d'un côté se suivent, comptés depuis le bord.
    for (const [name, inside] of [['--_lc-prefix', before.inside], ['--_lc-suffix', [...after.inside].reverse()]] as const) {
      let width = 0;
      inside.forEach((child, index) => {
        child.style.setProperty('--_lc-offset', `calc(${width}px + ${index} * var(--lc-sys-space-2))`);
        width += child.offsetWidth;
      });
      if (width) row.style.setProperty(name, `calc(${width}px + ${inside.length - 1} * var(--lc-sys-space-2))`);
      else row.style.removeProperty(name);
    }
  };
  const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => layout());
  const changes = new MutationObserver(layout);
  changes.observe(row, { childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'tabindex', 'role', 'contenteditable'] });
  // Appui sur un ornement : le curseur va dans le champ, sauf si son propre `(click)` l'a mis ailleurs.
  const type = (event: Event) => {
    if (!(event.target as Element).closest('.lc-form-field-ornament')) return;
    if (document.activeElement && document.activeElement !== document.body && !row.contains(document.activeElement)) return;
    control.querySelector<HTMLElement>(TYPED)?.focus();
  };
  row.addEventListener('click', type);
  // Sans quoi l'appui retire le focus au champ, qui le reprendrait au relâchement (erreur affichée, clavier du téléphone fermé puis rouvert).
  const keep = (event: Event) => {
    if ((event.target as Element).closest('.lc-form-field-ornament')) event.preventDefault();
  };
  row.addEventListener('mousedown', keep);
  layout();
  destroyRef.onDestroy(() => {
    changes.disconnect();
    sizes?.disconnect();
    row.removeEventListener('click', type);
    row.removeEventListener('mousedown', keep);
  });
}
