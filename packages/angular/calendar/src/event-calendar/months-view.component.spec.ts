import { TestBed } from '@angular/core/testing';
import { LcEventCalendarComponent } from './event-calendar.component';

// Sans mise en page (jsdom), seul le mois de `date` est dessiné ; le défilement se prouve au navigateur.
describe('LcEventCalendarComponent, mois qui se suivent', () => {
  async function mount(inputs: Record<string, unknown>, width = 390) {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width);
    const fixture = TestBed.createComponent(LcEventCalendarComponent);
    const shown: string[] = [];
    fixture.componentInstance.shownMonthChange.subscribe((month) => shown.push(month));
    const values = {
      ariaLabel: 'Calendrier',
      date: '2026-12-31',
      events: [
        { id: 'a', title: 'Atelier', start: '2026-12-30', end: '2027-01-02' },
        ...['b', 'c', 'd', 'e'].map((id) => ({ id, title: id, start: '2026-12-16' })),
      ],
      ...inputs,
    };
    for (const [name, value] of Object.entries(values)) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
    return { fixture, root: fixture.nativeElement as HTMLElement, shown };
  }

  afterEach(() => vi.restoreAllMocks());

  it('sans `continuous`, ou sur un calendrier large, garde la vue d’un seul mois', async () => {
    for (const [continuous, width] of [[false, 390], [true, 900]] as const) {
      const { root } = await mount({ continuous }, width);
      expect(root.querySelector('lc-calendar-months')).toBeNull();
      expect(root.querySelector('[data-date="2027-01-01"]')).not.toBeNull();
      vi.restoreAllMocks();
    }
  });

  it('étroit : une grille nommée par mois, sans jours voisins, un seul jour tabulable et aucune marque focalisable', async () => {
    const { root, shown } = await mount({ continuous: true });
    const grid = root.querySelector('[role=grid][data-month="2026-12"]')!;
    expect(grid.getAttribute('aria-label')).toBe('Décembre');
    expect(root.querySelectorAll('[data-date]')).toHaveLength(31);
    expect(root.querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
    expect(root.querySelectorAll('.lc-event-calendar__event, .lc-event-calendar__more')).toHaveLength(0);
    expect(shown).toEqual(['2026-12-01']);
  });

  it('les flèches passent d’un mois à l’autre et le focus suit ; toucher une case émet `daySelect`', async () => {
    const { fixture, root, shown } = await mount({ continuous: true });
    const picked: string[] = [];
    fixture.componentInstance.daySelect.subscribe((select) => picked.push(select.date));
    const day = () => root.querySelector<HTMLElement>('.lc-event-calendar__day[tabindex="0"]')!;
    day().focus();
    day().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.date()).toBe('2027-01-01');
    expect(document.activeElement).toBe(day());
    expect(day().closest<HTMLElement>('[data-date]')!.dataset['date']).toBe('2027-01-01');
    expect(shown).toEqual(['2026-12-01', '2027-01-01']);
    day().click();
    expect(picked).toEqual(['2027-01-01']);
  });

  it.each([
    ['bars', ''],
    ['titles', 'Atelier'],
  ])('densité %s : trois rangées décoratives puis « + n », une barre d’un mois sur l’autre coupée au bord', async (density, title) => {
    const { root } = await mount({ continuous: true, density });
    const busy = root.querySelector('[data-date="2026-12-16"]')!;
    expect(busy.querySelectorAll('.lc-event-calendar__tag')).toHaveLength(3);
    expect(busy.querySelector('.lc-event-calendar__tags-more')!.textContent).toBe('+1');
    const cut = root.querySelector('[data-date="2026-12-30"] .lc-event-calendar__tag')!;
    expect(cut.textContent).toBe(title);
    expect(cut.classList).toContain('lc-event-calendar__tag--after');
    expect(cut.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('CA-46 : avec 5 000 événements, au plus six marques par case', async () => {
    const events = Array.from({ length: 5000 }, (_, i) => ({ id: `e${i}`, title: 'Atelier', start: `2026-12-${String((i % 28) + 1).padStart(2, '0')}` }));
    for (const density of ['dots', 'bars', 'titles']) {
      const { root } = await mount({ continuous: true, density, events });
      const marks = root.querySelectorAll('.lc-event-calendar__tag, .lc-event-calendar__line, .lc-event-calendar__dot, .lc-event-calendar__dot-icon');
      expect(marks.length).toBeLessThanOrEqual(root.querySelectorAll('[data-date]').length * 6);
      expect(marks.length).toBeGreaterThan(0);
      vi.restoreAllMocks();
    }
  });
});
