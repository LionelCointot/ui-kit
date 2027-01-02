import { EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LC_BRIEF_PRESS_ATTRIBUTE, provideLcBriefPress } from './brief-press';

/** jsdom n'a pas `PointerEvent` : un événement simple. */
const pointer = (type: string, target: EventTarget, button = 0): void => void target.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { button, isPrimary: true }));

describe('provideLcBriefPress (CA-34 : un appui bref se voit)', () => {
  let button: HTMLButtonElement;
  let label: HTMLElement;
  /** jsdom ne connaît pas `:active` : l'état que le navigateur dirait. */
  let active = true;
  const held = (): boolean => button.hasAttribute(LC_BRIEF_PRESS_ATTRIBUTE);

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame'] });
    document.documentElement.style.setProperty('--lc-sys-relief-layer', "''");
    document.documentElement.style.setProperty('--lc-press-in-duration', '100ms');
    button = document.body.appendChild(document.createElement('button'));
    active = true;
    vi.spyOn(button, 'matches').mockImplementation(() => active);
    label = button.appendChild(document.createElement('span'));
    TestBed.configureTestingModule({ providers: [provideLcBriefPress()] });
    TestBed.inject(EnvironmentInjector); // crée l'injecteur : l'initialiseur s'exécute
  });
  afterEach(() => {
    vi.useRealTimers();
    button.remove();
    document.documentElement.removeAttribute('style');
  });

  it('relâché avant la fin de l’enfoncement : l’état appuyé tient le temps qui manque depuis sa première image, puis s’en va', () => {
    pointer('pointerdown', label);
    vi.advanceTimersToNextFrame();
    vi.advanceTimersByTime(40);
    expect(held()).toBe(false);
    pointer('pointerup', label);
    expect(held()).toBe(true);
    vi.advanceTimersByTime(59);
    expect(held()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(held()).toBe(false);
  });

  it('relâché avant la première image : l’enfoncement entier, compté à partir d’elle', () => {
    pointer('pointerdown', label);
    pointer('pointerup', label);
    expect(held()).toBe(true);
    vi.advanceTimersToNextFrame();
    vi.advanceTimersByTime(99);
    expect(held()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(held()).toBe(false);
  });

  it('au doigt, le navigateur tarde à dire `:active` : le temps d’attente ne compte pas', () => {
    active = false;
    pointer('pointerdown', label);
    vi.advanceTimersByTime(60);
    pointer('pointerup', label);
    vi.advanceTimersToNextFrame();
    vi.advanceTimersByTime(99);
    expect(held()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(held()).toBe(false);
  });

  it('appui normal, relâché ailleurs, annulé par un défilement ou au bouton droit : rien', () => {
    pointer('pointerdown', label);
    vi.advanceTimersToNextFrame();
    vi.advanceTimersByTime(100);
    pointer('pointerup', label);
    expect(held()).toBe(false);
    pointer('pointerdown', label);
    pointer('pointerup', document.body);
    expect(held()).toBe(false);
    pointer('pointerdown', label);
    pointer('pointercancel', label);
    pointer('pointerup', label);
    expect(held()).toBe(false);
    pointer('pointerdown', label, 2);
    pointer('pointerup', label, 2);
    expect(held()).toBe(false);
  });

  it('second appui pendant le maintien : il repart de zéro', () => {
    pointer('pointerdown', label);
    pointer('pointerup', label);
    vi.advanceTimersByTime(50);
    pointer('pointerdown', label);
    expect(held()).toBe(false);
    pointer('pointerup', label);
    vi.advanceTimersToNextFrame();
    vi.advanceTimersByTime(99);
    expect(held()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(held()).toBe(false);
  });

  it('thème sans couches d’appui : aucun attribut ; lumière du verre : comme le relief', () => {
    document.documentElement.style.removeProperty('--lc-sys-relief-layer');
    pointer('pointerdown', label);
    pointer('pointerup', label);
    expect(held()).toBe(false);
    document.documentElement.style.setProperty('--lc-sys-material-press-layer', "''");
    pointer('pointerdown', label);
    pointer('pointerup', label);
    expect(held()).toBe(true);
  });

  it('élément qui se teinte à l’appui (`--_press-tint`, feuille globale) : montré aussi sans relief', () => {
    document.documentElement.style.removeProperty('--lc-sys-relief-layer');
    button.style.setProperty('--_press-tint', '1');
    pointer('pointerdown', label);
    pointer('pointerup', label);
    expect(held()).toBe(true);
  });

  // Chromium lève `:active` avant d'émettre `pointerup` : un style lu à ce moment-là, sans l'attribut, coupe la transition en cours.
  it('au relâchement, aucun style n’est lu avant que l’attribut soit posé', () => {
    pointer('pointerdown', label);
    const read = vi.spyOn(window, 'getComputedStyle');
    pointer('pointerup', label);
    expect(held()).toBe(true);
    expect(read).not.toHaveBeenCalled();
    read.mockRestore();
  });

  it('fin de l’injecteur : écoute retirée et attribut rendu', () => {
    pointer('pointerdown', label);
    pointer('pointerup', label);
    TestBed.resetTestingModule();
    expect(held()).toBe(false);
    pointer('pointerdown', label);
    pointer('pointerup', label);
    expect(held()).toBe(false);
  });
});
