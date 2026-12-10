import { EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LC_MODALITY_ATTRIBUTE, provideLcInputModality } from './input-modality';

const attr = (): string | null => document.documentElement.getAttribute(LC_MODALITY_ATTRIBUTE);
const key = (name: string): boolean => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
/** jsdom n'a pas `PointerEvent` : un événement simple qui porte `pointerType`. */
const pointer = (pointerType: string, cancel = false): void => {
  const event = Object.assign(new Event('pointerdown', { bubbles: true, cancelable: true }), { pointerType });
  if (cancel) event.preventDefault();
  document.body.dispatchEvent(event);
};

describe('provideLcInputModality', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideLcInputModality()] });
    TestBed.inject(EnvironmentInjector); // crée l'injecteur : l'initialiseur s'exécute
  });
  afterEach(() => document.documentElement.removeAttribute(LC_MODALITY_ATTRIBUTE));

  it('suit la dernière entrée : clavier, souris, toucher', () => {
    expect(attr()).toBeNull();
    key('Tab');
    expect(attr()).toBe('keyboard');
    pointer('mouse');
    expect(attr()).toBe('mouse');
    key('Escape');
    expect(attr()).toBe('keyboard');
    pointer('touch');
    expect(attr()).toBe('touch');
    pointer('pen');
    expect(attr()).toBe('mouse');
  });

  it('une touche de modification seule ne passe pas au clavier', () => {
    pointer('mouse');
    key('Shift');
    expect(attr()).toBe('mouse');
  });

  it("un composant qui annule pointerdown (carte déplaçable) n'empêche pas de passer à la souris", () => {
    key('Tab');
    pointer('mouse', true);
    expect(attr()).toBe('mouse');
  });

  it("retire l'attribut à la destruction", () => {
    key('a');
    expect(attr()).toBe('keyboard');
    TestBed.resetTestingModule();
    expect(attr()).toBeNull();
    key('a');
    expect(attr()).toBeNull();
  });
});
