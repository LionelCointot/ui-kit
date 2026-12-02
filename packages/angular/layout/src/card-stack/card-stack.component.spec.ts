import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcCardStackComponent } from './card-stack.component';
import { LcCardStackItemDirective } from './card-stack-item.directive';

// jsdom n'a ni `Touch` ni `ResizeObserver` : évènements tactiles et observateur simulés.
class FakeResizeObserver {
  static observed = new Set<Element>();
  constructor(readonly cb: ResizeObserverCallback) {}
  observe(el: Element) { FakeResizeObserver.observed.add(el); }
  disconnect() { FakeResizeObserver.observed.clear(); }
}

@Component({
  imports: [LcCardStackComponent, LcCardStackItemDirective],
  template: `<lc-card-stack [rows]="3" [(position)]="position">
    @for (id of ids; track id) { <a lcCardStackItem href="#">Carte {{ id }}</a> }
  </lc-card-stack>`,
})
class HostComponent {
  readonly position = signal(0);
  readonly ids = [0, 1, 2, 3, 4];
}

function touch(type: string, el: Element, x: number, y: number): Event {
  const point = { clientX: x, clientY: y };
  const e = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches: type === 'touchend' ? [] : [point], changedTouches: [point] });
  el.dispatchEvent(e);
  return e;
}

describe('lc-card-stack : geste au doigt', () => {
  afterEach(() => { vi.unstubAllGlobals(); document.body.replaceChildren(); });

  async function setup() {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const fixture = TestBed.createComponent(HostComponent);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const card = fixture.nativeElement.querySelector('a') as HTMLElement;
    const transform = () => card.style.transform;
    return { fixture, card, host: fixture.componentInstance, transform };
  }

  it('observe les seules cartes du repos', async () => {
    const { fixture } = await setup();
    const cards = Array.from<Element>(fixture.nativeElement.querySelectorAll('a'));
    expect(cards.map((c) => FakeResizeObserver.observed.has(c))).toEqual([true, true, true, false, false]);
  });

  it('la décision est prise au premier touchmove : verticale, la pile retient le geste et avance d\'une rangée', async () => {
    const { card, host, fixture } = await setup();
    touch('touchstart', card, 50, 300);
    expect(touch('touchmove', card, 50, 250).defaultPrevented).toBe(true);
    touch('touchend', card, 50, 100);
    await fixture.whenStable();
    expect(host.position()).toBe(1);
  });

  it('horizontal : rendu à la page, et un mouvement vertical ensuite ne le reprend pas', async () => {
    const { card, host, fixture } = await setup();
    touch('touchstart', card, 50, 300);
    expect(touch('touchmove', card, 100, 298).defaultPrevented).toBe(false);
    expect(touch('touchmove', card, 100, 100).defaultPrevented).toBe(false);
    touch('touchend', card, 100, 100);
    await fixture.whenStable();
    expect(host.position()).toBe(0);
  });

  it('au début, vers le bas : rendu à la page', async () => {
    const { card } = await setup();
    touch('touchstart', card, 50, 300);
    expect(touch('touchmove', card, 50, 360).defaultPrevented).toBe(false);
  });

  it('touchcancel : la position ne change pas', async () => {
    const { card, host, fixture } = await setup();
    touch('touchstart', card, 50, 300);
    touch('touchmove', card, 50, 200);
    touch('touchcancel', card, 50, 200);
    await fixture.whenStable();
    expect(host.position()).toBe(0);
  });

  it('un geste long n\'avance que d\'une rangée', async () => {
    const { card, host, fixture } = await setup();
    touch('touchstart', card, 50, 500);
    touch('touchmove', card, 50, 400);
    touch('touchmove', card, 50, 10);
    touch('touchend', card, 50, 10);
    await fixture.whenStable();
    expect(host.position()).toBe(1);
  });

  it('après un glisser, le clic fantôme du pointeur est avalé mais une activation au clavier passe', async () => {
    const { card } = await setup();
    const click = (detail: number) => {
      const e = new MouseEvent('click', { bubbles: true, cancelable: true, detail });
      card.dispatchEvent(e);
      return e.defaultPrevented;
    };
    touch('touchstart', card, 50, 300);
    touch('touchmove', card, 50, 250);
    touch('touchend', card, 50, 250);
    expect(click(0)).toBe(false);
    touch('touchstart', card, 50, 300);
    touch('touchmove', card, 50, 250);
    touch('touchend', card, 50, 250);
    expect(click(1)).toBe(true);
    expect(click(1)).toBe(false);
  });

  it('molette : une rafale de deltas fait avancer d\'une rangée seulement', async () => {
    const { card, host, fixture } = await setup();
    for (let i = 0; i < 6; i++) card.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(host.position()).toBe(1);
  });

  it('mouvement réduit : rien ne bouge pendant le geste, la position change à la fin', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: /reduce/.test(q), media: q, addEventListener() {}, removeEventListener() {} }));
    const { card, host, fixture, transform } = await setup();
    const before = transform();
    touch('touchstart', card, 50, 300);
    touch('touchmove', card, 50, 250);
    touch('touchmove', card, 50, 200);
    await fixture.whenStable();
    expect(transform()).toBe(before);
    expect(host.position()).toBe(0);
    touch('touchend', card, 50, 200);
    await fixture.whenStable();
    expect(host.position()).toBe(1);
  });
});

describe('lc-card-stack : mesure initiale', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.replaceChildren(); });

  it('ne force aucun calcul de style avant la fin du premier rendu (O9)', async () => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const fixture = TestBed.createComponent(HostComponent);
    document.body.append(fixture.nativeElement);
    const reads: boolean[] = [];
    const host = fixture.nativeElement.querySelector('lc-card-stack') as HTMLElement;
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => { reads.push(host.classList.contains('lc-card-stack--stacked')); return 0; });
    await fixture.whenStable();
    expect(reads.length).toBeGreaterThan(0);
    expect(reads[0]).toBe(true);
  });
});
