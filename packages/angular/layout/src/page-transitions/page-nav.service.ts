import { Location } from '@angular/common';
import { DestroyRef, Injectable, computed, inject, isDevMode, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationCancel, NavigationCancellationCode, NavigationEnd, NavigationError, NavigationSkipped, NavigationStart, ResolveEnd, Router, type ActivatedRouteSnapshot, type NavigationExtras, type Routes } from '@angular/router';
import { LcNavRegistry } from '@lionelcointot/ui-angular';
import { LC_NAV_HISTORY_EMPTY, lcInSection, lcNavStep, lcPathLevel, pathOf, type LcNavBy, type LcNavHistory, type LcNavStepInput, type LcPageDirection } from './page-nav.direction';

/** Attente maximale du retour du navigateur (popstate) après `Location.back()` : au-delà, aucune navigation ne vient (historique vide, saut ignoré). */
const BACK_WAIT_MS = 1000;

/**
 * Données de route lues par le cadre d'application, posées sur la route feuille (`data: { … } satisfies LcRouteData`).
 * `lcPageTransition: false` : navigation sans transition ; `lcOwnFocus: true` : la page place son focus, le kit n'y touche pas ;
 * `lcTabbar: 'hidden'` : barre d'onglets du téléphone cachée sur cette page (`LcPageNav.tabbarHidden`).
 */
export interface LcRouteData {
  lcPageTransition?: boolean;
  lcOwnFocus?: boolean;
  lcTabbar?: 'hidden';
}

/** Une navigation qui déclenche une transition ; un nouvel objet à chaque fois, y compris deux fois le même sens. */
export interface LcPageChange {
  readonly direction: LcPageDirection;
  /** Changement de rubrique, aller ou retour : la page bouge de côté (-1 vers une rubrique plus haut dans le menu, 1 plus bas, 0 ordre inconnu : fondu). `null` : en profondeur. */
  readonly lateral: -1 | 0 | 1 | null;
  readonly from: string | null;
  readonly to: string;
  /** Route d'arrivée marquée `lcOwnFocus` : le kit ne place pas le focus. */
  readonly ownFocus: boolean;
  /** @internal Adresse que `navigateFrom` vient de poser comme entrée précédente : le lien qui l'a ouverte n'est plus l'origine du retour. */
  readonly posed?: string;
}

interface Resolved {
  readonly title: string;
  readonly parent: { title: string; url: string } | null;
  readonly transition: boolean;
  readonly ownFocus: boolean;
  readonly tabbarHidden: boolean;
}

/** Titre statique de la route qui correspond exactement à `target` (chemin sans `/` de bord) dans la configuration ; `undefined` sans correspondance. */
function staticTitle(routes: Routes, target: string, prefix = ''): string | undefined {
  for (const route of routes) {
    const full = [prefix, route.path].filter(Boolean).join('/');
    if (full === target && typeof route.title === 'string') return route.title;
    const found = route.children && staticTitle(route.children, target, full);
    if (found) return found;
  }
  return undefined;
}

const urlOf = (snapshot: ActivatedRouteSnapshot): string =>
  '/' + snapshot.pathFromRoot.flatMap((route) => route.url.map((segment) => segment.path)).join('/');

function resolve(root: ActivatedRouteSnapshot, level: number): Resolved {
  const chain = [root];
  while (chain[chain.length - 1].firstChild) chain.push(chain[chain.length - 1].firstChild!);
  const leaf = chain[chain.length - 1];
  // Une route d'ancêtre à chemin vide hérite du titre et a la même URL que la feuille : ce n'est pas une page parente.
  const leafUrl = urlOf(leaf);
  const ancestor = level > 1 ? chain.slice(0, -1).reverse().find((route) => route.title && urlOf(route) !== leafUrl) : undefined;
  const data: LcRouteData = leaf.data;
  return {
    title: leaf.title ?? '',
    parent: ancestor ? { title: ancestor.title!, url: urlOf(ancestor) } : null,
    transition: data.lcPageTransition !== false,
    ownFocus: data.lcOwnFocus === true,
    tabbarHidden: data.lcTabbar === 'hidden',
  };
}

/**
 * Sens, niveau, titre et page parente de la navigation courante, lus sur le routeur (aucun routeur fourni : inerte).
 * Le sens vient de ce qui a déclenché la navigation, jamais de l'adresse (`lcNavStep`) ; `change` reçoit un nouvel objet à chaque navigation qui déclenche une transition
 * (chemin différent, ni `skipLocationChange` ni `data: { lcPageTransition: false }`), premier affichage compris.
 * Niveau = 1 sur l'adresse exacte d'une rubrique de `LcNavRegistry` (même à plusieurs segments), sinon nombre de segments du chemin ;
 * il se corrige quand le menu s'inscrit après la première navigation. L'ordre des rubriques vient aussi de `LcNavRegistry`.
 */
