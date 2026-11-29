import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LC_ICON_CATALOG, LC_LABELS_FR, type LcIconFamily } from '@lionelcointot/ui-angular';
import { LcIconPickerComponent } from './icon-picker.component';

@Component({
  imports: [LcIconPickerComponent],
  template: `<lc-icon-picker ariaLabel="Icône" [families]="families()" [disabled]="disabled()" [(value)]="value" />`,
})
class HostComponent {
  readonly families = signal<readonly LcIconFamily[] | null>(null);
  readonly disabled = signal(false);
  readonly value = signal<string | null>(null);
}

async function render() {
  const fixture = TestBed.createComponent(HostComponent);
  await fixture.whenStable();
  const radios = () => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input[type=radio]'));
  return { fixture, radios };
}

describe('LcIconPickerComponent', () => {
  it('CA-5 : présente les icônes par famille, chacune nommée par son libellé français', async () => {
    const { fixture, radios } = await render();
    const titles = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('h4')).map((h) => h.textContent);
    expect(titles).toContain(LC_LABELS_FR.iconCatalog.families['water']);
    expect(radios().length).toBe(Object.keys(LC_ICON_CATALOG).length);
    const droplet = radios().find((radio) => radio.value === 'droplet')!;
    expect(droplet.getAttribute('aria-label')).toBe('Goutte');
    expect(droplet.closest('[role=group]')!.getAttribute('aria-labelledby')).toBe(droplet.closest('[role=group]')!.querySelector('h4')!.id);
  });

  it('CA-5 : choisir une icône met son nom dans la valeur', async () => {
    const { fixture, radios } = await render();
    radios().find((radio) => radio.value === 'flame')!.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe('flame');
    expect(radios().find((radio) => radio.checked)!.value).toBe('flame');
  });

  it('CA-5 : toutes les icônes forment un seul groupe de choix (flèches et Tab natifs)', async () => {
    const { fixture, radios } = await render();
    expect(new Set(radios().map((radio) => radio.name)).size).toBe(1);
    expect((fixture.nativeElement as HTMLElement).querySelector('lc-icon-picker')!.getAttribute('role')).toBe('radiogroup');
  });

  it('CA-6 : families restreint la grille (le test statique des imports est dans packages/tokens/lib/forms-imports.static.test.mjs)', async () => {
    const { fixture, radios } = await render();
    fixture.componentInstance.families.set(['water']);
    await fixture.whenStable();
    expect(radios().map((radio) => radio.value)).toEqual(['droplet', 'droplets']);
  });

  it('une value posée de l\'extérieur coche le bon radio', async () => {
    const { fixture, radios } = await render();
    fixture.componentInstance.value.set('zap');
    await fixture.whenStable();
    expect(radios().filter((radio) => radio.checked).map((radio) => radio.value)).toEqual(['zap']);
  });

  it('disabled : radios désactivés, valeur inchangée', async () => {
    const { fixture, radios } = await render();
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    expect(radios().every((radio) => radio.disabled)).toBe(true);
    radios()[0].click();
    expect(fixture.componentInstance.value()).toBeNull();
  });
});
