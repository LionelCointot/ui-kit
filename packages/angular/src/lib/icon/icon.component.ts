import { ChangeDetectionStrategy, Component, ElementRef, Injector, OnChanges, SimpleChanges, ViewEncapsulation, afterNextRender, computed, effect, inject, input, isDevMode } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { LcSize } from '../core/types';
import { lcAnimate } from '../motion/runtime/animate';
import { LC_ICONS, resolveIcon } from './icons';

/** Icônes qui changent d'un coup : à la demande, et celle d'un badge d'état (« Do's and Don'ts » du DESIGN.md). */
const STILL = '[data-lc-still], .lc-badge__icon';

/**
 * Icône SVG en ligne (`currentColor`). Décorative par défaut (`aria-hidden`), étiquetée si `label` est fourni.
 * Taille : `inherit` suit `--lc-icon-size` (posée par le bouton, par exemple) ou la taille du texte.
 * Un `name` qui change s'échange en fondu ; rien au premier affichage. Attributs posés sur l'élément : `data-lc-still` (jamais d'échange animé,
 * un état qui doit changer d'un coup), `data-lc-turn` (même icône qui pivote de `--_turn`).
 */
@Component({
  selector: 'lc-icon',
  template: '',
  styleUrl: './icon.component.css',
  // Le SVG est inséré par innerHTML : les styles visent `lc-icon > svg`, sans encapsulation.
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'lc-icon',
    '[class.lc-icon--small]': "size() === 'small'",
    '[class.lc-icon--medium]': "size() === 'medium'",
    '[class.lc-icon--large]': "size() === 'large'",
    '[attr.role]': "label() ? 'img' : null",
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': "label() ? null : 'true'",
    '[innerHTML]': 'svg()',
  },
})
export class LcIconComponent implements OnChanges {
  /** Nom de l'icône (jeu par défaut ou `provideLcIcons`). */
  readonly name = input.required<string>();
  readonly size = input<LcSize | 'inherit'>('inherit');
  /** Nom accessible ; sans libellé, l'icône est décorative. */
  readonly label = input<string>();

  private readonly sets = inject(LC_ICONS, { optional: true }) ?? [];
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly markup = computed(() => resolveIcon(this.name(), this.sets));

  // Contenu de confiance : SVG constants enregistrés par le code (ADR-0005), jamais une saisie utilisateur.
  protected readonly svg = computed<SafeHtml | null>(() => {
    const markup = this.markup();
    return markup ? this.sanitizer.bypassSecurityTrustHtml(markup) : null;
  });

  constructor() {
    if (isDevMode()) {
      effect(() => {
        if (!this.markup()) {
          console.warn(`[lc-icon] Icône inconnue : « ${this.name()} ». Enregistrez-la avec provideLcIcons().`);
        }
      });
    }
  }

  // Appelé avant que le nouveau dessin soit écrit : le seul moment où l'ancien est encore là. Une icône qui ne change pas ne paie que cette comparaison.
  ngOnChanges({ name }: SimpleChanges<LcIconComponent>): void {
    if (name && !name.firstChange) this.swap();
  }

  /** L'ancien dessin, remis par-dessus le temps de sortir, puis retiré ; il repart de ce qui est à l'écran si l'échange précédent n'est pas fini. */
  private swap(): void {
    const last = this.element.querySelector<SVGElement>(':scope > svg');
    if (!last || typeof last.animate !== 'function' || this.element.matches(STILL)) return;
    const { opacity, scale, rotate } = getComputedStyle(last);
    const from = { opacity, scale, rotate };
    afterNextRender(
      () => {
        const next = this.element.querySelector(':scope > svg');
        if (!next || next === last) return;
        const small = 'var(--lc-icon-swap-scale)';
        last.classList.add('lc-icon__last');
        this.element.append(last);
        lcAnimate(last, [from, { opacity: 0, scale: small, rotate }], { duration: 'fast', easing: 'standard', fill: 'both' }).finished.then(() => last.remove(), () => last.remove());
        lcAnimate(next, [{ opacity: 0, scale: small }, { opacity: 1, scale: 1 }], { duration: 'normal', easing: 'out' });
      },
      { injector: this.injector },
    );
  }
}
