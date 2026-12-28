import { LiveAnnouncer } from '@angular/cdk/a11y';
import { DOCUMENT, Injectable, inject, signal, untracked } from '@angular/core';
import { LC_MODALITY_ATTRIBUTE, LcStatusKind } from '@lionelcointot/ui-angular';

export interface LcToastOptions {
  readonly kind: LcStatusKind;
  readonly message: string;
  readonly action?: { readonly label: string; readonly run: () => void };
  /** Durée d'affichage (défaut : 4 s plus 0,1 s par mot, 7 s pour 'warning', 5 s au moins avec une action) ; ignorée pour 'error' (le toast reste jusqu'à sa fermeture).
   * Donnée ou non, un toast à action ne part pas à l'échéance tant que la dernière entrée de la personne est le clavier : son temps repart. */
  readonly durationMs?: number;
}

/** Toast affiché (options + identifiant) ; `durationMs` : sa durée réelle, absente s'il reste jusqu'à sa fermeture. */
export interface LcToast extends LcToastOptions {
  readonly id: number;
}

const MAX_VISIBLE_TOASTS = 3;
const MAX_VISIBLE_ON_PHONE = 2;
/** Mêmes ruptures que le CSS. */
const PHONE = '(max-width: 767.98px)';
const isPhone = (): boolean => typeof matchMedia === 'function' && matchMedia(PHONE).matches;
const BASE_DURATION_MS = 4000;
const DURATION_PER_WORD_MS = 100;
const WARNING_DURATION_MS = 7000;
/** Le temps d'atteindre « Annuler ». */
const MIN_ACTION_DURATION_MS = 5000;

/** Ce qui retient un toast : le pointeur ou le focus est dedans. */
export type LcToastPauseCause = 'pointer' | 'focus';

function defaultDurationMs({ kind, message, action }: LcToastOptions): number {
  const duration = kind === 'warning' ? WARNING_DURATION_MS : BASE_DURATION_MS + DURATION_PER_WORD_MS * message.split(/\s+/).filter(Boolean).length;
  return action ? Math.max(MIN_ACTION_DURATION_MS, duration) : duration;
}

interface ToastTimer {
  handle: ReturnType<typeof setTimeout> | null;
  readonly durationMs: number;
  /** Avec une action, le toast ne part pas tant que la personne est au clavier. */
  readonly hasAction: boolean;
  readonly pausedBy: Set<LcToastPauseCause>;
  remainingMs: number;
  startedAt: number;
}

/**
 * Notifications éphémères : au plus 3 visibles (le plus ancien qui n'est pas une erreur est retiré). Au téléphone, au plus 2 : une erreur, un succès ou une
 * information s'affichent tout de suite, à côté du toast à action en cours ; sans action, le nouveau remplace le précédent (jamais une erreur) ; seul un
 * second toast à action attend la fin du premier. Minuteur en pause au survol et au focus, annonce par LiveAnnouncer (assertive pour les erreurs).
 * La pile est en fin de page, hors d'atteinte en 5 s : un toast à action ne part pas tant que la dernière entrée est le clavier (`data-lc-modality`, posé par `provideLcUiKit()`).
 * L'affichage est assuré par `<lc-toast-outlet />`, à placer une fois à la racine de l'application.
 */
@Injectable({ providedIn: 'root' })
export class LcToastService {
  private readonly announcer = inject(LiveAnnouncer);
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly timers = new Map<number, ToastTimer>();
  private readonly _toasts = signal<readonly LcToast[]>([]);
  private nextId = 0;
  /** Au téléphone, les toasts à action qui attendent la fin de celui qui est affiché, dans l'ordre : sans minuteur ni annonce. */
  private waiting: readonly LcToast[] = [];

  /** Toasts visibles, du plus ancien au plus récent. */
  readonly toasts = this._toasts.asReadonly();

  /** Rend l'identifiant du toast : `dismiss(id)` le retire (objet disparu), affiché ou en attente. */
  show(options: LcToastOptions): number {
    this.nextId += 1;
    const durationMs = options.kind === 'error' ? undefined : (options.durationMs ?? defaultDurationMs(options));
    const toast: LcToast = { ...options, id: this.nextId, durationMs };
    // `untracked` : appelé depuis un `effect`, `show()` ne doit pas le rendre dépendant de la liste qu'il modifie.
    const shown = untracked(this._toasts);
    if (isPhone()) {
      this.showOnPhone(toast, shown);
      return toast.id;
    }
    let toasts = [...shown, toast];
    while (toasts.length > MAX_VISIBLE_TOASTS) {
      const oldestNonError = toasts.findIndex((candidate) => candidate.kind !== 'error');
      const removed = oldestNonError >= 0 && oldestNonError < toasts.length - 1 ? oldestNonError : 0;
      this.clearTimer(toasts[removed].id);
      toasts = toasts.filter((_, index) => index !== removed);
    }
    this._toasts.set(toasts);
    this.appear(toast);
    return toast.id;
  }

