import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { LC_REVEAL_ERROR, type LcRevealErrorDetail } from '@lionelcointot/ui-angular';
import { LcCardComponent, LcCardHeaderComponent } from '../public-api';

// Acceptation de docs/specs/2026-12-erreur-de-formulaire.md (CA-12 et contrat de 1.2 pour lc-card), écrite avant le code : rouge attendu (lc-card n'écoute pas lc-reveal-error).
// Le conteneur est testé seul : l'événement est envoyé à la main depuis un champ de son contenu (la directive de forms n'est pas importée).

@Component({
  imports: [LcCardComponent, LcCardHeaderComponent],
  template: `
    <lc-card id="outer" collapsible [(expanded)]="outer"><lc-card-header title="Extérieure" />
      <lc-card id="inner" collapsible [(expanded)]="inner"><lc-card-header title="Intérieure" /><input id="deep" aria-invalid="true" /></lc-card>
      <input id="shallow" aria-invalid="true" />
    </lc-card>
    <lc-card id="fixed" [expanded]="false"><input id="fixedInput" aria-invalid="true" /></lc-card>`,
})
class HostComponent {
  readonly outer = signal(false);
  readonly inner = signal(false);
}

async function mount() {
  const fixture = TestBed.createComponent(HostComponent);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const fire = async (id: string, detail: Partial<LcRevealErrorDetail> = {}) => {
    const event = new CustomEvent<LcRevealErrorDetail>(LC_REVEAL_ERROR, { bubbles: true, detail: { primary: true, opened: false, ...detail } });
    el.querySelector(`#${id}`)!.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  };
  return { host: fixture.componentInstance, el, fire, settle: () => fixture.whenStable() };
}

describe('lc-card et lc-reveal-error', () => {
  it('une carte repliable repliée s\'ouvre (expanded vrai côté application) et met detail.opened à vrai', async () => {
    const { host, fire } = await mount();
    const event = await fire('shallow');
    expect(host.outer()).toBe(true);
    expect(event.detail.opened).toBe(true);
    expect(event.defaultPrevented).toBe(false);
  });

  it('une carte déjà ouverte reste ouverte et laisse detail.opened à faux', async () => {
    const { host, fire, settle } = await mount();
    host.outer.set(true);
    await settle(); // le model() lié du conteneur n'est à jour qu'après la détection
    const event = await fire('shallow');
    expect(host.outer()).toBe(true);
    expect(event.detail.opened).toBe(false);
  });

  it('CA-12 carte imbriquée dans une carte : l\'erreur est dans la carte intérieure, les deux s\'ouvrent (l\'événement n\'est jamais arrêté)', async () => {
    const { host, fire } = await mount();
    const event = await fire('deep', { primary: false });
    expect(host.inner()).toBe(true);
    expect(host.outer()).toBe(true);
    expect(event.detail.opened).toBe(true);
  });

  it('une carte non repliable n\'est pas touchée (expanded inchangé, opened faux)', async () => {
    const { el, fire } = await mount();
    const body = el.querySelector('#fixed .lc-card__body');
    const before = body?.className;
    const event = await fire('fixedInput');
    expect(event.detail.opened).toBe(false);
    expect(el.querySelector('#fixed .lc-card__body')?.className).toBe(before);
  });
});
