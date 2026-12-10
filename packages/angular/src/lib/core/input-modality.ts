import { DOCUMENT } from '@angular/common';
import { DestroyRef, EnvironmentProviders, inject, provideEnvironmentInitializer } from '@angular/core';

/** Attribut posé sur `<html>` : dernière entrée de la personne (`keyboard`, `mouse` ou `touch`). Absent tant qu'elle n'a rien fait : le navigateur décide seul (`:focus-visible`). */
export const LC_MODALITY_ATTRIBUTE = 'data-lc-modality';

/** Touches de modification seules : elles ne disent pas que la personne pilote au clavier. */
const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta']);

/**
 * Recopie la dernière entrée de la personne dans `data-lc-modality` sur `<html>`. La feuille globale n'y fait que retirer les
 * contours de focus après un appui du doigt ou un clic : sous WebKit, un focus rendu par le code (fermeture d'une feuille,
 * d'un menu, d'une fenêtre) prend `:focus-visible` même après un appui. Le clavier garde le contour. Inclus dans `provideLcUiKit()` ;
 * sans lui, `:focus-visible` du navigateur reste seul.
 * Écoute `pointerdown` et non `mousedown` (détecteur du CDK) : un composant qui annule `pointerdown` (carte déplaçable) supprime
 * les événements souris qui suivent, et la modalité resterait « clavier ».
 */
export function provideLcInputModality(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    const document = inject(DOCUMENT);
    const root = document.documentElement;
    const set = (modality: 'keyboard' | 'mouse' | 'touch'): void => {
      if (root.getAttribute(LC_MODALITY_ATTRIBUTE) !== modality) root.setAttribute(LC_MODALITY_ATTRIBUTE, modality);
    };
    const onKeydown = (event: KeyboardEvent): void => {
      if (!MODIFIER_KEYS.has(event.key)) set('keyboard');
    };
    const onPointerdown = (event: PointerEvent): void => set(event.pointerType === 'touch' ? 'touch' : 'mouse');
    const options = { capture: true, passive: true } as const;
    document.addEventListener('keydown', onKeydown, options);
    document.addEventListener('pointerdown', onPointerdown, options);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('keydown', onKeydown, options);
      document.removeEventListener('pointerdown', onPointerdown, options);
      root.removeAttribute(LC_MODALITY_ATTRIBUTE);
    });
  });
}
