import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcListEditorComponent, type LcListEditorIconRequest, type LcListEditorItem } from './list-editor.component';

@Component({
  imports: [LcListEditorComponent],
  template: `<lc-list-editor ariaLabel="Liste" [items]="items" [withIcons]="withIcons()" [disabled]="disabled()" (iconRequest)="requests.push($event)" />`,
})
class HostComponent {
  readonly withIcons = signal(true);
  readonly disabled = signal(false);
  readonly requests: LcListEditorIconRequest[] = [];
  readonly items: readonly LcListEditorItem[] = [
    { id: 'l', label: 'Autre', active: true, locked: true, icon: 'house' },
    { id: 'y', label: 'Occupée', active: true, busy: true },
    { id: 'a', label: 'Eau', active: true, icon: 'droplet' },
    { id: 'b', label: 'Sans icône', active: true },
    { id: 'c', label: 'Inconnue', active: true, icon: 'nom-inconnu' },
  ];
}

async function render() {
  const fixture = TestBed.createComponent(HostComponent);
  await fixture.whenStable();
  const rows = () => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.lc-list-editor__row'));
  return { fixture, rows };
}

describe('LcListEditorComponent : icônes', () => {
  it('CA-7 : withIcons affiche l’icône de la ligne, pas pour une ligne sans icône ou au nom inconnu', async () => {
    const { rows } = await render();
    const [, , water, none, unknown] = rows().map((row) => row.querySelector('.lc-list-editor__row-icon'));
    expect(water).not.toBeNull();
    expect(water!.querySelector('svg')).not.toBeNull();
    expect(none).toBeNull();
    expect(unknown).toBeNull();
  });

  it('CA-7 : le bouton « Changer l’icône de … » émet iconRequest { id }', async () => {
    const { fixture, rows } = await render();
    const button = rows()[2].querySelector<HTMLButtonElement>('[data-command="icon"]')!;
    expect(button.getAttribute('aria-label')).toBe('Changer l\'icône de Eau');
    button.click();
    expect(fixture.componentInstance.requests).toEqual([{ id: 'a' }]);
  });

  it('CA-7 : sans withIcons, ni icône ni bouton', async () => {
    const { fixture, rows } = await render();
    fixture.componentInstance.withIcons.set(false);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.lc-list-editor__row-icon, [data-command="icon"]')).toBeNull();
    expect(rows().length).toBe(5);
  });

  it('le bouton est présent sur une ligne protégée et émet', async () => {
    const { fixture, rows } = await render();
    rows()[0].querySelector<HTMLButtonElement>('[data-command="icon"]')!.click();
    expect(fixture.componentInstance.requests).toEqual([{ id: 'l' }]);
  });

  it('aucune demande quand la ligne est occupée ou le composant désactivé', async () => {
    const { fixture, rows } = await render();
    rows()[1].querySelector<HTMLButtonElement>('[data-command="icon"]')!.click();
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    rows()[2].querySelector<HTMLButtonElement>('[data-command="icon"]')!.click();
    expect(fixture.componentInstance.requests).toEqual([]);
  });
});
