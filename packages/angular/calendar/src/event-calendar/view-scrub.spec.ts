import { ViewScrub, ViewScrubHost } from './view-scrub';
import type { ViewZoom } from './view-zoom';

describe('ViewScrub', () => {
  function setup(opens = true) {
    const calls: string[] = [];
    let finish!: () => void;
    const zoom: ViewZoom = {
      left: Promise.resolve(),
      stop: () => calls.push('stop'),
      seek: () => undefined,
      release: (_from, _speed, to) => {
        calls.push(`release ${to}`);
        return new Promise<void>((resolve) => (finish = resolve));
      },
    };
    const host: ViewScrubHost = {
      open: (direction) => {
        calls.push(`open ${direction}`);
        return opens;
      },
      zoom: () => zoom,
      commit: () => calls.push('commit'),
      cancel: () => calls.push('cancel'),
    };
    return { scrub: new ViewScrub(host), calls, finish: () => finish() };
  }
  /** Un geste régulier : `steps` points espacés de 16 ms. */
  const pull = (scrub: ViewScrub, change: number, steps: number, from = 0) => {
    for (let step = 1; step <= steps; step++) scrub.pull(change, from + step * 16);
  };

  it('CA-77 la vue voisine ne s’ouvre qu’une fois le sens connu, et une seule fois', () => {
    const { scrub, calls } = setup();
    scrub.grab(0);
    scrub.pull(0.01, 16);
    expect(calls).toEqual([]);
    pull(scrub, 0.05, 6, 16);
    expect(calls).toEqual(['open 1']);
    scrub.settle();
  });

  it('CA-77 mené assez loin : la vue change au lâcher', () => {
    const { scrub, calls } = setup();
    scrub.grab(0);
    pull(scrub, -0.06, 12);
    scrub.drop(1000);
    expect(calls).toEqual(['open -1', 'commit', 'release 1']);
  });

  it('CA-77 revenu en arrière dans le même geste : la vue de départ revient, rien n’est validé', async () => {
    const { scrub, calls, finish } = setup();
    scrub.grab(0);
    pull(scrub, 0.06, 10);
    pull(scrub, -0.06, 9, 160);
    scrub.drop(1000);
    expect(calls).toEqual(['open 1', 'release 0']);
    finish();
    await Promise.resolve();
    await Promise.resolve();
    expect(calls).toEqual(['open 1', 'release 0', 'stop', 'cancel']);
  });

  it('CA-74 un nouveau geste pendant le retour le finit d’abord', () => {
    const { scrub, calls } = setup();
    scrub.grab(0);
    pull(scrub, 0.03, 5);
    scrub.drop(1000);
    scrub.grab(1100);
    expect(calls).toEqual(['open 1', 'release 0', 'stop', 'cancel']);
  });

  it('un élan vif suffit, même court ; sans vue de ce côté, le geste ne fait rien', () => {
    const quick = setup();
    quick.scrub.grab(0);
    pull(quick.scrub, 0.08, 4);
    quick.scrub.drop(66);
    expect(quick.calls).toContain('commit');
    const none = setup(false);
    none.scrub.grab(0);
    pull(none.scrub, 0.08, 10);
    none.scrub.drop(200);
    expect(none.calls).toEqual(['open 1']);
  });

  it('détruit pendant un geste : plus d’image demandée, rien n’est rendu', () => {
    const { scrub, calls } = setup();
    scrub.grab(0);
    pull(scrub, 0.06, 5);
    scrub.destroy();
    expect(scrub.active).toBe(false);
    expect(calls).toEqual(['open 1']);
  });

  it('CA-49 au bout de son chemin, il le dit : l’inertie du pavé n’entre pas d’un niveau de plus', () => {
    const { scrub } = setup();
    scrub.grab(0);
    pull(scrub, 0.1, 5);
    expect(scrub.complete).toBe(false);
    pull(scrub, 0.1, 5, 80);
    expect(scrub.complete).toBe(true);
    scrub.settle();
  });
});
