import { DOCUMENT } from '@angular/common';
import { DestroyRef, EnvironmentProviders, inject, provideEnvironmentInitializer } from '@angular/core';
import { lcCssMs } from '../motion/runtime/motion-tokens';

/** Attribut posé sur l'élément relâché trop tôt : la feuille du kit le lit comme `:active` pour les seules couches d'appui (`--_press`). */
export const LC_BRIEF_PRESS_ATTRIBUTE = 'data-lc-brief-press';

/** Ce sur quoi on appuie ; les surfaces du kit (carte à lien, pastille, avatar) suivent l'élément natif qu'elles contiennent ou qui les contient. */
const PRESSABLE = 'button, a[href], label';

/** Appui en cours. `duration` : l'enfoncement, en ms ; `shown` : instant de sa première image, d'où part la transition, `null` tant qu'elle n'est pas venue. */
interface Press {
  readonly element: Element;
  readonly duration: number;
  shown: number | null;
}

/**
 * Un appui plus court que l'enfoncement (`--lc-press-in-duration`) laisse quand même le creux ou la lumière arriver au bout, puis s'en aller. Le CSS seul n'y suffit pas : au relâchement,
 * la transition repart de la valeur atteinte, et un délai la fige là ; selon l'instant, une seule image du creux était peinte. L'élément garde donc l'attribut le temps qui manque, posé
 * dans l'événement même du relâchement, avant l'image suivante : la transition en cours continue. Rien n'est retenu : le clic part comme avant, et un appui normal n'est pas allongé.
 * Sans couches d'appui dans le thème ni teinte d'appui sur l'élément, aucun attribut. Inclus dans `provideLcUiKit()` ; sans lui, un appui très bref peut ne pas se voir.
 */
export function provideLcBriefPress(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    const document = inject(DOCUMENT);
    let pressed: Press | null = null;
    let held: Element | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    const drop = (): void => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      held?.removeAttribute(LC_BRIEF_PRESS_ATTRIBUTE);
      held = null;
    };
    const pressable = (event: Event): Element | null => (event.target instanceof Element ? event.target.closest(PRESSABLE) : null);
    const onPointerdown = (event: PointerEvent): void => {
      if (!event.isPrimary || event.button !== 0) return;
      drop();
      pressed = null;
      const element = pressable(event);
      if (!element) return;
      // Lu à l'appui, jamais au relâchement : Chromium y a déjà levé `:active`, et lire le style sans l'attribut couperait la transition en cours (elle repartait de 0,44).
      const style = getComputedStyle(element);
      if (!['--lc-sys-relief-layer', '--lc-sys-material-press-layer', '--_press-tint'].some((name) => style.getPropertyValue(name).trim())) return;
      const current: Press = { element, duration: lcCssMs(style, '--lc-press-in-duration'), shown: null };
      pressed = current;
      // Au doigt, le navigateur attend avant de dire `:active` (il peut s'agir d'un défilement) : parfois jusqu'après le relâchement.
      const watch = (): void => {
        if (pressed !== current) return;
        if (element.matches(':active')) current.shown = performance.now();
        else frame = requestAnimationFrame(watch);
      };
      frame = requestAnimationFrame(watch);
    };
    const onPointerup = (event: PointerEvent): void => {
      const last = pressed;
      pressed = null;
      if (!last || pressable(event) !== last.element) return;
      const missing = last.shown === null ? last.duration : last.duration - (performance.now() - last.shown);
      if (!(missing > 0)) return;
      held = last.element;
      held.setAttribute(LC_BRIEF_PRESS_ATTRIBUTE, '');
      const hold = (): void => { timer = setTimeout(drop, missing); };
      if (last.shown !== null) hold();
      else frame = requestAnimationFrame(hold);
    };
    const onPointercancel = (): void => { pressed = null; };
    const options = { capture: true, passive: true } as const;
    document.addEventListener('pointerdown', onPointerdown, options);
    document.addEventListener('pointerup', onPointerup, options);
    document.addEventListener('pointercancel', onPointercancel, options);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('pointerdown', onPointerdown, options);
      document.removeEventListener('pointerup', onPointerup, options);
      document.removeEventListener('pointercancel', onPointercancel, options);
      drop();
    });
  });
}
