import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, booleanAttribute, computed, contentChildren, inject, input, output } from '@angular/core';
import { LC_LABELS, LcButtonComponent, LcFormatService, LcIconComponent, LcRevealDirective, LcSkeletonComponent, LcSpinnerComponent, LcStaggerDirective, LcTruncateDirective, LcValueFormat, lcDataState } from '@lionelcointot/ui-angular';
import { LcBadgeComponent } from '@lionelcointot/ui-angular/feedback';
import { LcDescriptionValueDirective } from './description-value.directive';

export interface LcDescriptionItem {
  /** Clé du modèle de valeur (`ng-template[lcDescriptionValue]`) qui remplace la valeur de cet élément. */
  readonly id?: string;
  readonly term: string;
  readonly value: unknown;
  /** La valeur passe à la ligne au lieu d'être coupée (adresse, note). */
  readonly wrap?: boolean;
  /** Le terme passe à la ligne au lieu d'être coupé. */
  readonly wrapTerm?: boolean;
  readonly format?: LcValueFormat;
  readonly detail?: string;
  /** Ligne de total : en gras, séparée par un trait. */
  readonly emphasis?: boolean;
  /** Mention à côté du terme (ex. « estimation »). */
  readonly badge?: string;
  /** Action de la ligne (ex. « Modifier ») : bouton plat après la valeur ; la sortie `itemAction` émet l'index de la ligne. */
  readonly action?: LcDescriptionItemAction;
}

export interface LcDescriptionItemAction {
  /** Texte visible du bouton. */
  readonly label: string;
  /** Nom accessible complet quand le texte visible seul est ambigu (ex. « Modifier : Date de création »). */
  readonly ariaLabel?: string;
  /**
   * La ligne entière est la cible : un chevron remplace le mot, et le clic donne le focus au bouton.
   * Nom accessible : `ariaLabel`, sinon `LC_LABELS.descriptionRowAction` (terme, valeur formatée, `label`) ; avec un modèle de valeur, écrire `ariaLabel`.
   * Rien d'interactif dans le modèle de valeur d'une telle ligne : le bouton le recouvre.
   * Le fond et l'anneau dépassent la liste de 8 px de chaque côté : le conteneur garde au moins cette marge. Valeur longue : préférer `wrap`.
   */
  readonly wholeRow?: boolean;
  /** La ligne attend une réponse : indicateur, `aria-busy`, l'activer n'émet rien, le focus reste. */
  readonly busy?: boolean;
}

/**
 * Liste de définitions (`<dl>`) : paires terme / valeur formatée, avec ligne de total et mention.
 * Terme (sauf `wrapTerm`), valeur (sauf `wrap`) et détail tiennent sur une ligne, coupés par « … » (`lcTruncate`) ; la mention et l'action gardent leur taille ; la mention reste sur la première ligne du terme, l'action aussi en `inline` (en `stacked`, elle est sous la valeur).
 * `action.wholeRow` : un seul bouton étendu sur la ligne (44 px au moins) à la place du mot ; les lignes sans action réservent alors la place du chevron.
 * Une valeur se remplace par un modèle : `<ng-template lcDescriptionValue="id" let-item>` (`LcDescriptionValueDirective`), dont le texte n'est pas coupé par le composant.
 */
