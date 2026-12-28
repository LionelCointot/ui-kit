import { FocusTrapFactory } from '@angular/cdk/a11y';
import { CdkDialogContainer, Dialog } from '@angular/cdk/dialog';
import { Location } from '@angular/common';
import { Overlay, OverlayContainer } from '@angular/cdk/overlay';
import { EnvironmentInjector, Injectable, Injector, Type, afterNextRender, inject, isDevMode, signal } from '@angular/core';
import { lcUniqueId } from '@lionelcointot/ui-angular';
import { LcConfirmDialogComponent } from './confirm-dialog.component';
import { Subject, take } from 'rxjs';
import { LC_DIALOG_CONTEXT, LC_DIALOG_DATA, LcDialogContext, LcDialogPlacement, LcDialogRef, lcCloseOnDismiss } from './dialog-ref';
import { LC_DIALOG_DEFAULTS, LcDrawerSlot, lcDrawerTop, lcInDialog } from './drawer';
import { lcDialogEnter, lcDrawerEnter, lcOverlayLeave } from './overlay-motion';
import { lcOpenInSheet, lcSheetPresentation } from './sheet-presenter';

export interface LcDialogConfig<D> {
  readonly data?: D;
  /** Mise en page : carte centrée, ou panneau latéral au bord de départ ou de fin ; défaut 'center' (ou `provideLcDialogDefaults`). */
  readonly placement?: LcDialogPlacement;
  /**
   * Défaut `true` (ou `provideLcDialogDefaults`). `false`, avec un panneau latéral et à partir de 768 px : tiroir sans voile, la page reste utilisable,
   * le focus n'est pas piégé, toucher à côté ne ferme pas ; relief du volet `overlay`, un seul à la fois ; `size` : `small` = largeur du volet, `medium` = 30 rem, `large` = 40 rem.
   * Sans effet centré, sur `alertdialog` et sous 768 px (feuille du bas).
   */
  readonly modal?: boolean;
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
 * Dialogues sur CDK Dialog, modaux sauf `modal: false` (tiroir non modal) : focus piégé puis restauré, premier élément focusable ciblé,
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
  private readonly defaults = inject(LC_DIALOG_DEFAULTS, { optional: true });
  private readonly drawer = inject(LcDrawerSlot);
  private readonly overlayContainer = inject(OverlayContainer);
  private readonly focusTraps = inject(FocusTrapFactory);
  private readonly location = inject(Location);

  open<C, D = unknown, R = unknown>(component: Type<C>, config: LcDialogConfig<D> = {}): LcDialogRef<R> {
    const role = config.role ?? 'dialog';
    // Une alerte reste au centre avec son voile : c'est la friction voulue.
    const placement = role === 'alertdialog' ? 'center' : (config.placement ?? this.defaults?.placement ?? 'center');
    // Ouvert depuis un dialogue ou un tiroir : par-dessus, en modal ; le parent et sa saisie restent.
    const modal = placement === 'center' || lcInDialog(document.activeElement) || (config.modal ?? this.defaults?.modal ?? true);
    const resolved = { ...config, placement, modal };
    if (modal || lcSheetPresentation()) return this.openDialog<C, D, R>(component, resolved, role);
    return this.openDrawer<C, D, R>(component, resolved, role);
  }

  /**
   * Demande à tout ce qui est ouvert (tiroirs, dialogues, feuilles) de se fermer, le dernier d'abord, par `canClose` ; `false` au premier refus.
   * Pour un garde de route : `canDeactivate: [() => inject(LcDialogService).dismissAll()]`.
   */
  async dismissAll(): Promise<boolean> {
    for (const dismiss of [...this.drawer.surfaces].reverse()) if (!(await dismiss())) return false;
    return true;
  }

