import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LcDialogComponent } from '../dialog/dialog.component';
import { LcDialogService } from '../dialog/dialog.service';
import { LcSheetComponent } from './sheet.component';

@Component({ imports: [LcSheetComponent], template: `<lc-sheet [(open)]="open" title="A"><p>a</p></lc-sheet>` })
class OneSheet {
  readonly open = signal(false);
}

@Component({ imports: [LcDialogComponent], template: `<lc-dialog title="D"><p>d</p></lc-dialog>` })
class Content {}

const locked = () => document.documentElement.hasAttribute('data-lc-sheet-lock');
const stable = async (f: { whenStable(): Promise<unknown> }) => { await f.whenStable(); await f.whenStable(); };

/** `showModal` et `animate` simulés : on ne teste que le décompte des feuilles affichées. */
function mount() {
  const fixture = TestBed.createComponent(OneSheet);
  const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
  dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
  dialog.close = vi.fn(() => dialog.removeAttribute('open'));
  dialog.animate = vi.fn(() => ({ finished: Promise.resolve(), cancel() {} })) as unknown as typeof dialog.animate;
  return { fixture, dialog };
}

describe('blocage du défilement du document par lc-sheet', () => {
  afterEach(() => { vi.unstubAllGlobals(); document.body.replaceChildren(); });

  it('posé à l\'ouverture, levé à la fermeture, et tenu tant qu\'une autre feuille reste affichée', async () => {
    const a = mount();
    const b = mount();
    a.fixture.componentInstance.open.set(true);
    await stable(a.fixture);
    expect(locked()).toBe(true);
    b.fixture.componentInstance.open.set(true);
    await stable(b.fixture);
    a.fixture.componentInstance.open.set(false);
    await stable(a.fixture);
    expect(locked()).toBe(true);
    b.fixture.componentInstance.open.set(false);
    await stable(b.fixture);
    expect(locked()).toBe(false);
  });

  it('une feuille détruite ouverte lève le blocage', async () => {
    const a = mount();
    a.fixture.componentInstance.open.set(true);
    await stable(a.fixture);
    expect(locked()).toBe(true);
    a.fixture.destroy();
    expect(locked()).toBe(false);
  });

  it('téléphone : close() dans la même tâche que open() résout closed sans laisser de présentateur', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    const ref = TestBed.inject(LcDialogService).open<Content, unknown, string>(Content);
    ref.close('fermé');
    await expect(ref.closed).resolves.toBe('fermé');
    expect(document.querySelectorAll('lc-sheet-presenter')).toHaveLength(0);
  });

  // Le décor global (tools/test/motion-tokens-setup.ts) retire un `animate` oublié sur le prototype par un autre fichier.
  it('un faux Element.animate laissé par un test ne survit pas au test suivant', () => {
    (Element.prototype as { animate?: unknown }).animate = vi.fn();
  });
  it('… (suite) aucun animate sur le prototype', () => {
    expect('animate' in Element.prototype).toBe(false);
  });
});
