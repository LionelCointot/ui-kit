// Place les calques de `lc-calendar-zoom-stage` pour une position du geste. N'écrit que `transform` et `opacity` : ni mise en page ni repaint.
import { PROBED } from './months-view.component';
import { lcAnimateGesture } from '@lionelcointot/ui-angular';
import type { ZoomStart } from './flow-zoom';
import { STEPS, clamp, flightPath, mix, smooth } from './zoom-follow';
import type { LcCalendarZoomStageComponent, StageRow } from './zoom-stage.component';

/** Part du geste (logarithme de l'écart) entre les titres et la grille d'heures. */
const OPENING = 0.9;
/** Côté des aplats qu'on agrandit, comme dans la feuille de style. */
const UNIT = 10;
/** Part de la rangée des titres que couvre chaque moitié du fond, comme dans la feuille de style. */
const HALF = 0.65;
/** Assez loin (px) pour que le navigateur ne peigne pas ce qui n'est pas à montrer. */
const FAR = -20_000;
const exp = Math.exp;

interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

type Say = (element: HTMLElement | null | undefined, transform: string | null, opacity: number | null) => void;
/** Ce qui est écrit sur un calque : rien n'est réécrit à l'identique. */
interface Written {
  transform?: string;
  opacity?: number;
}

interface RowLayers {
  readonly row: StageRow;
  readonly part: (name: string) => HTMLElement | null;
  readonly halves: readonly { readonly window: HTMLElement; readonly inner: HTMLElement }[];
  readonly lanes: readonly { readonly element: HTMLElement; readonly lane: number; readonly titles: boolean }[];
}

interface Plate {
  /** Rang du jour dans la semaine. */
  readonly index: number;
  readonly goal: Box;
  /** Pièces de la case, par nom ; `squares` : ce qui remplit un coin coupé par le bord de la grille. */
  readonly pieces: ReadonlyMap<string, HTMLElement>;
  readonly cutTop: boolean;
  readonly cutBottom: boolean;
}

/** Positions des repos, en logarithme de l'écart des doigts : jusqu'aux titres, les semaines suivent exactement l'écart. */
export function restsOf(rows: readonly number[], opens: boolean): number[] {
  const rests = rows.map((row) => Math.log(row / rows[0]));
  return opens ? [...rests, rests[rests.length - 1] + OPENING] : rests;
}

export class ZoomPainter {
  /** Hauteur d'une rangée à chaque densité, écart compris. */
  private readonly rowSizes: readonly number[];
  readonly rests: readonly number[];
  private readonly name: number;
  private readonly gap: number;
  private readonly laneTop: number;
  private readonly pitches: readonly number[];
  private readonly corner: number;
  private readonly width: number;
  private readonly height: number;
  private readonly half: number;
  private readonly cellWidth: number;
  private readonly rtl: boolean;
  private readonly grain = globalThis.devicePixelRatio || 1;

  private readonly rows: RowLayers[];
  private readonly names: { readonly element: HTMLElement; readonly name: number; readonly first: StageRow }[];
  private readonly focus: StageRow;
  private readonly weekdays: HTMLElement;
  private readonly open: ReturnType<ZoomPainter['readOpen']> = null;

  private readonly written = new WeakMap<HTMLElement, Written>();
  /** Pendant le calcul de la pose : les étapes de chaque calque, au lieu de l'écran. */
  private notes: Map<HTMLElement, { readonly frames: [string | null, number | null][]; seen: boolean }> | null = null;
  private flight: { readonly animations: readonly Animation[]; readonly path: readonly number[]; readonly y: number; landed: boolean } | null = null;

  /** La rangée visée : la fraction de sa hauteur tenue par les doigts, et leur hauteur à l'écran. */
  private hold = 0;

