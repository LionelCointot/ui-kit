import { CdkTrapFocus } from '@angular/cdk/a11y';
import { OverlayContainer } from '@angular/cdk/overlay';
import { Location } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, ElementRef, ViewEncapsulation, computed, inject, signal, viewChild } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { LC_LABELS, LcIconComponent, isSafePreviewUrl, lcAnimate, lcPrefersReducedMotion, lcStripUnsafeChars } from '@lionelcointot/ui-angular';
import { lockPage, placeOverlayContainer } from '../modal-surface';
import { LcTooltipDirective } from '../tooltip/tooltip.directive';
import type { LcViewerImage } from './image-viewer.service';
import { LcPdfPagesComponent, type LcPdfSettings } from './pdf-pages.component';

/** Déplacement au-delà duquel un appui n'est plus un clic (px). */
const CLICK_SLOP_PX = 10;
/** Deux appuis plus éloignés que cela n'en font pas un double (ms, px). */
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_PX = 30;
/** Agrandissement d'un double appui, et le plus grand des deux doigts. */
const DOUBLE_TAP_SCALE = 2.5;
const MAX_SCALE = 5;
/** Deux doigts collés : leur écart ne dit plus rien (px). */
const CLOSEST_PX = 40;
const HIDDEN = 'data-lc-viewer-hidden';

interface Point {
  readonly x: number;
  readonly y: number;
}
/** Agrandissement de l'image affichée, et décalage de son centre (px). */
interface Zoom extends Point {
  readonly scale: number;
}
const WHOLE: Zoom = { scale: 1, x: 0, y: 0 };
const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);

