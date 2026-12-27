import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Signal, TemplateRef, input } from '@angular/core';

/** @internal Ce que le panneau lit sur son déclencheur. */
export interface LcPopoverSource {
  readonly lcPopover: Signal<TemplateRef<unknown>>;
  readonly lcPopoverLabel: Signal<string>;
}

/** Panneau de `[lcPopover]`, rendu dans la surcouche CDK. @internal Hors API publique du point d'entrée. */
@Component({
  selector: 'lc-popover-panel',
  imports: [NgTemplateOutlet],
  template: '<ng-container [ngTemplateOutlet]="source().lcPopover()" />',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'lc-menu-panel lc-popover-panel',
    'data-lc-material': 'layer',
    role: 'dialog',
    tabindex: '-1',
    '[attr.aria-label]': 'source().lcPopoverLabel()',
  },
})
export class LcPopoverPanelComponent {
  readonly source = input.required<LcPopoverSource>();
}
