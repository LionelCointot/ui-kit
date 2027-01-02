import { CdkMenu, CdkMenuItem } from '@angular/cdk/menu';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, Injector, TemplateRef, afterNextRender, afterRenderEffect, booleanAttribute, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { LC_LABELS, LcIconComponent, LcNavRegistry, lcPlaceIndicator, lcStretchRelief } from '@lionelcointot/ui-angular';
import { filter } from 'rxjs';
import { LcNavMenuAimDirective, LcNavTrigger, lcNavSubActive, lcNavSubCurrent } from './nav-sub';
import type { LcNavSubItem, LcNavSubItemContext } from './nav-sub.model';

/** Largeur minimale d'un menu fixe sur le côté : en dessous, les sous-rubriques s'affichent niveau par niveau. */
const CASCADE_QUERY = '(min-width: 1024px)';

/** Un niveau affiché dans la liste (forme niveau par niveau). `opener` : ce qui l'a ouvert, où le focus revient (la flèche de la rubrique, ou l'index de la ligne du niveau parent). */
export interface NavLevel {
  readonly items: () => readonly LcNavSubItem[];
  readonly title: string;
  readonly opener: HTMLElement | number;
}

/**
 * Liste de navigation : conteneur d'éléments `a[lcNavItem]`. À placer dans un `<nav>` (par exemple
 * l'emplacement `[lcShellNav]` de `lc-app-shell`, qui fournit le repère de navigation).
 * Avec `subNav="flyout"`, une rubrique qui a des `subItems` ouvre ses sous-rubriques dans des panneaux en cascade à droite de la liste.
 */
