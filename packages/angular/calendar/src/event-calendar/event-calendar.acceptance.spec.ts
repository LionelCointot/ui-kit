// Tests d'acceptation de docs/specs/2026-12-calendrier-d-evenements.md (CA-1 à CA-19, sections 5 et 6, livraison 1), écrits d'après la spec seule.
// Les critères marqués N sont dans tools/qa/event-calendar-browser.mjs. jsdom ne mesure rien : sans boîte mesurée, on attend `maxPerDay` rangées et le calendrier large.
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  LcCalendarDaySelect,
  LcCalendarEvent,
  LcCalendarEventDirective,
  LcCalendarEventSelect,
  LcCalendarRange,
  LcEventCalendarComponent,
} from '../public-api';

type Events = readonly LcCalendarEvent[] | null | undefined;

class HostState {
  readonly events = signal<Events>([]);
  readonly date = signal('2026-12-14');
  readonly loading = signal(false);
  readonly stale = signal(false);
  readonly maxPerDay = signal(3);
  readonly currentId = signal<string | null>(null);
  readonly header = signal(true);
  dates: string[] = [];
  ranges: LcCalendarRange[] = [];
  days: LcCalendarDaySelect[] = [];
  picks: LcCalendarEventSelect[] = [];
  onDate(date: string) {
    this.dates.push(date);
    this.date.set(date);
  }
  clear() {
    this.dates = [];
    this.ranges = [];
    this.days = [];
    this.picks = [];
  }
}

const BINDINGS = `ariaLabel="Calendrier" [events]="events()" [date]="date()" (dateChange)="onDate($event)" [loading]="loading()" [stale]="stale()"
  [maxPerDay]="maxPerDay()" [currentId]="currentId()" [header]="header()"
  (rangeChange)="ranges.push($event)" (daySelect)="days.push($event)" (eventSelect)="picks.push($event)"`;

@Component({
  imports: [LcEventCalendarComponent],
  template: `<lc-event-calendar ${BINDINGS}><button type="button" lcCalendarActions id="add">Ajouter</button></lc-event-calendar>`,
})
class HostComponent extends HostState {}

@Component({
  imports: [LcEventCalendarComponent, LcCalendarEventDirective],
  template: `<lc-event-calendar ${BINDINGS}>
    <ng-template lcCalendarEvent let-event let-place="place" let-before="continuesBefore" let-after="continuesAfter">
      <span class="custom">{{ event.id }}|{{ place }}|{{ before }}|{{ after }}</span>
    </ng-template>
  </lc-event-calendar>`,
})
class TemplateHostComponent extends HostState {}

@Component({ imports: [LcEventCalendarComponent], template: `<lc-event-calendar ariaLabel="Calendrier" />` })
class BareHostComponent {}

const ev = (id: string, start: string, end?: string, more: Partial<LcCalendarEvent> = {}): LcCalendarEvent => ({
  id,
  title: `Réunion ${id}`,
  start,
  ...(end !== undefined && { end }),
  ...more,
});
/** Cinq événements le 16 décembre, donnés dans le désordre ; ORDER est l'ordre de la section 5.4. */
const BUSY: LcCalendarEvent[] = [
  ev('h10', '2026-12-16T10:00', undefined, { title: 'Atelier' }),
  ev('h9b', '2026-12-16T09:00', undefined, { title: 'Bilan' }),
  ev('jour', '2026-12-16'),
  ev('h9a', '2026-12-16T09:00', undefined, { title: 'Atelier' }),
  ev('long', '2026-12-14', '2026-12-18'),
];
const ORDER = ['long', 'jour', 'h9a', 'h9b', 'h10'];

const MONTHS = 'janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre';
const FULL_DATE = new RegExp(`(?:(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\\s+)?\\d{1,2}(?:er)?\\s+(?:${MONTHS})\\s+\\d{4}`, 'gi');

