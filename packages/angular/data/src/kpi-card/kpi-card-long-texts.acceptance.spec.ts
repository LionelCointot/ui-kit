import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { LcKpiCardComponent } from './kpi-card.component';

// Acceptation T3 de docs/specs/2026-12-textes-longs-et-alignement.md (CA-8, CA-15), écrite avant le code : rouge attendu. Géométrie : tools/qa/textes-longs-browser.mjs.
const LABEL = 'Charges courantes de l’exercice précédent, hors travaux votés';
const HINT = 'Comparé au budget prévisionnel adopté en assemblée générale';

async function render() {
  const fixture = TestBed.createComponent(LcKpiCardComponent);
  fixture.componentRef.setInput('label', LABEL);
  fixture.componentRef.setInput('hint', HINT);
  fixture.componentRef.setInput('valueText', '1 234 567 890 euros');
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('lc-kpi-card : textes coupés (T3)', () => {
  it('CA-8 le libellé est dans un lcTruncate, texte entier', async () => {
    const card = await render();
    const cut = card.querySelector('.lc-kpi-card__label.lc-truncate, .lc-kpi-card__label .lc-truncate');
    expect(cut!.textContent!.trim()).toBe(LABEL);
  });

  it('CA-8 le détail (hint) est dans un lcTruncate, texte entier', async () => {
    const card = await render();
    const cut = card.querySelector('.lc-kpi-card__hint.lc-truncate, .lc-kpi-card__hint .lc-truncate');
    expect(cut!.textContent!.trim()).toBe(HINT);
  });

  it('CA-8 la valeur n\'est jamais coupée : aucun lcTruncate sur ni dans la valeur, texte intact', async () => {
    const value = (await render()).querySelector('.lc-kpi-card__value')!;
    expect(value.matches('.lc-truncate')).toBe(false);
    expect(value.querySelector('.lc-truncate')).toBeNull();
    expect(value.textContent).toBe('1 234 567 890 euros');
  });
});
