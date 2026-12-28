import { LiveAnnouncer } from '@angular/cdk/a11y';
import { effect } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LC_MODALITY_ATTRIBUTE } from '@lionelcointot/ui-angular';
import { LcToastService } from './toast.service';

describe('LcToastService', () => {
  let service: LcToastService;
  let announce: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    announce = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({ providers: [{ provide: LiveAnnouncer, useValue: { announce } }] });
    service = TestBed.inject(LcToastService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('annonce poliment, ou de façon assertive pour une erreur', () => {
    service.show({ kind: 'success', message: 'Scénario enregistré' });
    service.show({ kind: 'error', message: 'Échec de l\'enregistrement' });
    expect(announce).toHaveBeenCalledWith('Scénario enregistré', 'polite');
    expect(announce).toHaveBeenCalledWith('Échec de l\'enregistrement', 'assertive');
  });

  it('une seule annonce par toast', () => {
    service.show({ kind: 'warning', message: 'Attention' });
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Attention', 'polite');
  });

  it("n'oblige pas un effect qui l'appelle à se relancer à chaque toast ajouté", () => {
    let runs = 0;
    TestBed.runInInjectionContext(() =>
      effect(() => {
        runs += 1;
        service.show({ kind: 'error', message: 'Échec' });
      }),
    );

    TestBed.tick();
    TestBed.tick();

    expect(runs).toBe(1);
    expect(service.toasts()).toHaveLength(1);
  });

  it('retire le toast après sa durée, sauf une erreur', () => {
    service.show({ kind: 'info', message: 'A', durationMs: 1000 });
    service.show({ kind: 'error', message: 'B' });
    vi.advanceTimersByTime(1000);
    expect(service.toasts().map((toast) => toast.message)).toEqual(['B']);
    vi.advanceTimersByTime(60_000);
    expect(service.toasts()).toHaveLength(1);
  });

  it('met le minuteur en pause puis le relance pour le temps restant', () => {
    service.show({ kind: 'info', message: 'A', durationMs: 1000 });
    const id = service.toasts()[0].id;
    vi.advanceTimersByTime(600);
    service.pause(id);
    vi.advanceTimersByTime(5000);
    expect(service.toasts()).toHaveLength(1);
    service.resume(id);
    vi.advanceTimersByTime(399);
    expect(service.toasts()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(service.toasts()).toHaveLength(0);
  });

  it('garde au plus 3 toasts en retirant le plus ancien qui n\'est pas une erreur', () => {
    service.show({ kind: 'error', message: 'E1' });
    service.show({ kind: 'info', message: 'I1' });
    service.show({ kind: 'info', message: 'I2' });
    service.show({ kind: 'success', message: 'S1' });
    expect(service.toasts().map((toast) => toast.message)).toEqual(['E1', 'I2', 'S1']);
    service.dismissAll();
    expect(service.toasts()).toHaveLength(0);
  });
});

describe('LcToastService : durée, pause à deux causes et clavier', () => {
  let service: LcToastService;
  const action = { label: 'Annuler', run: vi.fn() };
  const words = (count: number) => Array.from({ length: count }, (_, i) => `mot${i}`).join(' ');
  /** Vrai si le toast est encore là à `ms - 1` et parti à `ms`. */
  const leavesAt = (ms: number) => {
    vi.advanceTimersByTime(ms - 1);
    const before = service.toasts().length;
    vi.advanceTimersByTime(1);
    return before === 1 && service.toasts().length === 0;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [{ provide: LiveAnnouncer, useValue: { announce: vi.fn().mockResolvedValue(undefined) } }] });
    service = TestBed.inject(LcToastService);
  });

  afterEach(() => {
    vi.useRealTimers();
    document.documentElement.removeAttribute(LC_MODALITY_ATTRIBUTE);
  });

  it.each([
    ['3 mots', { kind: 'info' as const, message: words(3) }, 4300],
    ['20 mots', { kind: 'success' as const, message: words(20) }, 6000],
    ['avertissement', { kind: 'warning' as const, message: words(20) }, 7000],
    ['3 mots et une action', { kind: 'info' as const, message: words(3), action }, 5000],
    ['20 mots et une action', { kind: 'info' as const, message: words(20), action }, 6000],
    ['durationMs donné', { kind: 'info' as const, message: words(3), action, durationMs: 1000 }, 1000],
    ['espaces multiples', { kind: 'info' as const, message: '  un   deux \n trois  ' }, 4300],
    ['message vide', { kind: 'info' as const, message: '' }, 4000],
  ])('%s : part au bout de la durée attendue', (_name, options, ms) => {
    service.show(options);
    expect(leavesAt(ms)).toBe(true);
  });

  it.each([
    ['pointer' as const, 'focus' as const],
    ['focus' as const, 'pointer' as const],
  ])('reste en pause quand %s part mais que %s est encore là', (first, second) => {
    service.show({ kind: 'info', message: 'A', durationMs: 1000 });
    const { id } = service.toasts()[0];
    vi.advanceTimersByTime(600);
    service.pause(id, first);
    service.pause(id, second);
    service.resume(id, first);
    vi.advanceTimersByTime(60_000);
    expect(service.toasts()).toHaveLength(1);
    service.resume(id, second);
    expect(leavesAt(400)).toBe(true);
  });

  it('avec une action, ne part pas au clavier ; à la souris, part à l\'échéance suivante', () => {
    document.documentElement.setAttribute(LC_MODALITY_ATTRIBUTE, 'keyboard');
    service.show({ kind: 'info', message: 'A', action });
    vi.advanceTimersByTime(60_000);
    expect(service.toasts()).toHaveLength(1);
    document.documentElement.setAttribute(LC_MODALITY_ATTRIBUTE, 'mouse');
    vi.advanceTimersByTime(5000);
    expect(service.toasts()).toHaveLength(0);
  });

  it('sans action, le clavier ne change rien', () => {
    document.documentElement.setAttribute(LC_MODALITY_ATTRIBUTE, 'keyboard');
    service.show({ kind: 'info', message: 'un deux trois' });
    expect(leavesAt(4300)).toBe(true);
  });
});