@Component({
  selector: 'lc-description-list',
  imports: [LcBadgeComponent, LcButtonComponent, LcIconComponent, LcRevealDirective, LcSkeletonComponent, LcSpinnerComponent, LcTruncateDirective, NgTemplateOutlet],
  hostDirectives: [LcStaggerDirective],
  template: `
    @if (state() === 'empty') {
      <p class="lc-description-list__empty">{{ emptyMessage() || labels.noData }}</p>
    } @else {
    <dl class="lc-description-list__list">
      @if (state() === 'loading') {
        @for (row of skeletonRows; track row) {
          <div class="lc-description-list__row lc-description-list__row--skeleton">
            <dt class="lc-description-list__term"><lc-skeleton /></dt>
            <dd class="lc-description-list__value"><lc-skeleton /></dd>
          </div>
        }
      }
      @for (item of list(); track $index) {
        @let touch = !!item.action?.wholeRow;
        <!-- Ligne à toucher : terme et valeur sont dans le nom du bouton, cachés ici pour n'être lus qu'une fois. -->
        @let spoken = touch ? 'true' : null;
        <div
          lcReveal
          class="lc-description-list__row"
          [class.lc-description-list__row--emphasis]="item.emphasis"
          [class.lc-description-list__row--touch]="touch"
          [class.lc-description-list__row--room]="hasTouch() && (touch || !item.action)"
          [attr.data-lc-truncate-zone]="touch ? '' : null"
        >
          <dt class="lc-description-list__term" [class.lc-description-list__term--wrap]="item.wrapTerm">
            @if (item.wrapTerm) {
              <span class="lc-description-list__term-text" [attr.aria-hidden]="spoken">{{ item.term }}</span>
            } @else {
              <span lcTruncate class="lc-description-list__term-text" [attr.aria-hidden]="spoken">{{ item.term }}</span>
            }
            @if (item.badge) {
              <lc-badge size="small">{{ item.badge }}</lc-badge>
            }
          </dt>
          <dd class="lc-description-list__value" [class.lc-reloading__value]="reloading()">
            @let template = item.id === undefined ? undefined : templates().get(item.id);
            @if (template) {
              <div class="lc-description-list__custom" [attr.aria-hidden]="spoken"><ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="{ $implicit: item }" /></div>
            } @else if (item.wrap) {
              <span [attr.aria-hidden]="spoken">{{ text(item) }}</span>
            } @else {
              <span lcTruncate [attr.aria-hidden]="spoken">{{ text(item) }}</span>
            }
            @if (item.detail) {
              <span lcTruncate class="lc-description-list__detail">{{ item.detail }}</span>
            }
          </dd>
          @if (item.action; as action) {
            @if (action.wholeRow) {
              <dd class="lc-description-list__hit">
                <button
                  type="button"
                  class="lc-description-list__row-button"
                  [attr.aria-label]="action.ariaLabel ?? labels.descriptionRowAction(item.term, text(item), action.label)"
                  [attr.aria-busy]="action.busy ? 'true' : null"
                  [attr.aria-disabled]="action.busy ? 'true' : null"
                  (click)="activate($event, action, $index)"
                >
                  @if (action.busy) {
                    <lc-spinner size="small" />
                  } @else {
                    <lc-icon name="chevron-right" aria-hidden="true" />
                  }
                </button>
              </dd>
            } @else {
              <dd class="lc-description-list__action">
                <button type="button" lcButton fillMode="flat" themeColor="primary" [loading]="!!action.busy" [attr.aria-label]="action.ariaLabel ?? null" (click)="itemAction.emit($index)">{{ action.label }}</button>
              </dd>
            }
          }
        </div>
      }
    </dl>
    }
  `,
  styleUrl: './description-list.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'lc-description-list',
    '[class.lc-description-list--inline]': "layout() === 'inline'",
    '[class.lc-description-list--stale]': 'reloading()',
    '[class.lc-reloading]': 'reloading()',
    '[attr.aria-busy]': "state() === 'loading' || reloading() ? 'true' : null",
  },
})
export class LcDescriptionListComponent {
  private readonly format = inject(LcFormatService);
  protected readonly labels = inject(LC_LABELS);

  /** `undefined` : squelette ; `null` ou `[]` : état vide. */
  readonly items = input.required<readonly LcDescriptionItem[] | null | undefined>();
  /** Squelette même avec des données. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Rechargement : données gardées, fine barre de progression en haut. Sans effet pendant le squelette. */
  readonly stale = input(false, { transform: booleanAttribute });
  /** Texte de l'état vide (défaut ou chaîne vide : `LC_LABELS.noData`). */
  readonly emptyMessage = input<string>();
  protected readonly skeletonRows = [0, 1, 2];
  private readonly valueTemplates = contentChildren(LcDescriptionValueDirective);
  /** Modèle par `id` : le dernier de même valeur gagne. */
  protected readonly templates = computed(() => new Map(this.valueTemplates().map((value) => [value.lcDescriptionValue(), value.template])));
  protected readonly state = computed(() => lcDataState(this.items(), this.loading()));
  protected readonly reloading = computed(() => this.stale() && this.state() === 'ready');
  /** Pas de ligne de donnée pendant le squelette, même avec des données et `loading`. */
  protected readonly list = computed(() => (this.state() === 'ready' ? this.items() ?? [] : []));
  readonly layout = input<'stacked' | 'inline'>('inline');
  /** Index (dans `items`) de la ligne dont l'action a été activée. */
  readonly itemAction = output<number>();

  protected readonly hasTouch = computed(() => this.list().some((item) => item.action?.wholeRow));

  /** Le bouton prend le focus (Safari ne le fait pas seul) : l'application le retrouve par `document.activeElement`, un dialogue du kit le lui rend. */
  protected activate(event: Event, action: LcDescriptionItemAction, index: number): void {
    (event.currentTarget as HTMLElement).focus({ preventScroll: true });
    if (!action.busy) this.itemAction.emit(index);
  }

  protected text(item: LcDescriptionItem): string {
    return this.format.format(item.value, item.format);
  }
}
