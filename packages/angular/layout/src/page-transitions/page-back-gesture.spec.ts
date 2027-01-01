import { BreakpointObserver } from '@angular/cdk/layout';
import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet, type Routes } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { LcAppShellComponent } from '../app-shell/app-shell.component';

// Geste de retour et en-tête mobile sous jsdom : `Element.animate`, `matchMedia` et les rectangles sont simulés ; les durées et le rendu réel sont dans tools/qa/page-transitions-browser.mjs.
const WIDTH = 360;
@Component({ selector: 'app-list', template: '<h1 tabindex="-1">Liste</h1>' })
class List {}
@Component({ selector: 'app-detail', template: '<h1 tabindex="-1">Détail</h1>' })
class Detail {}
const routes: Routes = [
  { path: 'liste', title: 'Ma liste', children: [{ path: '', component: List }, { path: ':id', component: Detail }] },
  { path: 'muet', title: 'Muet', children: [{ path: '', data: { lcPageTransition: false }, component: List }, { path: 'x', component: Detail }] },
  { path: 'direct', children: [{ path: 'profond', component: Detail }] },
];

@Component({ imports: [LcAppShellComponent, RouterOutlet], template: '<lc-app-shell navMode="none"><router-outlet /></lc-app-shell>' })
class Host {}

