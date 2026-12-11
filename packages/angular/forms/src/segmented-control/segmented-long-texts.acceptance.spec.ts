import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { LcSegmentedControlComponent } from './segmented-control.component';

// Acceptation T3 de docs/specs/2026-12-textes-longs-et-alignement.md (CA-10, CA-15), écrite avant le code : rouge attendu. Largeurs égales : tools/qa/textes-longs-browser.mjs.
const LABELS = ['Répartition par lot et par bâtiment', 'Cumul depuis le début de l’exercice', 'Court'];

@Component({ imports: [LcSegmentedControlComponent], template: '<lc-segmented-control ariaLabel="Vue" [options]="options" [value]="\'a\'" />' })
class Host {
  readonly options = LABELS.map((label, i) => ({ value: 'abc'[i], label }));
}

describe('lc-segmented-control : libellés coupés (T3)', () => {
  it('CA-10 chaque libellé est un span lcTruncate, texte entier', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const spans = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button[role="radio"] span.lc-truncate'));
    expect(spans.map((s) => s.textContent!.trim())).toEqual(LABELS);
  });
});
