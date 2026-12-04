import { Injector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LC_REVEAL_ERROR, lcRevealFirstError, type LcRevealErrorDetail } from '../../public-api';

// Acceptation de docs/specs/2026-12-erreur-de-formulaire.md (CA-9, CA-12 et CA-13 côté fonction, contrat de l'événement de 1.2), écrite avant le code : rouge attendu.
// Noms attendus : LC_REVEAL_ERROR (= 'lc-reveal-error'), type LcRevealErrorDetail ({ primary: boolean; opened: boolean }), lcRevealFirstError(root, { injector }): Promise<boolean>, tous du point d'entrée principal.
// jsdom n'a ni checkVisibility, ni scrollIntoView, ni getAnimations : stubs sur le prototype (un élément sous [hidden] est invisible).

let scroll: ReturnType<typeof vi.fn>;
const injector = () => TestBed.inject(Injector);
const html = (s: string) => { const root = document.createElement('div'); root.innerHTML = s; document.body.append(root); return root; };
const field = (root: Element, id: string) => root.querySelector<HTMLInputElement>(`#${id}`)!;
/** Éléments ayant reçu la classe lc-shake, lus par MutationObserver (la classe peut être retirée aussitôt sans animation). */
function watchShake(root: Element): { shaken: Set<Element>; stop: () => void } {
  const shaken = new Set<Element>();
  const obs = new MutationObserver((records) => { for (const r of records) if ((r.target as Element).classList.contains('lc-shake')) shaken.add(r.target as Element); });
  obs.observe(root, { attributes: true, attributeFilter: ['class'], subtree: true });
  return { shaken, stop: () => { for (const r of obs.takeRecords()) if ((r.target as Element).classList.contains('lc-shake')) shaken.add(r.target as Element); obs.disconnect(); } };
}

