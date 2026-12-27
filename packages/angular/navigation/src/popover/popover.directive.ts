import { InteractivityChecker } from '@angular/cdk/a11y';
import { OverlayConfig, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { ComponentRef, Directive, Injector, TemplateRef, afterNextRender, inject, input } from '@angular/core';
import { lcUniqueId } from '@lionelcointot/ui-angular';
import { LcOverlayTrigger } from '../overlay-trigger';
import { LcPopoverPanelComponent } from './popover-panel.component';

/**
 * Panneau ancré à contenu libre, ouvert au clic : `<button [lcPopover]="content" lcPopoverLabel="Alertes">` et `<ng-template #content>…</ng-template>`.
 * Dialogue non modal : le focus va au panneau ; Échap, le clic ailleurs, la sortie par Tab et le clic sur un lien ferment et rendent le focus au bouton.
 */
@Directive({
  selector: 'button[lcPopover]',
  host: {
    'aria-haspopup': 'dialog',
    '[attr.aria-expanded]': 'expanded()',
    '[attr.aria-controls]': 'expanded() ? panelId : null',
    '(click)': 'toggle()',
  },
})
export class LcPopoverDirective extends LcOverlayTrigger {
  private readonly injector = inject(Injector);
  private readonly checker = inject(InteractivityChecker);

  /** Contenu du panneau, créé à l'ouverture et détruit à la fermeture. */
  readonly lcPopover = input.required<TemplateRef<unknown>>();
  /** Nom accessible du panneau. */
  readonly lcPopoverLabel = input.required<string>();

  protected readonly panelId = lcUniqueId('popover');

  protected toggle(): void {
    if (this.expanded()) this.close(true);
    else this.open();
  }

  // shortcut: position calculée à l'ouverture, à recalculer si un contenu asynchrone fait sortir le panneau de l'écran.
  private open(): void {
    const panel: ComponentRef<LcPopoverPanelComponent> = this.attach(new ComponentPortal(LcPopoverPanelComponent, this.viewContainer));
    panel.setInput('source', this);
    afterNextRender(() => {
      if (this.expanded()) (panel.location.nativeElement as HTMLElement).focus({ preventScroll: true });
    }, { injector: this.injector });
  }

  protected overlayConfig(): OverlayConfig {
    return { panelClass: ['lc-menu-overlay', 'lc-popover-overlay'] };
  }

  protected override createOverlay(): OverlayRef {
    const overlayRef = super.createOverlay();
    overlayRef.keydownEvents().subscribe((event) => {
      if (event.key !== 'Escape' || event.defaultPrevented || !this.expanded()) return;
      event.preventDefault();
      this.close(true);
    });
    overlayRef.outsidePointerEvents().subscribe((event) => this.onOutsideClick(overlayRef, event.target as Node));
    overlayRef.overlayElement.addEventListener('keydown', (event) => this.onTab(event));
    overlayRef.overlayElement.addEventListener('click', (event) => this.onLinkClick(event));
    return overlayRef;
  }

  private onOutsideClick(overlayRef: OverlayRef, target: Node): void {
    if (this.element.nativeElement.contains(target)) return;
    // Une surcouche ouverte après le panneau (menu, liste, calendrier, leur fond) n'est pas « ailleurs ».
    for (let later = overlayRef.hostElement.nextElementSibling; later; later = later.nextElementSibling) {
      if (later.contains(target)) return;
    }
    // Phase de capture : un élément focalisable visé a déjà le focus (pointerdown), il le garde.
    const active = document.activeElement;
    this.close(!active || active === document.body || overlayRef.overlayElement.contains(active));
  }

  /** Le panneau est en fin de `body` : sortir par Tab rend le focus au bouton, d'où le navigateur poursuit dans la page. */
  private onTab(event: KeyboardEvent): void {
    if (event.key !== 'Tab' || event.defaultPrevented || !this.expanded()) return;
    const active = event.target as HTMLElement;
    const side = event.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
    const remains = Array.from(this.overlayRef!.overlayElement.querySelectorAll<HTMLElement>('.lc-popover-panel *'))
      .some((element) => active.compareDocumentPosition(element) & side && !sameRadioGroup(active, element)
        && this.checker.isFocusable(element) && this.checker.isTabbable(element));
    if (remains) return;
    if (event.shiftKey) event.preventDefault();
    this.close(true);
  }

  /** Suivre un lien ferme ; un clic qui ouvre ailleurs laisse le panneau ouvert. `defaultPrevented` ne compte pas (`routerLink`). */
  private onLinkClick(event: MouseEvent): void {
    const link = (event.target as Element).closest('a[href]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.getAttribute('target') === '_blank' || link.hasAttribute('download')) return;
    this.close(true);
  }
}

/** Un groupe de radios ne compte que pour un arrêt de Tab. */
function sameRadioGroup(a: HTMLElement, b: HTMLElement): boolean {
  return a instanceof HTMLInputElement && b instanceof HTMLInputElement
    && a.type === 'radio' && b.type === 'radio' && a.name !== '' && a.name === b.name && a.form === b.form;
}
