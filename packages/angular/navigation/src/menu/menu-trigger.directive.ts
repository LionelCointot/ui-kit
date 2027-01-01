import { OverlayConfig, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { Directive, input } from '@angular/core';
import { lcUniqueId } from '@lionelcointot/ui-angular';
import { LcOverlayTrigger } from '../overlay-trigger';
import { LcMenuComponent } from './menu.component';

/** Ouvre un `lc-menu` sous l'élément (ou au-dessus s'il manque de place) : `<button [lcMenuTriggerFor]="menu">`. */
@Directive({
  selector: '[lcMenuTriggerFor]',
  host: {
    'aria-haspopup': 'menu',
    '[attr.aria-expanded]': 'expanded()',
    '[attr.aria-controls]': 'expanded() ? panelId : null',
    '(click)': 'toggle()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class LcMenuTriggerDirective extends LcOverlayTrigger {
  readonly lcMenuTriggerFor = input.required<LcMenuComponent>();
  /** `'end'` : le menu s'aligne sur la fin du déclencheur (ligne dont la valeur est au bout). Lu à la première ouverture. */
  readonly lcMenuAlign = input<'start' | 'end'>('start');

  protected readonly panelId = lcUniqueId('menu');

  protected toggle(): void {
    if (this.expanded()) this.close(true);
    else this.open('first');
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.expanded()) {
      event.preventDefault();
      this.close(true);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!this.expanded()) this.open(event.key === 'ArrowUp' ? 'last' : 'first');
    }
  }

  open(focus: 'first' | 'last' | 'none' = 'first'): void {
    if (this.expanded()) return;
    const menu = this.lcMenuTriggerFor();
    // Aligné à la fin, pas de largeur minimale : le menu ne s'étire pas dans le volet et resterait à son début.
    const minWidth = this.lcMenuAlign() === 'end' ? undefined : this.element.nativeElement.getBoundingClientRect().width;
    this.ensureOverlay().updateSize({ minWidth });
    menu.closeRequest = (restoreFocus) => this.close(restoreFocus);
    this.attach(new TemplatePortal(menu.panel(), this.viewContainer));
    menu.onOpened(focus);
  }

  protected override preferredEdge(): 'start' | 'end' {
    return this.lcMenuAlign();
  }

  protected overlayConfig(): OverlayConfig {
    return { hasBackdrop: true, backdropClass: 'cdk-overlay-transparent-backdrop', panelClass: 'lc-menu-overlay' };
  }

  protected override createOverlay(): OverlayRef {
    const overlayRef = super.createOverlay();
    overlayRef.backdropClick().subscribe(() => this.close(false));
    return overlayRef;
  }

  protected override onClosed(): void {
    this.lcMenuTriggerFor().onClosed();
  }
}
