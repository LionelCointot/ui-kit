import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  TemplateRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  contentChild,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { lcAnimate, lcPrefersReducedMotion } from '@lionelcointot/ui-angular';

/**
 * Pages côte à côte, celle du jour à l'écran : on glisse vers la voisine, qui suit le doigt avec l'élan du navigateur.
 * Arrivé sur elle, `turned` demande les pages suivantes et elle redevient celle du milieu, sans être recréée (suivie par sa date).
 * `lc-swipe-panels` n'est pas repris : autre point d'entrée, panneaux fixes, pas de suite sans fin.
 */
@Component({
  selector: 'lc-calendar-pager',
  imports: [NgTemplateOutlet],
  template: `
    <div #scroller class="lc-event-calendar__pages" (scroll)="check()" (touchstart)="touching = true" (touchend)="lift($event)" (touchcancel)="lift($event)">
      @for (page of pages(); track page) {
        <div class="lc-event-calendar__page" [attr.data-date]="pageDates() ? page : null" [attr.data-period]="page === current() ? period() : 'aside'"
          [attr.inert]="page === current() ? null : ''">
          <ng-container [ngTemplateOutlet]="content()" [ngTemplateOutletContext]="{ $implicit: page }" />
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      min-block-size: min-content;
    }

    .lc-event-calendar__pages {
      display: flex;
      flex: 1 0 auto;
      overflow: auto hidden;
      overscroll-behavior-x: contain;
      scroll-snap-type: x mandatory;
      scrollbar-width: none;
    }

    .lc-event-calendar__page {
      display: flex;
      flex: 0 0 100%;
      flex-direction: column;
      min-inline-size: 0;
      scroll-snap-align: start;
      scroll-snap-stop: always;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LcCalendarPagerComponent {
  /** Une date par page : avant, à l'écran, après (moins aux bornes des années). */
  readonly pages = input.required<readonly string[]>();
  readonly current = input.required<string>();
  /** `data-period` de la page à l'écran : les voisines ne comptent ni pour le focus ni pour les gestes. */
  readonly period = input.required<string>();
  /** La page porte sa date (repère des tests) : non pour la bande, dont les boutons portent la leur. */
  readonly pageDates = input(true);
  /** Arrivé sur la page voisine : -1 ou 1. */
  readonly turned = output<number>();

  protected readonly content = contentChild.required(TemplateRef);
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly index = computed(() => this.pages().indexOf(this.current()));
  protected touching = false;
  private asked = false;
  /** Largeur au dernier centrage : une rotation déplace aussi le défilement, ce n'est pas un geste. */
  private width = 0;

  constructor() {
    let shown: string | undefined;
    afterRenderEffect(() => {
      this.pages();
      const current = this.current();
      untracked(() => {
        // Changé par un bouton ou le clavier : la nouvelle page entre du côté où l'on va. Atteinte au doigt, elle ne bouge plus.
        const by = shown !== undefined && shown !== current && !this.asked ? (current > shown ? 1 : -1) : 0;
        shown = current;
        this.center();
        // Mouvement réduit : le glissement donne son opacité, `lcAnimate` joue le fondu à sa place.
        if (by) lcAnimate(this.scroller().nativeElement, [{ transform: `translateX(${by * 100}%)`, opacity: lcPrefersReducedMotion() ? 0 : 1 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 'move', easing: 'stack' });
      });
    });
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.center());
      observer.observe(this.scroller().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  private center(): void {
    const scroller = this.scroller().nativeElement;
    this.width = scroller.clientWidth;
    this.asked = false;
    scroller.scrollLeft = this.index() * this.width;
  }

  protected lift(event: TouchEvent): void {
    this.touching = event.touches.length > 0;
    this.check();
  }

  protected check(): void {
    const { scrollLeft, clientWidth } = this.scroller().nativeElement;
    if (clientWidth !== this.width) return this.center();
    const far = scrollLeft - this.index() * clientWidth;
    if (!clientWidth || this.touching || this.asked || Math.abs(far) < clientWidth - 1) return;
    this.asked = true;
    this.turned.emit(far > 0 ? 1 : -1);
  }
}
