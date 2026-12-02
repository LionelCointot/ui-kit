import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, forwardRef, inject, input, isDevMode, model, signal, untracked } from '@angular/core';
import { lcUniqueId } from '@lionelcointot/ui-angular';
import {
  LC_FORM_FIELD_CONTROL,
  LcComboboxComponent,
  LcComboboxOptionDirective,
  LcComboboxSearchSettings,
  LcHighlightComponent,
  lcFilterOptions,
} from '@lionelcointot/ui-angular/forms';
import { LcGeoDataSource } from '../geo-data-source';
import { LcGeoFieldBase } from '../geo-field-base';
import type { LcDepartment, LcRegion } from '../geo.types';

/** Niveau géographique d'un `lc-code-select`. */
export type LcCodeSelectLevel = 'region' | 'department';

type CodedItem = LcRegion | LcDepartment;

/**
 * Choix d'une région ou d'un département : la valeur est le **code officiel** (« 84 », « 69 », « 2A », « 974 »). La liste vient
 * de l'API officielle (une requête par session, partagée entre tous les champs) et est filtrée localement par code ou par nom ;
 * aucun texte saisi n'est envoyé. En `department`, `regionCode` restreint la liste ; si la valeur n'appartient plus à la région,
 * elle passe à `null`. Un code absent de la liste reçue est conservé et signalé. Nécessite `provideLcGeo()`.
 *
 * @example
 * <lc-form-field label="Département"><lc-code-select level="department" [formField]="form.department" /></lc-form-field>
 */
@Component({
  selector: 'lc-code-select',
  imports: [LcComboboxComponent, LcComboboxOptionDirective, LcHighlightComponent],
  template: `
    <lc-combobox [search]="searchFn()" [displayWith]="display" [trackBy]="trackBy" [searchSettings]="searchSettings" [value]="selectedItem()" (selectionChange)="onSelect($event)" (touch)="touch.emit()"
      [inputId]="inputId()" [ariaLabel]="ariaLabel()" [placeholder]="placeholder()" [size]="size()" [fillMode]="fillMode()"
      [rounded]="rounded()" [disabled]="disabled() || unavailable()" [readonly]="readonly()" [invalid]="invalid()"
      [touched]="touched()" [required]="required()" [errors]="errors()" [extraDescribedBy]="unknownCode() ? unknownCodeId : null">
      <ng-template lcComboboxOption [lcComboboxOptionOf]="itemHint" let-item let-text="text">
        <span class="lc-geo-option">
          <span class="lc-geo-option__code" [lcHighlight]="item.code" [lcHighlightTerm]="text"></span>&ngsp;
          <span [lcHighlight]="item.name" [lcHighlightTerm]="text"></span>
        </span>
      </ng-template>
    </lc-combobox>
    @if (unknownCode(); as code) {
      <p class="lc-geo__hint" [id]="unknownCodeId">{{ labels.geoUnknownCode(code) }}</p>
    }
  `,
  styleUrl: './geo-select.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: LC_FORM_FIELD_CONTROL, useExisting: forwardRef(() => LcCodeSelectComponent) }],
  host: { class: 'lc-code-select' },
})
export class LcCodeSelectComponent extends LcGeoFieldBase<string, CodedItem> {
  /** Valeur du champ (déclarée ici : voir `LcGeoFieldBase.value`). */
  override readonly value = model<string | null>(null);

  /** Niveau : régions ou départements. Lu au chargement de la liste : à fixer à la création du champ. */
  readonly level = input.required<LcCodeSelectLevel>();
  /** Restreint la liste aux départements d'une région (code officiel) ; `null` : tous. Sans objet en `region`. */
  readonly regionCode = input<string | null>(null);

  /** Indice de type pour le gabarit d'option. */
  protected readonly itemHint: CodedItem | null = null;
  /** Lu par `searchFn` : quand il change, la recherche du combobox est refaite. */
  protected readonly filterSignature = computed(() => (this.level() === 'department' ? this.regionCode() : null));

  protected readonly unknownCodeId = lcUniqueId('geo-unknown');
  private readonly loadedItems = signal<readonly CodedItem[] | null>(null);

