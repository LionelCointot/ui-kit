import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  TemplateRef,
  ViewContainerRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { FormValueControl, ValidationError } from '@angular/forms/signals';
import { LC_DEFAULTS, LC_LABELS, LcFillMode, LcIconComponent, LcRounded, LcSize, joinIds, lcDetachAnimated, lcUniqueId } from '@lionelcointot/ui-angular';
import { LC_FORM_FIELD, LC_FORM_FIELD_CONTROL, LcFormFieldControl } from '../form-field/form-field-control';
import { lcFilterOptions } from '../combobox/search-text';

/**
 * Choix de plusieurs éléments dans une liste avec recherche et cases. Le champ fermé dit la valeur seule, ou le nombre donné par
 * `countLabel` ; la liste reste ouverte pendant qu'on coche, les choix passent en tête à chaque ouverture. Implémente
 * `FormValueControl<readonly T[]>` (Signal Forms) et `[(value)]`. Composant voisin de `lc-combobox`, dont il reprend le cadre : le champ
 * fermé est un bouton (la recherche est dans le panneau, pour que le clavier du téléphone ne s'ouvre pas), la valeur est une liste.
 *
 * Clavier (motif ARIA APG « listbox » à choix multiple) : flèches, Entrée ; dans la liste, Espace, Début, Fin, Ctrl+A ; Échap ferme.
 * `selectAllLabel` ajoute au-dessus une case à trois états, atteinte par Tab.
 *
 * @example
 * <lc-multiselect [options]="cities" [displayWith]="cityName" [trackBy]="cityId" [countLabel]="cityCount" [(value)]="chosen" ariaLabel="Villes" />
 */