@Component({
  selector: 'lc-nav-list',
  imports: [CdkMenu, CdkMenuItem, LcNavMenuAimDirective, LcNavTrigger, LcIconComponent, NgTemplateOutlet, RouterLink],
  template: `
    <span #indicator class="lc-nav-list__indicator lc-nav-list__indicator--hidden" aria-hidden="true"><span class="lc-nav-list__stretch"></span></span>
    <ng-content />

    <!-- Forme niveau par niveau : les rubriques projetées sont masquées par la feuille globale ; les lignes ne sont jamais des lcNavItem (registre de navigation). -->
    @if (level(); as level) {
      <div class="lc-nav-list__level">
        <button type="button" class="lc-nav-list__back" [attr.aria-label]="labels.navBackFrom(level.title)" (click)="back()">
          <lc-icon name="chevron-left" aria-hidden="true" />
          <span>{{ level.title }}</span>
        </button>
        @let icons = hasIcon(level.items());
        <ul class="lc-nav-list__sub-list">
          @for (item of level.items(); track $index) {
            <li>
              @if (item.routerLink) {
                <a class="lc-nav-sub-item" [routerLink]="item.routerLink" [class.lc-nav-sub-item--active]="current(item)" [class.lc-nav-sub-item--ancestor]="ancestor(item)" [attr.aria-current]="current(item) ? 'page' : null">
                  <ng-container *ngTemplateOutlet="row; context: { $implicit: item, icons: icons, arrow: false }" />
                </a>
                @if (hasKids(item)) {
                  <button type="button" class="lc-nav-sub-item__enter" [attr.aria-label]="labels.navSubItemsOf(item.label)" (click)="open(item, $index)">
                    <lc-icon class="lc-nav-sub-item__arrow" name="chevron-right" aria-hidden="true" />
                  </button>
                }
              } @else if (item.action || hasKids(item)) {
                <button type="button" class="lc-nav-sub-item" [class.lc-nav-sub-item--ancestor]="ancestor(item)" (click)="press(item, $index)">
                  <ng-container *ngTemplateOutlet="row; context: { $implicit: item, icons: icons }" />
                </button>
              } @else {
                <button type="button" class="lc-nav-sub-item" aria-disabled="true">
                  <ng-container *ngTemplateOutlet="row; context: { $implicit: item, icons: icons }" />
                </button>
              }
            </li>
          }
        </ul>
      </div>
    }

    <!-- Un niveau de panneau, récursif : rendu dans la surcouche du CDK, à l'ouverture seulement ; styles dans la feuille globale. -->
    <ng-template #panel let-items="items" let-title="title" let-level="level">
      <div cdkMenu lcNavMenuAim #menu="cdkMenu" class="lc-menu-panel lc-nav-panel" data-lc-material="layer" [class.lc-nav-panel--icons]="hasIcon(items)"
        [attr.aria-label]="title" [attr.data-lc-nav-level]="level" (keydown.arrowleft)="level === 1 && menu.menuStack.closeAll({ focusParentTrigger: true })">
        @if (level === 1 && collapsed()) {
          <p class="lc-nav-panel__title" aria-hidden="true">{{ title }}</p>
        }
        @for (item of items; track $index) {
          @if (item.routerLink) {
            <a cdkMenuItem lcNavTrigger #t="lcNavTrigger" class="lc-nav-sub-item" [routerLink]="item.routerLink" [class.lc-nav-sub-item--open]="t.isOpen()"
              [class.lc-nav-sub-item--active]="current(item)" [class.lc-nav-sub-item--ancestor]="ancestor(item)" [attr.aria-current]="current(item) ? 'page' : null"
              [cdkMenuTriggerFor]="hasKids(item) ? panel : null" [cdkMenuTriggerData]="{ items: item.children, title: item.label, level: level + 1 }" (click)="pick(item, t)">
              <ng-container *ngTemplateOutlet="row; context: { $implicit: item, icons: hasIcon(items) }" />
            </a>
          } @else {
            <button cdkMenuItem lcNavTrigger #t="lcNavTrigger" type="button" class="lc-nav-sub-item" [class.lc-nav-sub-item--open]="t.isOpen()"
              [class.lc-nav-sub-item--ancestor]="ancestor(item)" [cdkMenuItemDisabled]="!item.action && !hasKids(item)"
              [cdkMenuTriggerFor]="hasKids(item) ? panel : null" [cdkMenuTriggerData]="{ items: item.children, title: item.label, level: level + 1 }" (click)="pick(item, t)">
              <ng-container *ngTemplateOutlet="row; context: { $implicit: item, icons: hasIcon(items) }" />
            </button>
          }
        }
      </div>
    </ng-template>

    <!-- Intérieur d'une ligne : le gabarit de l'application, ou l'icône et le libellé ; la flèche est toujours au kit. -->
    <ng-template #row let-item let-icons="icons" let-arrow="arrow">
      @if (subItemTemplate(); as template) {
        <ng-container *ngTemplateOutlet="template; context: { $implicit: item, active: active(item), icons: !!icons }" />
      } @else {
        @if (item.icon) {
          <lc-icon size="medium" [name]="item.icon" />
        } @else if (icons) {
          <span class="lc-nav-sub-item__icon-gap"></span>
        }
        <span class="lc-nav-sub-item__label">{{ item.label }}</span>
      }
      @if (hasKids(item) && arrow !== false) {
        <lc-icon class="lc-nav-sub-item__arrow" name="chevron-right" aria-hidden="true" />
      }
    </ng-template>
  `,
  styleUrl: './nav-list.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'lc-nav-list', '[class.lc-nav-list--grouped]': "variant() === 'grouped'", '(keydown)': 'onKeydown($event)','[class.lc-nav-list--collapsed]': 'collapsed()', '[class.lc-nav-list--ready]': 'ready()', '[class.lc-nav-list--level]': 'levels().length > 0' },
})
export class LcNavListComponent {
  /** Mode réduit : seules les icônes sont visibles, le libellé passe en info-bulle native, sauf pour une rubrique à panneau, dont le panneau porte le nom. */
  readonly collapsed = input(false, { transform: booleanAttribute });

  /**
   * `menu` (défaut) : les rubriques de l'application, un fond glisse sous la page en cours. `grouped` : le sommaire d'une page (réglages), chaque `lc-nav-group` est une carte
   * et chaque ligne une touche, qui s'enfonce au choix pendant que l'ancienne remonte ; ses lignes ne sont pas des rubriques, et `collapsed` et `subNav` n'y servent pas.
   */
  readonly variant = input<'menu' | 'grouped'>('menu');
  /** Liste groupée au téléphone : chaque ligne ouvre une autre page, elle montre donc une flèche. */
  readonly opensPage = input(false, { transform: booleanAttribute });
  /** Sous-rubriques : `page` (défaut, la rubrique est un simple lien, `subItems` est ignoré) ou `flyout` (panneaux en cascade ; niveau par niveau en tiroir ou sous 1 024 px). */
  readonly subNav = input<'page' | 'flyout'>('page');
  /** Gabarit de l'intérieur d'une ligne de sous-rubrique, à tous les niveaux ; non défini : l'icône et le libellé. La flèche, l'élément et ses attributs restent au kit. */
  readonly subItemTemplate = input<TemplateRef<LcNavSubItemContext>>();

