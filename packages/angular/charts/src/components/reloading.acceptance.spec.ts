import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { LC_ECHARTS_ENGINE } from '../echarts-registry';
import { LcLineChartComponent } from './line-chart.component';
import { LcSparklineComponent } from './sparkline.component';

// Spec 2026-12-reflet-rechargement, CA-1 : les étiquettes de légende (HTML) du cadre des graphiques portent `lc-reloading__value` en stale ; le tracé (canvas) n'a rien.
// Le sparkline n'affiche aucun texte quand sa donnée est prête : il pose `lc-reloading` sans zone marquée ; son atténuation (jeton `reloading-trace-opacity`) vient de la feuille globale, mesurée par la suite navigateur `reloading`.
class FakeResizeObserver {
  constructor(private readonly callback: () => void) {}
  observe(element: HTMLElement): void {
    Object.defineProperty(element, 'clientWidth', { configurable: true, value: 400 });
    queueMicrotask(this.callback);
  }
  disconnect(): void {}
}
const settle = async (fixture: ComponentFixture<unknown>) => {
  await fixture.whenStable();
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
};
async function set(fixture: ComponentFixture<unknown>, inputs: Record<string, unknown>) {
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  await settle(fixture);
}

describe('reflet de rechargement : graphiques', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    TestBed.configureTestingModule({
      providers: [{ provide: LC_ECHARTS_ENGINE, useValue: { init: () => ({ setOption: vi.fn(), resize: vi.fn(), dispose: vi.fn(), dispatchAction: vi.fn(), on: vi.fn() }) } }],
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('lc-line-chart : légende marquée en stale, retirée ensuite, aucune barre ni calque sur le tracé', async () => {
    const fixture = TestBed.createComponent(LcLineChartComponent);
    await set(fixture, { title: 'Évolution', data: { categories: ['2026', '2027'], series: [{ id: 'a', label: 'Capital', values: [1, 2] }, { id: 'b', label: 'Intérêts', values: [3, 4] }] } });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.lc-reloading__value')).toBeNull();
    await set(fixture, { stale: true });
    const labels = [...host.querySelectorAll('.lc-chart-frame__legend-item > span:not(.lc-chart-frame__swatch)')];
    expect(labels.length).toBeGreaterThan(0);
    expect(labels.every((el) => el.classList.contains('lc-reloading__value'))).toBe(true);
    expect(host.querySelector('.lc-chart-frame__chart.lc-reloading, .lc-reloading__plot')).toBeNull();
    await set(fixture, { stale: false });
    expect(host.querySelector('.lc-reloading__value')).toBeNull();
  });

  it('lc-sparkline : lc-reloading en stale (atténuation par la feuille globale), retiré ensuite, aucune zone de texte à marquer', async () => {
    const fixture = TestBed.createComponent(LcSparklineComponent);
    await set(fixture, { ariaLabel: 'Tendance', values: [1, 2, 3] });
    const host = fixture.nativeElement as HTMLElement;
    await set(fixture, { stale: true });
    expect(host.classList).toContain('lc-reloading');
    expect(host.querySelector('.lc-reloading__value')).toBeNull();
    await set(fixture, { stale: false });
    expect(host.classList).not.toContain('lc-reloading');
  });
});
