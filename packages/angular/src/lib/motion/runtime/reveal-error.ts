import { Injector, afterNextRender } from '@angular/core';
import { lcShake } from './shake';

/**
 * Événement DOM envoyé depuis chaque champ en erreur (`bubbles`, non annulable) pour que les conteneurs repliés (carte, ligne dépliable, ligne de tableau en cartes) s'ouvrent.
 * Un conteneur qui s'ouvre met `detail.opened` à vrai et ne coupe jamais la propagation : les conteneurs imbriqués s'ouvrent tous.
 */
export const LC_REVEAL_ERROR = 'lc-reveal-error';

export interface LcRevealErrorDetail {
  /** Vrai pour le champ de la première erreur du document (un accordéon n'ouvre que celui-là). */
  primary: boolean;
  /** Mis à vrai par le conteneur qui vient de s'ouvrir. */
  opened: boolean;
}

const running = new WeakMap<Element, Promise<boolean>>();

/**
 * Révèle la première erreur sous `root` : ouvre ce qui est replié (événement `LC_REVEAL_ERROR`), donne le focus au premier champ `aria-invalid` visible et actif,
 * le centre dans la vue (instantané) puis le secoue. Rend vrai si un champ a été révélé. Une révélation en cours pour `root` n'en lance pas une seconde.
 */
export function lcRevealFirstError(root: Element, options: { injector: Injector }): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);
  const current = running.get(root);
  if (current) return current;
  const promise = reveal(root, options.injector).finally(() => running.delete(root));
  running.set(root, promise);
  return promise;
}

const MAX_SETTLE_PASSES = 20;

/**
 * Attend la fin des animations finies sous `root`, tant qu'il en apparaît de nouvelles (au plus `MAX_SETTLE_PASSES` passes) : sans cela la position mesurée est celle d'avant la fin de l'ouverture,
 * et un champ qui vient de s'ouvrir refuse le focus tant que sa `visibility` suit la transition de son parent (une image par niveau, même sous mouvement réduit).
 * Les animations infinies (indicateurs de chargement) et celles en pause ne finissent jamais : exclues.
 */
async function settle(root: Element): Promise<void> {
  for (let pass = 0; pass < MAX_SETTLE_PASSES; pass += 1) {
    const running = (root.getAnimations?.({ subtree: true }) ?? []).filter((animation) => animation.playState !== 'paused' && animation.effect?.getComputedTiming().endTime !== Infinity);
    if (running.length === 0) return;
    await Promise.allSettled(running.map((animation) => animation.finished));
  }
}

async function reveal(root: Element, injector: Injector): Promise<boolean> {
  const invalid = Array.from(root.querySelectorAll<HTMLElement>('[aria-invalid="true"]'));
  const details = invalid.map((field, index) => {
    const detail: LcRevealErrorDetail = { primary: index === 0, opened: false };
    field.dispatchEvent(new CustomEvent(LC_REVEAL_ERROR, { bubbles: true, detail }));
    return detail;
  });
  if (details.some((detail) => detail.opened)) await new Promise<void>((resolve) => afterNextRender(() => resolve(), { injector }));
  await settle(root);
  const target = invalid.find((field) => !(field as HTMLInputElement).disabled && field.checkVisibility());
  if (!target) return false;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'center', behavior: 'instant' });
  lcShake(target.closest<HTMLElement>('lc-form-field') ?? target);
  return true;
}
