import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  isDevMode,
  model,
  output,
  afterNextRender,
  afterRenderEffect,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { LC_DEFAULTS, LcIconComponent, LcOption, LcSize, LcTruncateDirective, joinIds, lcAnimationCount, lcAnimationsSettled, lcIndicatorRect, lcPlaceIndicator, lcStretchRelief, lcUniqueId } from '@lionelcointot/ui-angular';
import { LC_FORM_FIELD, LC_FORM_FIELD_CONTROL, LcFormFieldControl } from '../form-field/form-field-control';

interface SegmentView<T> {
  readonly option: LcOption<T>;
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly tabIndex: 0 | -1;
}

/**
 * Contrôle segmenté (`role="radiogroup"`, options `role="radio"`) : un seul choix parmi quelques options.
 * Focus itinérant : les flèches déplacent le focus et la sélection, Début et Fin vont aux extrémités,
 * Tab sort du groupe. Implémente `FormValueControl<T | null>` (Signal Forms) et `[(value)]`.
 * Une pastille levée à deux bords glisse sous l'option active, sur une piste creusée ; elle marque seule le choix (pas de coche : décision de l'utilisateur,
 * 2026-12-24). Les segments ont la même largeur ; un libellé trop long est coupé sur une ligne par « … » (`lcTruncate`). Avec `controlled`, un choix n'est qu'une demande
 * (`valueRequest`) : `value` ne change que quand le parent la modifie (par exemple après confirmation).
 */
