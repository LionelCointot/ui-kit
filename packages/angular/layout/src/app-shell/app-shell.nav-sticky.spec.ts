// Observateur de la hauteur de l'en-tête de `navSticky` : créé seulement si l'entrée est vraie, libéré quand elle repasse à faux et à la destruction, absence de `ResizeObserver` sans effet.
import { TestBed } from '@angular/core/testing';
import { LcAppShellComponent } from './app-shell.component';

const observers: { observe: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn>; callback: (entries: unknown[]) => void }[] = [];

class FakeResizeObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  constructor(public callback: (entries: unknown[]) => void) { observers.push(this); }
}

async function setup(navSticky: boolean, navMode = 'side') {
  const fixture = TestBed.createComponent(LcAppShellComponent);
  fixture.componentRef.setInput('navMode', navMode);
  fixture.componentRef.setInput('navSticky', navSticky);
  await fixture.whenStable();
  return fixture;
}

describe('lc-app-shell : observateur de navSticky', () => {
  beforeEach(() => { observers.length = 0; vi.stubGlobal('ResizeObserver', FakeResizeObserver); });
  afterEach(() => vi.unstubAllGlobals());

  it('n\'est pas créé sans l\'entrée', async () => {
    await setup(false);
    expect(observers).toHaveLength(0);
  });

  it('observe l\'en-tête quand l\'entrée est vraie, et se libère quand elle repasse à faux', async () => {
    const fixture = await setup(true);
    expect(observers).toHaveLength(1);
    expect(observers[0].observe).toHaveBeenCalledWith(fixture.nativeElement.querySelector('header'));
    fixture.componentRef.setInput('navSticky', false);
    await fixture.whenStable();
    expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
  });

  it.each(['drawer', 'none'])('pas d\'observateur en navMode "%s" ; il naît au passage sur le côté', async (navMode) => {
    const fixture = await setup(true, navMode);
    expect(observers).toHaveLength(0);
    fixture.componentRef.setInput('navMode', 'side');
    await fixture.whenStable();
    expect(observers).toHaveLength(1);
  });

  it('écrit la hauteur de l\'en-tête sur l\'hôte, et la retire quand l\'entrée repasse à faux', async () => {
    const fixture = await setup(true);
    const host: HTMLElement = fixture.nativeElement;
    observers[0].callback([{ borderBoxSize: [{ blockSize: 57 }] }]);
    expect(host.style.getPropertyValue('--lc-shell-header-height')).toBe('57px');
    fixture.componentRef.setInput('navSticky', false);
    await fixture.whenStable();
    expect(host.style.getPropertyValue('--lc-shell-header-height')).toBe('');
  });

  it('se libère à la destruction', async () => {
    const fixture = await setup(true);
    fixture.destroy();
    expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
  });

  it('sans ResizeObserver, ne lève rien', async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const fixture = await setup(true);
    expect(fixture.nativeElement.querySelector('nav').classList).toContain('lc-shell__nav--sticky');
  });
});
