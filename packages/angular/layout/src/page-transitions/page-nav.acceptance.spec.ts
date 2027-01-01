import { Location } from '@angular/common';
import { provideLocationMocks, SpyLocation } from '@angular/common/testing';
import { Component, signal, type Signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideRouter, Router, type NavigationExtras, type Routes } from '@angular/router';
import * as main from '@lionelcointot/ui-angular';
import * as layout from '../public-api';

// Acceptation de docs/specs/2026-12-mouvement-v2.md, T13a, CA-32 (service `LcPageNav` avec un routeur Angular de test ; la partie « routeur réel » est T13b).
// CONTRAT du service (exporté de `layout/src/public-api.ts`, `providedIn: 'root'`) :
//   direction: Signal<'none'|'forward'|'back'|'side'>   (initial 'none' ; règles : docs/specs/2027-01-sens-des-pages-et-arrivee.md)
//   level: Signal<number>        (initial 1 ; lcPathLevel de l'URL finale)
//   parent: Signal<{ title: string; url: string } | null>   (route ancêtre la plus proche qui a un `title`, feuille exclue ; null au niveau 1 ; lien direct profond compris)
//   title: Signal<string>        (titre de la route feuille, '' sans titre)
//   change: Signal<{ direction; from: string | null; to: string } | null>   (NOUVEL objet à chaque navigation qui déclenche une transition, y compris
//     deux avancer de suite ; inchangé pour ?query, fragment, skipLocationChange et `data: { lcPageTransition: false }` ; null tant que rien n'a navigué)
//   Écoute `ResolveEnd` (titres, URL finale) puis `NavigationEnd` ; lit `LcNavRegistry.items()` au moment de la navigation ; la pile suit aussi les
//   navigations qui ne déclenchent pas.
type Direction = 'none' | 'forward' | 'back' | 'side';
interface Change { direction: Direction; from: string | null; to: string }
interface PageNav {
  direction: Signal<Direction>;
  level: Signal<number>;
  parent: Signal<{ title: string; url: string } | null>;
  title: Signal<string>;
  change: Signal<Change | null>;
  by: 'section' | 'back' | null;
  back(): Promise<boolean>;
  canReturn: Signal<boolean>;
  backTarget: Signal<{ url: string | null; label: string }>;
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
  page('seul/fond', 'Fond'),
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

  it('avancer puis reculer dans l’application', async () => {
    const { nav } = setup();
    const h = await start('/credit');
    await h.navigateByUrl('/credit/detail');
    expect(nav.direction()).toBe('forward');
    expect(nav.change()).toMatchObject({ direction: 'forward', lateral: null, from: '/credit', to: '/credit/detail' });
    void nav.back();
    await settle(h);
    expect(nav.change()).toMatchObject({ direction: 'back', lateral: null, to: '/credit' });
  });

  it('deux avancer de suite émettent deux changements distincts', async () => {
    const { nav } = setup();
    const h = await start('/');
    await h.navigateByUrl('/credit');
    const first = nav.change();
    await h.navigateByUrl('/credit/detail');
    expect(nav.change()).not.toBe(first);
  });

  it('retour du navigateur, y compris vers une page plus profonde, puis avance du navigateur', async () => {
    const { nav, location } = setup();
    const h = await start('/credit/detail');
    await h.navigateByUrl('/credit');
    expect(nav.direction()).toBe('forward');
    location.back(); // vers /credit/detail, plus profond
    await settle(h);
    expect(nav.change()?.to).toBe('/credit/detail');
    expect(nav.direction()).toBe('back');
    location.forward(); // vers /credit
    await settle(h);
    expect(nav.change()?.to).toBe('/credit');
    expect(nav.direction()).toBe('forward');
  });

  it('replaceUrl : sens calculé normalement, et le retour du navigateur saute l’entrée remplacée', async () => {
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
    location.forward(); // vers /budget : connu de la pile, donc forward (inconnu : niveau 2 -> 1 = back)
    await settle(h);
    expect(nav.change()).toMatchObject({ direction: 'forward', from: '/credit/detail', to: '/budget' });
  });

  it('redirectTo : avancer, `change` porte l’URL finale', async () => {
    const { nav } = setup();
    const h = await start('/credit');
    await h.navigateByUrl('/ancien');
    expect(nav.change()?.to).toBe('/credit/detail');
    expect(nav.direction()).toBe('forward');
    expect(nav.title()).toBe('Détail');
  });

  it('garde qui redirige : `change` porte l’URL finale, et ce que disait le clic (menu) vaut encore', async () => {
    const { nav } = setup(['/aide', '/credit']);
    const h = await start('/aide');
    nav.by = 'section';
    await h.navigateByUrl('/prive');
    expect(nav.change()).toMatchObject({ direction: 'side', lateral: 1, to: '/credit' });
    await h.navigateByUrl('/aide'); // le clic ne vaut que pour une navigation
    expect(nav.change()).toMatchObject({ direction: 'forward', lateral: null });
  });