@Injectable({ providedIn: 'root' })
export class LcPageNav {
  private readonly registry = inject(LcNavRegistry);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  private readonly _direction = signal<LcPageDirection>('none');
  private readonly _url = signal('/');
  private readonly _resolved = signal<Resolved | null>(null);
  private readonly _change = signal<LcPageChange | null>(null);
  private readonly _tabbarHidden = signal(false);

  readonly direction = this._direction.asReadonly();
  readonly level = computed(() => this.levelOf(this._url()));
  readonly parent = computed(() => this._resolved()?.parent ?? null);
  readonly title = computed(() => this._resolved()?.title ?? '');
  readonly change = this._change.asReadonly();
  /** Vrai quand la route feuille résolue porte `lcTabbar: 'hidden'` ; lu au `ResolveEnd`, avant l'affichage de la page, comme `lcPageTransition`. */
  readonly tabbarHidden = this._tabbarHidden.asReadonly();
  /** Rubrique du registre qui contient la page (préfixe de segment le plus long) : cible du retour d'une sous-page sans page parente ni historique. */
  private readonly section = computed(() => {
    const path = pathOf(this._url()).replace(/\/$/, '');
    return this.registry.items()
      .filter((item) => { const section = pathOf(item.url).replace(/\/$/, ''); return section !== '' && path.startsWith(`${section}/`); })
      .reduce<{ url: string; label: string } | null>((best, item) => (!best || item.url.length > best.url.length ? item : best), null);
  });
  private readonly _previousUrl = signal<string | null>(null);
  private readonly _previousTitle = signal('');
  /** Nombre d'entrées entre la page affichée et la précédente : plus d'une si la page a changé son filtre d'adresse (`?query`). */
  private previousSteps = 1;
  /** @internal Titre résolu de la page précédente de l'historique ; vide à la première entrée ou si cette page n'avait pas de titre. */
  readonly previousTitle = this._previousTitle.asReadonly();
  private transitions = false;
  private _upcoming: Pick<LcPageChange, 'direction' | 'lateral'> | null = null;
  /** @internal Ce que dit le dernier clic : menu ou onglet (`section`), retour (`back`), sinon rien. Posé par `lcPageTransitions` et par `back()`, gardé à travers une redirection, oublié une fois la navigation finie ou refusée. */
  by: LcNavBy | null = null;
  /** Ce qui a mené à la page affichée. */
  private readonly _by = signal<LcNavBy | undefined>(undefined);
  /** Navigation de `navigateFrom` en cours : `id` est celui de la navigation du routeur, connu à son `NavigationStart`. */
  private posing: { readonly url: string; readonly replace: boolean; id: number | null } | null = null;
  private history = LC_NAV_HISTORY_EMPTY;

  /** @internal Niveau d'une adresse selon les rubriques inscrites au registre (lit le signal `items`). */
  levelOf(url: string): number {
    return lcPathLevel(url, this.order());
  }

  /** @internal Chemin de la page précédente de l'historique, `null` à la première. */
  previousUrl(): string | null {
    return this._previousUrl();
  }

  /** Vrai si la page montre un retour : sous-page, ou rubrique ouverte par un lien du contenu d'une autre rubrique (ouverte par le menu, ou après une connexion, elle n'en a pas). */
  readonly canReturn = computed(() => {
    const previous = this._previousUrl();
    return this.level() > 1 || (previous !== null && this._by() === undefined && lcInSection(previous, this.order(), this._url()));
  });

  /**
   * @internal Cible unique du retour, lue par le libellé du bouton, par `back()` et par le geste. Un lien ramène à la page quittée (`pop` : `Location.back()`, elle retrouve son défilement) si c'est la page parente
   * ou si elle est dans une autre rubrique du menu ; sinon le parent titré, sinon (aucune entrée précédente : lien direct, notification) la rubrique, dans ces deux cas par `replaceUrl` (pas de boucle avec le retour du navigateur) ;
   * sinon l'entrée précédente de l'historique (`url` nul : `Location.back()`), nommée par son titre (vide : aucun nom).
   */
  readonly backTarget = computed<{ url: string | null; label: string; replace: boolean; pop?: boolean }>(() => {
    const previous = this._previousUrl();
    const first = previous === null;
    const parent = this.parent();
    if (previous !== null && this._by() === undefined) {
      const isParent = parent !== null && pathOf(parent.url) === previous;
      const title = this._previousTitle() || (isParent ? parent.title : '');
      if (isParent || lcInSection(previous, this.order(), this._url())) return { url: previous, label: title, replace: false, pop: true };
    }
    if (parent) return { url: parent.url, label: parent.title, replace: first };
    const section = first ? this.section() : null;
    if (section) return { url: section.url, label: section.label, replace: true };
    return { url: null, label: this._previousTitle(), replace: false };
  });

