import { CdkTrapFocus } from '@angular/cdk/a11y';
import { OverlayContainer } from '@angular/cdk/overlay';
import { Location } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, ElementRef, ViewEncapsulation, computed, inject, signal, viewChild } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { LC_LABELS, LcIconComponent, isSafePreviewUrl, lcAnimate, lcPrefersReducedMotion, lcStripUnsafeChars } from '@lionelcointot/ui-angular';
import { lockPage, placeOverlayContainer } from '../modal-surface';
import { LcTooltipDirective } from '../tooltip/tooltip.directive';
import type { LcViewerImage } from './image-viewer.service';

/** Déplacement au-delà duquel un appui n'est plus un clic (px). */
const CLICK_SLOP_PX = 10;
const HIDDEN = 'data-lc-viewer-hidden';

/** Interne : créé par `LcImageViewerService`. */
@Component({
  selector: 'lc-image-viewer',
  imports: [CdkTrapFocus, LcIconComponent, LcTooltipDirective],
  template: `
    <dialog #dialog cdkTrapFocus class="lc-image-viewer__dialog" [attr.aria-label]="current()?.name" (keydown)="onKeydown($event)" (cancel)="onCancel($event)" (close)="requestClose()"
      (pointerdown)="onPointerDown($event)" (pointerup)="onPointerUp($event)" (click)="onClick($event)" data-lc-outside>
      <header class="lc-image-viewer__bar" data-lc-outside>
        <span class="lc-image-viewer__name"><span class="lc-image-viewer__text">{{ current()?.name }}</span></span>
        @if (current()?.downloadUrl; as url) {
          <a class="lc-image-viewer__control" [href]="url" [attr.download]="current()?.name" target="_blank" rel="noopener noreferrer"
            [attr.aria-label]="labels.imageViewerDownload" [lcTooltip]="labels.imageViewerDownload" lcTooltipPosition="below"><lc-icon name="download" /></a>
        }
        <button #closeButton type="button" class="lc-image-viewer__control" [attr.aria-label]="labels.close" [lcTooltip]="labels.close" lcTooltipPosition="below"
          (click)="requestClose()"><lc-icon name="x" /></button>
      </header>
      <div #track class="lc-image-viewer__track" role="group" [attr.aria-label]="current()?.name" [attr.tabindex]="slides().length > 1 ? 0 : null" data-lc-outside [style.touch-action]="touchAction()" (scroll)="onScroll()" (wheel)="target = null" (touchstart)="target = null">
        @for (slide of slides(); track $index; let i = $index) {
          <div class="lc-image-viewer__slide" [attr.inert]="i === index() ? null : ''" data-lc-outside>
            @if (near(i)) {
              @if (!slide.src || state().get(i) === 'failed') {
                <p class="lc-image-viewer__status" role="status">{{ slide.name }} : {{ labels.imageViewerFailed }}</p>
              } @else {
                @if (state().get(i) !== 'loaded') {
                  <p class="lc-image-viewer__status" role="status">{{ labels.loading }}</p>
                }
                <img class="lc-image-viewer__image" [src]="slide.src" [alt]="slide.name" draggable="false" (load)="settle(i, 'loaded')" (error)="settle(i, 'failed')" />
              }
            }
          </div>
        }
      </div>
      @if (slides().length > 1) {
        <div class="lc-image-viewer__nav" data-lc-outside>
          <button type="button" class="lc-image-viewer__control lc-image-viewer__previous" [attr.aria-label]="labels.imageViewerPrevious" [lcTooltip]="labels.imageViewerPrevious"
            [attr.aria-disabled]="index() === 0 ? 'true' : null" (click)="go(index() - 1)"><lc-icon name="chevron-left" /></button>
          <span class="lc-image-viewer__position">{{ labels.imageViewerPosition(index() + 1, slides().length) }}</span>
          <button type="button" class="lc-image-viewer__control lc-image-viewer__next" [attr.aria-label]="labels.imageViewerNext" [lcTooltip]="labels.imageViewerNext"
            [attr.aria-disabled]="index() === slides().length - 1 ? 'true' : null" (click)="go(index() + 1)"><lc-icon name="chevron-right" /></button>
        </div>
      }
      <p class="lc-image-viewer__live" aria-live="polite">{{ announcement() }}</p>
    </dialog>
  `,
  styleUrl: './image-viewer.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'lc-image-viewer' },
})
export class LcImageViewerComponent {
  protected readonly labels = inject(LC_LABELS);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly overlayContainer = inject(OverlayContainer);
  private readonly location = inject(Location);
  private readonly router = inject(Router, { optional: true });
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');
  private readonly closeButton = viewChild.required<ElementRef<HTMLElement>>('closeButton');

