import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { FormValueControl, ValidationError } from '@angular/forms/signals';
import { joinIds, lcUniqueId } from '@lionelcointot/ui-angular';
import { LC_FORM_FIELD, LC_FORM_FIELD_CONTROL, LcFormFieldControl } from '../form-field/form-field-control';
import { LcCodeCharMap, LcCodeSelection, editCode, mapCode } from './code-edit';

export type { LcCodeCharMap } from './code-edit';

const DIGITS: LcCodeCharMap = (char) => (char >= '0' && char <= '9' ? char : null);

/**
 * Code en cases, une par signe (chiffres par défaut, `mapChar` pour d'autres signes) : un seul `input` natif transparent
 * couvre les cases, donc coller, copier, tout sélectionner et le remplissage automatique sont ceux du champ. La valeur est
 * le code sans séparateur ; dire s'il est juste reste au formulaire.
 * Implémente `FormValueControl<string>` (Signal Forms) et `[(value)]`. S'emploie dans `lc-form-field`, qui le nomme.
 *
 * `mapChar` doit être pure et idempotente (`mapChar(mapChar(c)) === mapChar(c)`) : elle est rappliquée à la valeur filtrée.
 *
 * @example
 * <lc-form-field label="Code à six chiffres" labelHidden required>
 *   <lc-code-input [formField]="form.code" />
 * </lc-form-field>
 */
