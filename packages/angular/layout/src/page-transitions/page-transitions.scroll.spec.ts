import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideLocationMocks } from '@angular/common/testing';
import { provideRouter, Router } from '@angular/router';
import { LcPageTransitionsDirective } from './page-transitions.directive';

// Remise à 0 du défilement de la page entrante : branches de `resetScroll` (le rendu réel est dans tools/qa/page-transitions-browser.mjs, scénario `defilement`).
describe('lcPageTransitions : remise à 0 du défilement', () => {
  let scrollTo: ReturnType<typeof vi.fn>;
  let scrollY: ReturnType<typeof vi.spyOn>;
  let reset: () => void;
  let navigation: unknown;

  beforeEach(() => {
    scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    scrollY = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(300);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideLocationMocks(), { provide: ElementRef, useValue: new ElementRef(document.createElement('main')) }],
    });
    Object.defineProperty(TestBed.inject(Router), 'lastSuccessfulNavigation', { get: () => () => navigation });
    const directive = TestBed.runInInjectionContext(() => new LcPageTransitionsDirective());
    reset = () => (directive as unknown as { resetScroll(): void }).resetScroll();
    navigation = { trigger: 'imperative', finalUrl: { fragment: null }, extras: {} };
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('navigation ordinaire, page défilée : remet à 0 sans animation', () => {
    reset();
    expect(scrollTo).toHaveBeenCalledWith({ left: 0, top: 0, behavior: 'instant' });
  });

  it('retour arrière (popstate) : la position mémorisée reste au routeur', () => {
    navigation = { trigger: 'popstate', finalUrl: { fragment: null }, extras: {} };
    reset();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('adresse à fragment : le routeur défile vers l\'ancre', () => {
    navigation = { trigger: 'imperative', finalUrl: { fragment: 'bas' }, extras: {} };
    reset();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("`scroll: 'manual'` : l'application gère le défilement", () => {
    navigation = { trigger: 'imperative', finalUrl: { fragment: null }, extras: { scroll: 'manual' } };
    reset();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('défilement déjà à 0 : rien à faire', () => {
    scrollY.mockReturnValue(0);
    reset();
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
