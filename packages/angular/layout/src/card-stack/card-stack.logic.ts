/** Seuil (px) avant de décider si un geste tactile est vertical ; la décision est prise une fois et ne se reprend pas (un défilement commencé n'est plus annulable). */
export const CARD_STACK_SLOP_PX = 4;
/** Fraction de rangée ajoutée dans le sens du geste avant l'arrondi : un doigt qui lance la liste passe à la rangée suivante sans la franchir à moitié. */
export const CARD_STACK_FLICK_BIAS = 0.25;
/** Même idée pour la molette : tout geste de molette fait avancer d'au moins une rangée. */
export const CARD_STACK_WHEEL_BIAS = 0.5;

/** État d'une carte : décalage vertical (px) et, en multiples des jetons `peek` et `scale`, bord visible et réduction de la pile. */
export interface LcCardView {
  readonly y: number;
  readonly peeks: number;
  readonly shrinks: number;
  readonly opacity: number;
}

/** Hauteur du repos : les `rows` premières cartes et leurs écarts, quelle que soit la position. */
export function restBlockSize(heights: readonly number[], rows: number, gap: number): number {
  const rest = heights.slice(0, rows);
  return rest.reduce((sum, h) => sum + h, 0) + gap * Math.max(0, rest.length - 1);
}

/** Position bornée : entière, entre 0 et le nombre de cartes moins `rows` (0 si la pile est à plat). */
export function clampPosition(position: number, count: number, rows: number): number {
  return Math.min(Math.max(0, count - rows), Math.max(0, Math.round(position) || 0));
}

/** Position visée par la fin d'un geste : `progress` (en rangées) arrondi, poussé de `bias` rangée dans le sens `direction`. */
export function settleTarget(progress: number, direction: number, bias: number, max: number): number {
  return Math.min(max, Math.max(0, Math.round(progress + bias * Math.sign(direction))));
}

/**
 * Décision au premier mouvement du doigt : `pending` sous le seuil, `release` (la page défile) si le geste est horizontal
 * ou si la pile ne peut plus aller dans ce sens, sinon `take`.
 */
export function gestureDecision(dx: number, dy: number, canMove: (direction: 1 | -1) => boolean): 'pending' | 'take' | 'release' {
  if (Math.max(Math.abs(dx), Math.abs(dy)) <= CARD_STACK_SLOP_PX) return 'pending';
  return Math.abs(dy) > Math.abs(dx) && canMove(dy > 0 ? 1 : -1) ? 'take' : 'release';
}

/** Haut de chaque carte dans la liste mise à plat (sans pile), `gap` compris. */
export function cardTops(heights: readonly number[], gap: number): number[] {
  let top = 0;
  return heights.map((h) => { const t = top; top += h + gap; return t; });
}

/** État de la carte `index` quand la première rangée est la carte `k` : en rangée, sortie par le haut, ou empilée sous la dernière rangée (2 bords au plus). */
export function cardView(index: number, k: number, rows: number, heights: readonly number[], tops: readonly number[]): LcCardView {
  const y = tops[index] - tops[k];
  const last = k + rows - 1;
  if (index < k) return { y, peeks: 0, shrinks: 0, opacity: 0 };
  if (index <= last) return { y, peeks: 0, shrinks: 0, opacity: 1 };
  const depth = index - last;
  const level = Math.min(depth, 2);
  return { y: tops[last] + heights[last] - tops[k] - heights[index], peeks: level, shrinks: level, opacity: depth > 2 ? 0 : 1 };
}

/** État de la carte à la position fractionnaire `progress` : interpolation entre les deux rangées entières voisines. */
export function cardViewAt(index: number, progress: number, rows: number, heights: readonly number[], tops: readonly number[]): LcCardView {
  const from = Math.floor(progress);
  const f = progress - from;
  const a = cardView(index, from, rows, heights, tops);
  if (f === 0 || tops[from + 1] === undefined) return a;
  const b = cardView(index, from + 1, rows, heights, tops);
  const mix = (x: number, y: number): number => x + (y - x) * f;
  return { y: mix(a.y, b.y), peeks: mix(a.peeks, b.peeks), shrinks: mix(a.shrinks, b.shrinks), opacity: mix(a.opacity, b.opacity) };
}