@Component({
  selector: 'lc-code-input',
  template: `
    <span class="lc-code-input__box">
      <span class="lc-code-input__cells" aria-hidden="true" [class.lc-code-input__cells--even]="even()"
        [style.--_size]="groups()[0]?.length">
        @for (group of groups(); track $index) {
          <span class="lc-code-input__group" [style.--_n]="group.length">
            @for (index of group; track index) {
              <span class="lc-code-input__cell" [class.lc-code-input__cell--active]="index === active()"
                [class.lc-code-input__cell--selected]="isSelected(index)">{{ shown()[index] }}</span>
            }
          </span>
        }
      </span>
      <input #input class="lc-code-input__field" type="text" [attr.inputmode]="mapChar() ? 'text' : 'numeric'"
        [attr.autocomplete]="mapChar() ? 'off' : 'one-time-code'" autocapitalize="none" autocorrect="off" spellcheck="false"
        [id]="controlId()" [disabled]="disabled()" [readOnly]="readonly()"
        [attr.aria-invalid]="showInvalid() ? 'true' : null" [attr.aria-required]="isRequired() ? 'true' : null"
        [attr.aria-describedby]="describedBy()" (input)="onInput($event)" (compositionend)="onCompositionEnd()"
        (click)="onClick($event)" (keydown)="syncSelection()" (focus)="syncSelection()" (blur)="onBlur()" />
    </span>
  `,
  styleUrl: './code-input.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: LC_FORM_FIELD_CONTROL, useExisting: forwardRef(() => LcCodeInputComponent) }],
  host: {
    class: 'lc-code-input',
    '[class.lc-code-input--invalid]': 'showInvalid()',
    '[class.lc-code-input--disabled]': 'disabled()',
    '[class.lc-code-input--readonly]': 'readonly()',
    '[class.lc-code-input--full-width]': 'fullWidth()',
    '(document:selectionchange)': 'syncSelection()',
  },
})
export class LcCodeInputComponent implements FormValueControl<string>, LcFormFieldControl {
  private readonly field = inject(LC_FORM_FIELD, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly value = model('');
  /** Nombre de cases, et de signes. */
  readonly length = input(6, { transform: numberAttribute });
  /** Signe à garder (« a » → « A ») ou rien s'il est refusé ; sans fonction : les chiffres. Pure et idempotente. */
  readonly mapChar = input<LcCodeCharMap | undefined>(undefined);
  /** Taille des groupes de cases ; sans elle, un seul groupe. Les lignes se coupent entre deux groupes. */
  readonly groupSize = input<number | undefined>(undefined);
  /** Les cases se partagent la largeur du champ, à parts égales. Avec des groupes inégaux passés à la ligne, leur largeur peut différer d'une ligne à l'autre. */
  readonly fullWidth = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Force l'état invalide (sinon déduit de `lc-form-field` et de `[formField]`). */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  /** Émis quand le focus quitte le champ (champ « touché » pour Signal Forms). */
  readonly touch = output<void>();

  readonly controlId = signal(lcUniqueId('code'));
  readonly labelable = true;

  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly blurred = signal(false);
  /** Sélection du champ, `null` sans focus. */
  private readonly selection = signal<LcCodeSelection | null>(null);
  /** Pendant une composition : le texte lié reste figé, pour ne pas réécrire le champ sous le clavier. */
  private readonly held = signal<string | null>(null);
  private composedCaret = 0;
  private readonly bound = computed(() => this.held() ?? this.shown());

  constructor() {
    // Pas de `[value]` : il réécrit une valeur identique juste après la saisie, et Chromium renvoie alors le curseur à la fin.
    afterRenderEffect(() => {
      const text = this.bound();
      const element = this.inputRef().nativeElement;
      if (element.value === text) return;
      element.value = text;
      // Écriture venue du modèle : le navigateur a déplacé le curseur, la case active et la teinte suivent.
      this.syncSelection();
    });
  }

  private readonly map = computed(() => this.mapChar() ?? DIGITS);
  /** La valeur du modèle, réduite à ce que les cases savent montrer (le modèle n'est pas réécrit). */
  protected readonly shown = computed(() => mapCode(this.value(), this.map()).slice(0, this.length()));
  protected readonly groups = computed(() => {
    const size = this.groupSize() || this.length();
    const indexes = Array.from({ length: this.length() }, (_, index) => index);
    return Array.from({ length: Math.ceil(indexes.length / size) }, (_, group) => indexes.slice(group * size, (group + 1) * size));
  });
  protected readonly even = computed(() => this.groups().every((group) => group.length === this.groups()[0].length));
  protected readonly active = computed(() => {
    const selection = this.selection();
    return selection ? Math.min(selection.start, this.length() - 1) : -1;
  });
  protected readonly showInvalid = computed(() =>
    this.field ? this.field.showInvalid() : this.invalid() && (this.touched() || this.blurred()));
  protected readonly isRequired = computed(() => this.required() || (this.field?.isRequired() ?? false));
  protected readonly describedBy = computed(() => joinIds(this.field?.describedBy()));

  focus(options?: FocusOptions): void {
    this.inputRef().nativeElement.focus(options);
  }

  protected isSelected(index: number): boolean {
    const selection = this.selection();
    return !!selection && index >= selection.start && index < selection.end;
  }

  protected onInput(event: Event): void {
    const element = this.inputRef().nativeElement;
    const previous = this.shown();
    // La fin de la sélection : un texte déposé à la souris reste sélectionné, l'insertion s'arrête là.
    const caret = element.selectionEnd ?? element.value.length;
    const edit = editCode(previous, element.value, caret, this.length(), this.map(), this.selection());
    if ((event as InputEvent).isComposing) {
      this.held.update((held) => held ?? previous);
      this.composedCaret = edit.start;
    } else {
      this.held.set(null);
      this.write(edit.value, edit.start, edit.end);
    }
    if (edit.value !== previous) this.value.set(edit.value);
    if (!(event as InputEvent).isComposing) this.syncSelection();
  }

  protected onCompositionEnd(): void {
    if (this.held() === null) return;
    this.held.set(null);
    this.write(this.shown(), this.composedCaret, this.composedCaret);
    this.syncSelection();
  }

  /** Sur une case remplie, son signe est sélectionné ; ailleurs, le curseur va à la fin du code ; double clic : tout. */
  protected onClick(event: MouseEvent): void {
    const element = this.inputRef().nativeElement;
    if (event.detail > 1) {
      element.select();
    } else {
      const cells = Array.from(this.host.nativeElement.querySelectorAll('.lc-code-input__cell'));
      const index = cells.findIndex((cell) => {
        const box = cell.getBoundingClientRect();
        return event.clientX >= box.left && event.clientX < box.right && event.clientY >= box.top && event.clientY < box.bottom;
      });
      const end = element.value.length;
      if (index >= 0 && index < end) element.setSelectionRange(index, index + 1);
      else element.setSelectionRange(end, end);
    }
    this.syncSelection();
  }

  protected syncSelection(): void {
    const element = this.inputRef().nativeElement;
    this.selection.set(element.ownerDocument.activeElement === element
      ? { start: element.selectionStart ?? 0, end: element.selectionEnd ?? 0 }
      : null);
  }

  protected onBlur(): void {
    this.selection.set(null);
    this.blurred.set(true);
    this.touch.emit();
  }

  /** Réécrire seulement si le texte change : sinon la sélection et le curseur restent ceux du navigateur. */
  private write(value: string, start: number, end: number): void {
    const element = this.inputRef().nativeElement;
    if (element.value === value) return;
    element.value = value;
    element.setSelectionRange(start, end);
  }
}
