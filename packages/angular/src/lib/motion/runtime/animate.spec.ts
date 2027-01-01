import { afterEach, describe, expect, it, vi } from 'vitest';
import { lcAnimate, lcAnimateBatch, lcAnimateGesture } from './animate';

const KEYFRAMES: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];
const OPTIONS = { duration: 'enter', easing: 'entrance', delay: 40 } as const;

describe('lcAnimate', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete (Element.prototype as { animate?: unknown }).animate;
  });

  it('joue les keyframes avec la durée et la courbe des rôles', () => {
    const animation = {} as Animation;
    const animate = vi.fn(() => animation);
    (Element.prototype as { animate?: unknown }).animate = animate;
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: (name: string) => ({ '--lc-sys-duration-enter': '450ms', '--lc-sys-easing-entrance': 'ease-out' })[name] ?? '' }));
    expect(lcAnimate(document.createElement('div'), KEYFRAMES, OPTIONS)).toBe(animation);
    expect(animate).toHaveBeenCalledWith(KEYFRAMES, { duration: 450, easing: 'ease-out', delay: 40, fill: 'backwards' });
  });

  it('par lot : les tokens se lisent une fois par couple, sur la source', () => {
    const animate = vi.fn();
    (Element.prototype as { animate?: unknown }).animate = animate;
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const read = vi.fn(() => ({ getPropertyValue: (name: string) => ({ '--lc-sys-duration-enter': '450ms', '--lc-sys-easing-entrance': 'ease-out' })[name] ?? '' }));
    vi.stubGlobal('getComputedStyle', read);
    const source = document.createElement('div');
    const play = lcAnimateBatch(source);
    for (let i = 0; i < 3; i++) play(document.createElement('span'), KEYFRAMES, OPTIONS);
    expect(read).toHaveBeenCalledExactlyOnceWith(source);
    expect(animate).toHaveBeenCalledTimes(3);
    expect(animate).toHaveBeenLastCalledWith(KEYFRAMES, expect.objectContaining({ duration: 450, easing: 'ease-out', delay: 40 }));
  });

  it('accepte un token composant et une valeur de fill', () => {
    const animate = vi.fn();
    (Element.prototype as { animate?: unknown }).animate = animate;
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: (name: string) => ({ '--lc-page-exit-duration': '190ms', '--lc-sheet-spring-easing': 'ease-in' })[name] ?? '' }));
    lcAnimate(document.createElement('div'), KEYFRAMES, { duration: '--lc-page-exit-duration', easing: '--lc-sheet-spring-easing', fill: 'both' });
    expect(animate).toHaveBeenCalledWith(KEYFRAMES, { duration: 190, easing: 'ease-in', delay: 0, fill: 'both' });
  });

  it('anime un pseudo-élément avec les tokens de l\'élément', () => {
    const animate = vi.fn();
    (Element.prototype as { animate?: unknown }).animate = animate;
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: (name: string) => ({ '--lc-sys-duration-enter': '450ms', '--lc-sys-easing-entrance': 'ease-out' })[name] ?? '' }));
    lcAnimate(document.createElement('div'), KEYFRAMES, { ...OPTIONS, pseudoElement: '::backdrop' });
    expect(animate).toHaveBeenCalledWith(KEYFRAMES, expect.objectContaining({ duration: 450, pseudoElement: '::backdrop' }));
  });

  it('mouvement réduit : l\'opacité seule joue, en 200 ms et sans délai (n° 43)', () => {
    const animate = vi.fn();
    (Element.prototype as { animate?: unknown }).animate = animate;
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: (name: string) => ({ '--lc-sys-duration-exit': '200ms', '--lc-sys-easing-standard': 'ease' })[name] ?? '' }));
    lcAnimate(document.createElement('div'), [{ opacity: 0, translate: '100% 0' }, { translate: '0 0' }], OPTIONS);
    expect(animate).toHaveBeenCalledWith([{ opacity: 0 }, { opacity: 1 }], expect.objectContaining({ duration: 200, delay: 0 }));
  });

  it('mouvement réduit, sans opacité qui change : rien ne joue, l\'animation rendue est finie et attendable', async () => {
    const animate = vi.fn();
    (Element.prototype as { animate?: unknown }).animate = animate;
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    for (const keyframes of [[{ translate: '100% 0' }, { translate: '0 0' }], [{ opacity: '1', scale: 2 }, { opacity: 1, scale: 1 }]]) {
      const animation = lcAnimate(document.createElement('div'), keyframes, OPTIONS);
      expect(animate).not.toHaveBeenCalled();
      expect(animation.playState).toBe('finished');
      await expect(animation.finished).resolves.toBe(animation);
      expect(() => animation.cancel()).not.toThrow();
    }
  });

  it('lcAnimateGesture : la durée donnée, sans token ; rien en mouvement réduit', () => {
    const animate = vi.fn();
    (Element.prototype as { animate?: unknown }).animate = animate;
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    lcAnimateGesture(document.createElement('div'), KEYFRAMES, 750);
    expect(animate).toHaveBeenCalledWith(KEYFRAMES, { duration: 750, easing: 'linear', fill: 'both' });
    animate.mockClear();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    expect(lcAnimateGesture(document.createElement('div'), KEYFRAMES, 750).playState).toBe('finished');
    expect(animate).not.toHaveBeenCalled();
  });
});
