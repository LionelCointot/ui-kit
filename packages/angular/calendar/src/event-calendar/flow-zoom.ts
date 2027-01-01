// Le zoom des mois qui se suivent : relie les doigts à l'image (`ZoomPainter`), et le lâcher à la vraie vue. Sans Angular.
import { FRAME, Follow, loosen, nearestRest, resist } from './zoom-follow';
import { ZoomPainter } from './zoom-painter';
import type { LcCalendarZoomStageComponent, ZoomAim } from './zoom-stage.component';

/** Le départ d'un geste, relevé sur la vue affichée. */
export interface ZoomStart extends ZoomAim {
  /** Repos de départ : 0 points, 1 barres, 2 titres, 3 la grille d'heures. */
  readonly rest: number;
  /** Distance de la semaine visée au haut des mois ; `null` depuis la grille d'heures : elle se place sous les doigts. */
  readonly top: number | null;
  /** Heure tenue en haut de la grille d'heures, quand on en part. */
  readonly hour: number | null;
  /** Rangées que le geste peut découvrir avant et après elle. */
  readonly reach: readonly [before: number, after: number];
}

/** Ce que le calendrier fait pour le zoom. */
export interface FlowZoomHost {
  /** Montre l'image autour du jour visé, tout de suite. */
  open(start: ZoomStart): LcCalendarZoomStageComponent;
  /** La vraie vue de ce repos prend place sous l'image ; `top` : distance de la semaine visée au haut des mois. Tenue une fois la vue rendue. */
  land(rest: number, start: ZoomStart, top: number): Promise<void>;
  /** L'image est arrivée : la vraie vue la remplace. */
  close(): void;
}

/** Point du geste, à l'écran. */
interface Spot {
  readonly y: number;
  readonly time: number;
}

/** Ce qui reste d'une pose quand l'œil la croit finie. */
const LAST = 0.02;

export class FlowZoom {
  private start: ZoomStart | null = null;
  private painter: ZoomPainter | null = null;
  private follow: Follow | null = null;
  /** Haut de la zone des mois, à l'écran. */
  private origin = 0;
  private q = 0;
  /** Hauteur tenue par les doigts, dans la zone des mois. */
  private y = 0;
  private frame = 0;
  /** Durée de la dernière image, au plus celle d'un écran à 60 Hz. */
  private step = FRAME;

  constructor(private readonly host: FlowZoomHost) {}

  /** Une image est à l'écran : suivie, ou en train de se poser. */
  get active(): boolean {
    return this.painter !== null;
  }

  /** Des doigts tiennent l'image : le calendrier n'a encore rien changé. */
  get following(): boolean {
    return this.follow !== null;
  }

  /** Les doigts se posent. `read` relève la vue affichée ; une pose en cours est reprise où elle en est. */
  grab(spot: Spot, read: () => ZoomStart | null): boolean {
    if (this.painter) {
      const q = this.painter.stop() ?? this.q;
      const top = this.painter.rowTop(q, this.y);
      this.take(spot, q, top);
      return true;
    }
    const start = read();
    if (!start) return false;
    this.start = start;
    const stage = this.host.open(start);
    this.painter = new ZoomPainter(stage, start);
    this.origin = stage.element.querySelector('.lc-zoom__body')!.getBoundingClientRect().top;
    this.take(spot, this.painter.rests[start.rest], start.top);
    return true;
  }

  private take({ y, time }: Spot, q: number, top: number | null): void {
    const painter = this.painter!;
    this.q = q;
    this.y = y - this.origin;
    painter.grab(q, this.y, top);
    painter.prime(q, this.y);
    this.follow = new Follow(loosen(q, painter.rests[painter.rests.length - 1]), this.y, time);
    let last = 0;
    cancelAnimationFrame(this.frame);
    const tick = (now: number): void => {
      if (!this.follow) return;
      if (last) this.step = Math.min(FRAME, now - last);
      last = now;
      const { q: raw, y: height } = this.follow.at(performance.now(), this.step);
      this.show(raw, height);
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private show(raw: number, y: number): void {
    const { rests } = this.painter!;
    this.q = resist(raw, rests[rests.length - 1]);
    this.y = y;
    this.painter!.draw(this.q, y);
  }

  pull(change: number, { y, time }: Spot): void {
    if (this.follow) this.follow.pull(change, y - this.origin - this.follow.rawY, time);
  }

  /** Les doigts se lèvent : vers le repos où leur élan les menait. */
  drop(time: number): void {
    const { follow, painter } = this;
    if (!follow || !painter) return;
    const speed = follow.speed(time);
    this.follow = null;
    // L'avance sur les doigts n'a plus d'objet : la pose part de là où ils sont.
    this.show(follow.raw, follow.rawY);
    this.settle(nearestRest(painter.rests, follow.raw, speed), this.q === follow.raw ? speed : 0);
  }

  /** D'un repos à son voisin : un cran de molette. Le suivant repart de là où l'image en est. */
  notch(spot: Spot, direction: number, read: Parameters<FlowZoom['grab']>[1]): void {
    const from = this.goal;
    if (!this.grab(spot, read)) return;
    this.follow = null;
    const { rests } = this.painter!;
    this.settle(Math.min(rests.length - 1, Math.max(0, (from ?? this.start!.rest) + direction)), 0);
  }

  /** Repos où mène la pose en cours. */
  private goal: number | null = null;

  /** Un doigt seul arrête la pose où elle en est ; levé, elle reprend. Vrai s'il l'a arrêtée : le jour qui passe dessous n'est pas touché. */
  hold(down: boolean): boolean {
    const { painter, goal } = this;
    if (!painter || this.follow || goal === null) return false;
    if (!down) {
      if (!painter.flying) this.settle(goal, 0);
      return false;
    }
    this.q = painter.stop() ?? this.q;
    if (Math.abs(this.q - painter.rests[goal]) > LAST) return true;
    // La toute fin ne se voit plus : le toucher est pour la vraie vue.
    this.stop();
    return false;
  }

  private settle(rest: number, speed: number): void {
    const painter = this.painter!;
    const start = this.start!;
    cancelAnimationFrame(this.frame);
    this.goal = rest;
    const to = painter.rests[rest];
    const arrival = painter.fly(this.q, speed, to, this.y);
    const rendered = this.host.land(rest, start, painter.rowTop(to, this.y));
    // Arrêté au bout par les doigts, le trajet est nul : l'image attend quand même la vraie vue.
    void Promise.all([arrival, rendered]).then(([arrived]) => {
      if (arrived && painter.landed) this.stop();
    });
  }

  /** Tout s'arrête et se retire, la vraie vue est à sa place. */
  stop(): void {
    cancelAnimationFrame(this.frame);
    this.follow = null;
    this.goal = null;
    if (!this.painter) return;
    this.painter = null;
    this.start = null;
    this.host.close();
  }
}