describe('retour au geste et en-tête mobile', () => {
  let played: { target: Element; keyframes: Keyframe[] }[];
  beforeEach(() => {
    played = [];
    (Element.prototype as { animate?: unknown }).animate = function (this: Element, keyframes: Keyframe[]) {
      played.push({ target: this, keyframes });
      return { finished: Promise.resolve(), cancel() {}, playState: 'finished' };
    };
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: WIDTH, height: 640, right: WIDTH, bottom: 640, x: 0, y: 0, toJSON() {} });
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('max-width') }));
    for (const [name, value] of Object.entries({ '--lc-page-stack-duration': '500ms', '--lc-page-stack-easing': 'ease', '--lc-page-stack-recede': '30%', '--lc-page-stack-dim': '0.12' })) document.documentElement.style.setProperty(name, value);
  });
  afterEach(() => {
    delete (Element.prototype as { animate?: unknown }).animate;
    document.documentElement.removeAttribute('style');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function setup(...path: string[]) {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideLocationMocks(), { provide: BreakpointObserver, useValue: { observe: () => new BehaviorSubject({ matches: true, breakpoints: {} }) } }],
    });
    const fixture = TestBed.createComponent(Host);
    const router = TestBed.inject(Router);
    router.setUpLocationChangeListener(); // provideLocationMocks : sans écouteur, `Location.back()` n'atteint pas le routeur
    const root = fixture.nativeElement as HTMLElement;
    const settle = async (ms = 30) => { await fixture.whenStable(); fixture.detectChanges(); await new Promise((resolve) => setTimeout(resolve, ms)); };
    for (const url of path) { await router.navigateByUrl(url); await settle(); }
    const edge = () => root.querySelector<HTMLElement>('[data-lc-page-edge]')!;
    const touch = (type: string, x: number, time: number, pointerType = 'touch') => {
      const event = new Event(type, { bubbles: true });
      Object.defineProperty(event, 'timeStamp', { value: time });
      Object.assign(event, { pointerId: 1, isPrimary: true, pointerType, clientX: x, clientY: 300 });
      edge().dispatchEvent(event);
    };
    return { fixture, root, router, settle, edge, touch };
  }

  it('niveau 1 : ni bouton retour ni bande de geste', async () => {
    const { root } = await setup('/liste');
    expect(root.querySelector('.lc-shell__back')).toBeNull();
    expect(root.querySelector('[data-lc-page-edge]')).toBeNull();
  });

  it('niveau 2 : bouton `titre parent`, nom accessible qui le contient, bande de geste présente', async () => {
    const { root, edge } = await setup('/liste', '/liste/42');
    const back = root.querySelector<HTMLButtonElement>('.lc-shell__back')!;
    expect(back.textContent?.trim()).toBe('Ma liste');
    expect(back.getAttribute('aria-label')).toBe('Retour à Ma liste');
    expect(edge()).not.toBeNull();
  });

  it('aucune route ancêtre titrée : le bouton porte le libellé de repli `Retour`', async () => {
    const { root } = await setup('/direct/profond');
    const back = root.querySelector<HTMLButtonElement>('.lc-shell__back')!;
    expect(back.textContent?.trim()).toBe('Retour');
    expect(back.getAttribute('aria-label')).toBe('Retour');
  });

  it('le bouton retour navigue vers la page parente', async () => {
    const { root, router, settle } = await setup('/liste', '/liste/42');
    root.querySelector<HTMLButtonElement>('.lc-shell__back')!.click();
    await settle();
    expect(router.url).toBe('/liste');
  });

  it('tirer de 20 % puis relâcher ramène la page sans naviguer ; la copie de la page précédente est dessous (inert), l\'URL ne bouge pas pendant le geste', async () => {
    const { root, router, settle, touch } = await setup('/liste', '/liste/42');
    await settle(600);
    touch('pointerdown', 0, 0);
    touch('pointermove', WIDTH * 0.2, 500);
    const under = root.querySelector<HTMLElement>('[data-lc-page-copy]')!;
    expect(under.hasAttribute('inert')).toBe(true);
    expect(under.querySelector('h1')?.textContent).toBe('Liste');
    expect(router.url).toBe('/liste/42');
    touch('pointerup', WIDTH * 0.2, 1000);
    await settle();
    expect(router.url).toBe('/liste/42');
    expect(root.querySelector('[data-lc-page-copy], [data-lc-page-veil]')).toBeNull();
    for (const page of root.querySelectorAll<HTMLElement>('main > *')) expect(page.style.translate).toBe('');
  });

  it('tirer de 70 % navigue vers la parente sans rejouer la transition (aucune animation après l\'engagement)', async () => {
    const { root, router, settle, touch } = await setup('/liste', '/liste/42');
    await settle(600);
    touch('pointerdown', 0, 0);
    touch('pointermove', WIDTH * 0.7, 500);
    touch('pointerup', WIDTH * 0.7, 1000);
    const afterRelease = played.length;
    await settle();
    expect(router.url).toBe('/liste');
    expect(played.length).toBe(afterRelease);
    expect(root.querySelector('[data-lc-page-copy], [data-lc-page-veil]')).toBeNull();
    expect(document.activeElement?.textContent).toBe('Liste');
  });

  it('lien direct vers une sous-page défilée : le glissement ouvre la page parente en haut', async () => {
    const { router, settle, touch } = await setup('/liste/42');
    await settle(600);
    vi.stubGlobal('scrollY', 500);
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    touch('pointerdown', 0, 0);
    touch('pointermove', WIDTH * 0.7, 500);
    touch('pointerup', WIDTH * 0.7, 1000);
    await settle();
    expect(router.url).toBe('/liste');
    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
  });

  it('un geste vif (> 0,4 px/ms) navigue même court', async () => {
    const { router, settle, touch } = await setup('/liste', '/liste/42');
    await settle(600);
    touch('pointerdown', 0, 0);
    touch('pointermove', 10, 1000);
    touch('pointermove', 60, 1050);
    touch('pointerup', 60, 1060);
    await settle();
    expect(router.url).toBe('/liste');
  });

  it('sans parent titré, le geste n\'est pas armé (le bouton garde Location.back())', async () => {
    const { root, settle, touch } = await setup('/direct/profond');
    await settle(600);
    touch('pointerdown', 0, 0);
    expect(root.querySelector('[data-lc-page-copy]')).toBeNull();
  });

  it('sans parent titré mais atteint par un empilement : la page quittée apparaît sous le doigt, et relâcher au-delà du seuil y revient', async () => {
    const { root, settle, touch } = await setup('/liste', '/direct/profond');
    const back = vi.spyOn(TestBed.inject(Location), 'back'); // le routeur de test n'écoute pas l'historique simulé
    await settle(600);
    touch('pointerdown', 0, 0);
    touch('pointermove', WIDTH * 0.7, 500);
    expect(root.querySelector('[data-lc-page-copy] h1')?.textContent).toBe('Liste');
    touch('pointerup', WIDTH * 0.7, 1000);
    await settle(600);
    expect(back).toHaveBeenCalledOnce();
  });

  it('sans parent titré : le retour du navigateur arrive après le relâchement, la copie reste jusqu\'à lui et la transition n\'est pas rejouée', async () => {
    const { root, router, settle, touch } = await setup('/liste', '/direct/profond');
    // popstate réel : asynchrone, il suit `Location.back()` de quelques dizaines de ms.
    vi.spyOn(TestBed.inject(Location), 'back').mockImplementation(() => void setTimeout(() => void router.navigateByUrl('/liste'), 60));
    await settle(600);
    touch('pointerdown', 0, 0);
    touch('pointermove', WIDTH * 0.7, 500);
    touch('pointerup', WIDTH * 0.7, 1000);
    await settle(10); // animation de relâchement finie, navigation pas encore arrivée
    expect(root.querySelector('[data-lc-page-copy]')).not.toBeNull();
    const before = played.length;
    await settle(200);
    expect(router.url).toBe('/liste');
    expect(played.length).toBe(before);
    expect(root.querySelector('[data-lc-page-copy], [data-lc-page-veil]')).toBeNull();
  });

  it('niveau 2 atteint par lien direct, parent titré : le fond neutre porte son titre', async () => {
    const { root, settle, touch } = await setup('/liste/42');
    await settle(600);
    touch('pointerdown', 0, 0);
    touch('pointermove', 50, 100);
    const under = root.querySelector('[data-lc-page-copy]')!;
    expect(under.querySelector('h1')).toBeNull();
    expect(under.textContent).toBe('Ma liste');
  });

  it('seule une feuille ouverte bloque le geste', async () => {
    const { root, settle, touch } = await setup('/liste', '/liste/42');
    await settle(600);
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.append(dialog);
    try {
      touch('pointerdown', 0, 0);
      expect(root.querySelector('[data-lc-page-copy]')).toBeNull();
    } finally {
      dialog.remove();
    }
  });

  it('sans feuille ouverte, le même geste démarre', async () => {
    const { root, settle, touch } = await setup('/liste', '/liste/42');
    await settle(600);
    touch('pointerdown', 0, 0);
    expect(root.querySelector('[data-lc-page-copy]')).not.toBeNull();
  });

  it('un pointeur souris est ignoré', async () => {
    const { root, settle, touch } = await setup('/liste', '/liste/42');
    await settle(600);
    touch('pointerdown', 0, 0, 'mouse');
    expect(root.querySelector('[data-lc-page-copy]')).toBeNull();
  });

  it('mouvement réduit : la bande est masquée par le CSS et le geste ne démarre pas', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('max-width') || query.includes('reduce') }));
    const { root, settle, touch } = await setup('/liste', '/liste/42');
    await settle(600);
    touch('pointerdown', 0, 0);
    expect(root.querySelector('[data-lc-page-copy]')).toBeNull();
  });

  it('destruction pendant un tirage : voile et copie retirés, styles rendus, plus d\'écoute', async () => {
    const { fixture, root, settle, touch } = await setup('/liste', '/liste/42');
    await settle(600);
    touch('pointerdown', 0, 0);
    touch('pointermove', 100, 100);
    const main = root.querySelector<HTMLElement>('main')!;
    expect(root.querySelector('[data-lc-page-copy]')).not.toBeNull();
    fixture.destroy();
    expect(root.querySelector('[data-lc-page-copy], [data-lc-page-veil]')).toBeNull();
    expect(main.style.overflowX).toBe('');
    main.dispatchEvent(new Event('pointerup', { bubbles: true }));
    expect(root.querySelector('[data-lc-page-copy]')).toBeNull();
  });

  it('back() sans `change` suivant (parent sans transition) : état propre, rien de bloqué', async () => {
    const { root, router, settle, touch } = await setup('/muet/x');
    await settle(600);
    touch('pointerdown', 0, 0);
    touch('pointermove', WIDTH * 0.7, 500);
    touch('pointerup', WIDTH * 0.7, 1000);
    await settle();
    expect(router.url).toBe('/muet');
    expect(root.querySelector('[data-lc-page-copy], [data-lc-page-veil]')).toBeNull();
    // La navigation suivante se joue normalement : le drapeau silencieux n'est pas resté armé.
    const before = played.length;
    await router.navigateByUrl('/liste');
    await settle();
    await router.navigateByUrl('/liste/42');
    await settle();
    expect(played.length).toBeGreaterThan(before);
  });
});
