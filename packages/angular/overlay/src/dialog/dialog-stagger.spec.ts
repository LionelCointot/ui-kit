import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcRevealDirective } from '@lionelcointot/ui-angular';
import { LcDialogComponent } from './dialog.component';
import { LcDialogService } from './dialog.service';

@Component({
  imports: [LcDialogComponent, LcRevealDirective],
  template: `
    <lc-dialog title="Cascade">
      <p lcReveal>A</p>
      <p lcReveal>B</p>
    </lc-dialog>
  `,
})
class RevealDialogComponent {}

const overlay = () => document.querySelector('.cdk-overlay-container') as HTMLElement;
const ranks = () => [...overlay().querySelectorAll<HTMLElement>('p[lcReveal]')].map((p) => p.style.getPropertyValue('--lc-reveal-rank'));

async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve));
  TestBed.tick();
}

describe('LcDialogComponent : cascade des lcReveal', () => {
  afterEach(() => overlay()?.replaceChildren());

  it('centré : aucun lot, aucun rythme sur l\'hôte (rangs 0 comme avant la fusion avec le tiroir)', async () => {
    TestBed.inject(LcDialogService).open(RevealDialogComponent);
    await settle();
    expect(ranks()).toEqual(['0', '0']);
    expect(overlay().querySelector<HTMLElement>('lc-dialog')!.style.getPropertyValue('--lc-stagger-pace')).toBe('');
  });

  it('panneau latéral : cascade du tiroir (rangs 0, 1) et rythme normal', async () => {
    TestBed.inject(LcDialogService).open(RevealDialogComponent, { placement: 'end' });
    await settle();
    expect(ranks()).toEqual(['0', '1']);
    expect(overlay().querySelector<HTMLElement>('lc-dialog')!.style.getPropertyValue('--lc-stagger-pace')).toBe('var(--lc-sys-motion-stagger-normal)');
  });
});
