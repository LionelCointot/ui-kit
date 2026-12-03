import { Dialog } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { EnvironmentInjector, Injectable, Injector, Type, afterNextRender, inject, isDevMode, signal } from '@angular/core';
import { lcUniqueId } from '@lionelcointot/ui-angular';
import { LcConfirmDialogComponent } from './confirm-dialog.component';
import { LC_DIALOG_CONTEXT, LC_DIALOG_DATA, LcDialogContext, LcDialogPlacement, LcDialogRef, lcCloseOnDismiss } from './dialog-ref';
import { lcDialogEnter, lcDrawerEnter, lcOverlayLeave } from './overlay-motion';
import { lcOpenInSheet, lcSheetPresentation } from './sheet-presenter';

export interface LcDialogConfig<D> {
  readonly data?: D;
  /** Mise en page : carte centrée, ou panneau latéral au bord de départ ou de fin ; défaut 'center'. */
  readonly placement?: LcDialogPlacement;
  /**
   * Défaut 'medium'. Panneau latéral : 24, 32 ou 40 rem (plein écran sous 768 px) ; `fullscreen` n'a de sens qu'en `center` et est ignoré
   * (avec un avertissement en développement) pour un panneau latéral.
   */
  readonly size?: 'small' | 'medium' | 'large' | 'fullscreen';
  /** Fermeture par Échap, clic sur le fond et bouton de fermeture ; défaut true. */
  readonly dismissible?: boolean;
  /** Nom accessible ; sinon le titre de `lc-dialog`. */
  readonly ariaLabel?: string;
  /**
   * Rôle ARIA du dialogue : `alertdialog` pour un message qui interrompt et attend une réponse (confirmation, action destructive) ;
   * défaut `dialog`.
   */
  readonly role?: 'dialog' | 'alertdialog';
  /** `id` de l'élément qui décrit le dialogue (le message d'un `alertdialog`) ; relié par `aria-describedby`. */
  readonly ariaDescribedBy?: string;
}

export interface LcConfirmOptions {
  readonly title: string;
  readonly message: string;
  /** Défaut : `LC_LABELS.confirm`. */
  readonly confirmLabel?: string;
  /** Défaut : `LC_LABELS.cancel`. */
  readonly cancelLabel?: string;
  /** Bouton de confirmation en `themeColor="error"`. */
  readonly destructive?: boolean;
}

/**
 * Dialogues modaux sur CDK Dialog : focus piégé puis restauré, premier élément focusable ciblé,
 * empilement géré (Échap ferme le plus haut). Le composant ouvert utilise `lc-dialog` pour sa mise en page.
 * Centré (défaut), il s'ouvre depuis l'élément actif à l'ouverture (le déclencheur) ; `placement: 'start' | 'end'` ouvre un panneau latéral
 * qui glisse depuis son bord (un dialogue ouvert depuis le panneau passe au-dessus). Sous 768 px, un dialogue fermable est présenté en `lc-sheet`
 * (feuille du bas) ; un dialogue `dismissible: false` garde la carte, ou le panneau plein écran, la feuille se fermant d'elle-même par Échap, la croix et le geste.
 */
@Injectable({ providedIn: 'root' })
export class LcDialogService {
  private readonly dialog = inject(Dialog);
  private readonly overlay = inject(Overlay);
  private readonly environment = inject(EnvironmentInjector);
  private readonly injector = inject(Injector);

  open<C, D = unknown, R = unknown>(component: Type<C>, config: LcDialogConfig<D> = {}): LcDialogRef<R> {
    return this.openDialog<C, D, R>(component, config, config.role ?? 'dialog');
  }

  /** Demande de confirmation : résout `true` si l'utilisateur confirme, `false` sinon. */
  async confirm(options: LcConfirmOptions): Promise<boolean> {
    const ref = this.openDialog<LcConfirmDialogComponent, LcConfirmOptions, boolean>(
      LcConfirmDialogComponent, { data: options, size: 'small' }, 'alertdialog');
    return (await ref.closed) === true;
  }

