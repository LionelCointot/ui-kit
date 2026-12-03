import { CdkMenu, CdkMenuItem } from '@angular/cdk/menu';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, TemplateRef, afterRenderEffect, booleanAttribute, computed, inject, input, signal, untracked, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LcIconComponent, LcNavRegistry, lcPlaceIndicator } from '@lionelcointot/ui-angular';
import { LcNavMenuAimDirective, LcNavTrigger, lcNavSubActive, lcNavSubCurrent } from './nav-sub';
import type { LcNavSubItem, LcNavSubItemContext } from './nav-sub.model';

/** Largeur minimale d'un menu fixe sur le côté : en dessous, les sous-rubriques s'affichent niveau par niveau. */
const CASCADE_QUERY = '(min-width: 1024px)';

/**
 * Liste de navigation : conteneur d'éléments `a[lcNavItem]`. À placer dans un `<nav>` (par exemple
 * l'emplacement `[lcShellNav]` de `lc-app-shell`, qui fournit le repère de navigation).
 * Avec `subNav="flyout"`, une rubrique qui a des `subItems` ouvre ses sous-rubriques dans des panneaux en cascade à droite de la liste.
 */
@Component({
  selector: 'lc-nav-list',
  imports: [CdkMenu, CdkMenuItem, LcNavMenuAimDirective, LcNavTrigger, LcIconComponent, NgTemplateOutlet, RouterLink],
  template: `
    <span #indicator class="lc-nav-list__indicator lc-nav-list__indicator--hidden" aria-hidden="true"></span>
    <ng-content />

    <!-- Un niveau de panneau, récursif : rendu dans la surcouche du CDK, à l'ouverture seulement ; styles dans la feuille globale. -->
    <ng-template #panel let-items="items" let-title="title" let-level="level">
      <div cdkMenu lcNavMenuAim #menu="cdkMenu" class="lc-menu-panel lc-nav-panel" [class.lc-nav-panel--icons]="hasIcon(items)"
        [attr.aria-label]="title" [attr.data-lc-nav-level]="level" (keydown.arrowleft)="level === 1 && menu.menuStack.closeAll({ focusParentTrigger: true })">
        @if (level === 1 && collapsed()) {
          <p class="lc-nav-panel__title" aria-hidden="true">{{ title }}</p>
        }
        @for (item of items; track $index) {
          @if (item.routerLink) {
            <a cdkMenuItem lcNavTrigger #t="lcNavTrigger" class="lc-nav-sub-item" [routerLink]="item.routerLink" [class.lc-nav-sub-item--open]="t.isOpen()"
              [class.lc-nav-sub-item--active]="active(item)" [attr.aria-current]="current(item) ? 'page' : null"
              [cdkMenuTriggerFor]="hasKids(item) ? panel : null" [cdkMenuTriggerData]="{ items: item.children, title: item.label, level: level + 1 }" (click)="pick(item, t)">
              <ng-container *ngTemplateOutlet="row; context: { $implicit: item, icons: hasIcon(items) }" />
            </a>
          } @else {
            <button cdkMenuItem lcNavTrigger #t="lcNavTrigger" type="button" class="lc-nav-sub-item" [class.lc-nav-sub-item--open]="t.isOpen()"
              [class.lc-nav-sub-item--active]="active(item)" [cdkMenuItemDisabled]="!item.action && !hasKids(item)"
              [cdkMenuTriggerFor]="hasKids(item) ? panel : null" [cdkMenuTriggerData]="{ items: item.children, title: item.label, level: level + 1 }" (click)="pick(item, t)">
              <ng-container *ngTemplateOutlet="row; context: { $implicit: item, icons: hasIcon(items) }" />
            </button>
          }
        }
      </div>
    </ng-template>

    <!-- Intérieur d'une ligne : le gabarit de l'application, ou l'icône et le libellé ; la flèche est toujours au kit. -->
    <ng-template #row let-item let-icons="icons">
      @if (subItemTemplate(); as template) {
        <ng-container *ngTemplateOutlet="template; context: { $implicit: item, active: active(item) }" />
      } @else {
        @if (item.icon) {
          <lc-icon class="lc-nav-sub-item__icon" size="medium" [name]="item.icon" />
        } @else if (icons) {
          <span class="lc-nav-sub-item__icon-gap"></span>
        }
        <span class="lc-nav-sub-item__label">{{ item.label }}</span>
      }
      @if (hasKids(item)) {
        <lc-icon class="lc-nav-sub-item__arrow" name="chevron-right" aria-hidden="true" />
      }
    </ng-template>
  `,
  styleUrl: './nav-list.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'lc-nav-list', '[class.lc-nav-list--collapsed]': 'collapsed()', '[class.lc-nav-list--ready]': 'ready()' },
})
export class LcNavListComponent {
  /** Mode réduit : seules les icônes sont visibles, le libellé passe en info-bulle native. */
  readonly collapsed = input(false, { transform: booleanAttribute });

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

  protected hasKids = (item: LcNavSubItem) => (item.children?.length ?? 0) > 0;
  protected hasIcon = (items: readonly LcNavSubItem[]) => items.some((item) => !!item.icon);
  protected active = (item: LcNavSubItem) => lcNavSubActive(item, this.router);
  protected current = (item: LcNavSubItem) => lcNavSubCurrent(item, this.router);

  /** Activation d'une ligne : l'action s'exécute, et une ligne qui mène quelque part (adresse ou action) ferme tout, même si elle a des enfants. */
  protected pick(item: LcNavSubItem, trigger: LcNavTrigger): void {
    if (!item.routerLink) item.action?.();
    if (item.routerLink || item.action) trigger.closeAll({ focusParentTrigger: true });
  }

  constructor() {
    if (typeof matchMedia === 'function') {
      const query = matchMedia(CASCADE_QUERY);
      const update = () => this.wide.set(query.matches);
      update();
      query.addEventListener('change', update);
      inject(DestroyRef).onDestroy(() => query.removeEventListener('change', update));
    }
    // Changement d'élément actif : l'indicateur glisse. Bascule `collapsed` : nouvelle mesure sans glissement.
    afterRenderEffect(() => this.place(this.activeItem(), false));
    afterRenderEffect(() => {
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
    }
    this.placedItem = visible ? item : null;
    this.ready.set(true);
  }
}
