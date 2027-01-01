import { Location } from '@angular/common';
import { provideLocationMocks, SpyLocation } from '@angular/common/testing';
import { Component, signal, type Signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideRouter, Router, type NavigationExtras, type Routes } from '@angular/router';
import * as main from '@lionelcointot/ui-angular';
import * as layout from '../public-api';

// Acceptation de docs/specs/2027-01-mouvement-des-pages.md (§1, CA-1, CA-2, CA-4 à CA-6 ; service `LcPageNav` avec un routeur Angular de test ; le reste est dans tools/qa/page-transitions-browser.mjs).
// Le sens vient du geste, jamais du niveau ni de l'ordre des adresses ; `section` et `[lcPageBack]` (gestes lus sur le DOM) sont dans page-transitions.acceptance.spec.ts.
// Les cas « ne déclenchent rien », titres et parents viennent de docs/specs/2026-12-mouvement-v2.md (CA-32).
// CONTRAT du service (exporté de `layout/src/public-api.ts`, `providedIn: 'root'`) :
//   direction: Signal<'none'|'forward'|'back'|'section'>   (initial 'none') ; back(): Promise<boolean> ; backTarget(): { label } (`@internal`)
//   level: Signal<number>        (initial 1 ; lcPathLevel de l'URL finale)
//   parent: Signal<{ title: string; url: string } | null>   (route ancêtre la plus proche qui a un `title`, feuille exclue ; null au niveau 1 ; lien direct profond compris)
//   title: Signal<string>        (titre de la route feuille, '' sans titre)
//   change: Signal<{ direction; from: string | null; to: string } | null>   (NOUVEL objet à chaque navigation qui déclenche une transition, y compris
//     deux avancer de suite ; inchangé pour ?query, fragment, skipLocationChange et `data: { lcPageTransition: false }` ; null tant que rien n'a navigué)
//   Écoute `ResolveEnd` (titres, URL finale) puis `NavigationEnd` ; la pile suit aussi les navigations qui ne déclenchent pas.
type Direction = 'none' | 'forward' | 'back' | 'section';
interface Change { direction: Direction; from: string | null; to: string }
interface PageNav {
  direction: Signal<Direction>;
  level: Signal<number>;
  parent: Signal<{ title: string; url: string } | null>;
  title: Signal<string>;
  change: Signal<Change | null>;
  back(): Promise<boolean>;
  backTarget: Signal<{ label: string }>;
}
const PageNavToken = (layout as unknown as Record<string, unknown>)['LcPageNav'] as new () => PageNav;
const NavRegistry = (main as unknown as Record<string, unknown>)['LcNavRegistry'] as new () => unknown;

@Component({ template: '' })
class BlankComponent {}
const page = (path: string, title?: string) => ({ path, component: BlankComponent, ...(title ? { title } : {}) });
const routes: Routes = [
  page('', 'Accueil'),
  {
    path: 'credit',
    title: 'Crédit',
    children: [page('', undefined), page('detail', 'Détail'), { path: 'dossier', title: () => 'Dossier 7', component: BlankComponent }],
  },
  { path: 'budget', title: 'Budget', children: [page('', undefined), page('detail', 'Détail budget')] },
  page('aide', 'Aide'),
  page('sans-effet', 'Sans effet'),
  { ...page('muet', 'Muet'), data: { lcPageTransition: false } },
  { path: 'ancien', redirectTo: 'credit/detail' },
  { path: 'prive', component: BlankComponent, canActivate: [() => TestBed.inject(Router).parseUrl('/credit')] },
];

function setup(order: string[] = []) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      provideLocationMocks(),
      { provide: NavRegistry, useValue: { items: signal(order.map((url) => ({ url, label: url, icon: undefined, primary: false }))) } },
    ],
  });
  const nav = TestBed.inject(PageNavToken);
  return { nav, location: TestBed.inject(Location) as SpyLocation, router: TestBed.inject(Router) };
}
/** Démarre la navigation (le service doit être créé avant), puis rend le harnais. */
const start = async (url: string) => {
  // provideLocationMocks : sans écouteur, `location.back()` n'atteint pas le routeur.
  TestBed.inject(Router).setUpLocationChangeListener();
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  return harness;
};
const settle = async (harness: RouterTestingHarness) => {
  await new Promise((resolve) => setTimeout(resolve)); // le routeur traite un popstate dans un setTimeout
  await harness.fixture.whenStable();
  harness.detectChanges();
};

