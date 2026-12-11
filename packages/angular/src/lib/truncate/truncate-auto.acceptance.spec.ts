// Acceptation T1 de la spec 2026-12-textes-longs-et-alignement (§5.2, §9.1) : déclencheur `auto`, zone, un seul passage. Écrit d'après la spec, avant le code.
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcTruncateDirective } from './truncate.directive';

const LONG = 'Fuite d’eau dans le local technique du sous-sol';
const CONSUMER_TITLE = 'Titre du consommateur';

@Component({ imports: [LcTruncateDirective], template: `<span lcTruncate id="t">${LONG}</span>` })
class PlainHost {}

@Component({ imports: [LcTruncateDirective], template: `<div id="z" data-lc-truncate-zone><span lcTruncate id="t">${LONG}</span></div>` })
class ZoneHost {}

@Component({ imports: [LcTruncateDirective], template: `<a id="z" href="#cible" data-lc-truncate-zone><span lcTruncate id="t">${LONG}</span></a>` })
class LinkHost {}

@Component({ imports: [LcTruncateDirective], template: `<button id="z" type="button" data-lc-truncate-zone><span lcTruncate id="t">${LONG}</span></button>` })
class ButtonHost {}

@Component({ imports: [LcTruncateDirective], template: `<div id="z" tabindex="0"><span lcTruncate id="t">${LONG}</span></div>` })
class FocusableAncestorHost {}

@Component({
  imports: [LcTruncateDirective],
  template: `<div id="z1" data-lc-truncate-zone><span lcTruncate id="t1">${LONG}</span></div>
    <div id="z2" data-lc-truncate-zone><span lcTruncate id="t2">${LONG}</span></div>`,
})
class TwoZonesHost {}

/** Zone qui survit à son texte : les lignes d'un tableau sont recréées à chaque filtre, la zone non. */
@Component({ imports: [LcTruncateDirective], template: `<div id="z" data-lc-truncate-zone>@for (n of rows(); track n) {<span lcTruncate id="t">${LONG}</span>}</div>` })
class RecreatedHost {
  readonly rows = signal([1]);
}

@Component({ imports: [LcTruncateDirective], template: `<span lcTruncate id="t" title="${CONSUMER_TITLE}">${LONG}</span>` })
class TitledHost {}

@Component({ imports: [LcTruncateDirective], template: `<span [lcTruncate]="{ mode: 'loop' }" id="t">${LONG}</span>` })
class ExplicitLoopHost {}

@Component({ imports: [LcTruncateDirective], template: `<span [lcTruncate]="{ trigger: 'hover' }" id="t">${LONG}</span>` })
class ExplicitHoverHost {}

class FakeResizeObserver {
  static all: FakeResizeObserver[] = [];
  constructor(readonly callback: () => void) {
    FakeResizeObserver.all.push(this);
  }
  observe = vi.fn();
  disconnect = vi.fn();
}

class FakeIntersectionObserver {
  static all: FakeIntersectionObserver[] = [];
  constructor(readonly callback: (entries: { isIntersecting: boolean }[]) => void) {
    FakeIntersectionObserver.all.push(this);
  }
  observe = vi.fn();
  disconnect = vi.fn();
  emit(isIntersecting: boolean) {
    this.callback([{ isIntersecting }]);
  }
}

interface Played {
  keyframes: Keyframe[];
  options: KeyframeAnimationOptions;
  animation: { cancel: ReturnType<typeof vi.fn>; onfinish: (() => void) | null };
}
const played: Played[] = [];
/** Décalage final d'un passage, lu dans l'avant-dernière image clé (jsdom n'a pas `Element.animate`). */
const shiftOf = (index = -1): number => -parseFloat(String(played.at(index)!.keyframes.at(-2)!['textIndent']));

/** Appareil simulé : `fine` = `(hover: hover) and (pointer: fine)` (ordinateur) ; faux = tactile. */
const device = { reduced: false, fine: true };
const FINE_QUERY = '(hover: hover) and (pointer: fine)';

