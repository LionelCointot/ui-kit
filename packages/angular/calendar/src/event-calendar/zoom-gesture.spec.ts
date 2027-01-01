import { WheelGesture, WheelMove, nearest } from './zoom-gesture';

const wheel = (timeStamp: number, deltaY: number, more: Partial<WheelEvent> & { wheelDeltaY?: number } = {}): WheelEvent & { prevented: boolean } => {
  const event = { timeStamp, deltaX: 0, deltaY, deltaMode: 0, ctrlKey: false, shiftKey: false, prevented: false, preventDefault: () => (event.prevented = true), ...more };
  return event as unknown as WheelEvent & { prevented: boolean };
};
const all = () => true;

describe('WheelGesture', () => {
  it('CA-49 un cran de souris donne un changement, le cran suivant un autre', () => {
    const gesture = new WheelGesture();
    expect(gesture.read(wheel(0, -100, { wheelDeltaY: 120 }), true, all)).toEqual({ move: 'in' });
    expect(gesture.read(wheel(100, -100, { wheelDeltaY: 120 }), true, all)).toEqual({ move: 'in' });
  });

  it('CA-77 un geste du pavé est suivi, inertie comprise ; arrivé au bout, son reste ne fait rien ; le suivant repart', () => {
    const gesture = new WheelGesture();
    const pad = (time: number, deltaY = -12) => gesture.read(wheel(time, deltaY, { wheelDeltaY: -3 * deltaY }), true, all);
    const pulls = Array.from({ length: 10 }, (_, i) => pad(i * 16));
    expect(pulls.every((read) => read && 'pull' in read && read.pull > 0)).toBe(true);
    // Le sens change en route : c'est toujours le même geste.
    expect(pad(170, 12)).toEqual({ pull: -0.048 });
    gesture.finish();
    const after = wheel(186, -12, { wheelDeltaY: 36 });
    expect(gesture.read(after, true, all)).toBeUndefined();
    expect(after.prevented).toBe(true);
    expect(pad(1000)).toHaveProperty('pull');
  });

  it('un pixel du pavé ne dit pas encore où va le geste', () => {
    expect(new WheelGesture().read(wheel(0, -1, { wheelDeltaY: 3 }), true, all)).toBeUndefined();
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
    expect(new WheelGesture().read(wheel(0, 0, { deltaX: 100, wheelDeltaX: -120 } as Partial<WheelEvent>), true, all)).toEqual({ move: 'after' });
    expect(new WheelGesture().read(wheel(0, -100, { shiftKey: true, wheelDeltaY: 120 }), true, all)).toEqual({ move: 'before' });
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
