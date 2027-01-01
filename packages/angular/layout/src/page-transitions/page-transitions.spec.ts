import { BreakpointObserver } from '@angular/cdk/layout';
import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { Component, ElementRef, inject, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, provideRouter, ResolveEnd, Router, RouterOutlet, type Routes } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { LcAppShellComponent } from '../app-shell/app-shell.component';
import { LcPageNav } from './page-nav.service';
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
const routes: Routes = [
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
    document.documentElement.style.setProperty('--lc-page-exit-offset', '16px');
    document.documentElement.style.setProperty('--lc-page-enter-offset', '26px');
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
    router.setUpLocationChangeListener(); // provideLocationMocks : sans écouteur, `Location.back()` n'atteint pas le routeur
    const nav = TestBed.inject(LcPageNav);
    const rendered = async () => { await fixture.whenStable(); fixture.detectChanges(); await new Promise((resolve) => setTimeout(resolve, 20)); };
    const go = async (url: string) => { await router.navigateByUrl(url); await rendered(); };
    /** Comme un clic dans le menu. */
    const menu = async (url: string) => { nav.by = 'section'; await go(url); };
    const back = async () => { TestBed.inject(Location).back(); await new Promise((resolve) => setTimeout(resolve)); await rendered(); };
    return { root, go, menu, back, destroy };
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

  it('ordinateur, un lien puis son retour : empilement, entrée depuis la largeur de <main> en pixels, sortie reculée de page.stack-recede', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 800, height: 600, top: 0, left: 0, right: 800, bottom: 600, x: 0, y: 0, toJSON() {} });
    const { root, go, back } = await setup();
    await go('/a');
    await go('/a/b');
    const copy = root.querySelector('[data-lc-page-copy]')!;
    const exit = played.find((animation) => copy.contains(animation.target))!;
    const enter = played.find((animation) => !copy.contains(animation.target) && animation.keyframes.some((keyframe) => 'translate' in keyframe))!;
    expect([translateOf(exit, 1), translateOf(enter, 0)]).toEqual(['-30% 0', '800px 0']);
    played.length = 0;
    await back();
    expect([translateOf(played[1], 1), translateOf(played[0], 0)].sort()).toEqual(['-30% 0', '800px 0']);
  });

  it('téléphone, un lien : même empilement ; le menu : fondu', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('max-width') }));
    const { go, menu } = await setup();
    await go('/a');
    await go('/a/b');
    expect(played.some((animation) => animation.keyframes.some((keyframe) => 'translate' in keyframe && !('opacity' in keyframe)))).toBe(true);
    played.length = 0;
    await menu('/c');
    expect(played.every((animation) => animation.keyframes.every((keyframe) => !('translate' in keyframe)))).toBe(true);
  });

  it('le menu, sans ordre connu : fondu, opacité seule, sans translate', async () => {
    const { go, menu } = await setup();
    await go('/a');
    await menu('/c');
    expect(played.length).toBeGreaterThan(0);
    expect(played.every((animation) => animation.keyframes.every((keyframe) => !('translate' in keyframe)))).toBe(true);
  });

  it('CA-7 : les cascades attendent que la page soit presque en place : `cascade-delay` pour un lien, le fondu pour le menu au téléphone ; rien au retour ; retiré à la fin', async () => {
    for (const [name, value] of [['--lc-page-exit-duration', '190ms'], ['--lc-page-cascade-delay', '250ms']]) document.documentElement.style.setProperty(name, value);
    const { root, go, menu, back } = await setup();
    const main = root.querySelector('main')!;
    const wait = () => main.style.getPropertyValue('--lc-page-fade-delay');
    await go('/a');
    await go('/a/b');
    expect(wait()).toBe('250ms');
    for (const animation of played) animation.finish();
    await new Promise((resolve) => setTimeout(resolve));
    expect(wait()).toBe('');
    await menu('/c');
    expect(wait()).toBe('250ms');
    await back();
    expect(wait()).toBe('');
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('max-width') }));
    await menu('/c');
    expect(wait()).toBe('190ms');
  });

  it('CA-6 : arriver rejoue l\'entrée à chaque fois ; revenir ne rejoue rien, et ce qui arrive ensuite le fait en fondu', async () => {
    const { root, go, menu, back } = await setup();
    const main = root.querySelector('main')!;
    const router = TestBed.inject(Router);
    /** Ce que la page voit à sa création : [entrée, retour]. */
    const seen: (string | null)[][] = [];
    router.events.subscribe((event) => { if (event instanceof NavigationEnd) seen.push([main.getAttribute('data-lc-page-entry'), main.getAttribute('data-lc-page-return')]); });
    await go('/a');
    await go('/a/b');
    await back();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect([main.getAttribute('data-lc-page-entry'), main.hasAttribute('data-lc-page-return')]).toEqual(['fade', true]);
    await go('/a/b');
    await menu('/c');
    expect(seen).toEqual([[null, null], [null, null], ['arriving', ''], [null, null], [null, null]]);
  });

  it('CA-3 : un clic du menu sans navigation ne dit rien d\'une redirection bien plus tard ; les flèches d\'une liste d\'onglets changent de rubrique', async () => {
    const { root, go } = await setup();
    const nav = TestBed.inject(LcPageNav);
    await go('/a');
    const menu = document.createElement('div');
    menu.setAttribute('role', 'tablist');
    menu.innerHTML = '<button></button>';
    root.append(menu);
    vi.useFakeTimers();
    menu.firstElementChild!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(nav.by).toBe('section');
    vi.advanceTimersByTime(1000);
    expect(nav.by).toBeNull();
    menu.firstElementChild!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(nav.by).toBe('section');
    vi.useRealTimers();
  });

  it('deux navigations enchaînées : la fin de la première ne retire pas le délai posé pour la seconde', async () => {
    document.documentElement.style.setProperty('--lc-page-cascade-delay', '250ms');
    const { root, go } = await setup();
    const main = root.querySelector('main')!;
    await go('/a');
    await go('/c'); // première : ses animations ne sont pas finies
    const router = TestBed.inject(Router);
    // La première finit entre la capture de la seconde (délai reposé) et son rendu.
    router.events.subscribe((event) => { if (event instanceof ResolveEnd) for (const animation of played) animation.finish(); });
    await router.navigateByUrl('/a');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(main.style.getPropertyValue('--lc-page-fade-delay')).toBe('250ms');
  });

  it('mouvement réduit : aucun délai posé', async () => {
    document.documentElement.style.setProperty('--lc-page-cascade-delay', '250ms');
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('max-width') || query.includes('reduce') }));
    const { root, go } = await setup();
    await go('/a');
    await go('/c');
    expect(root.querySelector('main')!.style.getPropertyValue('--lc-page-fade-delay')).toBe('');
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
    const { root, go } = await setup();
    await go('/a');
    const link = root.querySelector<HTMLElement>('#vers-b')!;
    link.addEventListener('click', (event) => event.preventDefault());
    link.click();
    await go('/c');
    await go('/a');
    expect(document.activeElement).toBe(root.querySelector('ng-component h1'));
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
