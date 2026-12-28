import { Dialog } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcSheetComponent } from '../sheet/sheet.component';
import { LcDialogComponent } from './dialog.component';
import { LcDialogRef } from './dialog-ref';
import { LcDialogService } from './dialog.service';
import { provideLcDialogDefaults } from './drawer';

let refs: LcDialogRef[] = [];

@Component({ imports: [LcDialogComponent], template: '<lc-dialog title="Saisie"><input /></lc-dialog>' })
class EntryComponent {
  constructor() {
    refs.push(inject(LcDialogRef));
  }
}

@Component({ imports: [LcSheetComponent], template: '<lc-sheet [(open)]="open" title="Filtres" [canClose]="guard"><p>contenu</p></lc-sheet>' })
class SheetHostComponent {
  readonly open = signal(false);
  keep = false;
  readonly guard = () => !this.keep;
}

@Component({
  imports: [LcDialogComponent, LcSheetComponent],
  template: '<lc-dialog title="Parent"><input id="kept" /><lc-sheet [(open)]="child" title="Enfant"><input type="search" id="find" /></lc-sheet></lc-dialog>',
})
class ParentComponent {
  readonly child = signal(false);
  static last: ParentComponent;
  constructor() {
    ParentComponent.last = this;
    refs.push(inject(LcDialogRef));
  }
}

/** Les méthodes de `<dialog>` que jsdom n'a pas. */
const stubDialog = (dialog: HTMLDialogElement) => {
  dialog.show = dialog.showModal = () => dialog.setAttribute('open', '');
  dialog.close = () => dialog.removeAttribute('open');
};

const overlay = () => document.querySelector('.cdk-overlay-container') as HTMLElement;
const panes = () => overlay().querySelectorAll('.lc-drawer-panel--floating');
const escape = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
const settle = async () => {
  for (let i = 0; i < 3; i++) {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  }
};

