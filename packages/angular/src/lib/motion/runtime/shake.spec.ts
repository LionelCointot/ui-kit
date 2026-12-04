import { afterEach, describe, expect, it } from 'vitest';
import { lcShake } from './shake';

const frames = async () => { for (let i = 0; i < 3; i += 1) await new Promise((r) => requestAnimationFrame(r)); };
function target(animations: unknown[]): HTMLElement {
  const el = document.createElement('div');
  document.body.append(el);
  (el as unknown as { getAnimations: () => unknown[] }).getAnimations = () => animations;
  return el;
}
const shakeAnimation = { animationName: 'lc-shake' };

describe('lcShake', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('l\'animationend d\'un descendant ne termine pas la secousse', () => {
    const el = target([shakeAnimation]);
    const child = document.createElement('span');
    el.append(child);
    lcShake(el);
    child.dispatchEvent(new Event('animationend', { bubbles: true }));
    expect(el.classList).toContain('lc-shake');
    (el as unknown as { getAnimations: () => unknown[] }).getAnimations = () => [];
    el.dispatchEvent(new Event('animationend'));
    expect(el.classList).not.toContain('lc-shake');
  });

  it('rejeu : l\'annulation tardive de la secousse précédente ne retire pas la nouvelle classe', () => {
    const el = target([shakeAnimation]);
    lcShake(el);
    lcShake(el);
    el.dispatchEvent(new Event('animationcancel')); // celle de la première, arrivée après la pose de la seconde
    expect(el.classList).toContain('lc-shake');
    (el as unknown as { getAnimations: () => unknown[] }).getAnimations = () => [];
    el.dispatchEvent(new Event('animationend'));
    expect(el.classList).not.toContain('lc-shake');
  });

  it('mouvement réduit : une autre animation de l\'élément (pulsation infinie) ne garde pas la classe', async () => {
    const el = target([{ animationName: 'lc-pulse' }]);
    lcShake(el);
    await frames();
    expect(el.classList).not.toContain('lc-shake');
  });

  it('sans getAnimations (on ne sait pas) la classe reste jusqu\'à l\'événement de fin', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    (el as unknown as { getAnimations?: unknown }).getAnimations = undefined;
    lcShake(el);
    await frames();
    expect(el.classList).toContain('lc-shake');
  });
});
