import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, computed, effect, inject, input, isDevMode } from '@angular/core';
import { LC_DEFAULTS, LcFillMode, LcIconComponent, LcSize, LcThemeColor, LcTruncateDirective } from '@lionelcointot/ui-angular';
import { LC_STATUS_ICONS, LcStatusBadgeKind } from '../status-icons';

/**
 * Badge textuel (ex. « estimation »). Couleur de rôle, remplissage `flat` par défaut.
 * Avec `status` : indicateur d'état, toujours une icône et un libellé (le contenu), jamais la couleur seule ;
 * l'icône est décorative, le texte porte le sens et le nom accessible. `themeColor` et `fillMode` sont alors ignorés.
 * Le texte tient sur une ligne, coupé par « … » (`lcTruncate`) ; largeur au plus `--lc-badge-max-width` et jamais plus que le conteneur.
 */
@Component({
  selector: 'lc-badge',
  imports: [LcIconComponent, LcTruncateDirective, NgTemplateOutlet],
  template: `
    <ng-template #content><ng-content /></ng-template>
    @if (status()) {
      <lc-icon class="lc-badge__icon" data-lc-still [name]="iconName()" />
    }
    <span lcTruncate class="lc-badge__label"><ng-container [ngTemplateOutlet]="content" /></span>
  `,
  styleUrl: './badge.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'lc-badge', '[class]': 'variantClasses()' },
})
export class LcBadgeComponent {
  private readonly defaults = inject(LC_DEFAULTS);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Défaut `neutral` ; ignoré avec `status`. */
  readonly themeColor = input<LcThemeColor | undefined>(undefined);
  /** Défaut `flat` ; ignoré avec `status`. */
  readonly fillMode = input<LcFillMode | undefined>(undefined);
  readonly size = input<LcSize | undefined>(undefined);
  /** Mode état : rôle de couleur et icône par défaut. */
  readonly status = input<LcStatusBadgeKind | undefined>(undefined);
  /** Nom d'une icône `lc-icon` qui remplace celle du rôle ; ignoré sans `status`. */
  readonly icon = input<string>();

  protected readonly iconName = computed(() => this.icon() || LC_STATUS_ICONS[this.status() ?? 'neutral']);
  protected readonly variantClasses = computed(() => {
    const size = `lc-badge--${this.size() ?? this.defaults.size}`;
    const status = this.status();
    return status
      ? `lc-badge--status lc-badge--status-${status} ${size}`
      : `lc-badge--${this.fillMode() ?? 'flat'} lc-badge--${this.themeColor() ?? 'neutral'} ${size}`;
  });

  constructor() {
    if (isDevMode()) {
      // Le contenu n'est pas un signal : contrôlé une fois après le premier rendu.
      afterNextRender(() => {
        if (this.status() && !this.host.nativeElement.textContent?.trim()) {
          console.warn('[lc-badge] Le libellé (contenu) est obligatoire avec `status` : le statut ne doit pas reposer sur l\'icône ni la couleur seules.');
        }
      });
      effect(() => {
        if (!this.status()) return;
        if (this.themeColor() !== undefined) console.warn('[lc-badge] `themeColor` est ignoré quand `status` est posé.');
        if (this.fillMode() !== undefined) console.warn('[lc-badge] `fillMode` est ignoré quand `status` est posé.');
      });
    }
  }
}
