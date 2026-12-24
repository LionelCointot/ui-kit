import { lcAnimationsSettled } from './animations-settled';
import { lcAnimationCount } from './element-animations';

/** @internal Réservé aux points d'entrée du kit. */
export interface LcIndicatorRect {
  readonly left: number;
  readonly width: number;
}

/**
 * Position et largeur d'un indicateur (trait des onglets, fond d'un segmenté) pour une progression réelle `progress`
 * (0 à n - 1) : interpolation entre l'élément `floor(progress)` et le suivant. Les rectangles sont physiques
 * (`offsetLeft`, `offsetWidth`), dans l'ordre des index : en `rtl` ils vont simplement de droite à gauche. `null` sans élément.
 *
 * @internal Réservé aux points d'entrée du kit.
 */
export function lcIndicatorRect(rects: readonly LcIndicatorRect[], progress: number): LcIndicatorRect | null {
  if (rects.length === 0) return null;
  const clamped = Math.min(Math.max(Number.isFinite(progress) ? progress : 0, 0), rects.length - 1);
  const from = Math.floor(clamped);
  const to = Math.min(from + 1, rects.length - 1);
  const t = clamped - from;
  return { left: rects[from].left + (rects[to].left - rects[from].left) * t, width: rects[from].width + (rects[to].width - rects[from].width) * t };
}

const lastMiddle = new WeakMap<HTMLElement, number>();

/**
 * Pose un indicateur à deux bords sur `[start, end]` (pixels dans le repère de son parent, sur l'axe `x` ou `y`). Le bord arrière est le bord de départ de la
 * boîte (`left` et `width`, ou `top` et `height`, dont le bord opposé reste à `bound`), le bord avant est rogné par `clip-path` : deux propriétés, donc
 * deux durées. Le bord avant est celui qui va vers les coordonnées croissantes : `data-direction` (`forward` ou `backward`) dit lequel des deux anime en avant,
 * le CSS du composant choisit les durées. `bound` est le bord de fin fixe de la boîte (au moins `end`) ; le rayon vient de `--_indicator-radius`.
 * Mode `edges` (axe `x` seulement) : la boîte est exactement la zone visible, `left` et `right` (`bound` est alors la largeur du parent) sont les deux bords,
 * sans `clip-path` (que les vérificateurs de contraste ignorent).
 *
 * @internal Réservé aux points d'entrée du kit.
 */
export function lcPlaceIndicator(indicator: HTMLElement, axis: 'x' | 'y', start: number, end: number, bound: number, mode: 'clip' | 'edges' = 'clip'): void {
  const middle = (start + end) / 2;
  const previous = lastMiddle.get(indicator);
  lastMiddle.set(indicator, middle);
  if (previous !== undefined && previous !== middle) indicator.dataset['direction'] = middle > previous ? 'forward' : 'backward';
  if (mode === 'edges' && axis === 'x') {
    indicator.style.setProperty('left', `${start}px`);
    indicator.style.setProperty('right', `${Math.max(bound - end, 0)}px`);
    return;
  }
  const [position, size] = axis === 'x' ? ['left', 'width'] : ['top', 'height'];
  indicator.style.setProperty(position, `${start}px`);
  indicator.style.setProperty(size, `${Math.max(bound - start, 0)}px`);
  const trailing = `${Math.max(bound - end, 0)}px`;
  // Longueur visible et partie rognée, lues par un composant qui y dessine un relief : son début est accroché à la boîte, sa fin la suit par `translate`.
  indicator.style.setProperty('--_extent', `${Math.max(Math.min(end, bound) - start, 0)}px`);
  indicator.style.setProperty('--_trailing', trailing);
  indicator.style.clipPath = `inset(${axis === 'x' ? `0 ${trailing} 0 0` : `0 0 ${trailing} 0`} round var(--_indicator-radius, 0px))`;
}

const glides = new WeakMap<HTMLElement, number>();

/**
 * Pose `data-stretched` sur un indicateur en mode `clip` tant qu'il glisse, si le thème a un relief : le CSS du composant dessine alors ce relief en trois
 * morceaux (début, milieu, fin) qui suivent les deux bords. À appeler après `lcPlaceIndicator`. Au repos et dans les autres thèmes, rien ne change.
 *
 * @internal Réservé aux points d'entrée du kit.
 */
export function lcStretchRelief(indicator: HTMLElement): void {
  const glide = (glides.get(indicator) ?? 0) + 1;
  glides.set(indicator, glide);
  const stretched = getComputedStyle(indicator).getPropertyValue('--lc-sys-relief-layer').trim() !== '' && lcAnimationCount(indicator) > 0;
  indicator.toggleAttribute('data-stretched', stretched);
  if (stretched) void lcAnimationsSettled(indicator, ['left', 'width', 'top', 'height', 'clip-path']).then(() => { if (glides.get(indicator) === glide) indicator.removeAttribute('data-stretched'); });
}