describe('CA-32 : LcPageNav avec un routeur de test', () => {
  it('lien direct profond : aucune animation, niveau, titre et parent connus', async () => {
    const { nav } = setup();
    await start('/credit/detail');
    expect(nav.direction()).toBe('none');
    expect(nav.level()).toBe(2);
    expect(nav.title()).toBe('Détail');
    expect(nav.parent()).toEqual({ title: 'Crédit', url: '/credit' });
  });

  it('niveau 1 : pas de parent', async () => {
    const { nav } = setup();
    await start('/credit');
    expect(nav.level()).toBe(1);
    expect(nav.parent()).toBeNull();
  });

  it('titre dynamique (résolveur de titre) lu au ResolveEnd', async () => {
    const { nav } = setup();
    await start('/credit/dossier');
    expect(nav.title()).toBe('Dossier 7');
  });

  it('CA-1 : d’une fiche (niveau 2) vers une page de niveau 1 par le routeur : forward', async () => {
    const { nav } = setup(['/credit', '/aide']);
    const h = await start('/credit/detail');
    await h.navigateByUrl('/aide');
    expect(nav.change()).toMatchObject({ direction: 'forward', from: '/credit/detail', to: '/aide' });
    await h.navigateByUrl('/credit'); // « au-dessus » dans le menu : l’ordre des rubriques ne compte plus
    expect(nav.direction()).toBe('forward');
  });

  it('deux avancer de suite émettent deux changements distincts', async () => {
    const { nav } = setup();
    const h = await start('/');
    await h.navigateByUrl('/credit');
    const first = nav.change();
    await h.navigateByUrl('/credit/detail');
    expect(nav.change()).not.toBe(first);
  });

  it('CA-2 : Précédent donne back, Suivant forward, quel que soit le niveau', async () => {
    const { nav, location } = setup();
    const h = await start('/credit/detail');
    await h.navigateByUrl('/aide');
    location.back(); // vers /credit/detail, plus profond
    await settle(h);
    expect(nav.change()?.to).toBe('/credit/detail');
    expect(nav.direction()).toBe('back');
    location.forward();
    await settle(h);
    expect(nav.change()?.to).toBe('/aide');
    expect(nav.direction()).toBe('forward');
  });

  it('CA-4 : A -> B -> A, Précédent, Suivant : back puis forward', async () => {
    const { nav, location } = setup();
    const h = await start('/aide');
    await h.navigateByUrl('/budget');
    await h.navigateByUrl('/aide');
    location.back();
    await settle(h);
    expect(nav.change()).toMatchObject({ direction: 'back', to: '/budget' });
    location.forward();
    await settle(h);
    expect(nav.change()).toMatchObject({ direction: 'forward', to: '/aide' });
  });

  it('CA-2, CA-5 : A -> B -> B?x=1, back() revient à A (un ?query n’est pas une page), sens back, et le bouton nomme A', async () => {
    const { nav, location } = setup();
    const h = await start('/aide');
    await h.navigateByUrl('/credit/detail');
    await h.navigateByUrl('/credit/detail?x=1');
    expect(nav.backTarget().label).toBe('Aide'); // la page quittée, pas le parent déclaré « Crédit »
    const done = nav.back();
    await settle(h);
    await done;
    expect(location.path()).toBe('/aide');
    expect(nav.change()).toMatchObject({ direction: 'back', to: '/aide' });
    location.forward(); // on est revenu dans l’historique, on n’a pas empilé
    await settle(h);
    expect(location.path()).toBe('/credit/detail');
    expect(nav.direction()).toBe('forward');
  });

  it.each<[string, string, string[], string, string]>([
    ['la page parente', '/credit/detail', [], '/credit', 'Crédit'],
    ['la rubrique, sans page parente', '/budget/detail', ['/budget'], '/budget', 'Budget'],
  ])('CA-6 : sans page d’avant, back() remplace par %s, sens back', async (_nom, url, order, target, label) => {
    const { nav, location } = setup(order);
    const h = await start(url);
    expect(nav.backTarget().label).toBe(label);
    const done = nav.back();
    await settle(h);
    await done;
    expect(location.path()).toBe(target);
    expect(nav.direction()).toBe('back');
    location.back(); // l’entrée a été remplacée : on ne retrouve pas la page quittée
    await settle(h);
    expect(location.path()).not.toBe(url);
  });

  it('replaceUrl : le sens reste celui du geste, et le retour du navigateur saute l’entrée remplacée', async () => {
    const { nav, location } = setup();
    const h = await start('/aide');
    await h.navigateByUrl('/credit');
    await TestBed.inject(Router).navigateByUrl('/credit/detail', { replaceUrl: true });
    expect(nav.direction()).toBe('forward');
    location.back(); // vers /aide : l'entrée /credit a été remplacée
    await settle(h);
    expect(nav.change()?.to).toBe('/aide');
    expect(nav.direction()).toBe('back');
  });

  it('replaceUrl au milieu de la pile : l’entrée suivante reste connue (avance du navigateur = forward)', async () => {
    const { nav, location } = setup();
    const h = await start('/aide');
    await h.navigateByUrl('/credit');
    await h.navigateByUrl('/budget');
    location.back(); // vers /credit
    await settle(h);
    await TestBed.inject(Router).navigateByUrl('/credit/detail', { replaceUrl: true }); // remplace /credit, /budget reste en avant
    location.forward();
    await settle(h);
    expect(nav.change()).toMatchObject({ direction: 'forward', from: '/credit/detail', to: '/budget' });
  });

  it('redirectTo : URL finale annoncée', async () => {
    const { nav } = setup();
    const h = await start('/credit');
    await h.navigateByUrl('/ancien');
    expect(nav.change()?.to).toBe('/credit/detail');
    expect(nav.direction()).toBe('forward');
    expect(nav.title()).toBe('Détail');
  });

  it('garde qui redirige : URL finale annoncée, sens forward (navigation impérative)', async () => {
    const { nav } = setup();
    const h = await start('/credit/detail');
    await h.navigateByUrl('/prive');
    expect(nav.change()?.to).toBe('/credit');
    expect(nav.direction()).toBe('forward');
  });

  describe('ne déclenchent rien', () => {
    it.each<[string, string, NavigationExtras]>([
      ['?query', '/aide?x=1', {}],
      ['fragment', '/aide#haut', {}],
      ['skipLocationChange', '/budget', { skipLocationChange: true }],
    ])('%s', async (_nom, url, extras) => {
      const { nav } = setup(['/aide', '/budget']);
      const h = await start('/aide');
      await h.navigateByUrl('/credit/detail'); // direction connue : forward
      const before = nav.change();
      // ?query et fragment s'ajoutent à /credit/detail ; skipLocationChange change de page sans toucher au navigateur.
      const target = _nom === 'skipLocationChange' ? url : '/credit/detail' + url.replace(/^\/[^?#]*/, '');
      await TestBed.inject(Router).navigateByUrl(target, extras);
      expect(nav.change()).toBe(before);
      expect(nav.direction()).toBe('forward');
    });

    it('route data: { lcPageTransition: false } : rien, mais la pile suit', async () => {
      const { nav, location } = setup();
      const h = await start('/aide');
      await h.navigateByUrl('/credit');
      const before = nav.change();
      await h.navigateByUrl('/muet');
      expect(nav.change()).toBe(before); // pas de nouveau changement, et /muet n'est jamais annoncée
      expect(nav.change()?.to).toBe('/credit');
      location.back(); // vers /credit : la pile a enregistré /muet
      await settle(h);
      expect(nav.change()).not.toBe(before);
      expect(nav.change()).toMatchObject({ direction: 'back', from: '/muet', to: '/credit' });
    });
  });

  it('sans routeur fourni (aucun événement) : rien ne se passe, aucune exception', () => {
    TestBed.configureTestingModule({});
    const nav = TestBed.inject(PageNavToken);
    expect(nav.direction()).toBe('none');
    expect(nav.change()).toBeNull();
    expect(nav.parent()).toBeNull();
    expect(nav.level()).toBe(1);
    expect(nav.title()).toBe('');
  });
});
