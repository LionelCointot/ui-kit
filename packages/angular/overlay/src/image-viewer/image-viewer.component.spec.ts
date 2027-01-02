import { ApplicationRef, EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LcImageViewerService } from './image-viewer.service';

const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
const saved = { showModal: proto['showModal'], close: proto['close'] };
beforeEach(() => {
  proto['showModal'] = function (this: HTMLElement) { this.setAttribute('open', ''); };
  proto['close'] = function (this: HTMLElement) { this.removeAttribute('open'); };
});
afterEach(() => Object.assign(proto, saved));

const src = 'data:image/png;base64,AAAA';

it('« Télécharger » qui disparaît rend son focus à la croix', async () => {
  const ref = TestBed.inject(LcImageViewerService).open([{ name: 'a.png', src, downloadUrl: '/a.png' }, { name: 'b.png', src }]);
  const dialog = document.querySelector('dialog')!;
  dialog.querySelector<HTMLElement>('a[download]')!.focus();
  dialog.querySelector<HTMLElement>('.lc-image-viewer__next')!.click();
  await TestBed.inject(ApplicationRef).whenStable();
  expect(ref.index()).toBe(1);
  expect(dialog.querySelector('a[download]')).toBeNull();
  expect(document.activeElement?.getAttribute('aria-label')).toBe('Fermer');
  ref.close();
});

it('détruite sans `close`, elle rend la page et résout `closed`', async () => {
  const locked = () => document.documentElement.hasAttribute('data-lc-sheet-lock');
  const injector = createEnvironmentInjector([LcImageViewerService], TestBed.inject(EnvironmentInjector));
  const ref = injector.get(LcImageViewerService).open([{ name: 'a.png', src }]);
  expect(locked()).toBe(true);
  const app = TestBed.inject(ApplicationRef) as unknown as { _views?: { destroy(): void }[] };
  app._views!.at(-1)!.destroy();
  await ref.closed;
  expect(document.querySelector('dialog')).toBeNull();
  expect(locked()).toBe(false);
});

const picture = () => document.querySelector<HTMLElement>('.lc-image-viewer__slide:not([inert]) img')!;
const slide = () => document.querySelector<HTMLElement>('.lc-image-viewer__slide:not([inert])')!;
const stable = () => TestBed.inject(ApplicationRef).whenStable();
const point = (target: Element, type: string, x: number, y: number) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: type === 'pointerup' ? 0 : 1, pointerType: 'touch' }));
/** Un appui, du point `from` au point `to`, puis le clic que le navigateur envoie. */
const press = (from: { on: Element; x: number; y: number }, to = from) => {
  point(from.on, 'pointerdown', from.x, from.y);
  if (to !== from) point(to.on, 'pointermove', to.x, to.y);
  point(to.on, 'pointerup', to.x, to.y);
  to.on.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
};
const fingers = (type: string, ...at: [number, number][]) => {
  const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches: at.map(([clientX, clientY]) => ({ clientX, clientY })) });
  picture().dispatchEvent(event);
  return event;
};
/** jsdom ne met rien en page : la bande fait 400 × 600, l'image entière 400 × 300. */
const layOut = () => {
  const box = { left: 0, top: 0, width: 400, height: 600, right: 400, bottom: 600, x: 0, y: 0 } as DOMRect;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(box);
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(300);
};
const scaleOf = () => Number(/scale\(([\d.]+)\)/.exec(picture().style.transform)?.[1] ?? 1);
const two = [{ name: 'a.png', src, downloadUrl: '/a.png' }, { name: 'b.png', src, downloadUrl: '/b.png' }];
const openTwo = async () => {
  layOut();
  const ref = TestBed.inject(LcImageViewerService).open(two);
  let closed = false;
  void ref.closed.then(() => (closed = true));
  await stable();
  return { ref, isClosed: async () => { await new Promise((done) => setTimeout(done)); return closed; } };
};
afterEach(() => vi.restoreAllMocks());

