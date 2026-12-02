import { Location } from '@angular/common';
import { provideLocationMocks, SpyLocation } from '@angular/common/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ResolveEnd, provideRouter, Router, type Routes } from '@angular/router';
import { LcNavRegistry } from '@lionelcointot/ui-angular';
import { lcNavStep, lcPathLevel } from './page-nav.direction';
import { LcPageNav } from './page-nav.service';

@Component({ template: '' })
class BlankComponent {}
const page = (path: string, title?: string) => ({ path, component: BlankComponent, ...(title ? { title } : {}) });
const blocking = { on: false };
const routes: Routes = [
  { path: 'credit', title: 'Crédit', children: [page('detail', 'Détail'), page('', undefined)] },
  { path: 'dossier', title: 'Dossiers', children: [{ path: ':id', title: 'Dossier', children: [page('', undefined), page('histo', 'Histo')] }] },
  { path: 'a', children: [{ path: 'b', title: 'B', children: [page('c', 'C')] }] },
  page('aide', 'Aide'),
  { ...page('refusee', 'Refusée'), canActivate: [() => false] },
  page('mes-demandes', 'Mes demandes'),
  page('mes-demandes/42', 'Demande 42'),
  page('mes-demandes/43', 'Demande 43'),
  page('mes-demandes/nouvelle', 'Nouvelle demande'),
  { path: 'cassee', title: 'Cassée', loadComponent: () => Promise.reject(new Error('chargement refusé')) },
  { ...page('bloquee', 'Bloquée'), canDeactivate: [() => !blocking.on] },
  { ...page('muet', 'Muet'), data: { lcPageTransition: false } },
  { ...page('propre', 'Propre'), data: { lcOwnFocus: true, lcTabbar: 'hidden' } },
];

function setup() {
  const items = signal<{ url: string }[]>([]);
  TestBed.configureTestingModule({
    providers: [provideRouter(routes), provideLocationMocks(), { provide: LcNavRegistry, useValue: { items } }],
  });
  const router = TestBed.inject(Router);
  const nav = TestBed.inject(LcPageNav);
  const location = TestBed.inject(Location) as SpyLocation;
  router.setUpLocationChangeListener(); // le routeur de test n'écoute le navigateur qu'après la navigation initiale
  const go = (url: string, extras = {}) => router.navigateByUrl(url, extras);
  const back = async (fn: () => void) => {
    fn();
    await new Promise((resolve) => setTimeout(resolve));
  };
  return { nav, router, location, go, back, items };
}

describe('lcPathLevel : cas limites', () => {
  it.each([['', 1], ['//', 1], ['/credit/', 1], ['/credit//detail', 2], ['/a?b=/c/d', 1], ['/a#/b/c', 1]])('%j : niveau %i', (url, level) => {
    expect(lcPathLevel(url)).toBe(level);
  });
});

describe('lcPathLevel : rubriques du registre', () => {
  const order = ['/staff/home', '/staff/queue/'];
  it.each([['/staff/home', 1], ['/staff/queue', 1], ['/staff/tickets/42', 3], ['/staff/home/x', 3], ['/staff/queue?x=1', 1]])('%j : niveau %i', (url, level) => {
    expect(lcPathLevel(url, order)).toBe(level);
  });
});

describe('lcNavStep : rang exact', () => {
  const order = ['/requests', '/requests/new'];
  it('/requests → /requests/new glisse selon l’ordre, et revient', () => {
    const forward = lcNavStep({ urls: ['/requests'], index: 0 }, { url: '/requests/new', trigger: 'imperative' }, order);
    expect(forward.direction).toBe('forward');
    expect(lcNavStep({ urls: ['/requests/new'], index: 0 }, { url: '/requests', trigger: 'imperative' }, order).direction).toBe('back');
  });
  it('même niveau : le préfixe le plus long donne le rang (/a/b/c sous /a/b, pas sous /a)', () => {
    const order = ['/a', '/a/b'];
    expect(lcNavStep({ urls: ['/a/b/c'], index: 0 }, { url: '/a/x/y', trigger: 'imperative' }, order).direction).toBe('back');
    expect(lcNavStep({ urls: ['/a/x/y'], index: 0 }, { url: '/a/b/c', trigger: 'imperative' }, order).direction).toBe('forward');
  });
});

