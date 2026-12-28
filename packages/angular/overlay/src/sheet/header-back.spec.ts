import { Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Dialog } from '@angular/cdk/dialog';
import { LcDialogComponent } from '../dialog/dialog.component';
import { LcDialogRef } from '../dialog/dialog-ref';
import { LcDialogService } from '../dialog/dialog.service';
import { LcSheetComponent } from './sheet.component';

const label = signal<string | undefined>(undefined);
let backs = 0;

@Component({
  imports: [LcSheetComponent],
  template: '<lc-sheet [(open)]="open" title="Annonce" [backLabel]="label()" (back)="went()"><p>x</p></lc-sheet>',
})
class SheetHostComponent {
  readonly open = signal(true);
  readonly label = label;
  readonly went = () => backs++;
}

@Component({
  imports: [LcDialogComponent],
  template: '<lc-dialog title="Annonce" [backLabel]="label()" (back)="went()"><p>x</p></lc-dialog>',
})
class DialogContentComponent {
  readonly label = label;
  readonly went = () => backs++;
  static ref: LcDialogRef;
  constructor() {
    DialogContentComponent.ref = inject(LcDialogRef);
  }
}

describe('en-tête : bouton retour facultatif', () => {
  const settle = async () => {
    for (let i = 0; i < 3; i++) {
      await new Promise((resolve) => setTimeout(resolve));
      TestBed.tick();
    }
  };
  const back = () => document.querySelector<HTMLButtonElement>('[aria-label="Retour à la liste"]');
  const title = () => document.querySelector('h2')!;
  const before = () => back()!.compareDocumentPosition(title()) & Node.DOCUMENT_POSITION_FOLLOWING;

  beforeEach(() => {
    backs = 0;
    label.set(undefined);
  });
  afterEach(async () => {
    TestBed.inject(Dialog).closeAll();
    await settle();
    document.querySelectorAll('lc-sheet-presenter, .cdk-overlay-container > *').forEach((element) => element.remove());
    Reflect.deleteProperty(window, 'matchMedia');
  });

  it('lc-sheet : absent par défaut, devant le titre, évènement à l’appelant ; pendant une question il fait rester', async () => {
    const fixture = TestBed.createComponent(SheetHostComponent);
    document.body.appendChild(fixture.nativeElement);
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    dialog.show = dialog.showModal = () => dialog.setAttribute('open', '');
    dialog.close = () => dialog.removeAttribute('open');
    await settle();
    expect(back()).toBeNull();
    label.set('Retour à la liste');
    await settle();
    expect(before()).toBeTruthy();
    back()!.click();
    expect(backs).toBe(1);
    const sheet = fixture.debugElement.children[0].componentInstance as LcSheetComponent;
    const answer = sheet.ask({ title: 'Question', actions: [] });
    back()!.click();
    await expect(answer).resolves.toBeUndefined();
    expect(backs).toBe(1);
    fixture.destroy();
    fixture.nativeElement.remove();
  });

  for (const [where, wide] of [['en tiroir', true], ['en feuille sous 768 px', false]] as const) {
    it(`lc-dialog ${where} : même bouton`, async () => {
      window.matchMedia = ((query: string) => ({ matches: wide && query === '(min-width: 768px)' })) as typeof window.matchMedia;
      TestBed.inject(LcDialogService).open(DialogContentComponent, { placement: 'end' });
      await settle();
      expect(back()).toBeNull();
      label.set('Retour à la liste');
      await settle();
      const header = back()!.closest('header')!;
      expect(header.querySelector('h2')).not.toBeNull();
      expect(header.querySelector('button')).toBe(back());
      back()!.click();
      expect(backs).toBe(1);
      DialogContentComponent.ref.close();
      await DialogContentComponent.ref.closed;
    });
  }
});