describe('lcRevealFirstError', () => {
  beforeEach(() => {
    scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll as unknown as Element['scrollIntoView'];
    (Element.prototype as unknown as { getAnimations: () => unknown[] }).getAnimations = () => [];
    Element.prototype.checkVisibility = function (this: Element) { return !this.closest('[hidden]'); };
  });
  afterEach(() => { document.body.innerHTML = ''; });

  it('CA-9 sans <form> : rend vrai, envoie lc-reveal-error depuis chaque aria-invalid dans l\'ordre du document (primary seulement sur le premier), focus, défilement centré instantané, secousse du lc-form-field', async () => {
    const root = html(`<lc-form-field id="ffa"><input id="a" aria-invalid="true"></lc-form-field><input id="ok"><lc-form-field id="ffb"><input id="b" aria-invalid="true"></lc-form-field>`);
    const seen: { id: string; detail: LcRevealErrorDetail; bubbles: boolean; cancelable: boolean }[] = [];
    root.addEventListener(LC_REVEAL_ERROR, (e) => { const ce = e as CustomEvent<LcRevealErrorDetail>; seen.push({ id: (e.target as Element).id, detail: ce.detail, bubbles: ce.bubbles, cancelable: ce.cancelable }); });
    const w = watchShake(root);
    expect(LC_REVEAL_ERROR).toBe('lc-reveal-error');
    expect(await lcRevealFirstError(root, { injector: injector() })).toBe(true);
    w.stop();
    expect(seen.map((s) => [s.id, s.detail.primary])).toEqual([['a', true], ['b', false]]);
    expect(seen.every((s) => s.bubbles && !s.cancelable && s.detail.opened === false)).toBe(true);
    expect(document.activeElement).toBe(field(root, 'a'));
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll.mock.calls[0][0]).toEqual({ block: 'center', behavior: 'instant' });
    expect([field(root, 'a'), root.querySelector('#ffa')]).toContain(scroll.mock.contexts[0]);
    expect([...w.shaken].map((e) => e.id)).toEqual(['ffa']);
  });

  it('CA-9 sans erreur : rend faux, rien ne bouge (ni événement, ni focus, ni défilement, ni secousse)', async () => {
    const root = html(`<lc-form-field><input id="a"></lc-form-field>`);
    const listener = vi.fn();
    root.addEventListener(LC_REVEAL_ERROR, listener);
    const w = watchShake(root);
    expect(await lcRevealFirstError(root, { injector: injector() })).toBe(false);
    w.stop();
    expect(listener).not.toHaveBeenCalled();
    expect(scroll).not.toHaveBeenCalled();
    expect(w.shaken.size).toBe(0);
    expect(document.activeElement).toBe(document.body);
  });

  it('un champ sans lc-form-field est secoué lui-même', async () => {
    const root = html(`<input id="a" aria-invalid="true">`);
    const w = watchShake(root);
    await lcRevealFirstError(root, { injector: injector() });
    w.stop();
    expect([...w.shaken]).toEqual([field(root, 'a')]);
  });

  it('un conteneur qui s\'ouvre pendant l\'envoi de l\'événement (opened = true) rend son champ élu : la visibilité est lue après les événements', async () => {
    const root = html(`<div id="c" hidden><lc-form-field id="ff"><input id="a" aria-invalid="true"></lc-form-field></div>`);
    root.querySelector('#c')!.addEventListener(LC_REVEAL_ERROR, (e) => { (root.querySelector('#c') as HTMLElement).hidden = false; (e as CustomEvent<LcRevealErrorDetail>).detail.opened = true; });
    expect(await lcRevealFirstError(root, { injector: injector() })).toBe(true);
    expect(document.activeElement).toBe(field(root, 'a'));
    expect(scroll).toHaveBeenCalledTimes(1);
  });

  it('CA-12 l\'événement n\'est jamais arrêté : le conteneur intérieur puis l\'extérieur le reçoivent', async () => {
    const root = html(`<section id="outer"><section id="inner"><input id="a" aria-invalid="true"></section></section>`);
    const order: string[] = [];
    for (const id of ['inner', 'outer']) root.querySelector(`#${id}`)!.addEventListener(LC_REVEAL_ERROR, () => order.push(id));
    await lcRevealFirstError(root, { injector: injector() });
    expect(order).toEqual(['inner', 'outer']);
  });

  it('CA-13 un champ en erreur désactivé n\'est pas élu : le suivant l\'est (focus, défilement, secousse)', async () => {
    const root = html(`<lc-form-field id="ffa"><input id="a" aria-invalid="true" disabled></lc-form-field><lc-form-field id="ffb"><input id="b" aria-invalid="true"></lc-form-field>`);
    const w = watchShake(root);
    await lcRevealFirstError(root, { injector: injector() });
    w.stop();
    expect(document.activeElement).toBe(field(root, 'b'));
    expect([...w.shaken].map((e) => e.id)).toEqual(['ffb']);
  });

  it('CA-13 un champ dans un conteneur que le kit n\'ouvre pas (invisible) n\'est pas élu : le suivant l\'est', async () => {
    const root = html(`<div hidden><lc-form-field id="ffa"><input id="a" aria-invalid="true"></lc-form-field></div><lc-form-field id="ffb"><input id="b" aria-invalid="true"></lc-form-field>`);
    const w = watchShake(root);
    await lcRevealFirstError(root, { injector: injector() });
    w.stop();
    expect(document.activeElement).toBe(field(root, 'b'));
    expect(scroll).toHaveBeenCalledTimes(1);
    expect([...w.shaken].map((e) => e.id)).toEqual(['ffb']);
  });

  it('CA-13 aucun champ élisible : ni focus, ni défilement, ni secousse', async () => {
    const root = html(`<div hidden><lc-form-field><input id="a" aria-invalid="true"></lc-form-field></div>`);
    const w = watchShake(root);
    await lcRevealFirstError(root, { injector: injector() });
    w.stop();
    expect(scroll).not.toHaveBeenCalled();
    expect(w.shaken.size).toBe(0);
    expect(document.activeElement).toBe(document.body);
  });

  it('le focus est posé sans défilement (preventScroll), le défilement vient ensuite de scrollIntoView seul', async () => {
    const root = html(`<input id="a" aria-invalid="true">`);
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    await lcRevealFirstError(root, { injector: injector() });
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    focus.mockRestore();
  });
});
