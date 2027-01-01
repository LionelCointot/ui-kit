// Ce que montre une case quand la place manque : points et traits, ou barres et titres. Sans Angular ni DOM.
import { Look, look } from './event-look';
import type { Segment } from './month-layout';

/** Points et traits d'une case étroite. */
const NARROW_MARKS = 3;
/** Barres ou titres d'une case, quand les mois se suivent. */
export const TAG_LANES = 3;

/** Une barre ou un titre décoratif : dans la première case de la semaine, sur `span` cases. */
export interface Tag extends Look {
  readonly lane: number;
  readonly span: number;
  readonly title: string;
  readonly before: boolean;
  readonly after: boolean;
}

export interface Line extends Look {
  readonly lane: number;
  readonly starts: boolean;
  readonly ends: boolean;
}

/** Les points et les traits disent tout ; « + » s'il y en a plus. */
export function dotsOf(segments: readonly Segment[], date: string): { readonly lines: readonly Line[]; readonly dots: readonly Look[]; readonly overflow: boolean } {
  const multi = segments.filter((segment) => segment.item.from !== segment.item.to);
  const single = segments.filter((segment) => segment.item.from === segment.item.to);
  return {
    lines: multi
      .filter((segment) => segment.lane < NARROW_MARKS)
      .map((segment) => ({ ...look(segment.item.event), lane: segment.lane, starts: segment.item.from === date, ends: segment.item.to === date })),
    dots: single.slice(0, NARROW_MARKS).map((segment) => look(segment.item.event)),
    overflow: single.length > NARROW_MARKS || multi.some((segment) => segment.lane >= NARROW_MARKS),
  };
}

/** Chaque événement a sa rangée ; `hidden` : ceux qui n'y tiennent pas. */
export function tagsOf(segments: readonly Segment[]): { readonly tags: readonly Tag[]; readonly hidden: number } {
  return {
    tags: segments
      .filter((segment) => segment.head && segment.lane < TAG_LANES)
      .map((segment) => ({
        ...look(segment.item.event),
        lane: segment.lane,
        span: segment.span,
        title: segment.item.event.title,
        before: segment.continuesBefore,
        after: segment.continuesAfter,
      })),
    hidden: segments.filter((segment) => segment.lane >= TAG_LANES).length,
  };
}
