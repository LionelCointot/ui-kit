import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { LcIconComponent, LcTruncateDirective } from '@lionelcointot/ui-angular';
import { LcCardComponent } from './card.component';

/** En-tête de carte : `title`, `subtitle` et actions (`[lcCardActions]`). Bouton de repli si la carte est `collapsible`. Titre et sous-titre tiennent sur une ligne, coupés par « … » (`lcTruncate`) ; les actions restent sur la ligne du titre tant que le titre garde 8rem, sinon elles passent sous lui. */
@Component({
  selector: 'lc-card-header',
  imports: [LcIconComponent, LcTruncateDirective],
  template: `
    <div class="lc-card-header__text">
      @if (card?.collapsible()) {
        <button type="button" class="lc-card-header__toggle" data-lc-truncate-zone [attr.aria-expanded]="card!.expanded()"
          [attr.aria-controls]="card!.bodyId" (click)="card!.toggle()">
          <lc-icon class="lc-card-header__chevron" data-lc-turn [class.lc-card-header__chevron--open]="card!.expanded()" name="chevron-down" aria-hidden="true" />
          <span lcTruncate class="lc-card-header__title">{{ title() }}</span>
        </button>
      } @else {
        @switch (headingLevel()) {
          @case (3) {
            <h3 class="lc-card-header__title"><span lcTruncate>{{ title() }}</span></h3>
          }
          @case (4) {
            <h4 class="lc-card-header__title"><span lcTruncate>{{ title() }}</span></h4>
          }
          @default {
            <h2 class="lc-card-header__title"><span lcTruncate>{{ title() }}</span></h2>
          }
        }
      }
      @if (subtitle()) {
        <p class="lc-card-header__subtitle"><span lcTruncate>{{ subtitle() }}</span></p>
      }
    </div>
    <div class="lc-card-header__actions"><ng-content select="[lcCardActions]" /></div>
  `,
  styleUrl: './card-header.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'lc-card-header' },
})
export class LcCardHeaderComponent {
  protected readonly card = inject(LcCardComponent, { optional: true });

  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  /** Niveau du titre (`h2` par défaut). Dans un dialogue dont le titre est un `h2`, une carte prend `3` pour ne pas sauter le niveau. Sans effet si la carte est `collapsible` (le titre est alors un bouton). */
  readonly headingLevel = input<2 | 3 | 4>(2);
}
