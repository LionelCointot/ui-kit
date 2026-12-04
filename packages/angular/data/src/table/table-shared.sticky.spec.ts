import { DestroyRef } from '@angular/core';
import { trackStickyStartSize } from './table-shared';

describe('trackStickyStartSize', () => {
  const observed: Element[] = [];

  beforeEach(() => {
    observed.length = 0;
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }));
    vi.stubGlobal('ResizeObserver', class {
      observe(element: Element) { observed.push(element); }
      disconnect() { observed.length = 0; }
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sous 600 px, la cellule observée est re-choisie quand `selectable` change', async () => {
    const host = document.createElement('div');
    host.innerHTML = '<table><thead><tr><th id="a">A</th><th id="b">B</th><th id="c">C</th></tr></thead></table>';
    trackStickyStartSize(host, { onDestroy: () => undefined } as unknown as DestroyRef);
    expect(observed.map((e) => e.id)).toEqual(['a']);
    host.classList.add('lc-table--selectable');
    await Promise.resolve();
    expect(observed.map((e) => e.id)).toEqual(['b']);
  });
});