describe('lcNavStep : cas limites', () => {
  it('une URL avec ?query ou #fragment est empilée sans', () => {
    expect(lcNavStep({ urls: [], index: -1 }, { url: '/a?x=1#h', trigger: 'imperative' }, []).history.urls).toEqual(['/a']);
  });
  it('une rubrique du registre avec / final ou ?query se rattache quand même à ses sous-pages', () => {
    const order = ['/credit/?x=1', '/budget'];
    const h = { urls: ['/credit/a'], index: 0 };
    expect(lcNavStep(h, { url: '/budget/b', trigger: 'imperative' }, order).direction).toBe('forward');
  });
});

describe('lcNavStep : cas directs', () => {
  const h = { urls: ['/a', '/a/b'], index: 1 };
  it.each([
    ['popstate vers une URL inconnue : jugé au niveau, pile inchangée', h, { url: '/x', trigger: 'popstate' as const }, [], 'back', h],
    ['même niveau, rubrique absente du registre : same', { urls: ['/a'], index: 0 }, { url: '/b', trigger: 'imperative' as const }, ['/z'], 'same', { urls: ['/a', '/b'], index: 1 }],
    ['même niveau, rang qui avance : forward', { urls: ['/a'], index: 0 }, { url: '/b', trigger: 'imperative' as const }, ['/a', '/b'], 'forward', { urls: ['/a', '/b'], index: 1 }],
    ['même niveau, rang qui recule : back', { urls: ['/b'], index: 0 }, { url: '/a', trigger: 'imperative' as const }, ['/a', '/b'], 'back', { urls: ['/b', '/a'], index: 1 }],
  ])('%s', (_name, history, step, order, direction, expected) => {
    expect(lcNavStep(history, step, order)).toEqual({ direction, history: expected });
  });
});

describe('LcPageNav : niveau', () => {
  it('rubrique à 2 segments : niveau 1 ; sous-page : niveau de son adresse', async () => {
    const { nav, go, items } = setup();
    items.set([{ url: '/a/b' }]);
    await go('/a/b');
    expect(nav.level()).toBe(1);
    await go('/a/b/c');
    expect(nav.level()).toBe(3);
  });

  it('menu inscrit après la première navigation : le niveau passe de 2 à 1', async () => {
    const { nav, go, items } = setup();
    await go('/a/b');
    expect(nav.level()).toBe(2);
    items.set([{ url: '/a/b' }]);
    expect(nav.level()).toBe(1);
  });
});

describe('LcPageNav : tabbarHidden (CA-4)', () => {
  it('suit la donnée lcTabbar de la route feuille, et revient ailleurs', async () => {
    const { nav, go } = setup();
    expect(nav.tabbarHidden()).toBe(false);
    await go('/propre');
    expect(nav.tabbarHidden()).toBe(true);
    await go('/aide');
    expect(nav.tabbarHidden()).toBe(false);
  });

  it('change dès le ResolveEnd, avant la fin de la navigation (la barre et la page bougent ensemble)', async () => {
    const { nav, router, go } = setup();
    let atResolve: boolean | undefined;
    router.events.subscribe((event) => event instanceof ResolveEnd && (atResolve = nav.tabbarHidden()));
    await go('/propre');
    expect(atResolve).toBe(true);
  });

  it('une navigation annulée après le ResolveEnd remet la valeur de la page affichée', async () => {
    const { nav, router, go } = setup();
    await go('/aide');
    // Une navigation concurrente annule la première entre sa résolution et son affichage.
    router.events.subscribe((event) => event instanceof ResolveEnd && event.url === '/propre' && void router.navigateByUrl('/refusee'));
    await go('/propre');
    await new Promise((resolve) => setTimeout(resolve));
    expect(nav.tabbarHidden()).toBe(false);
  });
});