const SCROLL = 180;
const CLIENT = 100;
const OVERFLOW = SCROLL - CLIENT;

describe('lcTruncate : acceptation T1 (déclencheur auto)', () => {
  beforeEach(() => {
    device.reduced = false;
    device.fine = true;
    played.length = 0;
    FakeResizeObserver.all = [];
    FakeIntersectionObserver.all = [];
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(() => SCROLL);
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => CLIENT);
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)' ? device.reduced : query === FINE_QUERY ? device.fine : false,
      })),
    });
    Object.defineProperty(Element.prototype, 'animate', {
      configurable: true,
      writable: true,
      value: (keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
        const animation = { cancel: vi.fn(), onfinish: null as (() => void) | null };
        played.push({ keyframes, options, animation });
        return animation;
      },
    });
  });
  afterEach(() => {
    delete (Element.prototype as { animate?: unknown }).animate;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete (window as { matchMedia?: unknown }).matchMedia;
  });

  /** Monte le composant ; le jeton du thème vaut `auto` (la feuille du kit n'est pas chargée en jsdom), mode `loop`, pause courte. */
  async function mount<T>(host: new () => T, tokens: Record<string, string> = {}) {
    const fixture = TestBed.createComponent(host);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    applyTokens(root, tokens);
    const get = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
    return { fixture, root, get, text: get('t') };
  }
  /** Jetons du thème posés en ligne sur chaque texte (`[id^="t"]`) ; à rappeler pour un texte créé après le montage. */
  function applyTokens(root: HTMLElement, tokens: Record<string, string> = {}) {
    for (const el of Array.from(root.querySelectorAll<HTMLElement>('[id^="t"]'))) {
      el.style.setProperty('--lc-truncate-trigger', 'auto');
      el.style.setProperty('--lc-truncate-mode', 'loop');
      el.style.setProperty('--lc-truncate-speed', '40');
      el.style.setProperty('--lc-truncate-pause', '1500ms');
      for (const [name, value] of Object.entries(tokens)) el.style.setProperty(name, value);
    }
  }
  const mouseenter = (el: Element) => el.dispatchEvent(new MouseEvent('mouseenter'));
  const mouseleave = (el: Element) => el.dispatchEvent(new MouseEvent('mouseleave'));
  const focusin = (el: Element) => el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  const focusout = (el: Element) => el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
  const intersect = (value: boolean, index = 0) => FakeIntersectionObserver.all[index].emit(value);
  const settle = () => new Promise<void>((resolve) => setTimeout(resolve));

  // CA-1 : pointeur fin, défilement au survol et au focus de la zone, retour à 0 à la sortie.
  describe('CA-1 pointeur fin', () => {
    it('CA-1 : le survol du texte sans zone le fait défiler jusqu au débordement, la sortie le ramène au début', async () => {
      const { text } = await mount(PlainHost);
      const before = Array.from(text.classList);
      mouseenter(text);
      expect(played).toHaveLength(1);
      expect(shiftOf()).toBe(OVERFLOW);
      expect(text.classList.contains('lc-truncate--scrolling')).toBe(true);
      mouseleave(text);
      expect(played[0].animation.cancel).toHaveBeenCalled();
      expect(Array.from(text.classList)).toEqual(before);
    });

    it('CA-1 : le survol de la zone (pas du texte) le fait défiler, la sortie de la zone l arrête', async () => {
      const { get, text } = await mount(ZoneHost);
      mouseenter(get('z'));
      expect(shiftOf()).toBe(OVERFLOW);
      expect(text.classList.contains('lc-truncate--scrolling')).toBe(true);
      mouseleave(get('z'));
      expect(played[0].animation.cancel).toHaveBeenCalled();
      expect(text.classList.contains('lc-truncate--scrolling')).toBe(false);
    });

    it('CA-1 : le focus clavier de la zone le fait défiler, la perte du focus l arrête', async () => {
      const { get, text } = await mount(ZoneHost);
      focusin(get('z'));
      expect(shiftOf()).toBe(OVERFLOW);
      focusout(get('z'));
      expect(played[0].animation.cancel).toHaveBeenCalled();
      expect(text.classList.contains('lc-truncate--scrolling')).toBe(false);
    });

    it('CA-1 : à pointeur fin, entrer à l écran ne lance rien', async () => {
      await mount(PlainHost);
      intersect(true);
      expect(played).toHaveLength(0);
    });
  });

  // CA-2 : sans survol, un seul passage à l'entrée à l'écran.
  describe('CA-2 tactile', () => {
    beforeEach(() => {
      device.fine = false;
    });

    it('CA-2 : entrée à l écran, un seul passage de 0 jusqu au débordement', async () => {
      await mount(PlainHost);
      intersect(true);
      expect(played).toHaveLength(1);
      expect(shiftOf()).toBe(OVERFLOW);
    });

    it('CA-2 : once imposé malgré truncate.mode: loop du thème', async () => {
      await mount(PlainHost);
      intersect(true);
      expect(played[0].options.iterations).toBe(1);
    });

    it('CA-2 : un mode posé explicitement sur l élément l emporte (loop)', async () => {
      await mount(ExplicitLoopHost);
      intersect(true);
      expect(played[0].options.iterations).toBe(Infinity);
    });

    it('CA-2 : un rappel du ResizeObserver ou du MutationObserver ne rejoue pas, pendant le passage', async () => {
      const { text } = await mount(PlainHost);
      intersect(true);
      FakeResizeObserver.all.forEach((o) => o.callback());
      text.textContent = 'Un texte différent mais encore trop long pour la boîte';
      await settle();
      expect(played).toHaveLength(1);
    });

    it('CA-2 : un rappel des observateurs ne rejoue pas non plus après la fin du passage', async () => {
      const { text } = await mount(PlainHost);
      intersect(true);
      played[0].animation.onfinish?.();
      FakeResizeObserver.all.forEach((o) => o.callback());
      text.textContent = 'Un texte différent mais encore trop long pour la boîte';
      await settle();
      expect(played).toHaveLength(1);
      expect(text.classList.contains('lc-truncate--scrolling')).toBe(false);
    });

    it('CA-2 : sorti puis ramené à l écran, il refait une passe', async () => {
      await mount(PlainHost);
      intersect(true);
      played[0].animation.onfinish?.();
      intersect(false);
      intersect(true);
      expect(played).toHaveLength(2);
      expect(shiftOf()).toBe(OVERFLOW);
    });

    it('CA-2 : le survol et le focus ne lancent rien sans pointeur fin', async () => {
      const { get } = await mount(ZoneHost);
      mouseenter(get('z'));
      focusin(get('z'));
      expect(played).toHaveLength(0);
    });

    it('CA-2 : un texte qui tient ne bouge pas à l entrée à l écran', async () => {
      vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(() => CLIENT);
      await mount(PlainHost);
      intersect(true);
      expect(played).toHaveLength(0);
    });

    it('CA-2 : l IntersectionObserver n est pas créé pour un déclencheur hover explicite', async () => {
      await mount(ExplicitHoverHost);
      expect(FakeIntersectionObserver.all).toHaveLength(0);
    });
  });

  // CA-3 : mouvement réduit.
  describe('CA-3 mouvement réduit', () => {
    beforeEach(() => {
      device.reduced = true;
    });

    it('CA-3 : rien ne bouge au survol et le title vaut le texte entier quand il déborde', async () => {
      const { get, text } = await mount(ZoneHost);
      mouseenter(get('z'));
      expect(played).toHaveLength(0);
      expect(text.getAttribute('title')).toBe(LONG);
    });

    it('CA-3 : rien ne bouge à l entrée à l écran sur tactile', async () => {
      device.fine = false;
      await mount(PlainHost);
      intersect(true);
      expect(played).toHaveLength(0);
    });

    it('CA-3 : un texte qui tient n a pas de title', async () => {
      vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(() => CLIENT);
      const { text } = await mount(PlainHost);
      mouseenter(text);
      expect(text.hasAttribute('title')).toBe(false);
    });

    it('CA-3 : le title de l application n est jamais modifié', async () => {
      const { text } = await mount(TitledHost);
      mouseenter(text);
      FakeResizeObserver.all.forEach((o) => o.callback());
      mouseleave(text);
      expect(text.getAttribute('title')).toBe(CONSUMER_TITLE);
    });
  });

  // CA-4 au niveau de la directive : la zone.
  describe('CA-4 zone de déclenchement', () => {
    it('CA-4 : la zone est l ancêtre portant data-lc-truncate-zone, cherchée après le premier rendu (vue créée plus tard)', async () => {
      const { fixture, root, get } = await mount(RecreatedHost);
      fixture.componentInstance.rows.set([2]);
      fixture.detectChanges();
      await fixture.whenStable();
      applyTokens(root);
      mouseenter(get('z'));
      expect(played).toHaveLength(1);
    });

    it('CA-4 : un ancêtre focalisable sans l attribut n est pas une zone', async () => {
      const { get } = await mount(FocusableAncestorHost);
      mouseenter(get('z'));
      focusin(get('z'));
      expect(played).toHaveLength(0);
    });

    it('CA-4 : le survol d une zone ne fait défiler que ses textes', async () => {
      const { get } = await mount(TwoZonesHost);
      mouseenter(get('z1'));
      expect(played).toHaveLength(1);
      mouseleave(get('z1'));
      mouseenter(get('z2'));
      expect(played).toHaveLength(2);
    });

    for (const [name, host] of [['lien', LinkHost], ['bouton', ButtonHost]] as const) {
      it(`CA-4 : un clic dans une zone ${name} n arrête pas le défilement et n appelle pas preventDefault`, async () => {
        const { get, text } = await mount(host);
        mouseenter(get('z'));
        for (const target of [text, get('z')]) {
          const click = new MouseEvent('click', { bubbles: true, cancelable: true });
          target.dispatchEvent(click);
          expect(click.defaultPrevented).toBe(false);
        }
        expect(played).toHaveLength(1);
        expect(played[0].animation.cancel).not.toHaveBeenCalled();
        expect(text.classList.contains('lc-truncate--scrolling')).toBe(true);
      });
    }
  });

  // CA-15 : le texte reste dans le DOM.
  describe('CA-15 texte entier lisible', () => {
    it('CA-15 : textContent garde le texte entier pendant le défilement et en mouvement réduit', async () => {
      const { get, text } = await mount(ZoneHost);
      mouseenter(get('z'));
      expect(text.textContent).toBe(LONG);
      mouseleave(get('z'));
      device.reduced = true;
      mouseenter(get('z'));
      expect(text.textContent).toBe(LONG);
      expect(text.hasAttribute('aria-label')).toBe(false);
    });
  });

  // CA-17 : écouteurs de zone retirés.
  describe('CA-17 destruction', () => {
    it('CA-17 : une directive détruite ne réagit plus au survol ni au focus de sa zone (zone qui survit)', async () => {
      const { fixture, get } = await mount(RecreatedHost);
      const zone = get('z');
      fixture.componentInstance.rows.set([]);
      fixture.detectChanges();
      await fixture.whenStable();
      mouseenter(zone);
      focusin(zone);
      expect(played).toHaveLength(0);
    });

    it('CA-17 : après la destruction du composant, la zone ne lance plus rien', async () => {
      const { fixture, get } = await mount(ZoneHost);
      const zone = get('z');
      fixture.destroy();
      mouseenter(zone);
      focusin(zone);
      expect(played).toHaveLength(0);
    });
  });
});
