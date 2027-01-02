// Un vrai PDF.js lit de vrais petits PDF ; seul le dessin est remplacé (jsdom n'a pas de canevas). Les points dessinés se vérifient dans un navigateur, chez les applications.
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import * as engine from 'pdfjs-dist/legacy/build/pdf.mjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PROTECTED_PDF, fakePdf } from '../testing/pdf';
import { LcImageViewerRef, LcImageViewerService, LcPdfEngine, LcViewerImage } from './image-viewer.service';

const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
const saved = { showModal: proto['showModal'], close: proto['close'] };
const PAGE = 800;
const SCREEN = 900;
const assetsUrl = `file://${(globalThis as unknown as { process: { cwd(): string } }).process.cwd()}/node_modules/pdfjs-dist/legacy/build/`;
const load = vi.fn(async () => engine as unknown as LcPdfEngine);
const rendered: { page: number; width: number; annotationMode: number }[] = [];
const files: Record<string, string> = {
  '/trois.pdf': fakePdf(['Page une', 'Page deux', 'Page trois']),
  '/long.pdf': fakePdf(Array.from({ length: 12 }, (_, i) => `Feuille ${i + 1}`)),
  '/protege.pdf': atob(PROTECTED_PDF),
  '/abime.pdf': 'ceci n’est pas un PDF',
};
let ref: LcImageViewerRef | undefined;
let getDocument: ReturnType<typeof vi.fn>;

beforeEach(async () => {
  proto['showModal'] = function (this: HTMLElement) { this.setAttribute('open', ''); };
  proto['close'] = function (this: HTMLElement) { this.removeAttribute('open'); };
  rendered.length = 0;
  getDocument = vi.fn(engine.getDocument);
  load.mockClear().mockImplementation(async () => ({ GlobalWorkerOptions: engine.GlobalWorkerOptions, getDocument }) as unknown as LcPdfEngine);
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const file = files[String(url)];
    return new Response(file === undefined ? null : Uint8Array.from(file, (c) => c.charCodeAt(0)), { status: file === undefined ? 404 : 200 });
  });
  engine.GlobalWorkerOptions.workerSrc = `${assetsUrl}pdf.worker.min.mjs`;
  const sample = engine.getDocument({ data: Uint8Array.from(files['/trois.pdf'], (c) => c.charCodeAt(0)), verbosity: 0 });
  const pageProto = Object.getPrototypeOf(await (await sample.promise).getPage(1)) as { render(parameters: object): unknown };
  vi.spyOn(pageProto, 'render').mockImplementation(function (this: unknown, parameters) {
    const { canvas, annotationMode } = parameters as { canvas: HTMLCanvasElement; annotationMode: number };
    rendered.push({ page: (this as { pageNumber: number }).pageNumber, width: canvas.width, annotationMode });
    return { promise: Promise.resolve(), cancel: () => undefined };
  });
  // jsdom ne met rien en page : des pages de 800 px l'une sous l'autre, dans un écran de 900.
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(SCREEN);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(PAGE);
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) { return pages().indexOf(this) * PAGE; });
});
afterEach(() => {
  ref?.close();
  Object.assign(proto, saved);
  vi.restoreAllMocks();
});

const pdf = (name: string): LcViewerImage => ({ name, src: `/${name}`, downloadUrl: `/${name}`, mediaType: 'application/pdf' });
const image: LcViewerImage = { name: 'photo.png', src: 'data:image/png;base64,AAAA' };
const open = (list: readonly LcViewerImage[], index = 0) => (ref = TestBed.inject(LcImageViewerService).open(list, { index, pdf: { load, assetsUrl } }));
const stable = () => TestBed.inject(ApplicationRef).whenStable();
const pages = () => Array.from(document.querySelectorAll<HTMLElement>('.lc-image-viewer__page'));
const scroller = () => document.querySelector<HTMLElement>('lc-pdf-pages')!;
const drawn = () => pages().flatMap((page, i) => (page.querySelector('canvas') ? [i + 1] : []));
const bar = () => document.querySelector('header')!.textContent!;
const key = (name: string) => { document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); return stable(); };
const scrollTo = (top: number) => { scroller().scrollTop = top; scroller().dispatchEvent(new Event('scroll')); return stable(); };