  /** Vrai après la première mesure de l'indicateur : avant, il se pose sans transition. */
  protected readonly ready = signal(false);
  private readonly activeItem = signal<HTMLElement | null>(null);
  private readonly indicator = viewChild.required<ElementRef<HTMLElement>>('indicator');
  private placedItem: HTMLElement | null = null;
  /** @internal */
  readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly router = inject(Router);
  private readonly drawer = inject(LcNavRegistry).drawer;
  private readonly wide = signal(true);
  /** Panneaux en cascade : menu fixe sur le côté (pas dans un tiroir) d'au moins 1 024 px ; sinon niveau par niveau. @internal */
  readonly cascade = computed(() => this.subNav() === 'flyout' && !this.drawer() && this.wide());
  /** Panneau du CDK, récursif. @internal */
  readonly panel = viewChild.required<TemplateRef<unknown>>('panel');

  protected readonly labels = inject(LC_LABELS);
  private readonly injector = inject(Injector);
  /** Pile des niveaux affichés (forme niveau par niveau) ; vide : les rubriques. */
  protected readonly levels = signal<readonly NavLevel[]>([]);
  protected readonly level = computed(() => this.levels().at(-1));

  /** Vide la pile si elle a été ouverte par cette flèche (rubrique retirée ou sans sous-rubrique). @internal */
  drop(opener: HTMLElement): void {
    if (this.levels()[0]?.opener === opener) this.clear();
  }

  /** Pile vidée ; un tableau neuf à chaque appel replacerait l'indicateur pour rien, d'où le test. Le focus qui était dans le niveau revient à la flèche qui l'a ouvert, si elle existe encore. */
  private clear(): void {
    const opener = untracked(this.levels)[0]?.opener;
    if (opener === undefined) return;
    const inLevel = this.host.nativeElement.querySelector('.lc-nav-list__level')?.contains(this.host.nativeElement.ownerDocument.activeElement);
    this.levels.set([]);
    if (inLevel && typeof opener !== 'number') this.focusAfterRender(() => (opener.isConnected ? opener : null));
  }

  /** Ouvre un niveau dans la liste ; le focus va sur sa ligne de retour. @internal */
  push(level: NavLevel): void {
    this.levels.update((levels) => [...levels, level]);
    this.focusAfterRender(() => this.host.nativeElement.querySelector<HTMLElement>('.lc-nav-list__back'));
  }

  private focusAfterRender(target: () => HTMLElement | null | undefined): void {
    afterNextRender(() => target()?.focus(), { injector: this.injector });
  }

  protected back(): void {
    const opener = this.levels().at(-1)?.opener;
    this.levels.update((levels) => levels.slice(0, -1));
    this.focusAfterRender(() => {
      if (typeof opener !== 'number') return opener;
      const row = this.host.nativeElement.querySelectorAll('.lc-nav-list__sub-list > li')[opener];
      return row?.querySelector<HTMLElement>('.lc-nav-sub-item__enter') ?? row?.querySelector<HTMLElement>('a, button');
    });
  }

  /** Ligne d'un niveau : l'action s'exécute (et le niveau reste affiché) ; sans action, la ligne entre dans son niveau. */
  protected press(item: LcNavSubItem, index: number): void {
    if (item.action) item.action();
    else this.open(item, index);
  }

  protected open(item: LcNavSubItem, index: number): void {
    this.push({ items: () => item.children ?? [], title: item.label, opener: index });
  }

  protected hasKids = (item: LcNavSubItem) => (item.children?.length ?? 0) > 0;
  protected hasIcon = (items: readonly LcNavSubItem[]) => items.some((item) => !!item.icon);
  protected active = (item: LcNavSubItem) => lcNavSubActive(item, this.router);
  protected current = (item: LcNavSubItem) => lcNavSubCurrent(item, this.router);
  /** Ancêtre de la page en cours (qui n'est pas elle-même la page en cours). */
  protected ancestor = (item: LcNavSubItem) => this.active(item) && !this.current(item);

