import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, contentChildren, effect, forwardRef, inject, input, linkedSignal, model, signal, untracked,
} from '@angular/core';
import { LC_LABELS, LcRevealDirective, lcPrefersReducedMotion, lcRevealHost } from '@lionelcointot/ui-angular';
import { LC_CARD_STACK, LcCardStackItemDirective, type LcCardStackHost } from './card-stack-item.directive';
import {
  CARD_STACK_FLICK_BIAS, cardTops, cardViewAt, clampPosition, gestureDecision, restBlockSize, settleTarget,
} from './card-stack.logic';

/** Silence (ms) après le dernier cran de molette : le cumul est oublié et la liste revient sur sa rangée. */
const WHEEL_SETTLE_MS = 120;
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Pile de cartes (façon notifications iOS) : les `rows` premières cartes sont posées en rangées, les suivantes s'empilent sous la dernière
 * (2 bords visibles) et défilent comme un carrousel vertical (molette, doigt, flèches haut et bas), d'une rangée par geste. Chaque carte porte `lcCardStackItem`.
 * Hauteur fixe : celle des `rows` premières cartes. Avec `rows` cartes ou moins, tout est à plat. Pas de boucle : au bout, le geste revient à la page.
 * Elle porte `lcReveal` sur son hôte (un seul rang dans le `lcStagger` de la page) ; ses cartes n'en ont pas.
 */
@Component({
  selector: 'lc-card-stack',
  template: `
    <ng-content />
    @if (stacked()) {
      <p class="lc-card-stack__status" role="status">{{ announcement() }}</p>
    }
  `,
  styleUrl: './card-stack.component.css',
  providers: [...lcRevealHost('card'), { provide: LC_CARD_STACK, useExisting: forwardRef(() => LcCardStackComponent) }],
  hostDirectives: [{ directive: LcRevealDirective, inputs: ['lcReveal', 'lcRevealIndex'] }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'lc-card-stack',
    '[class.lc-card-stack--stacked]': 'stacked()',
    '[class.lc-card-stack--tracking]': 'tracking() || still()',
    '[class.lc-card-stack--ready]': 'ready()',
    '[attr.role]': "stacked() ? 'group' : null",
    '[attr.aria-roledescription]': 'stacked() ? labels.cardStackRole : null',
    '[attr.aria-label]': 'stacked() ? name() : null',
    '[style.--lc-card-stack-block-size]': 'blockSize()',
    '(keydown)': 'keydown($event)',
    '(pointerdown)': 'suppressClick = false',
  },
})
export class LcCardStackComponent implements LcCardStackHost {
  /** Nombre de rangées visibles. */
  readonly rows = input(3);
  /** Nom de la pile ; par défaut « N cartes, R visibles » (`LC_LABELS`). */
  readonly ariaLabel = input<string>();
  /** Index de la première carte visible ; la remettre à 0 ramène la pile en haut. */
  readonly position = model(0);

  protected readonly labels = inject(LC_LABELS);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  readonly cards = contentChildren(LcCardStackItemDirective);
  private readonly count = computed(() => this.cards().length);
  protected readonly stacked = computed(() => this.count() > this.rows());
  private readonly max = computed(() => Math.max(0, this.count() - this.rows()));
  /** Position bornée : celle qu'on lit, quoi que dise le modèle. */
  private readonly pos = computed(() => clampPosition(this.position(), this.count(), this.rows()));
  /** Position affichée, fractionnaire pendant un geste. */
  private readonly progress = linkedSignal(() => this.pos());
  protected readonly tracking = signal(false);
  /** Mouvement réduit : ni suivi ni transition (lu à chaque geste, la préférence peut changer). */
  protected readonly still = signal(lcPrefersReducedMotion());
  protected readonly ready = signal(false);

  private readonly heights = signal<readonly number[]>([]);
  private readonly gap = signal(0);
  protected readonly blockSize = computed(() => `${restBlockSize(this.heights(), this.rows(), this.gap())}px`);
  protected readonly name = computed(() => this.ariaLabel() ?? this.labels.cardStackName(this.count(), this.rows()));
  protected readonly announcement = computed(() => this.labels.cardStackRange(this.pos() + 1, this.pos() + this.rows(), this.count()));

