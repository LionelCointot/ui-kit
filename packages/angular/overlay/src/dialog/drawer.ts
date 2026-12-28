import { Injectable, InjectionToken, type Provider } from '@angular/core';

/** Réglages pris par `LcDialogService.open()` quand l'appel ne dit rien, et par `lc-sheet` sur ordinateur. */
export interface LcDialogDefaults {
  readonly placement?: 'center' | 'start' | 'end';
  readonly modal?: boolean;
}
export const LC_DIALOG_DEFAULTS = new InjectionToken<LcDialogDefaults>('LC_DIALOG_DEFAULTS');

/** Ex. `provideLcDialogDefaults({ placement: 'end', modal: false })` : toutes les fenêtres en tiroir, sauf les confirmations. */
export const provideLcDialogDefaults = (defaults: LcDialogDefaults): Provider => ({ provide: LC_DIALOG_DEFAULTS, useValue: defaults });

/** Le tiroir non modal affiché. @internal */
export interface LcDrawerHolder {
  /** `true` : la place est libre tout de suite ; la promesse se résout à `false` quand le tiroir garde sa saisie. */
  dismiss(): boolean | Promise<boolean>;
  readonly element: Element;
  readonly trigger: HTMLElement | null;
}

/** Un seul tiroir non modal à la fois, dialogues et feuilles confondus. @internal */
@Injectable({ providedIn: 'root' })
export class LcDrawerSlot {
  private holder: LcDrawerHolder | undefined;
  private turn = 0;

  /** Déclencheur à qui rendre le focus : un élément du tiroir affiché disparaît avec lui, son propre déclencheur le remplace. */
  trigger(): HTMLElement | null {
    const active = document.activeElement as HTMLElement | null;
    if (this.holder?.element.contains(active)) return this.holder.trigger;
    return active === document.body ? null : active;
  }

  /** Demande au tiroir affiché de se fermer, puis appelle `open` ; `refused` s'il garde sa saisie ou si une demande plus récente est passée. Synchrone quand rien ne garde. */
  request(open: () => void, refused: () => void): void {
    const turn = ++this.turn;
    const free = this.holder?.dismiss() ?? true;
    const go = (ok: boolean) => (ok && turn === this.turn ? open() : refused());
    // Un refus répond toujours plus tard : l'appelant n'a pas encore sa référence pour l'entendre.
    if (free === true) go(true);
    else void Promise.resolve(free).then(go);
  }

  take(holder: LcDrawerHolder): void {
    this.holder = holder;
  }

  release(element: Element): void {
    if (this.holder?.element === element) this.holder = undefined;
  }
}

/** Le tiroir commence sous l'en-tête de `lc-app-shell`, comme le volet `overlay`. @internal */
export const lcDrawerTop = (): string => {
  const header = document.querySelector('.lc-shell__header');
  const bottom = header ? header.getBoundingClientRect().bottom : 0;
  return bottom > 0 ? `${bottom}px` : 'var(--lc-shell-gap, 0px)';
};