  /** Activation d'une ligne : l'action s'exécute, et une ligne qui mène quelque part (adresse ou action) ferme tout, même si elle a des enfants. */
  protected pick(item: LcNavSubItem, trigger: LcNavTrigger): void {
    if (!item.routerLink) item.action?.();
    if (item.routerLink || item.action) trigger.closeAll({ focusParentTrigger: true });
  }

  constructor() {
    // Largeur et page ne comptent qu'en `flyout` : sinon ni écouteur, ni abonnement.
    effect((onCleanup) => {
      if (this.subNav() !== 'flyout') return;
      const query = typeof matchMedia === 'function' ? matchMedia(CASCADE_QUERY) : null;
      const update = () => this.wide.set(query?.matches ?? true);
      update();
      query?.addEventListener('change', update);
      const navigation = this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => this.clear());
      onCleanup(() => {
        query?.removeEventListener('change', update);
        navigation.unsubscribe();
      });
    });
    // La forme change, ou la page change : retour aux rubriques.
    effect(() => {
      this.cascade();
      this.clear();
    });
    // Changement d'élément actif : l'indicateur glisse.
    afterRenderEffect(() => this.place(this.activeItem(), false));
    // La pile change (les rubriques réapparaissent à la même hauteur ou non) ou bascule `collapsed` : nouvelle mesure, sans glissement.
    afterRenderEffect(() => {
      this.levels();
      this.collapsed();
      this.place(untracked(() => this.activeItem()), true);
    });
    afterRenderEffect((onCleanup) => {
      // Dépliage ou repli d'un groupe : la liste change de taille, l'indicateur se remesure sans glisser.
      const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => this.place(untracked(() => this.activeItem()), true));
      observer?.observe(this.host.nativeElement);
      onCleanup(() => observer?.disconnect());
    });
  }

  /** Liste groupée : les flèches, Début et Fin passent d'une ligne à l'autre, d'un groupe au suivant ; Tab et Entrée restent ceux des liens. */
  protected onKeydown(event: KeyboardEvent): void {
    if (this.variant() !== 'grouped' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const rows = [...this.host.nativeElement.querySelectorAll<HTMLElement>('.lc-nav-item')].filter((row) => !row.closest('[inert]'));
    const at = rows.indexOf(event.target as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 }[event.key];
    if (at < 0 || to === undefined) return;
    event.preventDefault();
    rows[to]?.focus();
  }

  /** Appelé par chaque `lcNavItem` de la liste quand son état actif change. */
  register(item: HTMLElement, active: boolean): void {
    if (active) this.activeItem.set(item);
    else if (this.activeItem() === item) this.activeItem.set(null);
  }

  /** Place l'indicateur sous `item` ; masqué sans élément visible. Sans glissement si `instant`, à la réapparition ou pour le même élément. */
  private place(item: HTMLElement | null, instant: boolean): void {
    const indicator = this.indicator().nativeElement;
    const box = item?.getBoundingClientRect();
    // Un groupe replié est `inert` dès le début du repli animé, alors que ses éléments gardent une taille tant qu'il se referme.
    const visible = !!box && (box.width > 0 || box.height > 0) && !item?.closest('[inert]');
    const wasHidden = indicator.classList.contains('lc-nav-list__indicator--hidden');
    indicator.classList.toggle('lc-nav-list__indicator--hidden', !visible);
    if (visible) {
      const host = this.host.nativeElement;
      // shortcut: écriture directe dans le DOM, car l'ordre classe `--instant` / position doit être synchrone dans ce rappel ; à lever si l'on passe aux liaisons de signaux.
      indicator.classList.toggle('lc-nav-list__indicator--instant', instant || wasHidden || item === this.placedItem);
      // `scrollTop` : la position est relative au contenu de la liste, qui peut défiler. Bord fixe de la boîte : bas de la liste (`scrollHeight` compterait l'indicateur lui-même).
      const start = box.top - host.getBoundingClientRect().top + host.scrollTop;
      lcPlaceIndicator(indicator, 'y', start, start + box.height, Math.max(start + box.height, host.clientHeight + host.scrollTop));
      lcStretchRelief(indicator);
    }
    this.placedItem = visible ? item : null;
    this.ready.set(true);
  }
}