  /** Les rangées hors de portée de ce départ, prêtes pour un autre, ne sont pas peintes. */
  constructor(stage: LcCalendarZoomStageComponent, { reach, hour }: ZoomStart) {
    const root = stage.element;
    const find = (selector: string, from: ParentNode = root) => from.querySelector<HTMLElement>(selector);
    const all = (selector: string, from: ParentNode = root) => Array.from(from.querySelectorAll<HTMLElement>(selector));
    const body = find('.lc-zoom__body')!;
    const box = body.getBoundingClientRect();
    const sizeOf = (selector: string) => find(selector)!.getBoundingClientRect();
    this.rtl = getComputedStyle(root).direction === 'rtl';
    this.width = box.width;
    this.height = box.height;
    this.rowSizes = ['dots', 'bars', 'titles'].map((density) => sizeOf(`.lc-zoom__probe--${density}`).height / PROBED);
    this.name = sizeOf('.lc-event-calendar__name-probe').height / PROBED;
    const unit = sizeOf('.lc-zoom__unit');
    this.gap = unit.width;
    this.laneTop = unit.height;
    this.pitches = ['bars', 'titles'].map((density) => sizeOf(`.lc-zoom__pitch[data-density='${density}'] > span`).height);
    this.cellWidth = (this.width - 6 * this.gap) / 7;
    const cell = find('.lc-event-calendar__cell:not(.lc-zoom__cell--empty)')!;
    this.corner = Math.round(parseFloat(getComputedStyle(cell).borderStartStartRadius) || 0);
    const pane = stage.scene().pane !== null;
    this.rests = restsOf(this.rowSizes, pane);
    // Une moitié de la plus haute case, borne dépassée comprise : la même hauteur que dans la feuille de style.
    this.half = this.rowSizes[2] * HALF;
    this.weekdays = find('.lc-zoom__weekdays')!;
    this.focus = stage.focus();

    const rows = stage.rows();
    this.rows = all('.lc-zoom__row').map((element, index) => ({
      row: rows[index],
      part: partsOf(element),
      halves: ['top', 'bottom'].map((part) => {
        const window = find(`[data-part='${part}']`, element)!;
        return { window, inner: window.firstElementChild as HTMLElement };
      }),
      lanes: all('[data-lane]', element).map((layer) => ({ element: layer, lane: Number(layer.dataset['lane']), titles: layer.dataset['part'] === 'titles' })),
      element,
    })).filter(({ row, element }) => {
      const away = row.row - this.focus.row;
      if (away >= -reach[0] && away <= reach[1]) return true;
      // Loin de l'écran plutôt que `visibility`, qui ferait recalculer les styles de tout son contenu.
      element.style.transform = `translateY(${FAR}px)`;
      return false;
    });
    this.names = all('[data-name]').map((element) => ({ element, name: Number(element.dataset['name']), first: rows.find((row) => row.name === Number(element.dataset['name']))! }));
    if (pane) this.open = this.readOpen(stage, hour, box, find, all);
  }

