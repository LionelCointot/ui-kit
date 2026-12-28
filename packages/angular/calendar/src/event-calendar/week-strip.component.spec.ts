import { TestBed } from '@angular/core/testing';
import { LcEventCalendarComponent } from './event-calendar.component';

// Le glissement des pages se prouve au navigateur ; ici, la bande, ses noms, ses touches et ce qui est rendu.
describe('LcEventCalendarComponent, jour d’un calendrier étroit', () => {
  async function mount(width = 390) {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width);
    const fixture = TestBed.createComponent(LcEventCalendarComponent);
    const ranges: string[] = [];
    fixture.componentInstance.rangeChange.subscribe(({ from, to }) => ranges.push(`${from}/${to}`));
    for (const [name, value] of Object.entries({ ariaLabel: 'Calendrier', date: '2026-12-16', view: 'day' })) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const shown = (selector: string) => root.querySelector<HTMLElement>(`[data-period="day:flow"] ${selector}`)!;
    return { fixture, root, shown, ranges };
  }

  const press = (target: HTMLElement, key: string) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

  afterEach(() => vi.restoreAllMocks());

  it('CA-43 : la bande n’existe qu’en vue jour sur un calendrier étroit', async () => {
    const { fixture, root } = await mount(900);
    expect(root.querySelector('.lc-event-calendar__strip')).toBeNull();
    fixture.destroy();
    vi.restoreAllMocks();
    const narrow = await mount();
    expect(narrow.root.querySelector('.lc-event-calendar__strip')).not.toBeNull();
    narrow.fixture.componentRef.setInput('view', 'week');
    await narrow.fixture.whenStable();
    expect(narrow.root.querySelector('.lc-event-calendar__strip')).toBeNull();
  });

  it('CA-43 : repères, noms, un seul jour tabulable, pages voisines inertes', async () => {
    const { root, shown, ranges } = await mount();
    const strip = shown('.lc-event-calendar__strip');
    expect(strip.getAttribute('role')).toBe('group');
    expect(strip.getAttribute('aria-label')).toContain('décembre 2026');
    expect([...strip.querySelectorAll('button')].map((day) => day.dataset['date'])).toEqual(
      [14, 15, 16, 17, 18, 19, 20].map((day) => `2026-12-${day}`),
    );
    const chosen = strip.querySelector<HTMLElement>('[tabindex="0"]')!;
    expect(chosen.dataset['date']).toBe('2026-12-16');
    expect(chosen.getAttribute('aria-label')).toBe('mer. 16, mercredi 16 décembre 2026, choisi');
    expect([...root.querySelectorAll('.lc-event-calendar__page[data-date]')].map((page) => [page.getAttribute('data-date'), page.hasAttribute('inert')])).toEqual([
      ['2026-12-15', true],
      ['2026-12-16', false],
      ['2026-12-17', true],
    ]);
    expect(ranges.at(-1)).toBe('2026-12-15/2026-12-17');
  });

  it('CA-43 : flèches, Début, Fin, Page ; le focus suit, et un toucher choisit', async () => {
    const { fixture, shown } = await mount();
    const day = (date: string) => shown(`.lc-event-calendar__strip-day[data-date="${date}"]`);
    day('2026-12-16').focus();
    for (const [key, date] of [['ArrowRight', '2026-12-17'], ['Home', '2026-12-14'], ['End', '2026-12-20'], ['PageDown', '2026-12-27'], ['ArrowLeft', '2026-12-26']]) {
      press(document.activeElement as HTMLElement, key);
      await fixture.whenStable();
      expect(fixture.componentInstance.date()).toBe(date);
      expect(document.activeElement).toBe(day(date));
    }
    day('2026-12-22').click();
    await fixture.whenStable();
    expect(fixture.componentInstance.date()).toBe('2026-12-22');
  });

  it('CA-42 : la page atteinte n’est pas recréée', async () => {
    const { fixture, shown, root } = await mount();
    const next = root.querySelector('.lc-event-calendar__page[data-date="2026-12-17"] lc-calendar-hours');
    fixture.componentRef.setInput('date', '2026-12-17');
    await fixture.whenStable();
    expect(shown('lc-calendar-hours')).toBe(next);
  });
});
