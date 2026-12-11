import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { LcTextScrollSettings } from '../motion/runtime/text-scroll';
import { LcTruncateDirective } from './truncate.directive';

@Component({
  imports: [LcTruncateDirective],
  template: `<span [lcTruncate]="settings()">{{ text() }}</span>`,
})
class HostComponent {
  readonly text = signal('Résidence des Tilleuls, bâtiment B, escalier 3');
  readonly settings = signal<LcTextScrollSettings | ''>('');
}

/** Animation factice : garde les images clés et la durée, `finish()` rejoue `onfinish`. */
class FakeAnimation {
  onfinish: (() => void) | null = null;
  readonly cancel = vi.fn();
  constructor(readonly keyframes: Keyframe[], readonly options: KeyframeAnimationOptions) {}
  finish(): void {
    this.onfinish?.();
  }
}

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  readonly observe = vi.fn();
  readonly disconnect = vi.fn();
  constructor(private readonly callback: () => void) {
    FakeResizeObserver.instances.push(this);
  }
  trigger(): void {
    this.callback();
  }
}

describe('LcTruncateDirective', () => {
  let box: { scroll: number; client: number };
  let reduced: boolean;
  let animations: FakeAnimation[];

  beforeEach(() => {
    box = { scroll: 300, client: 100 };
    reduced = false;
    animations = [];
    FakeResizeObserver.instances = [];
    // jsdom n'a pas `Element.animate`.
    Object.defineProperty(Element.prototype, 'animate', {
      configurable: true,
      writable: true,
      value: (keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
        const animation = new FakeAnimation(keyframes, options);
        animations.push(animation);
        return animation;
      },
    });
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduced && query === '(prefers-reduced-motion: reduce)' }));
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(() => box.scroll);
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => box.client);
  });
  afterEach(() => {
    delete (Element.prototype as { animate?: unknown }).animate;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const el = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.lc-truncate')!;
    // Jetons du thème (valeurs par défaut du kit : `truncate.*` retombe sur `sys.text-scroll.*`).
    el.style.setProperty('--lc-truncate-mode', 'loop');
    el.style.setProperty('--lc-truncate-speed', '40');
    el.style.setProperty('--lc-truncate-pause', '1500ms');
    return { fixture, el };
  }
  const enter = (el: HTMLElement) => el.dispatchEvent(new MouseEvent('mouseenter'));
  const leave = (el: HTMLElement) => el.dispatchEvent(new MouseEvent('mouseleave'));

  it('CA-K3-1 : sans débordement, ni title ni classe de défilement au survol', async () => {
    box.scroll = 100;
    for (reduced of [false, true]) {
      const { el } = await setup();
      enter(el);
      expect(el.classList.contains('lc-truncate--scrolling')).toBe(false);
      expect(el.hasAttribute('title')).toBe(false);
      expect(animations).toHaveLength(0);
    }
  });

  it('CA-K3-2 : avec débordement, pose la variable et la classe au survol, les retire à la sortie', async () => {
    const { el } = await setup();
    expect(el.classList.contains('lc-truncate')).toBe(true);
    enter(el);
    expect(el.classList.contains('lc-truncate--scrolling')).toBe(true);
    expect(animations).toHaveLength(1);
    // 200 px à 40 px/s : 5 s par sens ; la dernière image clé revient à 0.
    expect(animations[0].keyframes.at(-2)).toMatchObject({ textIndent: '-200px' });
    expect(animations[0].keyframes.at(-1)).toMatchObject({ offset: 1, textIndent: '0px' });
    expect(el.hasAttribute('title')).toBe(false);
    leave(el);
    expect(el.classList.contains('lc-truncate--scrolling')).toBe(false);
    expect(animations[0].cancel).toHaveBeenCalled();
  });

  it('le focus clavier révèle aussi le texte ; il ne s\'arrête que quand survol et focus ont cessé', async () => {
    const { el } = await setup();
    const scrolling = () => el.classList.contains('lc-truncate--scrolling');
    el.dispatchEvent(new FocusEvent('focusin'));
    expect(scrolling()).toBe(true);
    enter(el);
    leave(el);
    expect(scrolling()).toBe(true);
    el.dispatchEvent(new FocusEvent('focusout'));
    expect(scrolling()).toBe(false);
  });

  it('CA-5 : vitesse et pause viennent des jetons, l\'objet de l\'élément l\'emporte', async () => {
    const { fixture, el } = await setup();
    enter(el);
    // aller 200/40 = 5 s, retour 5 s, deux pauses de 1,5 s
    expect(animations[0].options).toMatchObject({ duration: 13000, iterations: Infinity });
    leave(el);
    fixture.componentInstance.settings.set({ mode: 'once', speed: 100, pause: 500 });
    await fixture.whenStable();
    enter(el);
    // aller 2 s, retour 2 s, une pause de 0,5 s ; un seul passage
    expect(animations[1].options).toMatchObject({ duration: 4500, iterations: 1 });
  });

  it('CA-4 : un clic arrête le mode loop, un second le relance ; sortir le pointeur remet à zéro', async () => {
    const { el } = await setup();
    enter(el);
    el.click();
    expect(animations[0].cancel).toHaveBeenCalled();
    expect(el.classList.contains('lc-truncate--scrolling')).toBe(false);
    el.click();
    expect(animations).toHaveLength(2);
    expect(el.classList.contains('lc-truncate--scrolling')).toBe(true);
    el.click();
    leave(el);
    enter(el);
    expect(animations).toHaveLength(3);
  });

  it('hors mode loop, un clic ne change rien et le passage fini retire la classe', async () => {
    const { fixture, el } = await setup();
    fixture.componentInstance.settings.set({ mode: 'back-and-forth' });
    await fixture.whenStable();
    enter(el);
    el.click();
    expect(animations).toHaveLength(1);
    expect(animations[0].cancel).not.toHaveBeenCalled();
    animations[0].finish();
    expect(el.classList.contains('lc-truncate--scrolling')).toBe(false);
  });

  it('sans jeton résolu, rien ne défile et la classe est retirée', async () => {
    const { el } = await setup();
    el.style.removeProperty('--lc-truncate-speed');
    enter(el);
    expect(animations).toHaveLength(0);
    expect(el.classList.contains('lc-truncate--scrolling')).toBe(false);
  });

  it('CA-K3-3 : mouvement réduit, pas de défilement ; title = texte entier seulement s\'il déborde', async () => {
    reduced = true;
    const { el } = await setup();
    enter(el);
    expect(el.classList.contains('lc-truncate--scrolling')).toBe(false);
    expect(el.title).toBe('Résidence des Tilleuls, bâtiment B, escalier 3');
    box.scroll = 100;
    enter(el);
    expect(el.hasAttribute('title')).toBe(false);
  });

  it('CA-K3-3 : le réglage est relu à chaque survol', async () => {
    const { el } = await setup();
    enter(el);
    expect(el.classList.contains('lc-truncate--scrolling')).toBe(true);
    leave(el);
    reduced = true;
    enter(el);
    expect(el.classList.contains('lc-truncate--scrolling')).toBe(false);
    expect(el.hasAttribute('title')).toBe(true);
    leave(el);
    reduced = false;
    enter(el);
    expect(el.classList.contains('lc-truncate--scrolling')).toBe(true);
    expect(el.hasAttribute('title')).toBe(false);
  });

  it('ne remplace pas un title posé par l\'utilisateur', async () => {
    const { el } = await setup();
    el.title = 'Mon titre';
    reduced = true;
    enter(el);
    expect(el.title).toBe('Mon titre');
  });

  it('mesure à l\'arrêt : la classe de défilement est retirée pendant la mesure, puis reposée', async () => {
    const { el } = await setup();
    enter(el);
    const seen: boolean[] = [];
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(() => {
      seen.push(el.classList.contains('lc-truncate--scrolling'));
      return box.scroll;
    });
    FakeResizeObserver.instances[0].trigger();
    expect(seen).toEqual([false]);
    expect(el.classList.contains('lc-truncate--scrolling')).toBe(true);
  });

  it('cesse de toucher un title que le consommateur a changé après la directive', async () => {
    reduced = true;
    const { el } = await setup();
    enter(el);
    expect(el.title).not.toBe('');
    el.title = 'Titre du consommateur';
    enter(el);
    expect(el.title).toBe('Titre du consommateur');
    box.scroll = 100;
    enter(el);
    expect(el.title).toBe('Titre du consommateur');
  });

  it('refait la mesure au redimensionnement, pendant le défilement', async () => {
    const { el } = await setup();
    enter(el);
    box.client = 250;
    FakeResizeObserver.instances[0].trigger();
    expect(animations.at(-1)!.keyframes.at(-2)).toMatchObject({ textIndent: '-50px' });
    box.client = 400;
    FakeResizeObserver.instances[0].trigger();
    expect(el.classList.contains('lc-truncate--scrolling')).toBe(false);
  });

  it('refait la mesure quand le texte change pendant le défilement', async () => {
    const { fixture, el } = await setup();
    enter(el);
    box.scroll = 100;
    fixture.componentInstance.text.set('Court');
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    expect(el.classList.contains('lc-truncate--scrolling')).toBe(false);
  });

  it('libère les observateurs à la destruction', async () => {
    const { fixture } = await setup();
    fixture.destroy();
    expect(FakeResizeObserver.instances[0].disconnect).toHaveBeenCalled();
  });
});
