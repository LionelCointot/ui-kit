import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { LcActivityFeedComponent } from './activity-feed.component';
import { LcActivityItemComponent } from './activity-item.component';

// Acceptation T6b de docs/specs/2026-12-textes-longs-et-alignement.md (CA-12, CA-15), écrite avant le code : rouge attendu. Géométrie : tools/qa/textes-longs-browser.mjs.
const HEADING = 'Assemblée générale extraordinaire de la copropriété Les Tilleuls, résolution sur le ravalement des façades';

@Component({
  imports: [LcActivityFeedComponent, LcActivityItemComponent],
  template: `<ol lcActivityFeed><li lcActivityItem heading="${HEADING}" date="12 mars"><span class="payload">Texte de l'événement</span></li></ol>`,
})
class Host {}

describe('lc-activity-feed : titre coupé (T6b)', () => {
  it('CA-12 le titre est un span lcTruncate qui porte le texte entier (CA-15)', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const span = (fixture.nativeElement as HTMLElement).querySelector('.lc-activity-item__heading span.lc-truncate, span.lc-activity-item__heading.lc-truncate');
    expect(span).not.toBeNull();
    expect(span!.textContent).toBe(HEADING);
  });

  it('CA-12 le texte de l\'événement n\'est pas coupé', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.payload')!.closest('.lc-truncate')).toBeNull();
  });
});
