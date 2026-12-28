import { TestBed } from '@angular/core/testing';
import { LcToastOutletComponent } from './toast-outlet.component';
import { LcToastService } from './toast.service';

describe('LcToastOutletComponent : annonces', () => {
  it('ne porte aucun rôle status ni alert : le LiveAnnouncer du service est le seul mécanisme', () => {
    const fixture = TestBed.createComponent(LcToastOutletComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.lc-toast')).toBeNull();
    TestBed.inject(LcToastService).show({ kind: 'error', message: 'Échec' });
    fixture.detectChanges();
    expect(root.querySelector('.lc-toast')).not.toBeNull();
    expect(root.querySelector('[role="status"], [role="alert"]')).toBeNull();
  });
});

describe('LcToastOutletComponent : pause', () => {
  afterEach(() => vi.useRealTimers());

  it('souris et focus retiennent chacun le toast : il ne part qu\'après les deux', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(LcToastOutletComponent);
    const service = TestBed.inject(LcToastService);
    service.show({ kind: 'info', message: 'A', durationMs: 1000 });
    fixture.detectChanges();
    const toast = (fixture.nativeElement as HTMLElement).querySelector('.lc-toast')!;
    for (const event of ['mouseenter', 'focusin', 'mouseleave']) toast.dispatchEvent(new Event(event));
    vi.advanceTimersByTime(60_000);
    expect(service.toasts()).toHaveLength(1);
    toast.dispatchEvent(new Event('focusout'));
    vi.advanceTimersByTime(1000);
    expect(service.toasts()).toHaveLength(0);
  });
});

describe('LcToastOutletComponent : temps restant', () => {
  it('un trait dure autant que le toast ; aucun sur une erreur, qui reste', () => {
    const fixture = TestBed.createComponent(LcToastOutletComponent);
    const service = TestBed.inject(LcToastService);
    service.show({ kind: 'success', message: 'Photo retirée', action: { label: 'Annuler', run: () => undefined } });
    service.show({ kind: 'info', message: 'A', durationMs: 1000 });
    service.show({ kind: 'error', message: 'Échec' });
    fixture.detectChanges();
    const durations = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.lc-toast')].map((toast) =>
      toast.querySelector<HTMLElement>('.lc-toast__time')?.style.getPropertyValue('--_duration'),
    );
    expect(durations).toEqual(['5000ms', '1000ms', undefined]);
  });

  it('se place au-dessus de ce qui est ancré en bas, empilements compris, et le suit', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(LcToastOutletComponent);
    const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 400, width: 400, height: bottom - top, x: 0, y: top }) as DOMRect;
    const anchor = (className: string, top: number, bottom: number) => {
      const element = document.body.appendChild(document.createElement('div'));
      element.className = className;
      element.getBoundingClientRect = () => rect(top, bottom);
      return element;
    };
    const height = window.innerHeight;
    TestBed.inject(LcToastService).show({ kind: 'info', message: 'A', durationMs: 60_000 });
    fixture.detectChanges();
    const region = fixture.nativeElement.querySelector('.lc-toast-outlet__region') as HTMLElement;
    region.getBoundingClientRect = () => rect(0, 100);
    const tabbar = anchor('lc-tabbar', height - 74, height - 8);
    const footer = anchor('lc-sheet__footer', height - 160, height - 90);
    const middle = anchor('lc-dialog__actions', 100, 150);
    const lifted = () => region.style.getPropertyValue('--_lc-anchored');
    vi.advanceTimersByTime(200);
    expect(lifted()).toBe('160px');
    footer.remove();
    vi.advanceTimersByTime(200);
    expect(lifted()).toBe('74px');
    tabbar.remove();
    vi.advanceTimersByTime(200);
    expect(lifted()).toBe('');
    middle.remove();
    fixture.destroy();
    vi.useRealTimers();
  });

  it('rien d’ancré : un zoom ou une fenêtre visible plus courte ne déplacent pas la pile ; rien ne se mesure à chaque image', () => {
    vi.useFakeTimers();
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: { offsetTop: 0, height: window.innerHeight - 200 } });
    const fixture = TestBed.createComponent(LcToastOutletComponent);
    TestBed.inject(LcToastService).show({ kind: 'info', message: 'A', durationMs: 60_000 });
    fixture.detectChanges();
    const query = vi.spyOn(document, 'querySelectorAll');
    vi.advanceTimersByTime(1000);
    const region = fixture.nativeElement.querySelector('.lc-toast-outlet__region') as HTMLElement;
    expect(region.style.getPropertyValue('--_lc-anchored')).toBe('');
    expect(query.mock.calls.length).toBeLessThan(15);
    TestBed.inject(LcToastService).dismissAll();
    expect(() => vi.advanceTimersByTime(200)).not.toThrow();
    query.mockRestore();
    fixture.destroy();
    Reflect.deleteProperty(window, 'visualViewport');
    vi.useRealTimers();
  });

  it('une surcouche ouverte par-dessus après coup : la pile remonte à nouveau', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(LcToastOutletComponent);
    TestBed.inject(LcToastService).show({ kind: 'info', message: 'A', durationMs: 60_000 });
    fixture.detectChanges();
    const region = fixture.nativeElement.querySelector('.lc-toast-outlet__region') as HTMLElement;
    let raised = 0;
    region.showPopover = () => void raised++;
    region.hidePopover = () => undefined;
    const overlay = () => document.body.appendChild(Object.assign(document.createElement('div'), { className: 'cdk-overlay-popover' }));
    const first = overlay();
    let top: Element = first;
    document.elementFromPoint = () => top;
    vi.advanceTimersByTime(300);
    expect(raised).toBe(1);
    top = overlay();
    vi.advanceTimersByTime(300);
    expect(raised).toBe(2);
    first.remove();
    top.remove();
    Reflect.deleteProperty(document, 'elementFromPoint');
    fixture.destroy();
    vi.useRealTimers();
  });
});