/** Interne : créé par `LcImageViewerService`. */
@Component({
  selector: 'lc-image-viewer',
  imports: [CdkTrapFocus, LcIconComponent, LcPdfPagesComponent, LcTooltipDirective],
  template: `
    <dialog #dialog cdkTrapFocus class="lc-image-viewer__dialog" [attr.aria-label]="current()?.name" (keydown)="onKeydown($event)" (cancel)="onCancel($event)" (close)="requestClose()"
      (pointerdown)="onPointerDown($event)" (pointermove)="onPointerMove($event)" (pointerup)="onPointerUp($event)" (click)="onClick($event)" data-lc-outside>
      <header class="lc-image-viewer__bar" data-lc-outside>
        <span class="lc-image-viewer__name"><span class="lc-image-viewer__text">{{ current()?.name }}</span></span>
        @if (document()?.position(); as position) {
          <span class="lc-image-viewer__position">{{ position }}</span>
        }
        @if (current()?.downloadUrl; as url) {
          <a class="lc-image-viewer__control" [href]="url" [attr.download]="current()?.name" target="_blank" rel="noopener noreferrer" (click)="save($event, url)"
            [attr.aria-label]="labels.imageViewerDownload" [lcTooltip]="labels.imageViewerDownload" lcTooltipPosition="below"><lc-icon name="download" /></a>
        }
        <button #closeButton type="button" class="lc-image-viewer__control" [attr.aria-label]="labels.close" [lcTooltip]="labels.close" lcTooltipPosition="below"
          (click)="leave()"><lc-icon name="x" /></button>
      </header>
      <div #track class="lc-image-viewer__track" role="group" [attr.aria-label]="current()?.name" [attr.tabindex]="slides().length > 1 ? 0 : null" data-lc-outside [style.touch-action]="touchAction()" (scroll)="onScroll()" (wheel)="target = null"
        (touchstart)="onTouch($event)" (touchmove)="onTouch($event)" (touchend)="onTouch($event)" (touchcancel)="onTouch($event)">
        @for (slide of slides(); track $index; let i = $index) {
          <div class="lc-image-viewer__slide" [class.lc-image-viewer__slide--zoomed]="i === index() && zoom().scale > 1" [attr.inert]="i === index() ? null : ''" data-lc-outside>
            @if (isPdf(slide)) {
              <!-- Le seul affiché : ses voisins ne chargent rien. -->
              @if (i === index()) {
                <lc-pdf-pages [src]="slide.src" [name]="slide.name" [pdf]="pdf" [scale]="zoom().scale" [style.touch-action]="pageZoomed() ? 'auto' : null" />
              }
            } @else if (near(i)) {
              @if (!slide.src || state().get(i) === 'failed') {
                <p class="lc-image-viewer__status" role="status">{{ labels.imageViewerFailed }}</p>
              } @else {
                @if (state().get(i) !== 'loaded') {
                  <p class="lc-image-viewer__status" role="status">{{ labels.loading }}</p>
                }
                <img class="lc-image-viewer__image" [src]="slide.src" [alt]="slide.name" draggable="false" [style.transform]="i === index() ? transform() : null" (load)="settle(i, 'loaded')" (error)="settle(i, 'failed')" />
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
  /** Le PDF affiché ; une image n'en a pas. */
  protected readonly document = viewChild(LcPdfPagesComponent);
  protected pdf: LcPdfSettings | undefined;

  readonly index = signal(0);
  protected readonly slides = signal<readonly LcViewerImage[]>([]);
  protected readonly current = computed(() => this.slides()[this.index()]);
  protected readonly state = signal<ReadonlyMap<number, 'loaded' | 'failed'>>(new Map());
  protected readonly announcement = signal('');
  protected readonly zoom = signal(WHOLE);
  protected readonly transform = computed(() => {
    const { scale, x, y } = this.zoom();
    return scale > 1 ? `translate(${x}px, ${y}px) scale(${scale})` : null;
  });
  /** La page était agrandie avant d'ouvrir (Safari le fait au focus d'un petit champ) : ses gestes lui restent, pour en revenir. */
  protected readonly pageZoomed = signal(false);
  private readonly rtl = signal(false);
  /**
   * Au bout de la bande, le geste vers l'extérieur n'est pas pris : il reviendrait en arrière dans le navigateur, qu'`overscroll-behavior` ne retient pas partout.
   * Valeur inconnue (Safari, Firefox) : ignorée, reste celle de la feuille de style.
   */
  protected readonly touchAction = computed(() => {
    const first = this.index() === 0;
    const last = this.index() === this.slides().length - 1;
    if (this.pageZoomed()) return 'auto';
    if (!first && !last) return null;
    if (first && last) return 'pan-y';
    return `pan-y ${first !== this.rtl() ? 'pan-right' : 'pan-left'}`;
  });
  /** Image visée par un défilement provoqué : d'ici là, la position ne dit pas le rang (pas de `scrollend`, ADR 0009). */
  protected target: number | null = null;
  protected requestClose = (): void => undefined;
  private width = 0;
  private press: (Point & { readonly outside: boolean }) | undefined;
  private releasedOutside = false;
  /** Dernier point du doigt qui déplace l'image, ou du milieu des deux. */
  private last: Point = WHOLE;
  /** Écart des deux doigts (px) ; nul hors d'un pincement. */
  private spread = 0;
  private tap: (Point & { readonly time: number }) | undefined;
  private leaving = false;
  private previousFocus: HTMLElement | null = null;
  private behind: HTMLElement[] = [];
  private cleanup: (() => void)[] = [];

  constructor() {
    // Détruite sans passer par `close` (injecteur ou application détruits) : la page est rendue quand même ; sans effet après `close`.
    inject(DestroyRef).onDestroy(() => this.requestClose());
  }

  show(images: readonly LcViewerImage[], index: number, close: () => void, pdf?: LcPdfSettings): void {
    this.requestClose = close;
    this.pdf = pdf;
    this.previousFocus = document.activeElement as HTMLElement | null;
    this.slides.set(images.map((image) => ({ src: isSafePreviewUrl(image.src) ? image.src : '', name: lcStripUnsafeChars(image.name), downloadUrl: image.downloadUrl, mediaType: image.mediaType })));
    this.index.set(Math.min(Math.max(Math.trunc(index) || 0, 0), images.length - 1));
    this.changes.detectChanges();
    const dialog = this.dialog().nativeElement;
    this.rtl.set(getComputedStyle(dialog).direction === 'rtl');
    const viewport = window.visualViewport;
    if (viewport) {
      const zoom = (): void => this.pageZoomed.set(viewport.scale > 1.01);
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
    const enter = { duration: '--lc-overlay-enter-duration', easing: '--lc-overlay-easing' } as const;
    lcAnimate(dialog, [{ opacity: 0, scale }, { opacity: 1, scale: '1' }], enter);
    lcAnimate(dialog, [{ opacity: 0 }, { opacity: 1 }], { ...enter, pseudoElement: '::backdrop' });
    const track = this.track().nativeElement;
    if (typeof ResizeObserver !== 'undefined') {
      const resize = new ResizeObserver(() => {
        if (track.clientWidth === this.width) return;
        this.zoom.set(WHOLE);
        this.place(true);
      });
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

  /** Fermeture demandée par la personne : le fondu de sortie des fenêtres, puis la page est rendue. Une navigation ferme sans attendre. */
  protected async leave(): Promise<void> {
    if (this.leaving) return;
    this.leaving = true;
    const dialog = this.dialog().nativeElement;
    const exit = { duration: '--lc-overlay-exit-duration', easing: '--lc-overlay-easing', fill: 'forwards' } as const;
    lcAnimate(dialog, [{ opacity: 1 }, { opacity: 0 }], { ...exit, pseudoElement: '::backdrop' });
    await lcAnimate(dialog, [{ opacity: 1 }, { opacity: 0 }], exit).finished.catch(() => undefined);
    this.requestClose();
  }

  /**
   * « Télécharger ». Dans l'application installée sur iPhone, un téléchargement ouvre un écran sans retour (WebKit 290847) : la feuille de partage du système
   * enregistre à sa place. `standalone` n'existe que sur iOS. Partout ailleurs, le lien agit seul.
   */
  protected async save(event: Event, url: string): Promise<void> {
    const { name, mediaType } = this.current();
    const installed = (navigator as Navigator & { readonly standalone?: boolean }).standalone;
    if (!installed || !navigator.canShare?.({ files: [new File([], name, { type: mediaType ?? 'image/png' })] })) return;
    event.preventDefault();
    try {
      const response = await fetch(url);
      if (!response.ok) return;
      const file = await response.blob();
      await navigator.share({ files: [new File([file], name, { type: file.type })] });
    } catch {
      // Feuille refermée, ou fichier devenu indisponible : rien n'est enregistré, comme un téléchargement refusé.
    }
  }

  protected isPdf(file: LcViewerImage): boolean {
    return file.mediaType === 'application/pdf';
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
    if (this.document()?.scrollByKey(event)) event.preventDefault();
    if (!step && event.key !== 'Escape') return;
    // Rien ne remonte : un dialogue CDK ouvert dessous écoute les touches sur le `body`.
    event.preventDefault();
    event.stopPropagation();
    if (step) this.go(this.index() + (rtl ? -step : step));
    else void this.leave();
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    void this.leave();
  }

  protected onPointerDown(event: PointerEvent): void {
    this.target = null;
    this.press = { x: event.clientX, y: event.clientY, outside: this.outside(event.target) };
    this.last = this.press;
    this.releasedOutside = false;
  }

  /** Image agrandie : elle suit le doigt, ou la souris appuyée. Les pages d'un PDF défilent seules sous le doigt. */
  protected onPointerMove(event: PointerEvent): void {
    if (!this.press || !event.buttons || this.zoom().scale === 1 || (this.document() && event.pointerType !== 'mouse')) return;
    this.follow({ x: event.clientX, y: event.clientY }, 1);
  }

  protected onPointerUp(event: PointerEvent): void {
    const press = this.press;
    const still = !!press && Math.hypot(event.clientX - press.x, event.clientY - press.y) < CLICK_SLOP_PX;
    this.releasedOutside = still && this.outside(event.target);
    const before = this.tap;
    this.tap = undefined;
    if (!still || !(event.target instanceof Element) || (event.target !== this.image() && !event.target.closest('.lc-image-viewer__page'))) return;
    const tap = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    if (before && tap.time - before.time < DOUBLE_TAP_MS && Math.hypot(tap.x - before.x, tap.y - before.y) < DOUBLE_TAP_PX) this.toggleZoom(tap);
    else this.tap = tap;
  }

  /**
   * Deux doigts sur l'image : elle s'agrandit sous eux, à la place de la page. Événements `touch` : eux seuls laissent retenir l'agrandissement de la page,
   * et le navigateur annule les `pointer` dès qu'un doigt fait défiler.
   */
  protected onTouch(event: TouchEvent): void {
    this.target = null;
    // Un doigt posé ou levé : les deux qui restent ne sont plus les mêmes.
    if (event.type !== 'touchmove') this.spread = 0;
    if (event.touches.length !== 2 || this.pageZoomed()) return;
    if (event.cancelable) event.preventDefault();
    const [a, b] = [event.touches[0], event.touches[1]];
    const at = { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 };
    const spread = Math.max(CLOSEST_PX, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
    if (this.spread) this.follow(at, spread / this.spread);
    this.spread = spread;
    this.last = at;
    // Ni un clic à côté de l'image, ni la moitié d'un double appui.
    this.press = this.tap = undefined;
    this.releasedOutside = false;
  }

  private toggleZoom(at: Point): void {
    const image = this.image();
    const pages = this.document()?.content().nativeElement;
    const before = pages?.getBoundingClientRect();
    const from = this.transform() ?? 'none';
    this.last = at;
    this.follow(at, this.zoom().scale > 1 ? 0 : DOUBLE_TAP_SCALE);
    const timing = { duration: '--lc-overlay-enter-duration', easing: '--lc-overlay-easing' } as const;
    if (image) lcAnimate(image, [{ transform: from }, { transform: this.transform() ?? 'none' }], timing);
    if (!pages || !before) return;
    const after = pages.getBoundingClientRect();
    const back = `translate(${before.left - after.left}px, ${before.top - after.top}px) scale(${before.width / after.width})`;
    lcAnimate(pages, [{ transformOrigin: '0 0', transform: back }, { transformOrigin: '0 0', transform: 'none' }], timing);
  }

  /** Agrandit de `by` et déplace : le point de l'image qui était sous `last` vient sous `at`, sans découvrir le fond tant que l'image le couvre. */
  private follow(at: Point, by: number): void {
    const { scale: before, x, y } = this.zoom();
    const scale = clamp(before * by, 1, MAX_SCALE);
    const document = this.document();
    if (document) {
      document.hold(scale, this.last, at);
      this.zoom.set(scale === 1 ? WHOLE : { scale, x: 0, y: 0 });
      this.last = at;
      return;
    }
    const image = this.image();
    if (!image) return;
    const box = this.track().nativeElement.getBoundingClientRect();
    const along = (offset: number, from: number, to: number, middle: number, size: number, room: number): number => {
      const reach = Math.max(0, (size * scale - room) / 2);
      return clamp(to - middle - ((from - middle - offset) * scale) / before, -reach, reach);
    };
    this.zoom.set(
      scale === 1
        ? WHOLE
        : {
            scale,
            x: along(x, this.last.x, at.x, box.left + box.width / 2, image.offsetWidth, box.width),
            y: along(y, this.last.y, at.y, box.top + box.height / 2, image.offsetHeight, box.height),
          },
    );
    this.last = at;
  }

  private image(): HTMLElement | null {
    return this.track().nativeElement.querySelector('.lc-image-viewer__slide:not([inert]) > img');
  }

  /** À côté de l'image : appui et relâchement hors de l'image et des commandes, sans déplacement. */
  protected onClick(event: Event): void {
    const close = this.press?.outside && this.releasedOutside && this.outside(event.target);
    this.press = undefined;
    if (close) void this.leave();
  }

  private outside(target: EventTarget | null): boolean {
    return target instanceof Element && target.hasAttribute('data-lc-outside');
  }

  private select(i: number): void {
    if (i === this.index()) return;
    // Le lien « Télécharger » va disparaître : le focus qu'il porte irait au `body`.
    if (!this.slides()[i].downloadUrl && document.activeElement?.hasAttribute('download')) this.closeButton().nativeElement.focus();
    this.index.set(i);
    this.zoom.set(WHOLE);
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
