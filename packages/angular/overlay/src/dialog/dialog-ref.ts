import type { DialogRef } from '@angular/cdk/dialog';
import { InjectionToken, type WritableSignal } from '@angular/core';
import type { Observable } from 'rxjs';
import type { LcSheetQuestion } from '../question/foot-question.component';

/** Données passées au composant ouvert par `LcDialogService.open()` (`inject(LC_DIALOG_DATA)`). */
export const LC_DIALOG_DATA = new InjectionToken<unknown>('LC_DIALOG_DATA');

/** Mise en page d'un dialogue : `center` (carte centrée) ou panneau latéral au bord de départ (`start`) ou de fin (`end`, à droite en écriture de gauche à droite). */
export type LcDialogPlacement = 'center' | 'start' | 'end';

/** Contexte interne fourni à `lc-dialog` : identifiant du titre (aria-labelledby), placement et fermeture autorisée. */
export interface LcDialogContext {
  readonly titleId: string;
  readonly placement: LcDialogPlacement;
  readonly dismissible: boolean;
  /** Tiroir non modal : même relief que le volet `overlay` de `lcPageAside`. */
  readonly floating?: boolean;
  /** Présent quand le dialogue est présenté en `lc-sheet` (sous 768 px) : la feuille porte le titre, `lc-dialog` y écrit le sien et masque son en-tête. */
  readonly sheetTitle?: WritableSignal<string>;
  /** Avec `sheetTitle` : le bouton retour que `lc-dialog` demande à la feuille. */
  readonly sheetBack?: WritableSignal<{ readonly label: string; go(): void } | null>;
}
export const LC_DIALOG_CONTEXT = new InjectionToken<LcDialogContext>('LC_DIALOG_CONTEXT');

/** Ce que `LcDialogRef` attend de ce qui porte le dialogue (CDK Dialog, ou la feuille) : `closed` émet à la fermeture effective, `close` la déclenche. @internal */
export interface LcDialogHandle<R> {
  readonly closed: Observable<R | undefined>;
  close(result?: R): void;
}

/** Référence d'un dialogue ouvert : injectable dans le composant ouvert pour se fermer avec un résultat. */
export class LcDialogRef<R = unknown> {
  /** Résolue à la fin de la sortie animée avec le résultat (undefined si fermé par Échap, le fond ou sans résultat). */
  readonly closed: Promise<R | undefined>;
  private closing = false;
  private done = false;
  private asking: Promise<boolean> | undefined;

  /**
   * Garde d'une saisie, posée par le composant ouvert (`inject(LcDialogRef).canClose = …`) : demandée avant la croix, Échap, le fond et le remplacement
   * par un autre tiroir ; `close()` appelé par le code ne la demande pas.
   */
  canClose?: () => boolean | Promise<boolean>;

  /** `leave` joue la sortie animée et se résout quand elle est finie (voir `overlay-motion.ts`, `sheet-presenter.ts`). */
  constructor(private readonly handle: LcDialogHandle<R>, private readonly leave: () => Promise<void>) {
    this.closed = new Promise((resolve) => {
      handle.closed.subscribe((result) => {
        this.done = true;
        resolve(result);
      });
    });
  }

  /**
   * Ferme avec la sortie animée : la fermeture effective (et `closed`) vient à la fin de la sortie. Asynchrone ; un second appel est sans effet,
   * le premier résultat est conservé.
   */
  close(result?: R): void {
    // `done` : retirée sans passer par ici (« Précédent », `closeAll`) ; plus rien à animer.
    if (this.closing || this.done) return;
    this.closing = true;
    this.asker?.drop?.();
    void this.leave().then(() => {
      if (!this.done) this.handle.close(result);
    });
  }

  /** Ce qui affiche le dialogue et sait poser une question à son pied. @internal */
  asker: { ask(question: LcSheetQuestion): Promise<string | undefined>; stay?(): boolean; drop?(): void } | undefined;

  /**
   * Question au pied du dialogue, à la place des actions, la saisie restant visible (`lc-dialog`, et la feuille sous 768 px). Rend la `value`
   * de l'action choisie, ou `undefined` si l'on reste (croix, Échap) ou si le dialogue se ferme. Faite pour `canClose`.
   */
  ask<V extends string>(question: LcSheetQuestion<V>): Promise<V | undefined> {
    return (this.asker?.ask(question) ?? Promise.resolve(undefined)) as Promise<V | undefined>;
  }

  /** Croix, Échap, fond : pendant une question, c'est « rester » ; sinon `dismiss()`. @internal */
  userClose(): boolean | Promise<boolean> {
    return this.asker?.stay?.() ? false : this.dismiss();
  }

  /** Fermeture demandée par l'utilisateur : passe par `canClose`. `true` tout de suite sans garde. */
  dismiss(): boolean | Promise<boolean> {
    if (this.closing || this.done || !this.canClose) {
      this.close();
      return true;
    }
    // Une garde qui échoue vaut refus : la saisie reste, et la demande suivante repose la question.
    return (this.asking ??= Promise.resolve(this.canClose())
      .then((ok) => {
        if (ok) this.close();
        // Fermé par le code pendant la question : la fenêtre est partie, rien ne retient plus la navigation.
        return ok || this.closing || this.done;
      }, () => false)
      .finally(() => (this.asking = undefined)));
  }
}

/** Champ de recherche rempli : Échap le vide, c'est son geste. @internal */
export const lcFilledSearch = (target: EventTarget | null): boolean => target instanceof HTMLInputElement && target.type === 'search' && !!target.value;

/** Échap et clic sur le fond passent par la sortie animée (le CDK ferait une fermeture sèche) ; `disableClose: true` côté CDK. @internal */
export function lcCloseOnDismiss<R>(cdkRef: Pick<DialogRef<R>, 'backdropClick' | 'keydownEvents'>, ref: Pick<LcDialogRef<R>, 'userClose'>, on: { escape: boolean; backdrop: boolean; keepSearch?: boolean }): void {
  if (on.backdrop) cdkRef.backdropClick.subscribe(() => void ref.userClose());
  if (on.escape) {
    cdkRef.keydownEvents.subscribe((event) => {
      // Déjà traitée par un champ (liste d'un combobox refermée) : le dialogue reste.
      if (on.keepSearch && lcFilledSearch(event.target)) return;
      if (event.key === 'Escape' && !event.defaultPrevented && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        event.preventDefault();
        void ref.userClose();
      }
    });
  }
}
