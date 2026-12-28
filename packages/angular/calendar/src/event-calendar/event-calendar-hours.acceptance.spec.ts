// Tests d'acceptation de docs/specs/2026-12-calendrier-d-evenements.md, section 5.5 (CA-20 à CA-34, livraison 2 : semaine et jour), écrits d'après la spec seule.
// Ce qui se mesure (hauteurs, recouvrements, défilement, couleurs) est dans tools/qa/event-calendar-browser.mjs : jsdom ne mesure rien.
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

type View = 'month' | 'week' | 'day';

class HostState {
  readonly events = signal<readonly LcCalendarEvent[] | null | undefined>([]);
  readonly date = signal('2026-12-14');
  readonly view = signal<View>('week');
  readonly dayStart = signal(8);
  readonly dayEnd = signal(19);
  readonly loading = signal(false);
  readonly stale = signal(false);
  readonly maxPerDay = signal(3);
  readonly currentId = signal<string | null>(null);
  dates: string[] = [];
  views: View[] = [];
  ranges: LcCalendarRange[] = [];
  days: LcCalendarDaySelect[] = [];
  picks: LcCalendarEventSelect[] = [];
  onDate(date: string) {
    this.dates.push(date);
    this.date.set(date);
  }
  onView(view: View) {
    this.views.push(view);
    this.view.set(view);
  }
  clear() {
    this.dates = [];
    this.views = [];
    this.ranges = [];
    this.days = [];
    this.picks = [];
  }
}

