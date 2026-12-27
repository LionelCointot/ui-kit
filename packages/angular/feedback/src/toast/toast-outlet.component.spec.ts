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
});
