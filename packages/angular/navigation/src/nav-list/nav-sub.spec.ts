import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { LC_NAV_SUB_CLOSE_DELAY_MS, LcNavMenuAim, lcNavSubActive, lcNavSubCurrent, lcNavSubWarn } from './nav-sub';
import type { LcNavSubItem } from './nav-sub.model';

@Component({ template: '' })
class BlankComponent {}

describe('lcNavSubCurrent / lcNavSubActive', () => {
  const tree: readonly LcNavSubItem[] = [
    { label: 'A', routerLink: '/a', children: [{ label: 'A1', routerLink: ['/a', 'one'] }] },
    { label: 'B', children: [{ label: 'B1', children: [{ label: 'B11', routerLink: '/b/deep' }] }] },
    { label: 'C', action: () => undefined },
  ];

  async function at(url: string) {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: BlankComponent }])] });
    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);
    return router;
  }

  it('la ligne est la page en cours seulement si son adresse est exactement l\'adresse courante (chaîne ou segments)', async () => {
    const router = await at('/a/one');
    expect(lcNavSubCurrent(tree[0], router)).toBe(false);
    expect(lcNavSubCurrent(tree[0].children![0], router)).toBe(true);
    expect(lcNavSubCurrent(tree[2], router)).toBe(false);
  });

  it('une ligne est active par l\'un de ses descendants, à tous les niveaux', async () => {
    const router = await at('/b/deep');
    expect(lcNavSubActive(tree[1], router)).toBe(true);
    expect(lcNavSubActive(tree[1].children![0], router)).toBe(true);
    expect(lcNavSubActive(tree[0], router)).toBe(false);
  });
});

describe('lcNavSubWarn', () => {
  it('avertit une seule fois par sous-rubrique qui a une adresse et une action, à tous les niveaux', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const both: LcNavSubItem = { label: 'Double', routerLink: '/x', action: () => undefined };
    const items = [{ label: 'Parent', children: [both] }];
    lcNavSubWarn(items);
    lcNavSubWarn(items);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe('LcNavMenuAim', () => {
  const PANEL = { left: 100, right: 300, top: 0, bottom: 200 } as DOMRect;

  /** Visée sur un menu dont la ligne `open` a un panneau ouvert (à droite de x = 100) ; `moves` : les positions du pointeur dans le menu. */
  function setup(moves: readonly [number, number][]) {
    const menu = document.createElement('div');
    const panel = document.createElement('div');
    document.body.append(panel);
    vi.spyOn(panel, 'getBoundingClientRect').mockReturnValue(PANEL);
    const tracker = { activeElement: { getMenu: () => ({ nativeElement: panel }) }, previousElement: undefined as unknown };
    const aim = new LcNavMenuAim();
    aim.initialize({ nativeElement: menu } as never, tracker as never);
    for (const [clientX, clientY] of moves) menu.dispatchEvent(new MouseEvent('mousemove', { clientX, clientY }));
    return { aim, panel, tracker };
  }

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.useRealTimers(); document.body.replaceChildren(); });

  it('sans panneau ouvert à côté : le changement est immédiat', () => {
    const { aim, panel } = setup([[10, 10], [20, 20]]);
    panel.remove();
    const toggle = vi.fn();
    aim.toggle(toggle);
    expect(toggle).toHaveBeenCalledTimes(1);
  });

  it('pointeur qui file vers le panneau ouvert : le changement attend 300 ms', () => {
    const { aim } = setup([[10, 100], [30, 110]]);
    const toggle = vi.fn();
    aim.toggle(toggle);
    expect(toggle).not.toHaveBeenCalled();
    vi.advanceTimersByTime(LC_NAV_SUB_CLOSE_DELAY_MS);
    expect(toggle).toHaveBeenCalledTimes(1);
  });

  it('pointeur qui descend tout droit : le changement est immédiat', () => {
    const { aim } = setup([[50, 10], [50, 40]]);
    const toggle = vi.fn();
    aim.toggle(toggle);
    expect(toggle).toHaveBeenCalledTimes(1);
  });

  it('pointeur qui file à côté du panneau (trajectoire hors de ses bords) : le changement est immédiat', () => {
    const { aim } = setup([[10, 150], [30, 190]]);
    const toggle = vi.fn();
    aim.toggle(toggle);
    expect(toggle).toHaveBeenCalledTimes(1);
  });

  it('destruction pendant l\'attente : le changement ne part pas, et l\'écouteur est retiré', () => {
    const { aim, panel } = setup([[10, 100], [30, 110]]);
    const toggle = vi.fn();
    aim.toggle(toggle);
    const remove = vi.spyOn(HTMLElement.prototype, 'removeEventListener');
    aim.ngOnDestroy();
    expect(remove).toHaveBeenCalledWith('mousemove', expect.any(Function));
    vi.advanceTimersByTime(LC_NAV_SUB_CLOSE_DELAY_MS);
    expect(toggle).not.toHaveBeenCalled();
    expect(panel.isConnected).toBe(true);
    remove.mockRestore();
  });

  it('une ligne croisée pendant l\'attente la remplace, et le pointeur sorti du menu l\'annule', () => {
    const { aim, tracker } = setup([[10, 100], [30, 110]]);
    const first = vi.fn();
    const second = vi.fn();
    aim.toggle(first);
    vi.advanceTimersByTime(200);
    aim.toggle(second);
    vi.advanceTimersByTime(200);
    expect(second).not.toHaveBeenCalled();
    tracker.activeElement = undefined as never;
    vi.advanceTimersByTime(LC_NAV_SUB_CLOSE_DELAY_MS);
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
  });
});
