import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, effect, inject, input, signal } from '@angular/core';
import { LC_LABELS, LcIconComponent } from '@lionelcointot/ui-angular';
import { LcNavListComponent } from './nav-list.component';
import { LC_NAV_SUB_CLOSE_DELAY_MS, LC_NAV_SUB_OPEN_DELAY_MS, LcNavTrigger, lcNavSubWarn } from './nav-sub';
import type { LcNavSubItem } from './nav-sub.model';

/** Rubriques dont le premier panneau est ouvert, dans toute la page : un seul chemin ouvert à la fois, et un panneau déjà ouvert fait ouvrir le suivant sans délai. */
const openRoots = new Set<LcNavArrowComponent>();

/**
 * Bouton flèche d'une rubrique à sous-rubriques, frère de la rubrique (créé par `lcNavItem`). Il porte le déclencheur du CDK ;
 * il porte aussi l'ouverture au survol de sa rubrique (150 ms), la fermeture 300 ms après la sortie du pointeur, et Échap quand le focus est ailleurs.
 * Hors cascade (tiroir, fenêtre étroite), il n'a pas de panneau : son activation ouvre le niveau dans la liste.
 * @internal
 */
@Component({
  selector: 'button[lcNavArrow]',
  imports: [LcIconComponent],
  hostDirectives: [LcNavTrigger],
  template: `<lc-icon name="chevron-right" aria-hidden="true" />`,
  styleUrl: './nav-arrow.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'lc-nav-item__arrow',
    '[class.lc-nav-item__arrow--hidden]': 'list.collapsed()',
    '[attr.aria-label]': 'name()',
    '(pointerenter)': 'enter($event)',
    '(pointerleave)': 'leave()',
    '(click)': 'enterLevel()',
    '(keydown.arrowright)': 'openFromKey($event)',
  },
})
export class LcNavArrowComponent {
  /** Rubrique à laquelle le bouton se superpose. */
  readonly item = input.required<HTMLElement>();
  readonly subItems = input.required<readonly LcNavSubItem[]>();

  protected readonly list = inject(LcNavListComponent);
  private readonly trigger = inject(LcNavTrigger, { self: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);
  private readonly labels = inject(LC_LABELS);
  private openTimer?: ReturnType<typeof setTimeout>;
  private closeTimer?: ReturnType<typeof setTimeout>;
  private listening = false;
  /** Libellé de la rubrique, relu quand le texte projeté change seul. */
  private readonly rubric = signal('');

  constructor() {
    const trigger = this.trigger;
    const self = this;
    // Contexte du premier panneau, relu à chaque rendu du panneau : les sous-rubriques qui changent pendant qu'il est ouvert s'affichent.
    trigger.menuData = { get items() { return self.subItems(); }, get title() { return self.rubricLabel(); }, level: 1 };
    trigger.beforeOpen = () => this.place();
    effect(() => {
      lcNavSubWarn(this.subItems());
      // Panneaux seulement en cascade ; la forme change : tout se ferme.
      const cascade = this.list.cascade();
      trigger.menuTemplateRef = cascade ? this.list.panel() : null;
      if (!cascade) trigger.closeAll();
    });
    effect((onCleanup) => {
      const item = this.item();
      const read = () => this.rubric.set(this.rubricLabel());
      read();
      const observer = new MutationObserver(read);
      observer.observe(item, { childList: true, characterData: true, subtree: true });
      onCleanup(() => observer.disconnect());
    });
    effect((onCleanup) => {
      const item = this.item();
      const onEnter = (event: Event) => this.enter(event as PointerEvent);
      const onLeave = () => this.leave();
      item.addEventListener('pointerenter', onEnter);
      item.addEventListener('pointerleave', onLeave);
      onCleanup(() => { item.removeEventListener('pointerenter', onEnter); item.removeEventListener('pointerleave', onLeave); });
    });
    trigger.opened.subscribe(() => this.listen(true));
    trigger.closed.subscribe(() => this.listen(false));
    inject(DestroyRef).onDestroy(() => {
      this.leave();
      this.listen(false);
      this.list.drop(this.host);
    });
  }

  protected rubricLabel(): string {
    return this.item().querySelector('.lc-nav-item__label')?.textContent?.trim() ?? '';
  }

  protected name(): string {
    return this.labels.navSubItemsOf(this.rubric());
  }

  /** Hors cascade : remplace les rubriques par le niveau de cette rubrique. */
  protected enterLevel(): void {
    if (!this.list.cascade()) this.list.push({ items: () => this.subItems(), title: this.rubricLabel(), opener: this.host });
  }

  /** Clic sur une rubrique-bouton : ouvre le panneau (et ne le referme jamais), ou le niveau hors cascade. */
  activate(): void {
    this.leave();
    if (!this.list.cascade()) return this.enterLevel();
    this.trigger.open();
    this.trigger.focusFirst('mouse');
  }

  protected openFromKey(event: Event): void {
    event.preventDefault();
    this.trigger.open();
    this.trigger.focusFirst('keyboard');
  }

  protected enter(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    clearTimeout(this.openTimer);
    if (this.trigger.isOpen()) return;
    if (openRoots.size > 0) this.trigger.open();
    else this.openTimer = setTimeout(() => this.trigger.open(), LC_NAV_SUB_OPEN_DELAY_MS);
  }

  /** Annule l'ouverture au survol en attente. */
  leave(): void {
    clearTimeout(this.openTimer);
  }

  /** Premier panneau : bord gauche au bord droit du `nav` de la liste (à défaut, de la liste), première ligne à la hauteur de la rubrique ; à gauche s'il n'a pas la place à droite. */
  private place(): void {
    const list = this.list.host.nativeElement;
    this.trigger.alignTo = this.item();
    this.trigger.placeBeside((list.closest('nav') ?? list).getBoundingClientRect(), this.item().getBoundingClientRect().top - this.host.getBoundingClientRect().top);
  }

  // Ces écouteurs n'existent que tant qu'un panneau de cette rubrique est ouvert.
  private readonly onOver = (event: Event) => {
    clearTimeout(this.closeTimer);
    const target = event.target as Element;
    if (this.item().contains(target) || this.host.contains(target) || target.closest?.('.lc-nav-panel')) return;
    // Un panneau qui a le focus ne disparaît pas sous le pointeur (WCAG 1.4.13).
    this.closeTimer = setTimeout(() => { if (!this.doc.activeElement?.closest('.lc-nav-panel')) this.trigger.closeAll(); }, LC_NAV_SUB_CLOSE_DELAY_MS);
  };

  // Échap quand le focus n'est pas dans un panneau ; le CDK ferme un seul niveau et marque l'événement quand le focus y est.
  private readonly onKey = (event: Event) => {
    if ((event as KeyboardEvent).key === 'Escape' && !event.defaultPrevented) this.trigger.closeAll();
  };

  private listen(on: boolean): void {
    if (on === this.listening) return;
    this.listening = on;
    if (on) {
      for (const other of [...openRoots]) other.trigger.closeAll();
      openRoots.add(this);
    } else openRoots.delete(this);
    const method = on ? 'addEventListener' : 'removeEventListener';
    this.doc[method]('pointerover', this.onOver);
    this.doc[method]('keydown', this.onKey);
    if (!on) clearTimeout(this.closeTimer);
  }
}
