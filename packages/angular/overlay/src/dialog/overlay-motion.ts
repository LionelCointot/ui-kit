import type { OverlayRef } from '@angular/cdk/overlay';
import { LC_OVERLAY_CLOSING_CLASS, lcAnimate, lcCancelAnimations, lcPrefersReducedMotion } from '@lionelcointot/ui-angular';

/** Valeurs aux tokens `--lc-dialog-*`, `--lc-drawer-*` et `--lc-overlay-*` (lus à chaque appel) ; sous mouvement réduit, `lcAnimate` ne garde que le fondu. */
type Kind = 'dialog' | 'drawer';

const BACKDROP = {
  dialog: { enter: '--lc-overlay-enter-duration', exit: '--lc-overlay-exit-duration' },
  drawer: { enter: '--lc-drawer-backdrop-enter-duration', exit: '--lc-drawer-backdrop-exit-duration' },
} as const;

/** Le panneau animé est le conteneur CDK (ses voisins sont les ancres du piège à focus) ; le `panelClass` lui-même ne bouge pas (taille et position du CDK). */
const panelOf = (overlayRef: OverlayRef): HTMLElement | null => overlayRef.overlayElement.querySelector(':scope > .cdk-dialog-container');

/** Panneau à animer à l'entrée, sauf si la fermeture a déjà commencé ou le panneau est retiré (`close()` avant le premier rendu) : rien ne doit rejouer sur un panneau qui part. */
const panelToEnter = (overlayRef: OverlayRef): HTMLElement | null => {
  const panel = panelOf(overlayRef);
  return panel?.isConnected && !overlayRef.overlayElement.classList.contains(LC_OVERLAY_CLOSING_CLASS) ? panel : null;
};

const numberToken = (element: Element, name: string): number => parseFloat(getComputedStyle(element).getPropertyValue(name));

/** Écart de glissement du panneau latéral : 100 % de sa largeur vers son bord (inversé en écriture de droite à gauche). */
const slide = (panel: Element, side: 'start' | 'end'): string => `${(side === 'end') === (getComputedStyle(panel).direction !== 'rtl') ? 100 : -100}% 0`;

/** Mouvement réduit : un glissement donne son opacité, pour que `lcAnimate` joue le fondu à sa place ; sinon rien, le panneau glisse plein. */
const calm = (opacity: 0 | 1): Keyframe => (lcPrefersReducedMotion() ? { opacity } : {});

/** État affiché de `element` (calculé, entrée en cours comprise) pour les propriétés de `fallback` : nombre si le repli en est un, repli quand le calculé est vide ou `none` (propriété non posée). */
const shown = (element: Element, fallback: Keyframe): Keyframe => {
  const style = getComputedStyle(element);
  return Object.fromEntries(Object.entries(fallback).map(([name, value]) => {
    const computed = style.getPropertyValue(name);
    return [name, !computed || computed === 'none' ? value : typeof value === 'number' ? parseFloat(computed) : computed];
  }));
};

function fadeBackdrop(overlayRef: OverlayRef, kind: Kind, entering: boolean): Animation | undefined {
  const backdrop = overlayRef.backdropElement;
  if (!backdrop) return undefined;
  const from = entering ? { opacity: 0 } : shown(backdrop, { opacity: 1 });
  if (!entering) lcCancelAnimations(backdrop); // l'entrée en cours ne doit pas rejouer sous la sortie
  // Le CDK ne pose `cdk-overlay-backdrop-showing` (opacité 1) qu'à l'image suivante : posée dès l'entrée, la fin de l'animation retombe sur l'état visible.
  if (entering) backdrop.classList.add('cdk-overlay-backdrop-showing');
  return lcAnimate(backdrop, [from, { opacity: entering ? 1 : 0 }], {
    duration: BACKDROP[kind][entering ? 'enter' : 'exit'], easing: 'out', fill: entering ? 'backwards' : 'forwards',
  });
}

/**
 * Entrée du dialogue : échelle et opacité du conteneur, depuis le centre de `trigger` (l'élément actif à l'ouverture ; sans lui, le centre du dialogue).
 * À appeler une fois le dialogue rendu et positionné : l'origine se mesure dans le repère du conteneur.
 */
export function lcDialogEnter(overlayRef: OverlayRef, trigger: Element | null): void {
  const panel = panelToEnter(overlayRef);
  if (!panel) return;
  const from = trigger?.getBoundingClientRect();
  if (from && (from.width || from.height)) {
    const to = panel.getBoundingClientRect();
    panel.style.transformOrigin = `${from.left + from.width / 2 - to.left}px ${from.top + from.height / 2 - to.top}px`;
  }
  lcAnimate(panel, [{ opacity: 0, scale: numberToken(panel, '--lc-dialog-enter-scale') }, { opacity: 1, scale: 1 }], {
    duration: '--lc-dialog-enter-duration', easing: '--lc-dialog-enter-easing',
  });
  fadeBackdrop(overlayRef, 'dialog', true);
}

/** Entrée du panneau latéral : glissement de toute sa largeur depuis son bord. */
export function lcDrawerEnter(overlayRef: OverlayRef, side: 'start' | 'end'): void {
  const panel = panelToEnter(overlayRef);
  if (!panel) return;
  lcAnimate(panel, [{ translate: slide(panel, side), ...calm(0) }, { translate: '0 0', ...calm(1) }], { duration: '--lc-drawer-enter-duration', easing: '--lc-drawer-enter-easing' });
  fadeBackdrop(overlayRef, 'drawer', true);
}

/** Sortie d'un dialogue, centré ou en panneau latéral ; se résout à la fin des animations (le fondu seul sous mouvement réduit). Le panneau et le voile gardent leur état final jusqu'au retrait. */
export async function lcOverlayLeave(overlayRef: OverlayRef, kind: Kind, side: 'start' | 'end' = 'end'): Promise<void> {
  const panel = panelOf(overlayRef);
  // Relevé avant de marquer la fermeture et d'annuler l'entrée : la sortie part de ce qui est affiché, sans saut.
  const panelFrom = panel && (kind === 'dialog' ? shown(panel, { opacity: 1, scale: 1 }) : shown(panel, { translate: '0 0' }));
  if (panel) lcCancelAnimations(panel);
  overlayRef.overlayElement.classList.add(LC_OVERLAY_CLOSING_CLASS);
  const animations = [fadeBackdrop(overlayRef, kind, false)];
  if (panel && kind === 'dialog') {
    animations.push(lcAnimate(panel, [panelFrom!, { opacity: 0, scale: numberToken(panel, '--lc-dialog-exit-scale') }], {
      duration: '--lc-dialog-exit-duration', easing: '--lc-dialog-exit-easing', fill: 'forwards',
    }));
  } else if (panel) {
    animations.push(lcAnimate(panel, [{ ...panelFrom!, ...calm(1) }, { translate: slide(panel, side), ...calm(0) }], {
      duration: '--lc-drawer-exit-duration', easing: '--lc-drawer-exit-easing', fill: 'forwards',
    }));
  }
  await Promise.allSettled(animations.map((animation) => animation?.finished));
}
