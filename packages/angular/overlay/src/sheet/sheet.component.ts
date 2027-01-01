import { OverlayContainer } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, booleanAttribute, DestroyRef, ElementRef, Injector, ViewEncapsulation, afterNextRender, effect, inject, input, model, output, signal, untracked, viewChild } from '@angular/core';
import { LC_LABELS, LcButtonComponent, LcIconComponent, type LcMotionToken, lcAnimate, lcPrefersReducedMotion, lcUniqueId } from '@lionelcointot/ui-angular';
import { LcFootQuestion, LcFootQuestionComponent, type LcSheetQuestion } from '../question/foot-question.component';
import { lcFilledSearch } from '../dialog/dialog-ref';
import { LC_DIALOG_DEFAULTS, LcDrawerSlot, lcDrawerTop, lcInDialog } from '../dialog/drawer';
import { lockPage, placeOverlayContainer } from '../modal-surface';
import { LcSheetSample, SHEET_FLICK_WINDOW_MS, sheetShouldDismiss, sheetTranslation } from './sheet-gesture';

/** Mêmes ruptures que le CSS : au-delà du téléphone, la feuille est une carte centrée. */
const CARD = '(min-width: 768px)';
const isCard = (): boolean => typeof matchMedia === 'function' && matchMedia(CARD).matches;

/** Hors écran, la carte est à mi-écran (shortcut: distance de la carte propre au composant, à passer en token si un thème doit la régler). */
const OFFSCREEN_CARD = '50dvh';

/** En deçà, ce qui manque à la fenêtre visible n'est pas un clavier (il en couvre bien davantage). */
const KEYBOARD_MIN_PX = 100;

interface Drag {
  readonly pointerId: number;
  readonly startY: number;
  readonly height: number;
  readonly samples: LcSheetSample[];
  offset: number;
  frame: number;
}

/**
 * Bottom sheet (iOS style) on a native modal `<dialog>`: it rises from the bottom, stops under the top of the screen (the page stays visible, dimmed),
 * and can be pulled down by its handle or header. Above the phone width it is a centred card (no handle, no gesture). Header with title and close button (icon, or text before the title with `closeText`), scrolling body, optional footer projected with `lcSheetFooter`.
 *
 * Opening, closing and the spring back are Web Animations on the `<dialog>` itself (`lcAnimate`, `--lc-sheet-*` tokens); the backdrop follows the finger.
 *
 * `open` becomes false as soon as a closing is intended (close button, gesture, Escape, or the parent writing it); the sheet plays its exit, closes the
 * `<dialog>`, then emits `closed` (never if it is reopened during the exit). The parent unmounts the projected content on `closed` only. Closing never
 * applies anything: the parent applies, then writes `open = false`. A click on the backdrop closes it (card and phone alike), unless the press started inside the sheet (text selection, drag). Opening puts the focus on the panel itself, not on a button (no focus ring after a touch); Tab then reaches the first control.
 *
 * With `provideLcDialogDefaults({ placement: 'end', modal: false })`, from 768 px it is a non-modal side drawer instead of the card: no backdrop,
 * the page stays usable, no click-outside closing, one drawer at a time.
 *
 * Limit: a modal `<dialog>` lives in the top layer, so a CDK overlay opened from inside the sheet (calendar, list) can stay hidden below it.
 */
