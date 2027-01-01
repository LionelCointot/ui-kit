import { AnimationCallbackEvent } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcEventCalendarComponent } from './event-calendar.component';

// Ce que jsdom ne joue pas seul : la mesure des rangées et la sortie de l'ancien mois.
describe('LcEventCalendarComponent', () => {
  async function mount() {
    const fixture = TestBed.createComponent(LcEventCalendarComponent);
    fixture.componentRef.setInput('ariaLabel', 'Calendrier');
    fixture.componentRef.setInput('date', '2026-12-14');
    fixture.componentRef.setInput(
      'events',
      ['a', 'b', 'c'].map((id) => ({ id, title: id, start: '2026-12-16' })),
    );
    await fixture.whenStable();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => vi.restoreAllMocks());

  it('rend moins de rangées que `maxPerDay` quand la case mesurée est trop basse', async () => {
    let resize = () => {};
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resize = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(28);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(30);
    const { fixture, root } = await mount();
    resize();
    await fixture.whenStable();
    const cell = root.querySelector('[data-date="2026-12-16"]')!;
    expect(cell.querySelectorAll('.lc-event-calendar__event')).toHaveLength(1);
    expect(cell.querySelector('.lc-event-calendar__more')!.textContent!.trim()).toBe('+2');
    vi.unstubAllGlobals();
  });

  it('retire l’ancien mois du focus, de la lecture et des repères pendant sa sortie', async () => {
    const { fixture, root } = await mount();
    const month = root.querySelector<HTMLElement>('.lc-event-calendar__month')!;
    const animationComplete = vi.fn();
    const component = fixture.componentInstance as unknown as { leave(event: AnimationCallbackEvent): void };
    component.leave({ target: month, animationComplete });
    expect(month.hasAttribute('inert')).toBe(true);
    expect(month.getAttribute('aria-hidden')).toBe('true');
    expect(month.querySelector('[data-date], [data-event-id]')).toBeNull();
    expect(animationComplete).toHaveBeenCalledOnce();
  });

  describe('mouvement', () => {
    const played: { target: Element; keyframes: Keyframe[]; end: () => void }[] = [];
    const settle = async () => {
      played.splice(0).forEach(({ end }) => end());
      await new Promise((resolve) => setTimeout(resolve));
    };
    const of = (selector: string) => played.filter(({ target }) => target.matches(selector));

    beforeEach(() => {
      played.length = 0;
      Object.defineProperty(Element.prototype, 'animate', {
        configurable: true,
        value(this: Element, keyframes: Keyframe[]) {
          let end = () => {};
          const finished = new Promise<void>((resolve) => (end = resolve));
          played.push({ target: this, keyframes, end });
          return { playState: 'running', finished, cancel: end };
        },
      });
    });
    afterEach(() => {
      delete (Element.prototype as { animate?: unknown }).animate;
      vi.unstubAllGlobals();
    });

    it('la vue s’ouvre aussi quand l’application la change (jour touché, adresse) ; rien à l’affichage', async () => {
      const { fixture } = await mount();
      expect(played).toHaveLength(0);
      fixture.componentRef.setInput('date', '2026-12-16');
      fixture.componentRef.setInput('view', 'day');
      await fixture.whenStable();
      // Sans mise en page (jsdom), rien ne voyage : les heures, sans vis-à-vis au mois, arrivent en fondu.
      expect(of('.lc-event-calendar__times')[0].keyframes).toEqual([{ opacity: 0 }, { opacity: 1 }]);
      await settle();
      expect(fixture.nativeElement.querySelector('[data-lc-zoom-box], [style*="z-index"]')).toBeNull();
      fixture.componentRef.setInput('view', 'month');
      await fixture.whenStable();
      expect(played.length).toBeGreaterThan(0);
    });

    /** jsdom ne joue pas `animate.enter` ni `animate.leave` : on les appelle comme Angular le ferait. */
    type Hooks = Record<'enter' | 'leave' | 'enterTitle' | 'leaveTitle', (event: AnimationCallbackEvent) => void>;
    const play = (fixture: { componentInstance: unknown }, hook: keyof Hooks) => {
      const animationComplete = vi.fn();
      const target = document.createElement('div');
      (fixture.componentInstance as Hooks)[hook]({ target, animationComplete });
      const call = played.find((item) => item.target === target);
      return { target, animationComplete, call, sides: call?.keyframes.map(({ translate }) => /calc\((-?\d)/.exec(String(translate))?.[1] ?? '0') };
    };

    it('le titre glisse dans le sens de la période, et s’échange sur place quand la vue change ; rien à l’affichage', async () => {
      const { fixture } = await mount();
      expect(play(fixture, 'enterTitle').call).toBeUndefined();
      expect(play(fixture, 'leaveTitle').animationComplete).toHaveBeenCalledOnce();
      fixture.componentRef.setInput('date', '2027-01-14');
      await fixture.whenStable();
      expect(play(fixture, 'enterTitle').sides).toEqual(['1', '0']);
      const leaving = play(fixture, 'leaveTitle');
      expect(leaving.sides).toEqual(['0', '-1']);
      expect(leaving.animationComplete).not.toHaveBeenCalled();
      await settle();
      expect(leaving.animationComplete).toHaveBeenCalledOnce();
      fixture.componentRef.setInput('date', '2026-12-14');
      await fixture.whenStable();
      expect(play(fixture, 'enterTitle').sides).toEqual(['-1', '0']);
      fixture.componentRef.setInput('view', 'day');
      await fixture.whenStable();
      expect(play(fixture, 'enterTitle').sides).toEqual(['0', '0']);
    });

    it('mouvement réduit : changer de mois est un fondu, sans déplacement (n° 43)', async () => {
      vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }));
      const { fixture } = await mount();
      fixture.componentRef.setInput('date', '2027-01-14');
      await fixture.whenStable();
      expect(play(fixture, 'enter').call!.keyframes).toEqual([{ opacity: 0 }, { opacity: 1 }]);
      expect(play(fixture, 'leave').call!.keyframes).toEqual([{ opacity: 1 }, { opacity: 0 }]);
    });
  });

  it('remesure les rangées quand l’ancien mois quitte le flux', async () => {
    let resize = () => {};
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resize = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    let height = 30;
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(28);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => height);
    const { fixture, root } = await mount();
    resize();
    await fixture.whenStable();
    const bars = () => root.querySelectorAll('[data-date="2026-12-16"] .lc-event-calendar__event');
    expect(bars()).toHaveLength(1);
    // La place libérée par l'ancien mois : la case remonte à trois rangées, sans redimensionnement de la grille.
    height = 90;
    const component = fixture.componentInstance as unknown as { leave(event: AnimationCallbackEvent): void };
    component.leave({ target: document.createElement('div'), animationComplete: vi.fn() });
    await fixture.whenStable();
    expect(bars()).toHaveLength(3);
    vi.unstubAllGlobals();
  });

  it('avance d’un jour par touche, même avant que le rendu ait suivi', async () => {
    const { fixture, root } = await mount();
    const day = root.querySelector<HTMLElement>('[data-date="2026-12-14"] .lc-event-calendar__day')!;
    const moves: string[] = [];
    fixture.componentInstance.date.subscribe((date) => moves.push(date));
    for (let i = 0; i < 3; i++) day.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(moves).toEqual(['2026-12-13', '2026-12-12', '2026-12-11']);
  });

  it('garde à chaque trait sa rangée, sous les points, même quand celles du dessus sont vides', async () => {
    const { fixture, root } = await mount();
    fixture.componentRef.setInput('events', [
      { id: 'a', title: 'a', start: '2026-12-14', end: '2026-12-15' },
      { id: 'b', title: 'b', start: '2026-12-15', end: '2026-12-18' },
      { id: 'c', title: 'c', start: '2026-12-16' },
    ]);
    await fixture.whenStable();
    const cell = root.querySelector('[data-date="2026-12-16"]')!;
    // Rangées 1 et 2 : les points et l'espace libre ; les traits occupent les trois dernières.
    expect(cell.querySelector<HTMLElement>('.lc-event-calendar__line')!.style.gridRow).toBe('4');
  });

  const EVENTS = [
    { id: 'b', title: 'Bilan', start: '2026-12-14' },
    { id: 'm', title: 'Mise au point', start: '2026-12-14' },
  ];
  async function focused(selector: string) {
    const mounted = await mount();
    mounted.fixture.componentRef.setInput('events', EVENTS);
    await mounted.fixture.whenStable();
    const element = mounted.root.querySelector<HTMLElement>(selector)!;
    element.focus();
    return { ...mounted, element };
  }
  const EVENT_M = '[data-date="2026-12-14"] [data-event-id="m"]';
  const DAY = '[data-date="2026-12-14"] .lc-event-calendar__day';

  it('garde le focus sur l’événement qui change de place', async () => {
    const { fixture, root, element } = await focused(EVENT_M);
    element.blur(); // ce que fait un navigateur quand le nœud est déplacé
    fixture.componentRef.setInput('events', [{ ...EVENTS[0], title: 'Zèbre' }, EVENTS[1]]);
    await fixture.whenStable();
    expect(document.activeElement).toBe(root.querySelector(EVENT_M));
  });

  it('rend le focus sans faire défiler la page', async () => {
    const { fixture, element } = await focused(EVENT_M);
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    element.blur();
    fixture.componentRef.setInput('events', [...EVENTS]);
    await fixture.whenStable();
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
  });

  it.each(['2026-12-22', '2027-02-03'])('le focus d’un jour suit `date` écrite par l’application (%s)', async (date) => {
    const { fixture, root } = await focused(DAY);
    fixture.componentRef.setInput('date', date);
    await fixture.whenStable();
    expect(document.activeElement).toBe(root.querySelector(`[data-date="${date}"] .lc-event-calendar__day`));
  });

  it('ne prend pas le focus parti ailleurs, ni après un appui hors du calendrier', async () => {
    const { fixture } = await focused(DAY);
    const outside = document.body.appendChild(document.createElement('input'));
    outside.focus();
    fixture.componentRef.setInput('date', '2027-02-03');
    await fixture.whenStable();
    expect(document.activeElement).toBe(outside);
    outside.remove();

    const second = await focused(EVENT_M);
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    second.element.blur();
    second.fixture.componentRef.setInput('events', []);
    await second.fixture.whenStable();
    expect(document.activeElement).toBe(document.body);
  });

  it('garde le focus sur le bouton de niveau tant qu’il est affiché', async () => {
    const { fixture, root } = await mount();
    fixture.componentRef.setInput('view', 'day');
    await fixture.whenStable();
    const up = root.querySelector<HTMLButtonElement>('.lc-event-calendar__up')!;
    up.focus();
    up.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.view()).toBe('week');
    expect(document.activeElement).toBe(root.querySelector('.lc-event-calendar__up'));
  });

  it('CA-53 avec `zoomable`, Entrée et Espace restent au bouton du jour ; le bouton de niveau remonte et manque au sommet', async () => {
    const { fixture, root } = await mount();
    fixture.componentRef.setInput('zoomable', true);
    fixture.componentRef.setInput('views', ['month', 'day']);
    await fixture.whenStable();
    const calendar = fixture.componentInstance;
    const day = root.querySelector<HTMLElement>('[data-date="2026-12-16"] button.lc-event-calendar__day')!;
    for (const key of ['Enter', ' ']) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      day.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(calendar.view()).toBe('month');
    expect(root.querySelector('.lc-event-calendar__up')).toBeNull();
    fixture.componentRef.setInput('view', 'day');
    await fixture.whenStable();
    root.querySelector<HTMLElement>('.lc-event-calendar__up')!.click();
    await fixture.whenStable();
    expect(calendar.view()).toBe('month');
  });

  it('« aujourd’hui » suit `timeZone` ; un fuseau inconnu laisse celui de l’appareil', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-14T23:30:00Z'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { fixture, root } = await mount();
    const today = () => root.querySelector('[aria-current="date"]')!.closest('[data-date]')!.getAttribute('data-date');
    for (const [zone, date] of [['Europe/Paris', '2026-12-15'], ['America/Los_Angeles', '2026-12-14']]) {
      fixture.componentRef.setInput('timeZone', zone);
      await fixture.whenStable();
      expect(today()).toBe(date);
    }
    fixture.componentRef.setInput('timeZone', 'Nulle/Part');
    await fixture.whenStable();
    expect(warn).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('CA-77 de la semaine au jour et retour dans le même geste : la semaine est là, et rien n’est émis', async () => {
    const fixture = TestBed.createComponent(LcEventCalendarComponent);
    for (const [name, value] of Object.entries({ ariaLabel: 'Calendrier', date: '2026-12-16', view: 'week', zoomable: true })) fixture.componentRef.setInput(name, value);
    const said: string[] = [];
    fixture.componentInstance.view.subscribe((view) => said.push(view));
    fixture.componentInstance.date.subscribe((date) => said.push(date));
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const pinch = (deltaY: number) => root.querySelector('.lc-event-calendar__hours')!.dispatchEvent(new WheelEvent('wheel', { deltaY, ctrlKey: true, bubbles: true, cancelable: true }));
    for (const delta of [-6, -6, -6]) pinch(delta);
    expect(root.querySelectorAll('.lc-event-calendar__column[data-date]')).toHaveLength(1);
    for (const delta of [6, 6, 6]) pinch(delta);
    await new Promise((resolve) => setTimeout(resolve, 250));
    await fixture.whenStable();
    expect(root.querySelectorAll('.lc-event-calendar__column[data-date]')).toHaveLength(7);
    expect(root.querySelector<HTMLElement>('.lc-event-calendar__periods')!.style.display).toBe('');
    expect(said).toEqual([]);
  });

  it('la vue écrite par l’application pendant un geste a le dernier mot', async () => {
    const fixture = TestBed.createComponent(LcEventCalendarComponent);
    for (const [name, value] of Object.entries({ ariaLabel: 'Calendrier', date: '2026-12-16', view: 'week', zoomable: true })) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    for (let step = 0; step < 6; step++) root.querySelector('.lc-event-calendar__hours')!.dispatchEvent(new WheelEvent('wheel', { deltaY: -6, ctrlKey: true, bubbles: true, cancelable: true }));
    fixture.componentRef.setInput('view', 'month');
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 250));
    await fixture.whenStable();
    expect(fixture.componentInstance.view()).toBe('month');
    expect(root.querySelector('lc-calendar-month')).not.toBeNull();
  });
});
