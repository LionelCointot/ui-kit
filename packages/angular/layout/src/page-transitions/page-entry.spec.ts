import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { LcAppShellComponent } from '../app-shell/app-shell.component';
import { markPageEntry, watchPageEntry } from './page-entry';
import { LcPageNav } from './page-nav.service';

const frame = () => new Promise((resolve) => setTimeout(resolve, 40));

describe('arrivée des pages : <main> dit aux entrées comment arriver', () => {
  /** jsdom n'a ni `CSSAnimation` ni `getAnimations`. */
  class CSSAnimationStub {}
  let main: HTMLElement;
  beforeEach(() => {
    vi.stubGlobal('CSSAnimation', CSSAnimationStub);
    vi.stubGlobal('CSSTransition', class {});
    main = document.body.appendChild(document.createElement('main'));
    document.documentElement.style.setProperty('--lc-page-cascade-delay', '5ms');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    main.remove();
    document.documentElement.removeAttribute('style');
  });
  /** Une entrée en cours, finie à l'appel de `finish`. */
  function play(name = 'lc-reveal-in') {
    let finish!: () => void;
    const animation = Object.assign(new CSSAnimationStub(), { animationName: name, finished: new Promise<void>((resolve) => (finish = resolve)) });
    let running: unknown[] = [animation];
    (main as { getAnimations: unknown }).getAnimations = () => running;
    return () => { running = []; finish(); };
  }

  it('aller : l\'attente de la page ; retour et tuile : leur valeur, sans attente ; rubrique : rien', () => {
    const marks = () => [main.getAttribute('data-lc-page-entry'), main.hasAttribute('data-lc-page-return'), main.style.getPropertyValue('--lc-page-fade-delay')];
    markPageEntry(main, { back: false, tile: false, wait: true });
    expect(marks()).toEqual([null, false, '5ms']);
    markPageEntry(main, { back: false, tile: true, wait: false });
    expect(marks()).toEqual(['tile', true, '']); // valeurs là d'emblée, comme au retour
    markPageEntry(main, { back: true, tile: false, wait: false });
    expect(marks()).toEqual(['back', true, '']);
    markPageEntry(main, { back: false, tile: false, wait: false });
    expect(marks()).toEqual([null, false, '']);
  });

  it('retour : la suite arrive en fondu dès la page rendue', async () => {
    markPageEntry(main, { back: true, tile: false, wait: false });
    watchPageEntry(main);
    await frame();
    expect(main.getAttribute('data-lc-page-entry')).toBe('fade');
  });

  it('première cascade : ni l\'attente ni le fondu ne sont touchés tant qu\'elle joue', async () => {
    markPageEntry(main, { back: false, tile: false, wait: true });
    const finish = play();
    main.setAttribute('data-lc-revealing', '1');
    watchPageEntry(main);
    await frame();
    main.removeAttribute('data-lc-revealing'); // une carte finie, une autre animation d'entrée joue encore
    await frame();
    expect(main.hasAttribute('data-lc-page-entry')).toBe(false);
    expect(main.style.getPropertyValue('--lc-page-fade-delay')).toBe('5ms');
    finish();
    await frame();
    expect(main.getAttribute('data-lc-page-entry')).toBe('fade');
    expect(main.style.getPropertyValue('--lc-page-fade-delay')).toBe('');
  });

  it('liste en retard : tant qu\'aucune cascade n\'a joué, elle garde la sienne', async () => {
    watchPageEntry(main);
    await frame();
    expect(main.hasAttribute('data-lc-page-entry')).toBe(false);
    main.setAttribute('data-lc-revealing', '1');
    await frame();
    main.removeAttribute('data-lc-revealing');
    await frame();
    expect(main.getAttribute('data-lc-page-entry')).toBe('fade');
  });

  /** Carte d'une liste arrivée après la page, une fois `after` ms passées depuis le rendu. */
  async function lateCard(after: number) {
    document.documentElement.style.setProperty('--lc-page-cascade-delay', '250ms');
    markPageEntry(main, { back: false, tile: false, wait: true });
    watchPageEntry(main);
    await new Promise((resolve) => setTimeout(resolve, after));
    const finished = new Promise<void>(() => {});
    const card = Object.assign(new CSSAnimationStub(), { animationName: 'lc-reveal-in', currentTime: 0, finished });
    const title = Object.assign(new CSSAnimationStub(), { animationName: 'lc-split-char-in', currentTime: 100, finished });
    (main as { getAnimations: unknown }).getAnimations = () => (main.style.getPropertyValue('--lc-page-fade-delay') ? [card, title] : [card]);
    main.setAttribute('data-lc-revealing', '1');
    await frame();
    return [card.currentTime, title.currentTime];
  }

  it('liste en retard, page encore en route : elle part tout de suite, sans toute l\'attente', async () => {
    expect(await lateCard(100)).toEqual([250, 100]);
  });

  it('liste en retard, attente déjà retirée : rien à avancer', async () => {
    // Rien ne joue à l'échéance : le guet retire l'attente avant l'arrivée de la liste.
    (main as { getAnimations: unknown }).getAnimations = () => [];
    expect((await lateCard(320))[0]).toBe(0);
  });

  it('arrêté (navigation suivante) : plus rien n\'est posé', async () => {
    const stop = watchPageEntry(main);
    stop();
    main.setAttribute('data-lc-revealing', '1');
    main.removeAttribute('data-lc-revealing');
    await frame();
    expect(main.hasAttribute('data-lc-page-entry')).toBe(false);
  });
});

@Component({ template: '<h1 tabindex="-1">A</h1><div role="tablist"><button type="button" id="tab">Onglet</button></div><button type="button" class="lc-nav-sub-item" id="sub">Sous</button><button type="button" id="autre">Autre</button>' })
class Page {}
@Component({ imports: [LcAppShellComponent, RouterOutlet], template: '<lc-app-shell navMode="none"><router-outlet /></lc-app-shell>' })
class Host {}

describe('arrivée des pages : gestes qui changent de rubrique', () => {
  async function setup() {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: ':page', component: Page }]), provideLocationMocks()] });
    const fixture = TestBed.createComponent(Host);
    const router = TestBed.inject(Router);
    const root = document.body.appendChild(fixture.nativeElement as HTMLElement);
    const go = async (url: string) => { await router.navigateByUrl(url); await fixture.whenStable(); };
    await go('/a');
    return { root, go, nav: TestBed.inject(LcPageNav) };
  }

  it.each([
    ['#tab', 'click', 'section'],
    ['#tab', 'keydown', 'section'],
    ['#sub', 'click', 'section'],
    ['#autre', 'click', 'forward'],
  ])('%s, %s : %s', async (selector, type, direction) => {
    const { root, go, nav } = await setup();
    const target = root.querySelector(selector)!;
    target.dispatchEvent(type === 'click' ? new MouseEvent('click', { bubbles: true }) : new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await go('/b'); // navigation du composant, dans la même tâche que le geste
    expect(nav.direction()).toBe(direction);
    root.remove();
  });
});
