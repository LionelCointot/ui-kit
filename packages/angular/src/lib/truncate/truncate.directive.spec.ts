import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcTruncateDirective, type LcTruncateSettings } from './truncate.directive';

@Component({
  imports: [LcTruncateDirective],
  template: `<span [lcTruncate]="settings()">{{ text() }}</span>`,
})
class HostComponent {
  readonly text = signal('Résidence des Tilleuls, bâtiment B, escalier 3');
  readonly settings = signal<LcTruncateSettings | ''>('');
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

class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  readonly observe = vi.fn();
  readonly disconnect = vi.fn();
  constructor(private readonly callback: (entries: { isIntersecting: boolean }[]) => void) {
    FakeIntersectionObserver.instances.push(this);
  }
  show(isIntersecting: boolean): void {
    this.callback([{ isIntersecting }]);
  }
}

describe('LcTruncateDirective', () => {
  let box: { scroll: number; client: number };
  let reduced: boolean;
  let animations: FakeAnimation[];

  beforeEach(() => {
    document.documentElement.style.setProperty('--lc-truncate-trigger', 'hover'); // posé : un jeton absent ne doit pas compter ici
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
    document.documentElement.style.removeProperty('--lc-truncate-trigger');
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
    // Le setup des tests pose les jetons sur la racine : on retire celui-ci là aussi, le temps du test.
    const root = document.documentElement.style;
    const speed = root.getPropertyValue('--lc-truncate-speed');
    el.style.removeProperty('--lc-truncate-speed');
    root.removeProperty('--lc-truncate-speed');
    try {
      enter(el);
      expect(animations).toHaveLength(0);
      expect(el.classList.contains('lc-truncate--scrolling')).toBe(false);
    } finally {
      root.setProperty('--lc-truncate-speed', speed);
    }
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

  describe('trigger visible (CA-11, CA-12)', () => {
    const scrolling = (el: HTMLElement) => el.classList.contains('lc-truncate--scrolling');
    const observer = () => FakeIntersectionObserver.instances[0];

    beforeEach(() => {
      FakeIntersectionObserver.instances = [];
      vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
    });
    async function setupVisible(settings: LcTruncateSettings | '' = '') {
      const result = await setup();
      result.el.style.setProperty('--lc-truncate-trigger', 'visible');
      result.fixture.componentInstance.settings.set(settings);
      await result.fixture.whenStable();
      return result;
    }

    it('CA-11 : défile sans pointeur ni focus quand l\'élément est visible, s\'arrête quand il sort, repart quand il revient', async () => {
      const { el } = await setupVisible();
      expect(observer().observe).toHaveBeenCalledWith(el);
      expect(scrolling(el)).toBe(false);
      observer().show(true);
      expect(scrolling(el)).toBe(true);
      expect(animations).toHaveLength(1);
      observer().show(false);
      expect(scrolling(el)).toBe(false);
      expect(animations[0].cancel).toHaveBeenCalled();
      observer().show(true);
      expect(animations).toHaveLength(2);
      expect(scrolling(el)).toBe(true);
    });

    it('CA-11 : le mode reste celui réglé (once : un passage)', async () => {
      const { el } = await setupVisible({ mode: 'once' });
      observer().show(true);
      expect(animations[0].options).toMatchObject({ iterations: 1 });
      animations[0].finish();
      expect(scrolling(el)).toBe(false);
    });

    it('CA-11 : en loop, un clic arrête, un second relance, et sortir le pointeur ne relance pas', async () => {
      const { el } = await setupVisible();
      observer().show(true);
      el.click();
      expect(scrolling(el)).toBe(false);
      enter(el);
      leave(el);
      expect(scrolling(el)).toBe(false);
      el.click();
      expect(scrolling(el)).toBe(true);
    });

    it('CA-11 : avec hover (défaut), la visibilité ne déclenche rien', async () => {
      const { el } = await setup();
      observer()?.show(true);
      expect(scrolling(el)).toBe(false);
      enter(el);
      expect(scrolling(el)).toBe(true);
    });

    it('CA-12 : l\'entrée de l\'élément l\'emporte sur le thème, dans les deux sens', async () => {
      const { fixture, el } = await setupVisible({ trigger: 'hover' });
      observer().show(true);
      expect(scrolling(el)).toBe(false);
      el.style.setProperty('--lc-truncate-trigger', 'hover');
      fixture.componentInstance.settings.set({ trigger: 'visible' });
      await fixture.whenStable();
      observer().show(false);
      observer().show(true);
      expect(scrolling(el)).toBe(true);
    });

    it('CA-12 : le jeton passe à hover pendant le défilement : la sortie de l\'écran l\'arrête quand même', async () => {
      const { el } = await setupVisible();
      observer().show(true);
      expect(scrolling(el)).toBe(true);
      el.style.setProperty('--lc-truncate-trigger', 'hover');
      observer().show(false);
      expect(scrolling(el)).toBe(false);
      expect(animations[0].cancel).toHaveBeenCalled();
      observer().show(true);
      expect(scrolling(el)).toBe(false);
    });

    it('CA-12 : un jeton inconnu vaut hover', async () => {
      const { el } = await setup();
      el.style.setProperty('--lc-truncate-trigger', 'always');
      observer().show(true);
      expect(scrolling(el)).toBe(false);
    });

    it('CA-12 : mouvement réduit ou texte qui tient, rien ne bouge', async () => {
      const { el } = await setupVisible();
      reduced = true;
      observer().show(true);
      expect(scrolling(el)).toBe(false);
      expect(el.title).not.toBe('');
      reduced = false;
      box.scroll = 100;
      observer().show(false);
      observer().show(true);
      expect(scrolling(el)).toBe(false);
      expect(animations).toHaveLength(0);
    });

    it('sans IntersectionObserver, visible se comporte comme hover', async () => {
      vi.unstubAllGlobals();
      vi.stubGlobal('ResizeObserver', FakeResizeObserver);
      vi.stubGlobal('matchMedia', () => ({ matches: false }));
      const { el } = await setupVisible();
      expect(scrolling(el)).toBe(false);
      enter(el);
      expect(scrolling(el)).toBe(true);
    });

    it('libère l\'observateur à la destruction', async () => {
      const { fixture } = await setupVisible();
      fixture.destroy();
      expect(observer().disconnect).toHaveBeenCalled();
    });
  });
});
