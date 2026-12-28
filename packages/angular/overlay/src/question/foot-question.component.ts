import { ChangeDetectionStrategy, Component, ElementRef, type Injector, afterNextRender, inject, input, output, signal } from '@angular/core';
import { LcButtonComponent, type LcFillMode, type LcThemeColor, lcUniqueId } from '@lionelcointot/ui-angular';

/** Une réponse proposée par `ask()` (`lc-sheet`, `LcDialogRef`) ; `value` est ce que la promesse rend. */
export interface LcSheetAction<V extends string = string> {
  readonly value: V;
  readonly label: string;
  /** Défaut 'primary' ; 'error' pour ce qui perd quelque chose. */
  readonly themeColor?: LcThemeColor;
  /** Défaut 'solid'. */
  readonly fillMode?: LcFillMode;
}

/** Question posée au pied d'une feuille ou d'un tiroir : un titre et une ou deux actions. Rester se fait par la croix ou Échap. */
export interface LcSheetQuestion<V extends string = string> {
  readonly title: string;
  readonly actions: readonly LcSheetAction<V>[];
}

/** Question en cours d'une surface (`lc-sheet`, `lc-dialog`) : réponse attendue et retour du focus. @internal */
export class LcFootQuestion {
  readonly current = signal<LcSheetQuestion | null>(null);
  private pending: Promise<string | undefined> | undefined;
  private reply: ((value: string | undefined, restore: boolean) => void) | undefined;

  constructor(private readonly surface: () => Element, private readonly injector: Injector) {}

  /** Redemander pendant que la question est affichée rend la même réponse. */
  ask<V extends string>(question: LcSheetQuestion<V>): Promise<V | undefined> {
    this.pending ??= new Promise<string | undefined>((resolve) => {
      const back = document.activeElement as HTMLElement | null;
      this.current.set(question);
      this.reply = (value, restore) => {
        this.reply = this.pending = undefined;
        const inside = restore && this.surface().contains(document.activeElement);
        this.current.set(null);
        // Après le rendu : le pied caché ne peut pas reprendre le focus.
        if (inside && back) afterNextRender(() => back.focus(), { injector: this.injector });
        resolve(value);
      };
    });
    return this.pending as Promise<V | undefined>;
  }

  /** `restore: false` quand la surface est détruite : plus de focus à rendre. */
  answer(value: string | undefined, restore = true): void {
    this.reply?.(value, restore);
  }

  /** Rester, si une question est affichée. */
  stay(): boolean {
    if (!this.reply) return false;
    this.answer(undefined);
    return true;
  }
}

/** Le pied qui porte la question ; la classe de pied de la surface lui donne sa mise en page. Prend le focus à l'affichage. @internal */
@Component({
  selector: 'lc-foot-question',
  imports: [LcButtonComponent],
  template: `
    <p class="lc-foot-question__title" [id]="titleId">{{ question().title }}</p>
    @for (action of question().actions; track action.value) {
      <button lcButton type="button" [themeColor]="action.themeColor ?? 'primary'" [fillMode]="action.fillMode ?? 'solid'"
        (click)="answer.emit(action.value)">{{ action.label }}</button>
    }
  `,
  styles: `
    :host { flex-wrap: wrap; }
    :host:focus-visible {
      outline: var(--lc-sys-focus-ring-width) solid var(--lc-sys-color-focus-ring);
      outline-offset: calc(-1 * var(--lc-sys-focus-ring-width));
    }
    .lc-foot-question__title { flex-basis: 100%; margin: 0; font-weight: var(--lc-sys-font-weight-semibold); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'alertdialog', tabindex: '-1', '[attr.aria-labelledby]': 'titleId' },
})
export class LcFootQuestionComponent {
  readonly question = input.required<LcSheetQuestion>();
  readonly answer = output<string>();
  protected readonly titleId = lcUniqueId('foot-question');

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => host.focus());
  }
}