describe('LcPageNav : titres et pile', () => {
  it('parent : route ancêtre la plus proche qui a un titre, feuille exclue ; URL reconstruite', async () => {
    const { nav, go } = setup();
    await go('/a/b/c');
    expect(nav.title()).toBe('C');
    expect(nav.parent()).toEqual({ title: 'B', url: '/a/b' });
  });

  it('feuille à chemin vide sous une route titrée : le parent est la page du dessus, pas la route qui porte la même URL', async () => {
    const { nav, go } = setup();
    await go('/dossier/42');
    expect(nav.title()).toBe('Dossier');
    expect(nav.parent()).toEqual({ title: 'Dossiers', url: '/dossier' });
    await go('/dossier/42/histo');
    expect(nav.parent()).toEqual({ title: 'Dossier', url: '/dossier/42' });
  });

  it('route à chemin vide : titre hérité du parent par le routeur ; niveau 1 : pas de parent', async () => {
    const { nav, go } = setup();
    await go('/credit');
    expect(nav.title()).toBe('Crédit');
    expect(nav.parent()).toBeNull();
    expect(nav.level()).toBe(1);
  });

  it('?query et fragment : titre et niveau suivent, la transition ne se déclenche pas', async () => {
    const { nav, go } = setup();
    await go('/aide');
    const first = nav.change();
    await go('/aide?x=1#haut');
    expect(nav.change()).toBe(first);
    expect(nav.title()).toBe('Aide');
  });

  it('skipLocationChange : ni transition ni entrée de pile', async () => {
    const { nav, go, location, back } = setup();
    await go('/aide');
    await go('/credit');
    const before = nav.change();
    await go('/credit/detail', { skipLocationChange: true });
    expect(nav.change()).toBe(before);
    expect(nav.level()).toBe(2);
    await back(() => location.back()); // vers /aide : la pile n'a pas reçu /credit/detail
    expect(nav.change()?.to).toBe('/aide');
    expect(nav.direction()).toBe('back');
  });

  it('retour du navigateur vers une page plus profonde, puis avance', async () => {
    const { nav, go, location, back } = setup();
    await go('/credit/detail');
    await go('/credit');
    await back(() => location.back());
    expect(nav.change()).toMatchObject({ to: '/credit/detail', direction: 'back' });
    await back(() => location.forward());
    expect(nav.change()).toMatchObject({ to: '/credit', direction: 'forward' });
  });

  it('replaceUrl : sens normal, et le retour saute l’entrée remplacée', async () => {
    const { nav, go, location, back } = setup();
    await go('/aide');
    await go('/credit');
    await go('/credit/detail', { replaceUrl: true });
    expect(nav.direction()).toBe('forward');
    await back(() => location.back());
    expect(nav.change()).toMatchObject({ to: '/aide', direction: 'back' });
  });

  it('data: { lcPageTransition: false } : pas de transition, mais la pile suit', async () => {
    const { nav, go, location, back } = setup();
    await go('/aide');
    await go('/credit');
    const before = nav.change();
    await go('/muet');
    expect(nav.change()).toBe(before);
    await back(() => location.back()); // /muet → /credit : la pile connaît /muet, donc c'est un retour
    expect(nav.change()).not.toBe(before);
    expect(nav.change()).toMatchObject({ from: '/muet', to: '/credit', direction: 'back' });
  });
});

describe('LcPageNav.previousTitle : titre de l’entrée précédente de l’historique', () => {
  it('liste → détail sans parent : le titre de la liste', async () => {
    const { nav, go } = setup();
    await go('/mes-demandes');
    await go('/mes-demandes/42');
    expect(nav.parent()).toBeNull();
    expect(nav.previousTitle()).toBe('Mes demandes');
  });

  it('arrivée directe : aucune entrée précédente', async () => {
    const { nav, go } = setup();
    await go('/mes-demandes/42');
    expect(nav.previousTitle()).toBe('');
  });

  it('replaceUrl : le titre suit l’entrée remplacée', async () => {
    const { nav, go } = setup();
    await go('/mes-demandes');
    await go('/aide', { replaceUrl: true });
    await go('/mes-demandes/42');
    expect(nav.previousTitle()).toBe('Aide');
  });

  it('retour par popstate : le titre de la nouvelle entrée précédente', async () => {
    const { nav, go, back, location } = setup();
    await go('/mes-demandes');
    await go('/aide');
    await go('/mes-demandes/42');
    expect(nav.previousTitle()).toBe('Aide');
    await back(() => location.back());
    expect(nav.previousTitle()).toBe('Mes demandes');
    await back(() => location.back());
    expect(nav.previousTitle()).toBe('');
  });
});

