import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcPressDirective, type LcPress } from './press.directive';

@Component({
  imports: [LcPressDirective],
  template: `<div lcPress></div><ul><li [lcPress]="mode()"></li></ul>`,
})
class HostComponent {
  readonly mode = signal<LcPress>('row');
}

describe('[lcPress]', () => {
  it('sans valeur : carte ; `row` : ligne ; la valeur peut changer', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const card = host.querySelector('div')!;
    const row = host.querySelector('li')!;
    expect([...card.classList]).toEqual(['lc-press', 'lc-press--card']);
    expect([...row.classList]).toEqual(['lc-press', 'lc-press--row']);
    fixture.componentInstance.mode.set('card');
    await fixture.whenStable();
    expect([...row.classList]).toEqual(['lc-press', 'lc-press--card']);
  });
});
