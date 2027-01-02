import { ApplicationRef, EnvironmentInjector, Injectable, Signal, createComponent, inject, isDevMode, signal } from '@angular/core';
import { LcImageViewerComponent } from './image-viewer.component';

export interface LcViewerImage {
  /** `blob:`, `data:image/` or same origin; anything else is never requested and shows the failure message. */
  readonly src: string;
  /** Shown, and the alternative text. */
  readonly name: string;
  /** File to save; without it there is no "Download" button. The browser ignores `download` towards another origin. */
  readonly downloadUrl?: string;
}

export interface LcImageViewerRef {
  /** Resolved once the viewer is closed, whatever closed it. */
  readonly closed: Promise<void>;
  /** Position of the image shown. */
  readonly index: Signal<number>;
  close(): void;
}

/**
 * Image viewer on a native modal `<dialog>`, over the darkened page: name, "Download", close; previous and next (buttons, arrow keys, native swipe).
 * Pinch or double tap enlarges the image, which then follows the finger.
 * Closed by the cross, Escape, a navigation or a click beside the image. Opening a second time replaces the first viewer.
 *
 * @example viewer.open([{ src: '/files/plan.png', name: 'plan.png', downloadUrl: '/files/plan.png' }], { index: 0 })
 */
@Injectable({ providedIn: 'root' })
export class LcImageViewerService {
  private readonly environment = inject(EnvironmentInjector);
  private current: LcImageViewerRef | undefined;

  open(images: readonly LcViewerImage[], options: { readonly index?: number } = {}): LcImageViewerRef {
    if (!images.length) {
      if (isDevMode()) console.warn('[LcImageViewerService] Liste d’images vide : rien n’est ouvert.');
      return { closed: Promise.resolve(), index: signal(0).asReadonly(), close: () => undefined };
    }
    this.current?.close();
    const host = createComponent(LcImageViewerComponent, { environmentInjector: this.environment });
    const app = this.environment.get(ApplicationRef);
    let done!: () => void;
    const closed = new Promise<void>((resolve) => (done = resolve));
    let open = true;
    const close = (): void => {
      if (!open) return;
      open = false;
      if (this.current === ref) this.current = undefined;
      host.instance.dispose();
      host.location.nativeElement.remove();
      host.destroy();
      done();
    };
    const ref: LcImageViewerRef = { closed, index: host.instance.index.asReadonly(), close };
    document.body.append(host.location.nativeElement);
    app.attachView(host.hostView);
    host.instance.show(images, options.index ?? 0, close);
    this.current = ref;
    return ref;
  }
}
