import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { LcBadgeComponent } from './badge.component';

// Acceptation T3 de docs/specs/2026-12-textes-longs-et-alignement.md (CA-9, CA-15), écrite avant le code : rouge attendu. Largeur et bord droit : tools/qa/textes-longs-browser.mjs.
const LONG = 'Résolution votée à la majorité de l’article 25';

@Component({
  imports: [LcBadgeComponent],
  template: `
    <lc-badge id="flat">${LONG}</lc-badge>
    <lc-badge id="solid" fillMode="solid" themeColor="primary">${LONG}</lc-badge>
    <lc-badge id="status" status="success">${LONG}</lc-badge>
  `,
})
class Host {}

describe('lc-badge : texte coupé (T3)', () => {
  it.each(['flat', 'solid', 'status'])('CA-9 mode %s : un span lcTruncate porte le texte entier', async (id) => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const badge = (fixture.nativeElement as HTMLElement).querySelector(`#${id}`)!;
    const span = badge.querySelector('span.lc-truncate');
    expect(span).not.toBeNull();
    expect(span!.textContent!.trim()).toBe(LONG);
    expect(badge.textContent).toContain(LONG);
  });
});