  readonly index = signal(0);
  protected readonly slides = signal<readonly LcViewerImage[]>([]);
  protected readonly current = computed(() => this.slides()[this.index()]);
  protected readonly state = signal<ReadonlyMap<number, 'loaded' | 'failed'>>(new Map());
  protected readonly announcement = signal('');
  private readonly zoomed = signal(false);
  private readonly rtl = signal(false);
  /**
   * Au bout de la bande, le geste vers l'extérieur n'est pas pris : il reviendrait en arrière dans le navigateur, qu'`overscroll-behavior` ne retient pas partout.
   * Page zoomée au pincement, tout reste permis pour se déplacer ; valeur inconnue (Safari, Firefox) : ignorée, reste `auto`.
   */
  protected readonly touchAction = computed(() => {
    const first = this.index() === 0;
    const last = this.index() === this.slides().length - 1;
    if (this.zoomed() || (!first && !last)) return null;
    if (first && last) return 'pan-y pinch-zoom';
    return `pan-y ${first !== this.rtl() ? 'pan-right' : 'pan-left'} pinch-zoom`;
  });
  /** Image visée par un défilement provoqué : d'ici là, la position ne dit pas le rang (pas de `scrollend`, ADR 0009). */
  protected target: number | null = null;
  protected requestClose = (): void => undefined;
  private width = 0;
  private press: { x: number; y: number; outside: boolean } | undefined;
  private releasedOutside = false;
  private previousFocus: HTMLElement | null = null;
  private behind: HTMLElement[] = [];
  private cleanup: (() => void)[] = [];

  constructor() {
    // Détruite sans passer par `close` (injecteur ou application détruits) : la page est rendue quand même ; sans effet après `close`.
    inject(DestroyRef).onDestroy(() => this.requestClose());
  }

  show(images: readonly LcViewerImage[], index: number, close: () => void): void {
    this.requestClose = close;
    this.previousFocus = document.activeElement as HTMLElement | null;
    this.slides.set(images.map((image) => ({ src: isSafePreviewUrl(image.src) ? image.src : '', name: lcStripUnsafeChars(image.name), downloadUrl: image.downloadUrl })));
    this.index.set(Math.min(Math.max(Math.trunc(index) || 0, 0), images.length - 1));
    this.changes.detectChanges();
    const dialog = this.dialog().nativeElement;
    this.rtl.set(getComputedStyle(dialog).direction === 'rtl');
    const viewport = window.visualViewport;
    if (viewport) {
      const zoom = (): void => this.zoomed.set(viewport.scale > 1.01);
      zoom();
      viewport.addEventListener('resize', zoom);
      this.cleanup.push(() => viewport.removeEventListener('resize', zoom));
    }
    dialog.showModal?.();
    lockPage(true);
    // Les surcouches déjà ouvertes (dialogue appelant, menu) restent cachées derrière ; les nouvelles (info-bulles) se posent dans la visionneuse.
    const container = this.overlayContainer.getContainerElement();
    this.behind = Array.from(container.children) as HTMLElement[];
    this.behind.forEach((element) => element.setAttribute(HIDDEN, ''));
    placeOverlayContainer(container, dialog, true);
    this.closeButton().nativeElement.focus();
    this.place(true);
    const scale = getComputedStyle(dialog).getPropertyValue('--lc-image-viewer-enter-scale').trim() || '1';
    lcAnimate(dialog, [{ opacity: 0, scale }, { opacity: 1, scale: '1' }], { duration: '--lc-overlay-enter-duration', easing: '--lc-overlay-easing' });
    const track = this.track().nativeElement;
    if (typeof ResizeObserver !== 'undefined') {
      const resize = new ResizeObserver(() => track.clientWidth !== this.width && this.place(true));
      resize.observe(track);
      this.cleanup.push(() => resize.disconnect());
    }
    const location = this.location.subscribe(() => this.requestClose());
    const navigation = this.router?.events.subscribe((event) => event instanceof NavigationStart && this.requestClose());
    this.cleanup.push(() => location.unsubscribe(), () => navigation?.unsubscribe());
  }

