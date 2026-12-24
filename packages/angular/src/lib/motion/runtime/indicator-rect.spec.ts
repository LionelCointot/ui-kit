import { lcIndicatorRect, lcPlaceIndicator, lcStretchRelief } from './indicator-rect';

describe('lcIndicatorRect', () => {
  const rects = [{ left: 0, width: 100 }, { left: 100, width: 60 }, { left: 160, width: 140 }];

  it('renvoie null sans élément', () => expect(lcIndicatorRect([], 0)).toBeNull());
  it('valeurs entières : le rectangle de l’élément', () => expect(lcIndicatorRect(rects, 1)).toEqual(rects[1]));
  it('valeur réelle : interpolation de la position et de la largeur', () => expect(lcIndicatorRect(rects, 0.5)).toEqual({ left: 50, width: 80 }));
  it('bornes : ramené dans 0 à n - 1, NaN compris', () => {
    expect(lcIndicatorRect(rects, -3)).toEqual(rects[0]);
    expect(lcIndicatorRect(rects, 9)).toEqual(rects[2]);
    expect(lcIndicatorRect(rects, Number.NaN)).toEqual(rects[0]);
  });
  it('rtl : les rectangles vont de droite à gauche, l’interpolation reste valable', () => {
    expect(lcIndicatorRect([{ left: 200, width: 100 }, { left: 100, width: 100 }], 0.5)).toEqual({ left: 150, width: 100 });
  });
});

describe('lcPlaceIndicator', () => {
  const place = (indicator: HTMLElement, start: number, end: number, bound = 300, axis: 'x' | 'y' = 'x') => lcPlaceIndicator(indicator, axis, start, end, bound);

  it('axe x : left et width vont du bord de départ au bord fixe, le bord de fin est rogné', () => {
    const indicator = document.createElement('span');
    place(indicator, 100, 160);
    expect(indicator.style.left).toBe('100px');
    expect(indicator.style.width).toBe('200px');
    expect(indicator.style.clipPath).toContain('inset(0 140px 0 0');
    expect(indicator.style.getPropertyValue('--_extent')).toBe('60px');
    expect(indicator.style.getPropertyValue('--_trailing')).toBe('140px');
  });
  it('axe y : top, height et rognage du bas', () => {
    const indicator = document.createElement('span');
    place(indicator, 10, 50, 120, 'y');
    expect([indicator.style.top, indicator.style.height]).toEqual(['10px', '110px']);
    expect(indicator.style.clipPath).toContain('inset(0 0 70px 0');
  });
  it('le sens vient du milieu : forward vers les coordonnées croissantes, backward sinon, inchangé à milieu égal', () => {
    const indicator = document.createElement('span');
    place(indicator, 0, 100);
    expect(indicator.dataset['direction']).toBeUndefined();
    place(indicator, 100, 160);
    expect(indicator.dataset['direction']).toBe('forward');
    place(indicator, 0, 100);
    expect(indicator.dataset['direction']).toBe('backward');
    place(indicator, 0, 100);
    expect(indicator.dataset['direction']).toBe('backward');
  });
  it('un bord de fin au-delà de la borne ne produit aucune valeur négative', () => {
    const indicator = document.createElement('span');
    place(indicator, 250, 400, 300);
    expect(indicator.style.width).toBe('50px');
    expect(indicator.style.clipPath).toContain('inset(0 0px 0 0');
    expect(indicator.style.getPropertyValue('--_extent')).toBe('50px');
  });
  it('mode edges : left et right sont les deux bords, sans width ni clip-path, et le sens reste suivi', () => {
    const indicator = document.createElement('span');
    lcPlaceIndicator(indicator, 'x', 0, 100, 300, 'edges');
    lcPlaceIndicator(indicator, 'x', 100, 160, 300, 'edges');
    expect([indicator.style.left, indicator.style.right]).toEqual(['100px', '140px']);
    expect([indicator.style.width, indicator.style.clipPath]).toEqual(['', '']);
    expect(indicator.dataset['direction']).toBe('forward');
  });
});

describe('lcStretchRelief', () => {
  const RELIEF = '--lc-sys-relief-layer';
  let finish: (() => void)[] = [];
  const indicator = (relief: string, moving: boolean): HTMLElement => {
    const element = document.body.appendChild(document.createElement('span'));
    element.style.setProperty(RELIEF, relief);
    element.getAnimations = () => (moving ? [Object.assign(Object.create(CSSTransition.prototype) as CSSTransition, { transitionProperty: 'left', finished: new Promise<void>((done) => finish.push(done)) })] : []);
    return element;
  };
  const stretched = (element: HTMLElement): boolean => element.hasAttribute('data-stretched');

  beforeEach(() => {
    finish = [];
    vi.stubGlobal('CSSTransition', class {});
    vi.stubGlobal('CSSAnimation', class {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it('en relief : posé pendant le trajet, retiré à l’arrivée', async () => {
    const element = indicator("''", true);
    lcStretchRelief(element);
    expect(stretched(element)).toBe(true);
    finish.forEach((done) => done());
    await vi.waitFor(() => expect(stretched(element)).toBe(false));
  });
  it('nouveau trajet avant l’arrivée : la fin du premier ne le retire pas', async () => {
    const element = indicator("''", true);
    lcStretchRelief(element);
    lcStretchRelief(element);
    finish[0]();
    await new Promise((done) => setTimeout(done));
    expect(stretched(element)).toBe(true);
  });
  it('sans relief, ou sans mouvement : rien', () => {
    for (const element of [indicator('', true), indicator("''", false)]) {
      lcStretchRelief(element);
      expect(stretched(element)).toBe(false);
    }
  });
});
