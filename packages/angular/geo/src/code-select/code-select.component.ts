import { ChangeDetectionStrategy, Component, computed, effect, forwardRef, input, isDevMode, model } from '@angular/core';
import { LC_FORM_FIELD_CONTROL, LcComboboxComponent, LcComboboxOptionDirective, LcHighlightComponent } from '@lionelcointot/ui-angular/forms';
import { LcGeoDataSource } from '../geo-data-source';
import type { LcDepartment, LcRegion } from '../geo.types';
import { LcCodeSelectBase } from './code-select-base';

/** Niveau géographique d'un `lc-code-select`. */
export type LcCodeSelectLevel = 'region' | 'department';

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
export class LcCodeSelectComponent extends LcCodeSelectBase<LcRegion | LcDepartment> {
  /** Valeur du champ (déclarée ici : voir `LcGeoFieldBase.value`). */
  override readonly value = model<string | null>(null);

  /** Niveau : régions ou départements. Lu au chargement de la liste : à fixer à la création du champ. */
  readonly level = input.required<LcCodeSelectLevel>();
  /** Restreint la liste aux départements d'une région (code officiel) ; `null` : tous. Sans objet en `region`. */
  readonly regionCode = input<string | null>(null);

  /** Indice de type pour le gabarit d'option. */
  protected readonly itemHint: LcRegion | LcDepartment | null = null;
  protected readonly filterSignature = computed(() => (this.level() === 'department' ? this.regionCode() : null));

  constructor() {
    super();
    effect(() => {
      if (isDevMode() && this.level() === 'region' && this.regionCode() !== null) {
        console.warn('[lc-code-select] `regionCode` est sans objet avec level="region" : ignoré.');
      }
    });
  }

  /** En `department`, seule `GET /departements` part : le nom de la région n'est pas affiché (il exigerait `GET /regions`). */
  protected load(source: LcGeoDataSource, signal: AbortSignal): Promise<readonly (LcRegion | LcDepartment)[]> {
    return this.level() === 'region' ? source.regions(signal) : source.departments(signal);
  }

  protected available(all: readonly (LcRegion | LcDepartment)[]): readonly (LcRegion | LcDepartment)[] {
    const regionCode = this.filterSignature() as string | null;
    return regionCode === null ? all : (all as readonly LcDepartment[]).filter((department) => department.regionCode === regionCode);
  }

  protected placeholderItem(code: string): LcRegion | LcDepartment {
    return this.level() === 'region' ? { code, name: '' } : { code, name: '', regionCode: '' };
  }
}