describe('fermer', () => {
  const openers: HTMLElement[] = [];
  const opened = async () => {
    const opener = document.body.appendChild(document.createElement('button'));
    openers.push(opener);
    opener.focus();
    return { ...(await openTwo()), opener };
  };
  afterEach(() => openers.splice(0).forEach((opener) => opener.remove()));

  it.each([
    ['un clic en dehors de l’image', () => press({ on: slide(), x: 20, y: 20 })],
    ['la croix', () => document.querySelector<HTMLElement>('[aria-label="Fermer"]')!.click()],
    ['Échap', () => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))],
  ])('%s ferme et rend le focus à la vignette', async (_, close) => {
    const { isClosed, opener } = await opened();
    expect(document.activeElement).not.toBe(opener);
    close();
    expect(await isClosed()).toBe(true);
    expect(document.activeElement).toBe(opener);
  });

  it('un clic sur l’image, un glisser ou un zoom qui finit en dehors ne ferme pas', async () => {
    const { ref, isClosed } = await openTwo();
    press({ on: picture(), x: 200, y: 300 });
    press({ on: picture(), x: 200, y: 300 }, { on: slide(), x: 20, y: 20 });
    press({ on: slide(), x: 20, y: 20 }, { on: slide(), x: 60, y: 80 });
    point(slide(), 'pointerdown', 20, 20);
    fingers('touchstart', [20, 20], [200, 300]);
    fingers('touchend', [200, 300]);
    point(slide(), 'pointerup', 20, 20);
    slide().click();
    expect(await isClosed()).toBe(false);
    ref.close();
  });
});

describe('agrandir', () => {
  it('deux doigts qui s’écartent agrandissent l’image, pas la page ; rapprochés, ils la rendent entière', async () => {
    const { ref } = await openTwo();
    expect(fingers('touchstart', [150, 300], [250, 300]).defaultPrevented).toBe(true);
    expect(fingers('touchmove', [100, 300], [300, 300]).defaultPrevented).toBe(true);
    await stable();
    expect(scaleOf()).toBeCloseTo(2);
    fingers('touchmove', [180, 300], [220, 300]);
    await stable();
    expect(picture().style.transform).toBe('');
    ref.close();
  });

  it('un double appui agrandit, l’image se déplace au doigt sans quitter l’écran, un second double appui la rend entière', async () => {
    const { ref } = await openTwo();
    const twice = () => { for (let i = 0; i < 2; i += 1) press({ on: picture(), x: 200, y: 300 }); };
    twice();
    await stable();
    expect(scaleOf()).toBeGreaterThan(1);
    press({ on: picture(), x: 200, y: 300 }, { on: picture(), x: 260, y: 300 });
    await stable();
    expect(picture().style.transform).toContain('translate(60px, 0px)');
    press({ on: picture(), x: 0, y: 300 }, { on: picture(), x: 9000, y: 300 });
    await stable();
    const most = (400 * scaleOf() - 400) / 2;
    expect(picture().style.transform).toContain(`translate(${most}px, 0px)`);
    twice();
    await stable();
    expect(picture().style.transform).toBe('');
    ref.close();
  });

  it('changer d’image la rend entière', async () => {
    const { ref } = await openTwo();
    fingers('touchstart', [150, 300], [250, 300]);
    fingers('touchmove', [100, 300], [300, 300]);
    await stable();
    expect(scaleOf()).toBeCloseTo(2);
    document.querySelector('dialog')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await stable();
    expect(ref.index()).toBe(1);
    expect(Array.from(document.querySelectorAll('img')).map((image) => image.style.transform)).toEqual(['', '']);
    ref.close();
  });
});

describe('« Télécharger »', () => {
  const link = () => document.querySelector<HTMLAnchorElement>('a[download]')!;
  const tap = () => { const event = new MouseEvent('click', { bubbles: true, cancelable: true }); link().dispatchEvent(event); return event; };
  const share = vi.fn();
  const set = (values: Record<string, unknown>) => { for (const [key, value] of Object.entries(values)) Object.defineProperty(navigator, key, { value, configurable: true }); };
  afterEach(() => { for (const key of ['standalone', 'canShare', 'share']) delete (navigator as unknown as Record<string, unknown>)[key]; });

  it('reste un lien partout ailleurs que dans l’application installée sur iPhone', async () => {
    const { ref } = await openTwo();
    set({ canShare: () => true, share });
    expect(tap().defaultPrevented).toBe(false);
    set({ standalone: true, canShare: () => false });
    expect(tap().defaultPrevented).toBe(false);
    expect(share).not.toHaveBeenCalled();
    ref.close();
  });

  it('passe par la feuille de partage dans l’application installée sur iPhone', async () => {
    const { ref } = await openTwo();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, blob: async () => new Blob(['x'], { type: 'image/png' }) } as Response);
    set({ standalone: true, canShare: () => true, share: share.mockResolvedValue(undefined) });
    expect(tap().defaultPrevented).toBe(true);
    await vi.waitFor(() => expect(share).toHaveBeenCalledOnce());
    const [{ files }] = share.mock.calls[0] as [{ files: File[] }];
    expect(files.map(({ name, type }) => [name, type])).toEqual([['a.png', 'image/png']]);
    ref.close();
  });
});

it('une image en échec le dit en une phrase', async () => {
  const { ref } = await openTwo();
  picture().dispatchEvent(new Event('error'));
  await stable();
  expect(slide().textContent!.trim()).toBe("L'image n'a pas pu être chargée.");
  ref.close();
});
