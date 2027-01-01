// Le zoom qui suit les doigts : position, vitesse, bornes et pose. Fonctions pures, sans Angular ni DOM. Temps en ms, vitesses par seconde.

/** Une image à 60 par seconde : Safari sur iPhone ne dessine pas plus vite pendant un geste. */
export const FRAME = 1000 / 60;

export const clamp = (value: number, low = 0, high = 1): number => Math.min(high, Math.max(low, value));
export const mix = (from: number, to: number, part: number): number => from + (to - from) * part;
/** 0 avant `from`, 1 après `to`, adouci entre les deux. */
export const smooth = (from: number, to: number, value: number): number => {
  const part = clamp((value - from) / (to - from));
  return part * part * (3 - 2 * part);
};

/** Marge que le geste peut prendre au-delà d'un bout, et ce qu'il en reste au passage. */
const GIVE = 0.24;
const SOFT = 0.55;
/** Position montrée pour une position des doigts : la même entre 0 et `max`, retenue au-delà. */
export function resist(raw: number, max: number): number {
  const over = raw < 0 ? raw : Math.max(0, raw - max);
  return over === 0 ? raw : clamp(raw, 0, max) + Math.sign(over) * GIVE * (1 - Math.exp((-Math.abs(over) * SOFT) / GIVE));
}
/** L'inverse : la position des doigts qui montre `shown`. */
export function loosen(shown: number, max: number): number {
  const over = shown < 0 ? shown : Math.max(0, shown - max);
  return over === 0 ? shown : clamp(shown, 0, max) - (Math.sign(over) * GIVE * Math.log(1 - Math.min(0.999, Math.abs(over) / GIVE))) / SOFT;
}

/** Combien de temps (s) la vitesse du lâcher prolonge le geste pour choisir le repos. */
const CARRY = 0.13;
/** Rang du repos le plus proche de là où le geste allait. */
export function nearestRest(rests: readonly number[], q: number, speed: number): number {
  const aim = clamp(q + speed * CARRY, rests[0], rests[rests.length - 1]);
  return rests.reduce((best, rest, index) => (Math.abs(rest - aim) < Math.abs(rests[best] - aim) ? index : best), 0);
}

/** Durée d'écoute de la vitesse ; au-delà de `STOPPED` sans point reçu, les doigts ne bougent plus. */
const WINDOW = 90;
const STOPPED = 30;
type Point = readonly [time: number, q: number, y: number];

/** Le geste en cours. `raw` et `rawY` : là où sont les doigts ; `at` : l'image à montrer, qui devance d'une image un mouvement régulier. */
export class Follow {
  private trail: Point[];

  constructor(
    public raw: number,
    public rawY: number,
    time: number,
  ) {
    this.trail = [[time, raw, rawY]];
  }

  pull(dq: number, dy: number, time: number): void {
    this.raw += dq;
    this.rawY += dy;
    this.trail.push([time, this.raw, this.rawY]);
    while (this.trail.length > 2 && time - this.trail[0][0] > WINDOW) this.trail.shift();
  }

  private since(age: number): Point {
    const last = this.trail[this.trail.length - 1][0];
    for (let index = this.trail.length - 1; index >= 0; index--) if (this.trail[index][0] <= last - age) return this.trail[index];
    return this.trail[0];
  }

  /**
   * Entre un point reçu et son image à l'écran, il passe une image : elle est devinée d'après la vitesse. Un vrai ralentissement ou un arrêt retire
   * l'avance, pour que rien ne dépasse ni ne flotte ; le tremblement d'un doigt, lui, ne compte pas.
   */
  at(now: number, frame: number): { readonly q: number; readonly y: number } {
    const last = this.trail[this.trail.length - 1];
    if (now - last[0] >= STOPPED || this.trail.length < 3) return { q: this.raw, y: this.rawY };
    const [near, far] = [this.since(24), this.since(60)];
    const pace = (from: Point, to: Point, axis: 1 | 2) => (to[0] > from[0] ? (to[axis] - from[axis]) / (to[0] - from[0]) : 0);
    const speed = pace(near, last, 1);
    const before = pace(far, near, 1);
    const steady = before === 0 ? 0 : clamp((speed / before - 0.3) / 0.5);
    const ahead = frame * steady * smooth(0.0004, 0.0015, Math.abs(speed));
    return { q: this.raw + speed * ahead, y: this.rawY + pace(near, last, 2) * ahead };
  }

  /** Vitesse au lâcher, par seconde. */
  speed(now: number): number {
    const from = this.trail.find(([time]) => now - time < WINDOW);
    return from ? (this.raw - from[1]) / Math.max(0.016, (now - from[0]) / 1000) : 0;
  }
}

/** Instants (s) de la pose : serrés au départ, où tout va vite. */
export const STEPS: readonly number[] = [...Array.from({ length: 13 }, (_, n) => n / 60), ...Array.from({ length: 7 }, (_, n) => 0.233 + n / 30), 0.5, 0.57, 0.65, 0.75];
/** Ressort sans rebond : 95 % du chemin en 0,4 s environ. */
const SPRING = 13;
const FASTEST = 9;

/** Positions de la pose à chaque instant de `STEPS`, de `from` à `to`, en partant à la vitesse du geste. Solution exacte de l'amortissement critique. */
export function flightPath(from: number, speed: number, to: number): number[] {
  const gap = from - to;
  const push = clamp(speed, -FASTEST, FASTEST) + SPRING * gap;
  return STEPS.map((time, index) => {
    if (index === 0) return from;
    if (index === STEPS.length - 1) return to;
    const q = to + (gap + push * time) * Math.exp(-SPRING * time);
    // Lancé vers son but, le ressort pourrait le passer d'un cheveu : il s'y arrête.
    return gap === 0 ? to : gap < 0 ? Math.min(q, Math.max(from, to)) : Math.max(q, Math.min(from, to));
  });
}
