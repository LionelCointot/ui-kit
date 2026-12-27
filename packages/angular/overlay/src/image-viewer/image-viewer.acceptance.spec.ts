// Acceptation de docs/specs/2026-12-visionneuse-et-vignette.md : CA-4, CA-5, CA-7 et section 4 (les critères N sont dans
// tools/qa/image-viewer-browser.mjs). jsdom n'a ni `showModal` ni mise en page : le `<dialog>` est simulé.
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LcImageViewerService, LcViewerImage } from '../public-api';

const src = (n: number) => `data:image/png;base64,${n}AAA`;
const images = (count: number): LcViewerImage[] => Array.from({ length: count }, (_, i) => ({ name: `photo-${i + 1}.png`, src: src(i + 1) }));

const proto = () => HTMLDialogElement.prototype as unknown as Record<string, unknown>;
const saved: Record<string, unknown> = {};
let refs: { close(): void }[] = [];

beforeEach(() => {
  for (const key of ['showModal', 'close']) saved[key] = proto()[key];
  proto()['showModal'] = function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  proto()['close'] = function (this: HTMLDialogElement) { this.removeAttribute('open'); this.dispatchEvent(new Event('close')); };
  (Element.prototype as { scrollTo?: unknown }).scrollTo ??= () => {};
  (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView ??= () => {};
});
afterEach(() => {
  for (const ref of refs) ref.close();
  refs = [];
  Object.assign(proto(), saved);
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

const stable = async () => { const app = TestBed.inject(ApplicationRef); await app.whenStable(); await app.whenStable(); };
const open = async (list: readonly LcViewerImage[], options?: { index?: number }) => {
  const ref = TestBed.inject(LcImageViewerService).open(list, options);
  refs.push(ref);
  await stable();
  return ref;
};
const dialogs = () => Array.from(document.querySelectorAll('dialog[open]'));
const dialog = () => dialogs()[0] as HTMLElement;
const nameOf = (e: Element) => (e.getAttribute('aria-label') ?? e.textContent ?? '').trim();
const control = (re: RegExp) => Array.from(dialog().querySelectorAll('button, a')).find((e) => re.test(nameOf(e)));
const sources = () => Array.from(dialog().querySelectorAll('img[src]')).map((i) => i.getAttribute('src')).sort();
const alts = () => Array.from(dialog().querySelectorAll('img')).map((i) => i.getAttribute('alt'));

describe('LcImageViewerService', () => {
  it('CA-4 ouvre au rang donné : nom, rang, texte de remplacement, précédente, suivante et croix', async () => {
    const ref = await open(images(5), { index: 1 });
    expect(dialogs()).toHaveLength(1);
    expect(ref.index()).toBe(1);
    expect(dialog().textContent).toContain('photo-2.png');
    expect(dialog().textContent).toContain('2 sur 5');
    expect(alts()).toContain('photo-2.png');
    expect(control(/^Fermer/)).toBeTruthy();
    expect(control(/précédent/i)).toBeTruthy();
    expect(control(/suivant/i)).toBeTruthy();
  });

  it('CA-4 « Télécharger » seulement avec `downloadUrl`, en lien sûr', async () => {
    const without = await open(images(2));
    expect(control(/Télécharger/)).toBeUndefined();
    without.close();
    await without.closed;
    await open([{ name: 'a.png', src: src(1), downloadUrl: '/fichiers/a.png' }]);
    const link = control(/Télécharger/) as HTMLAnchorElement;
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('/fichiers/a.png');
    expect(link.hasAttribute('download')).toBe(true);
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.rel.split(' ').sort()).toEqual(['noopener', 'noreferrer']);
  });

  it('CA-4 une seule image : ni rang ni précédente ni suivante', async () => {
    await open(images(1));
    expect(dialog().textContent).not.toMatch(/\d\s+sur\s+\d/);
    expect(control(/précédent/i)).toBeUndefined();
    expect(control(/suivant/i)).toBeUndefined();
  });

  it('CA-4 liste vide : rien ne s\'ouvre, un avertissement', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await open([]);
    expect(dialogs()).toHaveLength(0);
    expect(warn).toHaveBeenCalled();
  });

  it.each([[99, 2], [-3, 0]])('CA-4 rang %i hors bornes : ramené au rang %i', async (asked, expected) => {
    const ref = await open(images(3), { index: asked });
    expect(ref.index()).toBe(expected);
    expect(dialog().textContent).toContain(`${expected + 1} sur 3`);
  });

  it('CA-4 un second `open` remplace la première visionneuse', async () => {
    const first = await open(images(2));
    let closed = false;
    void first.closed.then(() => (closed = true));
    await open([{ name: 'autre.png', src: src(9) }]);
    expect(dialogs()).toHaveLength(1);
    expect(dialog().textContent).toContain('autre.png');
    expect(dialog().textContent).not.toContain('photo-1.png');
    expect(closed).toBe(true);
  });

  it('CA-4 `close()` ferme et résout `closed`', async () => {
    const ref = await open(images(2));
    ref.close();
    await ref.closed;
    expect(dialogs()).toHaveLength(0);
  });

  it('CA-4 les noms passent sans caractères de contrôle ni bidi', async () => {
    await open([{ name: 'vacances‮gnp.exe', src: src(1) }]);
    expect(dialog().textContent).toContain('vacancesgnp.exe');
    expect(document.body.innerHTML).not.toContain('‮');
  });

  it.each(['https://tiers.example.org/a.png', 'javascript:alert(1)'])('CA-5 adresse refusée (%s) : message, navigation et téléchargement gardés, rien de demandé', async (refused) => {
    await open([{ name: 'refusee.png', src: refused, downloadUrl: '/fichiers/refusee.png' }, ...images(2)]);
    expect(document.querySelector(`[src="${refused}"]`)).toBeNull();
    const status = Array.from(dialog().querySelectorAll('[role="status"]')).map((e) => e.textContent?.trim()).join(' ');
    expect(status.length).toBeGreaterThan(0);
    expect(dialog().textContent).toContain('refusee.png');
    expect(control(/Télécharger/)).toBeTruthy();
    expect(control(/suivant/i)).toBeTruthy();
  });

  it('CA-5 image en échec : le nom et un message ; « Télécharger » et la navigation restent', async () => {
    await open([{ name: 'cassee.png', src: src(1), downloadUrl: '/fichiers/cassee.png' }, ...images(1)]);
    const statusText = () => Array.from(dialog().querySelectorAll('[role="status"]')).map((e) => e.textContent?.trim()).join(' ').trim();
    const img = () => Array.from(dialog().querySelectorAll('img')).find((i) => i.getAttribute('src') === src(1));
    const loading = statusText();
    img()!.dispatchEvent(new Event('error'));
    await stable();
    expect(statusText().length).toBeGreaterThan(0);
    expect(statusText()).not.toBe(loading);
    expect(dialog().textContent).toContain('cassee.png');
    expect(control(/Télécharger/)).toBeTruthy();
    expect(control(/suivant/i)).toBeTruthy();
  });

  it.each([[0, [1, 2]], [2, [2, 3, 4]], [4, [4, 5]]])('CA-7 au rang %i, seules la courante et ses voisines ont un `src`', async (index, expected) => {
    await open(images(5), { index });
    expect(sources()).toEqual(expected.map(src));
  });
});
