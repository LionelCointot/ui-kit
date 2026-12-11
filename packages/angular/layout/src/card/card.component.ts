import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, contentChild, inject, input, model } from '@angular/core';
import type { LcRevealErrorDetail, LcSpace } from '@lionelcointot/ui-angular';
import { LC_REVEAL_ERROR, LcIconComponent, LcRevealDirective, lcRevealHost, lcUniqueId } from '@lionelcointot/ui-angular';
import { lcSpaceVar } from '../space';
import { LcCardLinkDirective } from './card-link.directive';

/**
 * Carte : surface avec élévation. Avec `collapsible`, l'en-tête (`lc-card-header`) devient un bouton
 * (`aria-expanded`, `aria-controls`) qui replie le contenu et le pied.
 * En relief (élévation 1 et 2), le bord est un filet translucide posé en `inset` : un contenu opaque qui touche le bord (en-tête coloré) le masque.
 * Avec une ancre `a[lcCardLink]`, toute la carte est cliquable : flèche en fin de ligne, soulèvement au survol (`lc-lift`) sans rien à écrire.
 * Une carte liée ne contient aucun élément interactif (l'ancre la recouvre) : elle est incompatible avec `collapsible`. À l'élévation 0, le soulèvement n'a pas d'ombre : déplacement et fond seulement.
 * Elle entre seule (`lcReveal` `card`, rang d'après `lcStagger` ou ses frères) : rien à écrire côté application.
 */
@Component({
  selector: 'lc-card',
  template: `
    <ng-content select="lc-card-header" />
    <div class="lc-card__body lc-collapse" [class.lc-collapse--open]="!collapsible() || expanded()" [id]="bodyId">
      <div class="lc-collapse__clip">
        <div class="lc-collapse__body">
          <div class="lc-card__content"><ng-content /></div>
          <div class="lc-card__footer"><ng-content select="[lcCardFooter]" /></div>
        </div>
      </div>
    </div>
    <ng-content select="a[lcCardLink]" />
    @if (link()) {
      <lc-icon class="lc-card__chevron" name="chevron-right" aria-hidden="true" />
    }
  `,
  imports: [LcIconComponent],
  styleUrls: ['../disclosure/collapse.css', './card.component.css'],
  providers: lcRevealHost('card'),
  hostDirectives: [{ directive: LcRevealDirective, inputs: ['lcReveal', 'lcRevealIndex'] }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'lc-card',
    '[class]': "'lc-card--elevation-' + elevation()",
    '[class.lc-card--linked]': '!!link()',
    // Le lien couvre la carte : la survoler fait défiler le titre (lcTruncate).
    '[attr.data-lc-truncate-zone]': "link() ? '' : null",
    '[class.lc-lift]': '!!link()',
    '[style.--_padding]': 'paddingValue()',
  },
})
export class LcCardComponent {
  readonly elevation = input<0 | 1 | 2>(1);
  readonly padding = input<LcSpace>('6');
  readonly collapsible = input(false, { transform: booleanAttribute });
  readonly expanded = model(true);
  protected readonly link = contentChild(LcCardLinkDirective);

  /** Identifiant du corps, relié par `aria-controls` depuis l'en-tête. */
  readonly bodyId = lcUniqueId('card-body');
  protected readonly paddingValue = computed(() => lcSpaceVar(this.padding()));

  constructor() {
    // Une erreur de formulaire dans une carte repliée l'ouvre ; l'événement continue de monter (les cartes imbriquées s'ouvrent toutes).
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.addEventListener(LC_REVEAL_ERROR, (event) => {
      if (!this.collapsible() || this.expanded()) return;
      this.expanded.set(true);
      (event as CustomEvent<LcRevealErrorDetail>).detail.opened = true;
    });
  }

  toggle(): void {
    this.expanded.update((value) => !value);
  }
}
