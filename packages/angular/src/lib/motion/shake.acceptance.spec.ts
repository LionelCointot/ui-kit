import { afterEach, describe, expect, it, vi } from 'vitest';
import { lcShake } from '../../public-api';

// Acceptation de docs/specs/2026-12-erreur-de-formulaire.md (CA-1, CA-2), écrite avant le code : rouge attendu (lcShake absent).
// jsdom ne joue aucune animation : on simule « une animation démarre » (animationName et getAnimations) ou « aucune » (mouvement réduit).
// Le rendu réel (translateX, durée, jetons, deux animationstart) est prouvé en navigateur : tools/qa/form-errors-browser.mjs. Statique : tools/qa/form-errors.static.test.mjs.

function target(animating: boolean): HTMLElement {
  const el = document.createElement('div');
  document.body.append(el);
  vi.spyOn(window, 'getComputedStyle').mockReturnValue({ animationName: animating ? 'lc-shake' : 'none' } as CSSStyleDeclaration);
  (el as unknown as { getAnimations: () => unknown[] }).getAnimations = () => (animating ? [{}] : []);
  return el;
}
const frames = async () => { for (let i = 0; i < 3; i += 1) await new Promise((r) => requestAnimationFrame(r)); };

describe('lcShake', () => {
  afterEach(() => { vi.restoreAllMocks(); document.body.innerHTML = ''; });

  it('CA-1 pose la classe lc-shake, la retire sur animationend', () => {
    const el = target(true);
    lcShake(el);
    expect(el.classList).toContain('lc-shake');
    el.dispatchEvent(new Event('animationend'));
    expect(el.classList).not.toContain('lc-shake');
  });

  it('CA-1 retire la classe aussi sur animationcancel', () => {
    const el = target(true);
    lcShake(el);
    el.dispatchEvent(new Event('animationcancel'));
    expect(el.classList).not.toContain('lc-shake');
  });

  it('CA-1 sans animation (mouvement réduit : animation-name none) la classe est retirée aussitôt, sans attendre un événement', async () => {
    const el = target(false);
    lcShake(el);
    await frames();
    expect(el.classList).not.toContain('lc-shake');
  });

  it('CA-2 un second appel pendant la secousse retire puis remet la classe (rejoue) ; une seule classe à la fin', () => {
    const el = target(true);
    const log: string[] = [];
    const observer = new MutationObserver(() => undefined);
    observer.observe(el, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
    lcShake(el);
    lcShake(el);
    for (const r of observer.takeRecords()) log.push(`${r.oldValue ?? ''}>${el.className}`);
    expect(el.classList).toContain('lc-shake');
    expect(log.length, 'au moins : pose, retrait, pose').toBeGreaterThanOrEqual(3);
    expect(el.className.match(/lc-shake/g)).toHaveLength(1);
  });
});
