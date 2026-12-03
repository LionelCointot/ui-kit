import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { LcNavSubItem } from '../public-api';
import { LcNavItemComponent } from './nav-item.component';
import { LcNavListComponent } from './nav-list.component';

const subs: readonly LcNavSubItem[] = [{ label: 'Tous', routerLink: '/all', children: [{ label: 'Récents', routerLink: '/all/recent' }] }];

@Component({ template: '' })
class BlankComponent {}

@Component({
  imports: [LcNavListComponent, LcNavItemComponent],
  template: `<lc-nav-list subNav="flyout"><button lcNavItem type="button" [subItems]="subs">Docs</button></lc-nav-list>`,
})
class Host { readonly subs = subs; }

describe('forme niveau par niveau : ligne à adresse et enfants', () => {
  it('le bouton __enter ouvre le niveau, le retour rend le focus à ce bouton ; le clic de la rubrique-bouton ouvre le niveau sans panneau', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }));
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: BlankComponent }])] });
    const fixture = TestBed.createComponent(Host);
    const root = fixture.nativeElement as HTMLElement;
    const settle = async () => { await fixture.whenStable(); await new Promise((r) => setTimeout(r, 0)); await fixture.whenStable(); };
    await settle();
    root.querySelector<HTMLElement>('button[lcnavitem]')!.click();
    await settle();
    expect(root.querySelector('.lc-nav-list--level')).not.toBeNull();
    expect(document.querySelector('[role="menu"]')).toBeNull();
    const enter = root.querySelector<HTMLElement>('.lc-nav-sub-item__enter')!;
    expect(enter.previousElementSibling?.tagName).toBe('A');
    enter.click();
    await settle();
    expect(root.querySelector('.lc-nav-list__back')!.textContent).toContain('Tous');
    root.querySelector<HTMLElement>('.lc-nav-list__back')!.click();
    await settle();
    expect(document.activeElement).toBe(root.querySelector('.lc-nav-sub-item__enter'));
    vi.unstubAllGlobals();
  });
});