@Component({
  selector: 'lc-segmented-control',
  imports: [LcIconComponent, LcTruncateDirective],
  template: `
    <span class="lc-segmented-control__pill" aria-hidden="true"><span #indicator class="lc-segmented-control__indicator"><span class="lc-segmented-control__stretch"></span></span></span>
    @for (segment of segments(); track $index) {
      <button #segment type="button" role="radio" class="lc-segmented-control__option"
        [attr.aria-checked]="segment.selected" [tabIndex]="segment.tabIndex" [disabled]="segment.disabled"
        (click)="select(segment.option)" (keydown)="onKeydown($event, $index)" (blur)="touch.emit()">
        @if (segment.option.icon) {
          <lc-icon [name]="segment.option.icon" />
        }
        <span lcTruncate>{{ segment.option.label }}</span>
      </button>
    }
    <!-- Libellés dans la couleur de la pastille, rognés à ses deux bords pendant le trajet : la feuille du composant. Texte par attribut, pour ne pas le répéter dans la page. -->
    @if (inked()) {
      <span #ink class="lc-segmented-control__ink" aria-hidden="true">
        <span class="lc-segmented-control__ink-edge">
          @for (segment of segments(); track $index) {
            <span class="lc-segmented-control__ink-segment" [class.lc-segmented-control__ink-segment--disabled]="segment.disabled">
              @if (segment.option.icon) {
                <lc-icon [name]="segment.option.icon" />
              }
              <span class="lc-segmented-control__ink-label" [attr.data-label]="segment.option.label"></span>
            </span>
          }
        </span>
      </span>
    }
  `,
  styleUrl: './segmented-control.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: LC_FORM_FIELD_CONTROL, useExisting: forwardRef(() => LcSegmentedControlComponent) }],
  host: {
    class: 'lc-segmented-control',
    role: 'radiogroup',
    '[attr.id]': 'id()',
    '[attr.aria-label]': 'ariaLabel() || null',
    '[attr.aria-labelledby]': 'ariaLabel() ? null : (field?.labelId ?? null)',
    '[attr.aria-describedby]': 'describedBy()',
    '[attr.aria-disabled]': "disabled() ? 'true' : null",
    '[class]': "'lc-segmented-control--' + resolvedSize()",
    '[class.lc-segmented-control--full-width]': 'fullWidth()',
    '[class.lc-segmented-control--tracked]': 'indicatorProgress() !== null',
    '(pointerenter)': 'readInk()',
    '(focusin)': 'readInk()',
  },
})
export class LcSegmentedControlComponent<T> implements FormValueControl<T | null>, LcFormFieldControl {
  private readonly defaults = inject(LC_DEFAULTS);
  protected readonly field = inject(LC_FORM_FIELD, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly options = input.required<readonly LcOption<T>[]>();
  readonly value = model<T | null>(null);
  /** Nom accessible du groupe (obligatoire hors de `lc-form-field`, sinon le libellé du champ est utilisé). */
  readonly ariaLabel = input<string>();
  /** Identifiants supplémentaires ajoutés à `aria-describedby` du groupe (aide fournie par un composant parent). */
  readonly extraDescribedBy = input<string | null>(null);
  readonly size = input<LcSize | undefined>(undefined);
  readonly fullWidth = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly id = input<string>(lcUniqueId('segmented'));
  /**
   * Position réelle de la sélection, de 0 à n - 1 (`progress()` d'un `lc-swipe-panels`) : un fond suit cette position entre les
   * segments voisins, sans transition, et le segment choisi perd son propre fond. `null` : rendu habituel (la pastille glisse vers le choix).
   */
  readonly indicatorProgress = input<number | null>(null);
  /** Valeur pilotée : un choix émet `valueRequest` sans changer `value` ; l'affichage suit seulement `value`. */
  readonly controlled = input(false, { transform: booleanAttribute });
  /** Choix de l'utilisateur en mode `controlled`. */
  readonly valueRequest = output<T | null>();
  /** Émis quand le focus quitte une option (champ « touché » pour Signal Forms). */
  readonly touch = output<void>();

  readonly controlId = computed(() => this.id());
  readonly labelable = false;

  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('segment');
  private readonly indicator = viewChild<ElementRef<HTMLElement>>('indicator');
  protected readonly resolvedSize = computed(() => this.size() ?? this.defaults.size);
  protected readonly describedBy = computed(() => joinIds(this.field?.describedBy(), this.extraDescribedBy()));

  private readonly ink = viewChild<ElementRef<HTMLElement>>('ink');
  /** Le thème donne au texte une couleur propre à la pastille : elle ne se lit pas sur la piste, ni celle de la piste sur la pastille. */
  protected readonly inked = signal(false);

  private placed = false;
  private inkRun = 0;

  protected readonly segments = computed<readonly SegmentView<T>[]>(() => {
    const options = this.options();
    const selectedIndex = options.findIndex((option) => Object.is(option.value, this.value()));
    const focusIndex = selectedIndex >= 0 ? selectedIndex : options.findIndex((option) => !option.disabled);
    return options.map((option, index) => ({
      option,
      selected: index === selectedIndex,
      disabled: this.disabled() || !!option.disabled,
      tabIndex: index === focusIndex ? 0 : -1,
    }));
  });

  constructor() {
    afterRenderEffect((onCleanup) => {
      const indicator = this.indicator()?.nativeElement;
      const tracked = this.indicatorProgress();
      const segments = this.segments();
      const selected = segments.findIndex((segment) => segment.selected);
      const progress = tracked ?? selected;
      const buttons = this.buttons();
      const ink = this.ink()?.nativeElement;
      this.readInk();
      if (!indicator) {
        this.placed = false;
        return;
      }
      const place = (instant: boolean): void => {
        // Rectangles fractionnaires (les options se partagent la largeur) : `offsetLeft` / `offsetWidth` arrondis décaleraient la pastille d'un pixel.
        const origin = this.host.getBoundingClientRect().left + this.host.clientLeft;
        const rects = buttons.map(({ nativeElement: button }) => {
          const box = button.getBoundingClientRect();
          return { left: box.left - origin, width: box.width };
        });
        const rect = progress < 0 ? null : lcIndicatorRect(rects, progress);
        indicator.hidden = !rect;
        if (!rect) return;
        // shortcut: écriture directe dans le DOM, car la classe `--instant` doit précéder la position dans le même rappel ; à lever si l'on passe aux liaisons de signaux.
        indicator.classList.toggle('lc-segmented-control__indicator--instant', instant);
        const last = rects.at(-1)!;
        lcPlaceIndicator(indicator, 'x', rect.left, rect.left + rect.width, Math.max(last.left + last.width, rect.left + rect.width));
        lcStretchRelief(indicator);
        if (ink) this.placeInk(ink, indicator, rect.left, this.host.clientWidth - rect.left - rect.width, instant);
      };
      place(tracked !== null || !this.placed);
      this.placed = true;
      // Une largeur qui change (pleine largeur, rotation) déplace les segments sans changer la sélection : repose la pastille sans glissement.
      let width = this.host.offsetWidth;
      const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
        if (this.host.offsetWidth !== width) place(true);
        width = this.host.offsetWidth;
      });
      observer?.observe(this.host);
      onCleanup(() => observer?.disconnect());
    });
    if (isDevMode()) {
      afterNextRender(() => {
        if (!this.ariaLabel() && !this.field && !this.host.hasAttribute('aria-labelledby')) {
          console.warn('[lc-segmented-control] ariaLabel est obligatoire hors de lc-form-field.');
        }
      });
    }
  }

  /** Relu aussi à l'approche du pointeur ou du focus : après un changement de thème, l'encre doit être en place avant le premier trajet. */
  protected readInk(): void {
    this.inked.set(getComputedStyle(this.host).getPropertyValue('--lc-segmented-control-pill-fg').trim() !== '');
  }

  /** Rogne l'encre aux deux bords de la pastille (mêmes durées et courbes, en CSS) et ne la montre que pendant le trajet, ou entre deux segments quand la pastille suit le doigt. */
  private placeInk(ink: HTMLElement, indicator: HTMLElement, left: number, right: number, instant: boolean): void {
    ink.classList.toggle('lc-segmented-control__ink--instant', instant);
    ink.dataset['direction'] = indicator.dataset['direction'] ?? 'forward';
    ink.style.clipPath = `inset(0 0 0 ${left}px)`;
    (ink.firstElementChild as HTMLElement).style.clipPath = `inset(0 ${right}px 0 0)`;
    const run = ++this.inkRun;
    const glide = (on: boolean): void => { this.host.classList.toggle('lc-segmented-control--gliding', on); };
    const progress = this.indicatorProgress();
    const moving = progress === null && lcAnimationCount(indicator) > 0;
    glide(moving || (progress !== null && !Number.isInteger(progress)));
    if (moving) void lcAnimationsSettled(indicator, ['left', 'width', 'clip-path']).then(() => { if (run === this.inkRun) glide(false); });
  }

  focus(options?: FocusOptions): void {
    const index = this.segments().findIndex((segment) => segment.tabIndex === 0);
    this.buttons()[Math.max(0, index)]?.nativeElement.focus(options);
  }

  protected select(option: LcOption<T>): void {
    if (this.disabled() || option.disabled) return;
    if (this.controlled()) this.valueRequest.emit(option.value);
    else this.value.set(option.value);
  }

  protected onKeydown(event: KeyboardEvent, index: number): void {
    const target = this.targetIndex(event.key, index);
    if (target === null) return;
    event.preventDefault();
    const segment = this.segments()[target];
    this.select(segment.option);
    this.buttons()[target]?.nativeElement.focus();
  }

  /** Index de l'option suivante activable selon la touche (les options désactivées sont sautées). */
  private targetIndex(key: string, from: number): number | null {
    const enabled = this.segments().map((segment, index) => (segment.disabled ? -1 : index)).filter((index) => index >= 0);
    if (enabled.length === 0) return null;
    const rtl = getComputedStyle(this.host).direction === 'rtl';
    const position = enabled.indexOf(from);
    switch (key) {
      case 'ArrowRight':
        return enabled[(position + (rtl ? enabled.length - 1 : 1)) % enabled.length];
      case 'ArrowLeft':
        return enabled[(position + (rtl ? 1 : enabled.length - 1)) % enabled.length];
      case 'ArrowDown':
        return enabled[(position + 1) % enabled.length];
      case 'ArrowUp':
        return enabled[(position + enabled.length - 1) % enabled.length];
      case 'Home':
        return enabled[0];
      case 'End':
        return enabled[enabled.length - 1];
      default:
        return null;
    }
  }
}
