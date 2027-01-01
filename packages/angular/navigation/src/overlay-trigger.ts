import { ConnectedPosition, Overlay, OverlayConfig, OverlayRef } from '@angular/cdk/overlay';
import { Portal } from '@angular/cdk/portal';
import { Directive, ElementRef, OnDestroy, ViewContainerRef, inject, signal } from '@angular/core';
import { lcDetachAnimated } from '@lionelcointot/ui-angular';

/**
 * Socle des déclencheurs de panneau ancré (`lc-menu`, `[lcPopover]`) : surcouche CDK, positions, attache, fermeture animée, retour du focus.
 *
 * @internal Hors API publique du point d'entrée.
 */
@Directive()
export abstract class LcOverlayTrigger implements OnDestroy {
  private readonly overlay = inject(Overlay);
  protected readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly viewContainer = inject(ViewContainerRef);
  protected overlayRef?: OverlayRef;

  protected readonly expanded = signal(false);
  /** Identifiant posé sur le panneau, désigné par `aria-controls`. */
  protected abstract readonly panelId: string;

  /** Classes et fond de la surcouche, propres à chaque déclencheur. */
  protected abstract overlayConfig(): OverlayConfig;

  /** Appelée une fois par fermeture. */
  protected onClosed(): void {
    // Rien par défaut.
  }

  protected ensureOverlay(): OverlayRef {
    return (this.overlayRef ??= this.createOverlay());
  }

  protected attach<T>(portal: Portal<T>): T {
    const overlayRef = this.ensureOverlay();
    // Réouverture pendant le fondu de fermeture : le rattachement annule le retrait (lcDetachAnimated).
    if (overlayRef.hasAttached()) overlayRef.detach();
    const view = overlayRef.attach(portal) as T;
    overlayRef.overlayElement.querySelector('.lc-menu-panel')?.setAttribute('id', this.panelId);
    this.expanded.set(true);
    return view;
  }

  /** Bord du déclencheur essayé d'abord (`start` et `end` suivent le sens de l'écriture) ; l'autre reste le repli. */
  protected preferredEdge(): 'start' | 'end' {
    return 'start';
  }

  protected createOverlay(): OverlayRef {
    const edges = this.preferredEdge() === 'end' ? (['end', 'start'] as const) : (['start', 'end'] as const);
    const overlayRef = this.overlay.create({
      positionStrategy: this.overlay.position().flexibleConnectedTo(this.element.nativeElement).withPositions(edges.flatMap((edge): ConnectedPosition[] => [
        { originX: edge, originY: 'bottom', overlayX: edge, overlayY: 'top' },
        { originX: edge, originY: 'top', overlayX: edge, overlayY: 'bottom', panelClass: 'lc-overlay--above' },
      ])).withPush(true),
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      ...this.overlayConfig(),
    });
    overlayRef.detachments().subscribe(() => {
      if (!this.expanded()) return;
      this.expanded.set(false);
      this.onClosed();
    });
    return overlayRef;
  }

  close(restoreFocus: boolean): void {
    if (!this.overlayRef || !this.expanded()) return;
    this.expanded.set(false);
    this.onClosed();
    void lcDetachAnimated(this.overlayRef);
    if (restoreFocus) this.element.nativeElement.focus();
  }

  ngOnDestroy(): void {
    this.overlayRef?.dispose();
  }
}
