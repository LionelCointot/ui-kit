import { CalendarEditing, Spot, draggedRange, movedRange, pointedRange, shiftMoment } from './calendar-editing';

const element = document.createElement('div');
const spot = (date: string, minutes: number | null = null): Spot => ({ date, minutes, element });

describe('plages', () => {
  it('CA-55 au mois, des jours dans les deux sens ; un seul jour sans `end`', () => {
    expect(draggedRange(spot('2026-12-16'), spot('2026-12-14'))).toEqual({ start: '2026-12-14', end: '2026-12-16' });
    expect(draggedRange(spot('2026-12-16'), spot('2026-12-16'))).toEqual({ start: '2026-12-16' });
  });

  it('CA-55 aux heures, au quart, 30 min au moins, et minuit écrit le lendemain', () => {
    expect(draggedRange(spot('2026-12-16', 545), spot('2026-12-16', 640))).toEqual({ start: '2026-12-16T09:00', end: '2026-12-16T10:45' });
    expect(draggedRange(spot('2026-12-16', 545), spot('2026-12-17', 550))).toEqual({ start: '2026-12-16T09:00', end: '2026-12-16T09:30' });
    expect(draggedRange(spot('2026-12-16', 1439), spot('2026-12-16', 1440))).toEqual({ start: '2026-12-16T23:30', end: '2026-12-17T00:00' });
  });

  it('CA-56 un appui : le jour, ou une heure depuis la demi-heure', () => {
    expect(pointedRange(spot('2026-12-16'))).toEqual({ start: '2026-12-16' });
    expect(pointedRange(spot('2026-12-16', 590))).toEqual({ start: '2026-12-16T09:30', end: '2026-12-16T10:30' });
  });

  it('CA-57 déplacer garde la durée et la forme', () => {
    const timed = { id: 'a', title: 'a', start: '2026-12-16T09:10', end: '2026-12-16T10:10' };
    expect(movedRange(timed, spot('2026-12-16', 600), spot('2026-12-18', 652))).toEqual({ id: 'a', start: '2026-12-18T09:55', end: '2026-12-18T10:55' });
    expect(movedRange(timed, spot('2026-12-16', 600), spot('2026-12-16', 0)).start).toBe('2026-12-16T00:00');
    const days = { id: 'b', title: 'b', start: '2026-12-30', end: '2026-12-31' };
    expect(movedRange(days, spot('2026-12-31'), spot('2027-01-02'))).toEqual({ id: 'b', start: '2027-01-01', end: '2027-01-02' });
    expect(shiftMoment('2026-12-16', -1)).toBe('2026-12-15');
  });
});

describe('CalendarEditing au doigt', () => {
  const created = vi.fn();
  const moved = vi.fn();
  const [lifted, followed, released] = [vi.fn(), vi.fn(), vi.fn()];
  let host: HTMLElement;
  let editing: CalendarEditing;

  beforeEach(() => {
    vi.useFakeTimers();
    created.mockReset();
    moved.mockReset();
    host = document.createElement('div');
    host.innerHTML = '<div role="gridcell" data-date="2026-12-16"><button class="lc-event-calendar__day"></button><button class="lc-event-calendar__event" data-event-id="a"></button></div>';
    document.body.append(host);
    const cell = host.querySelector<HTMLElement>('[data-date]')!;
    editing = new CalendarEditing({
      host,
      creatable: () => true,
      movable: () => true,
      spot: () => ({ date: '2026-12-16', minutes: null, element: cell }),
      item: () => ({ event: { id: 'a', title: 'a', start: '2026-12-16' }, from: '2026-12-16', to: '2026-12-16', time: null, endTime: null, endDay: '2026-12-16' }),
      create: created,
      move: moved,
      lift: lifted,
      follow: followed,
      release: released,
    });
    host.addEventListener('pointerdown', (event) => editing.pointerDown(event as PointerEvent));
  });

  afterEach(() => {
    editing.stop();
    host.remove();
    vi.useRealTimers();
  });

  const fire = (target: EventTarget, type: string, more: Record<string, unknown> = {}) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, buttons: 1 });
    Object.defineProperties(event, Object.fromEntries(Object.entries({ pointerId: 1, pointerType: 'touch', isPrimary: true, ...more }).map(([key, value]) => [key, { value }])));
    target.dispatchEvent(event);
  };
  const day = () => host.querySelector('.lc-event-calendar__day')!;

  it('CA-56 appui long de 500 ms : rien avant le relâchement, puis le jour', () => {
    fire(day(), 'pointerdown');
    vi.advanceTimersByTime(499);
    expect(editing.draft()).toBeNull();
    vi.advanceTimersByTime(1);
    expect(editing.draft()).toEqual({ start: '2026-12-16' });
    expect(created).not.toHaveBeenCalled();
    fire(document, 'pointerup');
    expect(created).toHaveBeenCalledOnce();
    expect(created.mock.calls[0][0].start).toBe('2026-12-16');
  });

  it('CA-56 relâché avant, déplacé ou interrompu : rien', () => {
    for (const end of [() => fire(document, 'pointerup'), () => fire(document, 'pointermove', { clientX: 40 }), () => fire(document, 'pointercancel')]) {
      fire(day(), 'pointerdown');
      end();
      vi.advanceTimersByTime(600);
      fire(document, 'pointerup');
    }
    expect(created).not.toHaveBeenCalled();
    expect(editing.busy).toBe(false);
  });

  it('CA-57 au doigt, un événement ne se déplace pas', () => {
    fire(host.querySelector('.lc-event-calendar__event')!, 'pointerdown');
    expect(editing.busy).toBe(false);
  });

  it('CA-60 à la souris, l’événement est soulevé une fois, suit le pointeur et est lâché avant d’être proposé', () => {
    const bar = host.querySelector('.lc-event-calendar__event')!;
    const mouse = { pointerType: 'mouse' };
    fire(bar, 'pointerdown', { ...mouse, clientX: 10, clientY: 10 });
    fire(document, 'pointermove', { ...mouse, clientX: 12, clientY: 10 });
    expect(lifted).not.toHaveBeenCalled();
    fire(document, 'pointermove', { ...mouse, clientX: 40, clientY: 30 });
    fire(document, 'pointermove', { ...mouse, clientX: 50, clientY: 30 });
    expect(lifted.mock.calls).toEqual([['a', bar, 10, 10]]);
    expect(followed.mock.calls).toEqual([['a', 30, 20], ['a', 40, 20]]);
    fire(document, 'pointerup', mouse);
    expect(released.mock.calls).toEqual([['a']]);
  });

  it('CA-58 Échap annule ; l’arrêt ne laisse ni minuteur ni écouteur', () => {
    fire(day(), 'pointerdown');
    vi.advanceTimersByTime(500);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fire(document, 'pointerup');
    expect(created).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    fire(day(), 'pointerdown');
    editing.stop();
    vi.advanceTimersByTime(600);
    fire(document, 'pointerup');
    expect(editing.draft()).toBeNull();
    expect(created).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