  /** Les places finales dans la grille d'heures, lues avant tout déplacement. */
  private readOpen(stage: LcCalendarZoomStageComponent, hour: number | null, body: DOMRect, find: (selector: string, from?: ParentNode) => HTMLElement | null, all: (selector: string, from?: ParentNode) => HTMLElement[]) {
    const open = find('.lc-zoom__open');
    if (!open) return null;
    const pane = find('.lc-zoom__pane', open)!;
    const strip = find('.lc-zoom__strip');
    const head = body.top - stage.element.getBoundingClientRect().top;
    const stripHeight = strip?.getBoundingClientRect().height ?? 0;
    // La grille commence là où la vraie vue la pose : sous la bande des jours, ou tout en haut.
    pane.style.insetBlockStart = `${stripHeight - head}px`;
    pane.style.blockSize = `${this.height + head - stripHeight}px`;
    if (strip) strip.style.insetBlockStart = `${-head}px`;

    const place = (rect: DOMRect): Box => ({ x: this.rtl ? body.right - rect.right : rect.left - body.left, y: rect.top - body.top, w: rect.width, h: rect.height });
    const scroller = find('.lc-event-calendar__hours', pane)!;
    // Préparée à l'heure d'ouverture, la grille se place comme la vraie.
    if (hour !== null) scroller.scrollTop = (hour * find('.lc-event-calendar__times', pane)!.offsetHeight) / 24;
    const frame = place(scroller.getBoundingClientRect());
    const cover = find('.lc-event-calendar__top', pane)!.getBoundingClientRect().height;
    const margin = find('.lc-event-calendar__times', pane)!.getBoundingClientRect().width;
    const size = Math.max(this.height, frame.y + frame.h);
    const dates = stage.weekDates();
    const ordered = stage.opened();
    const plates = all('[data-plate]', open).map((element): Plate => {
      const date = element.dataset['plate']!;
      const column = place(find(`.lc-event-calendar__column[data-date='${date}']`, pane)!.getBoundingClientRect());
      const top = Math.max(column.y, frame.y + cover);
      const bottom = Math.min(column.y + column.h, frame.y + frame.h);
      return {
        index: dates.indexOf(date),
        goal: { x: column.x, y: top, w: column.w, h: bottom - top },
        pieces: new Map(all('.lc-zoom__piece', element).map((piece) => [piece.className.match(/piece--([\w-]+)/)![1], piece])),
        cutTop: column.y < top - 1,
        cutBottom: column.y + column.h > bottom + 1,
      };
    });
    const numbers = all('[data-number]', open).map((element) => {
      const index = Number(element.dataset['number']);
      const target = find(strip ? `.lc-event-calendar__strip-day[data-date='${dates[index]}'] .lc-event-calendar__number` : `.lc-event-calendar__head[data-date='${dates[index]}'] .lc-event-calendar__number`, strip ?? pane)!;
      const mine = place(find('.lc-event-calendar__number', element)!.getBoundingClientRect());
      const goal = place(target.getBoundingClientRect());
      return { element, index, target, dx: goal.x + goal.w / 2 - mine.x - mine.w / 2, dy: goal.y + goal.h / 2 - mine.y - mine.h / 2 };
    });
    const travellers = all('[data-event]', open).map((element) => {
      const index = Number(element.dataset['from']);
      const block = all(`.lc-event-calendar__column[data-date='${dates[index]}'] .lc-event-calendar__event`, pane).find((event) => event.dataset['eventId'] === element.dataset['event']);
      const tag = find('.lc-event-calendar__tag', element)!;
      const inner = getComputedStyle(tag);
      const from = place(tag.getBoundingClientRect());
      const lane = Number(element.style.getPropertyValue('--_lane'));
      let goal: { x: number; y: number } | null = null;
      if (block) {
        const at = place(block.getBoundingClientRect());
        const style = getComputedStyle(block);
        const seen = at.y + at.h > frame.y + cover && at.y < frame.y + frame.h;
        const top = style.flexDirection === 'row' ? at.y + (at.h - from.h) / 2 : at.y + parseFloat(style.paddingBlockStart);
        if (seen) goal = { x: at.x + parseFloat(style.paddingInlineStart) - parseFloat(inner.paddingInlineStart) - from.x, y: top - from.y };
      }
      return { element, index, lane, goal };
    });
    const columns = all('.lc-event-calendar__column', pane);
    const fading = [find('.lc-event-calendar__times', pane)!, find('.lc-event-calendar__top', pane)!, ...all('.lc-event-calendar__now', pane)];

    const sides = all('[data-side]', open).map((element) => ({ element, index: Number(element.dataset['side']) }));
    // Lu en entier : on peut écrire. Le fond d'une colonne est dans ses pièces ; les numéros voyagent à part.
    for (const { element } of sides) element.style.blockSize = `${this.rowSizes[2] - this.gap}px`;
    for (const column of columns) column.style.background = 'none';
    for (const element of [...columns, ...fading]) element.style.willChange = 'opacity';
    for (const { target } of numbers) target.style.visibility = 'hidden';
    const [from, to] = ['.lc-zoom__from', '.lc-zoom__to'].map((selector) => find(selector, open)!);
    for (const element of [open, from, to]) element.style.blockSize = `${size}px`;
    if (this.rtl) for (const { pieces } of plates) for (const piece of pieces.values()) piece.style.transformOrigin = '100% 0';
    return {
      open, from, to, pane, strip, size, frame, cover, margin, plates, numbers, travellers, columns, fading,
      sides,
      single: ordered.length === 1,
    };
  }

  private snap(value: number): number {
    return Math.round(value * this.grain) / this.grain;
  }
  /** Au point d'écran près : le texte reste net pendant le mouvement. `x` part du début de ligne. */
  private move(x: number, y: number): string {
    return `translate(${this.snap(this.rtl ? -x : x)}px, ${this.snap(y)}px)`;
  }

  private readonly say: Say = (element, transform, opacity) => {
    if (!element) return;
    const shown = opacity === null ? null : Math.round(opacity * 1000) / 1000;
    if (this.notes) {
      let note = this.notes.get(element);
      if (!note) this.notes.set(element, (note = { frames: [], seen: false }));
      note.frames.push([transform, shown]);
      note.seen ||= shown !== 0;
      return;
    }
    let was = this.written.get(element);
    if (!was) this.written.set(element, (was = {}));
    if (transform !== null && was.transform !== transform) element.style.transform = was.transform = transform;
    if (shown !== null && was.opacity !== shown) element.style.opacity = String((was.opacity = shown));
  };

