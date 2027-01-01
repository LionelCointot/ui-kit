import { BreakpointObserver } from '@angular/cdk/layout';
import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { Component, ElementRef, inject, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet, type Routes } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { LcAppShellComponent } from '../app-shell/app-shell.component';
import { LcPageNav } from './page-nav.service';
import { PHOTO_WHOLE_MAX } from './page-photo';
import { ORIGIN_LINK_WAIT_MS } from './page-transitions.directive';

// Logique de la copie et du sens, sous jsdom avec `Element.animate` simulé (les durées et le rendu réel sont dans tools/qa/page-transitions-browser.mjs).
@Component({ template: '<h1 tabindex="-1">Page A</h1><input id="champ" name="champ"><audio id="son" autoplay></audio><a id="vers-b" href="/a/b">B</a>' })
class PageA {}
@Component({ template: '<h1 tabindex="-1">Page B</h1>' })
class PageB {}
/** Liste rendue après une réponse d'API : son lien `#vers-b` n'existe qu'au `release()` du test. */
let release: () => void = () => {};
@Component({ template: '<h1 tabindex="-1">Page tardive</h1>' })
class PageLate {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    release = () => {
      const link = document.createElement('a');
      link.id = 'vers-b';
      link.href = '/a/b';
      link.addEventListener('click', (event) => event.preventDefault());
      host.append(link);
    };
  }
}
@Component({ template: '<h1 tabindex="-1">Page fixe</h1><button type="button" id="fixe" style="position: fixed">+</button>' })
class PageFixed {}
const routes: Routes = [
  { path: 'fixe', component: PageFixed },
  { path: 'late', component: PageLate },
  { path: 'a', component: PageA },
  { path: 'a/b', component: PageB },
  { path: 'c', component: PageB },
  { path: 'plain', component: PageB, data: { lcPageTransition: false } },
  { path: 'own', component: PageB, data: { lcOwnFocus: true } },
];

@Component({
  imports: [LcAppShellComponent, RouterOutlet],
  template: '<lc-app-shell navMode="none"><router-outlet /></lc-app-shell>',
})
class Host {}

/** Contenu hors page avant l'outlet (K1) : ni copié ni animé. */
@Component({
  imports: [LcAppShellComponent, RouterOutlet],
  template: '<lc-app-shell navMode="none"><div id="bandeau">Bandeau</div><router-outlet /></lc-app-shell>',
})
class HostWithBanner {}
/** Outlet qui n'est pas un enfant direct de `<main>` : aucune page animée. */
@Component({
  imports: [LcAppShellComponent, RouterOutlet],
  template: '<lc-app-shell navMode="none"><div><router-outlet /></div></lc-app-shell>',
})
class HostNestedOutlet {}

interface Played { target: Element; keyframes: Keyframe[]; finish: () => void }