  dismiss(id: number): void {
    this.clearTimer(id);
    this.waiting = this.waiting.filter((toast) => toast.id !== id);
    this._toasts.update((toasts) => toasts.filter((toast) => toast.id !== id));
    const next = this.waiting[0];
    if (next && !untracked(this._toasts).some((toast) => toast.action)) {
      this.waiting = this.waiting.slice(1);
      this._toasts.update((toasts) => [...toasts, next]);
      this.appear(next);
    }
  }

  dismissAll(): void {
    this.waiting = [];
    for (const id of this.timers.keys()) this.clearTimer(id);
    this._toasts.set([]);
  }

  /** Met le minuteur en pause (survol, focus). */
  pause(id: number, cause: LcToastPauseCause = 'pointer'): void {
    const timer = this.timers.get(id);
    timer?.pausedBy.add(cause);
    if (!timer?.handle) return;
    clearTimeout(timer.handle);
    timer.handle = null;
    timer.remainingMs = Math.max(0, timer.remainingMs - (Date.now() - timer.startedAt));
  }

  /** Relance le minuteur pour le temps restant, quand plus aucune cause ne le retient. */
  resume(id: number, cause: LcToastPauseCause = 'pointer'): void {
    this.timers.get(id)?.pausedBy.delete(cause);
    this.start(id);
  }

  private showOnPhone(toast: LcToast, shown: readonly LcToast[]): void {
    // Une fenêtre passée de large à étroite peut montrer plusieurs toasts à action : les suivants attendent, minuteur ôté, et le reprendront entier.
    const [held, ...extra] = shown.filter((candidate) => candidate.action);
    for (const { id } of extra) this.clearTimer(id);
    this.waiting = [...extra, ...this.waiting];
    let visible = shown.filter((candidate) => !extra.includes(candidate));
    if (toast.action && held) this.waiting = [...this.waiting, toast];
    else visible = [...visible, toast];
    for (;;) {
      const plain = visible.filter((candidate) => !candidate.action && candidate.kind !== 'error');
      if (plain.length < 2 && visible.length <= MAX_VISIBLE_ON_PHONE) break;
      // Deux places tenues par une erreur et « Annuler » : le nouveau succès n'est qu'annoncé.
      const removed = plain[0] ?? visible.find((candidate) => candidate.kind === 'error')!;
      this.clearTimer(removed.id);
      visible = visible.filter((candidate) => candidate !== removed);
    }
    this._toasts.set(visible);
    if (visible.includes(toast)) this.appear(toast);
    else if (!this.waiting.includes(toast)) this.announce(toast);
  }

  /** Un toast devient visible : son minuteur part, et il est annoncé. */
  private appear(toast: LcToast): void {
    const { id, durationMs, action } = toast;
    if (durationMs !== undefined) {
      this.timers.set(id, { handle: null, durationMs, hasAction: !!action, pausedBy: new Set(), remainingMs: durationMs, startedAt: 0 });
      this.start(id);
    }
    this.announce(toast);
  }

  private announce({ kind, message }: LcToast): void {
    void this.announcer.announce(message, kind === 'error' ? 'assertive' : 'polite');
  }

  private start(id: number): void {
    const timer = this.timers.get(id);
    if (!timer || timer.handle || timer.pausedBy.size > 0) return;
    timer.startedAt = Date.now();
    timer.handle = setTimeout(() => this.expire(id), timer.remainingMs);
  }

  private expire(id: number): void {
    const timer = this.timers.get(id);
    // Un toast à action qui en retient un autre part à l'échéance, même au clavier : rien n'attend indéfiniment.
    if (timer?.hasAction && this.waiting.length === 0 && this.root.getAttribute(LC_MODALITY_ATTRIBUTE) === 'keyboard') {
      timer.handle = null;
      timer.remainingMs = timer.durationMs;
      this.start(id);
    } else {
      this.dismiss(id);
    }
  }

  private clearTimer(id: number): void {
    const timer = this.timers.get(id);
    if (timer?.handle) clearTimeout(timer.handle);
    this.timers.delete(id);
  }
}
