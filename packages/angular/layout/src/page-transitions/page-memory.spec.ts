import { MEMORY_MAX, PHOTO_MAX, pageReady, rememberPage, watchUntil, type PageMemory } from './page-memory';
import type { Photo } from './page-photo';

const page = (): PageMemory => ({ scroll: 0, height: 0, shot: { pending: 0, text: 0, bottom: 0 }, link: null, photo: {} as Photo });

describe('rememberPage : mémoire bornée', () => {
  it(`garde ${MEMORY_MAX} entrées, et la photo des ${PHOTO_MAX} dernières quittées seulement`, () => {
    const memory = new Map<number, PageMemory>();
    for (let key = 0; key <= MEMORY_MAX; key++) rememberPage(memory, key, page());
    expect(memory.size).toBe(MEMORY_MAX);
    expect(memory.has(0)).toBe(false);
    expect([...memory].filter(([, kept]) => kept.photo).map(([key]) => key)).toEqual([46, 47, 48, 49, 50]);
  });

  it('une entrée quittée de nouveau repasse parmi les plus récentes', () => {
    const memory = new Map<number, PageMemory>();
    for (let key = 0; key < MEMORY_MAX; key++) rememberPage(memory, key, page());
    rememberPage(memory, 0, page());
    rememberPage(memory, MEMORY_MAX, page());
    expect(memory.has(0)).toBe(true);
    expect(memory.has(1)).toBe(false);
  });
});

describe('pageReady : la page revenue a son contenu', () => {
  const left = { pending: 1, text: 100, bottom: 2000 };
  const now = { pending: 1, text: 100, bottom: 2000 };
  it.each([
    ['comme au départ', {}, 600, true],
    ['la moitié du texte', { text: 50 }, 600, true],
    ['moins de la moitié du texte', { text: 49 }, 600, false],
    ['plus d\'éléments en attente', { pending: 2 }, 600, false],
    ['trop courte pour le défilement', { bottom: 1000 }, 600, false],
    ['courte, mais assez haute pour le défilement', { bottom: 1400 }, 600, true],
    ['courte, sans défilement', { bottom: 300 }, 0, true],
  ])('%s', (_, change, scroll, ready) => {
    expect(pageReady(left, { ...now, ...change }, scroll, 800)).toBe(ready);
  });
});

describe('watchUntil', () => {
  const frames = () => new Promise((resolve) => setTimeout(resolve, 50));
  const setup = (done: () => boolean, ms = 10_000) => {
    const root = document.body.appendChild(document.createElement('div'));
    const end = vi.fn();
    const watch = watchUntil(root, done, ms, end);
    return { root, end, watch };
  };

  it('finit quand le contenu est là, sans geste', async () => {
    let ready = false;
    const { root, end } = setup(() => ready);
    ready = true;
    root.append('là');
    await frames();
    expect(end.mock.calls).toEqual([[false]]);
    root.remove();
  });

  it('finit au premier geste de la personne, une seule fois', () => {
    const { root, end } = setup(() => false);
    document.dispatchEvent(new Event('wheel'));
    document.dispatchEvent(new Event('keydown'));
    expect(end.mock.calls).toEqual([[true]]);
    root.remove();
  });

  it('finit au délai', async () => {
    const { root, end } = setup(() => false, 5);
    await frames();
    expect(end.mock.calls).toEqual([[false]]);
    root.remove();
  });
});