describe('lcNavStep : titres', () => {
  it('sans titre fourni, la pile ne porte pas de titres', () => {
    expect(lcNavStep({ urls: [], index: -1 }, { url: '/a', trigger: 'imperative' }, []).history).toEqual({ urls: ['/a'], index: 0 });
  });
});

describe('lcNavStep : titres alignés sur les URL', () => {
  const step = (url: string, trigger: 'imperative' | 'popstate', title: string) => ({ url, trigger, title });
  const start = { urls: ['/a', '/b', '/c'], index: 2, titles: ['A', 'B', 'C'] };

  it('nouvelle navigation après un retour : la pile et les titres sont tronqués ensemble', () => {
    const back = lcNavStep(start, step('/b', 'popstate', 'B'), []).history;
    expect(lcNavStep(back, step('/d', 'imperative', 'D'), []).history).toEqual({ urls: ['/a', '/b', '/d'], index: 2, titles: ['A', 'B', 'D'] });
  });

  it('popstate vers l’avant : les titres ne bougent pas, seul l’index', () => {
    const back = lcNavStep(start, step('/a', 'popstate', 'A'), []).history;
    expect(lcNavStep(back, step('/b', 'popstate', 'B'), []).history).toEqual({ urls: ['/a', '/b', '/c'], index: 1, titles: ['A', 'B', 'C'] });
  });
});

describe('LcPageNav : données de route (LcRouteData)', () => {
  it('lcOwnFocus est lu sur la route feuille ; absent, il vaut false', async () => {
    const { nav, go } = setup();
    await go('/aide');
    await go('/propre');
    expect(nav.change()?.ownFocus).toBe(true);
    await go('/aide');
    expect(nav.change()?.ownFocus).toBe(false);
  });
});

