import { Location } from '@angular/common';
import { DestroyRef, Injectable, computed, inject, isDevMode, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import { NavigationCancel, NavigationCancellationCode, NavigationEnd, NavigationError, NavigationSkipped, NavigationStart, ResolveEnd, Router, type ActivatedRouteSnapshot, type NavigationExtras, type Routes } from '@angular/router';
import { LcNavRegistry } from '@lionelcointot/ui-angular';
import { LC_NAV_HISTORY_EMPTY, lcNavStep, lcPathLevel, pathOf, type LcNavHistory, type LcNavStepInput, type LcPageDirection } from './page-nav.direction';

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
  readonly from: string | null;
  readonly to: string;
  /** @internal Clés des entrées d'historique quittée (`null` au premier affichage) et affichée. */
  readonly fromKey: number | null;
  readonly toKey: number;
  /** Route d'arrivée marquée `lcOwnFocus` : le kit ne place pas le focus. */
  readonly ownFocus: boolean;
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

/** Entrée d'historique où mène `back()` : la dernière d'un autre chemin, à `delta` crans. */
interface Previous {
  readonly key: number;
  readonly url: string;
  readonly href: string;
  readonly title: string;
  readonly delta: number;
  /** La page affichée a été ouverte par un lien du contenu. */
  readonly byLink: boolean;
}

const navigationIdOf = (state: unknown): number | null => (state as { navigationId?: number } | null | undefined)?.navigationId ?? null;

/**
 * Sens, niveau, titre et page parente de la navigation courante, lus sur le routeur (aucun routeur fourni : inerte).
 * Le sens vient du geste (`announce`, popstate), jamais des adresses ; `change` reçoit un nouvel objet à chaque navigation qui déclenche une transition
 * (chemin différent, ni `skipLocationChange` ni `data: { lcPageTransition: false }`), premier affichage compris.
 * Niveau = 1 sur l'adresse exacte d'une rubrique de `LcNavRegistry` (même à plusieurs segments), sinon nombre de segments du chemin ;
 * il se corrige quand le menu s'inscrit après la première navigation.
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
  readonly level = computed(() => lcPathLevel(this._url(), this.registry.items().map((item) => item.url)));
  readonly parent = computed(() => this._resolved()?.parent ?? null);
  readonly title = computed(() => this._resolved()?.title ?? '');
  readonly change = this._change.asReadonly();
  /** Vrai quand la route feuille résolue porte `lcTabbar: 'hidden'` ; lu au `ResolveEnd`, avant l'affichage de la page, comme `lcPageTransition`. */
  readonly tabbarHidden = this._tabbarHidden.asReadonly();
  /** Rubrique du registre qui contient la page (préfixe de segment le plus long) : cible du retour d'une sous-page sans page parente ni historique. */
  private readonly section = computed(() => this.sectionAt(this._url(), false));

  /** Rubrique du registre au préfixe de segment le plus long ; `self` : la page peut être la rubrique elle-même. */
  private sectionAt(url: string, self = true): { url: string; label: string } | null {
    const path = pathOf(url).replace(/\/$/, '');
    return this.registry.items()
      .filter((item) => { const section = pathOf(item.url).replace(/\/$/, ''); return section !== '' && ((self && path === section) || path.startsWith(`${section}/`)); })
      .reduce<{ url: string; label: string } | null>((best, item) => (!best || item.url.length > best.url.length ? item : best), null);
  }
  private readonly _previous = signal<Previous | null>(null);
  /**
   * Vrai si la page montre un retour : sous-page, ou rubrique ouverte par un lien du contenu depuis une autre rubrique du menu.
   * Une page hors du menu (connexion) ou la rubrique elle-même (formulaire enregistré) n'en donne pas à une rubrique.
   */
  readonly canReturn = computed(() => {
    if (this.level() > 1) return true;
    const previous = this._previous();
    if (!previous?.byLink) return false;
    const from = this.sectionAt(previous.url);
    return !!from && from !== this.sectionAt(this._url());
  });
  /** @internal Titre de la page d'avant ; vide sans elle ou si elle n'avait pas de titre. */
  readonly previousTitle = computed(() => this._previous()?.title ?? '');
  private next: LcPageDirection | null = null;
  private nextKey: number | null = null;
  /** Dernière clé d'avant `forget()` : ces entrées ne sont plus proposées au retour. */
  private forgottenKey = 0;
  /** @internal `forget()`, annoncé à `lcPageTransitions` dans la même tâche (un `effect` arriverait après la navigation qui suit). */
  readonly forgotten = new Subject<void>();
  /** Geste annoncé, en attente de la navigation qu'il déclenche. */
  private gesture: 'back' | 'section' | undefined;
  private gestureExpiry: ReturnType<typeof setTimeout> | undefined;
  /** Navigation de `navigateFrom` en cours : `id` est celui de la navigation du routeur, connu à son `NavigationStart`. */
  private posing: { readonly url: string; readonly replace: boolean; id: number | null } | null = null;
  private history = LC_NAV_HISTORY_EMPTY;

  /**
   * Oublie les pages déjà vues. À appeler quand ce qu'elles montraient ne doit plus réapparaître (déconnexion, changement de compte ou d'espace) sans rechargement,
   * avant ou après la navigation qui suit : les photos gardées pour le retour sont détruites, celle à l'écran et le geste en cours sont coupés, la page affichée
   * n'est pas photographiée quand on la quitte, et aucun retour n'est proposé vers une page d'avant. L'historique du navigateur, lui, ne s'efface pas : son
   * Précédent y mène encore, et la page se rend alors comme une neuve (aux gardes de route de l'interdire).
   */
  forget(): void {
    this.forgottenKey = Math.max(0, ...this.history.entries.map((entry) => entry.key));
    this._previous.set(null);
    this.forgotten.next();
  }

  /** @internal Chemin de la page d'avant (d'un autre chemin que l'affichée), `null` sans elle. */
  previousUrl(): string | null {
    return this._previous()?.url ?? null;
  }

  /** @internal Clé de son entrée d'historique. */
  previousKey(): number | null {
    return this._previous()?.key ?? null;
  }

  /** @internal La même, `?query` comprise. */
  previousHref(): string | null {
    return this._previous()?.href ?? null;
  }

  /**
   * @internal Cible unique du retour, lue par le libellé du bouton, par `back()` et par le geste : la page d'avant (`url` nul : on revient dans l'historique), nommée par son titre (vide : aucun nom) ;
   * sans elle (lien direct, rechargement), la page parente, sinon la rubrique, en remplaçant l'entrée.
   */
  readonly backTarget = computed<{ url: string | null; label: string; replace: boolean }>(() => {
    const previous = this._previous();
    if (previous) return { url: null, label: previous.title, replace: false };
    const parent = this.parent();
    if (parent) return { url: parent.url, label: parent.title, replace: true };
    const section = this.section();
    if (section) return { url: section.url, label: section.label, replace: true };
    return { url: null, label: '', replace: false };
  });

  /** @internal Geste qui va déclencher une navigation ; oublié à la tâche suivante si rien ne part. */
  announce(gesture: 'back' | 'section'): void {
    clearTimeout(this.gestureExpiry);
    this.gesture = gesture;
    this.gestureExpiry = setTimeout(() => (this.gesture = undefined));
  }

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
    const replace = this.history.entries[this.history.index - 1]?.url === pathOf(previousUrl);
    const request = { url: previousUrl, replace, id: null as number | null };
    this.posing = request;
    const done = this.router.navigate([...commands], replace ? { ...rest, replaceUrl: true } : rest);
    const clear = () => { if (this.posing === request) this.posing = null; }; // navigation ignorée (même adresse) : aucun événement ne l'efface
    done.then(clear, clear);
    return done;
  }

  /** Pile dont l'entrée courante devient `url` (page quittée réécrite par `navigateFrom`), avec son titre ; le `navigationId` de `history.state` est gardé. */
  private reposed(url: string): LcNavHistory {
    const { entries, index } = this.history;
    const path = pathOf(url);
    const title = [...entries].reverse().find((entry) => entry.url === path)?.title || staticTitle(this.router.config, path.replace(/^\/|\/$/g, '')) || '';
    const key = Math.max(...entries.map((entry) => entry.key)) + 1;
    return { entries: entries.map((entry, i) => (i === index ? { ...entry, key, url: path, href: this.router.serializeUrl(this.router.parseUrl(url)), title } : entry)), index };
  }

  /** @internal Sens de la navigation en cours, connu entre son `ResolveEnd` et son `NavigationEnd` ; `null` si elle ne transitionnera pas (seule règle d'éligibilité, lue par `lcPageTransitions`). */
  upcoming(): LcPageDirection | null {
    return this.next;
  }

  /** @internal Clé de l'entrée où mène la navigation en cours : connue de la mémoire des pages, c'est une page déjà vue. */
  upcomingKey(): number | null {
    return this.nextKey;
  }

  /**
   * @internal Retour, commun au bouton `‹ titre` et au geste ; la cible est celle de `backTarget`. Résolu à la fin de la navigation (`false` : annulée, en erreur, ou aucune dans `BACK_WAIT_MS`).
   */
  back(): Promise<boolean> {
    const target = this.backTarget();
    if (target.url !== null) {
      this.announce('back');
      return this.router.navigateByUrl(target.url, { replaceUrl: target.replace });
    }
    // L'historique rend la main avant le popstate : sans attendre la navigation, l'appelant croirait qu'aucune ne vient.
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
      const delta = this._previous()?.delta;
      if (delta) this.location.historyGo(delta);
      else this.location.back();
    });
  }

  constructor() {
    let step: Pick<LcNavStepInput, 'trigger' | 'replace' | 'gesture' | 'restoredId'> & { skip: boolean } = { trigger: 'imperative', skip: false };
    let resolved: Resolved | null = null;

    this.router.events.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe((event) => {
      if (event instanceof NavigationStart) {
        if (this.posing?.id === null) this.posing.id = event.id;
        const extras = this.router.currentNavigation()?.extras;
        step = {
          trigger: event.navigationTrigger === 'imperative' ? 'imperative' : 'popstate',
          gesture: this.gesture,
          restoredId: navigationIdOf(event.restoredState),
          replace: extras?.replaceUrl || event.url === this.router.url, // même adresse rechargée : le routeur n'ajoute pas d'entrée
          skip: !!extras?.skipLocationChange,
        };
        this.gesture = undefined;
      } else if (event instanceof ResolveEnd) {
        resolved = resolve(event.state.root, lcPathLevel(event.urlAfterRedirects));
        this._tabbarHidden.set(resolved.tabbarHidden);
        const transitions = !step.skip && resolved.transition && pathOf(event.urlAfterRedirects) !== pathOf(this.router.url);
        const stepped = transitions ? lcNavStep(this.history, { url: event.urlAfterRedirects, ...step }) : null;
        this.next = stepped?.direction ?? null;
        this.nextKey = stepped?.history.entries[stepped.history.index].key ?? null;
        // shortcut: `urlUpdateStrategy: 'eager'` met l'adresse à jour avant le ResolveEnd : l'entrée réécrite serait déjà celle d'arrivée ; non pris en charge, à lever si un consommateur l'utilise. Même limite pour `canceledNavigationResolution: 'computed'` : si la navigation échoue après le ResolveEnd, le routeur ne restaure pas l'adresse et l'entrée réécrite reste `previousUrl` (le défaut `'replace'` la rétablit) ; à lever avec ce réglage.
        if (this.posing?.id === event.id && !this.posing.replace && !step.skip) this.location.replaceState(this.posing.url, '', this.location.getState());
      } else if (event instanceof NavigationSkipped) {
        this.gesture = undefined; // entrée du menu déjà active : rien ne part
      } else if (event instanceof NavigationCancel || event instanceof NavigationError) {
        if (this.posing?.id === event.id) this.posing = null;
        // Une garde qui redirige ouvre une autre navigation : elle reste celle du même geste.
        if (event instanceof NavigationCancel && event.code === NavigationCancellationCode.Redirect) {
          // Précédent vers une adresse redirigée : la redirection est impérative, mais le geste était un retour.
          const gesture = step.gesture ?? (step.trigger === 'popstate' && lcNavStep(this.history, { url: event.url, ...step }).direction === 'back' ? 'back' : undefined);
          if (gesture) this.announce(gesture);
        }
        // Annulée après le ResolveEnd : la page affichée n'a pas changé, la barre non plus.
        this._tabbarHidden.set(this._resolved()?.tabbarHidden ?? false);
      } else if (event instanceof NavigationEnd && resolved) {
        const to = pathOf(event.urlAfterRedirects);
        this._url.set(to);
        this._resolved.set(resolved);
        // skipLocationChange : le navigateur n'a pas bougé, la pile non plus.
        if (step.skip) return;
        const left = this.history.entries[this.history.index];
        const posed = this.posing?.id === event.id ? this.posing : null;
        if (posed) this.posing = null;
        if (posed && !posed.replace) this.history = this.reposed(posed.url); // avant lcNavStep : la pile part de la liste, `from` reste la page quittée
        // shortcut: après une entrée inconnue ou une navigation de l'historique refusée, la pile et celle du navigateur peuvent diverger d'un cran ; à lever avec l'API Navigation (hors Baseline 2024).
        const next = lcNavStep(this.history, { url: event.urlAfterRedirects, title: resolved.title, id: navigationIdOf(this.location.getState()) ?? event.id, ...step });
        this.history = next.history;
        const { entries, index } = next.history;
        let before = index - 1;
        while (before >= 0 && entries[before].url === to) before--;
        this._previous.set(before < 0 || entries[before].key <= this.forgottenKey ? null : { key: entries[before].key, url: entries[before].url, href: entries[before].href ?? entries[before].url, title: entries[before].title, delta: before - index, byLink: !entries[index].gesture });
        const from = left?.url ?? null;
        if (from === to || !resolved.transition) return;
        this._direction.set(next.direction);
        this._change.set({ direction: next.direction, from, to, fromKey: left?.key ?? null, toKey: entries[index].key, ownFocus: resolved.ownFocus });
      }
    });
  }
}