  /** Textes comparés au texte saisi. */
  protected readonly filterKeys = (item: CodedItem): readonly string[] => [item.code, item.name, `${item.code} ${item.name}`];
  /** Liste locale : tout s'affiche dès le focus, sans anti-rebond. */
  protected readonly searchSettings: LcComboboxSearchSettings<CodedItem> = { keys: this.filterKeys, minChars: 0, debounceMs: 0, openOnFocus: true };
  protected readonly trackBy = (item: CodedItem): string => item.code;
  /** Texte du champ : « 69 – Rhône », ou le code seul quand le libellé est inconnu. */
  protected readonly display = (item: CodedItem): string => (item.name ? `${item.code} – ${item.name}` : item.code);

  /** Fonction de recherche du combobox ; elle change d'identité quand le filtre du parent change. */
  protected readonly searchFn = computed(() => {
    this.filterSignature();
    return async (text: string, signal: AbortSignal): Promise<readonly CodedItem[]> => {
      const all = await this.ensureLoaded(signal);
      return lcFilterOptions(this.available(all), text, this.filterKeys);
    };
  });

  /** Valeur courante comme objet : élément de la liste, ou objet réduit au code tant que le libellé est inconnu. */
  protected readonly selectedItem = computed<CodedItem | null>(() => {
    const code = this.value();
    if (code === null) return null;
    return this.loadedItems()?.find((item) => item.code === code) ?? this.placeholderItem(code);
  });
  /** Liste chargée mais sans ce code : la valeur est conservée et l'aide `geoUnknownCode` s'affiche. */
  protected readonly unknownCode = computed(() => {
    const code = this.value();
    const items = this.loadedItems();
    return code !== null && items !== null && !items.some((item) => item.code === code) ? code : null;
  });

  constructor() {
    super();
    effect(() => {
      if (isDevMode() && this.level() === 'region' && this.regionCode() !== null) {
        console.warn('[lc-code-select] `regionCode` est sans objet avec level="region" : ignoré.');
      }
    });
    if (this.source === null) return;
    const controller = new AbortController();
    inject(DestroyRef).onDestroy(() => controller.abort());
    // `level` est un input : il n'est lu qu'après la construction, le chargement part donc dans une microtâche.
    // Il affiche le libellé de la valeur existante ; un échec est ignoré ici et la recherche suivante relance la requête.
    queueMicrotask(() => {
      if (!controller.signal.aborted) void this.ensureLoaded(controller.signal).catch(() => undefined);
    });
    effect(() => this.dropValueOutsideFilter());
  }

  protected onSelect(item: CodedItem | null): void {
    this.value.set(item?.code ?? null);
    this.selectionChange.emit(item);
  }

  /** Liste complète (une requête par session) ; en `department`, seule `GET /departements` part : le nom de la région n'est pas affiché. */
  private async ensureLoaded(signal: AbortSignal): Promise<readonly CodedItem[]> {
    const source = this.source;
    if (!source) return [];
    const loaded = this.loadedItems();
    if (loaded) return loaded;
    const items = await (this.level() === 'region' ? source.regions(signal) : source.departments(signal));
    this.loadedItems.set(items);
    return items;
  }

  /** Éléments proposés parmi la liste complète : en `department`, restreints à `regionCode` s'il est défini. */
  private available(all: readonly CodedItem[]): readonly CodedItem[] {
    const regionCode = this.filterSignature() as string | null;
    return regionCode === null ? all : (all as readonly LcDepartment[]).filter((department) => department.regionCode === regionCode);
  }

  private placeholderItem(code: string): CodedItem {
    return this.level() === 'region' ? { code, name: '' } : { code, name: '', regionCode: '' };
  }

  /** Une valeur qui sort du filtre (ex. autre région) passe à `null`, une fois la liste chargée. */
  private dropValueOutsideFilter(): void {
    const items = this.loadedItems();
    const code = this.value();
    if (items === null || code === null) return;
    const current = items.find((item) => item.code === code);
    if (current && !this.available(items).includes(current)) {
      untracked(() => this.onSelect(null));
    }
  }
}