  readonly views = computed(() => {
    if (!this.stacked()) return null;
    const rows = this.rows();
    const k = this.pos();
    const heights = this.cards().map((_, i) => this.heights()[i] ?? 0);
    const tops = cardTops(heights, this.gap());
    return heights.map((_, i) => {
      const v = cardViewAt(i, this.progress(), rows, heights, tops);
      const css = `translateY(calc(${v.y}px + ${v.peeks} * var(--lc-card-stack-peek))) scale(calc(1 - ${v.shrinks} * var(--lc-card-stack-scale)))`;
      return { ...v, css, inert: i < k || i >= k + rows, z: heights.length - i };
    });
  });

  protected suppressClick = false;
  /** Avancement du geste en cours (en rangées), même quand le mouvement réduit empêche de l'afficher ; il ne s'écarte jamais de plus d'une rangée de `gestureFrom`. */
  private gestureProgress = 0;
  private gestureFrom = 0;
  /** Rangées cumulées par la molette depuis le dernier changement de rangée. */
  private wheelRows = 0;
  /** Sens (1 ou -1) de la rangée déjà prise par le geste de molette en cours, 0 sinon. */
  private wheelConsumed = 0;
  private wheelTimer: ReturnType<typeof setTimeout> | undefined;
  /** Doigt : null tant que la décision n'est pas prise, puis vrai (la pile prend le geste) ou faux (la page le garde). */
  private taking: boolean | null = null;
  private touchOrigin = { x: 0, y: 0 };

