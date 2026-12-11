import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { LcCardComponent, LcCardHeaderComponent, LcCardLinkDirective } from '../public-api';

// Acceptation T2 de docs/specs/2026-12-textes-longs-et-alignement.md (CA-5, CA-4 pour les cartes, CA-15), écrite avant le code : rouge attendu.
// Géométrie et défilement réels : tools/qa/textes-longs-browser.mjs.
const TITLE = 'Assemblée générale extraordinaire de la copropriété Les Tilleuls';
const SUBTITLE = 'Résolution sur le ravalement des façades et la toiture';

@Component({
  imports: [LcCardComponent, LcCardHeaderComponent, LcCardLinkDirective],
  template: `
    <lc-card id="plain" [collapsible]="collapsible()">
      <lc-card-header title="${TITLE}" subtitle="${SUBTITLE}" [headingLevel]="level()" />
      @if (linked()) {
        <a lcCardLink href="#x">Ouvrir</a>
      }
    </lc-card>
  `,
})
class HostComponent {
  readonly collapsible = signal(false);
  readonly linked = signal(false);
  readonly level = signal<2 | 3 | 4>(2);
}

async function render(init: (h: HostComponent) => void = () => undefined) {
  const fixture = TestBed.createComponent(HostComponent);
  init(fixture.componentInstance);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  return { fixture, root, card: root.querySelector('lc-card') as HTMLElement };
}
const cut = (root: HTMLElement, selector: string) => root.querySelector<HTMLElement>(`${selector} span.lc-truncate, span.lc-truncate${selector}`);

describe('lc-card-header : textes coupés (T2)', () => {
  it.each([[2], [3], [4]] as const)('CA-5 titre de niveau %i : un span lcTruncate porte le titre entier', async (level) => {
    const { root } = await render((h) => h.level.set(level));
    const span = cut(root, '.lc-card-header__title');
    expect(span).not.toBeNull();
    expect(span!.textContent).toBe(TITLE);
  });

  it('CA-5 sous-titre : un span lcTruncate porte le texte entier', async () => {
    const { root } = await render();
    expect(cut(root, '.lc-card-header__subtitle')!.textContent).toBe(SUBTITLE);
  });

  it('CA-5 carte repliable : le titre du bouton de repli est un span lcTruncate', async () => {
    const { root } = await render((h) => h.collapsible.set(true));
    const span = root.querySelector('button.lc-card-header__toggle span.lc-truncate');
    expect(span!.textContent).toBe(TITLE);
  });

  it('CA-15 le titre entier reste dans le texte de l\'en-tête', async () => {
    const { root } = await render();
    expect(root.querySelector('lc-card-header')!.textContent).toContain(TITLE);
    expect(root.querySelector('lc-card-header')!.textContent).toContain(SUBTITLE);
  });
});

describe('lc-card : zone de déclenchement (T2)', () => {
  it('CA-4 carte cliquable : l\'hôte lc-card--linked porte data-lc-truncate-zone', async () => {
    const { card } = await render((h) => h.linked.set(true));
    expect(card.classList).toContain('lc-card--linked');
    expect(card.hasAttribute('data-lc-truncate-zone')).toBe(true);
  });

  it('CA-4 carte sans lien : pas de zone sur l\'hôte (le texte est sa propre zone)', async () => {
    const { card } = await render();
    expect(card.hasAttribute('data-lc-truncate-zone')).toBe(false);
  });

  it('CA-4 l\'ancre retirée après coup : la zone disparaît', async () => {
    const { fixture, card } = await render((h) => h.linked.set(true));
    fixture.componentInstance.linked.set(false);
    await fixture.whenStable();
    expect(card.hasAttribute('data-lc-truncate-zone')).toBe(false);
  });

  it('CA-4 carte repliable : le bouton de repli est la zone', async () => {
    const { root, card } = await render((h) => h.collapsible.set(true));
    expect(root.querySelector('button.lc-card-header__toggle')!.hasAttribute('data-lc-truncate-zone')).toBe(true);
    expect(card.hasAttribute('data-lc-truncate-zone')).toBe(false);
  });
});