  describe('CA-5 : revenir mène à la page quittée', () => {
    const order = ['/credit', '/budget', '/aide'];
    it('d’une sous-page à une autre rubrique par un lien : retour montré, nommé, vers la sous-page et non vers la rubrique', async () => {
      const { nav } = setup(order);
      const h = await start('/credit/detail');
      await h.navigateByUrl('/budget');
      expect(nav.change()).toMatchObject({ direction: 'forward', lateral: null });
      expect([nav.level(), nav.canReturn()]).toEqual([1, true]);
      expect(nav.backTarget()).toMatchObject({ url: '/credit/detail', label: 'Détail' });
      void nav.back();
      await settle(h);
      expect(nav.change()).toMatchObject({ direction: 'back', lateral: null, to: '/credit/detail' });
    });
    it('vers la sous-page d’une autre rubrique : la page quittée passe avant la page parente', async () => {
      const { nav } = setup(order);
      const h = await start('/credit/detail');
      await h.navigateByUrl('/budget/detail');
      expect(nav.backTarget()).toMatchObject({ url: '/credit/detail', label: 'Détail' });
    });
    it('dans la même rubrique, ou depuis une page hors du menu (connexion) : la page parente, et pas de retour sur une rubrique', async () => {
      const { nav } = setup(['/credit', '/budget']);
      const h = await start('/credit/dossier');
      await h.navigateByUrl('/credit/detail');
      expect(nav.backTarget()).toMatchObject({ url: '/credit', label: 'Crédit' });
      await h.navigateByUrl('/aide');
      await h.navigateByUrl('/budget/detail');
      expect(nav.backTarget()).toMatchObject({ url: '/budget', label: 'Budget' });
      await h.navigateByUrl('/aide');
      await h.navigateByUrl('/budget');
      expect(nav.canReturn()).toBe(false);
    });
    it('un filtre dans l’adresse ne montre pas de retour, et ne le fait pas perdre : il saute à la page quittée', async () => {
      const { nav, router } = setup(order);
      const h = await start('/credit/detail');
      nav.by = 'section';
      await h.navigateByUrl('/budget');
      await router.navigateByUrl('/budget?tri=date');
      expect(nav.canReturn()).toBe(false);
      await h.navigateByUrl('/credit/detail');
      await h.navigateByUrl('/budget');
      await router.navigateByUrl('/budget?tri=date');
      await router.navigateByUrl('/budget?tri=nom');
      expect([nav.canReturn(), nav.backTarget().label]).toEqual([true, 'Détail']);
      void nav.back();
      await settle(h);
      expect(nav.change()).toMatchObject({ direction: 'back', to: '/credit/detail' });
    });
    it('le retour saute le bon nombre d’entrées : une au plus sans page d’avant, aucune pour une adresse rechargée', async () => {
      const { nav, router, location } = setup(order);
      const go = vi.spyOn(location, 'historyGo');
      const one = vi.spyOn(location, 'back');
      const h = await start('/seul/fond');
      await router.navigateByUrl('/seul/fond?tri=date');
      void nav.back();
      expect([go.mock.calls.length, one.mock.calls.length]).toEqual([0, 1]); // ne sort pas de l’application
      await settle(h);
      await h.navigateByUrl('/credit/detail');
      await h.navigateByUrl('/budget');
      await router.navigateByUrl('/budget', { onSameUrlNavigation: 'reload' });
      void nav.back();
      expect([go.mock.calls.length, one.mock.calls.length]).toEqual([0, 2]);
      await settle(h);
      expect(nav.change()).toMatchObject({ direction: 'back', to: '/credit/detail' });
    });
    it('de sa propre sous-page à la rubrique (formulaire enregistré) : pas de retour vers le formulaire', async () => {
      const { nav } = setup(order);
      const h = await start('/credit/detail');
      await h.navigateByUrl('/credit');
      expect(nav.canReturn()).toBe(false);
    });
    it('ouverte par le menu, une rubrique n’a pas de retour', async () => {
      const { nav } = setup(order);
      const h = await start('/credit/detail');
      nav.by = 'section';
      await h.navigateByUrl('/budget');
      expect(nav.change()).toMatchObject({ direction: 'side', lateral: 1 });
      expect(nav.canReturn()).toBe(false);
    });
    it('un retour qui nomme sa page parente recule', async () => {
      const { nav } = setup(order);
      const h = await start('/credit/dossier');
      await h.navigateByUrl('/credit/detail');
      await nav.back();
      expect(nav.change()).toMatchObject({ direction: 'back', to: '/credit' });
    });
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
      location.back(); // vers /credit : `from` prouve que la pile a enregistré /muet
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