  constructor() {
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => this.measure());
    // Seules les cartes du repos sont observées ; les autres sont mesurées à la demande (`measure`).
    effect(() => {
      resize?.disconnect();
      this.cards().slice(0, this.rows()).forEach((card) => resize?.observe(card.element));
      // Après le rendu : lire la mise en page ici forcerait un calcul de style avant la pose des classes des cartes sœurs (elles joueraient leur transition).
      afterNextRender(() => this.measure(), { injector: this.injector });
    });
    // Cartes retirées ou `rows` changé : la position revient dans les bornes.
    effect(() => {
      if (this.position() !== this.pos()) this.position.set(this.pos());
    });
    // Le focus sur une carte qui sort passe à la première carte visible (une carte `inert` perd le focus).
    effect(() => {
      const first = this.pos();
      const last = first + this.rows() - 1;
      const index = untracked(() => this.cards().findIndex((card) => card.element.contains(document.activeElement)));
      if (index >= 0 && (index < first || index > last)) afterNextRender(() => this.focusCard(first), { injector: this.injector });
    });
    afterNextRender(() => {
      this.ready.set(true);
      // Non passifs : la pile doit pouvoir retenir le geste (preventDefault) ; `touch-action` reste `auto`, la page défile sinon.
      const on = (type: string, listener: (e: never) => void, passive = false): void => {
        this.host.addEventListener(type, listener as EventListener, { passive });
        this.destroyRef.onDestroy(() => this.host.removeEventListener(type, listener as EventListener));
      };
      on('wheel', (e: WheelEvent) => this.wheel(e));
      on('touchstart', (e: TouchEvent) => this.touchStart(e), true);
      on('touchmove', (e: TouchEvent) => this.touchMove(e));
      on('touchend', () => this.touchEnd(), true);
      on('touchcancel', () => this.cancel(), true);
      // En capture : le clic est arrêté avant d'atteindre la carte.
      this.host.addEventListener('click', (e) => this.click(e), { capture: true });
    }, { injector: this.injector });
    this.destroyRef.onDestroy(() => { resize?.disconnect(); clearTimeout(this.wheelTimer); });
  }

  /** Hauteur de toutes les cartes (celle qui entre en rangée en a besoin) ; la hauteur du bloc n'en lit que les `rows` premières. */
  private measure(): void {
    this.heights.set(this.cards().map((card) => card.element.offsetHeight));
    this.gap.set(parseFloat(getComputedStyle(this.host).rowGap) || 0);
  }

  private step(): number {
    return Math.max(1, (this.heights()[this.pos()] ?? 0) + this.gap());
  }

  private canMove(direction: 1 | -1): boolean {
    return direction > 0 ? this.gestureProgress < this.max() - 0.001 : this.gestureProgress > 0.001;
  }

  private begin(): void {
    this.still.set(lcPrefersReducedMotion());
    this.measure();
    this.gestureFrom = this.gestureProgress = this.pos();
    this.wheelRows = 0;
  }

  private follow(rows: number): void {
    this.gestureProgress = Math.min(this.max(), Math.max(0, this.gestureFrom + Math.min(1, Math.max(-1, rows))));
    if (this.still()) return;
    this.tracking.set(true);
    this.progress.set(this.gestureProgress);
  }

  private commit(target: number): void {
    this.tracking.set(false);
    this.gestureProgress = this.gestureFrom = target;
    this.wheelRows = 0;
    this.progress.set(target);
    this.position.set(target);
  }

  private cancel(): void {
    this.taking = null;
    this.suppressClick = false;
    this.tracking.set(false);
    this.gestureProgress = this.pos();
    this.progress.set(this.pos());
  }

  /** Un cran (ou plus d'une rangée de pixels cumulés) avance d'une rangée, tout de suite ; un silence de `WHEEL_SETTLE_MS` oublie le cumul. */
  private wheel(event: WheelEvent): void {
    const dy = event.deltaY * (event.deltaMode === 1 ? this.step() / 4 : 1);
    if (!this.stacked() || !dy || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    // Début du geste : une fois (état et mesures), jusqu'au silence de `WHEEL_SETTLE_MS`.
    if (this.wheelTimer === undefined) this.begin();
    clearTimeout(this.wheelTimer);
    this.wheelTimer = setTimeout(() => { this.wheelTimer = undefined; this.wheelConsumed = 0; this.cancel(); }, WHEEL_SETTLE_MS);
    if (this.wheelRows === 0) this.gestureFrom = this.gestureProgress = this.pos();
    if (!this.canMove(dy > 0 ? 1 : -1)) return;
    event.preventDefault();
    // Une rangée par geste : l'inertie d'un pavé tactile n'enchaîne pas d'autres rangées ; un sens contraire reprend la main.
    if (this.wheelConsumed === Math.sign(dy)) return;
    this.wheelConsumed = 0;
    if (Math.sign(dy) !== Math.sign(this.wheelRows)) this.wheelRows = 0;
    this.wheelRows += dy / this.step();
    this.follow(this.wheelRows);
    if (Math.abs(this.wheelRows) >= 1) {
      this.wheelConsumed = Math.sign(this.wheelRows);
      this.commit(Math.round(this.gestureProgress));
    }
  }

  private touchStart(event: TouchEvent): void {
    if (!this.stacked()) return;
    this.begin();
    this.taking = null;
    this.touchOrigin = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }

  private touchMove(event: TouchEvent): void {
    if (!this.stacked() || this.taking === false) return;
    const dx = this.touchOrigin.x - event.touches[0].clientX;
    const dy = this.touchOrigin.y - event.touches[0].clientY;
    if (this.taking === null) {
      const decision = gestureDecision(dx, dy, (direction) => this.canMove(direction));
      if (decision === 'pending') return;
      this.taking = decision === 'take';
      if (!this.taking) return;
    }
    event.preventDefault();
    this.suppressClick = true;
    this.follow(dy / this.step());
  }

  private touchEnd(): void {
    if (this.taking) this.commit(settleTarget(this.gestureProgress, this.gestureProgress - this.gestureFrom, CARD_STACK_FLICK_BIAS, this.max()));
    this.taking = null;
  }

  protected click(event: Event): void {
    if (!this.suppressClick) return;
    this.suppressClick = false;
    // Le clic fantôme d'un glisser vient d'un pointeur (`detail` > 0) ; une activation au clavier ou par lecteur d'écran passe.
    if ((event as MouseEvent).detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
  }

  protected keydown(event: KeyboardEvent): void {
    this.suppressClick = false;
    if (!this.stacked() || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const next = clampPosition(this.pos() + (event.key === 'ArrowDown' ? 1 : -1), this.count(), this.rows());
    if (next === this.pos()) return;
    event.preventDefault();
    this.still.set(lcPrefersReducedMotion());
    this.measure();
    this.commit(next);
  }

  private focusCard(index: number): void {
    const card = this.cards()[index]?.element;
    (card?.matches(FOCUSABLE) ? card : card?.querySelector<HTMLElement>(FOCUSABLE))?.focus();
  }
}
