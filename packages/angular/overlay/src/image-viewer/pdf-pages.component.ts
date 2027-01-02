import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, InjectionToken, ViewEncapsulation, afterNextRender, computed, effect, inject, input, signal, untracked, viewChild, viewChildren } from '@angular/core';
import { LC_LABELS } from '@lionelcointot/ui-angular';

/** The part of `pdfjs-dist` the viewer uses (its `legacy` build: Safari is not a target of the other one). */
export interface LcPdfEngine {
  readonly GlobalWorkerOptions: { workerSrc: string };
  getDocument(parameters: object): { readonly promise: Promise<PdfDocument>; destroy(): Promise<void> };
}

/** How the application gives PDF.js to the viewer: nothing is downloaded before a PDF is shown. */
export interface LcPdfSettings {
  /** `() => import('pdfjs-dist/legacy/build/pdf.mjs')`. */
  readonly load: () => Promise<LcPdfEngine>;
  /**
   * Same origin folder, with its trailing slash, of the files PDF.js fetches by itself: `legacy/build/pdf.worker.min.mjs`, and the contents of `standard_fonts/`
   * and `wasm/*_nowasm_fallback.js`. Put the version in its name: the worker must be the one of `load`.
   */
  readonly assetsUrl: string;
}

interface PdfViewport {
  readonly width: number;
  readonly height: number;
}
interface PdfPage {
  getViewport(parameters: { scale: number }): PdfViewport;
  render(parameters: object): { readonly promise: Promise<void>; cancel(): void };
  getTextContent(): Promise<{ readonly items: readonly object[] }>;
  cleanup(): unknown;
}
interface PdfDocument {
  readonly numPages: number;
  getPage(number: number): Promise<PdfPage>;
}

export interface LcPdfLabels {
  readonly page: (page: number, total: number) => string;
  readonly failed: string;
  readonly protected: string;
  readonly pageFailed: string;
}
export const LC_PDF_LABELS_FR: LcPdfLabels = {
  page: (page, total) => `Page ${page} sur ${total}`,
  failed: 'Le document ne peut pas être affiché.',
  protected: 'Ce document est protégé par un mot de passe et ne peut pas être affiché.',
  pageFailed: 'Cette page ne peut pas être affichée.',
};
export const LC_PDF_LABELS_EN: LcPdfLabels = {
  page: (page, total) => `Page ${page} of ${total}`,
  failed: 'The document cannot be displayed.',
  protected: 'This document is password protected and cannot be displayed.',
  pageFailed: 'This page cannot be displayed.',
};
/** Apart from `LC_LABELS`, which every application carries in its first page. */
export const LC_PDF_LABELS = new InjectionToken<LcPdfLabels>('LC_PDF_LABELS', { providedIn: 'root', factory: () => LC_PDF_LABELS_FR });

/** Points d'une page dessinée : à l'écran (A4 agrandie 2,5 fois sur un écran à 3 points par pixel), et juste à côté. Safari sur iPhone vide les canevas au-delà de 16,7 millions. */
const MAX_POINTS = 12_500_000;
const MAX_POINTS_BESIDE = 4_200_000;
/** Plus long côté d'un canevas. */
const MAX_SIDE = 16_384;
/** Une image de plus de points n'est pas décodée : un A3 numérisé à 600 points par pouce en fait 70 millions. */
const MAX_IMAGE_POINTS = 2 ** 27;
/** Un fichier peut annoncer un nombre de pages sans rapport avec son contenu. */
const MAX_PAGES = 2000;
/** L'agrandissement se redessine une fois les doigts posés (ms). */
const REDRAW_MS = 150;
const ANNOTATIONS_DRAWN = 1;

/** Une page dessinée, ou en train de l'être. */
interface Drawing {
  /** Points en largeur. */
  readonly points: number;
  page?: PdfPage;
  task?: { cancel(): void };
}

/** Un canevas retiré garde sa mémoire dans Safari tant qu'il a une taille. */
const discard = (canvas: HTMLCanvasElement): void => {
  canvas.width = canvas.height = 0;
  canvas.remove();
};

/**
 * Interne : les pages d'un PDF, l'une sous l'autre, dans `LcImageViewerComponent`. Seules celles à l'écran et leurs voisines sont dessinées.
 * Le PDF est hostile : ses pages sont des images et du texte. Ni son JavaScript, ni ses formulaires, ni ses liens n'ont de quoi agir ici (ni bac à sable, ni couche
 * d'annotations), et aucune de ses adresses n'est demandée.
 */