describe('un PDF', () => {
  it('montre ses pages l’une sous l’autre, chacune nommée et lisible au lecteur d’écran', async () => {
    open([pdf('trois.pdf')]);
    expect(scroller().textContent).toContain('Chargement');
    await vi.waitFor(() => expect(drawn()).toEqual([1, 2, 3]));
    expect(pages().map((page) => page.getAttribute('aria-label'))).toEqual(['Page 1 sur 3', 'Page 2 sur 3', 'Page 3 sur 3']);
    await vi.waitFor(() => expect(pages()[2].textContent).toContain('Page trois'));
    expect(scroller().querySelector('[role="status"]')).toBeNull();
    expect(bar()).toContain('Page 1 sur 3');
    expect(document.querySelector('.lc-image-viewer__nav')).toBeNull();
  });

  it('ne dessine que les pages à l’écran et leurs voisines, et libère les autres', async () => {
    open([pdf('long.pdf')]);
    await vi.waitFor(() => expect(drawn()).toEqual([1, 2, 3]));
    const first = pages()[0].querySelector('canvas')!;
    await scrollTo(6 * PAGE);
    await vi.waitFor(() => expect(drawn()).toEqual([6, 7, 8, 9]));
    expect([first.isConnected, first.width, first.height]).toEqual([false, 0, 0]);
    expect(bar()).toContain('Page 7 sur 12');
  });

  it('n’a rien d’actif : ni XFA, ni WebAssembly, ni lien, ni champ ; les annotations sont seulement dessinées', async () => {
    open([pdf('trois.pdf')]);
    await vi.waitFor(() => expect(drawn()).toEqual([1, 2, 3]));
    expect(getDocument).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ enableXfa: false, useWasm: false, data: expect.any(Uint8Array) }));
    expect(rendered.every(({ annotationMode }) => annotationMode === engine.AnnotationMode.ENABLE)).toBe(true);
    expect(scroller().querySelectorAll('a, input, button, iframe, script, [style*="url("]')).toHaveLength(0);
    // Le fichier, et les polices de PDF.js servies par l'application ; rien de ce que le PDF nomme.
    expect(vi.mocked(fetch).mock.calls.map(([url]) => String(url)).filter((url) => !url.startsWith(assetsUrl))).toEqual(['/trois.pdf']);
  });

  it('se redessine plus net une fois agrandi par un double appui, qui le rend entier la seconde fois', async () => {
    open([pdf('trois.pdf')]);
    await vi.waitFor(() => expect(drawn()).toEqual([1, 2, 3]));
    const zoom = () => Number(document.querySelector<HTMLElement>('.lc-image-viewer__pages')!.style.getPropertyValue('--_zoom'));
    const twice = async () => {
      for (const type of ['pointerdown', 'pointerup', 'pointerdown', 'pointerup']) pages()[0].querySelector('canvas')!.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: 100, clientY: 100, buttons: 1 }));
      await stable();
    };
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => 400 * zoom());
    await twice();
    expect(zoom()).toBe(2.5);
    await vi.waitFor(() => expect(rendered.at(-1)!.width).toBe(1000));
    await twice();
    expect(zoom()).toBe(1);
  });

  it('défile au clavier depuis la croix', async () => {
    open([pdf('long.pdf')]);
    await vi.waitFor(() => expect(drawn()).toEqual([1, 2, 3]));
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(12 * PAGE);
    await key('PageDown');
    expect(scroller().scrollTop).toBe(SCREEN * 0.9);
  });

  it.each([
    ['abime.pdf', 'Le document ne peut pas être affiché.'],
    ['absent.pdf', 'Le document ne peut pas être affiché.'],
    ['protege.pdf', 'Ce document est protégé par un mot de passe et ne peut pas être affiché.'],
  ])('%s : une phrase, et « Télécharger » reste', async (name, sentence) => {
    open([pdf(name)]);
    await vi.waitFor(() => expect(scroller().querySelector('[role="status"]')!.textContent).toBe(sentence));
    expect(pages()).toHaveLength(0);
    expect(document.querySelector('a[download]')!.getAttribute('href')).toBe(`/${name}`);
  });

  it('fermé pendant le chargement, il arrête tout sans erreur', async () => {
    let arrive!: () => void;
    load.mockImplementation(() => new Promise((resolve) => (arrive = () => resolve({ GlobalWorkerOptions: engine.GlobalWorkerOptions, getDocument } as unknown as LcPdfEngine))));
    const opened = open([pdf('trois.pdf')]);
    await vi.waitFor(() => expect(load).toHaveBeenCalled());
    const { signal } = vi.mocked(fetch).mock.calls[0][1]!;
    opened.close();
    await opened.closed;
    expect(signal!.aborted).toBe(true);
    arrive();
    await new Promise((done) => setTimeout(done));
    expect(getDocument).not.toHaveBeenCalled();
    expect(document.querySelector('dialog')).toBeNull();
  });

  it('fermé une fois ouvert, il arrête PDF.js', async () => {
    const opened = open([pdf('trois.pdf')]);
    await vi.waitFor(() => expect(drawn()).toEqual([1, 2, 3]));
    const destroy = vi.spyOn(getDocument.mock.results[0].value, 'destroy');
    opened.close();
    expect(destroy).toHaveBeenCalledOnce();
  });
});

describe('images et PDF d’une même liste', () => {
  it('se suivent ; PDF.js ne se charge qu’au premier PDF affiché', async () => {
    const opened = open([image, pdf('trois.pdf'), image]);
    await stable();
    expect(load).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    await key('ArrowRight');
    expect(opened.index()).toBe(1);
    await vi.waitFor(() => expect(drawn()).toEqual([1, 2, 3]));
    expect(bar()).toContain('Page 1 sur 3');
    expect(document.querySelector('.lc-image-viewer__nav')!.textContent).toContain('2 sur 3');
    await key('ArrowRight');
    expect(opened.index()).toBe(2);
    expect(scroller()).toBeNull();
    expect(bar()).not.toContain('Page');
    await key('ArrowLeft');
    await vi.waitFor(() => expect(drawn()).toEqual([1, 2, 3]));
  });

  it('un clic à côté des pages ferme, un clic sur une page non', async () => {
    const opened = open([pdf('trois.pdf')]);
    let closed = false;
    void opened.closed.then(() => (closed = true));
    await vi.waitFor(() => expect(drawn()).toEqual([1, 2, 3]));
    const click = async (on: Element) => {
      for (const type of ['pointerdown', 'pointerup']) on.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: 5, clientY: 5 }));
      on.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await new Promise((done) => setTimeout(done));
    };
    await click(pages()[0].querySelector('canvas')!);
    expect(closed).toBe(false);
    await click(scroller());
    expect(closed).toBe(true);
  });
});
