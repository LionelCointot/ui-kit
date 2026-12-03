import { Injector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lcRevealFirstError } from './reveal-error';

// Seule la boucle d'attente des animations est testée ici (le reste : reveal-error.acceptance.spec.ts).
const never = new Promise<never>(() => undefined);
const animation = (playState: string, endTime: number, finished: Promise<unknown>) => ({ playState, effect: { getComputedTiming: () => ({ endTime }) }, finished });

describe('lcRevealFirstError : attente des animations', () => {
  let root: HTMLElement;
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    Element.prototype.checkVisibility = () => true;
    root = document.createElement('div');
    root.innerHTML = '<input id="a" aria-invalid="true">';
    document.body.append(root);
  });
  afterEach(() => { document.body.innerHTML = ''; });

  const withAnimations = (list: unknown[]) => { (root as unknown as { getAnimations: () => unknown[] }).getAnimations = () => list; };
  const reveal = () => lcRevealFirstError(root, { injector: TestBed.inject(Injector) });

  it('une animation en pause ne bloque pas la révélation', async () => {
    withAnimations([animation('paused', 300, never)]);
    expect(await reveal()).toBe(true);
  });

  it('une animation infinie ne bloque pas la révélation', async () => {
    withAnimations([animation('running', Infinity, never)]);
    expect(await reveal()).toBe(true);
  });

  it('une animation finie en cours est attendue avant le défilement', async () => {
    let end!: () => void;
    const finished = new Promise<void>((resolve) => { end = resolve; });
    let list: unknown[] = [animation('running', 300, finished)];
    withAnimations(list);
    Object.defineProperty(root, 'getAnimations', { value: () => list, configurable: true });
    const scroll = Element.prototype.scrollIntoView as ReturnType<typeof vi.fn>;
    const done = reveal();
    await Promise.resolve();
    expect(scroll).not.toHaveBeenCalled();
    list = [];
    end();
    await done;
    expect(scroll).toHaveBeenCalledTimes(1);
  });
});
