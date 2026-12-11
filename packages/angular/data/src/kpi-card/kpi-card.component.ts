import { ChangeDetectionStrategy, Component, booleanAttribute, computed, contentChild, effect, inject, input } from '@angular/core';
import { LC_LABELS, LcCountUpDirective, LcFlashDirective, LcFormatService, LcIconComponent, LcRevealDirective, LcSkeletonComponent, LcThemeColor, LcTruncateDirective, LcValueFormat, lcDataState, lcRevealHost } from '@lionelcointot/ui-angular';
import { LcKpiCardLinkDirective } from './kpi-card-link.directive';

export interface LcKpiDelta {
  readonly value: number;
  readonly format: LcValueFormat;
  readonly trend: 'up' | 'down' | 'flat';
  readonly sentiment: 'positive' | 'negative' | 'neutral';
}

const TREND_ICONS = { up: 'arrow-up', down: 'arrow-down', flat: 'arrow-right' } as const;

/**
 * Carte indicateur (entrée `tilt`, chiffre qui compte) : libellé et précision coupés sur une ligne par « … » (`lcTruncate`), la valeur jamais (un chiffre coupé ment), valeur principale (chiffres tabulaires), pied ancré en bas avec la variation
 * (flèche de tendance et signe à l'écran, mot de tendance pour les lecteurs d'écran : jamais la couleur seule) et la précision. `fillMode="solid"` : tuile pleine de `themeColor`. L'emplacement `[lcKpiVisual]` accueille une sparkline.
 */
@Component({
  selector: 'lc-kpi-card',
  imports: [LcIconComponent, LcSkeletonComponent, LcCountUpDirective, LcFlashDirective, LcTruncateDirective],
  providers: lcRevealHost('tilt'),
  hostDirectives: [{ directive: LcRevealDirective, inputs: ['lcReveal', 'lcRevealIndex'] }],
  template: `
    <p class="lc-kpi-card__label"><span lcTruncate>{{ label() }}</span></p>
    @if (skeleton()) {
      <lc-skeleton shape="text" width="60%" height="2rem" />
    } @else {
      @if (counted()) {
        <!-- Le comptage démarre au montage, sans délai de couche, comme sur le site : la carte, elle, entre à 100 ms + rang × rythme. -->
        <p class="lc-kpi-card__value" [class.lc-kpi-card__value--stale]="stale()" [class.lc-reloading__value]="reloading()" [lcCountUp]="value() ?? 0" [lcCountUpFormat]="format()" [lcFlash]="value()"></p>
      } @else {
        <p class="lc-kpi-card__value" [class.lc-kpi-card__value--stale]="stale()" [class.lc-reloading__value]="reloading()">{{ displayText() }}</p>
      }
      <div class="lc-kpi-card__footer">
        <div class="lc-kpi-card__details">
          @if (delta(); as change) {
            <p class="lc-kpi-card__delta" [class]="'lc-kpi-card__delta--' + change.sentiment">
              <lc-icon [name]="trendIcon()" />
              <span>{{ deltaText() }}</span>
              <span class="lc-kpi-card__trend lc-visually-hidden">{{ trendWord() }}</span>
            </p>
          }
          @if (hint()) {
            <p class="lc-kpi-card__hint"><span lcTruncate>{{ hint() }}</span></p>
          }
        </div>
        @if (link()) {
          <lc-icon class="lc-kpi-card__chevron" name="chevron-right" aria-hidden="true" />
        }
      </div>
    }
    <div class="lc-kpi-card__visual"><ng-content select="[lcKpiVisual]" /></div>
    <ng-content select="a[lcKpiCardLink]" />
  `,
  styleUrl: './kpi-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'lc-kpi-card',
    '[class]': 'variantClass()',
    '[attr.role]': "link() ? null : 'group'",
    '[attr.aria-label]': 'link() ? null : accessibleName()',
    '[attr.data-lc-truncate-zone]': "link() ? '' : null",
    '[attr.aria-busy]': "busy() ? 'true' : null",
    '[class.lc-reloading]': 'reloading()',
  },
})
export class LcKpiCardComponent {
  private readonly formatService = inject(LcFormatService);
  private readonly labels = inject(LC_LABELS);

  constructor() {
    effect(() => this.link()?.name.set(this.linkName()));
  }