  /** Ferme le `<dialog>` et rend la page, les surcouches et le focus ; appelé une fois par le service, avant le retrait de l'hôte. */
  dispose(): void {
    this.cleanup.forEach((run) => run());
    const dialog = this.dialog().nativeElement;
    placeOverlayContainer(this.overlayContainer.getContainerElement(), dialog, false);
    dialog.close?.();
    lockPage(false);
    for (const element of this.behind) {
      element.removeAttribute(HIDDEN);
      // Un `popover` déplacé se ferme : il est rouvert (CDK).
      if (element.isConnected && element.hasAttribute('popover')) {
        try {
          element.showPopover();
        } catch {
          // Déjà ouvert.
        }
      }
    }
    if (this.previousFocus?.isConnected) this.previousFocus.focus({ preventScroll: true });
  }

  protected near(i: number): boolean {
    return Math.abs(i - this.index()) <= 1;
  }

  protected settle(i: number, result: 'loaded' | 'failed'): void {
    this.state.update((state) => new Map(state).set(i, result));
  }

  protected go(i: number): void {
    if (i < 0 || i >= this.slides().length) return;
    this.select(i);
    this.target = i;
    this.place(lcPrefersReducedMotion());
  }

  protected onScroll(): void {
    const track = this.track().nativeElement;
    // Largeur changée (rotation) : la position n'est pas fiable avant le replacement.
    if (!this.width || track.clientWidth !== this.width) return;
    const position = Math.abs(track.scrollLeft) / this.width;
    if (this.target !== null) {
      if (Math.abs(position - this.target) * this.width < 1) this.target = null;
      return;
    }
    this.select(Math.min(Math.max(Math.round(position), 0), this.slides().length - 1));
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const rtl = getComputedStyle(this.track().nativeElement).direction === 'rtl';
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step && event.key !== 'Escape') return;
    // Rien ne remonte : un dialogue CDK ouvert dessous écoute les touches sur le `body`.
    event.preventDefault();
    event.stopPropagation();
    if (step) this.go(this.index() + (rtl ? -step : step));
    else this.requestClose();
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.requestClose();
  }

  protected onPointerDown(event: PointerEvent): void {
    this.target = null;
    this.press = { x: event.clientX, y: event.clientY, outside: this.outside(event.target) };
    this.releasedOutside = false;
  }

  protected onPointerUp(event: PointerEvent): void {
    const press = this.press;
    this.releasedOutside = !!press && this.outside(event.target) && Math.hypot(event.clientX - press.x, event.clientY - press.y) < CLICK_SLOP_PX;
  }

  /** À côté de l'image : appui et relâchement hors de l'image et des commandes, sans déplacement. */
  protected onClick(event: Event): void {
    const close = this.press?.outside && this.releasedOutside && this.outside(event.target);
    this.press = undefined;
    if (close) this.requestClose();
  }

  private outside(target: EventTarget | null): boolean {
    return target instanceof Element && target.hasAttribute('data-lc-outside');
  }

  private select(i: number): void {
    if (i === this.index()) return;
    // Le lien « Télécharger » va disparaître : le focus qu'il porte irait au `body`.
    if (!this.slides()[i].downloadUrl && document.activeElement?.hasAttribute('download')) this.closeButton().nativeElement.focus();
    this.index.set(i);
    this.announcement.set(`${this.current().name}, ${this.labels.imageViewerPosition(i + 1, this.slides().length)}`);
  }

  private place(instant: boolean): void {
    const track = this.track().nativeElement;
    this.width = track.clientWidth;
    if (instant) this.target = null;
    const sign = getComputedStyle(track).direction === 'rtl' ? -1 : 1;
    track.scrollTo?.({ left: sign * this.index() * this.width, behavior: instant ? 'instant' : 'smooth' });
  }
}
