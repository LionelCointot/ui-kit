import type { AnimationCallbackEvent } from '@angular/core';
import type { LcMotionDuration, LcMotionToken } from '../motion.types';
import { lcAnimate } from './animate';

/** Ouvertures en cours, pour que la fermeture reparte de la hauteur atteinte. */
const OPENING = new WeakMap<HTMLElement, Animation>();

/** Hauteur nulle, tout compris : sans bordure, ni marge intérieure, ni hauteur minimale, et l'écart que le conteneur met autour de l'élément est repris. */
function closed(element: HTMLElement): Keyframe {
  const parent = element.parentElement && getComputedStyle(element.parentElement);
  // Une grille ne rend pas son écart à une marge négative : là, il reste pris d'un coup.
  const gap = parent?.display.endsWith('flex') && parent.flexDirection.startsWith('column') && element.parentElement!.children.length > 1 ? parseFloat(parent.rowGap) || 0 : 0;
  return { height: '0px', minHeight: '0px', paddingBlock: '0px', borderBlockWidth: '0px', marginBlockStart: '0px', marginBlockEnd: `${-gap}px`, overflow: 'clip' };
}

function open(element: HTMLElement): Keyframe {
  const style = getComputedStyle(element);
  const { paddingBlock, borderBlockWidth, marginBlockStart, marginBlockEnd } = style;
  // `minHeight` reste nul : `auto`, dans une colonne `flex`, imposerait la hauteur du contenu en plein mouvement.
  return { height: style.height, minHeight: '0px', paddingBlock, borderBlockWidth, marginBlockStart, marginBlockEnd, overflow: 'clip' };
}

/** Rien à voir (élément ou ancêtre masqué, rendu serveur, jsdom), ou page qui arrive : elle a déjà son mouvement. */
const still = (element: HTMLElement): boolean => typeof element.animate !== 'function' || !element.getClientRects?.().length || !!element.closest('[data-lc-page-entry]');

/**
 * La place de `element`, qui vient d'être inséré, s'ouvre et la suite de la page glisse ; son contenu est peint dès la première image, sans fondu. C'est le seul mouvement du kit, avec les replis,
 * qui refait la mise en page à chaque image : il est court, et réservé à ce qui pousse la page. Mouvement réduit : la place se prend d'un coup.
 *
 * @internal Réservé aux points d'entrée du kit : les applications posent `lcUnfold`.
 */
export function lcUnfoldPlay(element: HTMLElement, duration: LcMotionDuration | LcMotionToken = 'fast'): void {
  if (still(element)) return;
  const animation = lcAnimate(element, [closed(element), open(element)], { duration, easing: 'out' });
  OPENING.set(element, animation);
}

/**
 * La place se referme, puis l'élément est retiré (`animate.leave`). Il ne reçoit plus ni focus ni pointeur et les lecteurs d'écran ne le lisent plus.
 *
 * @internal Réservé aux points d'entrée du kit.
 */
export function lcFoldAway(event: AnimationCallbackEvent, duration: LcMotionDuration | LcMotionToken = '--lc-disclosure-exit-duration'): void {
  const element = event.target as HTMLElement;
  if (still(element)) return event.animationComplete();
  const from = open(element);
  OPENING.get(element)?.cancel();
  element.inert = true;
  const done = () => event.animationComplete();
  lcAnimate(element, [from, closed(element)], { duration, easing: 'out', fill: 'both' }).finished.then(done, done);
}
