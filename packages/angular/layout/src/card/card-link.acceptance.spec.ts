import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LcCardComponent, LcCardLinkDirective } from '../public-api';

// Acceptation de docs/specs/2026-12-carte-cliquable.md (CA-1, CA-5, CA-7 pour l'import), écrite avant le code : rouge attendu (LcCardLinkDirective absente).
// Navigateur (CA-2, CA-3, CA-4, CA-6, CA-8) : tools/qa/card-link-browser.mjs. Statique (CA-7) : tools/qa/card-link.static.test.mjs.
// Attendu du gabarit : la flèche est `<lc-icon name="chevron-right" aria-hidden="true">` avec `name` en attribut statique, comme `lc-kpi-card`.

@Component({
  imports: [LcCardComponent, LcCardLinkDirective],
  template: `
    <lc-card>
      <p>Contenu</p>
      @if (linked()) {
        <a lcCardLink href="/x" [attr.aria-label]="label()">{{ text() }}</a>
      }
    </lc-card>
  `,
})
class HostComponent {
  readonly linked = signal(true);
  readonly text = signal('Ouvrir');
  readonly label = signal<string | null>(null);
}

async function render(init: (h: HostComponent) => void = () => undefined) {
  const fixture = TestBed.createComponent(HostComponent);
  init(fixture.componentInstance);
  await fixture.whenStable();
  const card = (fixture.nativeElement as HTMLElement).querySelector('lc-card') as HTMLElement;
  return { fixture, card };
}

describe('lc-card avec a[lcCardLink]', () => {
  afterEach(() => vi.restoreAllMocks());

  it('CA-1 avec l\'ancre : classe lc-card--linked et flèche chevron-right masquée aux lecteurs d\'écran', async () => {
    const { card } = await render();
    expect(card.classList).toContain('lc-card--linked');
    const icons = card.querySelectorAll('lc-icon');
    expect(icons.length).toBe(1);
    expect(icons[0].getAttribute('name')).toBe('chevron-right');
    expect(icons[0].getAttribute('aria-hidden')).toBe('true');
    expect(card.querySelector('a[lcCardLink]')!.getAttribute('href')).toBe('/x');
  });

  it('CA-1 sans l\'ancre : ni la classe ni la flèche', async () => {
    const { card } = await render((h) => h.linked.set(false));
    expect(card.classList).not.toContain('lc-card--linked');
    expect(card.querySelector('lc-icon')).toBeNull();
  });

  it('CA-1 l\'ancre retirée après coup : la classe et la flèche disparaissent', async () => {
    const { fixture, card } = await render();
    fixture.componentInstance.linked.set(false);
    await fixture.whenStable();
    expect(card.classList).not.toContain('lc-card--linked');
    expect(card.querySelector('lc-icon')).toBeNull();
  });

  it('CA-5 ancre sans texte ni aria-label : un seul avertissement console, même après d\'autres rendus', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { fixture } = await render((h) => h.text.set(''));
    fixture.componentInstance.linked.set(true);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('CA-5 ancre au texte d\'espaces seulement : avertissement (aucun nom)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render((h) => h.text.set('   '));
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('CA-5 avec un texte : aucun avertissement', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render();
    expect(warn).not.toHaveBeenCalled();
  });

  it('CA-5 avec un aria-label et sans texte : aucun avertissement', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render((h) => { h.text.set(''); h.label.set('Ouvrir le projet Atlas'); });
    expect(warn).not.toHaveBeenCalled();
  });

  it('CA-5 jamais d\'exception pour une ancre sans nom', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await expect(render((h) => h.text.set(''))).resolves.toBeDefined();
  });
});