  /** Panneau collé en haut, à son bord (`start` suit le sens d'écriture). */
  private sidePosition(side: 'start' | 'end') {
    const position = this.overlay.position().global().top('0');
    return side === 'end' ? position.end('0') : position.start('0');
  }

  private openDialog<C, D, R>(component: Type<C>, config: LcDialogConfig<D>, role: 'dialog' | 'alertdialog'): LcDialogRef<R> {
    const dismissible = config.dismissible ?? true;
    const placement = config.placement ?? 'center';
    const side = placement === 'center' ? null : placement;
    let size = config.size ?? 'medium';
    if (side && size === 'fullscreen') {
      if (isDevMode()) console.warn(`[lc-dialog] size="fullscreen" est ignoré avec placement="${placement}" (réservé à "center") : "medium" est utilisé.`);
      size = 'medium';
    }
    const trigger = document.activeElement === document.body ? null : document.activeElement;
    const sheetTitle = lcSheetPresentation() && dismissible ? signal(config.ariaLabel ?? '') : undefined;
    const context: LcDialogContext = { titleId: lcUniqueId('dialog-title'), placement, dismissible, sheetTitle };
    const providers = (ref: LcDialogRef<R>) => [
      { provide: LcDialogRef, useValue: ref },
      { provide: LC_DIALOG_DATA, useValue: config.data },
      { provide: LC_DIALOG_CONTEXT, useValue: context },
    ];
    if (sheetTitle) {
      return lcOpenInSheet<R, LcDialogRef<R>>(this.environment, {
        component, title: sheetTitle, role, ariaDescribedBy: config.ariaDescribedBy,
        makeRef: (handle, leave) => new LcDialogRef<R>(handle, leave), providers,
      });
    }
    let lcRef: LcDialogRef<R> | undefined;
    const cdkRef = this.dialog.open<R, D, C>(component, {
      role,
      ariaModal: true,
      data: config.data ?? null,
      ariaLabel: config.ariaLabel ?? null,
      ariaLabelledBy: config.ariaLabel ? null : context.titleId,
      ariaDescribedBy: config.ariaDescribedBy ?? null,
      // Échap et fond gérés ici (sortie animée) : le CDK ne sait pas séparer Échap et clic sur le fond, ni jouer la sortie.
      disableClose: true,
      // Le focus va au conteneur, jamais au premier bouton (pas d'anneau au toucher) ; `[lcDialogInitialFocus]` le reprend ci-dessous.
      autoFocus: 'dialog',
      ...(side
        ? {
          positionStrategy: this.sidePosition(side),
          panelClass: ['lc-drawer-panel', `lc-drawer-panel--${side}`, `lc-drawer-panel--${size}`],
          backdropClass: 'lc-drawer-backdrop',
        }
        : { panelClass: ['lc-dialog-panel', `lc-dialog-panel--${size}`], backdropClass: 'lc-dialog-backdrop' }),
      providers: (ref) => {
        lcRef = new LcDialogRef<R>(ref, () => lcOverlayLeave(ref.overlayRef, side ? 'drawer' : 'dialog', side ?? 'end'));
        lcCloseOnDismiss(ref, lcRef, { escape: dismissible, backdrop: dismissible });
        return providers(lcRef);
      },
    });
    if (!lcRef) {
      throw new Error('[LcDialogService] Le dialogue n\'a pas pu être créé.');
    }
    // Après le rendu : le dialogue est en place, l'origine se mesure dans son repère.
    afterNextRender(() => {
      cdkRef.overlayRef.overlayElement.querySelector<HTMLElement>('[cdkFocusInitial]')?.focus();
      if (side) lcDrawerEnter(cdkRef.overlayRef, side);
      else lcDialogEnter(cdkRef.overlayRef, trigger);
    }, { injector: this.injector });
    return lcRef;
  }
}
