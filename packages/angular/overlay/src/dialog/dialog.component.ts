import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, afterNextRender, booleanAttribute, computed, effect, inject, input, output, signal } from '@angular/core';
import { LC_LABELS, LcButtonComponent, LcIconComponent, LcStaggerBatch, lcUniqueId } from '@lionelcointot/ui-angular';
import { LcFootQuestion, LcFootQuestionComponent } from '../question/foot-question.component';
import { LC_DIALOG_CONTEXT, LcDialogRef } from './dialog-ref';

/**
 * Mise en page d'un dialogue, choisie par le `placement` de `LcDialogService.open()` :
 * - `center` (défaut) : titre (relié par aria-labelledby), contenu défilant, actions (`[lcDialogActions]`, bouton principal à droite)
 *   et bouton de fermeture si le dialogue est fermable ;
 * - `start` ou `end` (panneau latéral) : en-tête collant (titre et bouton de fermeture), corps défilant (ombre interne sous l'en-tête
 *   quand il défile) et pied collant (`[lcDialogActions]`), le contenu en `lcReveal` apparaissant en cascade.
 */
@Component({
  selector: 'lc-dialog',
  imports: [LcButtonComponent, LcIconComponent, NgTemplateOutlet, LcFootQuestionComponent],
  template: `
    <ng-template #body><ng-content /></ng-template>
    <ng-template #actions><ng-content select="[lcDialogActions]" /></ng-template>
    @if (side()) {
      <header class="lc-drawer__header" [class.lc-drawer__header--scrolled]="scrolled()">
        @if (backLabel()) {
          <button lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" class="lc-drawer__back"
            [attr.aria-label]="backLabel()" (click)="goBack()"><lc-icon name="chevron-left" /></button>
        }
        <h2 class="lc-drawer__title" [id]="titleId">{{ title() }}</h2>
        @if (closable()) {
          <button lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" class="lc-drawer__close"
            [attr.aria-label]="labels.close" (click)="close()"><lc-icon name="x" /></button>
        }
      </header>
      <div class="lc-drawer__content" (scroll)="onScroll($event)"><ng-container [ngTemplateOutlet]="body" /></div>
      <footer class="lc-drawer__actions" [hidden]="!!question.current()"><ng-container [ngTemplateOutlet]="actions" /></footer>
      @if (question.current(); as asked) {
        <lc-foot-question class="lc-drawer__actions" [question]="asked" (answer)="question.answer($event)" />
      }
    } @else {
      <header class="lc-dialog__header">
        <h2 class="lc-dialog__title" [id]="titleId">{{ title() }}</h2>
        @if (closable()) {
          <button lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" size="small"
            [attr.aria-label]="labels.close" (click)="close()"><lc-icon name="x" /></button>
        }
      </header>
      <div class="lc-dialog__content"><ng-container [ngTemplateOutlet]="body" /></div>
      <footer class="lc-dialog__actions" [hidden]="!!question.current()"><ng-container [ngTemplateOutlet]="actions" /></footer>
      @if (question.current(); as asked) {
        <lc-foot-question class="lc-dialog__actions" [question]="asked" (answer)="question.answer($event)" />
      }
    }
  `,
  styleUrl: './dialog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Le contenu en `lcReveal` du panneau latéral apparaît en cascade (rang × décalage des tokens), y compris le contenu projeté ;
  // centré, le dialogue ne fournit aucun lot : un `lcReveal` retrouve celui d'au-dessus, ou aucun (comme avant la fusion avec le tiroir).
  providers: [
    {
      provide: LcStaggerBatch,
      useFactory: () => {
        const placement = inject(LC_DIALOG_CONTEXT, { optional: true })?.placement;
        return placement === 'start' || placement === 'end' ? new LcStaggerBatch() : inject(LcStaggerBatch, { skipSelf: true, optional: true });
      },
    },
  ],
  host: {
    class: 'lc-dialog',
    '[style.--lc-stagger-pace]': 'side() ? "var(--lc-sys-motion-stagger-normal)" : null',
    '[class.lc-dialog--side]': '!!side()',
    '[class.lc-dialog--start]': 'side() === "start"',
    '[class.lc-dialog--in-sheet]': '!!sheetTitle',
    '[class.lc-dialog--floating]': 'floating',
  },
})
export class LcDialogComponent {
  protected readonly labels = inject(LC_LABELS);
  private readonly context = inject(LC_DIALOG_CONTEXT, { optional: true });
  private readonly dialogRef = inject(LcDialogRef, { optional: true });
  /** Présenté en `lc-sheet` (sous 768 px) : la feuille porte le titre et la croix, l'en-tête est masqué. */
  protected readonly sheetTitle = this.context?.sheetTitle;

  protected readonly floating = !!this.context?.floating;

  readonly title = input.required<string>();
  /** Masque le bouton de fermeture de l'en-tête (ex. confirmation : le bouton Annuler suffit). */
  readonly hideClose = input(false, { transform: booleanAttribute });

  /** Nom accessible d'un bouton retour facultatif devant le titre, en tiroir (deux niveaux : une liste, puis un élément). Absent par défaut. */
  readonly backLabel = input<string>();
  /** Le bouton retour a servi ; l'appelant change le contenu et le titre. */
  readonly back = output<void>();

  protected readonly titleId = this.context?.titleId ?? lcUniqueId('dialog-title');
  /** Bord du panneau latéral, `null` pour la carte centrée. */
  protected readonly side = computed(() => (this.context?.placement === 'start' || this.context?.placement === 'end' ? this.context.placement : null));
  protected readonly closable = computed(() => !this.hideClose() && !!this.dialogRef && (this.context?.dismissible ?? true));
  protected readonly scrolled = signal(false);

  /** Question de `LcDialogRef.ask()`, posée à la place des actions. En feuille (sous 768 px), c'est celle de la feuille. */
  protected readonly question: LcFootQuestion;
  private readonly injector = inject(Injector);
  private readonly host: HTMLElement;

  constructor() {
    effect(() => this.sheetTitle?.set(this.title()));
    effect(() => {
      const label = this.side() ? this.backLabel() : undefined;
      this.context?.sheetBack?.set(label ? { label, go: () => this.back.emit() } : null);
    });
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    this.host = host;
    const question = (this.question = new LcFootQuestion(() => host, this.injector));
    const ref = this.dialogRef;
    const asker: LcDialogRef['asker'] = ref && !this.sheetTitle
      ? { ask: (asked) => question.ask(asked), stay: () => question.stay(), drop: () => question.answer(undefined) }
      : undefined;
    if (ref && asker) ref.asker = asker;
    inject(DestroyRef).onDestroy(() => {
      question.answer(undefined, false);
      if (ref && asker && ref.asker === asker) ref.asker = undefined;
    });
  }

  /** Retour : pendant une question, c'est « rester ». Le bouton parti avec le niveau, le focus reste dans le tiroir. */
  protected goBack(): void {
    if (this.question.stay()) return;
    this.back.emit();
    afterNextRender(() => {
      if (document.activeElement === document.body) this.host.closest<HTMLElement>('.cdk-dialog-container')?.focus();
    }, { injector: this.injector });
  }

  protected close(): void {
    void this.dialogRef?.userClose();
  }

  protected onScroll(event: Event): void {
    this.scrolled.set((event.target as HTMLElement).scrollTop > 0);
  }
}
