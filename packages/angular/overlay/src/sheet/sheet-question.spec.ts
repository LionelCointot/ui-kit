import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcDialogService } from '../dialog/dialog.service';
import { LcSheetComponent } from './sheet.component';

@Component({
  imports: [LcSheetComponent],
  template: `
    <lc-sheet [(open)]="open" title="Saisie" [canClose]="canClose">
      <input id="text" />
      <button lcSheetFooter id="save">Publier</button>
    </lc-sheet>`,
})
class HostComponent {
  readonly sheet = viewChild.required(LcSheetComponent);
  readonly open = signal(false);
  asked = 0;
  drafts = 0;
  readonly canClose = async () => {
    this.asked++;
    const answer = await this.sheet().ask({
      title: 'Quitter sans enregistrer ?',
      actions: [{ value: 'draft', label: 'Enregistrer en brouillon' }, { value: 'leave', label: 'Quitter', themeColor: 'error' }],
    });
    if (answer === 'draft') this.drafts++;
    return answer !== undefined;
  };
}

describe('lc-sheet : question au pied', () => {
  let host: HostComponent;
  let root: HTMLElement;

  const settle = async () => {
    for (let i = 0; i < 3; i++) {
      await new Promise((resolve) => setTimeout(resolve));
      TestBed.tick();
    }
  };
  const question = () => root.querySelector<HTMLElement>('[role="alertdialog"]');
  const footer = () => root.querySelector<HTMLElement>('footer')!;
  const input = () => root.querySelector<HTMLInputElement>('#text')!;
  const close = () => root.querySelector<HTMLButtonElement>('.lc-sheet__close')!.click();
  const button = (name: string) => [...question()!.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!;

  beforeEach(async () => {
    const fixture = TestBed.createComponent(HostComponent);
    root = fixture.nativeElement;
    document.body.appendChild(root);
    const dialog = root.querySelector('dialog') as HTMLDialogElement;
    dialog.show = dialog.showModal = () => dialog.setAttribute('open', '');
    dialog.close = () => dialog.removeAttribute('open');
    host = fixture.componentInstance;
    host.open.set(true);
    await settle();
    input().value = 'relu';
    input().focus();
  });
  afterEach(async () => {
    host.open.set(false);
    await settle();
    root.remove();
  });

  it('remplace le pied, prend le focus, nomme la question ; croix ou Échap = rester, le focus revient', async () => {
    close();
    await settle();
    expect(footer().hidden).toBe(true);
    const title = document.getElementById(question()!.getAttribute('aria-labelledby')!)!;
    expect(title.textContent).toContain('Quitter sans enregistrer ?');
    expect(document.activeElement).toBe(question());
    close();
    await settle();
    expect(question()).toBeNull();
    expect(footer().hidden).toBe(false);
    expect(document.activeElement).toBe(input());
    expect(host.open()).toBe(true);
    close();
    await settle();
    question()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await settle();
    expect(question()).toBeNull();
    expect(input().value).toBe('relu');
  });

  it('une action répond : le code de l’appelant tourne et la feuille se ferme', async () => {
    close();
    await settle();
    button('Enregistrer en brouillon').click();
    await settle();
    expect(host.drafts).toBe(1);
    expect(host.open()).toBe(false);
  });

  it('dismissAll() pendant que la question est affichée attend la même réponse, sans la reposer', async () => {
    close();
    await settle();
    const all = TestBed.inject(LcDialogService).dismissAll();
    await settle();
    expect(host.asked).toBe(1);
    expect(question()).not.toBeNull();
    button('Quitter').click();
    await expect(all).resolves.toBe(true);
  });

  it('fermée par le code pendant la question : la promesse se résout sans réponse', async () => {
    const answer = host.sheet().ask({ title: 'Question', actions: [{ value: 'ok', label: 'Oui' }] });
    await settle();
    host.open.set(false);
    await settle();
    await expect(answer).resolves.toBeUndefined();
    expect(question()).toBeNull();
  });

  it('ask() pendant la sortie animée rend undefined tout de suite ; fermée par le code, la garde ne retient pas', async () => {
    const dialog = root.querySelector('dialog') as HTMLDialogElement;
    dialog.animate = (() => ({ finished: new Promise(() => undefined), cancel: () => undefined })) as unknown as typeof dialog.animate;
    close();
    await settle();
    const all = TestBed.inject(LcDialogService).dismissAll();
    host.open.set(false);
    await settle();
    let answered = false;
    void host.sheet().ask({ title: 'Question', actions: [] }).then(() => (answered = true));
    await settle();
    expect(answered).toBe(true);
    expect(question()).toBeNull();
    await expect(all).resolves.toBe(true);
    delete (dialog as Partial<HTMLDialogElement>).animate;
  });
});