describe('tiroir non modal', () => {
  let page: HTMLButtonElement;
  let service: LcDialogService;

  beforeEach(() => {
    refs = [];
    window.matchMedia = ((query: string) => ({ matches: query === '(min-width: 768px)' })) as typeof window.matchMedia;
    TestBed.configureTestingModule({ providers: [provideLcDialogDefaults({ placement: 'end', modal: false })] });
    service = TestBed.inject(LcDialogService);
    page = document.body.appendChild(document.createElement('button'));
    page.focus();
  });
  afterEach(async () => {
    // Fermés avant la destruction du module : une feuille encore affichée garderait la page bloquée pour les essais suivants.
    ParentComponent.last?.child.set(false);
    await settle();
    TestBed.inject(Dialog).closeAll();
    await settle();
    overlay()?.replaceChildren();
    page.remove();
    Reflect.deleteProperty(window, 'matchMedia');
  });

  it('sans voile ni aria-modal, page non cachée, focus entré, non piégé, rendu au déclencheur', async () => {
    const ref = service.open(EntryComponent);
    await settle();
    const container = overlay().querySelector<HTMLElement>('[role="dialog"]')!;
    expect(panes()).toHaveLength(1);
    expect(container.hasAttribute('aria-modal')).toBe(false);
    expect(overlay().querySelector('.cdk-overlay-backdrop')).toBeNull();
    expect(page.getAttribute('aria-hidden')).toBeNull();
    expect(container.contains(document.activeElement)).toBe(true);
    expect([...overlay().querySelectorAll('.cdk-focus-trap-anchor')].some((anchor) => anchor.hasAttribute('tabindex'))).toBe(false);
    escape();
    await ref.closed;
    expect(document.activeElement).toBe(page);
  });

  it('un second tiroir ferme le premier ; refusé par la garde, il ne s’ouvre pas', async () => {
    const first = service.open(EntryComponent);
    await settle();
    let keep = true;
    refs[0].canClose = () => Promise.resolve(!keep);
    page.focus();
    const refused = service.open(EntryComponent);
    await expect(refused.closed).resolves.toBeUndefined();
    expect(panes()).toHaveLength(1);
    escape();
    await settle();
    expect(panes()).toHaveLength(1);
    keep = false;
    page.focus();
    const second = service.open(EntryComponent);
    await first.closed;
    await settle();
    expect(refs).toHaveLength(2);
    expect(panes()).toHaveLength(1);
    second.close();
    await second.closed;
    expect(document.activeElement).toBe(page);
  });

  it('confirm, alertdialog et un placement précisé restent au centre avec leur voile', async () => {
    void service.confirm({ title: 'Supprimer', message: 'Définitif.' });
    service.open(EntryComponent, { role: 'alertdialog' });
    service.open(EntryComponent, { placement: 'center' });
    await settle();
    expect(panes()).toHaveLength(0);
    expect(overlay().querySelectorAll('.lc-dialog-panel')).toHaveLength(3);
    expect(overlay().querySelectorAll('.lc-dialog-backdrop')).toHaveLength(3);
  });

  it('la taille choisit la largeur du tiroir', async () => {
    const ref = service.open(EntryComponent, { size: 'large' });
    await settle();
    expect(panes()[0].classList).toContain('lc-drawer-panel--large');
    ref.close();
  });

  it('sous 768 px, la croix, Échap et le fond demandent la garde ; un refus garde la feuille', async () => {
    window.matchMedia = (() => ({ matches: false })) as unknown as typeof window.matchMedia;
    const ref = service.open(EntryComponent);
    await settle();
    const dialog = document.querySelector('lc-sheet-presenter dialog') as HTMLDialogElement;
    let asked = 0;
    refs[0].canClose = () => (asked++, false);
    dialog.querySelector<HTMLButtonElement>('.lc-sheet__close')!.click();
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    dialog.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    dialog.click();
    await settle();
    expect(asked).toBe(3);
    expect(document.querySelector('lc-sheet-presenter')).not.toBeNull();
    ref.close();
    await ref.closed;
    expect(document.querySelector('lc-sheet-presenter')).toBeNull();
  });

  it('lc-sheet sur ordinateur : tiroir non modal, Échap, garde, remplacé par un dialogue', async () => {
    const fixture = TestBed.createComponent(SheetHostComponent);
    document.body.appendChild(fixture.nativeElement);
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    dialog.show = () => dialog.setAttribute('open', '');
    dialog.showModal = () => { throw new Error('modal'); };
    dialog.close = () => dialog.removeAttribute('open');
    const host = fixture.componentInstance;
    host.open.set(true);
    await settle();
    expect(dialog.getAttribute('data-lc-drawer')).toBe('end');
    expect(document.documentElement.hasAttribute('data-lc-sheet-lock')).toBe(false);
    host.keep = true;
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle();
    expect(host.open()).toBe(true);
    page.focus();
    await expect(service.open(EntryComponent).closed).resolves.toBeUndefined();
    host.keep = false;
    page.focus();
    service.open(EntryComponent);
    await settle();
    expect(host.open()).toBe(false);
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(panes()).toHaveLength(1);
    fixture.destroy();
  });

  it('depuis le tiroir : lc-sheet garde la carte et dialogs.open() passe par-dessus en modal, le parent reste', async () => {
    service.open(ParentComponent);
    await settle();
    const dialog = overlay().querySelector('dialog') as HTMLDialogElement;
    stubDialog(dialog);
    overlay().querySelector<HTMLInputElement>('#kept')!.focus();
    ParentComponent.last.child.set(true);
    await settle();
    expect(dialog.hasAttribute('data-lc-drawer')).toBe(false);
    expect(panes()).toHaveLength(1);
    ParentComponent.last.child.set(false);
    overlay().querySelector<HTMLInputElement>('#kept')!.focus();
    service.open(EntryComponent);
    await settle();
    expect(panes()).toHaveLength(1);
    expect(overlay().querySelectorAll('.lc-drawer-backdrop')).toHaveLength(1);
  });

  it('Échap dans un champ de recherche rempli reste au champ', async () => {
    service.open(ParentComponent);
    await settle();
    const dialog = overlay().querySelector('dialog') as HTMLDialogElement;
    stubDialog(dialog);
    const find = overlay().querySelector<HTMLInputElement>('#find')!;
    ParentComponent.last.child.set(true);
    await settle();
    find.value = 'abc';
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    find.dispatchEvent(event);
    await settle();
    expect(event.defaultPrevented).toBe(false);
    expect(ParentComponent.last.child()).toBe(true);
    expect(panes()).toHaveLength(1);
  });

  it('une garde qui rejette vaut refus et ne bloque pas la demande suivante', async () => {
    const ref = service.open(EntryComponent);
    await settle();
    refs[0].canClose = () => Promise.reject(new Error('panne'));
    await expect(Promise.resolve(ref.dismiss())).resolves.toBe(false);
    refs[0].canClose = () => Promise.resolve(true);
    await expect(Promise.resolve(ref.dismiss())).resolves.toBe(true);
  });

  it('lc-sheet refermée par le code pendant que la garde répond : elle ne s’affiche pas', async () => {
    service.open(EntryComponent);
    await settle();
    let answer!: (ok: boolean) => void;
    refs[0].canClose = () => new Promise<boolean>((resolve) => (answer = resolve));
    const fixture = TestBed.createComponent(SheetHostComponent);
    document.body.appendChild(fixture.nativeElement);
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    stubDialog(dialog);
    page.focus();
    fixture.componentInstance.open.set(true);
    await settle();
    fixture.componentInstance.open.set(false);
    await settle();
    answer(true);
    await settle();
    expect(dialog.hasAttribute('open')).toBe(false);
    fixture.destroy();
  });

  it('dismissAll() (garde de route) et « Précédent » demandent canClose', async () => {
    const ref = service.open(EntryComponent);
    await settle();
    let keep = true;
    let asked = 0;
    refs[0].canClose = () => (asked++, Promise.resolve(!keep));
    window.dispatchEvent(new PopStateEvent('popstate'));
    await settle();
    expect(asked).toBe(1);
    expect(panes()).toHaveLength(1);
    await expect(service.dismissAll()).resolves.toBe(false);
    keep = false;
    await expect(service.dismissAll()).resolves.toBe(true);
    await ref.closed;
    expect(panes()).toHaveLength(0);
  });
});