  readonly label = input.required<string>();
  /** `undefined` (avec `valueText` aussi) : squelette ; `null` : « — ». */
  readonly value = input<number | null | undefined>(undefined);
  readonly format = input<LcValueFormat>('number');
  /**
   * Texte affiché à la place de la valeur numérique formatée (ex. « 7 ans et 4 mois », « Dès l'achat », « Aucun ») ;
   * il nomme aussi la carte pour les technologies d'assistance. `null` ou `undefined` : la valeur est formatée selon `format`.
   */
  readonly valueText = input<string | null | undefined>(undefined);
  readonly delta = input<LcKpiDelta>();
  readonly hint = input<string>();
  readonly loading = input(false, { transform: booleanAttribute });
  /** Recalcul en cours : fine barre de progression en haut, valeur intacte. */
  readonly stale = input(false, { transform: booleanAttribute });
  /** Couleur de la tuile pleine (`fillMode="solid"`) ; sans effet en contour. */
  readonly themeColor = input<LcThemeColor>('neutral');
  readonly fillMode = input<'outline' | 'solid'>('outline');
  /** `horizontal` : libellé et pied à gauche, chiffre à droite, suivi du chevron en forme lien (même rangée). */
  readonly layout = input<'vertical' | 'horizontal'>('vertical');
  /**
   * Carte verticale étirée par sa grille : le pied reste sous le chiffre et `[lcKpiVisual]` prend la hauteur restante (un `lc-chart-frame` y garde son lien « Voir les données » en bas).
   * L'alignement des pieds d'une rangée ne s'applique alors plus à cette carte.
   */
  readonly visualFill = input(false, { transform: booleanAttribute });

  /** Ancre projetée : toute la carte devient le lien (le nom accessible passe de la carte à l'ancre). */
  protected readonly link = contentChild(LcKpiCardLinkDirective);

  protected readonly variantClass = computed(
    () => `lc-kpi-card--${this.fillMode()} lc-kpi-card--${this.themeColor()} lc-kpi-card--${this.layout()}${this.link() ? ' lc-kpi-card--linked' : ''}${this.visualFill() ? ' lc-kpi-card--visual-fill' : ''}`,
  );

  /** Une valeur numérique sans texte libre : le chiffre compte jusqu'à elle (`lcCountUp`) et flashe à chaque changement. */
  protected readonly counted = computed(() => this.valueText() == null && this.value() != null);
  private readonly dataState = computed(() => lcDataState(this.valueText() ?? this.value(), this.loading()));
  protected readonly skeleton = computed(() => this.dataState() === 'loading');
  protected readonly reloading = computed(() => this.stale() && this.dataState() === 'ready');
  protected readonly busy = computed(() => this.skeleton() || this.reloading());
  protected readonly displayText = computed(() => this.valueText() ?? this.formatService.format(this.value() ?? null, this.format()));
  /** Nom du groupe : libellé et valeur affichée (le texte libre remplace le nombre). */
  protected readonly accessibleName = computed(() => this.labels.kpiCardName({ label: this.label(), value: this.skeleton() ? undefined : this.displayText() }));
  /** Libellé, valeur, variation et tendance, précision : les parties absentes sont omises (en chargement, le libellé seul). */
  protected readonly linkName = computed(() => {
    if (this.skeleton()) return this.accessibleName();
    const change = this.delta();
    return this.labels.kpiCardName({ label: this.label(), value: this.displayText(), delta: change && `${this.deltaText()} ${this.trendWord()}`, hint: this.hint() });
  });
  protected readonly trendIcon = computed(() => TREND_ICONS[this.delta()?.trend ?? 'flat']);
  /** Mot de la tendance, jamais sans `delta` (le gabarit le garde) : une variation nulle dit « stable » (`flat`). */
  protected readonly trendWord = computed(() => {
    const { kpiTrendUp, kpiTrendDown, kpiTrendFlat } = this.labels;
    return { up: kpiTrendUp, down: kpiTrendDown, flat: kpiTrendFlat }[this.delta()?.trend ?? 'flat'];
  });
  protected readonly deltaText = computed(() => {
    const delta = this.delta();
    if (!delta) return '';
    const sign = delta.value > 0 ? '+' : delta.value < 0 ? '−' : '';
    return `${sign}${this.formatService.format(Math.abs(delta.value), delta.format)}`;
  });
}