  /**
   * Ouvre `commands` en une seule navigation du routeur en posant `previousUrl` comme entrée précédente : le retour (bouton, geste, navigateur) mène ensuite à `previousUrl`, nommé par son titre.
   * Cas type : un formulaire de création qui ouvre l'objet créé, dont le retour doit mener à la liste et non au formulaire.
   * Rien ne change avant la réussite de la navigation (gardes et résolveurs passés) : refusée ou en erreur, l'adresse, `history.state` et la pile restent intacts.
   * Si l'entrée qui précède la page quittée est déjà `previousUrl`, la navigation remplace la page quittée (`replaceUrl`) ; sinon la page quittée est réécrite en `previousUrl`, sans toucher au reste de l'historique.
   * Le titre de `previousUrl` est celui déjà connu de la pile, sinon le titre statique de la route qui a exactement cette adresse, sinon vide.
   * Ce titre statique n'est trouvé que pour une route exacte à titre texte : ni segment `:id`, ni `loadChildren` pas encore chargé, ni `redirectTo`, ni titre fonction ou résolveur.
   * `extras.replaceUrl` est ignoré (avertissement en développement) : la méthode choisit seule. `urlUpdateStrategy: 'eager'` n'est pas pris en charge.
   * @returns comme `Router.navigate` : `false` si la navigation est refusée.
   */
  navigateFrom(previousUrl: string, commands: readonly unknown[], extras: NavigationExtras = {}): Promise<boolean> {
    const { replaceUrl, ...rest } = extras;
    if (replaceUrl && isDevMode()) console.warn('LcPageNav.navigateFrom : `replaceUrl` est ignoré, la méthode choisit seule de remplacer ou non l\'entrée courante.');
    const replace = this.history.urls[this.history.index - 1] === pathOf(previousUrl);
    const request = { url: previousUrl, replace, id: null as number | null };
    this.posing = request;
    const done = this.router.navigate([...commands], replace ? { ...rest, replaceUrl: true } : rest);
    const clear = () => { if (this.posing === request) this.posing = null; }; // navigation ignorée (même adresse) : aucun événement ne l'efface
    done.then(clear, clear);
    return done;
  }

  /** Pile dont l'entrée courante devient `url` (page quittée réécrite par `navigateFrom`), avec son titre. */
  private reposed(url: string): LcNavHistory {
    const { urls, index, titles = urls.map(() => '') } = this.history;
    const path = pathOf(url);
    const title = titles[urls.lastIndexOf(path)] || staticTitle(this.router.config, path.replace(/^\/|\/$/g, '')) || '';
    return { ...this.history, urls: urls.map((u, i) => (i === index ? path : u)), titles: titles.map((t, i) => (i === index ? title : t)) };
  }

  /** @internal Vrai entre le `ResolveEnd` et le `NavigationEnd` d'une navigation qui va transitionner : seule règle d'éligibilité, lue par `lcPageTransitions` pour ne copier la page quittée que si une transition suit. */
  willTransition(): boolean {
    return this.transitions;
  }

  /** @internal Mouvement de la navigation en cours, connu dès son `ResolveEnd` (avant la création de la page) ; `null` si la page ne change pas. */
  upcoming(): Pick<LcPageChange, 'direction' | 'lateral'> | null {
    return this._upcoming;
  }

  private order(): string[] {
    return this.registry.items().map((item) => item.url);
  }

  /**
   * @internal Retour, vers la page que dit `backTarget`. Commun au bouton `‹ titre` de l'en-tête mobile et au geste. Résolu à la fin de la navigation (`false` : annulée, en erreur, ou aucune dans `BACK_WAIT_MS`).
   */
  back(): Promise<boolean> {
    const target = this.backTarget();
    if (target.url !== null && !target.pop) {
      this.by = 'back';
      return this.router.navigateByUrl(target.url, { replaceUrl: target.replace, scroll: 'manual' }); // `lcPageTransitions` remet le défilement de la page
    }
    // `Location.back()` rend la main avant le popstate : sans attendre la navigation, l'appelant croirait qu'aucune ne vient.
    return new Promise((resolve) => {
      const done = (ok: boolean) => {
        subscription.unsubscribe();
        clearTimeout(timer);
        resolve(ok);
      };
      const subscription = this.router.events.subscribe((event) => {
        if (event instanceof NavigationEnd) done(true);
        else if (event instanceof NavigationCancel || event instanceof NavigationError || event instanceof NavigationSkipped) done(false);
      });
      const timer = setTimeout(() => done(false), BACK_WAIT_MS);
      this.previousSteps > 1 ? this.location.historyGo(-this.previousSteps) : this.location.back();
    });
  }

