import { ChangeDetectionStrategy, Component, ComponentRef, DestroyRef, ElementRef, ViewContainerRef, afterRenderEffect, booleanAttribute, computed, effect, inject, input, isDevMode, untracked } from '@angular/core';
import { IsActiveMatchOptions, Router, RouterLink, isActive as isUrlActive } from '@angular/router';
import { LcIconComponent, LcNavRegistry, LcTruncateDirective } from '@lionelcointot/ui-angular';
import { LcNavArrowComponent } from './nav-arrow.component';
import { LcNavListComponent } from './nav-list.component';
import { lcNavSubActive } from './nav-sub';
import type { LcNavSubItem } from './nav-sub.model';

/**
 * Élément de navigation : `<a lcNavItem routerLink="/credit" icon="landmark">Crédit</a>`.
 * L'élément actif reçoit la classe `lc-nav-item--active` et `aria-current` (`ariaCurrentWhenActive`, `"page"` par défaut). Par défaut l'URL décide
 * (`routerLinkActiveOptions`, mêmes types qu'Angular, par exemple `{ exact: true }` ; `null` : jamais actif) ; `[active]` défini
 * (vrai ou faux) devient la seule source et l'URL est ignorée.
 * Le libellé tient sur une ligne, coupé par « … » (`lcTruncate`) ; la pastille `badge` garde sa taille.
 * Un `button[lcNavItem]` est une action, hors registre de navigation ; il doit porter `type="button"` (aucun défaut posé dans `host`).
 * `subItems` : sous-rubriques, utilisées seulement dans une `lc-nav-list` en `subNav="flyout"` ; la rubrique est alors suivie d'un bouton flèche et active
 * quand l'une de ses sous-rubriques est la page en cours (`aria-current="true"`).
 */
@Component({
  selector: 'a[lcNavItem], button[lcNavItem]',
  imports: [LcIconComponent, LcTruncateDirective],
  template: `
    @if (grouped()) {
      <span class="lc-nav-item__key" aria-hidden="true"></span>
    }
    @if (icon()) {
      <lc-icon class="lc-nav-item__icon" [name]="icon()!" />
    }
    <span lcTruncate class="lc-nav-item__label"><ng-content /></span>
    @if (grouped() && value()) {
      <span class="lc-nav-item__value">{{ value() }}</span>
    }
    @if (badge()) {
      <span class="lc-nav-item__badge">{{ badge() }}</span>
    }
    @if (grouped() && list?.opensPage()) {
      <lc-icon class="lc-nav-item__chevron" name="chevron-right" size="small" aria-hidden="true" />
    }
  `,
  styleUrl: './nav-item.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'lc-nav-item',
    // Le libellé défile au survol et au focus de toute l'entrée (lcTruncate).
    'data-lc-truncate-zone': '',
    '[class.lc-nav-item--active]': 'isActive()',
    '[attr.aria-current]': 'ariaCurrent()',
    '[class.lc-nav-item--indicated]': '!!list && !grouped()',
    '[class.lc-nav-item--grouped]': 'grouped()',
    '[class.lc-nav-item--opening]': 'opening()',
    // Une touche ne se tire pas comme un lien : glisser dehors annule.
    '[attr.draggable]': "grouped() ? 'false' : null",
    '[class.lc-nav-item--has-sub]': 'flyout()',
    '[class.lc-nav-item--collapsed]': 'list?.collapsed()',
    // Une rubrique à panneau n'a pas d'info-bulle en menu réduit : le panneau porte son nom.
    '[attr.title]': 'list?.collapsed() && !flyout() ? label() : null',
    '(click)': 'onClick()',
  },
})
export class LcNavItemComponent {
  protected readonly list = inject(LcNavListComponent, { optional: true });
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly icon = input<string>();
  readonly badge = input<string>();
  /** Valeur courte en fin de ligne (« Claire », « 2 actives ») ; seulement dans une `lc-nav-list variant="grouped"`. */
  readonly value = input<string>();
  /** Rubrique principale : affichée dans la barre d'onglets de `lc-app-shell` (au plus 4) ; sans effet sur un `<button>` (action, hors registre). */
  readonly primary = input(false, { transform: booleanAttribute });
  /** Libellé court de la barre d'onglets de `lc-app-shell` (nom accessible de l'onglet) ; non défini : le libellé du lien. Le menu garde le libellé du lien. */
  readonly tabLabel = input<string>();
  /** Entrée active choisie par l'application (par exemple selon le contexte) ; non définie : l'URL décide. */
  readonly active = input<boolean | undefined>();

  /** Valeur d'`aria-current` quand l'entrée est active (`'true'` pour une section dont on est sur une sous-page) ; même sens que `RouterLinkActive`. */
  readonly ariaCurrentWhenActive = input<'page' | 'location' | 'true'>('page');

  /** Même sens que `RouterLinkActive` : `{ exact: true }`, options de correspondance complètes, ou `null` (jamais actif par l'URL). */
  readonly routerLinkActiveOptions = input<{ exact: boolean } | IsActiveMatchOptions | null>({ exact: false });

  private readonly router = inject(Router);
  private readonly link = inject(RouterLink, { optional: true, self: true });
  // Aucun `RouterLinkActive` : il écrit lui-même `aria-current` (et le retire), ce qui doublerait la source de l'hôte.
  // Mêmes noms que les entrées de `RouterLink` qui changent l'adresse : Angular lie aussi ces entrées à ce composant, ce qui relance le calcul.
  // Les autres entrées de `RouterLink` (`relativeTo`, `queryParamsHandling`…) ne sont prises en compte qu'à la navigation suivante.
  readonly routerLink = input<unknown>();
  readonly queryParams = input<unknown>();
  readonly fragment = input<unknown>();

