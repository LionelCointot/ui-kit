import { cardTops, cardView, cardViewAt, clampPosition, gestureDecision, restBlockSize, settleTarget } from './card-stack.logic';

describe('card-stack.logic', () => {
  it('restBlockSize : les rows premières cartes et leurs écarts', () => {
    expect(restBlockSize([40, 50, 60, 100], 3, 8)).toBe(166);
    expect(restBlockSize([40, 50], 3, 8)).toBe(98);
    expect(restBlockSize([], 3, 8)).toBe(0);
  });

  it('clampPosition : bornes, entier, pile à plat', () => {
    expect(clampPosition(5, 5, 3)).toBe(2);
    expect(clampPosition(-1, 5, 3)).toBe(0);
    expect(clampPosition(1.4, 5, 3)).toBe(1);
    expect(clampPosition(2, 3, 3)).toBe(0);
    expect(clampPosition(NaN, 5, 3)).toBe(0);
  });

  it('settleTarget : arrondi poussé dans le sens du geste, borné', () => {
    expect(settleTarget(0.3, 1, 0.25, 2)).toBe(1);
    expect(settleTarget(0.2, 1, 0.25, 2)).toBe(0);
    expect(settleTarget(0.7, -1, 0.25, 2)).toBe(0);
    expect(settleTarget(2, 1, 0.5, 2)).toBe(2);
  });

  it('gestureDecision : seuil, horizontal, bornes', () => {
    const can = (d: 1 | -1) => d === 1;
    expect(gestureDecision(0, 3, can)).toBe('pending');
    expect(gestureDecision(0, 10, can)).toBe('take');
    expect(gestureDecision(0, -10, can)).toBe('release');
    expect(gestureDecision(20, 10, can)).toBe('release');
    expect(gestureDecision(20, 2, can)).toBe('release');
  });

  describe('positions', () => {
    const heights = [100, 50, 50, 50, 50];
    const tops = cardTops(heights, 10);

    it('cardTops cumule hauteurs et écarts', () => expect(tops).toEqual([0, 110, 170, 230, 290]));

    it('repos : rangées en place, puis deux niveaux de pile, le reste invisible', () => {
      expect(cardView(2, 0, 3, heights, tops)).toEqual({ y: 170, peeks: 0, shrinks: 0, opacity: 1 });
      expect(cardView(3, 0, 3, heights, tops)).toMatchObject({ y: 170 + 50 - 50, peeks: 1, shrinks: 1, opacity: 1 });
      expect(cardView(4, 0, 3, heights, tops)).toMatchObject({ peeks: 2, opacity: 1 });
      expect(cardView(5, 0, 3, [...heights, 50], cardTops([...heights, 50], 10))).toMatchObject({ peeks: 2, opacity: 0 });
    });

    it('la carte passée sort en s\'effaçant, la suivante quitte la pile', () => {
      expect(cardView(0, 1, 3, heights, tops)).toMatchObject({ y: -110, opacity: 0 });
      expect(cardView(3, 1, 3, heights, tops)).toMatchObject({ peeks: 0, opacity: 1 });
    });

    it('cardViewAt interpole entre deux rangées', () => {
      expect(cardViewAt(0, 0.5, 3, heights, tops)).toMatchObject({ y: -55, opacity: 0.5 });
      expect(cardViewAt(0, 0, 3, heights, tops)).toEqual(cardView(0, 0, 3, heights, tops));
      expect(cardViewAt(0, 2, 3, heights, tops)).toEqual(cardView(0, 2, 3, heights, tops));
    });
  });
});
