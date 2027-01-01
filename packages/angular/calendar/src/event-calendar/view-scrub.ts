// D'une vue à l'autre en suivant le geste : il donne l'instant du trajet (`view-zoom.ts`), le lâcher le termine. Sans Angular.
import { FRAME, Follow, clamp, nearestRest } from './zoom-follow';
import type { ViewZoom } from './view-zoom';

/** Chemin du geste (logarithme de l'écart) d'une vue à sa voisine. */
const LENGTH = 0.9;
/** En deçà, le geste n'a pas encore dit son sens. */
const START = 0.02;

export interface ViewScrubHost {
  /** Rend la vue voisine, plus précise (1) ou plus large (-1), sous l'actuelle ; faux s'il n'y en a pas. */
  open(direction: number): boolean;
  /** Le trajet entre les deux, une fois la voisine rendue. */
  zoom(): ViewZoom | null;
  /** La voisine devient la vue du calendrier. */
  commit(): void;
  /** Retour à la vue de départ. */
  cancel(): void;
}

export class ViewScrub {
  private follow: Follow | null = null;
  /** Sens du geste ; 0 : pas encore connu, `null` : pas de vue de ce côté. */
  private direction: number | null = 0;
  private frame = 0;
  /** Le retour en cours vers la vue de départ : à finir avant tout autre geste. */
  private returning = false;

  constructor(private readonly host: ViewScrubHost) {}

  get active(): boolean {
    return this.follow !== null;
  }

  grab(time: number): void {
    this.settle();
    this.follow = new Follow(0, 0, time);
    this.direction = 0;
  }

  pull(change: number, time: number): void {
    const { follow } = this;
    if (!follow || this.direction === null) return;
    follow.pull(change, 0, time);
    if (this.direction !== 0 || Math.abs(follow.raw) < START) return;
    const direction = Math.sign(follow.raw);
    this.direction = this.host.open(direction) ? direction : null;
    if (this.direction === null) return;
    const tick = (): void => {
      if (!this.follow) return;
      this.host.zoom()?.seek(this.progress(this.follow.at(performance.now(), FRAME).q));
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private progress(raw: number): number {
    return clamp((raw * this.direction!) / LENGTH);
  }

  /** Le geste est allé au bout de son chemin. */
  get complete(): boolean {
    return this.follow !== null && !!this.direction && this.progress(this.follow.raw) === 1;
  }

  /** Les doigts se lèvent : vers la vue où leur élan les menait. */
  drop(time: number): void {
    const { follow, direction } = this;
    this.follow = null;
    cancelAnimationFrame(this.frame);
    if (!follow || !direction) return;
    const speed = (follow.speed(time) * direction) / LENGTH;
    const from = this.progress(follow.raw);
    const to = nearestRest([0, 1], from, speed);
    const zoom = this.host.zoom();
    if (to === 1) this.host.commit();
    else this.returning = true;
    const done = zoom?.release(from, speed, to);
    if (to === 1) return;
    if (!done) return this.settle();
    void done.then(() => this.settle());
  }

  /** Le calendrier disparaît : plus rien à rendre. */
  destroy(): void {
    this.follow = null;
    this.returning = false;
    cancelAnimationFrame(this.frame);
  }

  /** Un autre geste, ou un changement de vue : ce qui revenait est déjà revenu, ce qui était tenu est abandonné. */
  settle(): void {
    const held = this.follow !== null && !!this.direction;
    this.follow = null;
    cancelAnimationFrame(this.frame);
    if (!held && !this.returning) return;
    this.returning = false;
    this.host.zoom()?.stop();
    this.host.cancel();
  }
}