describe('LcEventCalendar (acceptation)', () => {
  let fixture: ComponentFixture<unknown>;
  let root: HTMLElement;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 14, 12));
  });
  afterEach(() => {
    fixture?.destroy();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function mount<T>(type: new () => T, prepare: (host: T) => void = () => {}): Promise<T> {
    const f = TestBed.createComponent(type);
    fixture = f as ComponentFixture<unknown>;
    root = f.nativeElement;
    prepare(f.componentInstance);
    await f.whenStable();
    return f.componentInstance;
  }
  const setup = (prepare: (host: HostComponent) => void = () => {}) => mount(HostComponent, prepare);
  const settle = () => fixture.whenStable();

  const all = <E extends Element = HTMLElement>(selector: string, from: Element = root) => Array.from(from.querySelectorAll<E>(selector as 'div')) as unknown as E[];
  const cells = () => all('[role=gridcell][data-date]');
  const cell = (date: string) => root.querySelector<HTMLElement>(`[role=gridcell][data-date="${date}"]`)!;
  const day = (date: string) => cell(date).querySelector<HTMLButtonElement>('button.lc-event-calendar__day')!;
  const events = (date: string) => all<HTMLButtonElement>('button.lc-event-calendar__event', cell(date));
  const ids = (date: string) => events(date).map((b) => b.dataset['eventId']);
  const bar = (date: string, id: string) => cell(date).querySelector<HTMLButtonElement>(`button.lc-event-calendar__event[data-event-id="${id}"]`)!;
  const more = (date: string) => cell(date).querySelector<HTMLButtonElement>('button.lc-event-calendar__more');
  const grid = () => root.querySelector<HTMLElement>('[role=grid]')!;

  /** Texte lu : aria-labelledby, aria-label, sinon le contenu hors aria-hidden. */
  const name = (el: Element): string => {
    const ref = el.getAttribute('aria-labelledby');
    if (ref) return ref.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
    const label = el.getAttribute('aria-label');
    if (label) return label;
    const clone = el.cloneNode(true) as Element;
    clone.querySelectorAll('[aria-hidden="true"]').forEach((e) => e.remove());
    return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
  };
  /** Nombres lus dans le nom d'un jour, date ôtée. */
  const counts = (date: string) => (name(day(date)).replace(FULL_DATE, ' ').match(/\d+/g) ?? []).map(Number);
  const moreCount = (date: string) => Number(more(date)?.textContent?.match(/\+\s*(\d+)/)?.[1] ?? 0);
  const flag = (el: Element, attr: string) => el.getAttribute(attr) !== null && el.getAttribute(attr) !== 'false';
  const announced = () => all('[aria-live], [role=status]').map((e) => e.textContent).join(' ');
  /** Boutons de l'en-tête, dans l'ordre de la section 5.3 : précédent, « Aujourd'hui », suivant. */
  const nav = () => {
    const [previous, today, next] = all<HTMLButtonElement>('button').filter((b) => !b.closest('[role=grid]') && !b.hasAttribute('lcCalendarActions'));
    return { previous, today, next };
  };
  const click = async (el: HTMLElement) => {
    el.focus();
    el.click();
    await settle();
  };
  /** Une touche sur l'élément actif, avec l'activation native d'un bouton (jsdom ne la fait pas). */
  const press = async (key: string, init: KeyboardEventInit = {}) => {
    const target = document.activeElement as HTMLElement;
    const options = { key, bubbles: true, cancelable: true, ...init };
    const down = new KeyboardEvent('keydown', options);
    const go = target.dispatchEvent(down);
    if (go && key === 'Enter') target.click();
    const up = target.dispatchEvent(new KeyboardEvent('keyup', options));
    if (go && up && key === ' ') target.click();
    await settle();
    return down;
  };
  const focused = (el: () => Element) => vi.waitFor(() => expect(document.activeElement).toBe(el()));

  it.each([
    ['2027-02-10', 4, '2027-02-01', '2027-02-28'],
    ['2026-12-14', 5, '2026-11-30', '2027-01-03'],
    ['2027-08-10', 6, '2027-07-26', '2027-09-05'],
  ])('CA-1 : %s donne %i semaines entières, lundi en premier', async (date, weeks, first, last) => {
    await setup((h) => h.date.set(date));
    const dates = cells().map((c) => c.dataset['date']);
    expect(dates.length).toBe(weeks * 7);
    expect(dates[0]).toBe(first);
    expect(dates.at(-1)).toBe(last);
    expect(new Set(dates).size).toBe(dates.length);
  });

  it('CA-1 : les jours voisins portent leurs événements et sont activables', async () => {
    const host = await setup((h) => h.events.set([ev('avant', '2026-11-30'), ev('apres', '2027-01-02')]));
    expect(ids('2026-11-30')).toEqual(['avant']);
    expect(ids('2027-01-02')).toEqual(['apres']);
    expect(day('2027-01-02').disabled).toBe(false);
    await click(day('2027-01-02'));
    expect(host.days.map((d) => d.date)).toEqual(['2027-01-02']);
  });

  it.each([
    ['2026-12-14', '2026-12-11', '2026-12-15', ['2026-12-11', '2026-12-12', '2026-12-13'], ['2026-12-14', '2026-12-15']],
    ['2026-12-14', '2026-11-30', '2026-12-08', ['2026-11-30', '2026-12-06'], ['2026-12-07', '2026-12-08']],
  ])('CA-2 : affiché %s, du %s au %s, une barre par semaine, avec ses marques de continuité', async (date, start, end, weekOne, weekTwo) => {
    await setup((h) => {
      h.date.set(date);
      h.events.set([ev('x', start, end)]);
    });
    const covered = cells().filter((c) => ids(c.dataset['date']!).includes('x')).map((c) => c.dataset['date']!);
    expect(covered[0]).toBe(start);
    expect(covered.at(-1)).toBe(end);
    for (const d of [...weekOne, ...weekTwo]) expect(ids(d)).toEqual(['x']);
    const first = bar(weekOne[0], 'x');
    const second = bar(weekTwo[0], 'x');
    expect([flag(first, 'data-continues-before'), flag(first, 'data-continues-after')]).toEqual([false, true]);
    expect([flag(second, 'data-continues-before'), flag(second, 'data-continues-after')]).toEqual([true, false]);
  });

  it('CA-3 : plusieurs jours d\'abord (début, puis le plus long), puis sans heure, puis heure, titre, ordre d\'entrée', async () => {
    await setup((h) => {
      h.maxPerDay.set(10);
      h.events.set([
        ev('t2', '2026-12-16T09:00', undefined, { title: 'Atelier' }),
        ...BUSY.filter((e) => e.id !== 'h9a'),
        ev('t1', '2026-12-16T09:00', undefined, { title: 'Atelier' }),
        ev('court', '2026-12-15', '2026-12-16'),
        ev('tot', '2026-12-15', '2026-12-17'),
      ]);
    });
    expect(ids('2026-12-16')).toEqual(['long', 'tot', 'court', 'jour', 't2', 't1', 'h9b', 'h10']);
  });

  it('CA-4 : autant d\'événements que de rangées, pas de « + n » ; au-delà, n est exact et maxPerDay plafonne', async () => {
    const host = await setup((h) => h.events.set(BUSY.slice(0, 3)));
    expect(events('2026-12-16').length).toBe(3);
    expect(more('2026-12-16')).toBeNull();
    for (const max of [3, 2]) {
      host.maxPerDay.set(max);
      host.events.set(BUSY);
      await settle();
      expect(ids('2026-12-16')).toEqual(ORDER.slice(0, max));
      expect(moreCount('2026-12-16')).toBe(5 - max);
      expect(counts('2026-12-16')).toContain(5);
    }
  });

  it('CA-4 : une barre sans rangée libre est cachée sur toute la semaine et compte dans chaque « + n »', async () => {
    await setup((h) => {
      h.maxPerDay.set(1);
      h.events.set([ev('a', '2026-12-14', '2026-12-15'), ev('b', '2026-12-15', '2026-12-17')]);
    });
    for (const d of ['2026-12-15', '2026-12-16', '2026-12-17']) {
      expect(ids(d)).not.toContain('b');
      expect(moreCount(d)).toBe(1);
    }
    expect(more('2026-12-14')).toBeNull();
  });

  it.each(['clic', 'Enter', ' '])('CA-4 : « + n » activé (%s) émet daySelect une fois, tous les événements dans l\'ordre, et date prend ce jour', async (how) => {
    const host = await setup((h) => h.events.set(BUSY));
    host.clear();
    const button = more('2026-12-16')!;
    if (how === 'clic') await click(button);
    else {
      button.focus();
      await press(how);
    }
    expect(host.days.length).toBe(1);
    expect(host.days[0].date).toBe('2026-12-16');
    expect(host.days[0].events.map((e) => e.id)).toEqual(ORDER);
    expect(host.days[0].origin).toBeInstanceOf(HTMLElement);
    expect(host.dates).toEqual(['2026-12-16']);
    expect(host.picks).toEqual([]);
  });

  it('CA-5 : le gabarit reçoit l\'événement, place et les marques de continuité de chaque barre', async () => {
    await mount(TemplateHostComponent, (h) => h.events.set([ev('x', '2026-12-11', '2026-12-22'), ev('y', '2026-12-16')]));
    const text = (d: string, id: string) => bar(d, id).querySelector('.custom')?.textContent?.trim();
    expect(text('2026-12-11', 'x')).toBe('x|bar|false|true');
    expect(text('2026-12-14', 'x')).toBe('x|bar|true|true');
    expect(text('2026-12-21', 'x')).toBe('x|bar|true|false');
    expect(text('2026-12-16', 'y')).toBe('y|bar|false|false');
  });

  it('CA-5 : sans gabarit, heure de début puis titre, ou titre seul pour une journée entière', async () => {
    await setup((h) => h.events.set([ev('h', '2026-12-16T09:05', '2026-12-16T11:00', { title: 'Atelier' }), ev('j', '2026-12-17', undefined, { title: 'Réunion' })]));
    const visible = (d: string, id: string) => bar(d, id).textContent!.replace(/\s+/g, ' ').trim();
    expect(visible('2026-12-16', 'h')).toMatch(/^0?9\s?[:h]\s?05\s*Atelier/);
    expect(visible('2026-12-16', 'h')).not.toMatch(/11\s?[:h]/);
    expect(visible('2026-12-17', 'j')).toBe('Réunion');
  });

  it.each(['clic', 'Enter', ' '])('CA-6 : un événement activé (%s) émet eventSelect une fois, sans daySelect ni dateChange', async (how) => {
    const event = ev('x', '2026-12-16', undefined, { data: { ref: 1 } });
    const host = await setup((h) => h.events.set([event]));
    host.clear();
    const button = bar('2026-12-16', 'x');
    if (how === 'clic') await click(button);
    else {
      button.focus();
      await press(how);
    }
    expect(host.picks.length).toBe(1);
    expect(host.picks[0].event).toBe(event);
    expect(host.picks[0].origin).toBeInstanceOf(HTMLElement);
    expect(root.contains(host.picks[0].origin)).toBe(true);
    expect([host.days, host.dates]).toEqual([[], []]);
  });

  it.each(['clic', 'Enter', ' '])('CA-6 : un jour activé (%s) émet daySelect à chaque fois, dateChange seulement si le jour change', async (how) => {
    const host = await setup();
    host.clear();
    const activate = async (d: string) => {
      if (how === 'clic') return click(day(d));
      day(d).focus();
      await press(how);
    };
    await activate('2026-12-14');
    expect(host.days.map((d) => d.date)).toEqual(['2026-12-14']);
    expect(host.dates).toEqual([]);
    await activate('2026-12-16');
    expect(host.days.map((d) => d.date)).toEqual(['2026-12-14', '2026-12-16']);
    expect(host.dates).toEqual(['2026-12-16']);
  });

  it('CA-6 : choisir un jour voisin affiche son mois, le focus suit', async () => {
    const host = await setup();
    host.clear();
    await click(day('2026-11-30'));
    expect(host.dates).toEqual(['2026-11-30']);
    expect(host.days.length).toBe(1);
    expect(announced()).toMatch(/novembre 2026/i);
    expect(cells()[0].dataset['date']).toBe('2026-10-26');
    await focused(() => day('2026-11-30'));
  });

  it.each([
    ['next', '2027-01-31', '2027-02-28', /février 2027/i],
    ['previous', '2027-03-31', '2027-02-28', /février 2027/i],
    ['next', '2026-12-14', '2027-01-14', /janvier 2027/i],
  ] as const)('CA-7 : %s depuis %s mène à %s, titre changé, un dateChange, un rangeChange, pas de daySelect', async (button, from, to, title) => {
    const host = await setup((h) => h.date.set(from));
    host.clear();
    await click(nav()[button]);
    expect(host.dates).toEqual([to]);
    expect(host.ranges.length).toBe(1);
    expect(host.days).toEqual([]);
    expect(announced()).toMatch(title);
    expect(day(to).closest('[role=gridcell]')!.getAttribute('aria-selected')).toBe('true');
  });

  it('CA-7 : « Aujourd\'hui » mène à aujourd\'hui', async () => {
    const host = await setup((h) => h.date.set('2027-05-20'));
    host.clear();
    expect(nav().today.textContent).toMatch(/aujourd.hui/i);
    await click(nav().today);
    expect(host.dates).toEqual(['2026-12-14']);
    expect(announced()).toMatch(/décembre 2026/i);
    expect(host.days).toEqual([]);
  });

  it('CA-8 : un rangeChange à l\'affichage sans données, aucun pour events ou loading, un par changement de mois', async () => {
    const host = await setup((h) => h.events.set(undefined));
    expect(host.ranges.length).toBe(1);
    const covers = () => {
      const range = host.ranges.at(-1)!;
      expect(range.from <= cells()[0].dataset['date']!).toBe(true);
      expect(range.to >= cells().at(-1)!.dataset['date']!).toBe(true);
    };
    covers();
    host.clear();
    host.loading.set(true);
    await settle();
    host.loading.set(false);
    host.events.set([ev('x', '2026-12-16')]);
    await settle();
    host.events.set([]);
    host.date.set('2026-12-20');
    await settle();
    expect(host.ranges).toEqual([]);
    host.date.set('2027-03-05');
    await settle();
    expect(host.ranges.length).toBe(1);
    expect(host.dates).toEqual([]);
    covers();
  });

  it('CA-8 : sans entrée date, le calendrier s\'ouvre sur aujourd\'hui', async () => {
    await mount(BareHostComponent);
    expect(day('2026-12-14').closest('[role=gridcell]')!.getAttribute('aria-selected')).toBe('true');
    expect(day('2026-12-14').tabIndex).toBe(0);
  });

  // Départ : mercredi 16 décembre 2026.
  it.each([
    ['ArrowLeft', false, '2026-12-15'],
    ['ArrowRight', false, '2026-12-17'],
    ['ArrowUp', false, '2026-12-09'],
    ['ArrowDown', false, '2026-12-23'],
    ['Home', false, '2026-12-14'],
    ['End', false, '2026-12-20'],
    ['PageUp', false, '2026-11-16'],
    ['PageDown', false, '2027-01-16'],
    ['PageUp', true, '2025-12-16'],
    ['PageDown', true, '2027-12-16'],
  ] as const)('CA-9 : %s (Maj : %s) choisit %s, un dateChange, sans daySelect, le focus suit', async (key, shiftKey, expected) => {
    const host = await setup((h) => h.date.set('2026-12-16'));
    host.clear();
    day('2026-12-16').focus();
    await press(key, { shiftKey });
    expect(host.dates).toEqual([expected]);
    expect(host.days).toEqual([]);
    await focused(() => day(expected));
  });

  it('CA-9 : sur un jour, Alt, Ctrl et Cmd restent au navigateur', async () => {
    const host = await setup();
    host.clear();
    day('2026-12-14').focus();
    for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) {
      const event = await press('ArrowLeft', { [modifier]: true });
      expect(event.defaultPrevented).toBe(false);
    }
    expect(host.dates).toEqual([]);
  });

  it('CA-9 : seuls le jour choisi, ses événements (barre commencée plus tôt comprise) et son « + n » sont dans la tabulation', async () => {
    await setup((h) => {
      h.date.set('2026-12-16');
      h.events.set([...BUSY, ev('autre', '2026-12-22')]);
    });
    const tabbable = all<HTMLButtonElement>('button', grid()).filter((b) => b.tabIndex >= 0);
    expect(tabbable).toEqual([day('2026-12-16'), ...events('2026-12-16'), more('2026-12-16')!]);
    for (const b of events('2026-12-16')) expect(b.closest('[aria-hidden="true"]')).toBeNull();
  });

  it('CA-10 : rôle grille, nom du calendrier, noms des jours, événements et « + n », aujourd\'hui marqué, titre annoncé', async () => {
    const host = await setup((h) => {
      h.date.set('2026-12-16');
      h.events.set([
        ...BUSY,
        ev('d', '2026-12-22T09:00', '2026-12-22T11:30', { title: 'Atelier', description: 'Salle bleue' }),
        ev('m', '2026-12-24', '2026-12-26', { title: 'Réunion' }),
      ]);
    });
    expect(grid()).not.toBeNull();
    expect(all('[aria-label="Calendrier"]').length).toBeGreaterThan(0);
    expect(name(day('2026-12-16'))).toMatch(/16 décembre 2026/i);
    expect(counts('2026-12-16')).toContain(5);
    expect(counts('2026-12-22')).toContain(1);
    // Le texte visible (heure de début, titre), puis la description, puis la date et l'heure de fin.
    expect(name(bar('2026-12-22', 'd'))).toMatch(/^0?9\s?[:h](?:\s?00)?\W*Atelier.*Salle bleue.*22 décembre.*11\s?[:h]\s?30/s);
    for (const d of ['2026-12-24', '2026-12-25', '2026-12-26']) {
      expect(name(bar(d, 'm'))).toBe(name(bar('2026-12-24', 'm')));
      expect(name(bar(d, 'm'))).toMatch(/^Réunion.*24.*26/s);
    }
    expect(name(more('2026-12-16')!)).toMatch(/16 décembre/i);
    expect(name(more('2026-12-16')!).replace(FULL_DATE, ' ').replace(/16 décembre/i, ' ')).toMatch(/\b2\b/);
    expect(all('[aria-current="date"]')).toEqual([day('2026-12-14')]);
    expect(all('[aria-selected="true"]')).toEqual([cell('2026-12-16')]);
    expect(announced()).toMatch(/décembre 2026/i);
    host.date.set('2027-01-05');
    await settle();
    expect(announced()).toMatch(/janvier 2027/i);
  });

  it.each(['undefined', 'loading'])('CA-11 : %s montre un squelette à la place des événements, garde la grille et le focus, sans nombre dans le nom du jour', async (state) => {
    const host = await setup((h) => h.events.set(BUSY));
    day('2026-12-14').focus();
    const button = day('2026-12-14');
    if (state === 'undefined') host.events.set(undefined);
    else host.loading.set(true);
    await settle();
    expect(cells().length).toBe(35);
    expect(all('button.lc-event-calendar__event, button.lc-event-calendar__more')).toEqual([]);
    expect(all('lc-skeleton, .lc-skeleton', grid()).length).toBeGreaterThan(0);
    expect(document.activeElement).toBe(button);
    expect(counts('2026-12-16')).toEqual([]);
  });

  it.each([null, []])('CA-11 : %j laisse la grille navigable, sans squelette', async (value) => {
    const host = await setup((h) => h.events.set(value));
    expect(cells().length).toBe(35);
    expect(all('lc-skeleton, .lc-skeleton')).toEqual([]);
    day('2026-12-14').focus();
    await press('ArrowRight');
    expect(host.dates).toEqual(['2026-12-15']);
  });

  it('CA-11 : stale garde les événements et pose aria-busy', async () => {
    const host = await setup((h) => h.events.set(BUSY));
    const busy = () => all('[aria-busy="true"]').length + Number(root.firstElementChild?.getAttribute('aria-busy') === 'true');
    expect(busy()).toBe(0);
    host.stale.set(true);
    await settle();
    expect(busy()).toBeGreaterThan(0);
    expect(events('2026-12-16').length).toBe(3);
  });

  const spread = (n: number) => Array.from({ length: n }, (_, i) => ev(`e${i}`, new Date(Date.UTC(2026, 0, 1 + (i % 365))).toISOString().slice(0, 10)));
  it.each([
    ['500 dans l\'année', spread(500)],
    ['5 000 dans l\'année', spread(5000)],
    ['500 le même jour', Array.from({ length: 500 }, (_, i) => ev(`e${i}`, '2026-12-16'))],
  ])('CA-13 : %s, boutons d\'événement et « + n » bornés par cases × (maxPerDay + 1)', async (label, list) => {
    await setup((h) => h.events.set(list));
    expect(cells().length).toBe(35);
    expect(all('button.lc-event-calendar__event').length).toBeGreaterThan(0);
    expect(all('button.lc-event-calendar__event, button.lc-event-calendar__more').length).toBeLessThanOrEqual(35 * 4);
    if (label === '500 le même jour') expect(events('2026-12-16').length + moreCount('2026-12-16')).toBe(500);
  });

  it.each([
    ['end avant start', ev('ko', '2026-12-16', '2026-12-15')],
    ['fin horaire avant le début', ev('ko', '2026-12-16T10:00', '2026-12-16T09:00')],
    ['date impossible', ev('ko', '2026-11-31')],
    ['T24:00', ev('ko', '2026-12-16T24:00')],
    ['secondes', ev('ko', '2026-12-16T10:00:00')],
    ['Z', ev('ko', '2026-12-16T10:00Z')],
    ['décalage', ev('ko', '2026-12-16T10:00+01:00')],
    ['formes mêlées (jour puis heure)', ev('ko', '2026-12-16', '2026-12-16T10:00')],
    ['formes mêlées (heure puis jour)', ev('ko', '2026-12-16T10:00', '2026-12-17')],
    ['id en double', ev('ok', '2026-12-16', undefined, { title: 'Doublon' })],
  ])('CA-15 : %s est ignoré avec avertissement, les autres s\'affichent', async (_label, bad) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await setup((h) => h.events.set([ev('ok', '2026-12-16'), bad]));
    expect(all<HTMLElement>('button.lc-event-calendar__event').map((b) => b.dataset['eventId'])).toEqual(['ok']);
    expect(name(bar('2026-12-16', 'ok'))).toContain('Réunion ok');
    expect(counts('2026-12-16')).toContain(1);
    expect(warn).toHaveBeenCalled();
  });

  it('CA-15 : une fin à 00:00 n\'occupe pas le jour suivant ; fin égale au début : un instant', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await setup((h) => h.events.set([ev('nuit', '2026-12-16T22:00', '2026-12-17T00:00'), ev('instant', '2026-12-18T10:00', '2026-12-18T10:00')]));
    expect(ids('2026-12-16')).toEqual(['nuit']);
    expect(ids('2026-12-17')).toEqual([]);
    expect(ids('2026-12-18')).toEqual(['instant']);
    expect(warn).not.toHaveBeenCalled();
  });

  it.each(['2026-02-30', '14/12/2026'])('CA-15 : date invalide (%s) : mois d\'aujourd\'hui, avertissement, aucun dateChange', async (date) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const host = await setup((h) => h.date.set(date));
    expect(cells().length).toBe(35);
    expect(cells()[0].dataset['date']).toBe('2026-11-30');
    expect(host.dates).toEqual([]);
    expect(warn).toHaveBeenCalled();
  });

  it.each([
    ['previous', '1000-02-10', '1000-01-10'],
    ['next', '9999-11-15', '9999-12-15'],
  ] as const)('CA-15 : au bout des années 1000 à 9999, %s est désactivé et le focus passe au jour choisi', async (button, from, to) => {
    await setup((h) => h.date.set(from));
    expect(nav()[button].disabled).toBe(false);
    await click(nav()[button]);
    expect(nav()[button].disabled).toBe(true);
    await focused(() => day(to));
  });

  it.each([
    ['1000-01-15', '1000-01-01'],
    ['9999-12-15', '9999-12-31'],
  ])('CA-15 : %s, les cases hors plage sont vides et inactives', async (date, edge) => {
    await setup((h) => h.date.set(date));
    expect(cell(edge)).not.toBeNull();
    const boxes = all('[role=gridcell]');
    expect(boxes.length % 7).toBe(0);
    const outside = boxes.filter((c) => !(c.getAttribute('data-date') ?? '').startsWith(date.slice(0, 4)));
    expect(outside.length).toBeGreaterThan(0);
    for (const c of outside) {
      expect(c.textContent!.trim()).toBe('');
      expect(all<HTMLButtonElement>('button:not(:disabled)', c)).toEqual([]);
    }
  });

  it.each([0, -1, 2.5])('CA-15 : maxPerDay %s vaut 3, avec avertissement', async (max) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await setup((h) => {
      h.maxPerDay.set(max);
      h.events.set(BUSY);
    });
    expect(events('2026-12-16').length).toBe(3);
    expect(moreCount('2026-12-16')).toBe(2);
    expect(warn).toHaveBeenCalled();
  });

  it('CA-15 : l\'événement qui a le focus disparaît, le focus revient au jour d\'où on l\'avait atteint', async () => {
    const host = await setup((h) => {
      h.date.set('2026-12-16');
      h.events.set([ev('x', '2026-12-15', '2026-12-17')]);
    });
    day('2026-12-16').focus();
    bar('2026-12-16', 'x').focus();
    host.events.set([]);
    await settle();
    await focused(() => day('2026-12-16'));
  });

  it.each([
    ['au retour sur la page', async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('focus'));
    }],
    ['au changement de période', async () => {
      await click(nav().next);
      await click(nav().previous);
    }],
  ])('CA-15 : passé minuit, « aujourd\'hui » est relu %s', async (_label, act) => {
    await setup();
    expect(all('[aria-current="date"]')).toEqual([day('2026-12-14')]);
    vi.setSystemTime(new Date(2026, 11, 15, 0, 1));
    await act();
    await settle();
    expect(all('[aria-current="date"]')).toEqual([day('2026-12-15')]);
  });

  it('CA-17 : le contenu [lcCalendarActions] est dans l\'en-tête, hors de la grille, atteignable au clavier, après les boutons de navigation', async () => {
    await setup();
    const add = root.querySelector<HTMLButtonElement>('#add')!;
    expect(add.closest('lc-event-calendar')).not.toBeNull();
    expect(add.closest('[role=grid]')).toBeNull();
    expect(add.closest('[aria-hidden="true"], [inert]')).toBeNull();
    expect(add.tabIndex).toBe(0);
    expect(nav().next.compareDocumentPosition(add) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(add.compareDocumentPosition(grid()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('CA-17 : [header]="false" ne garde que la grille, et écrire date y change de mois', async () => {
    const host = await setup((h) => h.header.set(false));
    expect(all('button').filter((b) => !b.closest('[role=grid]'))).toEqual([]);
    expect(cells().length).toBe(35);
    host.date.set('2027-02-10');
    await settle();
    expect(cells()[0].dataset['date']).toBe('2027-02-01');
    expect(cells().length).toBe(28);
  });

  /** Ce qu'un bouton dit et montre, hors identité de l'événement. */
  const signature = (el: Element) => {
    const clone = el.cloneNode(true) as Element;
    for (const e of [clone, ...Array.from(clone.querySelectorAll('*'))]) for (const a of ['id', 'data-event-id', 'aria-describedby', 'tabindex']) e.removeAttribute(a);
    return clone.outerHTML.replace(/<!--[\s\S]*?-->/g, '');
  };

  it('CA-18 : currentId marque toutes les barres de l\'événement ouvert, à l\'œil et au lecteur d\'écran', async () => {
    const host = await setup((h) => h.events.set([ev('x', '2026-12-11', '2026-12-16'), ev('y', '2026-12-17')]));
    const marks = () => all('button.lc-event-calendar__event').map((b) => ({ id: b.dataset['eventId'], look: signature(b).replace(/ aria-[a-z]+="[^"]*"/g, ''), read: `${name(b)}|${b.getAttribute('aria-current')}` }));
    const before = marks();
    host.currentId.set('x');
    await settle();
    const after = marks();
    expect(after.length).toBe(before.length);
    after.forEach((mark, i) => {
      if (mark.id === 'x') {
        expect(mark.look).not.toBe(before[i].look);
        expect(mark.read).not.toBe(before[i].read);
      } else expect(mark).toEqual(before[i]);
    });
  });

  it.each([
    ['themeColor', { themeColor: 'success' }],
    ['appearance', { appearance: 'solid' }],
    ['marker', { marker: 'square' }],
    ['icon', { icon: 'check' }],
  ] as const)('CA-19 : %s se lit sur la barre ; par défaut primary, soft, circle, sans icône', async (_label, variant) => {
    const same = { title: 'Atelier' };
    await setup((h) =>
      h.events.set([
        ev('defaut', '2026-12-16', undefined, same),
        ev('explicite', '2026-12-17', undefined, { ...same, themeColor: 'primary', appearance: 'soft', marker: 'circle' }),
        ev('autre', '2026-12-18', undefined, { ...same, ...variant }),
      ]),
    );
    const look = (d: string, id: string) => signature(bar(d, id)).replace(/1[678] décembre 2026|(mercredi|jeudi|vendredi) /gi, '');
    expect(look('2026-12-17', 'explicite')).toBe(look('2026-12-16', 'defaut'));
    expect(look('2026-12-18', 'autre')).not.toBe(look('2026-12-16', 'defaut'));
    expect(bar('2026-12-16', 'defaut').querySelector('lc-icon')).toBeNull();
    if ('icon' in variant) expect(bar('2026-12-18', 'autre').querySelector('lc-icon')).not.toBeNull();
  });
  it.each([
    ['a', 'b', 'Abri'],
    ['b', 'a', 'Zoo'],
  ])('CA-9, CA-11 : le focus reste sur « %s » quand « %s », renommé, le fait changer de place', async (kept, renamed, title) => {
    const list = [ev('a', '2026-12-14', undefined, { title: 'Atelier' }), ev('b', '2026-12-14', undefined, { title: 'Bilan' })];
    const host = await setup((h) => h.events.set(list));
    day('2026-12-14').focus();
    bar('2026-12-14', kept).focus();
    const before = ids('2026-12-14');
    host.events.set(list.map((e) => (e.id === renamed ? { ...e, title } : { ...e })));
    await settle();
    expect(ids('2026-12-14')).toEqual([...before].reverse());
    await focused(() => bar('2026-12-14', kept));
  });

  it.each(['le jour', 'un événement'])('CA-9, CA-15 : focus sur %s, l\'application écrit date sur un autre mois : le focus va à ce jour', async (from) => {
    const host = await setup((h) => h.events.set([ev('x', '2026-12-14')]));
    day('2026-12-14').focus();
    if (from === 'un événement') bar('2026-12-14', 'x').focus();
    host.date.set('2027-02-10');
    await settle();
    await focused(() => day('2027-02-10'));
    expect(host.dates).toEqual([]);
  });

  it('CA-11, CA-15 : un focus parti ailleurs n\'est jamais repris', async () => {
    const host = await setup((h) => h.events.set([ev('x', '2026-12-14')]));
    day('2026-12-14').focus();
    bar('2026-12-14', 'x').focus();
    const add = root.querySelector<HTMLButtonElement>('#add')!;
    add.focus();
    for (const change of [() => host.events.set([]), () => host.loading.set(true), () => host.loading.set(false), () => host.date.set('2027-02-10')]) {
      change();
      await settle();
      expect(document.activeElement).toBe(add);
    }
  });

});