  /** Hors de l'image, un calque s'éteint sur place : éloigné, le navigateur jetterait sa peinture et la referait au retour. */
  private place(element: HTMLElement | null, x: number, y: number, height: number, opacity: number): void {
    if (!element) return;
    const inside = y < this.height && y + height > 0;
    if (inside || this.notes || this.priming) this.say(element, this.move(x, clamp(y, -height, this.height)), inside ? opacity : 0);
    else this.say(element, null, 0);
  }

  /** Hauteur d'une rangée, et part de l'ouverture en grille d'heures (0 à 1). */
  private scale(q: number): { readonly row: number; readonly open: number } {
    const titles = this.rests[2];
    return { row: this.rowSizes[0] * exp(this.open ? Math.min(q, titles) : q), open: this.open ? clamp((q - titles) / OPENING) : 0 };
  }

  /** Première image : chaque calque est placé, même invisible ; ce qui n'aurait pas encore servi se peindrait pendant le geste. */
  private priming = false;
  prime(q: number, y: number): void {
    this.priming = true;
    this.draw(q, y);
    this.priming = false;
  }

  /** Haut d'une rangée, quand les doigts tiennent la rangée visée à la hauteur `y`. */
  private topOf(row: StageRow, size: number, y: number): number {
    return y - this.hold * size + (row.row - this.focus.row) * size + (row.name - this.focus.name) * this.name;
  }

  /** Prend l'image sous les doigts : la rangée visée est à `top` à l'écran, ou se place sous eux quand on part de la grille d'heures. */
  grab(q: number, y: number, top: number | null): void {
    const { row } = this.scale(q);
    this.hold = top === null ? 0.5 : (y - top) / row;
  }
  /** Le haut de la rangée visée à cette position : là où la vraie vue doit la poser. */
  rowTop(q: number, y: number): number {
    return this.topOf(this.focus, this.scale(q).row, y);
  }

  draw(q: number, y: number): void {
    const { say } = this;
    const { row: size, open: a } = this.scale(q);
    const at = (rest: number) => this.rests[rest];
    /** Place entre deux repos voisins, de 0 à 1. */
    const between = (rest: number) => clamp((q - at(rest)) / (at(rest + 1) - at(rest)));
    const [toBars, toTitles] = [between(0), between(1)];
    const dots = 1 - smooth(0.45, 0.75, toBars);
    // La barre s'efface avant que le mot paraisse : elle couvrirait sa moitié haute.
    const bars = smooth(0.65, 0.95, toBars) * (1 - smooth(0.08, 0.5, toTitles));
    const titles = smooth(0.3, 0.8, toTitles);
    const more = smooth(0.6, 0.95, toBars);
    const pitch = mix(this.pitches[0], this.pitches[1], toTitles);
    const cell = size - this.gap;
    // Fermée, la grille est placée une fois quand même : ses calques sont peints avant de servir.
    const opening = a > 0 || (this.priming && this.open) ? this.opening(a, this.topOf(this.focus, size, y), cell) : null;
    const quiet = 1 - smooth(0.03, 0.42, a);
    /** Ce qui précède la semaine visée monte avec elle, ce qui la suit descend. */
    const pushed = (row: StageRow) => (!opening ? 0 : row.row < this.focus.row ? opening.up : opening.down);

    for (const { row, part, halves, lanes } of this.rows) {
      // Hors de l'écran, une rangée attend juste au bord : placée plus loin, elle ne serait peinte qu'en approchant.
      const top = clamp(this.topOf(row, size, y) + pushed(row), -size - this.gap, this.height + this.gap);
      const seen = a > 0 && row === this.focus ? 0 : quiet;
      const middle = this.snap(top + cell / 2);
      const bottom = this.snap(top + cell);
      const hidden = top >= this.height || top + cell <= 0 || seen === 0;
      if (hidden && !this.notes && !this.priming) for (const { window } of halves) say(window, null, 0);
      else {
        const shown = hidden ? 0 : seen;
        say(halves[0].window, this.move(0, middle - this.half), shown);
        say(halves[0].inner, `translateY(${this.snap(top) - middle + this.half}px)`, null);
        say(halves[1].window, this.move(0, middle), shown);
        say(halves[1].inner, `translateY(${bottom - this.half - middle}px)`, null);
      }
      this.place(part('numbers'), 0, top, this.laneTop, seen);
      this.place(part('dots'), 0, top, cell, seen * dots);
      this.place(part('lines'), 0, top + size - this.rowSizes[0], this.rowSizes[0], seen * dots);
      this.place(part('more'), 0, top + this.laneTop + 3 * pitch, pitch, seen * more);
      for (const { element, lane, titles: text } of lanes) this.place(element, 0, top + this.laneTop + lane * pitch, pitch, seen * (text ? titles : bars));
    }
    // Le nom du mois lu reste en haut, poussé par le suivant.
    for (const [index, { element, name, first }] of this.names.entries()) {
      const top = this.topOf({ ...first, row: first.row - first.week }, size, y) - this.name + pushed(first);
      const next = this.names[index + 1];
      const end = next ? this.topOf({ ...next.first, row: next.first.row - next.first.week, name }, size, y) + pushed(next.first) : Infinity;
      this.place(element, 0, top < 0 ? Math.min(0, end - this.gap - this.name) : top, this.name, quiet);
    }
    say(this.weekdays, null, 1 - smooth(0.3, 0.6, a));
    if (!this.open) return;
    say(this.open.open, null, a > 0 ? 1 : 0);
    if (a === 0) say(this.open.strip, null, 0);
  }

