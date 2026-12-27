import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { DestroyRef, Directive, ElementRef, inject, output } from '@angular/core';
import { LC_LABELS, LC_MODALITY_ATTRIBUTE, lcCssMs } from '@lionelcointot/ui-angular';
import { LcTooltipDirective, LcTooltipPanelComponent } from '../tooltip/tooltip.directive';
import { positionsFor } from '../tooltip/tooltip-positions';

const DEFAULT_DURATION_MS = 1000;
/** Durée d'affichage de la bulle après un appui trop court. */
const HINT_MS = 4000;
/** Écart minimal entre les deux clics d'assistance : une touche maintenue peut répéter le premier. */
const CONFIRM_DELAY_MS = 500;
/** Au doigt, Safari envoie le `click` bien après `pointerup` : plus tôt, un appui court passerait pour un clic d'assistance et armerait. */
const GESTURE_GRACE_MS = 1000;
/** Zone de frappe minimale du bouton, à défaut de `--lc-button-hit-size`. */
const HIT_SIZE_PX = 44;
/** Tremblement de la main toléré hors de la zone de frappe. */
const TOLERANCE_PX = 12;
const PRESS_KEYS = ['Enter', ' '];
const PRESSING_ATTRIBUTE = 'data-lc-long-press';
const PROGRESS_PROPERTY = '--_long-press-progress';

/** Ni effet natif, ni volet ou fenêtre qui se ferme derrière. */
const consume = (event: Event): void => {
  event.preventDefault();
  event.stopPropagation();
};

/** Appui en cours. `done` : l'action est partie, l'anneau reste plein jusqu'au relâchement. */
interface Press {
  readonly pointerId: number | null;
  readonly key: string | null;
  readonly direction: 'above' | 'below';
  readonly listeners: AbortController;
  frame: number;
  done: boolean;
}

/**
 * Appui maintenu sur un bouton du kit : `<button lcButton (lcLongPress)="remove()">`. L'action part une fois, quand la durée
 * (`--lc-long-press-duration`, 1000 ms) est atteinte ; relâcher avant, sortir, défiler ou Échap annule. `(click)` ne sert pas sur ce bouton.
 * Un clic sans maintien (technologie d'assistance) arme, un second confirme.
 */
@Directive({
  selector: 'button[lcButton][lcLongPress]',
  host: {
    class: 'lc-long-press',
    // Liaison, pas un attribut statique : elle l'emporte sur un `type="submit"` écrit dans le gabarit.
    '[attr.type]': '"button"',
    '(pointerdown)': 'onPointerdown($event)',
    '(keydown)': 'onKeydown($event)',
    '(keyup)': 'onKeyup($event)',
    '(focusout)': 'onFocusout()',
    '(contextmenu)': 'onContextmenu($event)',
  },
})
export class LcLongPressDirective {
  readonly lcLongPress = output<void>();

