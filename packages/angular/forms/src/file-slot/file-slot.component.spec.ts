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
  const pdf = (name: string) => new File([new Uint8Array(1)], name, { type: 'application/pdf' });
  const dropOn = (el: HTMLElement, files: File[], types = ['Files']) => {
    const event = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: { types, files, dropEffect: 'none' } });
    el.querySelector('.lc-file-slot__row')!.dispatchEvent(event);
  };

  it('place : à maxFiles 1 un dépôt remplace (un fichier pris même si un est présent) ; à plusieurs, seule la place restante est prise', async () => {
    const { fixture, host, el } = await setup();
    host.files.set([{ name: 'a.pdf', size: 1 }]);
    await fixture.whenStable();
    const [x, y] = [pdf('x.pdf'), pdf('y.pdf')];
    dropOn(el, [x, y]);
    expect(host.added).toEqual([[x]]);
    host.added.length = 0;
    host.rejected.length = 0;
    host.max.set(2);
    await fixture.whenStable();
    dropOn(el, [x, y]);
    expect(host.added).toEqual([[x]]);
    expect(host.rejected).toEqual([[{ file: y, reason: 'count' }]]);
  });

  it('l\'invite de glisser n\'apparaît pas quand la ligne est pleine ou inactive, et le dépôt est alors écarté (dropEffect none)', async () => {
    const { fixture, host, el } = await setup();
    host.max.set(2);
    host.files.set([{ name: 'a.pdf', size: 1 }, { name: 'b.pdf', size: 1 }]);
    await fixture.whenStable();
    const event = new Event('dragenter', { bubbles: true, cancelable: true });
    const transfer = { types: ['Files'], files: [], dropEffect: 'copy' };
    Object.defineProperty(event, 'dataTransfer', { value: transfer });
    el.querySelector('.lc-file-slot__row')!.dispatchEvent(event);
    await fixture.whenStable();
    expect(el.querySelector('lc-file-slot')!.classList.contains('lc-file-slot--dragging')).toBe(false);
    expect(transfer.dropEffect).toBe('none');
  });

  it('annonce par différence de noms : un ajout et un retrait ensemble n\'annoncent que l\'ajout', async () => {
    const { fixture, host, live } = await setup();
    host.max.set(3);
    host.files.set([{ name: 'a.pdf', size: 1 }, { name: 'b.pdf', size: 1 }]);
    await fixture.whenStable();
    host.files.set([{ name: 'b.pdf', size: 1 }, { name: 'c.pdf', size: 1 }]);
    await fixture.whenStable();
    expect(live()).toContain('c.pdf');
    expect(live()).not.toContain('a.pdf');
  });

  it('compte : « 2 sur 3 fichiers », puis « 3 sur 3 · maximum atteint » à la limite', async () => {
    const { fixture, host, el } = await setup();
    host.max.set(3);
    host.files.set([{ name: 'a.pdf', size: 1 }, { name: 'b.pdf', size: 1 }]);
    await fixture.whenStable();
    const count = () => el.querySelector('.lc-file-slot__count')!.textContent!.replace(/\s+/g, ' ').trim();
    expect(count()).toBe('2 sur 3 fichiers');
    host.files.set([{ name: 'a.pdf', size: 1 }, { name: 'b.pdf', size: 1 }, { name: 'c.pdf', size: 1 }]);
    await fixture.whenStable();
    expect(count()).toBe('3 sur 3 · maximum atteint');
  });
});