@Component({
  selector: 'lc-sheet',
  imports: [LcButtonComponent, LcIconComponent, LcFootQuestionComponent],
  template: `
    <dialog #dialog class="lc-sheet__dialog" data-lc-material="layer" [class.lc-sheet__dialog--full-height]="fullHeight()" [attr.aria-labelledby]="titleId" tabindex="-1" (cancel)="onCancel($event)" (keydown.escape)="onEscape($event)" (close)="onNativeClose()" (pointerdown)="downTarget = $event.target" (click)="onDialogClick($event)">
      <div class="lc-sheet__drag" (pointerdown)="onPointerDown($event)" (pointermove)="onPointerMove($event)" (pointerup)="onPointerUp($event)"
        (pointercancel)="onPointerCancel()" (lostpointercapture)="onPointerCancel()">
        <div class="lc-sheet__grip"><span class="lc-sheet__handle" aria-hidden="true"></span></div>
        <header class="lc-sheet__header" [class.lc-sheet__header--text]="!!closeText()">
          @if (closeText(); as text) {
            <button lcButton type="button" fillMode="flat" themeColor="neutral" class="lc-sheet__close" (click)="userClose()">{{ text }}</button>
          }
          @if (backLabel() && !closeText()) {
            <button lcButton type="button" fillMode="flat" themeColor="neutral" [iconOnly]="true" class="lc-sheet__back"
              [attr.aria-label]="backLabel()" (click)="goBack()"><lc-icon name="chevron-left" /></button>
          }
          <h2 class="lc-sheet__title" [id]="titleId">{{ title() }}</h2>
          @if (!closeText()) {
            <button lcButton type="button" fillMode="flat" themeColor="neutral" [iconOnly]="true" class="lc-sheet__close"
              [attr.aria-label]="closeLabel() ?? labels.close" (click)="userClose()"><lc-icon name="x" /></button>
          }
        </header>
      </div>
      <div #body class="lc-sheet__body" [attr.tabindex]="scrolls() ? 0 : null" [attr.role]="scrolls() ? 'region' : null" [attr.aria-labelledby]="scrolls() ? titleId : null"><div class="lc-sheet__content"><ng-content /></div></div>
      <footer class="lc-sheet__footer" [hidden]="!!question.current()"><ng-content select="[lcSheetFooter]" /></footer>
      @if (question.current(); as asked) {
        <lc-foot-question class="lc-sheet__footer" [question]="asked" (answer)="question.answer($event)" />
      }
    </dialog>
  `,
  styleUrl: './sheet.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'lc-sheet' },
})
export class LcSheetComponent {
  protected readonly labels = inject(LC_LABELS);
  private readonly injector = inject(Injector);
  private readonly overlayContainer = inject(OverlayContainer);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');
  private readonly defaults = inject(LC_DIALOG_DEFAULTS, { optional: true });
  private readonly slot = inject(LcDrawerSlot);
  /** Ouverte en tiroir non modal (ordinateur, réglage `provideLcDialogDefaults`), et à qui rendre le focus. */
  private drawer: { trigger: HTMLElement | null } | undefined;
  private asking: Promise<boolean> | undefined;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly surface = () => this.dismiss();
  protected readonly question = new LcFootQuestion(() => this.dialog().nativeElement, inject(Injector));
  private destroyed = false;
  private shownDialog?: HTMLDialogElement;
  /** Cible du dernier `pointerdown` dans le dialogue : un clic ne ferme que s'il a commencé sur le fond aussi. */
  protected downTarget: EventTarget | null = null;
  /** Le corps défile : il devient un arrêt de tabulation nommé (axe `scrollable-region-focusable`), sinon rien en plus. */
  protected readonly scrolls = signal(false);

  /** Open state (two-way). */
  readonly open = model(false);
  readonly title = input.required<string>();
  /** Accessible name of the close button (defaults to `labels.close`). */
  readonly closeLabel = input<string>();
  /** Text of the close button (iOS style, before the title, e.g. "Cancel"); replaces the close icon, whose name is then this text. */
  readonly closeText = input<string>();
  /** Phone sheet always as tall as its maximum height (a strip of the page stays visible); the centred card of wide screens keeps its content height. */
  readonly fullHeight = input(false, { transform: booleanAttribute });
  /**
   * Guard of an unsent entry, asked before every closing by the user (close button, Escape, backdrop, gesture) and before the replacement
   * by another drawer. `false` keeps the sheet (it springs back). Writing `open` from code does not ask it.
   */
  readonly canClose = input<() => boolean | Promise<boolean>>();
  /**
   * Accessible name of an optional back button before the title (two-level sheet: a list, then one item). Absent by default; not shown
   * together with `closeText`.
   */
  readonly backLabel = input<string>();
  /** The back button was used; the caller changes the content and the title. */
  readonly back = output<void>();
  /** Emitted once, at the end of the exit, after the `<dialog>` is closed. */
  readonly closed = output<void>();