describe('LcPageNav : navigateFrom', () => {
  it('depuis une autre page P : la pile devient [P, liste, détail], le retour est nommé et mène à la liste', async () => {
    const { nav, go, location, back } = setup();
    await go('/aide');
    await go('/mes-demandes/nouvelle');
    expect(await nav.navigateFrom('/mes-demandes', ['/mes-demandes', 42])).toBe(true);
    expect(location.path()).toBe('/mes-demandes/42');
    expect(nav.change()).toMatchObject({ from: '/mes-demandes/nouvelle', to: '/mes-demandes/42', direction: 'forward' });
    expect(nav.backTarget()).toMatchObject({ url: null, label: 'Mes demandes' }); // titre pris dans la configuration statique
    await back(() => nav.back());
    expect(location.path()).toBe('/mes-demandes');
    expect(nav.previousUrl()).toBe('/aide');
    await back(() => nav.back());
    expect(location.path()).toBe('/aide'); // le formulaire n'est plus dans l'historique
  });

  it('depuis la liste : navigation en replaceUrl, pile [liste, détail] sans doublon', async () => {
    const { nav, go, location, back } = setup();
    await go('/mes-demandes');
    await go('/mes-demandes/nouvelle');
    await nav.navigateFrom('/mes-demandes', ['/mes-demandes', 42]);
    expect(nav.previousUrl()).toBe('/mes-demandes');
    await back(() => nav.back());
    expect(location.path()).toBe('/mes-demandes');
    expect(nav.previousUrl()).toBeNull();
  });

  it('le titre déjà connu dans la pile prime sur la configuration', async () => {
    const { nav, go } = setup();
    await go('/mes-demandes/43'); // titre « Demande 43 » connu dans la pile
    await go('/mes-demandes/nouvelle');
    await nav.navigateFrom('/mes-demandes/43', ['/mes-demandes', 42]);
    expect(nav.previousTitle()).toBe('Demande 43');
  });

  it('adresse inconnue de la configuration : titre vide', async () => {
    const { nav, go } = setup();
    await go('/aide');
    await go('/mes-demandes/nouvelle');
    await nav.navigateFrom('/inconnue', ['/mes-demandes', 42]);
    expect(nav.previousUrl()).toBe('/inconnue');
    expect(nav.previousTitle()).toBe('');
  });

  it('rien n’est modifié avant la navigation, ni si elle est refusée (CA-4)', async () => {
    const { nav, go, location } = setup();
    await go('/aide');
    await go('/bloquee');
    blocking.on = true;
    const state = location.getState();
    const before = { previous: nav.previousUrl(), title: nav.previousTitle() };
    expect(await nav.navigateFrom('/mes-demandes', ['/mes-demandes', 42])).toBe(false);
    expect(location.path()).toBe('/bloquee');
    expect(location.getState()).toEqual(state);
    expect({ previous: nav.previousUrl(), title: nav.previousTitle() }).toEqual(before);
    // La demande est effacée : une navigation ordinaire suivante n'est pas réécrite.
    blocking.on = false;
    await go('/credit');
    expect(nav.previousUrl()).toBe('/bloquee');
  });

  it('extras.replaceUrl est refusé avec un avertissement', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { nav, go, location } = setup();
    await go('/aide');
    await go('/mes-demandes/nouvelle');
    await nav.navigateFrom('/mes-demandes', ['/mes-demandes', 42], { replaceUrl: true });
    expect(warn).toHaveBeenCalledOnce();
    expect(nav.previousUrl()).toBe('/mes-demandes'); // posée, pas remplacée : [aide, liste, détail]
    expect(location.path()).toBe('/mes-demandes/42');
    warn.mockRestore();
  });

  it('skipLocationChange : ni adresse, ni historique, ni pile ne bougent', async () => {
    const { nav, go, location } = setup();
    await go('/aide');
    await go('/mes-demandes/nouvelle');
    const state = location.getState();
    await nav.navigateFrom('/mes-demandes', ['/mes-demandes', 42], { skipLocationChange: true });
    expect(location.path()).toBe('/mes-demandes/nouvelle');
    expect(location.getState()).toEqual(state);
    expect(nav.previousUrl()).toBe('/aide');
  });

  it('remplacée par une autre navigation avant son ResolveEnd : rien n’est posé, la suivante n’est pas réécrite', async () => {
    const { nav, go, location } = setup();
    await go('/aide');
    await go('/mes-demandes/nouvelle');
    const first = nav.navigateFrom('/mes-demandes', ['/mes-demandes', 42]);
    const second = go('/credit');
    expect(await first).toBe(false);
    expect(await second).toBe(true);
    expect(location.path()).toBe('/credit');
    expect(nav.previousUrl()).toBe('/mes-demandes/nouvelle'); // pile ordinaire : [aide, formulaire, crédit]
  });

  it('échec du chargement de la route : adresse rétablie par le routeur, pile du kit non réécrite', async () => {
    const { nav, router, go, location } = setup();
    await go('/aide');
    await go('/mes-demandes/nouvelle');
    let resolved = false;
    router.events.subscribe((event) => { if (event instanceof ResolveEnd) resolved = true; });
    await expect(nav.navigateFrom('/mes-demandes', ['/cassee'])).rejects.toThrow('chargement refusé');
    expect(resolved).toBe(true); // l'échec vient après le ResolveEnd : l'entrée avait été réécrite
    expect(location.path()).toBe('/mes-demandes/nouvelle'); // canceledNavigationResolution: 'replace' (défaut)
    expect(nav.previousUrl()).toBe('/aide');
    expect(nav.title()).toBe('Nouvelle demande');
  });
});