  /** Demande de confirmation : résout `true` si l'utilisateur confirme, `false` sinon. */
  async confirm(options: LcConfirmOptions): Promise<boolean> {
    const ref = this.openDialog<LcConfirmDialogComponent, LcConfirmOptions, boolean>(
      LcConfirmDialogComponent, { data: options, size: 'small' }, 'alertdialog');
    return (await ref.closed) === true;
  }

  /** Panneau collé en haut, à son bord (`start` suit le sens d'écriture). */
  private sidePosition(side: 'start' | 'end', top = '0', gap = '0') {
    const position = this.overlay.position().global().top(top);
    return side === 'end' ? position.end(gap) : position.start(gap);
  }

  /**
   * Tiroir non modal : attend que celui qui est affiché se ferme ; refusé, la référence rendue se résout à `undefined` sans rien ouvrir.
   * Quand il attend, la référence rendue ne porte que `close()` et `closed` : `canClose` et `ask()` se posent depuis le composant ouvert.
   */
  private openDrawer<C, D, R>(component: Type<C>, config: LcDialogConfig<D>, role: 'dialog' | 'alertdialog'): LcDialogRef<R> {
    const trigger = document.activeElement === document.body ? null : (document.activeElement as HTMLElement | null);
    const closed = new Subject<R | undefined>();
    let opened: LcDialogRef<R> | undefined;
    let pending: LcDialogRef<R> | undefined;
    let cancelled = false;
    this.drawer.request(
      () => {
        if (cancelled) return;
        opened = this.openDialog<C, D, R>(component, config, role, trigger);
        if (pending) void opened.closed.then((result) => closed.next(result));
      },
      () => closed.next(undefined),
    );
    if (opened) return opened;
    pending = new LcDialogRef<R>({
      closed,
      // Fermée par le code pendant l'attente : rien ne s'ouvrira.
      close: (result) => {
        cancelled = true;
        if (opened) opened.close(result);
        else closed.next(result);
      },
    }, () => Promise.resolve());
    return pending;
  }

