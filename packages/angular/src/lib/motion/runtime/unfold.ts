import type { AnimationCallbackEvent } from '@angular/core';
import type { LcMotionDuration, LcMotionToken } from '../motion.types';
import { lcAnimate } from './animate';

/** Écart que le conteneur met autour de `element` : rendu par une marge négative dans une colonne `flex`. Une grille n'y est pas sensible : là, il reste pris d'un coup. */
function gapOf(element: HTMLElement): number {
  const parent = element.parentElement;
  if (!parent) return 0;
  const { display, flexDirection, rowGap } = getComputedStyle(parent);
  if (!display.endsWith('flex') || !flexDirection.startsWith('column')) return 0;
  const neighbour = [...parent.children].some((other) => other !== element && other.getClientRects().length > 0 && !['absolute', 'fixed'].includes(getComputedStyle(other).position));
  return neighbour ? parseFloat(rowGap) || 0 : 0;
}

/** Hauteur nulle, tout compris. */
const closed = (gap: number): Keyframe => ({ height: '0px', minHeight: '0px', paddingBlock: '0px', borderBlockWidth: '0px', marginBlockStart: '0px', marginBlockEnd: `${-gap}px`, overflow: 'clip' });

function open(element: HTMLElement): Keyframe {
  const { height, paddingBlock, borderBlockWidth, marginBlockStart, marginBlockEnd } = getComputedStyle(element);
  // `minHeight` reste nul : `auto`, dans une colonne `flex`, imposerait la hauteur du contenu en plein mouvement.
  return { height, minHeight: '0px', paddingBlock, borderBlockWidth, marginBlockStart, marginBlockEnd, overflow: 'clip' };
}

/** Rien à voir : élément ou ancêtre masqué, rendu serveur, jsdom. */
const still = (element: HTMLElement): boolean => typeof element.animate !== 'function' || !element.getClientRects().length;

/**
 * La place de `element`, qui vient d'être inséré, s'ouvre et la suite de la page glisse ; son contenu est peint sans fondu. C'est le seul mouvement du kit, avec les replis,
 * qui refait la mise en page à chaque image : il est court, et réservé à ce qui pousse la page. Mouvement réduit : la place se prend d'un coup.
 * Rien pendant qu'une page en remplace une autre (sa copie est là) : elle a déjà son mouvement, et sa hauteur sert à retrouver le défilement.
 *
 * @internal Réservé aux points d'entrée du kit : les applications posent `lcUnfold`.
 */
export function lcUnfoldPlay(element: HTMLElement, duration: LcMotionDuration | LcMotionToken = 'fast'): void {
  if (still(element) || element.ownerDocument.querySelector('[data-lc-page-copy]')) return;
  lcAnimate(element, [closed(gapOf(element)), open(element)], { duration, easing: 'out' });
}

/**
 * La place d'un élément qui part (`animate.leave`) se referme. L'élément lui-même part tout de suite, et une copie vide referme sa place : Angular garde un écran ou un bloc retiré tant qu'un
 * de ses éléments sort, et rien ne dit à l'élément s'il part seul. Si c'est tout le bloc qui part, la copie part avec lui.
 *
 * @internal Réservé aux points d'entrée du kit.
 */
export function lcFoldAway(event: AnimationCallbackEvent, duration: LcMotionDuration | LcMotionToken = '--lc-disclosure-exit-duration'): void {
  const element = event.target as HTMLElement;
  if (!still(element)) {
    const room = element.cloneNode(false) as HTMLElement;
    for (const name of ['id', 'role', 'aria-live', 'tabindex']) room.removeAttribute(name);
    room.setAttribute('aria-hidden', 'true');
    room.inert = true;
    const frames = [open(element), closed(gapOf(element))];
    element.before(room);
    element.style.display = 'none';
    const remove = () => room.remove();
    lcAnimate(room, frames, { duration, easing: 'out', fill: 'both' }).finished.then(remove, remove);
  }
  event.animationComplete();
}