  /** La semaine visée s'ouvre : ses jours deviennent des colonnes, la grille d'heures se découvre dans leur cadre. Rend de combien ses voisines s'écartent. */
  private opening(a: number, top: number, cell: number): { readonly up: number; readonly down: number } {
    const { say } = this;
    const o = this.open!;
    const c = o.single ? smooth(0.2, 1, a) : a;
    /** Du rapport 1 au rapport `ratio`, au rythme de l'écart des doigts. */
    const grow = (ratio: number, part: number) => (Math.abs(ratio - 1) < 0.01 ? part : (ratio ** part - 1) / (ratio - 1));
    const left = (index: number) => index * (this.cellWidth + this.gap);
    const { goal } = o.plates[0];
    const v = grow(goal.h / cell, a);
    const Y = mix(top, goal.y, v);
    const H = mix(cell, goal.h, v);
    const boxes = new Map(o.plates.map((plate) => {
      const h = grow(plate.goal.w / this.cellWidth, c);
      return [plate.index, { x: mix(left(plate.index), plate.goal.x, h), w: mix(this.cellWidth, plate.goal.w, h) }] as const;
    }));
    const first = boxes.get(o.plates[0].index)!;
    const last = boxes.get(o.plates[o.plates.length - 1].index)!;

    for (const { index, pieces, cutTop, cutBottom } of o.plates) this.plate(pieces, boxes.get(index)!, Y, H, [cutTop ? smooth(0.7, 1, a) : 0, cutBottom ? smooth(0.7, 1, a) : 0]);
    const leaving = 1 - smooth(0.03, 0.42, a);
    for (const { element, index } of o.sides) {
      // Les jours qui ne s'ouvrent pas s'écartent avec les bords de la colonne.
      const shift = boxes.has(index) ? boxes.get(index)!.x - left(index) : index < o.plates[0].index ? first.x - left(o.plates[0].index) : last.x + last.w - left(o.plates[o.plates.length - 1].index) - this.cellWidth;
      say(element, this.move(left(index) + shift, Y), leaving);
    }

    // Les heures glissent avec le haut et le début de la colonne, et ne dépassent jamais de son cadre.
    // Une semaine plus large que l'écran défile de côté : la fenêtre s'arrête au bord.
    const [l, t, r, b] = [Math.max(0, first.x - o.margin), Y - o.cover, Math.min(this.width, last.x + last.w), Y + H];
    say(o.from, this.move(l, t), null);
    say(o.to, this.move(r - this.width - l, b - o.size - t), null);
    say(o.pane, this.move((o.single ? first.x - goal.x : 0) - r + this.width, Y - goal.y - b + o.size), null);
    for (const column of o.columns) say(column, null, smooth(0.4, 0.7, a));
    // Ce qui est au-dessus et à côté des heures paraît une fois les numéros passés.
    for (const element of o.fading) say(element, null, smooth(0.75, 1, a));
    say(o.strip, null, smooth(0.5, 0.9, a));

    // Chaque titre arrive à son heure avant que son bloc paraisse dessous : jamais deux fois le même mot à l'écran.
    const toTime = smooth(0, 0.5, a);
    for (const { element, index, lane, goal: hour } of o.travellers) {
      const box = boxes.get(index)!;
      const plate = o.plates.find((one) => one.index === index)!.goal;
      const from = { x: box.x, y: Y + this.laneTop + lane * this.pitches[1] };
      const to = hour ? { x: box.x + hour.x - plate.x, y: Y + hour.y - plate.y } : from;
      say(element, this.move(mix(from.x, to.x, toTime), mix(from.y, to.y, toTime)), 1 - (hour ? smooth(0.5, 0.7, a) : smooth(0.03, 0.3, a)));
    }
    for (const { element, index, dx, dy } of o.numbers) {
      const known = this.focus.days[index] !== null;
      say(element, this.move(mix(left(index), dx, v), mix(top, dy, v)), known ? 1 : smooth(0.3, 0.7, a));
    }
    return { up: Y - top, down: Y + H - top - cell };
  }

