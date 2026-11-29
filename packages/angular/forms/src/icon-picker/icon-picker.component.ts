import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, forwardRef, inject, input, model, output } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { LC_ICON_CATALOG, LC_LABELS, LcIconComponent, type LcIconFamily, joinIds, lcUniqueId } from '@lionelcointot/ui-angular';
import { LC_FORM_FIELD, LC_FORM_FIELD_CONTROL, LcFormFieldControl } from '../form-field/form-field-control';

interface FamilyView {
  readonly key: string;
  readonly titleId: string;
  readonly title: string;
  readonly icons: readonly { readonly name: string; readonly label: string }[];
}

/** Noms du catalogue par famille, dans l'ordre du catalogue. */
const NAMES_BY_FAMILY = Object.entries(LC_ICON_CATALOG).reduce((map, [name, { family }]) => {
  map.set(family, [...(map.get(family) ?? []), name]);
  return map;
}, new Map<LcIconFamily, string[]>());

/**
 * Sélecteur d'icône : grille **en ligne** (ni fenêtre ni menu : l'application l'héberge, par exemple dans un `lc-dialog`) des icônes
 * du catalogue, regroupées par famille. Chaque icône est un bouton radio natif de nom accessible son libellé ; les icônes forment
 * un seul groupe de choix : Tab y entre, les flèches parcourent toutes les familles et choisissent. La valeur est le nom de l'icône.
 * Implémente `FormValueControl<string | null>` (Signal Forms) et `[(value)]`.
 *
 * @example
 * <lc-icon-picker ariaLabel="Icône de la catégorie" [families]="['water', 'electricity']" [(value)]="icon" />
 */
@Component({
  selector: 'lc-icon-picker',
  imports: [LcIconComponent],
  template: `
    @for (family of groups(); track family.key) {
      <div class="lc-icon-picker__family" role="group" [attr.aria-labelledby]="family.titleId">
        <h4 class="lc-icon-picker__title" [id]="family.titleId">{{ family.title }}</h4>
        <div class="lc-icon-picker__grid">
          @for (icon of family.icons; track icon.name) {
            <label class="lc-icon-picker__item">
              <input type="radio" class="lc-icon-picker__radio" [name]="groupName" [value]="icon.name" [attr.aria-label]="icon.label"
                [title]="icon.label" [checked]="icon.name === value()" [disabled]="disabled()"
                (change)="value.set(icon.name)" (blur)="touch.emit()" />
              <lc-icon [name]="icon.name" size="large" />
            </label>
          }
        </div>
      </div>
    }
  `,
  styleUrl: './icon-picker.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: LC_FORM_FIELD_CONTROL, useExisting: forwardRef(() => LcIconPickerComponent) }],
  host: {
    class: 'lc-icon-picker',
    role: 'radiogroup',
    '[attr.id]': 'id()',
    '[attr.aria-label]': 'ariaLabel() || null',
    '[attr.aria-labelledby]': 'ariaLabel() ? null : (field?.labelId ?? null)',
    '[attr.aria-describedby]': 'describedBy()',
    '[attr.aria-disabled]': "disabled() ? 'true' : null",
  },
})
export class LcIconPickerComponent implements FormValueControl<string | null>, LcFormFieldControl {
  protected readonly labels = inject(LC_LABELS);
  protected readonly field = inject(LC_FORM_FIELD, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Nom de l'icône choisie, ou `null`. */
  readonly value = model<string | null>(null);
  /** Restreint la grille à ces familles, dans cet ordre ; `null` : toutes, dans l'ordre du catalogue. */
  readonly families = input<readonly LcIconFamily[] | null>(null);
  /** Nom accessible du groupe (obligatoire hors de `lc-form-field`, sinon le libellé du champ est utilisé). */
  readonly ariaLabel = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly id = input<string>(lcUniqueId('icon-picker'));
  /** Émis quand le focus quitte une icône (champ « touché » pour Signal Forms). */
  readonly touch = output<void>();

  readonly controlId = computed(() => this.id());
  readonly labelable = false;

  protected readonly groupName = lcUniqueId('icon-picker-group');
  protected readonly describedBy = computed(() => joinIds(this.field?.describedBy()));

  protected readonly groups = computed<readonly FamilyView[]>(() => {
    const { families, icons } = this.labels.iconCatalog;
    return (this.families() ?? [...NAMES_BY_FAMILY.keys()])
      .filter((key) => NAMES_BY_FAMILY.has(key))
      .map((key) => ({
        key,
        titleId: `${this.groupName}-${key}`,
        title: families[key] ?? key,
        icons: NAMES_BY_FAMILY.get(key)!.map((name) => ({ name, label: icons[name] ?? name })),
      }));
  });

  /** Focus sur l'icône choisie, sinon sur la première. */
  focus(options?: FocusOptions): void {
    this.host.querySelector<HTMLInputElement>('input:checked, input')?.focus(options);
  }
}