@Component({
  selector: 'lc-multiselect',
  imports: [LcIconComponent],
  template: `
    <div #frame class="lc-combobox__frame">
      <button #trigger type="button" role="combobox" class="lc-combobox__input lc-multiselect__trigger" aria-haspopup="dialog"
        [id]="inputId()" [disabled]="disabled()" [attr.aria-expanded]="open()" [attr.aria-controls]="open() ? panelId : null"
        [attr.aria-label]="ariaLabel() || null" [attr.aria-invalid]="showInvalid() ? 'true' : null"
        [attr.aria-required]="isRequired() ? 'true' : null" [attr.aria-readonly]="readonly() ? 'true' : null"
        [attr.aria-describedby]="describedBy()" (click)="toggle()" (keydown)="onTriggerKeydown($event)" (blur)="onTriggerBlur()">
        @if (summary(); as text) {
          {{ text }}
        } @else {
          <span class="lc-multiselect__placeholder">{{ placeholder() }}</span>
        }
      </button>
      <lc-icon class="lc-combobox__chevron" data-lc-turn name="chevron-down" aria-hidden="true" />
    </div>
    <ng-template #panel>
      <div class="lc-combobox-panel lc-multiselect-panel" data-lc-material="layer" role="dialog" [id]="panelId"
        [attr.aria-label]="panelLabel()" [attr.aria-labelledby]="panelLabelledBy()" (keydown)="onPanelKeydown($event)" (mousedown)="onPanelMousedown($event)">
        <input #search class="lc-multiselect-panel__search" type="text" role="combobox" autocomplete="off" autocapitalize="off"
          spellcheck="false" aria-autocomplete="list" aria-expanded="true" [attr.aria-controls]="listId"
          [attr.aria-activedescendant]="activeId()" [attr.aria-label]="labels.multiselectSearch"
          [attr.placeholder]="labels.multiselectSearch" [value]="query()" (input)="onSearch($event)" />
        @if (items().length === 0) {
          <p class="lc-combobox-panel__message">{{ labels.comboboxNoResults }}</p>
        }
        @if (selectAllLabel() && items().length > 0) {
          <button type="button" role="checkbox" class="lc-combobox-panel__option lc-multiselect-panel__option lc-multiselect-panel__all"
            [attr.aria-checked]="allState()" (click)="toggleAll()">
            <span class="lc-multiselect-panel__box" aria-hidden="true">
              @if (allState() !== 'false') {
                <lc-icon [name]="allState() === 'true' ? 'check' : 'minus'" />
              }
            </span>
            <span class="lc-multiselect-panel__label">{{ selectAllLabel() }}</span>
          </button>
        }
        <ul #list class="lc-combobox-panel__list lc-multiselect-panel__list" role="listbox" aria-multiselectable="true" tabindex="0"
          [id]="listId" [attr.aria-label]="panelLabel()" [attr.aria-labelledby]="panelLabelledBy()" [attr.aria-activedescendant]="activeId()">
          @for (item of items(); track trackBy()(item); let index = $index) {
            <li role="option" class="lc-combobox-panel__option lc-multiselect-panel__option" [id]="listId + '-' + index"
              [class.lc-combobox-panel__option--active]="index === activeIndex()" [attr.aria-selected]="selected().has(trackBy()(item))"
              (click)="pick(index)">
              <span class="lc-multiselect-panel__box" aria-hidden="true">
                @if (selected().has(trackBy()(item))) {
                  <lc-icon name="check" />
                }
              </span>
              <span class="lc-multiselect-panel__label">{{ displayWith()(item) }}</span>
            </li>
          }
        </ul>
      </div>
    </ng-template>
    <span class="lc-visually-hidden" aria-live="polite">{{ announcement() }}</span>
  `,
  styleUrls: ['../combobox/combobox.component.css', './multiselect.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: LC_FORM_FIELD_CONTROL, useExisting: forwardRef(() => LcMultiselectComponent) }],
  host: {
    class: 'lc-combobox lc-multiselect',
    '[class]': 'frameClasses()',
    '[class.lc-combobox--invalid]': 'showInvalid()',
    '[class.lc-combobox--disabled]': 'disabled()',
    '[class.lc-combobox--readonly]': 'readonly()',
    '[class.lc-combobox--open]': 'open()',
  },
})
export class LcMultiselectComponent<T> implements FormValueControl<readonly T[]>, LcFormFieldControl {
  private readonly overlay = inject(Overlay);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly injector = inject(Injector);
  private readonly defaults = inject(LC_DEFAULTS);
  protected readonly labels = inject(LC_LABELS);
  private readonly field = inject(LC_FORM_FIELD, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Éléments choisis, dans l'ordre de `options`. `required()` de Signal Forms accepte `[]` : pour exiger un choix, `minLength(path, 1)`. */
  readonly value = model<readonly T[]>([]);
  /** Éléments proposés, filtrés en mémoire par la recherche. */
  readonly options = input.required<readonly T[]>();
  /** Texte d'un élément (obligatoire). */
  readonly displayWith = input.required<(item: T) => string>();
  /** Clé stable d'un élément (obligatoire). */
  readonly trackBy = input.required<(item: T) => string>();
  /** Texte du champ à partir de deux choix, ex. « 4 copropriétés » (obligatoire). */
  readonly countLabel = input.required<(count: number) => string>();
  /** Libellé d'une première ligne à trois états (« Tout sélectionner ») qui porte sur les résultats de la recherche ; absente sans libellé. */
  readonly selectAllLabel = input<string>();
  readonly placeholder = input('');
  readonly inputId = input<string>(lcUniqueId('multiselect'));
  /** Nom accessible quand le contrôle est utilisé hors de `lc-form-field`. */
  readonly ariaLabel = input<string>();
  readonly size = input<LcSize | undefined>(undefined);
  readonly fillMode = input<LcFillMode | undefined>(undefined);
  readonly rounded = input<LcRounded | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  readonly touch = output<void>();

  readonly controlId = computed(() => this.inputId());
  readonly labelable = true;

  protected readonly panelId = lcUniqueId('multiselect-panel');
  protected readonly listId = lcUniqueId('listbox');
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly frame = viewChild.required<ElementRef<HTMLElement>>('frame');
  private readonly panel = viewChild.required<TemplateRef<unknown>>('panel');

  protected readonly open = signal(false);
  protected readonly query = signal('');
  protected readonly active = signal(0);
  protected readonly announcement = signal('');
  /** Clés choisies à l'ouverture : elles restent en tête tant que la liste est ouverte. */
  private readonly first = signal<ReadonlySet<string>>(new Set());
  private readonly blurred = signal(false);
  /** Liste ouverte : on y compose encore, l'erreur attend. */
  readonly composing = computed(() => this.open());

  protected readonly selected = computed<ReadonlySet<string>>(() => new Set(this.value().map((item) => this.trackBy()(item))));
  private readonly ordered = computed(() => {
    const first = this.first();
    const onTop = (item: T) => first.has(this.trackBy()(item));
    return [...this.options().filter(onTop), ...this.options().filter((item) => !onTop(item))];
  });
  protected readonly items = computed(() => lcFilterOptions(this.ordered(), this.query(), (item) => [this.displayWith()(item)]));
  /** `aria-checked` de la ligne « Tout sélectionner », sur les résultats affichés. */
  protected readonly allState = computed(() => {
    const items = this.items();
    const count = items.filter((item) => this.selected().has(this.trackBy()(item))).length;
    return count === 0 ? 'false' : count === items.length ? 'true' : 'mixed';
  });
  /** `active` borné : `options` peut raccourcir liste ouverte. */
  protected readonly activeIndex = computed(() => Math.max(0, Math.min(this.active(), this.items().length - 1)));
  protected readonly activeId = computed(() => (this.items().length > 0 ? `${this.listId}-${this.activeIndex()}` : null));
  protected readonly summary = computed(() => {
    const value = this.value();
    if (value.length === 0) return '';
    return value.length === 1 ? this.displayWith()(value[0]) : this.countLabel()(value.length);
  });
  /** Nom du panneau et de la liste : `ariaLabel`, sinon le libellé de `lc-form-field` (comme `lc-combobox`), sinon le texte d'attente. */
  protected readonly panelLabelledBy = computed(() => (this.ariaLabel() ? null : (this.field?.labelId ?? null)));
  protected readonly panelLabel = computed(() =>
    this.panelLabelledBy() ? null : this.ariaLabel() || this.placeholder() || this.labels.multiselectSearch);
  protected readonly showInvalid = computed(() =>
    this.field ? this.field.showInvalid() : this.invalid() && (this.touched() || this.blurred()) && !this.composing());
  protected readonly isRequired = computed(() => this.required() || (this.field?.isRequired() ?? false));
  protected readonly describedBy = computed(() => this.field?.describedBy() ?? joinIds());
  protected readonly frameClasses = computed(() => {
    const size = this.size() ?? this.defaults.size;
    const fillMode = this.fillMode() ?? this.defaults.fillMode;
    const rounded = this.rounded() ?? this.defaults.rounded;
    return `lc-combobox lc-multiselect lc-combobox--${size} lc-combobox--${fillMode} lc-combobox--rounded-${rounded}`;
  });

  private overlayRef?: OverlayRef;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.overlayRef?.dispose());
    effect(() => {
      if (this.disabled()) untracked(() => this.close());
    });
  }

  /** Seul un appui dans la recherche prend le focus : ailleurs il le perdrait, et Échap fermerait le tiroir qui porte le champ. */
  protected onPanelMousedown(event: Event): void {
    if ((event.target as Element).tagName !== 'INPUT') event.preventDefault();
  }

  focus(options?: FocusOptions): void {
    this.trigger().nativeElement.focus(options);
  }

  protected toggle(): void {
    if (this.open()) this.close();
    else this.show();
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    this.show();
  }

  protected onTriggerBlur(): void {
    // Panneau ouvert : le focus n'a fait que passer dans la recherche ou la liste.
    if (!this.open()) this.leave();
  }

  protected onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.active.set(0);
    const count = this.items().length;
    this.announcement.set(count === 0 ? this.labels.comboboxNoResults : this.labels.comboboxResultsCount(count));
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    const role = (event.target as Element).getAttribute('role');
    const inList = role === 'listbox';
    // La ligne « Tout sélectionner » est un bouton : Entrée, Espace et Tab y sont natifs.
    if (role === 'checkbox' && event.key !== 'Escape') return;
    const last = this.items().length - 1;
    if (event.key === 'Escape') {
      // Traitée ici : le tiroir ou la feuille qui porte le champ reste ouvert.
      event.stopPropagation();
      this.closeToTrigger();
    } else if (event.key === 'Tab') {
      // Sortie du panneau : Tab depuis la liste part du champ vers la suite, Maj+Tab depuis la recherche revient au champ.
      if (inList === event.shiftKey) return;
      this.closeToTrigger();
      if (!event.shiftKey) return;
    } else if (event.key === 'ArrowDown') {
      this.activate(Math.min(last, this.activeIndex() + 1));
    } else if (event.key === 'ArrowUp') {
      this.activate(Math.max(0, this.activeIndex() - 1));
    } else if (event.key === 'Enter' || (inList && event.key === ' ')) {
      this.pick(this.activeIndex());
    } else if (inList && event.key === 'Home') {
      this.activate(0);
    } else if (inList && event.key === 'End') {
      this.activate(last);
    } else if (inList && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') {
      this.toggleAll();
    } else {
      return;
    }
    event.preventDefault();
  }

  protected pick(index: number): void {
    const item = this.items()[index];
    if (item === undefined || this.disabled() || this.readonly()) return;
    this.active.set(index);
    const keys = new Set(this.selected());
    const key = this.trackBy()(item);
    if (!keys.delete(key)) keys.add(key);
    this.choose(keys);
  }

  /** Tout ce que la recherche montre : coché d'un coup, ou décoché s'il l'était déjà. */
  protected toggleAll(): void {
    if (this.disabled() || this.readonly()) return;
    const shown = this.items().map((item) => this.trackBy()(item));
    const all = this.allState() === 'true';
    const keys = new Set(this.selected());
    for (const key of shown) {
      if (all) keys.delete(key);
      else keys.add(key);
    }
    this.choose(keys);
  }

  private choose(keys: ReadonlySet<string>): void {
    const trackBy = this.trackBy();
    const known = new Set(this.options().map((item) => trackBy(item)));
    // Un choix absent des propositions (liste partielle) n'est pas perdu.
    this.value.set([
      ...this.options().filter((item) => keys.has(trackBy(item))),
      ...this.value().filter((item) => !known.has(trackBy(item)) && keys.has(trackBy(item))),
    ]);
  }

  private activate(index: number): void {
    this.active.set(Math.max(0, index));
    document.getElementById(`${this.listId}-${this.active()}`)?.scrollIntoView?.({ block: 'nearest' });
  }

  private show(): void {
    if (this.open() || this.disabled() || this.readonly()) return;
    this.first.set(this.selected());
    this.query.set('');
    this.active.set(0);
    const frame = this.frame().nativeElement;
    if (!this.overlayRef) {
      this.overlayRef = this.overlay.create({
        positionStrategy: this.overlay.position().flexibleConnectedTo(frame).withFlexibleDimensions(true).withViewportMargin(8)
          .withPositions([
            { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
            { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', panelClass: 'lc-overlay--above' },
          ]),
        scrollStrategy: this.overlay.scrollStrategies.reposition(),
        panelClass: 'lc-combobox-overlay',
      });
      this.overlayRef.outsidePointerEvents().subscribe((event) => {
        if (!this.host.nativeElement.contains(event.target as Node)) this.close();
      });
    }
    this.overlayRef.updateSize({ width: frame.getBoundingClientRect().width });
    // Réouverture pendant le fondu de fermeture : le rattachement annule le retrait.
    if (this.overlayRef.hasAttached()) this.overlayRef.detach();
    this.overlayRef.attach(new TemplatePortal(this.panel(), this.viewContainerRef));
    this.open.set(true);
    afterNextRender(() => {
      // Au doigt, la recherche ne prend pas le focus : le clavier ne s'ouvre que si on la touche.
      const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
      const element = this.overlayRef?.overlayElement.querySelector<HTMLElement>(touch ? '[role="listbox"]' : 'input');
      element?.focus({ preventScroll: true });
    }, { injector: this.injector });
  }

  private closeToTrigger(): void {
    this.focus();
    this.close();
  }

  private close(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.announcement.set('');
    if (this.overlayRef) void lcDetachAnimated(this.overlayRef);
    if (document.activeElement !== this.trigger().nativeElement) this.leave();
  }

  private leave(): void {
    this.blurred.set(true);
    this.touch.emit();
  }
}
