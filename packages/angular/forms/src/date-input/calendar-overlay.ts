import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { DOCUMENT } from '@angular/common';
import { type ComponentRef, DestroyRef, Injector, ViewContainerRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { lcDetachAnimated } from '@lionelcointot/ui-angular';
import { LcCalendarPanelComponent } from './calendar-panel.component';

/**
 * Surcouche du panneau de calendrier, commune aux champs de date. Sans place ni dessous ni dessus, le CDK pousse le panneau dans la fenêtre
 * (quitte à recouvrir le champ) ; il ne se réduit que si la fenêtre est trop basse : sa hauteur est plafonnée par le CSS (`max-block-size` de
 * `.lc-calendar`, qui compte la marge de fenêtre de 8 px ci-dessous : les deux changent ensemble) et son corps défile.
 * `onOutside` reçoit chaque clic extérieur ; `isButton` désigne le bouton calendrier, qui bascule lui-même.
 */
function createCalendarOverlay(
  injector: Injector,
  origin: HTMLElement,
  doc: Document,
  isButton: (target: Node) => boolean,
  close: (restoreFocus: boolean) => void,
): OverlayRef {
  const overlay = injector.get(Overlay);
  const ref = overlay.create({
    positionStrategy: overlay.position().flexibleConnectedTo(origin).withFlexibleDimensions(false).withPush(true).withViewportMargin(8)
      .withPositions([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
        { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', panelClass: 'lc-overlay--above' },
        { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top' },
        { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', panelClass: 'lc-overlay--above' },
      ]),
    scrollStrategy: overlay.scrollStrategies.reposition(),
    panelClass: 'lc-calendar-overlay',
  });
  ref.outsidePointerEvents().subscribe((event) => {
    if (isButton(event.target as Node)) return;
    // Un clic sur un autre contrôle garde son focus ; sur du vide, le focus revient au bouton.
    const active = doc.activeElement;
    close(!active || active === doc.body || ref.overlayElement.contains(active));
  });
  return ref;
}

/** Ce que chaque champ de date fournit au contrôleur. */
export interface CalendarPanelOptions {
  /** Élément contre lequel le panneau se place. */
  origin: () => HTMLElement;
  /** Bouton calendrier, qui bascule lui-même et reprend le focus à la fermeture. */
  button: () => HTMLElement | undefined;
  /** Pose les entrées du panneau ; `first` à l'ouverture seulement (mode et abonnements propres au champ). */
  configure: (panel: ComponentRef<LcCalendarPanelComponent>, first: boolean) => void;
  /** Champ désactivé ou en lecture seule : pas d'ouverture, et le panneau ouvert se ferme. */
  inert: () => boolean;
  /** Après chaque fermeture demandée (bouton, Échap, clic extérieur, choix). */
  closed?: () => void;
}

/** Cycle de vie du panneau de calendrier d'un champ de date ; à créer dans un contexte d'injection. `Overlay` n'est demandé qu'à la première ouverture. */
export function createCalendarPanel(options: CalendarPanelOptions) {
  const injector = inject(Injector);
  const doc = inject(DOCUMENT);
  const viewContainerRef = inject(ViewContainerRef);
  const panel = signal<ComponentRef<LcCalendarPanelComponent> | null>(null);
  let overlayRef: OverlayRef | undefined;

  const close = (restoreFocus: boolean): void => {
    if (!panel()) return;
    panel.set(null);
    if (overlayRef) void lcDetachAnimated(overlayRef);
    if (restoreFocus) options.button()?.focus();
    options.closed?.();
  };
  const open = (): void => {
    if (panel() || options.inert()) return;
    overlayRef ??= createCalendarOverlay(injector, options.origin(), doc, (target) => !!options.button()?.contains(target), close);
    // Réouverture pendant le fondu de fermeture : le rattachement annule le retrait (lcDetachAnimated).
    if (overlayRef.hasAttached()) overlayRef.detach();
    const opened = overlayRef.attach(new ComponentPortal(LcCalendarPanelComponent, viewContainerRef));
    options.configure(opened, true);
    opened.instance.closed.subscribe(() => close(true));
    panel.set(opened);
    opened.instance.focusInitial();
  };

  inject(DestroyRef).onDestroy(() => overlayRef?.dispose());
  // Le panneau suit le champ ; il se ferme si le champ devient inactif.
  effect(() => {
    const opened = panel();
    if (!opened) return;
    if (options.inert()) untracked(() => close(false));
    else options.configure(opened, false);
  });

  return { isOpen: computed(() => panel() !== null), open, close, toggle: () => (panel() ? close(true) : open()) };
}
