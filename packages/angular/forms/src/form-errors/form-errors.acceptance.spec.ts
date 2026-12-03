import { Component, resource, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormField, FormRoot, form, required, validateAsync, type FieldTree } from '@angular/forms/signals';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LC_REVEAL_ERROR, type LcRevealErrorDetail } from '@lionelcointot/ui-angular';
import { LcFormErrorsDirective, LcFormFieldComponent, LcInputDirective } from '../public-api';

// Acceptation de docs/specs/2026-12-erreur-de-formulaire.md (CA-4, CA-5 côté directive, CA-8, CA-10, CA-11, CA-14), écrite avant le code : rouge attendu (LcFormErrorsDirective absente).
// Noms attendus : LcFormErrorsDirective (forms), sélecteur form[formRoot], cohabite avec FormRoot. Les conteneurs réels (lc-card, lc-table) sont prouvés en navigateur
// (tools/qa/form-errors-browser.mjs) ; ici un conteneur factice (div[hidden] qui écoute lc-reveal-error) joue leur rôle, sans importer layout ni data.
// Un envoi marque tous les champs touchés : aria-invalid apparaît sur chaque champ invalide, c'est lui que la directive lit.

interface Model { a: string; b: string; c: string }
interface Gate { resolve: (taken: boolean) => void }

@Component({
  imports: [FormRoot, FormField, LcFormErrorsDirective, LcFormFieldComponent, LcInputDirective],
  template: `
    <form [formRoot]="f">
      <lc-form-field id="ffa" label="A"><input lcInput id="a" [formField]="f.a" /></lc-form-field>
      <div id="closed" [hidden]="!open()" (lc-reveal-error)="onReveal($event)">
        <lc-form-field id="ffb" label="B"><input lcInput id="b" [formField]="f.b" /></lc-form-field>
      </div>
      <lc-form-field id="ffc" label="C"><input lcInput id="c" [formField]="f.c" /></lc-form-field>
      <button id="go" type="submit">Valider</button>
    </form>`,
})
class HostComponent {
  readonly open = signal(false);
  readonly model = signal<Model>({ a: 'x', b: '', c: '' });
  readonly gate: { current: Gate | null; promise: Promise<boolean> | null } = { current: null, promise: null };
  actionResult: () => Promise<undefined | { kind: string; message: string; fieldTree: FieldTree<string> }[]> = async () => undefined;
  actions = 0;
  asyncOnA = false;
  protected readonly f = form(this.model, (p) => {
    required(p.a); required(p.b); required(p.c);
    validateAsync(p.a, {
      params: (ctx) => (this.asyncOnA ? ctx.value() : undefined),
      factory: (params) => resource({ params, loader: () => (this.gate.promise ??= new Promise<boolean>((resolve) => { this.gate.current = { resolve }; })) }),
      onSuccess: (taken) => (taken ? { kind: 'taken', message: 'Déjà pris' } : undefined),
      onError: () => undefined,
    });
  }, { submission: { action: async () => { this.actions += 1; return this.actionResult(); } } });
  readonly tree = this.f;
  onReveal(e: Event): void { this.open.set(true); (e as CustomEvent<LcRevealErrorDetail>).detail.opened = true; }
}

let scroll: ReturnType<typeof vi.fn>;
async function mount(init: (h: HostComponent) => void = () => undefined) {
  const fixture = TestBed.createComponent(HostComponent);
  init(fixture.componentInstance);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  // pas de whenStable : le resource du validateur asynchrone (CA-10) reste en attente et le bloquerait
  const settle = async () => { for (let i = 0; i < 8; i += 1) { fixture.detectChanges(); await new Promise((r) => setTimeout(r, 0)); } };
  await settle();
  const shaken = new Set<string>();
  let adds = 0;
  new MutationObserver((records) => { for (const r of records) { const t = r.target as Element; if (t.classList.contains('lc-shake') && !(r.oldValue ?? '').includes('lc-shake')) { adds += 1; shaken.add(t.id); } } })
    .observe(el, { attributes: true, attributeOldValue: true, attributeFilter: ['class'], subtree: true });
  const submit = () => el.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  const input = (id: string) => el.querySelector<HTMLInputElement>(`#${id}`)!;
  return { fixture, host: fixture.componentInstance, el, settle, submit, input, shaken, adds: () => adds };
}