  constructor() {
    let step: Pick<LcNavStepInput, 'trigger' | 'replace' | 'by' | 'id' | 'restored'> & { skip: boolean } = { trigger: 'imperative', skip: false };
    let resolved: Resolved | null = null;

    this.router.events.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe((event) => {
      if (event instanceof NavigationStart) {
        if (this.posing?.id === null) this.posing.id = event.id;
        const extras = this.router.currentNavigation()?.extras;
        step = {
          trigger: event.navigationTrigger === 'imperative' ? 'imperative' : 'popstate',
          replace: extras?.replaceUrl || event.url === this.router.url, // même adresse rechargée : le routeur n'ajoute pas d'entrée
          by: this.by,
          id: event.id,
          restored: event.restoredState?.navigationId,
          skip: !!extras?.skipLocationChange,
        };
      } else if (event instanceof ResolveEnd) {
        resolved = resolve(event.state.root, lcPathLevel(event.urlAfterRedirects));
        this._tabbarHidden.set(resolved.tabbarHidden);
        const changes = pathOf(event.urlAfterRedirects) !== pathOf(this.router.url);
        this._upcoming = !step.skip && changes ? lcNavStep(this.history, { url: event.urlAfterRedirects, ...step }, this.order()) : null;
        this.transitions = !step.skip && resolved.transition && changes;
        // shortcut: `urlUpdateStrategy: 'eager'` met l'adresse à jour avant le ResolveEnd : l'entrée réécrite serait déjà celle d'arrivée ; non pris en charge, à lever si un consommateur l'utilise. Même limite pour `canceledNavigationResolution: 'computed'` : si la navigation échoue après le ResolveEnd, le routeur ne restaure pas l'adresse et l'entrée réécrite reste `previousUrl` (le défaut `'replace'` la rétablit) ; à lever avec ce réglage.
        if (this.posing?.id === event.id && !this.posing.replace && !step.skip) this.location.replaceState(this.posing.url, '', this.location.getState());
      } else if (event instanceof NavigationSkipped) {
        this.by = null; // entrée du menu déjà active
      } else if (event instanceof NavigationCancel || event instanceof NavigationError) {
        if (this.posing?.id === event.id) this.posing = null;
        // Redirigée ou remplacée par une autre : ce que dit le dernier clic vaut pour celle qui suit.
        if (event instanceof NavigationError || event.code === NavigationCancellationCode.GuardRejected || event.code === NavigationCancellationCode.NoDataFromResolver) this.by = null;
        // Annulée après le ResolveEnd : la page affichée n'a pas changé, la barre non plus.
        this._tabbarHidden.set(this._resolved()?.tabbarHidden ?? false);
      } else if (event instanceof NavigationEnd && resolved) {
        const to = pathOf(event.urlAfterRedirects);
        this.by = null;
        this._url.set(to);
        this._resolved.set(resolved);
        // skipLocationChange : le navigateur n'a pas bougé, la pile non plus.
        if (step.skip) return;
        const from = this.history.urls[this.history.index] ?? null;
        const posed = this.posing?.id === event.id ? this.posing : null;
        if (posed) this.posing = null;
        if (posed && !posed.replace) this.history = this.reposed(posed.url); // avant lcNavStep : le sens et la pile partent de la liste, `from` reste la page quittée
        const next = lcNavStep(this.history, { url: to, title: resolved.title, ...step }, this.order());
        this.history = next.history;
        const { urls, titles, index } = next.history;
        let previous = index - 1;
        while (previous >= 0 && urls[previous] === to) previous--;
        this.previousSteps = previous < 0 ? 1 : index - previous;
        this._previousTitle.set(titles?.[previous] ?? '');
        this._previousUrl.set(urls[previous] ?? null);
        this._by.set(next.history.bys?.[next.history.index]);
        if (from === to || !resolved.transition) return;
        this._direction.set(next.direction);
        this._change.set({ direction: next.direction, lateral: next.lateral, from, to, ownFocus: resolved.ownFocus, ...(posed && { posed: pathOf(posed.url) }) });
      }
    });
  }
}
