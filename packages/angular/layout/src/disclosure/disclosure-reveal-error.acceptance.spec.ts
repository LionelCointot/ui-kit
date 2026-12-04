import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { LC_REVEAL_ERROR, type LcRevealErrorDetail } from '@lionelcointot/ui-angular';
import { LcDisclosureComponent, LcDisclosureGroupDirective } from '../public-api';

// Acceptation de docs/specs/2026-12-erreur-de-formulaire.md (CA-6 et contrat de 1.2 pour lc-disclosure), écrite avant le code : rouge attendu.
// Le conteneur est testé seul : lc-reveal-error est envoyé à la main depuis un champ de la ligne. Les contenus lazy jamais ouverts n'ont pas de champ dans le DOM (hors périmètre).

@Component({
  imports: [LcDisclosureComponent, LcDisclosureGroupDirective],
  template: `
    <div lcDisclosureGroup [exclusive]="exclusive()">
      <lc-disclosure id="da" [(expanded)]="a"><span lcDisclosureSummary>A</span><input id="ia" aria-invalid="true" /></lc-disclosure>
      <lc-disclosure id="db" [(expanded)]="b"><span lcDisclosureSummary>B</span><input id="ib" aria-invalid="true" /></lc-disclosure>
    </div>
    <lc-disclosure id="dz" [(expanded)]="z"><span lcDisclosureSummary>Z</span><input id="iz" aria-invalid="true" /></lc-disclosure>`,
})
class HostComponent {
  readonly exclusive = signal(true);
  readonly a = signal(false);
  readonly b = signal(false);
  readonly z = signal(false);
}

async function mount(exclusive = true) {
  const fixture = TestBed.createComponent(HostComponent);
  fixture.componentInstance.exclusive.set(exclusive);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const fire = async (id: string, primary: boolean) => {
    const event = new CustomEvent<LcRevealErrorDetail>(LC_REVEAL_ERROR, { bubbles: true, detail: { primary, opened: false } });
    el.querySelector(`#${id}`)!.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  };
  return { host: fixture.componentInstance, fire };
}

describe('lc-disclosure et lc-reveal-error', () => {
  it('une ligne seule s\'ouvre, detail.opened vrai, même si primary est faux', async () => {
    const { host, fire } = await mount();
    const event = await fire('iz', false);
    expect(host.z()).toBe(true);
    expect(event.detail.opened).toBe(true);
  });

  it('CA-6 groupe exclusive, erreur dans la première et la deuxième ligne, événements dans l\'ordre du document : seule la première est ouverte à la fin', async () => {
    const { host, fire } = await mount();
    await fire('ia', true);
    await fire('ib', false);
    expect([host.a(), host.b()]).toEqual([true, false]);
  });

  it('groupe exclusive : une ligne non primaire ne s\'ouvre pas et laisse detail.opened à faux', async () => {
    const { host, fire } = await mount();
    const event = await fire('ib', false);
    expect(host.b()).toBe(false);
    expect(event.detail.opened).toBe(false);
  });

  it('groupe non exclusive : les deux lignes en erreur s\'ouvrent', async () => {
    const { host, fire } = await mount(false);
    await fire('ia', true);
    await fire('ib', false);
    expect([host.a(), host.b()]).toEqual([true, true]);
  });
});