  private openDialog<C, D, R>(component: Type<C>, config: LcDialogConfig<D>, role: 'dialog' | 'alertdialog', drawerTrigger?: HTMLElement | null): LcDialogRef<R> {
    const dismissible = config.dismissible ?? true;
    const placement = config.placement ?? 'center';
    const side = placement === 'center' ? null : placement;
    let size = config.size ?? 'medium';
    if (side && size === 'fullscreen') {
      if (isDevMode()) console.warn(`[lc-dialog] size="fullscreen" est ignoré avec placement="${placement}" (réservé à "center") : "medium" est utilisé.`);
      size = 'medium';
    }
    const floating = drawerTrigger !== undefined;
    const trigger = floating ? drawerTrigger : document.activeElement === document.body ? null : document.activeElement;
    const top = floating ? lcDrawerTop() : '0';
    const gap = floating ? 'var(--lc-shell-gap, 0px)' : '0';
    // Le CDK cache le reste du document aux lecteurs d'écran : relevé avant l'ouverture, rendu après, la page reste utilisable à côté d'un tiroir non modal.
    const hidden = floating
      ? Array.from(this.overlayContainer.getContainerElement().parentElement?.children ?? [], (element) => [element, element.getAttribute('aria-hidden')] as const)
      : [];
    const sheetTitle = lcSheetPresentation() && dismissible ? signal(config.ariaLabel ?? '') : undefined;
    const sheetBack = sheetTitle ? signal<{ label: string; go(): void } | null>(null) : undefined;
    const context: LcDialogContext = { titleId: lcUniqueId('dialog-title'), placement, dismissible, floating, sheetTitle, sheetBack };
    const providers = (ref: LcDialogRef<R>) => [
      { provide: LcDialogRef, useValue: ref },
      { provide: LC_DIALOG_DATA, useValue: config.data },
      { provide: LC_DIALOG_CONTEXT, useValue: context },
    ];
    if (sheetTitle) {
      return lcOpenInSheet<R, LcDialogRef<R>>(this.environment, {
        component, title: sheetTitle, back: sheetBack!, role, ariaDescribedBy: config.ariaDescribedBy,
        makeRef: (handle, leave) => new LcDialogRef<R>(handle, leave), providers,
      });
    }
    let lcRef: LcDialogRef<R> | undefined;
    const cdkRef = this.dialog.open<R, D, C>(component, {
      role,
      ariaModal: floating ? undefined : true,
      data: config.data ?? null,
      ariaLabel: config.ariaLabel ?? null,
      ariaLabelledBy: config.ariaLabel ? null : context.titleId,
      ariaDescribedBy: config.ariaDescribedBy ?? null,
      // « Précédent » est traité plus bas : le CDK détruirait sans demander à `canClose`.
      closeOnNavigation: false,
      // Échap et fond gérés ici (sortie animée) : le CDK ne sait pas séparer Échap et clic sur le fond, ni jouer la sortie.
      disableClose: true,
      // Le focus va au conteneur, jamais au premier bouton (pas d'anneau au toucher) ; `[lcDialogInitialFocus]` le reprend ci-dessous.
      autoFocus: 'dialog',
      ...(side
        ? {
          positionStrategy: this.sidePosition(side, top, gap),
          panelClass: ['lc-drawer-panel', `lc-drawer-panel--${side}`, `lc-drawer-panel--${size}`, ...(floating ? ['lc-drawer-panel--floating'] : [])],
          backdropClass: 'lc-drawer-backdrop',
          ...(floating
            ? {
              hasBackdrop: false,
              scrollStrategy: this.overlay.scrollStrategies.noop(),
              height: `calc(100dvh - ${top} - ${gap})`,
              restoreFocus: (trigger as HTMLElement | null) ?? true,
              // Le focus entre sans être piégé : le conteneur reçoit un piège désarmé.
              container: {
                type: CdkDialogContainer,
                providers: () => [{
                  provide: FocusTrapFactory,
                  useValue: { create: (element: HTMLElement) => Object.assign(this.focusTraps.create(element), { enabled: false }) },
                }],
              },
            }
            : {}),
        }
        : { panelClass: ['lc-dialog-panel', `lc-dialog-panel--${size}`], backdropClass: 'lc-dialog-backdrop' }),
      providers: (ref) => {
        lcRef = new LcDialogRef<R>(ref, () => lcOverlayLeave(ref.overlayRef, side ? 'drawer' : 'dialog', side ?? 'end'));
        lcCloseOnDismiss(ref, lcRef, { escape: dismissible, backdrop: dismissible && !floating, keepSearch: floating });
        return providers(lcRef);
      },
    });
    if (!lcRef) {
      throw new Error('[LcDialogService] Le dialogue n\'a pas pu être créé.');
    }
    const ref = lcRef;
    const dismiss = () => ref.dismiss();
    this.drawer.surfaces.add(dismiss);
    // « Précédent » : sans garde, fermé comme le faisait le CDK ; avec une garde, on demande.
    const back = this.location.subscribe(() => (ref.canClose ? void ref.dismiss() : cdkRef.close()));
    cdkRef.closed.subscribe(() => {
      this.drawer.surfaces.delete(dismiss);
      back.unsubscribe();
    });
    if (floating) {
      const element = cdkRef.overlayRef.overlayElement;
      this.drawer.take({ dismiss, element, trigger: trigger as HTMLElement | null });
      cdkRef.closed.subscribe(() => this.drawer.release(element));
      // Le CDK cache le document à ce signal ; abonné après lui, on rend les valeurs d'avant.
      (cdkRef.containerInstance as CdkDialogContainer)._focusTrapped.pipe(take(1)).subscribe(() => {
        for (const [hiddenElement, value] of hidden) {
          if (value === null) hiddenElement.removeAttribute('aria-hidden');
          else hiddenElement.setAttribute('aria-hidden', value);
        }
      });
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