describe('LcFormErrorsDirective (form[formRoot])', () => {
  beforeEach(() => {
    scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll as unknown as Element['scrollIntoView'];
    (Element.prototype as unknown as { getAnimations: () => unknown[] }).getAnimations = () => [];
    Element.prototype.checkVisibility = function (this: Element) { return !this.closest('[hidden]'); };
  });
  afterEach(() => { vi.restoreAllMocks(); document.body.innerHTML = ''; });

  it('CA-4 formulaire valide : aucune ouverture, aucun défilement, aucune secousse, le focus ne bouge pas', async () => {
    const t = await mount((h) => h.model.set({ a: 'x', b: 'y', c: 'z' }));
    t.el.querySelector<HTMLElement>('#go')!.focus();
    t.submit();
    await t.settle();
    expect(t.host.actions).toBe(1);
    expect(t.host.open()).toBe(false);
    expect(scroll).not.toHaveBeenCalled();
    expect(t.adds()).toBe(0);
    expect(document.activeElement).toBe(t.el.querySelector('#go'));
  });

  it('CA-5 (côté directive) deux champs en erreur, le premier dans un conteneur replié : ouverture, focus sur le premier, seul son lc-form-field est secoué', async () => {
    const t = await mount();
    t.submit();
    await t.settle();
    expect(t.host.open()).toBe(true);
    expect(document.activeElement).toBe(t.input('b'));
    expect(scroll).toHaveBeenCalledTimes(1);
    expect([...t.shaken]).toEqual(['ffb']);
  });

  it('CA-8 quitter un champ invalide (blur) ne secoue rien, n\'ouvre rien, ne défile pas', async () => {
    const t = await mount();
    t.input('c').focus();
    t.input('c').dispatchEvent(new Event('blur'));
    await t.settle();
    expect(t.input('c').getAttribute('aria-invalid'), 'précondition : le champ est invalide et touché').toBe('true');
    expect(t.host.open()).toBe(false);
    expect(scroll).not.toHaveBeenCalled();
    expect(t.adds()).toBe(0);
  });

  it('CA-10 validateur asynchrone en attente à l\'envoi, résolu invalide ensuite : la révélation a lieu après la résolution, pas avant', async () => {
    const t = await mount((h) => { h.asyncOnA = true; h.model.set({ a: 'x', b: 'y', c: 'z' }); });
    t.submit();
    await t.settle();
    expect(t.host.gate.current, 'précondition : le validateur est en attente').not.toBeNull();
    expect(scroll).not.toHaveBeenCalled();
    expect(t.adds()).toBe(0);
    t.host.gate.current!.resolve(true);
    await t.settle();
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(t.input('a'));
    expect([...t.shaken]).toEqual(['ffa']);
  });

  it('CA-11 erreur du serveur posée par l\'action : la révélation a lieu après l\'action', async () => {
    const t = await mount((h) => {
      h.model.set({ a: 'x', b: 'y', c: 'z' });
      h.actionResult = async () => { await new Promise((r) => setTimeout(r, 20)); return [{ kind: 'server', message: 'Refusé', fieldTree: h.tree.c }]; };
    });
    t.submit();
    await t.settle();
    await new Promise((r) => setTimeout(r, 40));
    await t.settle();
    expect(t.host.actions).toBe(1);
    expect(document.activeElement).toBe(t.input('c'));
    expect(scroll).toHaveBeenCalledTimes(1);
    expect([...t.shaken]).toEqual(['ffc']);
  });

  it('CA-14 deux envois d\'affilée : un seul défilement et une seule secousse ; un envoi ultérieur, une fois la révélation finie, révèle de nouveau', async () => {
    const t = await mount();
    t.submit();
    t.submit();
    await t.settle();
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(t.adds()).toBe(1);
    t.submit();
    await t.settle();
    expect(scroll).toHaveBeenCalledTimes(2);
    expect(t.adds()).toBe(2);
  });
});
