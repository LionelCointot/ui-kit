import { CdkMenuTrigger, MENU_AIM, MENU_TRIGGER, PARENT_OR_NEW_MENU_STACK_PROVIDER, TargetMenuAim } from '@angular/cdk/menu';
import { Directive, ElementRef, Injectable, OnDestroy, afterNextRender, forwardRef, inject, isDevMode } from '@angular/core';
import { IsActiveMatchOptions, Router, isActive as isUrlActive } from '@angular/router';
import type { LcNavSubItem } from './nav-sub.model';

/** Délai entre l'arrivée du pointeur sur une rubrique et l'ouverture de son panneau, et entre sa sortie et la fermeture. */
export const LC_NAV_SUB_OPEN_DELAY_MS = 150;
export const LC_NAV_SUB_CLOSE_DELAY_MS = 300;

const EXACT: Partial<IsActiveMatchOptions> = { paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' };

/** La sous-rubrique est la page en cours (adresse égale, comme un lien exact). */
export function lcNavSubCurrent(item: LcNavSubItem, router: Router): boolean {
  const link = item.routerLink;
  return !!link && isUrlActive(router.createUrlTree(typeof link === 'string' ? [link] : [...link]), router, EXACT)();
}

/** La sous-rubrique, ou l'un de ses descendants, est la page en cours. */
export function lcNavSubActive(item: LcNavSubItem, router: Router): boolean {
  return lcNavSubCurrent(item, router) || (item.children ?? []).some((child) => lcNavSubActive(child, router));
}

const warned = new WeakSet<LcNavSubItem>();

/** Avertit (une fois par sous-rubrique, en développement) d'une adresse donnée avec une action : l'adresse l'emporte. */
export function lcNavSubWarn(items: readonly LcNavSubItem[]): void {
  if (!isDevMode()) return;
  for (const item of items) {
    if (item.routerLink && item.action && !warned.has(item)) {
      warned.add(item);
      console.warn(`[lcNavItem] la sous-rubrique « ${item.label} » a une adresse et une action : l'adresse l'emporte.`);
    }
    lcNavSubWarn(item.children ?? []);
  }
}

/**
 * Déclencheur de panneau du menu latéral : celui du CDK, avec un clic qui ouvre sans jamais refermer (le panneau s'ouvre déjà au survol),
 * un point d'accroche avant l'ouverture (position du premier panneau) et un panneau qui ne reçoit pas le pointeur tant qu'il n'est pas placé
 * (sinon, posé en (0, 0), il ouvrait le niveau suivant sous un pointeur resté en haut à gauche). @internal
 */
@Directive({
  selector: '[lcNavTrigger]',
  exportAs: 'lcNavTrigger',
  // Les fournisseurs d'une directive ne s'héritent pas : ceux de `CdkMenuTrigger`, plus le jeton que `CdkMenuItem` cherche sur son propre élément.
  providers: [
    { provide: CdkMenuTrigger, useExisting: forwardRef(() => LcNavTrigger) },
    { provide: MENU_TRIGGER, useExisting: forwardRef(() => LcNavTrigger) },
    PARENT_OR_NEW_MENU_STACK_PROVIDER,
  ],
})
export class LcNavTrigger extends CdkMenuTrigger {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Appelé avant chaque ouverture : pose `menuPosition` (le CDK ne relit la position qu'à la création de la surcouche, qu'on refait donc). Par défaut : à côté du panneau de la ligne. */
  beforeOpen: () => void = () => this.placeBeside((this.element.closest('.lc-nav-panel') ?? this.element).getBoundingClientRect());

  /** Élément dont le haut doit être celui de la première ligne du panneau (premier panneau : la rubrique) ; sans lui, le haut du panneau est celui du déclencheur. */
  alignTo?: HTMLElement;

  /** Panneau collé au bord droit de `column` sans le recouvrir ; à gauche de `column` s'il n'a pas la place à droite. */
  placeBeside(column: DOMRect, offsetY = 0): void {
    const own = this.element.getBoundingClientRect();
    this.menuPosition = [
      { originX: 'end', originY: 'top', overlayX: 'start', overlayY: 'top', offsetX: column.right - own.right, offsetY },
      { originX: 'start', originY: 'top', overlayX: 'end', overlayY: 'top', offsetX: column.left - own.left, offsetY },
    ];
  }

  closeAll(options?: { focusParentTrigger?: boolean }): void {
    this.menuStack.closeAll(options);
  }

  focusFirst(origin: 'keyboard' | 'mouse'): void {
    this.childMenu?.focusFirstItem(origin);
  }

  override toggle(): void {
    this.open();
  }

  override open(): void {
    if (this.isOpen() || !this.menuTemplateRef) return;
    this.beforeOpen();
    this.overlayRef?.dispose();
    this.overlayRef = null;
    super.open();
    const pane = this.pane();
    if (!pane) return;
    pane.style.pointerEvents = 'none';
    // shortcut: repose sur l'ordre des rappels de rendu (celui du CDK, qui place le panneau, passe avant celui-ci) ; à revoir si une mise à jour du CDK change cet ordre.
    afterNextRender(() => {
      pane.style.pointerEvents = '';
      this.alignFirstLine(pane);
    }, { injector: this.injector });
  }

  /** Passer par une méthode évite le rétrécissement de type à `null` après `this.overlayRef = null`. */
  private pane(): HTMLElement | undefined {
    return this.overlayRef?.overlayElement;
  }

  /** Le panneau a ses marges : une fois placé, on mesure sa première ligne et on décale d'autant. */
  private alignFirstLine(pane: HTMLElement): void {
    const line = this.alignTo && pane.querySelector('.lc-nav-sub-item');
    if (!line || !this.alignTo || !this.menuPosition) return;
    const delta = this.alignTo.getBoundingClientRect().top - line.getBoundingClientRect().top;
    // La surcouche et les positions sont recréées à chaque ouverture : le décalage ne s'accumule pas.
    for (const position of this.menuPosition) position.offsetY = (position.offsetY ?? 0) + delta;
    this.overlayRef?.updatePosition();
  }
}

type AimArgs = Parameters<TargetMenuAim['initialize']>;

interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * Visée du pointeur : quand une ligne est survolée alors que le panneau d'une ligne voisine est ouvert, le changement attend 300 ms si le pointeur file vers ce
 * panneau (sa trajectoire, prolongée depuis les deux derniers points, touche son bord proche) ; il se fait tout de suite sinon. Comme `TargetMenuAim` du CDK,
 * mais sur les deux derniers mouvements : celui du CDK veut trois points échantillonnés un sur trois, et manque un trajet court. @internal
 */
@Injectable()
export class LcNavMenuAim implements OnDestroy {
  private tracker!: AimArgs[1];
  private last?: Point;
  private before?: Point;
  private timer?: ReturnType<typeof setTimeout>;

  private stopTracking?: () => void;

  initialize(menu: AimArgs[0], tracker: AimArgs[1]): void {
    this.tracker = tracker;
    const element = menu.nativeElement;
    const onMove = (event: MouseEvent) => {
      this.before = this.last;
      this.last = { x: event.clientX, y: event.clientY };
    };
    element.addEventListener('mousemove', onMove);
    this.stopTracking = () => element.removeEventListener('mousemove', onMove);
  }

  /** Panneau détruit pendant l'attente : rien ne doit plus partir sur un déclencheur détruit. */
  ngOnDestroy(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.stopTracking?.();
  }

  toggle(doToggle: () => void): void {
    // Une attente en cours reste en cours : les lignes croisées en route ne la remplacent que par leur propre action, la durée repart.
    if (this.timer === undefined) {
      // Le suivi du CDK range la ligne survolée après les écouteurs des lignes : au moment de l'appel, la ligne au panneau ouvert est `activeElement` (ou `previousElement`).
      const open = [this.tracker.activeElement, this.tracker.previousElement].map((item) => item?.getMenu()?.nativeElement).find((element) => element?.isConnected);
      if (!open || !this.aimsAt(open.getBoundingClientRect())) return doToggle();
    }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = undefined;
      if (this.tracker.activeElement) doToggle();
    }, LC_NAV_SUB_CLOSE_DELAY_MS);
  }

  private aimsAt(panel: DOMRect): boolean {
    const { before, last } = this;
    if (!before || !last || last.x === before.x) return false;
    const dx = last.x - before.x;
    const edge = dx > 0 ? panel.left : panel.right;
    if ((edge - last.x) * dx <= 0) return false;
    const y = last.y + ((last.y - before.y) * (edge - last.x)) / dx;
    return y >= panel.top && y <= panel.bottom;
  }
}

/** Pose la visée ci-dessus sur un panneau (à la place de `cdkTargetMenuAim`). @internal */
@Directive({ selector: '[lcNavMenuAim]', providers: [{ provide: MENU_AIM, useClass: LcNavMenuAim }] })
export class LcNavMenuAimDirective {}