const BINDINGS = `ariaLabel="Calendrier" [events]="events()" [date]="date()" (dateChange)="onDate($event)" [view]="view()" (viewChange)="onView($event)"
  [dayStart]="dayStart()" [dayEnd]="dayEnd()" [loading]="loading()" [stale]="stale()" [maxPerDay]="maxPerDay()" [currentId]="currentId()"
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

const ev = (id: string, start: string, end?: string, more: Partial<LcCalendarEvent> = {}): LcCalendarEvent => ({
  id,
  title: `Réunion ${id}`,
  start,
  ...(end !== undefined && { end }),
  ...more,
});

const WEEK = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'];
const MONTHS = 'janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre';
const FULL_DATE = new RegExp(`(?:(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\\s+)?\\d{1,2}(?:er)?\\s+(?:${MONTHS})\\s+\\d{4}`, 'gi');

describe('LcEventCalendar semaine et jour (acceptation)', () => {
  let fixture: ComponentFixture<unknown>;
  let root: HTMLElement;
  let ticking = false; // vrai : tous les minuteurs sont simulés (CA-24)

  beforeEach(() => {
    ticking = false;
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 14, 12));
  });
  afterEach(() => {
    fixture?.destroy();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const settle = async () => {
    if (!ticking) return void (await fixture.whenStable());
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(20);
    fixture.detectChanges();
  };
  async function mount<T extends HostState>(type: new () => T, prepare: (host: T) => void = () => {}): Promise<T> {
    const f = TestBed.createComponent(type);
    fixture = f as ComponentFixture<unknown>;
    root = f.nativeElement;
    prepare(f.componentInstance);
    await settle();
    return f.componentInstance;
  }
  const setup = (prepare: (host: HostComponent) => void = () => {}) => mount(HostComponent, prepare);

  const all = <E extends Element = HTMLElement>(selector: string, from: Element = root) => Array.from(from.querySelectorAll(selector)) as unknown as E[];
  const one = <E extends Element = HTMLElement>(selector: string) => root.querySelector(selector) as unknown as E;
  const scroller = () => one('.lc-event-calendar__hours');
  const heads = () => all<HTMLButtonElement>('button.lc-event-calendar__head[data-date]');
  const head = (date: string) => one<HTMLButtonElement>(`button.lc-event-calendar__head[data-date="${date}"]`);
  const column = (date: string) => one(`.lc-event-calendar__column[data-date="${date}"]`);
  const columns = () => all('.lc-event-calendar__column[data-date]').map((c) => c.dataset['date']);
  const band = (date: string) => one(`.lc-event-calendar__band[data-date="${date}"]`);
  const inside = (box: Element | null) => (box ? all<HTMLButtonElement>('button.lc-event-calendar__event', box) : []);
  const ids = (box: Element | null) => inside(box).map((b) => b.dataset['eventId']);
  const block = (date: string, id: string) => column(date).querySelector<HTMLButtonElement>(`[data-event-id="${id}"]`)!;
  const bar = (date: string, id: string) => band(date).querySelector<HTMLButtonElement>(`[data-event-id="${id}"]`)!;
  const more = (date: string) => band(date)?.querySelector<HTMLButtonElement>('button.lc-event-calendar__more') ?? null;
  const day = (date: string) => one<HTMLButtonElement>(`[role=gridcell][data-date="${date}"] button.lc-event-calendar__day`);
  const up = () => one<HTMLButtonElement>('.lc-event-calendar__up');
  const nowLines = () => all('.lc-event-calendar__now');
  const add = () => one<HTMLButtonElement>('#add');

  const name = (el: Element): string => {
    const ref = el.getAttribute('aria-labelledby');
    if (ref) return ref.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
    const label = el.getAttribute('aria-label');
    if (label) return label;
    const clone = el.cloneNode(true) as Element;
    clone.querySelectorAll('[aria-hidden="true"]').forEach((e) => e.remove());
    return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
  };
  const text = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  const flag = (el: Element, attr: string) => el.getAttribute(attr) !== null && el.getAttribute(attr) !== 'false';
  const marks = (el: Element) => [flag(el, 'data-continues-before'), flag(el, 'data-continues-after')];
  const announced = () => all('[aria-live], [role=status]').map((e) => e.textContent).join(' ');
  const headerButton = (pattern: RegExp) => all<HTMLButtonElement>('button').find((b) => !b.closest('.lc-event-calendar__hours, [role=grid]') && pattern.test(name(b)))!;
  const previous = () => headerButton(/précéd/i);
  const next = () => headerButton(/suivant/i);
  const today = () => headerButton(/aujourd.hui/i);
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
    const button = target instanceof HTMLButtonElement;
    if (button && go && key === 'Enter') target.click();
    const release = target.dispatchEvent(new KeyboardEvent('keyup', options));
    if (button && go && release && key === ' ') target.click();
    await settle();
    return down;
  };
  const focused = (el: () => Element) => vi.waitFor(() => expect(document.activeElement).toBe(el()));

  // ---------------------------------------------------------------- CA-20

  const RANGES: Record<View, (r: LcCalendarRange) => void> = {
    month: (r) => {
      expect(r.from <= '2026-11-30').toBe(true);
      expect(r.to >= '2027-01-03').toBe(true);
    },
    week: (r) => expect(r).toEqual({ from: '2026-12-14', to: '2026-12-20' }),
    day: (r) => expect(r).toEqual({ from: '2026-12-16', to: '2026-12-16' }),
  };

  it.each([
    ['month', 'week'],
    ['week', 'day'],
    ['day', 'month'],
    ['month', 'day'],
    ['day', 'week'],
    ['week', 'month'],
  ] as const)('CA-20 : %s vers %s écrit par l\'application : date gardée, un rangeChange, ni viewChange ni dateChange', async (from, to) => {
    const host = await setup((h) => {
      h.view.set(from);
      h.date.set('2026-12-16');
    });
    expect(host.ranges.length).toBe(1);
    RANGES[from](host.ranges[0]);
    host.clear();
    host.view.set(to);
    await settle();
    expect(host.ranges.length).toBe(1);
    RANGES[to](host.ranges[0]);
    expect([host.views, host.dates]).toEqual([[], []]);
    if (to === 'month') {
      expect(all('[role=gridcell][data-date]').length).toBe(35);
      expect(scroller()).toBeNull();
      expect(day('2026-12-16').closest('[role=gridcell]')!.getAttribute('aria-selected')).toBe('true');
    } else {
      expect(all('[role=gridcell]')).toEqual([]);
      expect(columns()).toEqual(to === 'week' ? WEEK : ['2026-12-16']);
      expect(heads().map((h) => h.dataset['date'])).toEqual(to === 'week' ? WEEK : []);
    }
  });

  it('CA-20 : à la semaine, rangeChange suit la semaine et elle seule ; au jour, chaque jour', async () => {
    const host = await setup((h) => h.events.set(undefined));
    host.clear();
    host.date.set('2026-12-20');
    await settle();
    host.events.set([ev('x', '2026-12-16')]);
    await settle();
    expect(host.ranges).toEqual([]);
    host.date.set('2026-12-21');
    await settle();
    expect(host.ranges).toEqual([{ from: '2026-12-21', to: '2026-12-27' }]);
    host.view.set('day');
    await settle();
    host.clear();
    host.date.set('2026-12-22');
    await settle();
    expect(host.ranges).toEqual([{ from: '2026-12-22', to: '2026-12-22' }]);
  });

  // ---------------------------------------------------------------- CA-21

  it('CA-21 : un événement à heure est dans la colonne de son jour, ceux des autres semaines ne sont pas là', async () => {
    await setup((h) =>
      h.events.set([
        ev('lun', '2026-12-14T09:00', '2026-12-14T10:00'),
        ev('dim', '2026-12-20T09:00', '2026-12-20T10:00'),
        ev('avant', '2026-12-13T09:00', '2026-12-13T10:00'),
        ev('apres', '2026-12-21T09:00', '2026-12-21T10:00'),
      ]),
    );
    expect(WEEK.map((d) => ids(column(d)))).toEqual([['lun'], [], [], [], [], [], ['dim']]);
    expect(all('button.lc-event-calendar__event').length).toBe(2);
    for (const d of WEEK) expect(ids(band(d))).toEqual([]);
  });

  it('CA-21 : de 22:00 à 02:00, deux blocs marqués, y compris à cheval sur le début de la semaine ; fin à 00:00, un seul', async () => {
    await setup((h) =>
      h.events.set([
        ev('nuit', '2026-12-15T22:00', '2026-12-16T02:00'),
        ev('veille', '2026-12-13T22:00', '2026-12-14T02:00'),
        ev('minuit', '2026-12-17T22:00', '2026-12-18T00:00'),
      ]),
    );
    expect(WEEK.map((d) => ids(column(d)))).toEqual([['veille'], ['nuit'], ['nuit'], ['minuit'], [], [], []]);
    expect(marks(block('2026-12-15', 'nuit'))).toEqual([false, true]);
    expect(marks(block('2026-12-16', 'nuit'))).toEqual([true, false]);
    expect(marks(block('2026-12-14', 'veille'))).toEqual([true, false]);
    expect(marks(block('2026-12-17', 'minuit'))).toEqual([false, false]);
  });

  it('CA-21 : un instant a un bloc ; sans heure ou de 24 heures et plus, dans la bande ; 23 h 59 reste en blocs', async () => {
    await setup((h) =>
      h.events.set([
        ev('instant', '2026-12-14T10:00'),
        ev('egal', '2026-12-15T10:00', '2026-12-15T10:00'),
        ev('jour', '2026-12-16'),
        ev('plein', '2026-12-17T10:00', '2026-12-18T10:00'),
        ev('presque', '2026-12-19T10:00', '2026-12-20T09:59'),
      ]),
    );
    expect(WEEK.map((d) => ids(column(d)))).toEqual([['instant'], ['egal'], [], [], [], ['presque'], ['presque']]);
    expect(WEEK.map((d) => ids(band(d)))).toEqual([[], [], ['jour'], ['plein'], ['plein'], [], []]);
    expect(marks(bar('2026-12-17', 'plein'))).toEqual([false, false]);
  });

  // ---------------------------------------------------------------- CA-23

  const BAND = [
    ev('h10', '2026-12-16T10:00', '2026-12-16T11:00'),
    ev('j3', '2026-12-16', undefined, { title: 'C' }),
    ev('j1', '2026-12-16', undefined, { title: 'A' }),
    ev('h9', '2026-12-16T09:00', '2026-12-16T10:00'),
    ev('j2', '2026-12-16', undefined, { title: 'B' }),
    ev('long', '2026-12-14', '2026-12-18'),
  ];

  it.each([
    ['week', 3],
    ['week', 2],
    ['day', 2],
  ] as const)('CA-23 : bande de la vue %s, %i rangées au plus, « + n » exact, daySelect une fois avec tout le jour dans l\'ordre du mois', async (view, max) => {
    const host = await setup((h) => {
      h.view.set(view);
      h.maxPerDay.set(max);
      h.events.set(BAND);
    });
    if (view === 'day') {
      host.date.set('2026-12-16');
      await settle();
    }
    expect(ids(band('2026-12-16'))).toEqual(['long', 'j1', 'j2', 'j3'].slice(0, max));
    expect(text(more('2026-12-16')!)).toMatch(new RegExp(`\\+\\s*${4 - max}$`));
    expect(ids(column('2026-12-16')).sort()).toEqual(['h10', 'h9']);
    if (view === 'week') for (const d of ['2026-12-14', '2026-12-15', '2026-12-17']) expect(more(d)).toBeNull();
    host.clear();
    await click(more('2026-12-16')!);
    expect(host.days.length).toBe(1);
    expect(host.days[0].date).toBe('2026-12-16');
    expect(host.days[0].events.map((e) => e.id)).toEqual(['long', 'j1', 'j2', 'j3', 'h9', 'h10']);
    expect(host.dates).toEqual(view === 'week' ? ['2026-12-16'] : []);
    expect([host.views, host.picks]).toEqual([[], []]);
  });

  // ---------------------------------------------------------------- CA-24

  const tick = async (h: number, m: number, s = 0, prepare: (host: HostComponent) => void = () => {}) => {
    ticking = true;
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(new Date(2026, 11, 14, h, m, s));
    return setup(prepare);
  };
  const pass = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms);
    await settle();
  };

  it.each(['week', 'day'] as const)('CA-24 : vue %s, l\'heure avance à la minute pleine, sans action, et reste cachée au lecteur d\'écran', async (view) => {
    await tick(12, 34, 30, (h) => h.view.set(view));
    expect(nowLines().length).toBeGreaterThan(0);
    for (const line of nowLines()) expect(line.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(text(scroller())).toMatch(/12\s?[:h]\s?34/);
    await pass(30_000);
    expect(text(scroller())).toMatch(/12\s?[:h]\s?35/);
    await pass(60_000);
    expect(text(scroller())).toMatch(/12\s?[:h]\s?36/);
  });

  it('CA-24 : à minuit, aujourd\'hui change', async () => {
    await tick(23, 59, 30);
    expect(all('[aria-current="date"]')).toEqual([head('2026-12-14')]);
    await pass(31_000);
    expect(all('[aria-current="date"]')).toEqual([head('2026-12-15')]);
  });

  it('CA-24 : au retour sur la page, l\'heure est relue', async () => {
    await tick(12, 0);
    vi.setSystemTime(new Date(2026, 11, 14, 15, 42));
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
    await settle();
    expect(text(scroller())).toMatch(/15\s?[:h]\s?42/);
  });

  it('CA-24 : absente si aujourd\'hui n\'est pas affiché ; aucun minuteur au mois, hors d\'aujourd\'hui ou après destruction', async () => {
    const host = await tick(12, 0, 0, (h) => h.view.set('month'));
    const change = async (apply: () => void) => {
      apply();
      await settle();
      await pass(5000); // laisse finir les minuteurs de rendu et de mouvement
    };
    await change(() => {});
    expect(vi.getTimerCount()).toBe(0);
    await change(() => host.view.set('week'));
    expect(nowLines().length).toBeGreaterThan(0);
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    await change(() => host.date.set('2026-12-21'));
    expect(nowLines()).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
    await change(() => host.view.set('day'));
    expect(vi.getTimerCount()).toBe(0);
    await change(() => host.date.set('2026-12-14'));
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    await change(() => host.view.set('month'));
    expect(nowLines()).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
    await change(() => host.view.set('week'));
    fixture.destroy();
    await vi.advanceTimersByTimeAsync(5000);
    expect(vi.getTimerCount()).toBe(0);
  });

  // ---------------------------------------------------------------- CA-26

  it('CA-26 : le défileur est une région focalisable, nommée par ariaLabel et la période', async () => {
    const host = await setup();
    expect(scroller().getAttribute('role')).toBe('region');
    expect(scroller().tabIndex).toBe(0);
    expect(name(scroller())).toMatch(/Calendrier.*14\s*[–-]\s*20\s+décembre\s+2026/i);
    host.view.set('day');
    await settle();
    expect(name(scroller())).toMatch(/Calendrier.*14 décembre 2026/i);
  });

  // Départ : mercredi 16 décembre 2026.
  it.each([
    ['ArrowLeft', '2026-12-15'],
    ['ArrowRight', '2026-12-17'],
    ['Home', '2026-12-14'],
    ['End', '2026-12-20'],
    ['PageUp', '2026-12-09'],
    ['PageDown', '2026-12-23'],
  ])('CA-26 : en-tête, %s choisit %s, un dateChange, le focus suit, ni daySelect ni viewChange', async (key, expected) => {
    const host = await setup((h) => h.date.set('2026-12-16'));
    host.clear();
    head('2026-12-16').focus();
    expect((await press(key)).defaultPrevented).toBe(true);
    expect(host.dates).toEqual([expected]);
    expect([host.days, host.views]).toEqual([[], []]);
    await focused(() => head(expected));
  });

  it.each([
    ['ArrowLeft', '2026-12-14', '2026-12-13', '2026-12-07'],
    ['ArrowRight', '2026-12-20', '2026-12-21', '2026-12-21'],
  ])('CA-26 : en-tête, %s au bord de la semaine (%s) passe à %s en changeant de semaine', async (key, from, to, monday) => {
    const host = await setup((h) => h.date.set(from));
    host.clear();
    head(from).focus();
    await press(key);
    expect(host.dates).toEqual([to]);
    expect(host.ranges.map((r) => r.from)).toEqual([monday]);
    await focused(() => head(to));
  });

  it.each([
    ['ArrowLeft', '2026-12-13'],
    ['ArrowRight', '2026-12-15'],
  ])('CA-26 : vue jour, %s sur le défileur mène à %s, et seulement quand le focus est sur lui', async (key, expected) => {
    const host = await setup((h) => {
      h.view.set('day');
      h.events.set([ev('x', '2026-12-14T09:00', '2026-12-14T10:00'), ev('j', '2026-12-14')]);
    });
    host.clear();
    for (const inner of [block('2026-12-14', 'x'), bar('2026-12-14', 'j'), add()]) {
      inner.focus();
      await press(key);
    }
    expect(host.dates).toEqual([]);
    scroller().focus();
    for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) expect((await press(key, { [modifier]: true })).defaultPrevented).toBe(false);
    expect(host.dates).toEqual([]);
    await press(key);
    expect(host.dates).toEqual([expected]);
    expect(document.activeElement).toBe(scroller());
  });

  it('CA-26 : flèches et Page restent au navigateur sur le défileur (vue jour : haut, bas, Page ; semaine : toutes)', async () => {
    const host = await setup();
    host.clear();
    for (const [view, keys] of [
      ['week', ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown']],
      ['day', ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown']],
    ] as const) {
      host.view.set(view);
      await settle();
      scroller().focus();
      for (const key of keys) expect((await press(key)).defaultPrevented).toBe(false);
    }
    expect(host.dates).toEqual([]);
  });

  it('CA-26 : dans la tabulation, le défileur, l\'en-tête choisi, ses barres et son « + n », puis ses blocs dans l\'ordre du temps', async () => {
    await setup((h) => {
      h.date.set('2026-12-16');
      h.maxPerDay.set(2);
      h.events.set([...BAND, ev('autre', '2026-12-17T09:00'), ev('tot', '2026-12-16T07:00')]);
    });
    const tabbable = all('button, [tabindex]', scroller().parentElement!).filter((e) => e.tabIndex >= 0 && (e === scroller() || scroller().contains(e)));
    expect(tabbable).toEqual([
      scroller(),
      head('2026-12-16'),
      bar('2026-12-16', 'long'),
      bar('2026-12-16', 'j1'),
      more('2026-12-16'),
      block('2026-12-16', 'tot'),
      block('2026-12-16', 'h9'),
      block('2026-12-16', 'h10'),
    ]);
  });

  it('CA-26 : noms de l\'en-tête, de la colonne et du bloc ; libellés d\'heures cachés au lecteur d\'écran', async () => {
    await setup((h) => {
      h.date.set('2026-12-16');
      h.events.set([
        ev('d', '2026-12-16T09:00', '2026-12-16T10:30', { title: 'Atelier', description: 'Salle bleue' }),
        ev('e', '2026-12-16T11:00', '2026-12-16T12:00'),
        ev('j', '2026-12-16'),
        ev('c', '2026-12-17T09:00', '2026-12-17T09:15', { title: 'Atelier', description: 'Salle bleue' }),
      ]);
    });
    const chosen = name(head('2026-12-16'));
    expect(chosen).toMatch(/^mer\.?\s*16/i);
    expect(chosen).toMatch(/16 décembre 2026/i);
    expect(chosen.replace(FULL_DATE, ' ').replace(/^mer\.?\s*16/i, ' ')).toMatch(/\b3\b/);
    expect(chosen).toMatch(/choisi/i);
    expect(name(head('2026-12-15'))).not.toMatch(/choisi/i);
    expect(all('[aria-current="date"]')).toEqual([head('2026-12-14')]);
    expect(column('2026-12-16').getAttribute('role')).toBe('group');
    expect(name(column('2026-12-16'))).toMatch(/16 décembre/i);
    // Le nom commence par ce qui est écrit sur le bloc, dans son ordre, puis le reste et la date.
    expect(name(block('2026-12-16', 'd'))).toMatch(/^Atelier\W*0?9\s?[:h](?:\s?00)?\W*10\s?[:h]\s?30\W*Salle bleue.*16 décembre/is);
    expect(name(block('2026-12-17', 'c'))).toMatch(/^Atelier\W*Salle bleue\W*0?9\s?[:h](?:\s?00)?.*0?9\s?[:h]\s?15.*17 décembre/is);
    const labels = document.createTreeWalker(scroller(), NodeFilter.SHOW_TEXT);
    let hidden = 0;
    for (let node = labels.nextNode(); node; node = labels.nextNode()) {
      if (!/^\s*(15|18)(\s?[:h]\s?(00)?)\s*$/.test(node.textContent!)) continue;
      expect(node.parentElement!.closest('[aria-hidden="true"]')).not.toBeNull();
      hidden += 1;
    }
    expect(hidden).toBeGreaterThan(0);
  });

  it.each(['clic', 'Enter', ' '])('CA-26 : un bloc activé (%s) émet eventSelect une fois, sans rien d\'autre', async (how) => {
    const event = ev('x', '2026-12-16T09:00', '2026-12-16T10:00');
    const host = await setup((h) => h.events.set([event]));
    host.clear();
    const button = block('2026-12-16', 'x');
    if (how === 'clic') await click(button);
    else {
      button.focus();
      await press(how);
    }
    expect(host.picks.map((p) => p.event)).toEqual([event]);
    expect(root.contains(host.picks[0].origin)).toBe(true);
    expect([host.days, host.dates, host.views]).toEqual([[], [], []]);
  });

  // ---------------------------------------------------------------- CA-27

  it.each([
    ['week', '2026-12-16', /14\s*[–-]\s*20\s+décembre\s+2026/],
    ['week', '2026-12-02', /30\s+novembre\s*[–-]\s*6\s+décembre\s+2026/],
    ['week', '2026-12-31', /28\s+décembre\s+2026\s*[–-]\s*3\s+janvier\s+2027/],
    ['day', '2026-12-14', /Lundi\s+14\s+décembre\s+2026/],
  ] as const)('CA-27 : titre de la vue %s au %s', async (view, date, title) => {
    await setup((h) => {
      h.view.set(view);
      h.date.set(date);
    });
    expect(announced()).toMatch(title);
  });

  it.each([
    ['week', /semaine/i, '2026-12-09', '2026-12-23'],
    ['day', /jour/i, '2026-12-15', '2026-12-17'],
  ] as const)('CA-27 : vue %s, précédent et suivant le disent et avancent d\'autant ; « Aujourd\'hui » y revient', async (view, unit, before, after) => {
    const host = await setup((h) => {
      h.view.set(view);
      h.date.set('2026-12-16');
    });
    expect(name(previous())).toMatch(unit);
    expect(name(next())).toMatch(unit);
    host.clear();
    await click(next());
    expect(host.dates).toEqual([after]);
    expect(host.ranges.length).toBe(1);
    host.date.set('2026-12-16');
    await settle();
    host.clear();
    await click(previous());
    expect(host.dates).toEqual([before]);
    expect(host.ranges.length).toBe(1);
    host.clear();
    await click(today());
    expect(host.dates).toEqual(['2026-12-14']);
    expect([host.days, host.views]).toEqual([[], []]);
  });

  it('CA-27, CA-20 : le bouton de niveau dit le niveau au-dessus et y remonte : jour, semaine, mois (absent au mois)', async () => {
    const host = await setup((h) => {
      h.view.set('day');
      h.date.set('2026-12-16');
    });
    host.clear();
    expect(text(up())).not.toBe('');
    await click(up());
    expect(host.views).toEqual(['week']);
    expect(text(up())).toMatch(/décembre 2026/i);
    expect(up().compareDocumentPosition(scroller()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await click(up());
    expect(host.views).toEqual(['week', 'month']);
    expect(up()).toBeNull();
    expect(host.dates).toEqual([]);
    expect(host.days).toEqual([]);
    expect(day('2026-12-16')).not.toBeNull();
  });

  it.each(['clic', 'Enter', ' '])('CA-27, CA-20 : l\'en-tête d\'un jour activé (%s) choisit ce jour et ouvre la vue jour, sans daySelect', async (how) => {
    const host = await setup();
    host.clear();
    if (how === 'clic') await click(head('2026-12-17'));
    else {
      head('2026-12-17').focus();
      await press(how);
    }
    expect(host.views).toEqual(['day']);
    expect(host.dates).toEqual(['2026-12-17']);
    expect(host.days).toEqual([]);
    expect(columns()).toEqual(['2026-12-17']);
    expect(announced()).toMatch(/Jeudi 17 décembre 2026/);
    await focused(scroller);
  });

  // ---------------------------------------------------------------- CA-29

  it('CA-29 : le gabarit reçoit place « block » dans la grille et « bar » dans la bande, avec les marques de continuité', async () => {
    await mount(TemplateHostComponent, (h) => h.events.set([ev('n', '2026-12-15T22:00', '2026-12-16T02:00'), ev('j', '2026-12-17')]));
    const custom = (el: Element) => el.querySelector('.custom')?.textContent?.trim();
    expect(custom(block('2026-12-15', 'n'))).toBe('n|block|false|true');
    expect(custom(block('2026-12-16', 'n'))).toBe('n|block|true|false');
    expect(custom(bar('2026-12-17', 'j'))).toBe('j|bar|false|false');
  });

  it('CA-29 : contenu par défaut d\'un bloc : court, le titre seul ; une heure, sans heures ; plus long, heures et description', async () => {
    const same = { title: 'Atelier', description: 'Salle bleue' };
    await setup((h) =>
      h.events.set([
        ev('court', '2026-12-14T09:00', '2026-12-14T09:15', same),
        ev('heure', '2026-12-15T09:00', '2026-12-15T10:00', same),
        ev('long', '2026-12-16T09:00', '2026-12-16T10:30', same),
      ]),
    );
    expect(text(block('2026-12-14', 'court'))).toBe('Atelier');
    expect(text(block('2026-12-15', 'heure'))).toMatch(/^Atelier\s*Salle bleue$/);
    expect(text(block('2026-12-16', 'long'))).toMatch(/^Atelier.*0?9\s?[:h](?:\s?00)?.*10\s?[:h]\s?30.*Salle bleue$/);
  });

  /** Ce qu'un bouton dit et montre, hors identité de l'événement. */
  const signature = (el: Element) => {
    const clone = el.cloneNode(true) as Element;
    for (const e of [clone, ...Array.from(clone.querySelectorAll('*'))]) for (const a of ['id', 'data-event-id', 'aria-describedby', 'tabindex', 'style']) e.removeAttribute(a);
    return clone.outerHTML.replace(/<!--[\s\S]*?-->/g, '');
  };

  it('CA-29 : currentId marque les deux blocs de l\'événement ouvert, à l\'œil et pour le lecteur d\'écran, et eux seuls', async () => {
    const host = await setup((h) => h.events.set([ev('x', '2026-12-15T22:00', '2026-12-16T02:00'), ev('y', '2026-12-17T09:00')]));
    const read = () =>
      all('button.lc-event-calendar__event').map((b) => ({ id: b.dataset['eventId'], look: signature(b).replace(/ aria-[a-z]+="[^"]*"/g, ''), said: `${name(b)}|${b.getAttribute('aria-current')}` }));
    const before = read();
    host.currentId.set('x');
    await settle();
    const after = read();
    expect(after.length).toBe(3);
    after.forEach((mark, i) => {
      if (mark.id !== 'x') return expect(mark).toEqual(before[i]);
      expect(mark.look).not.toBe(before[i].look);
      expect(mark.said).not.toBe(before[i].said);
    });
  });

  it.each([
    ['themeColor', { themeColor: 'success' }],
    ['appearance', { appearance: 'solid' }],
    ['marker', { marker: 'square' }],
    ['icon', { icon: 'check' }],
  ] as const)('CA-29 : %s se lit sur le bloc ; par défaut primary, soft, circle, sans icône', async (_label, variant) => {
    const same = { title: 'Atelier' };
    await setup((h) =>
      h.events.set([
        ev('defaut', '2026-12-16T09:00', undefined, same),
        ev('explicite', '2026-12-17T09:00', undefined, { ...same, themeColor: 'primary', appearance: 'soft', marker: 'circle' }),
        ev('autre', '2026-12-18T09:00', undefined, { ...same, ...variant }),
      ]),
    );
    const look = (d: string, id: string) => signature(block(d, id)).replace(/1[678] décembre 2026|(mercredi|jeudi|vendredi) /gi, '');
    expect(look('2026-12-17', 'explicite')).toBe(look('2026-12-16', 'defaut'));
    expect(look('2026-12-18', 'autre')).not.toBe(look('2026-12-16', 'defaut'));
    if ('icon' in variant) expect(block('2026-12-18', 'autre').querySelector('lc-icon')).not.toBeNull();
  });

  it.each(['undefined', 'loading'])('CA-29 : %s montre un squelette à la place des événements, garde la grille et le focus, aria-busy, sans nombre', async (state) => {
    const host = await setup((h) => h.events.set(BAND));
    scroller().focus();
    const kept = scroller();
    if (state === 'undefined') host.events.set(undefined);
    else host.loading.set(true);
    await settle();
    expect(columns()).toEqual(WEEK);
    expect(all('button.lc-event-calendar__event, button.lc-event-calendar__more')).toEqual([]);
    expect(all('lc-skeleton, .lc-skeleton', scroller()).length).toBeGreaterThan(0);
    expect(scroller().getAttribute('aria-busy')).toBe('true');
    expect(document.activeElement).toBe(kept);
    expect(name(head('2026-12-16')).replace(FULL_DATE, ' ').replace(/mer\.?\s*16/i, ' ')).not.toMatch(/\d/);
  });

  it('CA-29 : [] sans squelette ni occupation ; stale garde les événements et pose aria-busy sur le défileur', async () => {
    const host = await setup();
    expect(all('lc-skeleton, .lc-skeleton')).toEqual([]);
    expect(scroller().getAttribute('aria-busy')).not.toBe('true');
    host.events.set(BAND);
    host.stale.set(true);
    await settle();
    expect(scroller().getAttribute('aria-busy')).toBe('true');
    expect(ids(column('2026-12-16')).sort()).toEqual(['h10', 'h9']);
  });

  // ---------------------------------------------------------------- CA-30

  it.each([
    ['dayStart non entier', 8.5, 19],
    ['dayEnd non entier', 8, 18.5],
    ['dayStart négatif', -1, 19],
    ['dayEnd au-delà de 24', 8, 25],
    ['égaux', 10, 10],
    ['inversés', 19, 8],
  ])('CA-30 : %s (%s, %s) : avertissement, la grille s\'affiche', async (_label, start, end) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await setup((h) => {
      h.dayStart.set(start);
      h.dayEnd.set(end);
      h.events.set(BAND);
    });
    expect(warn).toHaveBeenCalled();
    expect(columns()).toEqual(WEEK);
    expect(ids(column('2026-12-16')).sort()).toEqual(['h10', 'h9']);
  });

  it.each([
    [0, 24],
    [23, 24],
    [0, 1],
  ])('CA-30 : %i et %i sont acceptés sans avertissement', async (start, end) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await setup((h) => {
      h.dayStart.set(start);
      h.dayEnd.set(end);
    });
    expect(columns()).toEqual(WEEK);
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([
    ['1000-01-01', previous, next, '1000-01-01'],
    ['9999-12-31', next, previous, '9999-12-31'],
  ] as const)('CA-30 : semaine du %s : le bouton vers l\'extérieur est désactivé, les jours hors plage vides et inactifs', async (date, outward, inward, edge) => {
    await setup((h) => h.date.set(date));
    expect(outward().disabled).toBe(true);
    expect(inward().disabled).toBe(false);
    expect(head(edge).disabled).toBe(false);
    const year = date.slice(0, 4);
    expect(heads().filter((h) => !h.disabled && !h.dataset['date']!.startsWith(year))).toEqual([]);
    expect(columns().filter((d) => d!.startsWith(year)).length).toBeGreaterThan(0);
    for (const c of all('.lc-event-calendar__column')) if (!(c.getAttribute('data-date') ?? '').startsWith(year)) expect(all('button', c)).toEqual([]);
  });

  it.each([
    ['week', '1000-01-08', () => head('1000-01-01')],
    ['day', '1000-01-02', () => scroller()],
  ] as const)('CA-30, CA-32 : vue %s, précédent désactivé au bout rend le focus au jour choisi', async (view, date, target) => {
    await setup((h) => {
      h.view.set(view);
      h.date.set(date);
    });
    await click(previous());
    expect(previous().disabled).toBe(true);
    await focused(target);
  });

  // ---------------------------------------------------------------- CA-31

  it('CA-31 : 5 000 événements dans l\'année, seuls ceux de la période sont rendus', async () => {
    const list = Array.from({ length: 5000 }, (_, i) => {
      const date = new Date(Date.UTC(2026, 0, 1 + (i % 365))).toISOString().slice(0, 10);
      return i % 2 ? ev(`e${i}`, `${date}T09:00`, `${date}T10:00`) : ev(`e${i}`, date);
    });
    const host = await setup((h) => h.events.set(list));
    const expected = (dates: string[]) => list.filter((e) => e.start.includes('T') && dates.includes(e.start.slice(0, 10))).map((e) => e.id).sort();
    const blocks = () => all('.lc-event-calendar__column button.lc-event-calendar__event').map((b) => b.dataset['eventId']!).sort();
    expect(blocks()).toEqual(expected(WEEK));
    expect(all('.lc-event-calendar__band button').length).toBeGreaterThan(0);
    expect(all('.lc-event-calendar__band button').length).toBeLessThanOrEqual(7 * 4);
    host.view.set('day');
    await settle();
    expect(blocks()).toEqual(expected(['2026-12-14']));
    expect(all('.lc-event-calendar__band button').length).toBeLessThanOrEqual(4);
  });

  // ---------------------------------------------------------------- CA-32

  const EVENTS = [ev('x', '2026-12-16T09:00', '2026-12-16T10:00'), ev('j', '2026-12-16')];
  const at16 = async (view: View) => {
    const host = await setup((h) => {
      h.view.set(view);
      h.date.set('2026-12-16');
      h.events.set(EVENTS);
    });
    return host;
  };

  it('CA-32 : l\'affichage ne prend pas le focus', async () => {
    await at16('week');
    expect(document.activeElement).toBe(document.body);
  });

  it.each([
    ['semaine, en-tête', 'week', () => head('2026-12-16'), 'day', () => scroller()],
    ['semaine, en-tête', 'week', () => head('2026-12-16'), 'month', () => day('2026-12-16')],
    ['semaine, bloc', 'week', () => block('2026-12-16', 'x'), 'month', () => day('2026-12-16')],
    ['jour, défileur', 'day', () => scroller(), 'month', () => day('2026-12-16')],
    ['mois, jour', 'month', () => day('2026-12-16'), 'week', () => head('2026-12-16')],
    ['mois, jour', 'month', () => day('2026-12-16'), 'day', () => scroller()],
  ] as const)('CA-32 : focus sur %s (%s), la vue passe à %4$s : il va où la spec le dit', async (_label, from, origin, to, target) => {
    const host = await at16(from);
    origin().focus();
    expect(document.activeElement).toBe(origin());
    host.view.set(to);
    await settle();
    await focused(target);
  });

  it.each([
    ['week', 'bloc', () => block('2026-12-16', 'x'), () => head('2026-12-16')],
    ['week', 'barre', () => bar('2026-12-16', 'j'), () => head('2026-12-16')],
    ['day', 'bloc', () => block('2026-12-16', 'x'), () => scroller()],
    ['day', 'barre', () => bar('2026-12-16', 'j'), () => scroller()],
  ] as const)('CA-32 : vue %s, l\'événement focalisé (%s) disparaît', async (view, _kind, origin, target) => {
    const host = await at16(view);
    origin().focus();
    host.events.set([]);
    await settle();
    await focused(target);
  });

  it.each(['week', 'day'] as const)('CA-32 : vue %s, un focus parti ailleurs n\'est jamais repris', async (view) => {
    const host = await at16(view);
    block('2026-12-16', 'x').focus();
    add().focus();
    for (const change of [
      () => host.events.set([]),
      () => host.loading.set(true),
      () => host.loading.set(false),
      () => host.date.set('2027-02-10'),
      () => host.view.set('month'),
      () => host.view.set(view),
    ]) {
      change();
      await settle();
      expect(document.activeElement).toBe(add());
    }
  });

  it('CA-32 : au jour, Entrée sur le bouton de niveau monte à la semaine et le focus y reste ; une seconde Entrée monte au mois', async () => {
    const host = await at16('day');
    host.clear();
    up().focus();
    await press('Enter');
    expect(host.views).toEqual(['week']);
    await focused(up);
    await press('Enter');
    expect(host.views).toEqual(['week', 'month']);
    await focused(() => day('2026-12-16'));
  });

  // ---------------------------------------------------------------- CA-34

  it('CA-34 : après un aller-retour par la semaine et le jour, le mois se retrouve à l\'identique (les autres critères de L1 : event-calendar.acceptance.spec.ts)', async () => {
    const host = await at16('month');
    const month = () => all('[role=gridcell][data-date]').map((c) => [c.dataset['date'], c.getAttribute('aria-selected'), ids(c), name(c.querySelector('button.lc-event-calendar__day')!)]);
    const before = month();
    for (const view of ['week', 'day', 'month'] as const) {
      host.view.set(view);
      await settle();
    }
    expect(month()).toEqual(before);
  });
});
