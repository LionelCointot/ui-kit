import { ActiveDescendantKeyManager, Highlightable } from '@angular/cdk/a11y';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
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
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  isDevMode,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { FormValueControl, ValidationError } from '@angular/forms/signals';
import {
  LC_DEFAULTS,
  LC_LABELS,
  LcButtonComponent,
  LcFillMode,
  LcIconComponent,
  LcRounded,
  LcSize,
  LcSpinnerComponent,
  joinIds,
  lcUniqueId,
  lcDetachAnimated,
} from '@lionelcointot/ui-angular';
import { LC_FORM_FIELD, LC_FORM_FIELD_CONTROL, LcFormFieldControl } from '../form-field/form-field-control';
import { LcComboboxOptionDirective } from './combobox-option.directive';
import { LcHighlightComponent } from './highlight.component';
import { lcFilterOptions, lcNormalizeSearchText } from './search-text';

/** Entrée de la liste : une option ou, en cas d'erreur de recherche, l'action « Réessayer ». */
type ComboboxEntry<T> = (OptionEntry<T> | RetryEntry) & Highlightable;

interface EntryBase {
  readonly id: string;
  readonly disabled: false;
}

interface OptionEntry<T> extends EntryBase {
  readonly kind: 'option';
  readonly item: T;
  readonly key: string;
  readonly label: string;
}

interface RetryEntry extends EntryBase {
  readonly kind: 'retry';
}

/** Fonction de recherche asynchrone : doit honorer `signal` (annulation) et renvoyer la liste complète des propositions. */
export type LcComboboxSearch<T> = (text: string, signal: AbortSignal) => Promise<readonly T[]>;

/** Réglages de la recherche d'un `lc-combobox` ; chaque champ absent prend son défaut. */
export interface LcComboboxSearchSettings<T> {
  /** Textes comparés au texte saisi en mode local (défaut : `displayWith`). */
  readonly keys?: (item: T) => readonly string[];
  /** Caractères saisis avant de chercher ou d'afficher des propositions (défaut : 0 en local, 2 en asynchrone). */
  readonly minChars?: number;
  /** Anti-rebond de la recherche asynchrone, en millisecondes (défaut : 200). */
  readonly debounceMs?: number;
  /** Nombre maximal de propositions affichées en mode local (défaut : 50). */
  readonly maxResults?: number;
  /** Ouvre la liste à la prise de focus (défaut : oui en local, non en asynchrone). */
  readonly openOnFocus?: boolean;
}

type SearchStatus = 'idle' | 'loading' | 'ready' | 'error';

const ANNOUNCE_DELAY_MS = 500;
const ASYNC_MIN_LENGTH = 2;
const DEFAULT_DEBOUNCE_MS = 200;
const DEFAULT_MAX_RESULTS = 50;

/** Erreur « trop de requêtes » : reconnue par `status === 429` ou `kind === 'rate-limited'` (sans dépendre d'un type précis). */
function isRateLimited(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const candidate = error as { status?: unknown; kind?: unknown };
  return candidate.status === 429 || candidate.kind === 'rate-limited';
}

/** Les styles actifs sont portés par le gabarit (`activeIndex`) : le gestionnaire n'a rien à appliquer. */
const NO_STYLES = { setActiveStyles: () => undefined, setInactiveStyles: () => undefined };

/**
 * Liste filtrable (motif ARIA « combobox avec liste ») : un `input` natif (`role="combobox"`) et un panneau CDK Overlay
 * (`role="listbox"`). La focalisation reste dans le champ (`aria-activedescendant`) ; le clavier vient de
 * `ActiveDescendantKeyManager`. Implémente `FormValueControl<T | null>` (Signal Forms) et `[(value)]`.
 *
 * Mode local : `options` filtrées en mémoire (`searchSettings.keys`, `lcFilterOptions`).
 *
 * @example
 * <lc-combobox [options]="cities" [displayWith]="cityName" [trackBy]="cityId" [(value)]="city" ariaLabel="Ville" />
 */