@Component({
  selector: 'lc-pdf-pages',
  template: `
    @if (status(); as text) {
      <p class="lc-image-viewer__status" role="status">{{ text }}</p>
    }
    <div #content class="lc-image-viewer__pages" data-lc-outside [style.--_zoom]="scale()">
      @for (ratio of ratios(); track $index; let i = $index) {
        <div #page class="lc-image-viewer__page" role="group" [attr.aria-label]="labels.page(i + 1, ratios().length)" [style.aspect-ratio]="ratio">
          @if (failed().has(i)) {
            <p class="lc-image-viewer__status">{{ labels.pageFailed }}</p>
          }
          <p class="lc-visually-hidden">{{ texts().get(i) }}</p>
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'lc-image-viewer__document', role: 'group', tabindex: '0', 'data-lc-outside': '', '[attr.aria-label]': 'name()', '(scroll)': 'update()' },
})
export class LcPdfPagesComponent {
  private readonly common = inject(LC_LABELS);
  protected readonly labels = inject(LC_PDF_LABELS);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly content = viewChild.required<ElementRef<HTMLElement>>('content');
  private readonly pages = viewChildren<ElementRef<HTMLElement>>('page');

  /** Déjà vérifiée par la visionneuse ; vide : refusée. */
  readonly src = input.required<string>();
  readonly name = input.required<string>();
  readonly pdf = input<LcPdfSettings>();
  readonly scale = input(1);

  protected readonly status = signal(this.common.loading);
  /** Largeur sur hauteur de chaque page : celle de la première, jusqu'à ce que la page soit lue. */
  protected readonly ratios = signal<readonly number[]>([]);
  protected readonly texts = signal<ReadonlyMap<number, string>>(new Map());
  protected readonly failed = signal<ReadonlySet<number>>(new Set());
  private readonly page = signal(0);
  /** « Page 2 sur 5 » ; vide pour une seule page. */
  readonly position = computed(() => (this.ratios().length > 1 ? this.labels.page(this.page() + 1, this.ratios().length) : ''));

  private readonly closed = new AbortController();
  private document: PdfDocument | undefined;
  private readonly drawn = new Map<number, Drawing>();
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    afterNextRender(() => void this.load());
    effect(() => {
      this.scale();
      untracked(() => this.redraw());
    });
    effect(() => {
      if (this.pages().length) untracked(() => this.update());
    });
    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => this.redraw());
    resize?.observe(this.host);
    inject(DestroyRef).onDestroy(() => {
      this.closed.abort();
      clearTimeout(this.timer);
      resize?.disconnect();
      for (const i of [...this.drawn.keys()]) this.release(i);
    });
  }

  /** Agrandit, et garde sous `to` le point du document qui était sous `from`. */
  hold(scale: number, from: { readonly x: number; readonly y: number }, to: { readonly x: number; readonly y: number }): void {
    const content = this.content().nativeElement;
    const before = content.getBoundingClientRect();
    content.style.setProperty('--_zoom', String(scale));
    const after = content.getBoundingClientRect();
    this.host.scrollLeft += after.left + ((from.x - before.left) / (before.width || 1)) * after.width - to.x;
    this.host.scrollTop += after.top + ((from.y - before.top) / (before.height || 1)) * after.height - to.y;
  }

  /** Les touches de défilement, quand le focus est resté sur une commande ; faux : pas une de ces touches, ou le navigateur s'en charge. */
  scrollByKey(event: KeyboardEvent): boolean {
    const steps: Record<string, number> = { ArrowDown: 0.1, ArrowUp: -0.1, PageDown: 0.9, PageUp: -0.9, Home: -Infinity, End: Infinity };
    const step = steps[event.key];
    if (!step || this.host.contains(event.target as Node)) return false;
    const { clientHeight, scrollHeight } = this.host;
    this.host.scrollTop += Math.min(Math.max(step * (clientHeight || 1), -scrollHeight), scrollHeight);
    return true;
  }

  private async load(): Promise<void> {
    const { signal } = this.closed;
    try {
      const pdf = this.pdf();
      if (!pdf || !this.src()) throw new Error('PDF not available');
      const [engine, data] = await Promise.all([pdf.load(), this.read(signal)]);
      if (signal.aborted) return;
      const assets = new URL(pdf.assetsUrl, document.baseURI).href;
      engine.GlobalWorkerOptions.workerSrc = `${assets}pdf.worker.min.mjs`;
      const loading = engine.getDocument({
        data,
        standardFontDataUrl: assets,
        wasmUrl: assets,
        useWorkerFetch: true,
        // Une politique de contenu sans `wasm-unsafe-eval` refuse WebAssembly : les mêmes décodeurs, en JavaScript.
        useWasm: false,
        enableXfa: false,
        maxImageSize: MAX_IMAGE_POINTS,
        verbosity: 0,
      });
      signal.addEventListener('abort', () => void loading.destroy());
      const opened = await loading.promise;
      if (opened.numPages > MAX_PAGES) throw new Error('Too many pages');
      const first = (await opened.getPage(1)).getViewport({ scale: 1 });
      if (signal.aborted) return;
      this.document = opened;
      this.status.set('');
      this.ratios.set(Array.from({ length: opened.numPages }, () => first.width / first.height));
    } catch (error) {
      if (!signal.aborted) this.status.set((error as Error)?.name === 'PasswordException' ? this.labels.protected : this.labels.failed);
    }
  }

  private async read(signal: AbortSignal): Promise<Uint8Array> {
    const response = await fetch(this.src(), { signal });
    if (!response.ok) throw new Error(`PDF: ${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
  }

  private redraw(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.update(), REDRAW_MS);
  }

  /** Dessine les pages à l'écran et leurs voisines, libère les autres, et dit laquelle est au milieu. */
  protected update(): void {
    const pages = this.pages();
    if (!this.document || !pages.length) return;
    const top = this.host.scrollTop;
    const height = this.host.clientHeight;
    let first = pages.length - 1;
    let last = 0;
    let middle = 0;
    pages.forEach(({ nativeElement: page }, i) => {
      if (page.offsetTop + page.offsetHeight > top) first = Math.min(first, i);
      if (page.offsetTop < top + height) last = i;
      if (page.offsetTop <= top + height / 2) middle = i;
    });
    this.page.set(middle);
    for (const i of [...this.drawn.keys()]) if (i < first - 1 || i > last + 1) this.release(i);
    for (let i = Math.max(0, first - 1); i <= Math.min(last + 1, pages.length - 1); i += 1) {
      void this.draw(i, pages[i].nativeElement, i >= first && i <= last ? MAX_POINTS : MAX_POINTS_BESIDE);
    }
  }

  private async draw(i: number, element: HTMLElement, most: number): Promise<void> {
    const wanted = element.clientWidth * (window.devicePixelRatio || 1);
    const fit = (ratio: number): number => Math.max(1, Math.min(wanted, Math.sqrt(most * ratio), MAX_SIDE, MAX_SIDE * ratio));
    const points = fit(this.ratios()[i]);
    const before = this.drawn.get(i);
    if (before && Math.abs(before.points - points) < 1) return;
    before?.task?.cancel();
    const drawing: Drawing = { points };
    this.drawn.set(i, drawing);
    const current = (): boolean => this.drawn.get(i) === drawing;
    const canvas = document.createElement('canvas');
    try {
      const page = await this.document!.getPage(i + 1);
      if (!current()) return;
      drawing.page = page;
      const size = page.getViewport({ scale: 1 });
      const ratio = size.width / size.height;
      if (Math.abs(ratio - this.ratios()[i]) > 0.001) this.ratios.update((ratios) => ratios.map((other, j) => (j === i ? ratio : other)));
      const viewport = page.getViewport({ scale: fit(ratio) / size.width });
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const task = page.render({ canvas, viewport, annotationMode: ANNOTATIONS_DRAWN });
      drawing.task = task;
      await task.promise;
      if (!current()) return discard(canvas);
      // L'ancien dessin reste à l'écran jusqu'ici : pas d'éclair blanc.
      element.querySelectorAll('canvas').forEach(discard);
      element.prepend(canvas);
      if (this.texts().has(i)) return;
      const { items } = await page.getTextContent();
      const text = items.map((item) => ('str' in item ? `${item.str}${'hasEOL' in item && item.hasEOL ? '\n' : ''}` : '')).join('');
      if (!this.closed.signal.aborted) this.texts.update((texts) => new Map(texts).set(i, text));
    } catch {
      if (!canvas.isConnected) discard(canvas);
      if (current() && !canvas.isConnected) this.failed.update((failed) => new Set(failed).add(i));
    }
  }

  private release(i: number): void {
    const drawing = this.drawn.get(i);
    this.drawn.delete(i);
    drawing?.task?.cancel();
    drawing?.page?.cleanup();
    this.pages()[i]?.nativeElement.querySelectorAll('canvas').forEach(discard);
  }
}
