import { ApplicationRef, EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, expect, it } from 'vitest';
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