  private readonly element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  private readonly overlay = inject(Overlay);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly labels = inject(LC_LABELS);
  private readonly tooltip = inject(LcTooltipDirective, { self: true, optional: true });
  private press: Press | null = null;
  private armedAt: number | null = null;
  private armedListeners?: AbortController;
  private bubble?: OverlayRef;
  private bubbleTimer?: ReturnType<typeof setTimeout>;
  /** Un geste réel précède : le `click` qui le suit n'est pas un clic d'assistance. */
  private realGesture = false;
  private gestureEnd?: AbortController;
  private gestureTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // L'info-bulle du même bouton s'ouvrirait au même endroit et cacherait le message de l'appui.
    if (this.tooltip) this.tooltip.blocked = () => !!(this.press || this.bubble?.hasAttached());
    this.element.addEventListener('click', this.onClick, true);
    inject(DestroyRef).onDestroy(() => {
      this.element.removeEventListener('click', this.onClick, true);
      this.endPress();
      this.disarm();
      this.forgetGesture();
    });
  }

  protected onPointerdown(event: PointerEvent): void {
    // Signature d'un `pointerdown` fabriqué par une technologie d'assistance.
    if (event.pressure === 0 && event.width <= 1 && event.height <= 1) return;
    this.markGesture((end) => end.type !== 'keyup' && (end as PointerEvent).pointerId === event.pointerId);
    if (this.press || event.button !== 0 || event.isPrimary === false) return;
    this.start(event.pointerId, null, event.pointerType === 'touch' ? 'above' : 'below');
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!PRESS_KEYS.includes(event.key)) return;
    event.preventDefault(); // le clavier ne produit aucun `click`
    this.markGesture((end) => end.type === 'keyup' && (end as KeyboardEvent).key === event.key);
    if (!event.repeat && !this.press) this.start(null, event.key, 'below');
  }

  protected onKeyup(event: KeyboardEvent): void {
    if (PRESS_KEYS.includes(event.key)) event.preventDefault();
  }

  protected onFocusout(): void {
    if (this.press?.key) this.endPress();
    if (this.armedAt !== null) this.disarm();
  }

  protected onContextmenu(event: Event): void {
    if (this.press) event.preventDefault();
  }

  private inactive(): boolean {
    const element = this.element;
    return element.disabled || element.getAttribute('aria-disabled') === 'true' || element.classList.contains('lc-button--loading');
  }

  private start(pointerId: number | null, key: string | null, direction: 'above' | 'below'): void {
    if (this.inactive()) return;
    this.disarm();
    this.tooltip?.hide();
    const style = getComputedStyle(this.element);
    const token = lcCssMs(style, '--lc-long-press-duration');
    const duration = token > 0 ? token : DEFAULT_DURATION_MS;
    const byQuarters = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const listeners = new AbortController();
    const press: Press = { pointerId, key, direction, listeners, frame: 0, done: false };
    this.press = press;
    this.listen(press, parseFloat(style.getPropertyValue('--lc-button-hit-size')) || HIT_SIZE_PX);

    this.element.style.setProperty(PROGRESS_PROPERTY, '0');
    this.element.setAttribute(PRESSING_ATTRIBUTE, '');
    const startedAt = performance.now();
    const step = (): void => {
      if (!this.element.isConnected || this.inactive()) return this.endPress();
      const progress = Math.min(1, (performance.now() - startedAt) / duration);
      this.element.style.setProperty(PROGRESS_PROPERTY, String(byQuarters ? Math.floor(progress * 4) / 4 : progress));
      if (progress < 1) {
        press.frame = requestAnimationFrame(step);
        return;
      }
      press.done = true;
      // Avant l'émission : l'action peut détruire le bouton ou déplacer le focus.
      if (key) this.swallowRepeats(key);
      else if (pointerId !== null) this.swallowRelease(pointerId);
      this.lcLongPress.emit();
    };
    press.frame = requestAnimationFrame(step);
  }

  /**
   * Écouteurs du document le temps d'un appui : relâchement, sortie, défilement, Échap, page ou fenêtre quittée, second doigt.
   * En capture : un parent qui arrête la propagation ne cache rien.
   */
  private listen(press: Press, hitSize: number): void {
    const options = { capture: true, signal: press.listeners.signal };
    const box = this.element.getBoundingClientRect();
    const marginX = Math.max(0, (hitSize - box.width) / 2) + TOLERANCE_PX;
    const marginY = Math.max(0, (hitSize - box.height) / 2) + TOLERANCE_PX;
    const mine = (event: PointerEvent): boolean => event.pointerId === press.pointerId;
    const cancel = (): void => this.endPress();

    if (press.key) {
      document.addEventListener('keyup', (event) => { if (event.key === press.key) this.release(press); }, options);
    } else {
      document.addEventListener('pointerup', (event) => { if (mine(event)) this.release(press); }, options);
      document.addEventListener('pointercancel', (event) => { if (mine(event)) cancel(); }, options);
      document.addEventListener('pointermove', (event) => {
        const { clientX: x, clientY: y } = event;
        if (mine(event) && (x < box.left - marginX || x > box.right + marginX || y < box.top - marginY || y > box.bottom + marginY)) cancel();
      }, options);
      document.addEventListener('pointerdown', (event) => { if (!mine(event)) cancel(); }, options);
    }
    // Action déjà partie : rien à annuler, l'Échap revient à ce qu'elle a ouvert.
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') { if (!press.done) this.consumeEscape(event); cancel(); } }, options);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') cancel(); }, options);
    this.onScroll(cancel, press.listeners.signal);
    // En capture, `window` voit aussi le `blur` des éléments : seul le sien compte.
    window.addEventListener('blur', (event) => { if (event.target === event.currentTarget) cancel(); }, options);
  }

  /** Défilement (molette comprise) de la page ou d'un conteneur du bouton. */
  private onScroll(handler: () => void, signal: AbortSignal): void {
    document.addEventListener('scroll', (event) => { if ((event.target as Node).contains(this.element)) handler(); }, { capture: true, signal });
  }

  /** Relâchement : avant la fin, l'appui était trop court. */
  private release(press: Press): void {
    this.endPress();
    if (press.done || !this.element.isConnected) return;
    this.showBubble(this.labels.longPressHint, press.direction);
    this.bubbleTimer = setTimeout(() => this.hideBubble(), HINT_MS);
  }

  private endPress(): void {
    const press = this.press;
    if (!press) return;
    this.press = null;
    cancelAnimationFrame(press.frame);
    press.listeners.abort();
    // La progression reste écrite : l'anneau s'efface en fondu là où il en était.
    this.element.removeAttribute(PRESSING_ATTRIBUTE);
  }

  /** Maintenu, Échap répète : ses répétitions ne doivent pas fermer le volet que le premier a laissé ouvert. */
  private consumeEscape(event: Event): void {
    consume(event);
    this.swallowRepeats('Escape');
  }

  /** La touche encore enfoncée après l'action n'active rien, même bouton détruit ; l'écoute s'arrête à son relâchement. */
  private swallowRepeats(key: string): void {
    const listeners = new AbortController();
    const options = { capture: true, signal: listeners.signal };
    document.addEventListener('keydown', (event) => {
      if (event.key !== key) return;
      if (event.repeat) consume(event);
      else listeners.abort(); // `keyup` perdu (fenêtre quittée) : c'est un nouvel appui
    }, options);
    document.addEventListener('keyup', (event) => {
      if (event.key !== key) return;
      consume(event);
      this.endPress(); // le `keyup` arrêté ici n'atteint pas l'écoute de l'appui
      listeners.abort();
    }, options);
  }

  /**
   * L'action a pu retirer le bouton : le relâchement tomberait sur ce qu'il découvre. Après le `pointerup`, les événements de souris
   * sont avalés jusqu'au premier `click`, à un nouveau `pointerdown` ou pendant `GESTURE_GRACE_MS`. Survit à la destruction du bouton.
   */
  private swallowRelease(pointerId: number): void {
    const listeners = new AbortController();
    const options = { capture: true, signal: listeners.signal };
    let released = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    listeners.signal.addEventListener('abort', () => clearTimeout(timer));
    const end = (event: PointerEvent): void => {
      if (released || event.pointerId !== pointerId) return;
      released = true;
      timer = setTimeout(() => listeners.abort(), GESTURE_GRACE_MS);
    };
    document.addEventListener('pointerup', end, options);
    document.addEventListener('pointercancel', end, options);
    // Même pointeur ou nouveau contact primaire avant tout relâchement : le `pointerup` s'est perdu (au doigt, l'identifiant change à chaque contact).
    document.addEventListener('pointerdown', (event) => { if (released || event.isPrimary || event.pointerId === pointerId) listeners.abort(); }, options);
    for (const type of ['mousedown', 'mouseup', 'click']) {
      document.addEventListener(type, (event) => {
        // `detail === 0` : clic par programme (téléchargement lancé par l'action) ou au clavier, pas le relâchement.
        if (!released || (event as MouseEvent).detail === 0) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (type === 'click') listeners.abort();
      }, options);
    }
  }

  /** La marque dure jusqu'au `click` suivant, ou `GESTURE_GRACE_MS` après la fin du geste (une annulation ne l'efface pas). */
  private markGesture(ends: (event: Event) => boolean): void {
    this.forgetGesture();
    this.realGesture = true;
    const listeners = new AbortController();
    this.gestureEnd = listeners;
    const end = (event: Event): void => {
      if (!ends(event)) return;
      listeners.abort();
      this.gestureTimer = setTimeout(() => (this.realGesture = false), GESTURE_GRACE_MS);
    };
    for (const type of ['pointerup', 'pointercancel', 'keyup']) {
      document.addEventListener(type, end, { capture: true, signal: listeners.signal });
    }
  }

  private forgetGesture(): void {
    this.gestureEnd?.abort();
    clearTimeout(this.gestureTimer);
    this.realGesture = false;
  }

  /** Capté avant l'application et le formulaire. Sans geste réel : le premier clic arme, le second confirme. */
  private readonly onClick = (event: Event): void => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (this.realGesture) {
      this.realGesture = false;
      return;
    }
    if (this.inactive()) return;
    if (this.armedAt === null) {
      this.arm();
    } else if (performance.now() - this.armedAt > CONFIRM_DELAY_MS) {
      this.disarm();
      this.lcLongPress.emit();
    }
  };

  /** Jamais armé sans bulle visible : Échap, défilement, bulle fermée ou bouton devenu inactif désarment. */
  private arm(): void {
    this.endPress(); // son relâchement remplacerait la bulle de confirmation
    this.element.focus({ preventScroll: true }); // un défilement désarmerait aussitôt
    this.armedAt = performance.now();
    const listeners = new AbortController();
    this.armedListeners = listeners;
    const disarm = (): void => this.disarm();
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') { this.consumeEscape(event); disarm(); } }, { capture: true, signal: listeners.signal });
    this.onScroll(disarm, listeners.signal);
    const observer = new MutationObserver(() => { if (this.inactive()) disarm(); });
    observer.observe(this.element, { attributeFilter: ['disabled', 'aria-disabled', 'class'] });
    listeners.signal.addEventListener('abort', () => observer.disconnect());
    this.showBubble(this.labels.longPressConfirm, document.documentElement.getAttribute(LC_MODALITY_ATTRIBUTE) === 'touch' ? 'above' : 'below');
    this.bubble?.detachments().subscribe(() => { if (!listeners.signal.aborted) disarm(); });
  }

  private disarm(): void {
    this.armedAt = null;
    this.armedListeners?.abort();
    this.hideBubble();
  }

  private showBubble(text: string, direction: 'above' | 'below'): void {
    this.hideBubble();
    this.tooltip?.hide(); // l'armement donne le focus, qui peut l'avoir programmée
    this.bubble = this.overlay.create({
      positionStrategy: this.overlay.position().flexibleConnectedTo(this.element).withPositions(positionsFor(direction)).withPush(true),
      scrollStrategy: this.overlay.scrollStrategies.close(),
    });
    this.bubble.attach(new ComponentPortal(LcTooltipPanelComponent)).instance.text.set(text);
    void this.announcer.announce(text);
  }

  private hideBubble(): void {
    clearTimeout(this.bubbleTimer);
    this.bubble?.dispose();
    this.bubble = undefined;
  }
}
