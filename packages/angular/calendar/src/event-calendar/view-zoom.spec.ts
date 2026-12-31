import { playZoom, readDeparture } from './view-zoom';

/** jsdom ne met rien en page : chaque élément porte son rectangle dans `data-box` (« gauche haut largeur hauteur »). */
const view = (period: string, html: string): HTMLElement => {
  const root = document.createElement('div');
  root.dataset['period'] = period;
  root.dataset['box'] = '0 0 700 500';
  root.innerHTML = html;
  document.body.append(root);
  return root;
};
const cell = (date: string, box: string, inside = '') =>
  `<div class="lc-event-calendar__cell" data-date="${date}" data-box="${box}"><span class="lc-event-calendar__number" data-box="${box.split(' ').slice(0, 2).join(' ')} 20 20">${date.slice(8)}</span>${inside}</div>`;
const event = (id: string, box: string, block = '') => `<button class="lc-event-calendar__event ${block}" data-event-id="${id}" data-box="${box}">${id}</button>`;
const week = (box: string, cells: string) => `<div class="lc-event-calendar__week" data-box="${box}">${cells}</div>`;
const month = () => view('month:2026-12',
  week('0 0 700 100', cell('2026-12-07', '0 0 100 100') + cell('2026-12-08', '100 0 100 100'))
  + week('0 100 700 100', cell('2026-12-14', '0 100 100 100') + cell('2026-12-15', '100 100 100 100', event('a', '104 130 92 20'))));
const day = () => view('day:2026-12-15',
  `<div class="lc-event-calendar__hours" data-box="0 0 700 500"><div class="lc-event-calendar__times" data-box="0 0 50 500"></div><div class="lc-event-calendar__column" data-date="2026-12-15" data-box="50 -200 650 1200"><span class="lc-event-calendar__rules" data-box="50 -200 650 1200"></span>${event('a', '50 200 650 80', 'lc-event-calendar__block')}</div></div>`);