  /** Une case de n'importe quelle taille, sans étirer ses coins ; `square` : part où ses coins du haut et du bas deviennent droits. */
  private plate(pieces: ReadonlyMap<string, HTMLElement>, { x, w }: { readonly x: number; readonly w: number }, y: number, h: number, [top, bottom]: readonly [number, number]): void {
    const { corner, say } = this;
    const [l, t, r, b] = [this.snap(x), this.snap(y), this.snap(x + w), this.snap(y + h)];
    const scaled = (sx: number, sy: number) => ` scale(${Math.max(0, sx) / UNIT}, ${Math.max(0, sy) / UNIT})`;
    for (const [name, cx, cy, part] of [['start-start', l, t, top], ['start-end', r - corner, t, top], ['end-start', l, b - corner, bottom], ['end-end', r - corner, b - corner, bottom]] as const) {
      say(pieces.get(name), this.move(cx, cy), 1 - part);
      say(pieces.get(`${name}-square`), this.move(cx, cy), part);
    }
    say(pieces.get('over'), this.move(l + corner, t) + scaled(r - l - 2 * corner, corner), null);
    say(pieces.get('middle'), this.move(l, t + corner) + scaled(r - l, b - t - 2 * corner), null);
    say(pieces.get('under'), this.move(l + corner, b - corner) + scaled(r - l - 2 * corner, corner), null);
  }

  /** La pose : tout le trajet est calculé d'un coup, puis confié au compositeur, qui le joue même quand la page est occupée. Vrai : arrivé ; faux : repris en route. */
  fly(from: number, speed: number, to: number, y: number): Promise<boolean> {
    const path = flightPath(from, speed, to);
    this.notes = new Map();
    for (const q of path) this.draw(q, y);
    const notes = this.notes;
    this.notes = null;
    const total = STEPS[STEPS.length - 1];
    const animations: Animation[] = [];
    for (const [element, { frames, seen }] of notes) {
      const [first] = frames;
      const moves = first[0] !== null && frames.some(([transform]) => transform !== first[0]);
      const fades = first[1] !== null && frames.some(([, opacity]) => opacity !== first[1]);
      if ((!moves && !fades) || !seen) continue;
      const keyframes = frames.map(([transform, opacity], index) => ({ offset: STEPS[index] / total, ...(moves && { transform }), ...(fades && { opacity }) }) as Keyframe);
      animations.push(lcAnimateGesture(element, keyframes, total * 1000));
    }
    const flight: NonNullable<typeof this.flight> = { animations, path, y, landed: false };
    this.flight = flight;
    return Promise.all(animations.map((animation) => animation.finished)).then(
      () => (flight.landed = this.flight === flight),
      () => false,
    );
  }

  /** La dernière pose est arrivée, et rien ne l'a reprise depuis. */
  get landed(): boolean {
    return this.flight?.landed ?? false;
  }
  get flying(): boolean {
    return this.flight !== null;
  }

  /** Arrête la pose là où elle en est, sans lire l'écran : le trajet est connu. Rend la position atteinte. */
  stop(): number | null {
    const { flight } = this;
    if (!flight) return null;
    this.flight = null;
    const time = clamp(Number(flight.animations[0]?.currentTime ?? Infinity) / 1000, 0, STEPS[STEPS.length - 1]);
    const next = Math.max(1, STEPS.findIndex((step) => step >= time));
    const q = mix(flight.path[next - 1], flight.path[next], clamp((time - STEPS[next - 1]) / (STEPS[next] - STEPS[next - 1])));
    this.draw(q, flight.y);
    for (const animation of flight.animations) animation.cancel();
    return q;
  }
}

/** Les calques d'une rangée, par nom, cherchés une seule fois. */
function partsOf(element: HTMLElement): (name: string) => HTMLElement | null {
  const parts = new Map(Array.from(element.children, (child) => [(child as HTMLElement).dataset['part'], child as HTMLElement]));
  return (name) => parts.get(name) ?? null;
}
