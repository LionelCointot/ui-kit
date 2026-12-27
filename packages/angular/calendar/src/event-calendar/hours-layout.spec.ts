import { isBandItem, layoutHours, shownEnd, shownHours } from './hours-layout';
import { readEvents } from './month-layout';

const items = (...events: [string, string, string?][]) =>
  readEvents(events.map(([id, start, end]) => ({ id, title: id, start, ...(end && { end }) }))).items;
const day = (date: string, ...events: [string, string, string?][]) =>
  layoutHours(items(...events), [date])[0].map((b) => [b.item.event.id, b.start / 60, b.end / 60, b.column, b.columns]);

describe('hours-layout', () => {
  it('met dans la bande ce qui n’a pas d’heure ou dure 24 heures et plus', () => {
    const read = items(['a', '2026-12-14'], ['b', '2026-12-14T09:00', '2026-12-15T09:00'], ['c', '2026-12-14T09:00', '2026-12-15T08:59']);
    expect(read.map(isBandItem)).toEqual([true, true, false]);
  });

  it('coupe à minuit, marque la suite ; une fin à 00:00 ne donne qu’un bloc ; un instant en a un', () => {
    const read = items(['nuit', '2026-12-14T22:00', '2026-12-15T02:00'], ['soir', '2026-12-14T20:00', '2026-12-15T00:00'], ['point', '2026-12-15T23:50']);
    const [first, second] = layoutHours(read, ['2026-12-14', '2026-12-15']);
    expect(first.map((b) => [b.item.event.id, b.start, b.end, b.continuesBefore, b.continuesAfter])).toEqual([
      ['soir', 1200, 1440, false, false],
      ['nuit', 1320, 1440, false, true],
    ]);
    expect(second.map((b) => [b.item.event.id, b.start, b.end, b.continuesBefore])).toEqual([
      ['nuit', 0, 120, true],
      ['point', 1395, 1440, false],
    ]);
  });

  it('remonte le bloc proche de minuit à 23:15, et le compte ainsi dans les chevauchements', () => {
    expect(day('2026-12-14', ['point', '2026-12-14T23:59'], ['avant', '2026-12-14T22:30', '2026-12-14T23:30'])).toEqual([
      ['avant', 22.5, 23.5, 0, 2],
      ['point', 23.25, 24, 1, 2],
    ]);
  });

  it('juge les chevauchements sur 45 minutes au moins', () => {
    expect(day('2026-12-14', ['a', '2026-12-14T09:00', '2026-12-14T09:15'], ['b', '2026-12-14T09:15', '2026-12-14T09:30'])).toEqual([
      ['a', 9, 9.75, 0, 2],
      ['b', 9.25, 10, 1, 2],
    ]);
  });

  it('réunit les blocs de proche en proche et reprend la première colonne libre', () => {
    expect(
      day(
        '2026-12-14',
        ['a', '2026-12-14T09:00', '2026-12-14T11:00'],
        ['b', '2026-12-14T10:00', '2026-12-14T12:00'],
        ['c', '2026-12-14T11:00', '2026-12-14T13:00'],
        ['d', '2026-12-14T13:00', '2026-12-14T14:00'],
      ),
    ).toEqual([
      ['a', 9, 11, 0, 2],
      ['b', 10, 12, 1, 2],
      ['c', 11, 13, 0, 2],
      ['d', 13, 14, 0, 1],
    ]);
  });

  it('suit le dernier événement jusqu’à 21 h, et refuse des heures incohérentes', () => {
    expect(shownEnd(layoutHours(items(['a', '2026-12-14T19:00', '2026-12-14T20:15']), ['2026-12-14']), 19)).toBe(20 * 60 + 15);
    expect(shownEnd(layoutHours(items(['a', '2026-12-14T22:00']), ['2026-12-14']), 19)).toBe(21 * 60);
    expect(shownEnd([[]], 24)).toBe(24 * 60);
    for (const [start, end] of [[8.5, 19], [-1, 19], [8, 25], [9, 9], [19, 8]]) expect(shownHours(start, end)).toEqual({ start: 8, end: 19, valid: false });
    expect(shownHours(0, 24)).toEqual({ start: 0, end: 24, valid: true });
  });
});