describe('lcPageTransitions : copie figée et sens', () => {
  let played: Played[];
  let pause: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    played = [];
    (Element.prototype as { animate?: unknown }).animate = function (this: Element, keyframes: Keyframe[]) {
      let finish!: () => void;
      const finished = new Promise<void>((resolve) => { finish = resolve; });
      played.push({ target: this, keyframes, finish });
      return { finished, cancel() {}, playState: 'running' };
    };
    pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const [name, value] of Object.entries({ '--lc-page-stack-duration': '300ms', '--lc-page-stack-easing': 'ease', '--lc-page-stack-recede': '30%' })) document.documentElement.style.setProperty(name, value);
  });
  afterEach(() => {
    delete (Element.prototype as { animate?: unknown }).animate;
    document.documentElement.removeAttribute('style');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function setup(host: Type<unknown> = Host) {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideLocationMocks(), { provide: BreakpointObserver, useValue: { observe: () => new BehaviorSubject({ matches: true, breakpoints: {} }) } }],
    });
    const fixture = TestBed.createComponent(host);
    const router = TestBed.inject(Router);
    const root = fixture.nativeElement as HTMLElement;
    const destroy = () => fixture.destroy();
    router.setUpLocationChangeListener();
    const back = async () => { TestBed.inject(Location).back(); await new Promise((resolve) => setTimeout(resolve)); await fixture.whenStable(); await new Promise((resolve) => setTimeout(resolve, 20)); };
    const go = async (url: string) => { await router.navigateByUrl(url); await fixture.whenStable(); fixture.detectChanges(); await new Promise((resolve) => setTimeout(resolve, 20)); };
    return { root, go, back, destroy };
  }
  /** Clique un lien posé dans `parent` (classe ou balise), sans navigation propre. */
  function click(root: HTMLElement, parent: string, href = '/c'): MouseEvent {
    const box = parent.startsWith('.') ? root.querySelector(parent)! : root.appendChild(document.createElement('div'));
    if (!parent.startsWith('.')) box.setAttribute(parent, '');
    const link = box.appendChild(document.createElement('a'));
    link.href = href;
    link.addEventListener('click', (event) => event.preventDefault());
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    return event;
  }
  const translateOf = (animation: Played, index: number) => String(animation.keyframes[index]['translate']);

  it('la copie est inert, aria-hidden, sans id ni name, médias mis en pause sans lecture automatique, et elle est retirée à la fin de sa sortie', async () => {
    const { root, go } = await setup();
    await go('/a');
    await go('/a/b');
    const copy = root.querySelector<HTMLElement>('[data-lc-page-copy]')!;
    expect(copy.hasAttribute('inert')).toBe(true);
    expect(copy.getAttribute('aria-hidden')).toBe('true');
    expect(copy.style.position).toBe('fixed');
    expect(copy.querySelector('h1')?.textContent).toBe('Page A');
    expect(copy.querySelectorAll('[id], [name]').length).toBe(0);
    expect(copy.querySelector('audio')?.hasAttribute('autoplay')).toBe(false);
    expect(pause).toHaveBeenCalled();
    played.find((animation) => copy.contains(animation.target))!.finish();
    await Promise.resolve();
    expect(root.querySelector('[data-lc-page-copy]')).toBeNull();
  });

  it('avancer puis reculer : empilement, entrée depuis la largeur de <main> en pixels, sortie reculée de page.stack-recede', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 800, height: 600, top: 0, left: 0, right: 800, bottom: 600, x: 0, y: 0, toJSON() {} });
    const { root, go } = await setup();
    await go('/a');
    await go('/a/b');
    const copy = root.querySelector('[data-lc-page-copy]')!;
    const exit = played.find((animation) => copy.contains(animation.target))!;
    const enter = played.find((animation) => !copy.contains(animation.target) && animation.keyframes.some((keyframe) => 'translate' in keyframe))!;
    expect([translateOf(exit, 1), translateOf(enter, 0)]).toEqual(['-30% 0', '800px 0']);
    played.length = 0;
    click(root, 'lcPageBack', '/autre');
    await go('/c');
    expect([translateOf(played[1], 1), translateOf(played[0], 0)].sort()).toEqual(['-30% 0', '800px 0']);
  });

  it.each(['(min-width)', 'max-width'])('%s : un lien du contenu empile, quel que soit le niveau ; un lien de l\'en-tête du cadre est immédiat', async (media) => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes(media) }));
    const { root, go } = await setup();
    await go('/a/b');
    played.length = 0;
    await go('/c'); // moins profonde, sans geste de retour : on avance
    expect(translateOf(played[0], 1)).toBe('0 0');
    click(root, '.lc-shell__header', '/a');
    played.length = 0;
    await go('/a');
    expect(played).toEqual([]);
  });

  it('lien d\'un [lcPageBack] vers la page d\'avant : revient dans l\'historique au lieu d\'empiler ; vers une autre : back', async () => {
    const { root, go } = await setup();
    await go('/a');
    await go('/a/b');
    const nav = TestBed.inject(LcPageNav);
    const back = vi.spyOn(nav, 'back').mockResolvedValue(true);
    expect(click(root, 'lcPageBack', '/a').defaultPrevented).toBe(true);
    expect(back).toHaveBeenCalledOnce();
    click(root, 'lcPageBack', '/c');
    await go('/c');
    expect(nav.direction()).toBe('back');
    expect(back).toHaveBeenCalledOnce();
  });

  it('[lcPageBack] vers la page d\'avant, nue ou avec sa ?query : revient dans l\'historique, le filtre est retrouvé ; une autre ?query suit son lien', async () => {
    const { root, go } = await setup();
    await go('/a?page=2');
    await go('/a/b');
    const back = vi.spyOn(TestBed.inject(LcPageNav), 'back').mockResolvedValue(true);
    click(root, 'lcPageBack', '/a?page=3');
    expect(back).not.toHaveBeenCalled();
    click(root, 'lcPageBack', '/a');
    click(root, 'lcPageBack', '/a?page=2');
    expect(back).toHaveBeenCalledTimes(2);
  });

  it.each([['aller puis retour', '/a', '/a/b'], ['retour puis aller', '/a/b', '/a']])('%s en plein mouvement : les deux pages et le voile repartent de l\'affiché, sur le chemin restant', async (name, first, second) => {
    const timings: { target: Element; duration?: number }[] = [];
    (Element.prototype as { animate?: unknown }).animate = function (this: Element, keyframes: Keyframe[]) {
      const target = this;
      played.push({ target, keyframes, finish() {} });
      return { finished: new Promise<void>(() => {}), cancel() {}, effect: { getTiming: () => ({ duration: 500 }), getComputedTiming: () => ({ progress: 0.6 }), updateTiming: ({ duration }: { duration: number }) => timings.push({ target, duration }) } };
    };
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      const style = real(element, pseudo);
      if (element.parentElement?.hasAttribute('data-lc-page-copy')) Object.defineProperty(style, 'translate', { value: '111px 0px', configurable: true });
      if (element.getAttribute('data-lc-page-veil') === '') Object.defineProperty(style, 'opacity', { value: '0.07', configurable: true });
      return style;
    });
    const { root, go } = await setup();
    await go(first);
    const forward = name === 'aller puis retour';
    const move = async (url: string, back: boolean) => {
      if (back) click(root, 'lcPageBack', '/autre');
      await go(url);
    };
    await move(second, !forward);
    played.length = timings.length = 0;
    await move(first, forward);
    const veil = played.find((animation) => (animation.target as HTMLElement).hasAttribute('data-lc-page-veil'))!;
    const live = played.find((animation) => animation !== veil && !animation.target.closest('[data-lc-page-copy]'))!;
    expect([live.keyframes[0]['translate'], veil.keyframes[0]['opacity']]).toEqual(['111px 0px', '0.07']);
    expect(timings.map(({ duration }) => duration)).toEqual([300, 300, 300]); // 60 % du chemin à refaire
  });

  it.each([['data: lcPageTransition false', '/plain', {}], ['skipLocationChange', '/a/b', { skipLocationChange: true }]])('%s : les marques d\'arrivée ne sont pas touchées', async (_, url, extras) => {
    const { root, go } = await setup();
    await go('/a');
    const main = root.querySelector('main')!;
    main.setAttribute('data-lc-page-entry', 'fade');
    await TestBed.inject(Router).navigateByUrl(url, extras);
    await go(url);
    expect(main.getAttribute('data-lc-page-entry')).toBe('fade');
  });

  it('empilement : un fixed de la page qui arrive est pris dans la page, puis rendu', async () => {
    const { root, go } = await setup();
    await go('/a');
    await go('/fixe');
    const button = root.querySelector<HTMLElement>('#fixe')!;
    expect(button.style.position).toBe('absolute');
    played.forEach((animation) => animation.finish());
    await new Promise((resolve) => setTimeout(resolve));
    expect(button.style.position).toBe('fixed');
  });

  it('changement de rubrique : immédiat, ni copie, ni voile, ni fondu, aucun délai pour les cascades (CA-21)', async () => {
    const { root, go } = await setup();
    await go('/a');
    await go('/a/b'); // une transition en cours
    click(root, '.lc-shell__header');
    played.length = 0;
    await go('/c');
    expect(played).toEqual([]);
    expect(root.querySelector('[data-lc-page-copy], [data-lc-page-veil]')).toBeNull();
    expect(root.querySelector('main')!.style.getPropertyValue('--lc-page-fade-delay')).toBe('');
  });

  it('au retour la copie passe devant le voile, la page qui revient dessous (CA-7)', async () => {
    const { root, go, back } = await setup();
    await go('/a');
    await go('/a/b');
    await back();
    const page = root.querySelector<HTMLElement>('main > ng-component')!;
    expect([page.style.zIndex, root.querySelector<HTMLElement>('[data-lc-page-veil]')!.style.zIndex, root.querySelector<HTMLElement>('[data-lc-page-copy]')!.style.zIndex]).toEqual(['1', '2', '3']);
  });

  it('second clic au même endroit dans les 300 ms : avalé ; ailleurs ou au clavier : non (CA-23)', async () => {
    const { root, go } = await setup();
    await go('/a');
    const tap = (x: number, detail = 1) => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: 100, detail });
      root.querySelector('main')!.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(tap(100)).toBe(false);
    await go('/a/b');
    expect(tap(110)).toBe(true);
    expect(tap(200)).toBe(false);
    expect(tap(100, 0)).toBe(false);
  });

  it('retour déjà animé par le navigateur : ni copie ni animation, le focus suit', async () => {
    const { root, go, back } = await setup();
    await go('/a');
    await go('/a/b');
    await new Promise((resolve) => setTimeout(resolve));
    played.length = 0;
    window.dispatchEvent(Object.assign(new PopStateEvent('popstate'), { hasUAVisualTransition: true }));
    await back();
    expect(played).toEqual([]);
    expect(root.querySelector('[data-lc-page-copy], [data-lc-page-veil]')).toBeNull();
    expect(document.activeElement).toBe(root.querySelector('ng-component h1'));
  });

  it('mouvement réduit : tout changement de page est un fondu, opacité seule, sans voile (n° 43)', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }));
    const { root, go } = await setup();
    await go('/a');
    await go('/a/b'); // niveau différent : empilement sans la préférence
    expect(root.querySelector('[data-lc-page-copy]')).not.toBeNull();
    expect(root.querySelector('[data-lc-page-veil]')).toBeNull();
    expect(played.length).toBeGreaterThan(0);
    expect(played.every((animation) => animation.keyframes.every((keyframe) => Object.keys(keyframe).join() === 'opacity'))).toBe(true);
  });

  it('sans copie à jouer (même chemin, ?query) : rien ne s\'anime', async () => {
    const { go } = await setup();
    await go('/a');
    played.length = 0;
    await go('/a?x=1');
    expect(played.length).toBe(0);
  });

  it('téléphone (stack) : le voile finit à page.stack-dim, au-dessus de la page courante ; la page quittée est sous la nouvelle', async () => {
    document.documentElement.style.setProperty('--lc-page-stack-dim', '0.12');
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('max-width') }));
    const { root, go } = await setup();
    await go('/a');
    await go('/a/b');
    const veil = root.querySelector<HTMLElement>('[data-lc-page-veil]')!;
    const dim = played.find((animation) => animation.target === veil)!;
    expect(dim.keyframes).toEqual([{ opacity: 0 }, { opacity: 0.12 }]);
    expect(veil.style.zIndex).toBe('2');
    expect(root.querySelector<HTMLElement>('[data-lc-page-copy]')!.style.zIndex).toBe('1');
  });

  it('rafale : une nouvelle navigation retire les copies et le voile de la précédente', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('max-width') }));
    const { root, go } = await setup();
    await go('/a');
    await go('/a/b');
    await go('/a');
    expect(root.querySelectorAll('[data-lc-page-copy]').length).toBe(1); // celle de la navigation précédente est retirée, pas laissée finir
    expect(root.querySelectorAll('[data-lc-page-veil]').length).toBe(1);
    played.forEach((animation) => animation.finish());
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(root.querySelector('[data-lc-page-copy], [data-lc-page-veil]')).toBeNull();
  });

  it('une 2e navigation vers une route sans transition retire la copie et le voile restants', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('max-width') }));
    const { root, go } = await setup();
    await go('/a');
    await go('/a/b');
    expect(root.querySelector('[data-lc-page-copy]')).not.toBeNull();
    await go('/plain');
    expect(root.querySelector('[data-lc-page-copy], [data-lc-page-veil]')).toBeNull();
  });

  it('la page quittée encore en entrée : sa copie repart de la position et de l\'opacité affichées', async () => {
    (Element.prototype as { getAnimations?: unknown }).getAnimations = () => [{}]; // jsdom n'en a pas ; retiré après le test
    for (const name of ['CSSAnimation', 'CSSTransition']) vi.stubGlobal(name, class {}); // lus par le guet d'arrivée
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({ translate: '120px 0px', opacity: '0.4', getPropertyValue: () => '' } as unknown as CSSStyleDeclaration);
    const { root, go } = await setup();
    await go('/a');
    await go('/a/b');
    const copy = root.querySelector('[data-lc-page-copy]')!;
    const exit = played.find((animation) => copy.contains(animation.target))!;
    expect([exit.keyframes[0]['translate'], exit.keyframes[0]['opacity']]).toEqual(['120px 0px', '0.4']);
    delete (Element.prototype as { getAnimations?: unknown }).getAnimations;
  });

  it('un hôte de page inline (ng-component) devient block pendant la transition', async () => {
    const { root, go } = await setup();
    await go('/a');
    await go('/a/b');
    const page = [...root.querySelector('main')!.children].find((el) => el.localName === 'ng-component') as HTMLElement;
    const entering = played.find((animation) => animation.target === page)!;
    expect(entering).toBeDefined();
    expect(page.style.display).toBe('block');
  });

  it('navigation sans transition (skipLocationChange) : aucune copie, rien ne s\'anime', async () => {
    const { root, go } = await setup();
    await go('/a');
    played.length = 0;
    await TestBed.inject(Router).navigateByUrl('/a/b', { skipLocationChange: true });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(played.length).toBe(0);
    expect(root.querySelector('[data-lc-page-copy]')).toBeNull();
  });

  it('destruction : plus d\'écoute du routeur, aucune copie ne naît et rien ne joue à la navigation suivante', async () => {
    const { root, go, destroy } = await setup();
    await go('/a');
    played.length = 0;
    destroy();
    await go('/a/b'); // le routeur (racine) vit encore : seule la directive est détruite
    expect(played).toEqual([]);
    expect(root.querySelector('[data-lc-page-copy]')).toBeNull();
  });

  it('contenu placé avant le router-outlet : hors copie, jamais animé ; la page seule l\'est (CA-1)', async () => {
    const { root, go } = await setup(HostWithBanner);
    await go('/a');
    played.length = 0;
    await go('/a/b');
    const copy = root.querySelector<HTMLElement>('[data-lc-page-copy]')!;
    expect(copy.querySelector('#bandeau')).toBeNull();
    expect(copy.querySelector('h1')?.textContent).toBe('Page A');
    expect(played.some((animation) => animation.target.id === 'bandeau')).toBe(false);
    expect(played.some((animation) => animation.target.localName === 'ng-component')).toBe(true);
  });

  it('sans router-outlet enfant direct de <main> : aucune page, ni copie ni voile', async () => {
    const { root, go } = await setup(HostNestedOutlet);
    await go('/a');
    played.length = 0;
    await go('/a/b');
    expect(played.some((animation) => animation.target.localName === 'ng-component')).toBe(false);
    expect(root.querySelector('[data-lc-page-copy]')).toBeNull();
    expect(root.querySelector('[data-lc-page-veil]')).toBeNull();
    expect(played).toEqual([]);
  });

  it('focus : le h1 de la page entrante, sauf sur une route lcOwnFocus où le kit n\'y touche pas (CA-2)', async () => {
    const { root, go } = await setup();
    await go('/a');
    await go('/a/b');
    expect(document.activeElement).toBe(root.querySelector('ng-component h1'));
    (document.activeElement as HTMLElement).blur();
    await go('/own');
    expect(document.activeElement).toBe(document.body);
  });

  it('retour : le focus revient au lien cliqué qui avait ouvert la page quittée, sinon au h1 (CA-14)', async () => {
    const { root, go, back } = await setup();
    await go('/a');
    const link = () => root.querySelector<HTMLElement>('#vers-b')!;
    link().addEventListener('click', (event) => event.preventDefault());
    link().click();
    await go('/a/b');
    await back();
    expect(document.activeElement).toBe(link());
    // Navigation par programme (aucun clic) : repli sur le h1.
    await go('/a/b');
    await back();
    expect(document.activeElement).toBe(root.querySelector('ng-component h1'));
  });

  it('retour : un lien cliqué sans navigation ne vole pas le focus à une navigation par programme vers une autre URL (CA-14)', async () => {
    const { root, go, back } = await setup();
    await go('/a');
    const link = root.querySelector<HTMLElement>('#vers-b')!;
    link.addEventListener('click', (event) => event.preventDefault());
    link.click();
    await go('/c');
    await back();
    expect(document.activeElement).toBe(root.querySelector('ng-component h1'));
  });

  it('défilement : à la charge du kit tant qu\'il vit, au navigateur au rechargement et ensuite', async () => {
    const { destroy } = await setup();
    expect(history.scrollRestoration).toBe('manual');
    window.dispatchEvent(new Event('pagehide'));
    expect(history.scrollRestoration).toBe('auto');
    window.dispatchEvent(new Event('pageshow'));
    expect(history.scrollRestoration).toBe('manual');
    destroy();
    expect(history.scrollRestoration).toBe('auto');
  });

  it('rechargement : la main n\'est prise qu\'après `load`, sans quoi la place de la page rechargée est perdue', async () => {
    history.scrollRestoration = 'auto';
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    await setup();
    expect(history.scrollRestoration).toBe('auto');
    window.dispatchEvent(new Event('load'));
    await new Promise((resolve) => setTimeout(resolve));
    expect(history.scrollRestoration).toBe('manual');
  });

  it('retour vers une page sans son contenu : la photo laissée la couvre, et s\'en va quand il est là (§4)', async () => {
    const { root, go, back } = await setup();
    const frames = () => new Promise((resolve) => setTimeout(resolve, 50));
    await go('/late');
    root.querySelector('ng-component')!.append('Une longue liste relue après une réponse');
    await go('/a/b');
    played.forEach((animation) => animation.finish());
    await frames();
    await back();
    played.forEach((animation) => animation.finish());
    await frames();
    const page = root.querySelector<HTMLElement>('main > ng-component')!;
    const cover = () => root.querySelector('[data-lc-page-copy]');
    expect(cover()?.textContent).toContain('Une longue liste');
    expect(page.style.opacity).toBe('0');
    page.append('Une longue liste relue après une réponse');
    await frames();
    expect(cover()).toBeNull();
    expect(page.style.opacity).toBe('');
  });

  describe('la photo qui couvre, et l\'oubli', () => {
    const frames = () => new Promise((resolve) => setTimeout(resolve, 50));
    const TEXT = 'Une longue liste relue après une réponse';
    async function view() {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 800, height: 600, top: 0, left: 0, right: 800, bottom: 600, x: 0, y: 0, toJSON() {} });
      const shell = await setup();
      await shell.go('/late');
      shell.root.querySelector('ng-component')!.append(TEXT);
      const leave = async () => { await shell.go('/a/b'); played.forEach((animation) => animation.finish()); await frames(); };
      const main = shell.root.querySelector<HTMLElement>('main')!;
      const page = () => main.querySelector<HTMLElement>(':scope > ng-component')!;
      const cover = () => shell.root.querySelector('[data-lc-page-copy]');
      const back = async () => { await shell.back(); played.forEach((animation) => animation.finish()); await frames(); };
      return { ...shell, back, leave, main, page, cover };
    }
    const click = (target: Element, detail = 1) => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, detail });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const down = (target: Element) => target.dispatchEvent(new Event('pointerdown', { bubbles: true }));

    it('toucher la photo : elle part, et le clic qui suit est avalé une fois, pas celui du clavier', async () => {
      const { leave, back, page, cover } = await view();
      await leave();
      await back();
      expect(cover()).not.toBeNull();
      down(page());
      expect(cover()).toBeNull();
      expect(click(page(), 0)).toBe(false);
      expect(click(page())).toBe(true);
      expect(click(page())).toBe(false);
      down(page());
      expect(click(page())).toBe(false);
    });

    it('premier geste sur un squelette court : la photo part, la hauteur reste tenue jusqu\'au contenu', async () => {
      const { leave, back, main, page, cover } = await view();
      await leave();
      await back();
      expect(main.style.minHeight).toBe('600px');
      document.dispatchEvent(new Event('wheel'));
      expect(cover()).toBeNull();
      expect(page().style.opacity).toBe('');
      expect(main.style.minHeight).toBe('600px');
      page().append(TEXT);
      await frames();
      expect(main.style.minHeight).toBe('');
    });

    it.each([[10, true], [PHOTO_WHOLE_MAX, false]])('changement de rubrique, %i éléments de plus : la photo d\'une grande page n\'est pas gardée (le coût)', async (extra, kept) => {
      const { go, back, page, cover } = await view();
      page().insertAdjacentHTML('beforeend', '<i></i>'.repeat(extra + 1));
      TestBed.inject(LcPageNav).announce('section');
      await go('/a/b');
      await back();
      expect(!!cover()).toBe(kept);
    });

    it('forget() : photo, mémoire et retour proposé s\'en vont ; la page quittée ensuite n\'est ni photographiée ni rangée', async () => {
      const { leave, back, cover, root } = await view();
      const nav = TestBed.inject(LcPageNav);
      await leave();
      await back();
      expect(cover()).not.toBeNull();
      nav.forget();
      expect(cover()).toBeNull();
      expect([nav.previousUrl(), nav.backTarget().label]).toEqual([null, '']);
      await leave();
      expect(root.querySelector('[data-lc-page-copy], [data-lc-page-veil]')).toBeNull();
      expect(nav.previousUrl()).toBeNull();
      await back();
      expect(cover()).toBeNull();
    });
  });

  describe('retour : lien d\'origine rendu après la navigation (CA-18)', () => {
    /** Ouvre `/a/b` depuis le lien de `/late`, puis revient : la liste revenue n'a pas encore son lien. */
    async function backToLateList() {
      const view = await setup();
      await view.go('/late');
      release();
      view.root.querySelector<HTMLElement>('#vers-b')!.click();
      await view.go('/a/b');
      await view.back();
      return view.root;
    }

    it('le focus est d\'abord sur le h1, puis va au lien dès qu\'il apparaît', async () => {
      const root = await backToLateList();
      expect(document.activeElement).toBe(root.querySelector('ng-component h1'));
      release();
      await Promise.resolve();
      expect(document.activeElement).toBe(root.querySelector('#vers-b'));
    });

    it('un geste de l\'utilisateur avant l\'apparition : le focus reste où il est', async () => {
      const root = await backToLateList();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
      release();
      await Promise.resolve();
      expect(document.activeElement).toBe(root.querySelector('ng-component h1'));
    });

    it('la page a déplacé le focus elle-même avant l\'apparition : le lien ne le reprend pas', async () => {
      const root = await backToLateList();
      const field = document.createElement('input');
      root.append(field);
      field.focus();
      release();
      await Promise.resolve();
      expect(document.activeElement).toBe(field);
      field.remove();
    });

    it('destruction pendant l\'attente : un lien qui apparaît ensuite ne prend pas le focus', async () => {
      const view = await setup();
      await view.go('/late');
      release();
      view.root.querySelector<HTMLElement>('#vers-b')!.click();
      await view.go('/a/b');
      await view.back();
      const focus = vi.spyOn(HTMLElement.prototype, 'focus');
      view.destroy();
      release();
      await Promise.resolve();
      expect(focus).not.toHaveBeenCalled();
    });

    it('nouvelle navigation pendant l\'attente : observateur, minuterie et écouteurs sont retirés', async () => {
      const view = await setup();
      await view.go('/late');
      release();
      view.root.querySelector<HTMLElement>('#vers-b')!.click();
      await view.go('/a/b');
      await view.back();
      const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
      const clear = vi.spyOn(globalThis, 'clearTimeout');
      const remove = vi.spyOn(document, 'removeEventListener');
      await view.go('/c');
      expect(disconnect).toHaveBeenCalled();
      expect(clear).toHaveBeenCalled();
      expect(remove).toHaveBeenCalledWith('keydown', expect.any(Function), true);
    });

    it('rien après le délai : le focus reste sur le h1', async () => {
      const real = globalThis.setTimeout;
      let expire: () => void = () => {};
      vi.spyOn(globalThis, 'setTimeout').mockImplementation(((fn: () => void, ms?: number, ...args: unknown[]) => ms === ORIGIN_LINK_WAIT_MS ? ((expire = fn), 0) : real(fn, ms, ...args)) as typeof setTimeout);
      const root = await backToLateList();
      expire();
      release();
      await Promise.resolve();
      expect(document.activeElement).toBe(root.querySelector('ng-component h1'));
    });
  });
});
