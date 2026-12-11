import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { LcNavGroupComponent } from '../nav-group/nav-group.component';
import { LcNavItemComponent } from './nav-item.component';
import { LcNavListComponent } from './nav-list.component';

// Acceptation T5 de docs/specs/2026-12-textes-longs-et-alignement.md (CA-4, CA-10, CA-15), écrite avant le code : rouge attendu. Défilement et largeur de pastille : tools/qa/textes-longs-browser.mjs.
const LABEL = 'Assemblées générales et résolutions de la copropriété';
const GROUP = 'Documents de la copropriété et de ses prestataires';

@Component({
  imports: [LcNavListComponent, LcNavItemComponent, LcNavGroupComponent],
  template: `
    <lc-nav-list>
      <lc-nav-group label="${GROUP}">
        <a lcNavItem href="#a" icon="settings" badge="12">${LABEL}</a>
        <button lcNavItem type="button">Action</button>
      </lc-nav-group>
      <lc-nav-group label="${GROUP}" [collapsible]="true" />
    </lc-nav-list>
  `,
})
class Host {}

async function render() {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('lcNavItem et lcNavGroup : libellés coupés (T5)', () => {
  it('CA-10 le libellé d\'une entrée est un lcTruncate, texte entier ; la pastille reste hors du texte coupé', async () => {
    const root = await render();
    const label = root.querySelector('a[lcNavItem] .lc-nav-item__label.lc-truncate, a[lcNavItem] .lc-nav-item__label .lc-truncate')!;
    expect(label.textContent!.trim()).toBe(LABEL);
    expect(label.textContent).not.toContain('12');
    expect(root.querySelector('a[lcNavItem] .lc-nav-item__badge')!.textContent).toBe('12');
  });

  it('CA-10 le titre d\'un groupe (simple ou repliable) est un lcTruncate, texte entier', async () => {
    const root = await render();
    const labels = Array.from(root.querySelectorAll('.lc-nav-group__label'));
    expect(labels.length).toBe(2);
    for (const l of labels) expect((l.matches('.lc-truncate') ? l : l.querySelector('.lc-truncate'))!.textContent!.trim()).toBe(GROUP);
  });

  it('CA-4 la zone est l\'entrée elle-même (lien ou bouton)', async () => {
    const root = await render();
    expect(root.querySelector('a[lcNavItem]')!.hasAttribute('data-lc-truncate-zone')).toBe(true);
    expect(root.querySelector('button[lcNavItem]')!.hasAttribute('data-lc-truncate-zone')).toBe(true);
  });

  it('CA-4 la zone du titre d\'un groupe repliable est son bouton', async () => {
    const root = await render();
    expect(root.querySelector('button.lc-nav-group__toggle')!.hasAttribute('data-lc-truncate-zone')).toBe(true);
  });
});
