import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fixedExample } from '@lc/storybook';
import { LcButtonComponent, LcThumbnailComponent } from '@lionelcointot/ui-angular';
import { LcDialogComponent, LcDialogService, LcImageViewerService, LcSheetComponent, type LcPdfEngine, type LcViewerImage } from '@lionelcointot/ui-angular/overlay';
import { fakePdf } from '../testing/pdf';

const blob = (pdf: string): string => URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));

// Images fictives embarquées (SVG en data URI) : aucune dépendance réseau dans Storybook.
const picture = (width: number, height: number, fill: string): string =>
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="${fill}"/><circle cx="${width / 2}" cy="${height / 2}" r="${Math.min(width, height) / 4}" fill="#888888"/></svg>`);

const PICTURES: readonly LcViewerImage[] = [
  { name: 'neige.svg', src: picture(800, 600, '#ffffff') },
  { name: 'nuit.svg', src: picture(800, 600, '#000000') },
  { name: 'panorama.svg', src: picture(2400, 400, '#2a78d6') },
  { name: 'colonne.svg', src: picture(400, 2400, '#1baf7a') },
  { name: 'abimee.png', src: 'data:image/png;base64,AAAA' },
];

/** Demo: thumbnails that open the viewer on their image. */
@Component({
  selector: 'lc-viewer-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LcThumbnailComponent],
  template: `
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--lc-thumbnail-min-size),1fr));gap:var(--lc-sys-space-tight);max-inline-size:calc(var(--lc-sys-space-8) * 20)">
      @for (image of images; track image.name; let i = $index) {
        <lc-thumbnail [name]="image.name" [src]="image.src" showName openable (open)="show(i)" />
      }
    </div>`,
})
class ViewerDemoComponent {
  private readonly viewer = inject(LcImageViewerService);
  readonly download = input(true);
  protected readonly images = PICTURES;

  protected show(index: number): void {
    this.viewer.open(this.download() ? this.images.map((image) => ({ ...image, downloadUrl: image.src })) : this.images, { index });
  }
}

/** Code shown under `Pdf`. */
const PDF_CODE = `import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcImageViewerService, type LcPdfEngine } from '@lionelcointot/ui-angular/overlay';

@Component({
  selector: 'app-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LcButtonComponent],
  template: \`<button lcButton type="button" (click)="show()">devis.pdf</button>\`,
})
export class ExampleComponent {
  private readonly viewer = inject(LcImageViewerService);

  protected show(): void {
    this.viewer.open([{ name: 'devis.pdf', src: '/files/devis.pdf', mediaType: 'application/pdf', downloadUrl: '/files/devis.pdf' }], {
      // The application serves the worker, fonts and decoders of PDF.js from this folder.
      pdf: { load: () => import('pdfjs-dist/legacy/build/pdf.mjs') as Promise<LcPdfEngine>, assetsUrl: '/pdfjs/' },
    });
  }
}`;

/** Demo: an image, a PDF and a broken PDF in the same list. */
@Component({
  selector: 'lc-viewer-pdf-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LcButtonComponent],
  template: `
    <div style="display:flex;gap:var(--lc-sys-space-tight);flex-wrap:wrap">
      @for (file of files; track file.name; let i = $index) {
        <button lcButton type="button" fillMode="outline" (click)="show(i)">{{ file.name }}</button>
      }
    </div>`,
})
class ViewerPdfDemoComponent {
  private readonly viewer = inject(LcImageViewerService);
  protected readonly files: readonly LcViewerImage[] = [
    PICTURES[0],
    { name: 'devis.pdf', src: blob(fakePdf(['Page une', 'Page deux', 'Page trois'])), mediaType: 'application/pdf' },
    { name: 'illisible.pdf', src: blob('abc'), mediaType: 'application/pdf' },
  ];

  protected show(index: number): void {
    this.viewer.open(this.files.map((file) => ({ ...file, downloadUrl: file.src })), {
      index,
      pdf: { load: () => import('pdfjs-dist/legacy/build/pdf.mjs') as Promise<LcPdfEngine>, assetsUrl: 'pdfjs/' },
    });
  }
}

/** Content of the dialog of the "FromOverlays" demo. */
@Component({
  selector: 'lc-viewer-dialog-demo',
  imports: [LcDialogComponent, ViewerDemoComponent],
  template: `<lc-dialog title="Photos"><lc-viewer-demo /></lc-dialog>`,
})
class ViewerDialogComponent {}

/** Demo: the viewer opened above a dialog and above a sheet. */
@Component({
  selector: 'lc-viewer-overlays-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LcButtonComponent, LcSheetComponent, ViewerDemoComponent],
  template: `
    <div style="display:flex;gap:var(--lc-sys-space-tight);flex-wrap:wrap">
      <button lcButton type="button" (click)="dialog()">Ouvrir le dialogue</button>
      <button lcButton type="button" fillMode="outline" (click)="sheet.set(true)">Ouvrir la feuille</button>
    </div>
    <lc-sheet [(open)]="sheet" title="Photos"><div style="padding:var(--lc-sys-space-default)"><lc-viewer-demo /></div></lc-sheet>`,
})
class ViewerOverlaysDemoComponent {
  private readonly dialogs = inject(LcDialogService);
  protected readonly sheet = signal(false);

  protected dialog(): void {
    this.dialogs.open(ViewerDialogComponent);
  }
}

type Args = { download: boolean };

/**
 * Image viewer over the darkened page, opened by `LcImageViewerService.open(images, { index })`: name, "Download" when there is a `downloadUrl`,
 * close; previous and next with buttons, arrow keys or swipe; pinch or double tap to enlarge, then drag. The cross, Escape, a navigation or a click beside the image close it; focus goes back to the thumbnail.
 *
 * Import: `import { LcImageViewerService } from '@lionelcointot/ui-angular/overlay';`
 */
const meta: Meta<Args> = {
  id: 'overlay-image-viewer',
  title: 'Overlays/Image viewer',
  decorators: [moduleMetadata({ imports: [ViewerDemoComponent, ViewerOverlaysDemoComponent, ViewerPdfDemoComponent] })],
  args: { download: true },
  argTypes: { download: { control: 'boolean', description: 'Gives each image a `downloadUrl`.' } },
};
export default meta;
type Story = StoryObj<Args>;

/** Five pictures: light, dark, very wide, very tall and a broken one. */
export const Playground: Story = {
  parameters: { controlsCheck: { stateDependent: ['download'] } },
  render: (args) => ({ props: args, template: `<lc-viewer-demo [download]="download" />` }),
};

/** An image, a PDF of three pages and a broken one, in the same list. PDF.js is given by the application and loaded with the first PDF shown. */
export const Pdf: Story = {
  parameters: { ...fixedExample, docs: { source: { code: PDF_CODE } } },
  render: () => ({ template: `<lc-viewer-pdf-demo />` }),
};

/** Opened from a dialog and from a sheet: Escape closes the viewer only. */
export const FromOverlays: Story = {
  parameters: fixedExample,
  render: () => ({ template: `<lc-viewer-overlays-demo />` }),
};
