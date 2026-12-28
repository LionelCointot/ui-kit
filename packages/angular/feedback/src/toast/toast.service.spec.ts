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

  it('rend l’identifiant, avec lequel l’application retire le toast (objet disparu)', () => {
    const id = service.show({ kind: 'error', message: 'Demande introuvable' });
    expect(service.toasts().map((toast) => toast.id)).toEqual([id]);
    service.dismiss(id);
    expect(service.toasts()).toEqual([]);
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

describe('LcToastService : au téléphone', () => {
  let service: LcToastService;
  let announce: ReturnType<typeof vi.fn>;
  let phone: boolean;
  const shown = () => service.toasts().map((toast) => toast.message);
  const action = { label: 'Annuler', run: () => undefined };
  const root = document.documentElement;

  beforeEach(() => {
    vi.useFakeTimers();
    phone = true;
    window.matchMedia = ((query: string) => ({ matches: phone && query === '(max-width: 767.98px)' })) as typeof window.matchMedia;
    announce = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({ providers: [{ provide: LiveAnnouncer, useValue: { announce } }] });
    service = TestBed.inject(LcToastService);
  });
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(window, 'matchMedia');
    root.removeAttribute(LC_MODALITY_ATTRIBUTE);
  });

  it('sans action, le nouveau remplace l’ancien', () => {
    service.show({ kind: 'success', message: 'A' });
    service.show({ kind: 'info', message: 'B' });
    expect(shown()).toEqual(['B']);
  });

  it('erreur, succès et information n’attendent jamais : à côté du toast à action, deux visibles au plus', () => {
    service.show({ kind: 'success', message: 'Retiré', action });
    service.show({ kind: 'info', message: 'B' });
    expect(shown()).toEqual(['Retiré', 'B']);
    service.show({ kind: 'success', message: 'C' });
    expect(shown()).toEqual(['Retiré', 'C']);
    service.show({ kind: 'error', message: 'Échec' });
    expect(shown()).toEqual(['Retiré', 'Échec']);
    // Les deux places tenues : un succès est annoncé sans chasser ni l'erreur ni « Annuler ».
    service.show({ kind: 'success', message: 'D' });
    expect(shown()).toEqual(['Retiré', 'Échec']);
    expect(announce).toHaveBeenLastCalledWith('D', 'polite');
    service.show({ kind: 'error', message: 'Autre échec' });
    expect(shown()).toEqual(['Retiré', 'Autre échec']);
  });

  it('une erreur reste : un succès s’affiche avec elle', () => {
    service.show({ kind: 'error', message: 'Échec' });
    service.show({ kind: 'success', message: 'B', durationMs: 1000 });
    expect(shown()).toEqual(['Échec', 'B']);
    vi.advanceTimersByTime(60_000);
    expect(shown()).toEqual(['Échec']);
  });

  it('seul un second toast à action attend ; il est annoncé quand il paraît, et n’est pas bloqué par le clavier', () => {
    root.setAttribute(LC_MODALITY_ATTRIBUTE, 'keyboard');
    service.show({ kind: 'success', message: 'Premier', action, durationMs: 5000 });
    vi.advanceTimersByTime(20_000);
    expect(shown()).toEqual(['Premier']);
    service.show({ kind: 'success', message: 'Second', action, durationMs: 5000 });
    expect(shown()).toEqual(['Premier']);
    expect(announce).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(5000);
    expect(shown()).toEqual(['Second']);
    expect(announce).toHaveBeenLastCalledWith('Second', 'polite');
    service.dismissAll();
    expect(shown()).toEqual([]);
  });

  it('de large à étroit : un toast à action mis en attente garde tout son temps', () => {
    phone = false;
    service.show({ kind: 'success', message: 'Un', action, durationMs: 5000 });
    service.show({ kind: 'success', message: 'Deux', action, durationMs: 5000 });
    phone = true;
    service.show({ kind: 'info', message: 'B', durationMs: 1000 });
    expect(shown()).toEqual(['Un', 'B']);
    vi.advanceTimersByTime(4999);
    expect(shown()).toEqual(['Un']);
    vi.advanceTimersByTime(1);
    expect(shown()).toEqual(['Deux']);
    vi.advanceTimersByTime(4999);
    expect(shown()).toEqual(['Deux']);
  });
});
