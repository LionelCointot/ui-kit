import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcFileSlotComponent, type LcFileSlotFile } from '../public-api';

// Tests unitaires du développeur ; l'acceptation (CA-n) est dans file-slot.acceptance.spec.ts.
@Component({
  imports: [LcFileSlotComponent],
  template: `<lc-file-slot label="Pièce" [files]="files()" [maxFiles]="max()" (filesAdded)="added.push($event)" (rejected)="rejected.push($event)" />`,
})
class HostComponent {
  readonly files = signal<readonly LcFileSlotFile[]>([]);
  readonly max = signal(1);
  readonly added: File[][] = [];
  readonly rejected: unknown[] = [];
}

async function setup() {
  const fixture = TestBed.createComponent(HostComponent);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, host: fixture.componentInstance, el, input: () => el.querySelector<HTMLInputElement>('input[type="file"]')!, live: () => el.querySelector('[aria-live="polite"]')!.textContent };
}

describe('lc-file-slot', () => {
  it('maxFiles est ramené à 1 au moins : 0 ou un nombre négatif donne un champ sans multiple', async () => {
    const { host, fixture, input } = await setup();
    host.max.set(0);
    await fixture.whenStable();
    expect(input().multiple).toBe(false);
    host.max.set(2);
    await fixture.whenStable();
    expect(input().multiple).toBe(true);
  });

  it('un fichier remplacé (nom changé) est annoncé comme fourni, pas comme retiré', async () => {
    const { host, fixture, live } = await setup();
    host.files.set([{ name: 'a.pdf', size: 1 }]);
    await fixture.whenStable();
    host.files.set([{ name: 'b.pdf', size: 1 }]);
    await fixture.whenStable();
    expect(live()).toContain('b.pdf');
    expect(live()).not.toContain('a.pdf');
  });

  it('un dépôt de dossiers seulement (aucun fichier) n\'émet rien', async () => {
    const { fixture, host, el } = await setup();
    const event = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: { types: ['Files'], files: [], dropEffect: 'none' } });
    el.querySelector('.lc-file-slot__row')!.dispatchEvent(event);
    await fixture.whenStable();
    expect(host.added.length + host.rejected.length).toBe(0);
  });
});
