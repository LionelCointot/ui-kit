import { lcAnimationsSettled } from './animations-settled';

describe('lcAnimationsSettled', () => {
  it('se résout tout de suite sans getAnimations (rendu serveur, jsdom)', async () => {
    await expect(lcAnimationsSettled(document.createElement('div'), ['lc-reveal-in'])).resolves.toEqual([]);
  });
});