@Component({
  selector: 'lc-combobox',
  imports: [LcButtonComponent, LcIconComponent, LcSpinnerComponent, LcHighlightComponent, NgTemplateOutlet],
  template: `
    <div #frame class="lc-combobox__frame" (click)="focus()">
      <input #input class="lc-combobox__input" type="text" role="combobox" autocomplete="off" autocapitalize="off"
        spellcheck="false" aria-autocomplete="list" [id]="inputId()" [value]="text()" [disabled]="disabled()"
        [readOnly]="readonly()" [attr.placeholder]="placeholder() || null" [attr.aria-label]="ariaLabel() || null"
        [attr.aria-expanded]="expanded()" [attr.aria-controls]="controlsId()" [attr.aria-activedescendant]="activeId()"
        [attr.aria-invalid]="showInvalid() ? 'true' : null" [attr.aria-required]="isRequired() ? 'true' : null"
        [attr.aria-describedby]="describedBy()" [attr.aria-readonly]="readonly() ? 'true' : null"
        (input)="onInput($event)" (focus)="onFocus()" (blur)="onBlur()" (keydown)="onKeydown($event)" (click)="onInputClick()" />
      @if (status() === 'loading') {
        <lc-spinner class="lc-combobox__spinner" size="small" [label]="labels.comboboxSearching" />
      }
      @if (showClear()) {
        <button lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" rounded="full" size="small"
          class="lc-combobox__clear" tabindex="-1" [attr.aria-label]="labels.comboboxClear"
          (mousedown)="$event.preventDefault()" (click)="clear(); $event.stopPropagation()"><lc-icon name="x" /></button>
      }
      @if (openOnFocusResolved()) {
        <lc-icon class="lc-combobox__chevron" data-lc-turn name="chevron-down" aria-hidden="true" />
      }
    </div>
    @if (showHint()) {
      <p class="lc-combobox__hint" [id]="hintId"><lc-icon name="circle-alert" />{{ failureMessage() ?? labels.comboboxChooseProposal }}</p>
    }
    <ng-template #panel>
      @if (entries().length > 0 || panelMessage()) {
        <div class="lc-combobox-panel" data-lc-material="layer" (mousedown)="$event.preventDefault()">
          @if (panelMessage(); as message) {
            <p class="lc-combobox-panel__message">{{ message }}</p>
          }
          @if (entries().length > 0) {
            <ul class="lc-combobox-panel__list" role="listbox" [id]="listId" [attr.aria-busy]="status() === 'loading' ? 'true' : null"
              [attr.aria-label]="ariaLabel() || null" [attr.aria-labelledby]="ariaLabel() ? null : (field?.labelId ?? null)">
              @for (entry of entries(); track entry.id; let index = $index) {
                <li role="option" class="lc-combobox-panel__option" [id]="entry.id"
                  [class.lc-combobox-panel__option--active]="index === activeIndex()"
                  [class.lc-combobox-panel__option--retry]="entry.kind === 'retry'"
                  [attr.aria-selected]="entry.kind === 'option' ? entry.key === selectedKey() : null"
                  (click)="activate(index)" (mousemove)="hover(index)">
                  @if (entry.kind === 'option') {
                    @if (optionTemplate(); as option) {
                      <ng-container [ngTemplateOutlet]="option.template"
                        [ngTemplateOutletContext]="{ $implicit: entry.item, text: query(), selected: entry.key === selectedKey() }" />
                    } @else {
                      <span [lcHighlight]="entry.label" [lcHighlightTerm]="query()"></span>
                    }
                    @if (entry.key === selectedKey()) {
                      <lc-icon class="lc-combobox-panel__check" name="check" />
                    }
                  } @else {
                    <span class="lc-combobox-panel__retry"><lc-icon name="rotate-ccw" />{{ labels.comboboxRetry }}</span>
                  }
                </li>
              }
            </ul>
          }
        </div>
      }
    </ng-template>
    <span class="lc-visually-hidden" aria-live="polite">{{ announcement() }}</span>
  `,
  styleUrl: './combobox.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: LC_FORM_FIELD_CONTROL, useExisting: forwardRef(() => LcComboboxComponent) }],
  host: {
    class: 'lc-combobox',
    '[class]': 'frameClasses()',
    '[class.lc-combobox--invalid]': 'showInvalid() || showHint()',
    '[class.lc-combobox--disabled]': 'disabled()',
    '[class.lc-combobox--readonly]': 'readonly()',
    '[class.lc-combobox--open]': 'open()',
  },
})
export class LcComboboxComponent<T> implements FormValueControl<T | null>, LcFormFieldControl {
  private readonly overlay = inject(Overlay);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly injector = inject(Injector);
  private readonly defaults = inject(LC_DEFAULTS);
  protected readonly labels = inject(LC_LABELS);
  protected readonly field = inject(LC_FORM_FIELD, { optional: true });

