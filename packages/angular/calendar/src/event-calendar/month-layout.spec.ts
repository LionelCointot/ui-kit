import { layoutMonth, monthWeeks, readEvents, monthFlow, monthNumber, rowsBetween } from './month-layout';
import type { LcCalendarEvent } from './types';

const ev = (id: string, start: string, end?: string): LcCalendarEvent => ({ id, title: id, start, ...(end !== undefined && { end }) });
const day = (events: LcCalendarEvent[], date: string) => layoutMonth(readEvents(events).items, monthWeeks(date)).flat().find((d) => d.date === date)!;

describe('month-layout', () => {
  it('donne 4, 5 ou 6 semaines entières, lundi en premier', () => {
    expect(monthWeeks('2027-02-10')).toHaveLength(4);
    expect(monthWeeks('2026-12-14')).toHaveLength(5);
    expect(monthWeeks('2027-08-10')).toHaveLength(6);
    expect(monthWeeks('2026-12-14')[0][0]).toBe('2026-11-30');
  });

  it('laisse vides les cases hors des années 1000 à 9999', () => {
    expect(monthWeeks('1000-01-15')[0].slice(0, 3)).toEqual([null, null, '1000-01-01']);
    expect(monthWeeks('9999-12-15').at(-1)!.slice(-3)).toEqual(['9999-12-31', null, null]);
  });

  it('écarte les moments refusés et le second id', () => {
    const { items, ignored } = readEvents([
      ev('a', '2026-12-10'),
      ev('a', '2026-12-11'),
      ev('b', '2026-12-10', '2026-12-09'),
      ev('c', '2026-02-30'),
      ev('d', '2026-12-10T24:00'),
      ev('e', '2026-12-10T09:00:00'),
      ev('f', '2026-12-10T09:00Z'),
      ev('g', '2026-12-10', '2026-12-10T09:00'),
    ]);
    expect(items.map((i) => i.event.id)).toEqual(['a']);
    expect(ignored).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g']);
  });

  it('n’occupe pas le jour suivant pour une fin à 00:00, un instant reste un jour', () => {
    const { items } = readEvents([ev('a', '2026-12-10T22:00', '2026-12-11T00:00'), ev('b', '2026-12-10T00:00', '2026-12-10T00:00')]);
    expect(items.map((i) => [i.from, i.to])).toEqual([['2026-12-10', '2026-12-10'], ['2026-12-10', '2026-12-10']]);
  });

  it('garde une rangée par semaine et comble la première libre', () => {
    const events = [ev('a', '2026-12-14', '2026-12-15'), ev('b', '2026-12-15', '2026-12-17'), ev('c', '2026-12-16')];
    expect(day(events, '2026-12-16').segments.map((s) => [s.item.event.id, s.lane])).toEqual([['c', 0], ['b', 1]]);
    expect(day(events, '2026-12-15').segments.map((s) => [s.item.event.id, s.lane, s.head, s.span])).toEqual([['a', 0, false, 2], ['b', 1, true, 3]]);
  });
});

describe('month-layout, charge et langue', () => {
  it('place 3 000 événements le même jour sans figer la page', () => {
    const items = readEvents(Array.from({ length: 3000 }, (_, i) => ev(`e${i}`, '2026-12-16'))).items;
    const start = performance.now();
    layoutMonth(items, monthWeeks('2026-12-01'));
    expect(performance.now() - start).toBeLessThan(1500);
  });

  it('classe les titres selon la langue donnée', () => {
    const items = readEvents([ev('ö', '2026-12-16'), ev('z', '2026-12-16')]).items;
    const ids = (locale: string) => layoutMonth(items, monthWeeks('2026-12-01'), locale).flat().find((d) => d.date === '2026-12-16')!.segments.map((s) => s.item.event.id);
    expect(ids('de-DE')).toEqual(['ö', 'z']);
    expect(ids('sv-SE')).toEqual(['z', 'ö']);
  });
});

describe('monthFlow', () => {
  it('donne à chaque mois sa place, en mois et en rangées, sans sortir des années traitées', () => {
    const flow = monthFlow('2027-02-14', 1);
    expect(flow.map(({ month, index, before, weeks }) => [month, index, before, weeks])).toEqual([
      ['2027-01', 0, 0, 5],
      ['2027-02', 1, 5, 4],
      ['2027-03', 2, 9, 5],
    ]);
    expect(monthFlow('1000-01-01', 2).map((month) => month.month)).toEqual(['1000-01', '1000-02', '1000-03']);
    expect(monthFlow('9999-12-01', 2).map((month) => month.month)).toEqual(['9999-10', '9999-11', '9999-12']);
    expect(monthNumber('2027-01-01') - monthNumber('2026-12-31')).toBe(1);
  });

  it('compte les rangées entre deux semaines de la suite, dans les deux sens et d’une année à l’autre', () => {
    // Décembre 2026 a cinq rangées, janvier 2027 aussi.
    expect(rowsBetween({ month: '2026-12', week: 2 }, { month: '2026-12', week: 4 })).toBe(2);
    expect(rowsBetween({ month: '2026-12', week: 2 }, { month: '2027-01', week: 0 })).toBe(3);
    expect(rowsBetween({ month: '2027-01', week: 0 }, { month: '2026-12', week: 2 })).toBe(-3);
  });
});
