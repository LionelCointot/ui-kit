import { afterEach, describe, expect, it, vi } from 'vitest';
import { lcFlipPlay, lcFlipRead } from './flip';

const el = (): Element => document.createElement('div');
const p = (x: number, y: number) => ({ x, y });

/** Environnement du navigateur : `animate` présent, mouvement non réduit, jetons de liste lisibles. */
function stubBrowser(reduced = false) {
  const animate = vi.fn(() => ({ cancel() {} }) as unknown as Animation);
  (Element.prototype as { animate?: unknown }).animate = animate;
  vi.stubGlobal('matchMedia', () => ({ matches: reduced }));
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: (name: string) => ({ '--lc-list-move-duration': '420ms', '--lc-list-move-easing': 'ease-in-out' })[name] ?? '' }));
  return animate;
}

describe('lcFlipRead', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete (Element.prototype as { animate?: unknown }).animate;
  });

  it('lit le coin haut gauche de chaque élément', () => {
    stubBrowser();
    const [a, b] = [el(), el()];
    vi.spyOn(a, 'getBoundingClientRect').mockReturnValue({ left: 3, top: 10 } as DOMRect);
    vi.spyOn(b, 'getBoundingClientRect').mockReturnValue({ left: 3, top: 46 } as DOMRect);
    expect([...lcFlipRead([a, b])]).toEqual([[a, { x: 3, y: 10 }], [b, { x: 3, y: 46 }]]);
  });

  it('ne lit rien sous mouvement réduit ni sans Element.animate', () => {
    const a = el();
    const read = vi.spyOn(a, 'getBoundingClientRect');
    expect(lcFlipRead([a]).size).toBe(0); // jsdom : pas d'animate
    stubBrowser(true);
    expect(lcFlipRead([a]).size).toBe(0);
    expect(read).not.toHaveBeenCalled();
  });
});

describe('lcFlipPlay', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete (Element.prototype as { animate?: unknown }).animate;
  });

  it('anime de l\'ancienne à la nouvelle place, en transform, aux jetons list-move', () => {
    const animate = stubBrowser();
    const [a, b] = [el(), el()];
    const played = lcFlipPlay(new Map([[a, p(0, 0)], [b, p(0, 36)]]), new Map([[a, p(0, 36)], [b, p(0, 0)]]));
    expect(played).toHaveLength(2);
    expect(animate).toHaveBeenNthCalledWith(1, [{ transform: 'translate(0px, -36px)' }, { transform: 'none' }], { duration: 420, easing: 'ease-in-out', delay: 0, fill: 'backwards' });
    expect(animate).toHaveBeenNthCalledWith(2, [{ transform: 'translate(0px, 36px)' }, { transform: 'none' }], expect.objectContaining({ duration: 420 }));
  });

  it('seuil de 0,5 px : sous le seuil, rien ; au seuil, une animation', () => {
    const animate = stubBrowser();
    const [still, moved] = [el(), el()];
    lcFlipPlay(new Map([[still, p(0, 10)], [moved, p(0, 10)]]), new Map([[still, p(0, 10.4)], [moved, p(0, 10.5)]]));
    expect(animate).toHaveBeenCalledTimes(1);
    expect(animate.mock.contexts[0]).toBe(moved);
  });

  it('un déplacement horizontal seul (vignette qui remonte d\'une ligne vers la droite) glisse aussi, en x et en y', () => {
    const animate = stubBrowser();
    const moved = el();
    lcFlipPlay(new Map([[moved, p(120, 10)]]), new Map([[moved, p(0, 10)]]));
    expect(animate).toHaveBeenCalledWith([{ transform: 'translate(120px, 0px)' }, { transform: 'none' }], expect.objectContaining({ duration: 420 }));
  });

  it('un élément ajouté ou retiré n\'est pas animé (l\'entrée et la sortie ont les leurs)', () => {
    const animate = stubBrowser();
    const [kept, added, removed] = [el(), el(), el()];
    lcFlipPlay(new Map([[kept, p(0, 0)], [removed, p(0, 36)]]), new Map([[kept, p(0, 0)], [added, p(0, 36)]]));
    expect(animate).not.toHaveBeenCalled();
  });

  it('au-delà de 100 éléments déplacés, seuls ceux dont une place est près de l\'écran glissent ; en deçà, tous', () => {
    const animate = stubBrowser();
    const rows = Array.from({ length: 150 }, el);
    const before = new Map(rows.map((row, index) => [row, p(0, 10000 + index)]));
    lcFlipPlay(before, new Map(rows.map((row, index) => [row, p(0, index < 3 ? 100 + index : 9000 + index)])));
    expect(animate).toHaveBeenCalledTimes(3);
    animate.mockClear();
    lcFlipPlay(new Map(rows.slice(0, 100).map((row, index) => [row, p(0, 10000 + index)])), new Map(rows.slice(0, 100).map((row, index) => [row, p(0, 9000 + index)])));
    expect(animate).toHaveBeenCalledTimes(100);
  });
});