  /** Élément sélectionné (`null` : aucun). */
  readonly value = model<T | null>(null);
  /** Mode local : éléments proposés, filtrés en mémoire. */
  readonly options = input<readonly T[] | null>(null);
  /** Mode asynchrone (exclusif avec `options`) : recherche du texte saisi, annulée par la recherche suivante. */
  readonly search = input<LcComboboxSearch<T> | null>(null);
  /**
   * Active le texte libre : fabrique la valeur à partir du texte tapé quand il ne correspond à aucune proposition
   * (à la sortie du champ et à Entrée sans proposition active). `null` (défaut) : seule une proposition peut être la valeur.
   * Contrat : `displayWith(customValue(t))` doit rendre `t`, et `trackBy` doit donner une clé stable à la valeur fabriquée.
   * Aucune proposition n'est active d'office en tapant : Tab sans flèche garde le texte tapé au lieu de prendre la première proposition.
   */
  readonly customValue = input<((text: string) => T) | null>(null);
  /** Texte du champ après sélection (obligatoire). */
  readonly displayWith = input.required<(item: T) => string>();
  /** Clé stable d'un élément : égalité de valeur et identifiants d'options (obligatoire). */
  readonly trackBy = input.required<(item: T) => string>();
  /** Réglages de la recherche (voir `LcComboboxSearchSettings`) ; les valeurs absentes prennent le défaut du mode. */
  readonly searchSettings = input<LcComboboxSearchSettings<T>>({});
  /** Identifiants supplémentaires ajoutés à `aria-describedby` (aide fournie par un composant parent). */
  readonly extraDescribedBy = input<string | null>(null);
  /** Bouton « Effacer ». */
  readonly clearable = input(true, { transform: booleanAttribute });
  readonly placeholder = input('');
  /** Identifiant du champ (généré), relié au libellé de `lc-form-field`. */
  readonly inputId = input<string>(lcUniqueId('combobox'));
  /** Nom accessible quand le contrôle est utilisé hors de `lc-form-field`. */
  readonly ariaLabel = input<string>();
  readonly size = input<LcSize | undefined>(undefined);
  readonly fillMode = input<LcFillMode | undefined>(undefined);
  readonly rounded = input<LcRounded | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Force l'état invalide (sinon déduit de `lc-form-field` et de `[formField]`). */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  /** Sélection faite par l'utilisateur (jamais lors d'une valeur posée par le code). */
  readonly selectionChange = output<T | null>();
  /** Erreur de la fonction `search` (le panneau affiche alors l'état d'erreur et « Réessayer »). */
  readonly searchFailed = output<unknown>();
  /** Émis quand le focus quitte le champ (champ « touché » pour Signal Forms). */
  readonly touch = output<void>();

  readonly controlId = computed(() => this.inputId());
  readonly labelable = true;

  protected readonly listId = lcUniqueId('listbox');
  protected readonly hintId = lcUniqueId('combobox-hint');
  protected readonly optionTemplate = contentChild(LcComboboxOptionDirective);

  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly frameRef = viewChild.required<ElementRef<HTMLElement>>('frame');
  private readonly panelRef = viewChild.required<TemplateRef<unknown>>('panel');

  protected readonly open = signal(false);
  protected readonly status = signal<SearchStatus>('idle');
  /** Panne constatée à la dernière recherche terminée ; une recherche réussie ou une nouvelle fonction `search` l'efface (ni une recherche annulée, ni une nouvelle saisie). */
  private readonly failure = signal<'unavailable' | 'rate-limited' | null>(null);
  private readonly remoteItems = signal<readonly T[]>([]);
  protected readonly announcement = signal('');
  protected readonly activeIndex = signal(-1);
  /** Texte saisi par l'utilisateur et servant au filtre (vide après une sélection). */
  protected readonly query = signal('');
  private readonly focused = signal(false);
  private readonly blurred = signal(false);
  /** Saisie en cours, sans proposition choisie : la liste fait partie du champ, Échap compris ; finit à la sortie ou au choix. */
  readonly composing = signal(false);

  /** Texte du champ : celui de la valeur, ou la saisie en cours quand la saisie a remis la valeur à `null`. */
  protected readonly text = linkedSignal<T | null, string>({
    source: this.value,
    computation: (value, previous) => {
      if (value !== null) return this.displayWith()(value);
      if (!previous) return '';
      const previousValue = previous.source;
      const edited = previousValue === null || previous.value !== this.displayWith()(previousValue);
      return edited ? previous.value : '';
    },
  });

  private readonly mode = computed<'local' | 'async' | 'none'>(() =>
    this.options() !== null ? 'local' : this.search() !== null ? 'async' : 'none');
  /** Réglages fusionnés avec les défauts (ceux du mode pour `minChars` et `openOnFocus`). */
  private readonly settings = computed(() => {
    const given = this.searchSettings();
    const displayWith = this.displayWith();
    const async = this.mode() === 'async';
    return {
      keys: given.keys ?? ((item: T) => [displayWith(item)]),
      minChars: given.minChars ?? (async ? ASYNC_MIN_LENGTH : 0),
      debounceMs: given.debounceMs ?? DEFAULT_DEBOUNCE_MS,
      maxResults: given.maxResults ?? DEFAULT_MAX_RESULTS,
      openOnFocus: given.openOnFocus ?? !async,
    };
  });
  protected readonly minLengthResolved = computed(() => this.settings().minChars);
  protected readonly openOnFocusResolved = computed(() => this.settings().openOnFocus);
  private readonly freeText = computed(() => this.customValue() !== null);
  private readonly belowMinLength = computed(() => this.query().trim().length < this.minLengthResolved());

  private readonly items = computed<readonly T[]>(() => {
    if (this.belowMinLength()) return [];
    return this.mode() === 'async'
      ? this.remoteItems()
      : lcFilterOptions(this.options() ?? [], this.query(), this.settings().keys, this.settings().maxResults);
  });

  protected readonly entries = computed<readonly ComboboxEntry<T>[]>(() => {
    if (this.mode() === 'async' && this.status() === 'error' && !this.belowMinLength()) {
      return [{ kind: 'retry', id: `${this.listId}-retry`, disabled: false, ...NO_STYLES }];
    }
    const trackBy = this.trackBy();
    const displayWith = this.displayWith();
    return this.items().map((item, index): ComboboxEntry<T> => ({
      kind: 'option', id: `${this.listId}-${index}`, disabled: false, item, key: trackBy(item), label: displayWith(item), ...NO_STYLES,
    }));
  });

  /** Texte de la panne en cours, le même dans la liste, sous le champ quitté et dans l'annonce ; `null` quand la recherche marche. */
  protected readonly failureMessage = computed<string | null>(() => {
    const failure = this.failure();
    if (failure === null || this.mode() !== 'async') return null;
    return failure === 'rate-limited' ? this.labels.comboboxTooManyRequests : this.labels.comboboxSearchUnavailable;
  });

  /** Texte d'état au-dessus (ou à la place) de la liste : erreur, recherche, texte trop court, aucun résultat. */
  protected readonly panelMessage = computed<string | null>(() => {
    if (this.belowMinLength()) return this.labels.comboboxMinLength(this.minLengthResolved());
    if (this.mode() === 'async') {
      const status = this.status();
      if (status === 'error') return this.failureMessage();
      if (status === 'loading' && this.entries().length === 0) return this.labels.comboboxSearching;
      if (status === 'idle') return null;
    }
    return this.entries().length === 0 && !this.freeText() ? this.labels.comboboxNoResults : null;
  });

  protected readonly selectedKey = computed(() => {
    const value = this.value();
    return value === null ? null : this.trackBy()(value);
  });
  /** Avec le texte libre, une liste sans rien à montrer n'est pas « ouverte ». */
  protected readonly expanded = computed(() => this.open() && (!this.freeText() || this.entries().length > 0 || !!this.panelMessage()));
  protected readonly activeId = computed(() => (this.open() ? (this.entries()[this.activeIndex()]?.id ?? null) : null));
  protected readonly controlsId = computed(() => (this.open() && this.entries().length > 0 ? this.listId : null));
  protected readonly showClear = computed(() => this.clearable() && this.text() !== '' && !this.disabled() && !this.readonly());
  /** Texte saisi sans proposition choisie, une fois le champ quitté. */
  protected readonly showHint = computed(() => !this.focused() && this.text().trim() !== '' && this.value() === null && !this.freeText());
  protected readonly showInvalid = computed(() =>
    this.field ? this.field.showInvalid() : this.invalid() && (this.touched() || this.blurred()) && !this.composing());
  protected readonly isRequired = computed(() => this.required() || (this.field?.isRequired() ?? false));
  protected readonly describedBy = computed(() => joinIds(this.showHint() ? this.hintId : null, this.extraDescribedBy(), this.field?.describedBy()));
  protected readonly frameClasses = computed(() => {
    const size = this.size() ?? this.defaults.size;
    const fillMode = this.fillMode() ?? this.defaults.fillMode;
    const rounded = this.rounded() ?? this.defaults.rounded;
    return `lc-combobox lc-combobox--${size} lc-combobox--${fillMode} lc-combobox--rounded-${rounded}`;
  });

  private overlayRef?: OverlayRef;
  private outsideBound = false;
  /** Le dernier appui a commencé dans le cadre. */
  private pressedInside = false;
  private abortController?: AbortController;
  private readonly pointerListeners = new AbortController();
  private debounceTimer?: ReturnType<typeof setTimeout>;
  private announceTimer?: ReturnType<typeof setTimeout>;
  private readonly keyManager = new ActiveDescendantKeyManager<ComboboxEntry<T>>(this.entries, this.injector).withWrap();

  constructor() {
    this.keyManager.change.subscribe((index) => this.activeIndex.set(index));
    // Natif, en capture, dès le premier rendu (le cadre existe, pas avant) : aucune détection de changement par appui dans la page,
    // un stopPropagation ailleurs ne le prive pas de l'appui, et la liste s'ouvre au focus, après le pointerdown du premier clic.
    const doc = inject(DOCUMENT);
    afterNextRender(() =>
      doc.addEventListener(
        'pointerdown',
        (event) => (this.pressedInside = this.frameRef().nativeElement.contains(event.target as Node)),
        { capture: true, signal: this.pointerListeners.signal },
      ),
    );
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => {
      this.pointerListeners.abort();
      this.cancelPending();
      clearTimeout(this.announceTimer);
      this.keyManager.destroy();
      this.overlayRef?.dispose();
    });
    // Une nouvelle fonction `search` (ex. filtre du parent modifié) rend les résultats précédents caducs.
    effect(() => {
      this.search();
      untracked(() => this.resetResults());
    });
    effect(() => {
      const index = this.activeIndex();
      const id = untracked(() => this.entries()[index]?.id);
      if (id) document.getElementById(id)?.scrollIntoView?.({ block: 'nearest' });
    });
    if (isDevMode()) {
      afterNextRender(() => {
        if (this.options() !== null && this.search() !== null) {
          console.warn('[lc-combobox] `options` et `search` fournis ensemble : `search` est ignoré.');
        } else if (this.mode() === 'none') {
          console.warn('[lc-combobox] fournir `options` (mode local) ou `search` (mode asynchrone).');
        }
      });
    }
  }