describe('zoom d’une vue à l’autre', () => {
  let played: { target: HTMLElement; keyframes: Keyframe[]; end: () => void; cancel: ReturnType<typeof vi.fn> }[];
  const of = (selector: string) => played.filter(({ target }) => target.matches(selector));

  beforeEach(() => {
    played = [];
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const [left, top, width, height] = (this.dataset['box'] ?? '0 0 0 0').split(' ').map(Number);
      return { left, top, width, height, right: left + width, bottom: top + height } as DOMRect;
    });
    vi.stubGlobal('DOMRect', class {
      right: number;
      bottom: number;
      constructor(readonly left: number, readonly top: number, readonly width: number, readonly height: number) {
        this.right = left + width;
        this.bottom = top + height;
      }
    });
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockImplementation(function (this: HTMLElement) {
      return this.parentElement;
    });
    Object.defineProperty(Element.prototype, 'animate', {
      configurable: true,
      value(this: HTMLElement, keyframes: Keyframe[]) {
        let end = () => {};
        const finished = new Promise<void>((resolve) => (end = resolve));
        const cancel = vi.fn(() => end());
        played.push({ target: this, keyframes, end, cancel });
        return { finished, cancel };
      },
    });
  });
  afterEach(() => {
    delete (Element.prototype as { animate?: unknown }).animate;
    document.body.replaceChildren();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('du mois au jour : la case devient la colonne visible, l’événement voyage sans être étiré, le reste s’écarte du jour', () => {
    const [from, to] = [month(), day()];
    playZoom(readDeparture(from, 'month:2026-12'), to, 'day:2026-12-15', '2026-12-15');
    const [column, bar] = of('[data-lc-zoom-box]');
    // La colonne fait 1 200 px de haut, 500 à l'écran : c'est cette part qui part de la case.
    expect(column.keyframes[0]).toEqual({ transform: `translate(50px, 100px) scale(${100 / 650}, 0.2)` });
    expect(bar.keyframes[0]).toEqual({ transform: `translate(54px, -70px) scale(${92 / 650}, 0.25)` });
    const [block] = of('.lc-event-calendar__block');
    expect(block.keyframes[0]).toEqual({ transform: 'translate(54px, -70px)', opacity: 0 });
    // La semaine d'avant monte, le jour voisin s'écarte de côté ; la case qui voyage n'est plus dans la vue qui part.
    expect(of('.lc-event-calendar__week').map(({ keyframes }) => keyframes[1])).toEqual([{ opacity: 0, translate: '0 calc(-1 * var(--lc-sys-space-16))' }]);
    expect(of('.lc-event-calendar__cell').map(({ target, keyframes }) => [target.dataset['date'], keyframes[1]['translate']])).toEqual([['2026-12-14', 'calc(-1 * var(--lc-sys-space-16)) 0']]);
    const travelled = from.querySelector<HTMLElement>('[data-date="2026-12-15"]')!;
    expect([travelled.style.background, travelled.querySelector<HTMLElement>('[data-event-id]')!.style.visibility]).toEqual(['none', 'hidden']);
  });

  it('du jour au mois : la colonne redevient sa case, les semaines voisines reviennent', () => {
    const [from, to] = [day(), month()];
    playZoom(readDeparture(from, 'day:2026-12-15'), to, 'month:2026-12', '2026-12-15');
    expect(of('[data-lc-zoom-box]')[0].keyframes[0]).toEqual({ transform: 'translate(-50px, -100px) scale(6.5, 5)' });
    expect(of('.lc-event-calendar__week')[0].keyframes[0]).toMatchObject({ opacity: 0 });
    expect(of('.lc-event-calendar__times')[0].keyframes[1]).toMatchObject({ opacity: 0 });
  });

  it('un événement sans vis-à-vis s’efface sur place au lieu de disparaître', () => {
    const [from, to] = [day(), month()];
    to.querySelector('[data-event-id]')!.remove();
    playZoom(readDeparture(from, 'day:2026-12-15'), to, 'month:2026-12', '2026-12-15');
    expect(of('.lc-event-calendar__block')[0].keyframes[1]).toEqual({ opacity: 0, translate: '0 0' });
  });

  it('à la fin, la vue reprend ses styles et rien d’ajouté ne reste ; arrêté en route, pareil et tout de suite', async () => {
    for (const early of [false, true]) {
      played = [];
      const [from, to] = [month(), day()];
      const before = to.outerHTML;
      const zoom = playZoom(readDeparture(from, 'month:2026-12'), to, 'day:2026-12-15', '2026-12-15');
      expect(to.outerHTML).not.toBe(before);
      if (early) zoom.stop();
      else played.forEach(({ end }) => end());
      await zoom.left;
      await new Promise((resolve) => setTimeout(resolve));
      expect(to.outerHTML.replaceAll(' style=""', '')).toBe(before);
      expect(to.querySelector('[data-lc-zoom-box]')).toBeNull();
      document.body.replaceChildren();
    }
  });

  it('un nouveau zoom part de ce qui est à l’écran : l’aplat encore en route, pas la colonne', () => {
    const [from, to] = [month(), day()];
    playZoom(readDeparture(from, 'month:2026-12'), to, 'day:2026-12-15', '2026-12-15');
    of('[data-lc-zoom-box]')[0].target.dataset['box'] = '40 60 300 200';
    const back = month();
    played = [];
    playZoom(readDeparture(to, 'day:2026-12-15'), back, 'month:2026-12', '2026-12-15');
    expect(of('[data-lc-zoom-box]')[0].keyframes[0]).toEqual({ transform: 'translate(-60px, -40px) scale(3, 2)' });
  });

  it('mouvement réduit : les deux vues se croisent en fondu, sans déplacement (n° 43)', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const [from, to] = [month(), day()];
    playZoom(readDeparture(from, 'month:2026-12'), to, 'day:2026-12-15', '2026-12-15');
    expect(played.map(({ target, keyframes }) => [target, keyframes])).toEqual([[to, [{ opacity: 0 }, { opacity: 1 }]], [from, [{ opacity: 1 }, { opacity: 0 }]]]);
  });
});