  /** Adresse du lien, relue à chaque appel (un lien relatif change avec la navigation) ; lue dans un contexte réactif, elle suit les entrées ci-dessus. */
  private currentTree() {
    this.routerLink();
    this.queryParams();
    this.fragment();
    return this.link?.urlTree;
  }

  private readonly routeActive = computed(() => {
    const options = this.routerLinkActiveOptions();
    const tree = this.currentTree();
    if (!options || !tree) return false;
    const match: Partial<IsActiveMatchOptions> =
      'exact' in options
        ? { paths: options.exact ? 'exact' : 'subset', queryParams: options.exact ? 'exact' : 'subset', matrixParams: 'ignored', fragment: 'ignored' }
        : options;
    return isUrlActive(tree, this.router, match)();
  });
  /** Sous-rubriques (récursives) ; sans effet hors d'une `lc-nav-list` en `subNav="flyout"`. */
  readonly subItems = input<readonly LcNavSubItem[]>([]);
  protected readonly flyout = computed(() => this.list?.subNav() === 'flyout' && this.subItems().length > 0);
  /** Active par l'une de ses sous-rubriques (calculé en mode `flyout` seulement). */
  private readonly descendantActive = computed(() => this.flyout() && this.subItems().some((item) => lcNavSubActive(item, this.router)));
  protected readonly isActive = computed(() => this.active() ?? (this.routeActive() || this.descendantActive()));
  /** `ariaCurrentWhenActive` si active par elle-même, `'true'` si elle ne l'est que par une sous-rubrique. */
  protected readonly ariaCurrent = computed(() => {
    if (!this.isActive()) return null;
    return (this.active() ?? this.routeActive()) ? this.ariaCurrentWhenActive() : 'true';
  });
  /** Ligne d'une liste groupée : une touche, avec ses couches à elle, sans fond glissant. */
  protected readonly grouped = computed(() => this.list?.variant() === 'grouped');
  /** La page de cette ligne arrive (route chargée à la demande) : la touche reste enfoncée jusque-là, au lieu de remonter puis de redescendre. Inutile si la ligne ouvre une autre page : elle part avec l'écran. */
  protected readonly opening = computed(() => {
    if (!this.grouped() || this.list?.opensPage()) return false;
    const going = this.router.currentNavigation();
    const tree = this.currentTree();
    return !!going && !!tree && this.router.serializeUrl(going.initialUrl) === this.router.serializeUrl(tree);
  });
  private arrow?: ComponentRef<LcNavArrowComponent>;

  /** Clic sur une rubrique-bouton à sous-rubriques : ouvre son panneau ; sur un lien : l'ouverture au survol en attente est annulée (la page change). */
  protected onClick(): void {
    if (this.element.nativeElement.tagName === 'BUTTON') this.arrow?.instance.activate();
    else this.arrow?.instance.leave();
  }

  constructor() {
    const element = this.element.nativeElement;
    const destroyRef = inject(DestroyRef);
    const container = inject(ViewContainerRef);

    // Bouton flèche : frère juste après la rubrique, seulement pour une rubrique qui a des sous-rubriques en mode `flyout`.
    afterRenderEffect(() => {
      if (!this.flyout()) {
        this.arrow?.destroy();
        this.arrow = undefined;
        return;
      }
      if (!this.arrow) {
        this.arrow = container.createComponent(LcNavArrowComponent);
        this.arrow.setInput('item', element);
        if (isDevMode() && element.tagName === 'A' && !this.link) console.warn("[lcNavItem] un lien avec `subItems` sans `routerLink` : utiliser un `button[lcNavItem]`.");
      }
      this.arrow.setInput('subItems', this.subItems());
    });

    // Inscription au registre de navigation : un bouton est une action, ni rubrique, ni onglet, ni niveau.
    // shortcut: le libellé n'est relu que quand l'adresse, `icon` ou `primary` changent, pas quand le texte projeté change seul ;
    // à lever si un libellé dynamique projeté est utilisé dans la barre d'onglets (lire le texte via un MutationObserver).
    if (element.tagName !== 'BUTTON') {
      const registry = inject(LcNavRegistry);
      afterRenderEffect(() => {
        // Liste groupée : le sommaire d'une page, pas les rubriques de l'application (ni onglet, ni niveau, ni sens des pages).
        if (this.grouped()) return registry.unregister(element);
        const tree = this.currentTree();
        registry.register(element, { url: tree ? this.router.serializeUrl(tree) : '', label: this.label(), icon: this.icon(), primary: this.primary(), active: this.active(), tabLabel: this.tabLabel() });
      });
      destroyRef.onDestroy(() => registry.unregister(element));
    }

    // Dans une liste, le fond actif est porté par son indicateur glissant.
    const list = this.list;
    if (!list) return;
    effect(() => {
      const active = this.isActive() && !this.grouped();
      // `register` lit le signal de la liste : sans `untracked`, l'effet suivrait aussi l'entrée active des autres.
      untracked(() => list.register(element, active));
    });
    destroyRef.onDestroy(() => list.register(element, false));
  }

  /** Texte du libellé (info-bulle et nom accessible en mode réduit). */
  protected label(): string {
    return this.element.nativeElement.querySelector('.lc-nav-item__label')?.textContent?.trim() ?? '';
  }
}
