import { DestroyRef, Directive, ElementRef, Injector, afterNextRender, effect, inject } from '@angular/core';
import { FormRoot } from '@angular/forms/signals';
import { lcRevealFirstError } from '@lionelcointot/ui-angular';

/**
 * Sur un `<form [formRoot]>` : quand un envoi est refusé, ouvre ce qui est replié, donne le focus au premier champ en erreur, le centre dans la vue et le secoue
 * (`lcRevealFirstError`). Seul l'envoi déclenche : sortir d'un champ ne fait rien. Aucune entrée ; les règles de validation restent celles de l'application.
 */
@Directive({
  selector: 'form[formRoot]',
  host: { '(submit)': 'onSubmit()' },
})
export class LcFormErrorsDirective {
  private readonly formRoot = inject(FormRoot);
  private readonly injector = inject(Injector);
  private readonly form = inject<ElementRef<HTMLFormElement>>(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  private revealing = false;
  private destroyed = false;

  constructor() {
    this.destroyRef.onDestroy(() => { this.destroyed = true; });
  }

  protected async onSubmit(): Promise<void> {
    if (this.revealing) return; // une révélation en cours n'en lance pas une seconde
    this.revealing = true;
    try {
      // Validateurs asynchrones et erreurs du serveur posées après l'action : on attend l'état stable, puis un rendu ; la vérité reste `aria-invalid` dans le DOM.
      await new Promise<void>((resolve) => {
        const watch = effect(() => {
          const state = this.formRoot.fieldTree()();
          if (state.submitting() || state.pending()) return;
          watch.destroy();
          resolve();
        }, { injector: this.injector });
        this.destroyRef.onDestroy(resolve); // formulaire détruit pendant l'attente : on repart sans rien lancer
      });
      if (this.destroyed) return;
      await new Promise<void>((resolve) => {
        afterNextRender(() => resolve(), { injector: this.injector });
        this.destroyRef.onDestroy(resolve);
      });
      if (this.destroyed) return;
      await lcRevealFirstError(this.form, { injector: this.injector });
    } finally {
      this.revealing = false;
    }
  }
}
