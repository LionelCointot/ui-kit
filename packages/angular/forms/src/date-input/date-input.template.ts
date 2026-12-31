/** Gabarit commun à `lc-date-input` et `lc-date-time-input` : le même champ, le même bouton ; seuls le type natif et les textes changent. */
export const DATE_INPUT_TEMPLATE = `
    @if (isCalendar) {
      <input #input class="lc-field__input" type="text" inputmode="numeric" autocomplete="off" spellcheck="false"
        [id]="inputId()" [value]="mask().text" [disabled]="disabled()" [readOnly]="readonly()"
        [attr.aria-label]="ariaLabel() || null" [attr.aria-invalid]="showInvalid() ? 'true' : null"
        [attr.aria-required]="isRequired() ? 'true' : null" [attr.aria-describedby]="describedBy()"
        (keydown)="onKeydown($event)" (beforeinput)="onBeforeInput($event)" (paste)="onPaste($event)" (input)="onText($event)" (click)="onClick()" (focus)="onFocus()" (blur)="onBlur()" />
      <span class="lc-visually-hidden" [id]="hintId">{{ hint() }}</span>
      <span class="lc-visually-hidden" aria-live="polite">{{ announcement() }}</span>
      @if (!disabled() && !readonly() && !part) {
        <button #calendarButton type="button" class="lc-field__step lc-date-input__button" aria-haspopup="dialog"
          [attr.aria-expanded]="calendar.isOpen()" [attr.aria-label]="buttonName()" (click)="calendar.toggle()">
          <lc-icon name="calendar" />
        </button>
      }
    } @else {
      <input #input class="lc-field__input" [type]="nativeType()" [id]="inputId()" [value]="nativeText(value()) ?? ''"
        [attr.min]="nativeText(lowest())" [attr.max]="nativeText(highest())" [disabled]="disabled()" [readOnly]="readonly()"
        [attr.aria-label]="ariaLabel() || null" [attr.aria-invalid]="showInvalid() ? 'true' : null"
        [attr.aria-required]="isRequired() ? 'true' : null" [attr.aria-describedby]="describedBy()"
        (change)="onInput($event)" (input)="onInput($event)" (blur)="onBlur()" />
    }
  `;