  focus(options?: FocusOptions): void {
    this.inputRef().nativeElement.focus(options);
  }

  protected onFocus(): void {
    this.focused.set(true);
    if (this.openOnFocusResolved() && !this.readonly()) this.openPanel();
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.blurred.set(true);
    this.composing.set(false);
    this.closePanel();
    this.commitText();
    this.touch.emit();
  }

  protected onInputClick(): void {
    if (this.openOnFocusResolved() && !this.open() && !this.readonly()) this.openPanel();
  }

  protected onInput(event: Event): void {
    const typed = (event.target as HTMLInputElement).value;
    this.composing.set(true);
    this.text.set(typed);
    this.query.set(typed);
    const value = this.value();
    if (value !== null && typed !== this.displayWith()(value)) {
      this.value.set(null);
      this.selectionChange.emit(null);
    }
    if (!this.open()) this.attachPanel();
    this.refreshResults();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.disabled()) return;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        this.onArrow(event);
        break;
      case 'Enter':
        this.onEnter(event);
        break;
      case 'Escape':
        this.onEscape(event);
        break;
      case 'Tab':
        this.closePanel();
        break;
      default:
        break;
    }
  }

  protected activate(index: number): void {
    const entry = this.entries()[index];
    if (entry?.kind === 'option') this.select(entry.item);
    else if (entry?.kind === 'retry') this.runSearch(true);
  }

  protected hover(index: number): void {
    if (index !== this.activeIndex()) this.keyManager.setActiveItem(index);
  }

  protected clear(): void {
    const hadValue = this.value() !== null;
    this.text.set('');
    this.query.set('');
    if (hadValue) {
      this.value.set(null);
      this.selectionChange.emit(null);
    }
    this.focus();
    if (this.openOnFocusResolved()) this.openPanel();
  }

  private onArrow(event: KeyboardEvent): void {
    event.preventDefault();
    if (this.readonly()) return;
    const down = event.key === 'ArrowDown';
    if (!this.open()) {
      this.openPanel();
      if (event.altKey) return;
      if (!down) this.keyManager.setActiveItem(this.entries().length - 1);
      return;
    }
    if (event.altKey) return;
    if (down) this.keyManager.setNextItemActive();
    else this.keyManager.setPreviousItemActive();
  }

  private onEnter(event: KeyboardEvent): void {
    const entry = this.open() ? this.entries()[this.activeIndex()] : undefined;
    if (entry) {
      event.preventDefault();
      this.activate(this.activeIndex());
    } else {
      // Rien à prendre : la touche envoie le formulaire, l'erreur doit se voir.
      this.composing.set(false);
      if (this.customValue() !== null) this.commitText();
    }
  }

  private onEscape(event: KeyboardEvent): void {
    if (this.open()) {
      event.preventDefault();
      event.stopPropagation();
      this.closePanel();
    } else if (this.text() !== '' && !this.readonly()) {
      event.preventDefault();
      event.stopPropagation();
      this.clear();
    }
  }

  private select(item: T): void {
    this.composing.set(false);
    this.value.set(item);
    this.query.set('');
    this.selectionChange.emit(item);
    this.closePanel();
  }

  /**
   * Valide le texte (sortie du champ, Entrée sans proposition active) : vide, `null` ; égal à une seule proposition, celle-ci ;
   * sinon `customValue(texte)` si l'option est allumée. `selectionChange` n'est émis que si la clé change.
   */
  private commitText(): void {
    const text = this.text().trim();
    const typed = lcNormalizeSearchText(text);
    let next: T | null = null;
    if (typed) {
      const displayWith = this.displayWith();
      const candidates = this.mode() === 'local' ? (this.options() ?? []) : this.remoteItems();
      const matches = candidates.filter((item) => lcNormalizeSearchText(displayWith(item)) === typed);
      const custom = this.customValue();
      if (matches.length === 1) next = matches[0];
      else if (custom) next = custom(text);
      else return;
    }
    if ((next === null ? null : this.trackBy()(next)) !== this.selectedKey()) {
      this.value.set(next);
      this.query.set('');
      this.selectionChange.emit(next);
    }
    // Le panneau peut être déjà fermé (Entrée après Échap) : `closePanel` n'annulerait alors pas la recherche.
    this.cancelPending();
    if (this.status() === 'loading') this.status.set('idle');
    this.closePanel();
  }

  private openPanel(): void {
    if (this.open() || this.readonly() || this.disabled()) return;
    this.attachPanel();
    if (this.mode() === 'async' && (this.status() === 'idle' || this.status() === 'error')) this.runSearch(true);
    else this.keyManager.setActiveItem(this.initialActiveIndex());
  }

  private attachPanel(): void {
    if (this.readonly() || this.disabled()) return;
    const frame = this.frameRef().nativeElement;
    this.overlayRef ??= this.overlay.create({
      positionStrategy: this.overlay.position().flexibleConnectedTo(frame).withFlexibleDimensions(true).withViewportMargin(8)
        .withPositions([
          { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
          { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', panelClass: 'lc-overlay--above' },
        ]),
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      panelClass: 'lc-combobox-overlay',
    });
    if (!this.outsideBound) {
      this.outsideBound = true;
      // iOS ne défocalise pas l'entrée au toucher sur du vide : sans cela la liste resterait ouverte.
      // On juge l'appui, pas la cible du click : si le panneau, pas encore placé, recouvre le champ au relâchement,
      // le navigateur vise l'ancêtre commun (body) et fermerait la liste au clic qui l'ouvre.
      this.overlayRef.outsidePointerEvents().subscribe(() => {
        if (!this.pressedInside) this.closePanel();
      });
    }
    this.overlayRef.updateSize({ width: frame.getBoundingClientRect().width });
    // Réouverture pendant le fondu de fermeture : le rattachement annule le retrait (lcDetachAnimated).
    if (this.overlayRef.hasAttached()) this.overlayRef.detach();
    this.overlayRef.attach(new TemplatePortal(this.panelRef(), this.viewContainerRef));
    this.open.set(true);
  }

  private closePanel(): void {
    if (!this.open()) return;
    if (this.overlayRef) void lcDetachAnimated(this.overlayRef);
    this.open.set(false);
    // L'annonce parlait de la liste : elle ne doit pas doubler, à la lecture de la page, le message affiché sous le champ.
    this.announcement.set('');
    this.keyManager.setActiveItem(-1);
    if (this.status() === 'loading') {
      this.cancelPending();
      this.status.set('idle');
    }
  }

  /** Après une saisie : recherche asynchrone, ou nouveau filtre local avec annonce du nombre de résultats. */
  private refreshResults(): void {
    if (this.mode() === 'async') {
      this.runSearch(false);
      return;
    }
    this.keyManager.setActiveItem(this.initialActiveIndex());
    this.scheduleAnnouncement();
  }

  /** Lance la recherche du texte saisi ; la précédente est annulée, seul le dernier résultat est affiché. */
  private runSearch(immediate: boolean): void {
    this.cancelPending();
    const search = this.search();
    const text = this.query().trim();
    if (!search || this.belowMinLength()) {
      this.remoteItems.set([]);
      this.status.set('idle');
      this.keyManager.setActiveItem(-1);
      return;
    }
    const controller = new AbortController();
    this.abortController = controller;
    this.status.set('loading');
    this.keyManager.setActiveItem(-1);
    const execute = async (): Promise<void> => {
      try {
        const result = await search(text, controller.signal);
        if (controller.signal.aborted) return;
        this.remoteItems.set(result);
        this.failure.set(null);
        this.status.set('ready');
        this.keyManager.setActiveItem(this.initialActiveIndex());
        this.scheduleAnnouncement();
      } catch (error) {
        if (controller.signal.aborted) return;
        this.failure.set(isRateLimited(error) ? 'rate-limited' : 'unavailable');
        this.remoteItems.set([]);
        this.status.set('error');
        this.keyManager.setActiveItem(this.freeText() ? -1 : 0);
        this.scheduleAnnouncement();
        this.searchFailed.emit(error);
      }
    };
    const delay = immediate ? 0 : this.settings().debounceMs;
    if (delay > 0) this.debounceTimer = setTimeout(() => void execute(), delay);
    else void execute();
  }

  private resetResults(): void {
    this.failure.set(null);
    if (this.status() === 'idle' && this.remoteItems().length === 0) return;
    this.cancelPending();
    this.remoteItems.set([]);
    this.status.set('idle');
    if (this.open()) this.runSearch(true);
  }

  private cancelPending(): void {
    clearTimeout(this.debounceTimer);
    this.abortController?.abort();
    this.abortController = undefined;
  }

  /** Une annonce `aria-live` par recherche, 500 ms après la fin : panne, nombre de propositions ou « Aucun résultat ». */
  private scheduleAnnouncement(): void {
    clearTimeout(this.announceTimer);
    this.announcement.set('');
    this.announceTimer = setTimeout(() => {
      // Recherche relancée entre-temps : c'est sa fin qui sera annoncée.
      if (!this.open() || this.belowMinLength() || this.status() === 'loading') return;
      const failureMessage = this.failureMessage();
      if (failureMessage !== null) {
        this.announcement.set(failureMessage);
        return;
      }
      const count = this.items().length;
      if (count === 0 && this.freeText()) return;
      this.announcement.set(count === 0 ? this.labels.comboboxNoResults : this.labels.comboboxResultsCount(count));
    }, ANNOUNCE_DELAY_MS);
  }

  /** Avec une saisie : première proposition ; sinon l'élément sélectionné. */
  private initialActiveIndex(): number {
    const entries = this.entries();
    if (entries.length === 0) return -1;
    if (this.query().trim() !== '') return this.freeText() ? -1 : 0;
    const selected = this.selectedKey();
    return selected === null ? -1 : entries.findIndex((entry) => entry.kind === 'option' && entry.key === selected);
  }
}
