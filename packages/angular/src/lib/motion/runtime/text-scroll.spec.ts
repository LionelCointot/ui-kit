import { LcTextScroller, lcReadTextScroll, lcReadTextScrollTrigger, lcTextScrollPlan } from './text-scroll';

describe('lcTextScrollPlan', () => {
  // 200 px à 40 px/s : 5 s par sens ; pause 1,5 s.
  const plan = (mode: 'once' | 'back-and-forth' | 'loop') => lcTextScrollPlan(200, mode, 40, 1500);

  it('CA-2 : once, pause au début seulement, puis retour sans pause au bout', () => {
    const { duration, steps } = plan('once');
    expect(duration).toBe(11500);
    expect(steps.map((step) => [Math.round(step.at * duration), step.position])).toEqual([[0, 0], [1500, 0], [6500, 1], [6500, 1], [11500, 0]]);
  });

  it('CA-3 : back-and-forth, pause au bout de la durée réglée', () => {
    const { duration, steps } = plan('back-and-forth');
    expect(duration).toBe(13000);
    expect(steps.map((step) => [Math.round(step.at * duration), step.position])).toEqual([[0, 0], [1500, 0], [6500, 1], [8000, 1], [13000, 0]]);
  });

  it('loop rejoue le trajet de back-and-forth', () => {
    expect(plan('loop')).toEqual(plan('back-and-forth'));
  });

  it('CA-1 : vitesse constante, les deux sens parcourent le même décalage à la même vitesse', () => {
    const { duration, steps } = plan('back-and-forth');
    const forward = (steps[2].at - steps[1].at) * duration;
    const back = (steps[4].at - steps[3].at) * duration;
    expect(forward).toBe(back);
    expect(200 / (forward / 1000)).toBe(40);
  });

  it('une pause nulle donne des points confondus, sans retour en arrière dans le temps', () => {
    const { steps } = lcTextScrollPlan(200, 'back-and-forth', 40, 0);
    expect(steps.map((step) => step.at)).toEqual([0, 0, 0.5, 0.5, 1]);
  });
});

describe('lcReadTextScroll', () => {
  const element = (tokens: Record<string, string>): HTMLElement => {
    const el = document.createElement('span');
    for (const [name, value] of Object.entries(tokens)) el.style.setProperty(`--lc-t-${name}`, value);
    return el;
  };

  it('CA-5 : lit mode, vitesse et pause (ms ou s) dans les jetons', () => {
    expect(lcReadTextScroll(element({ mode: 'loop', speed: '40', pause: '1500ms' }), 't')).toEqual({ mode: 'loop', speed: 40, pause: 1500 });
    expect(lcReadTextScroll(element({ mode: 'once', speed: '40', pause: '1.5s' }), 't')?.pause).toBe(1500);
  });

  it('CA-5 : une entrée de l\'élément l\'emporte, les autres restent au jeton', () => {
    const el = element({ mode: 'loop', speed: '40', pause: '1500ms' });
    expect(lcReadTextScroll(el, 't', { speed: 100 })).toEqual({ mode: 'loop', speed: 100, pause: 1500 });
  });

  it('un réglage absent ou invalide donne null : aucune valeur de repli en dur', () => {
    expect(lcReadTextScroll(element({}), 't')).toBeNull();
    expect(lcReadTextScroll(element({ mode: 'zigzag', speed: '40', pause: '1s' }), 't')).toBeNull();
    expect(lcReadTextScroll(element({ mode: 'loop', speed: '0', pause: '1s' }), 't')).toBeNull();
  });
});

describe('lcReadTextScrollTrigger', () => {
  const element = (value?: string): HTMLElement => {
    const el = document.createElement('span');
    if (value !== undefined) el.style.setProperty('--lc-t-trigger', value);
    return el;
  };

  it('CA-12 : lit le jeton, l\'entrée de l\'élément l\'emporte', () => {
    expect(lcReadTextScrollTrigger(element('visible'), 't')).toBe('visible');
    expect(lcReadTextScrollTrigger(element('visible'), 't', 'hover')).toBe('hover');
    expect(lcReadTextScrollTrigger(element('hover'), 't', 'visible')).toBe('visible');
  });

  it('CA-12 : jeton absent ou inconnu : hover', () => {
    expect(lcReadTextScrollTrigger(element(), 't')).toBe('hover');
    expect(lcReadTextScrollTrigger(element('always'), 't')).toBe('hover');
  });
});

describe('LcTextScroller', () => {
  let reduced: boolean;
  let el: HTMLElement;
  let animate: ReturnType<typeof vi.fn>;
  const onEnd = vi.fn();
  const scroller = () => new LcTextScroller(el, 'translate', (px) => `${-px}px 0`, 't', onEnd);

  beforeEach(() => {
    reduced = false;
    onEnd.mockClear();
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduced && query === '(prefers-reduced-motion: reduce)' }));
    el = document.createElement('span');
    el.style.setProperty('--lc-t-mode', 'back-and-forth');
    el.style.setProperty('--lc-t-speed', '40');
    el.style.setProperty('--lc-t-pause', '1500ms');
    animate = vi.fn(() => ({ cancel: vi.fn(), onfinish: null }));
    el.animate = animate as unknown as typeof el.animate;
  });
  afterEach(() => vi.unstubAllGlobals());

  it('joue un passage linéaire avec la valeur de décalage', () => {
    const s = scroller();
    expect(s.start(200)).toBe(true);
    const [keyframes, options] = animate.mock.calls[0];
    expect(options).toMatchObject({ duration: 13000, iterations: 1, easing: 'linear' });
    expect(keyframes[2]).toMatchObject({ translate: '-200px 0' });
    expect(s.running).toBe(true);
  });

  it('CA-7 : mouvement réduit, rien ne joue', () => {
    reduced = true;
    expect(scroller().start(200)).toBe(false);
    expect(animate).not.toHaveBeenCalled();
  });

  it('CA-8 : distance nulle, rien ne joue', () => {
    expect(scroller().start(0)).toBe(false);
  });

  it('un passage fini prévient `onEnd`, un `stop()` non', () => {
    const s = scroller();
    s.start(200);
    animate.mock.results[0].value.onfinish();
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(s.running).toBe(false);
    s.start(200);
    s.stop();
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(animate.mock.results[1].value.cancel).toHaveBeenCalled();
  });

  it('loop joue sans fin', () => {
    el.style.setProperty('--lc-t-mode', 'loop');
    scroller().start(200);
    expect(animate.mock.calls[0][1]).toMatchObject({ iterations: Infinity });
  });
});
