import { Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Dialog } from '@angular/cdk/dialog';
import { LcDialogComponent } from './dialog.component';
import { LcDialogRef } from './dialog-ref';
import { LcDialogService } from './dialog.service';

let ref: LcDialogRef;
let asked = 0;

@Component({
  imports: [LcDialogComponent],
  template: '@if (shown()) { <lc-dialog title="Passagère"><p>x</p></lc-dialog> }',
})
class VanishingComponent {
  static last: VanishingComponent;
  readonly shown = signal(true);
  readonly ref = inject(LcDialogRef);
  constructor() {
    VanishingComponent.last = this;
  }
}

@Component({
  imports: [LcDialogComponent],
  template: '<lc-dialog title="Saisie"><input id="text" /><button lcDialogActions id="save">Publier</button></lc-dialog>',
})
class EntryComponent {
  constructor() {
    ref = inject(LcDialogRef);
    ref.canClose = async () => {
      asked++;
      return (await ref.ask({ title: 'Quitter sans enregistrer ?', actions: [{ value: 'leave', label: 'Quitter', themeColor: 'error' }] })) === 'leave';
    };
  }
}

describe('lc-dialog en tiroir : question au pied', () => {
  let service: LcDialogService;

  const settle = async () => {
    for (let i = 0; i < 3; i++) {
      await new Promise((resolve) => setTimeout(resolve));
      TestBed.tick();
    }
  };
  const overlay = () => document.querySelector('.cdk-overlay-container') as HTMLElement;
  const question = () => overlay().querySelector<HTMLElement>('[role="alertdialog"]');
  const footer = () => overlay().querySelector<HTMLElement>('footer')!;
  const input = () => overlay().querySelector<HTMLInputElement>('#text')!;
  const cross = () => overlay().querySelector<HTMLButtonElement>('.lc-drawer__close')!.click();
  const escape = (target: Element) => target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true, cancelable: true }));

  beforeEach(async () => {
    asked = 0;
    window.matchMedia = ((query: string) => ({ matches: query === '(min-width: 768px)' })) as typeof window.matchMedia;
    service = TestBed.inject(LcDialogService);
    service.open(EntryComponent, { placement: 'end', modal: false });
    await settle();
    input().focus();
  });
  afterEach(async () => {
    TestBed.inject(Dialog).closeAll();
    await settle();
    overlay()?.replaceChildren();
    Reflect.deleteProperty(window, 'matchMedia');
  });

  it('la question remplace le pied ; croix ou Échap = rester, le focus revient ; une action ferme', async () => {
    cross();
    await settle();
    expect(footer().hidden).toBe(true);
    expect(document.activeElement).toBe(question());
    cross();
    await settle();
    expect(question()).toBeNull();
    expect(footer().hidden).toBe(false);
    expect(document.activeElement).toBe(input());
    escape(input());
    await settle();
    escape(question()!);
    await settle();
    expect(question()).toBeNull();
    expect(asked).toBe(2);
    cross();
    await settle();
    question()!.querySelector('button')!.click();
    await ref.closed;
  });

  it('dismissAll() pendant la question attend la même réponse ; fermé par le code, la question rend undefined', async () => {
    cross();
    await settle();
    const all = service.dismissAll();
    await settle();
    expect(asked).toBe(1);
    ref.close();
    await ref.closed;
    // La fenêtre est partie : rien ne retient plus la navigation.
    await expect(all).resolves.toBe(true);
  });

  it('lc-dialog détruit : ask() rend undefined au lieu d’attendre', async () => {
    service.open(VanishingComponent, { placement: 'end' });
    await settle();
    VanishingComponent.last.shown.set(false);
    await settle();
    let answered = false;
    void VanishingComponent.last.ref.ask({ title: 'Question', actions: [] }).then(() => (answered = true));
    await settle();
    expect(answered).toBe(true);
  });

  it('message facultatif : une ligne sous le titre, qui décrit la question', async () => {
    void ref.ask({ title: 'Publier ?', message: '12 personnes reçoivent une alerte.', actions: [{ value: 'ok', label: 'Publier' }] });
    await settle();
    const described = document.getElementById(question()!.getAttribute('aria-describedby')!);
    expect(described?.textContent?.trim()).toBe('12 personnes reçoivent une alerte.');
  });

  it('« Précédent » retire une fenêtre sans garde : un close() qui arrive après ne lève rien', async () => {
    TestBed.inject(Dialog).closeAll();
    await settle();
    service.open(EntryComponent, { placement: 'center' });
    await settle();
    ref.canClose = undefined;
    window.dispatchEvent(new PopStateEvent('popstate'));
    await ref.closed;
    await settle();
    ref.close();
    await settle();
  });

  it('fenêtre retirée sans passer par sa référence pendant la garde : elle ne retient plus rien', async () => {
    let answer!: (ok: boolean) => void;
    ref.canClose = () => new Promise<boolean>((resolve) => (answer = resolve));
    const leaving = ref.dismiss();
    TestBed.inject(Dialog).closeAll();
    await ref.closed;
    answer(false);
    await expect(Promise.resolve(leaving)).resolves.toBe(true);
  });
});
