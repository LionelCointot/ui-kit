import { WheelGesture, WheelMove, nearest } from './zoom-gesture';

const wheel = (timeStamp: number, deltaY: number, more: Partial<WheelEvent> & { wheelDeltaY?: number } = {}): WheelEvent & { prevented: boolean } => {
  const event = { timeStamp, deltaX: 0, deltaY, deltaMode: 0, ctrlKey: false, shiftKey: false, prevented: false, preventDefault: () => (event.prevented = true), ...more };
  return event as unknown as WheelEvent & { prevented: boolean };
};
const all = () => true;

describe('WheelGesture', () => {
  it('CA-49 un cran de souris donne un changement, le cran suivant un autre', () => {
    const gesture = new WheelGesture();
    expect(gesture.read(wheel(0, -100, { wheelDeltaY: 120 }), true, all)).toBe('in');
    expect(gesture.read(wheel(100, -100, { wheelDeltaY: 120 }), true, all)).toBe('in');
  });

  it('CA-49 un geste du pavé, inertie comprise, ne donne qu’un changement', () => {
    const gesture = new WheelGesture();
    const moves = Array.from({ length: 30 }, (_, i) => gesture.read(wheel(i * 16, 12, { wheelDeltaY: -36 }), true, all));
    expect(moves.filter(Boolean)).toEqual(['out']);
    expect(gesture.read(wheel(1000, 60, { wheelDeltaY: -180 }), true, all)).toBe('out');
  });

  it('CA-51 parti dehors ou sans rien à faire, le geste reste au navigateur jusqu’au bout', () => {
    const gesture = new WheelGesture();
    const outside = wheel(0, 60, { wheelDeltaY: -180 });
    expect(gesture.read(outside, false, all)).toBeUndefined();
    expect(gesture.read(wheel(16, 60, { wheelDeltaY: -180 }), true, all)).toBeUndefined();
    const nothing = (move: WheelMove) => move !== 'in';
    expect(gesture.read(wheel(500, -60, { wheelDeltaY: 180 }), true, nothing)).toBeUndefined();
    const after = wheel(516, -60, { wheelDeltaY: 180 });
    expect(gesture.read(after, true, all)).toBeUndefined();
    expect([outside.prevented, after.prevented]).toEqual([false, false]);
  });

  it('CA-51 un pincement du pavé est toujours retenu, même sans rien à faire', () => {
    const event = wheel(0, -20, { ctrlKey: true, wheelDeltaY: 60 });
    expect(new WheelGesture().read(event, true, () => false)).toBeUndefined();
    expect(event.prevented).toBe(true);
  });

  it('CA-50 de côté : période voisine, aussi par Maj + molette', () => {
    expect(new WheelGesture().read(wheel(0, 0, { deltaX: 100, wheelDeltaX: -120 } as Partial<WheelEvent>), true, all)).toBe('after');
    expect(new WheelGesture().read(wheel(0, -100, { shiftKey: true, wheelDeltaY: 120 }), true, all)).toBe('before');
  });
});

describe('nearest', () => {
  it('rend l’élément sous le point, sinon le plus proche', () => {
    const box = (left: number) => ({ getBoundingClientRect: () => ({ left, right: left + 10, top: 0, bottom: 10 }) }) as HTMLElement;
    const [a, b] = [box(0), box(20)];
    expect(nearest([a, b], 25, 5)).toBe(b);
    expect(nearest([a, b], 12, 5)).toBe(a);
    expect(nearest([], 0, 0)).toBeUndefined();
  });
});