describe('LcToastService : au téléphone, une notification à la fois', () => {
  let service: LcToastService;
  const shown = () => service.toasts().map((toast) => toast.message);
  const action = { label: 'Annuler', run: () => undefined };

  beforeEach(() => {
    vi.useFakeTimers();
    window.matchMedia = ((query: string) => ({ matches: query === '(max-width: 767.98px)' })) as typeof window.matchMedia;
    TestBed.configureTestingModule({ providers: [{ provide: LiveAnnouncer, useValue: { announce: vi.fn().mockResolvedValue(undefined) } }] });
    service = TestBed.inject(LcToastService);
  });
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(window, 'matchMedia');
  });

  it('la nouvelle remplace l’ancienne', () => {
    service.show({ kind: 'success', message: 'A' });
    service.show({ kind: 'info', message: 'B' });
    expect(shown()).toEqual(['B']);
  });

  it('une action pas encore expirée n’est pas remplacée : les suivantes attendent leur tour, la dernière sans action l’emporte', () => {
    service.show({ kind: 'success', message: 'Retiré', action, durationMs: 5000 });
    service.show({ kind: 'info', message: 'B' });
    service.show({ kind: 'info', message: 'C', durationMs: 1000 });
    expect(shown()).toEqual(['Retiré']);
    vi.advanceTimersByTime(5000);
    expect(shown()).toEqual(['C']);
    vi.advanceTimersByTime(1000);
    expect(shown()).toEqual([]);
    service.show({ kind: 'info', message: 'D', action });
    service.show({ kind: 'info', message: 'E', action });
    service.dismiss(service.toasts()[0].id);
    expect(shown()).toEqual(['E']);
    service.show({ kind: 'info', message: 'F' });
    service.dismissAll();
    expect(shown()).toEqual([]);
  });
});