  protected readonly titleId = lcUniqueId('sheet-title');
  /** Le `<dialog>` est ouvert (et pas encore fermé par `hide`). */
  private shown = false;
  /** Incrémenté à chaque ouverture et fermeture : une sortie dépassée par une réouverture ne ferme rien. */
  private token = 0;
  private drag: Drag | undefined;
  /** Animation de glissement en cours (ouverture, fermeture ou ressort) ; le tirage n'en a pas. */
  private slide: Animation | undefined;
  /** Hauteur couverte par le clavier à l'écran, en pixels. */
  private covered = 0;
  private readonly onViewport = (): void => this.fitKeyboard(true);

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.question.answer(undefined, false);
      if (this.drawer) this.slot.release(this.dialog().nativeElement);
      this.setShown(false);
    });
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const body = this.body().nativeElement;
      const observer = new ResizeObserver(() => this.scrolls.set(body.scrollHeight > body.clientHeight));
      observer.observe(body);
      // Le corps garde une hauteur fixe : seul le contenu interne change de taille quand du contenu est monté plus tard.
      observer.observe(body.firstElementChild ?? body);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    effect(() => {
      if (this.open()) untracked(() => this.show());
      else untracked(() => void this.hide());
    });
  }

  private show(): void {
    const token = ++this.token;
    // Une fois le contenu projeté rendu : le focus va au panneau (`tabindex="-1"`), jamais à un bouton, que WebKit entoure d'un anneau même au toucher.
    afterNextRender(() => {
      if (!this.open()) return;
      const dialog = this.dialog().nativeElement;
      const reopening = dialog.open; // réouverture pendant la sortie : repart de la position courante, le voile revient par sa transition
      // Ouverte depuis un dialogue ou un tiroir : carte modale par-dessus, le parent et sa saisie restent.
      const nested = lcInDialog(this.host.nativeElement) || lcInDialog(document.activeElement);
      const drawer = reopening
        ? !!this.drawer
        : !nested && isCard() && this.defaults?.modal === false && (this.defaults.placement === 'end' || this.defaults.placement === 'start');
      if (!drawer || reopening) return this.present(dialog, reopening);
      const trigger = document.activeElement === document.body ? null : (document.activeElement as HTMLElement | null);
      this.slot.request(
        () => {
          if (token !== this.token || this.destroyed || !this.open()) return;
          this.drawer = { trigger };
          dialog.setAttribute('data-lc-drawer', this.defaults!.placement!);
          dialog.style.setProperty('--lc-drawer-top', lcDrawerTop());
          this.present(dialog, false);
        },
        () => {
          this.open.set(false);
          this.closed.emit();
        },
      );
    }, { injector: this.injector });
  }

  private present(dialog: HTMLDialogElement, reopening: boolean): void {
    const from = reopening ? this.current(dialog) : undefined;
    this.endDrag(dialog);
    dialog.removeAttribute('data-closing');
    if (!reopening) {
      if (this.drawer) dialog.show();
      else {
        dialog.removeAttribute('data-lc-drawer');
        dialog.showModal?.();
      }
      dialog.focus(); // `showModal()` choisirait le premier bouton
    }
    if (this.drawer) this.slot.take({ dismiss: () => this.dismiss(), element: dialog, trigger: this.drawer.trigger });
    this.setShown(true);
    // Clavier replié pendant la sortie (ignoré alors) : à relire.
    if (reopening && !this.drawer) this.fitKeyboard(false);
    this.play(dialog, [from ?? this.hidden(dialog), this.rest()], 'enter');
    if (!reopening && !this.drawer) this.fadeInBackdrop(dialog);
  }

  /** Fermeture demandée par l'utilisateur : passe par `canClose`. Synchrone quand rien ne garde. */
  protected dismiss(): boolean | Promise<boolean> {
    if (this.asking) return this.asking;
    const ok = this.canClose()?.() ?? true;
    if (typeof ok === 'boolean') {
      if (ok) this.open.set(false);
      return ok;
    }
    // Une garde qui échoue vaut refus : la saisie reste, et la demande suivante repose la question.
    return (this.asking = ok
      .then((value) => {
        if (value) this.open.set(false);
        // Fermée par le code pendant la question : la feuille est partie, rien ne retient plus.
        return value || !this.open();
      }, () => false)
      .finally(() => (this.asking = undefined)));
  }

  /**
   * Asks a question in the foot of the sheet, in place of the projected footer, the content staying visible above. Resolves to the `value`
   * of the chosen action, or `undefined` when the user stays (close button, Escape, backdrop, gesture) or the sheet closes. Meant for
   * `canClose`; asking again while a question is shown returns the same answer. Focus goes to the question, then back.
   */
  ask<V extends string>(question: LcSheetQuestion<V>): Promise<V | undefined> {
    // `open` faux : la sortie animée est en cours, la question n'aurait plus personne pour répondre.
    return this.shown && this.open() ? this.question.ask(question) : Promise.resolve(undefined);
  }

  /** Retour : pendant une question, c'est « rester ». Le bouton parti avec le niveau, le focus reste dans la feuille. */
  protected goBack(): void {
    if (this.question.stay()) return;
    this.back.emit();
    afterNextRender(() => {
      if (document.activeElement === document.body) this.dialog().nativeElement.focus();
    }, { injector: this.injector });
  }

  /** Croix, Échap, voile, geste : pendant une question, c'est « rester ». */
  protected userClose(): boolean | Promise<boolean> {
    return this.question.stay() ? false : this.dismiss();
  }

  /**
   * Échap traitée à la touche : un `<dialog>` non modal n'a pas d'événement `cancel`, et Chromium ferme un dialogue modal au second Échap sans le demander.
   * Une surcouche ouverte depuis la feuille (calendrier, menu) garde la sienne.
   */
  protected onEscape(event: Event): void {
    const overlay = (event.target as Element).closest('.cdk-overlay-container');
    if (event.defaultPrevented || (overlay && this.dialog().nativeElement.contains(overlay)) || lcFilledSearch(event.target)) return;
    event.preventDefault();
    void this.userClose();
  }

  private async hide(): Promise<void> {
    this.question.answer(undefined);
    if (!this.shown) return;
    const token = ++this.token;
    const dialog = this.dialog().nativeElement;
    const from = this.current(dialog); // avant que l'écriture en ligne du tirage soit retirée : la sortie part de la position courante
    const dropped = dialog.style.getPropertyValue('translate');
    this.endDrag(dialog);
    // Mouvement réduit : tirée puis lâchée, elle s'efface là où le doigt l'a laissée.
    if (lcPrefersReducedMotion()) dialog.style.setProperty('translate', dropped);
    dialog.setAttribute('data-closing', '');
    await this.play(dialog, [from, this.hidden(dialog)], 'exit', 'forwards').finished.catch(() => undefined); // annulée par une réouverture : rejetée
    if (token !== this.token || this.destroyed) return; // rouverte pendant la sortie, ou détruite
    this.finish(dialog);
  }

  private setShown(shown: boolean): void {
    if (this.shown === shown) return;
    this.shown = shown;
    if (shown) this.slot.surfaces.add(this.surface);
    else this.slot.surfaces.delete(this.surface);
    // shortcut: un tiroir passé sous 768 px ne suit pas le clavier (ni écoute ni marge) ; à brancher si un écran large tactile étroit le demande.
    if (this.drawer) return; // ni page bloquée ni conteneur des surcouches déplacé : la page reste utilisable
    lockPage(shown);
    if (shown) this.shownDialog = this.dialog().nativeElement;
    if (this.shownDialog) placeOverlayContainer(this.overlayContainer.getContainerElement(), this.shownDialog, shown);
    this.watchKeyboard(shown);
  }

  private watchKeyboard(watch: boolean): void {
    const viewport = window.visualViewport;
    if (!viewport) return;
    for (const type of ['resize', 'scroll']) viewport[watch ? 'addEventListener' : 'removeEventListener'](type, this.onViewport);
    if (watch) return this.fitKeyboard(false); // ouverte clavier déjà sorti : posée d'emblée au-dessus
    this.covered = 0;
    this.shownDialog?.removeAttribute('data-lc-keyboard');
    this.shownDialog?.style.removeProperty('--_lc-sheet-keyboard');
    this.shownDialog?.style.removeProperty('--_lc-sheet-pan');
  }

  /**
   * Clavier à l'écran : sur iPhone `dvh` ne change pas, seul `visualViewport` dit ce qui est couvert (rien à faire quand le navigateur réduit
   * déjà la fenêtre : la différence est nulle). La marge place la feuille, un `translate` composé joue le chemin.
   */
  private fitKeyboard(move: boolean): void {
    const dialog = this.shownDialog;
    const viewport = window.visualViewport;
    if (!dialog || !viewport || dialog.hasAttribute('data-closing')) return;
    // Un zoom (pincement, ou Safari au focus d'un petit champ) réduit aussi la fenêtre visible : à l'échelle 1, la différence reste nulle.
    const none = isCard() || window.innerHeight - viewport.height * viewport.scale <= KEYBOARD_MIN_PX;
    const covered = none ? 0 : Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop));
    const changed = covered !== this.covered;
    const before = dialog.getBoundingClientRect().top;
    this.covered = covered;
    dialog.style.setProperty('--_lc-sheet-keyboard', `${covered}px`);
    dialog.style.setProperty('--_lc-sheet-pan', `${none ? 0 : Math.round(viewport.offsetTop)}px`);
    dialog.toggleAttribute('data-lc-keyboard', covered > 0);
    const moved = before - dialog.getBoundingClientRect().top;
    if (move && moved) {
      lcAnimate(dialog, [{ translate: `0 ${moved}px` }, { translate: '0 0' }], { duration: '--lc-sheet-enter-duration', easing: '--lc-sheet-enter-easing', composite: 'add' });
    }
    const field = document.activeElement;
    if (changed && covered && field && this.body().nativeElement.contains(field)) field.scrollIntoView?.({ block: 'nearest' });
  }

  private finish(dialog: HTMLDialogElement): void {
    this.setShown(false);
    dialog.removeAttribute('data-closing');
    const drawer = this.drawer;
    const focused = !!drawer && (document.activeElement === document.body || dialog.contains(document.activeElement));
    dialog.close?.();
    dialog.style.removeProperty('translate');
    if (drawer) {
      this.slot.release(dialog);
      this.drawer = undefined;
      if (focused) drawer.trigger?.focus();
    }
    this.slide?.cancel();
    this.closed.emit();
  }

  /** Échap : la fermeture native est remplacée par la sortie animée. */
  protected onCancel(event: Event): void {
    event.preventDefault();
    void this.userClose();
  }

  /** Fermeture que la feuille n'a pas voulue (`dialog.close()` d'ailleurs) : on s'aligne. */
  protected onNativeClose(): void {
    if (!this.shown) return;
    this.question.answer(undefined);
    this.setShown(false);
    if (this.drawer) this.slot.release(this.dialog().nativeElement);
    this.drawer = undefined;
    this.token++;
    this.open.set(false);
    this.closed.emit();
  }

  /** Clic sur le fond (la cible est le `<dialog>` lui-même) : ferme, carte ou téléphone, si l'appui a commencé sur le fond aussi. */
  protected onDialogClick(event: MouseEvent): void {
    const dialog = this.dialog().nativeElement;
    const pressed = this.downTarget;
    this.downTarget = null;
    if (event.target === dialog && pressed === dialog) void this.userClose();
  }

  // ---------- Geste ----------
  protected onPointerDown(event: PointerEvent): void {
    if (this.drag || !this.open() || !event.isPrimary || isCard() || (event.target as Element).closest('button')) return;
    const dialog = this.dialog().nativeElement;
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    const grabbed = this.currentY(dialog); // saisie pendant l'ouverture : le tirage part d'où est la feuille
    this.slide?.cancel();
    dialog.setAttribute('data-dragging', '');
    const drag: Drag = { pointerId: event.pointerId, startY: event.clientY - grabbed, height: dialog.offsetHeight, samples: [], offset: grabbed, frame: 0 };
    this.drag = drag;
    if (grabbed) this.paint(drag);
  }

  protected onPointerMove(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    drag.offset = event.clientY - drag.startY;
    drag.samples.push({ time: event.timeStamp, offset: drag.offset });
    while (drag.samples.length && event.timeStamp - drag.samples[0].time > SHEET_FLICK_WINDOW_MS) drag.samples.shift();
    drag.frame ||= requestAnimationFrame(() => {
      drag.frame = 0;
      this.paint(drag);
    });
  }

  protected onPointerUp(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dialog = this.dialog().nativeElement;
    cancelAnimationFrame(drag.frame);
    this.paint(drag);
    this.drag = undefined;
    dialog.removeAttribute('data-dragging');
    if (sheetShouldDismiss(drag.offset, drag.height, drag.samples, event.timeStamp)) {
      // Sans garde, `hide` part de la position affichée, puis retire l'écriture en ligne ; une réponse attendue ou un refus remet la feuille en place.
      if (this.userClose() !== true) this.release(dialog, sheetTranslation(drag.offset));
    } else {
      this.release(dialog, sheetTranslation(drag.offset));
    }
  }

  protected onPointerCancel(): void {
    const drag = this.drag;
    if (!drag) return;
    const dialog = this.dialog().nativeElement;
    this.release(dialog, this.endDrag(dialog));
  }

  private paint(drag: Drag): void {
    const y = sheetTranslation(drag.offset);
    const style = this.dialog().nativeElement.style;
    style.setProperty('translate', `0 ${y}px`);
    style.setProperty('--lc-sheet-progress', String(Math.min(1, Math.max(0, y / drag.height)))); // le voile suit le geste : 1 − distance / hauteur
  }

  /** Retour à sa place en ressort depuis `y` (sous mouvement réduit : immédiat). */
  private release(dialog: HTMLDialogElement, y: number): void {
    dialog.style.removeProperty('translate');
    dialog.style.removeProperty('--lc-sheet-progress');
    if (Math.abs(y) > 0.5) this.play(dialog, [{ translate: `0 ${y}px` }, this.rest()], 'spring');
  }

  /** Termine le tirage, retire l'écriture en ligne et rend le déplacement affiché. */
  private endDrag(dialog: HTMLDialogElement): number {
    const drag = this.drag;
    this.drag = undefined;
    if (drag) cancelAnimationFrame(drag.frame);
    dialog.removeAttribute('data-dragging');
    dialog.style.removeProperty('translate');
    dialog.style.removeProperty('--lc-sheet-progress');
    return drag ? sheetTranslation(drag.offset) : 0;
  }

  // ---------- Glissement (Web Animations sur le <dialog>) ----------
  private play(dialog: HTMLDialogElement, keyframes: Keyframe[], kind: 'enter' | 'exit' | 'spring', fill?: FillMode): Animation {
    this.slide?.cancel();
    const card = isCard();
    if (this.drawer) {
      const side = kind === 'enter' ? 'enter' : 'exit';
      return (this.slide = lcAnimate(dialog, keyframes, { duration: `--lc-drawer-${side}-duration`, easing: `--lc-drawer-${side}-easing`, fill }));
    }
    const duration: LcMotionToken = card ? `--lc-slide-${kind === 'spring' ? 'exit' : kind}-duration` : `--lc-sheet-${kind}-duration`;
    const easing: LcMotionToken = card ? '--lc-overlay-easing' : `--lc-sheet-${kind}-easing`;
    return (this.slide = lcAnimate(dialog, keyframes, { duration, easing, fill }));
  }

  /** Fondu du voile à l'ouverture, joué après le glissement (même ordre que le catalogue) ; la carte garde ceux du voile des fenêtres. */
  private fadeInBackdrop(dialog: HTMLDialogElement): void {
    const card = isCard();
    lcAnimate(dialog, [{ opacity: 0 }, { opacity: 1 }], {
      duration: card ? '--lc-overlay-enter-duration' : '--lc-sheet-backdrop-enter-duration',
      easing: card ? '--lc-overlay-easing' : '--lc-sheet-backdrop-enter-easing',
      pseudoElement: '::backdrop',
    });
  }

  /** Hors écran : la feuille de toute sa hauteur sous le bas (en px : la position se lit en px), la carte translatée et transparente. */
  private hidden(dialog: HTMLDialogElement): Keyframe {
    const fade = this.fades() ? { opacity: 0 } : {};
    if (this.drawer) return { translate: (dialog.getAttribute('data-lc-drawer') === 'end') === (getComputedStyle(dialog).direction !== 'rtl') ? '100% 0' : '-100% 0', ...fade };
    return { translate: isCard() ? `0 ${OFFSCREEN_CARD}` : `0 ${dialog.offsetHeight + this.covered}px`, ...fade };
  }

  private rest(): Keyframe {
    return this.fades() ? { translate: '0 0', opacity: 1 } : { translate: '0 0' };
  }

  /** La carte s'estompe en glissant ; sous mouvement réduit, tout s'estompe et rien ne glisse. */
  private fades(): boolean {
    return (isCard() && !this.drawer) || lcPrefersReducedMotion();
  }

  /** Position affichée à cet instant (animation en cours ou écriture en ligne comprises). */
  private current(dialog: HTMLDialogElement): Keyframe {
    const style = getComputedStyle(dialog);
    return this.fades() ? { translate: style.translate, opacity: style.opacity } : { translate: style.translate };
  }

  private currentY(dialog: HTMLDialogElement): number {
    const y = getComputedStyle(dialog).translate.split(' ')[1] ?? '';
    return (parseFloat(y) || 0) * (y.endsWith('%') ? dialog.offsetHeight / 100 : 1);
  }
}
