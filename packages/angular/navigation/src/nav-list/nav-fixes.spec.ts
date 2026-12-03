import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import type { LcNavSubItem } from '../public-api';
import { LcNavItemComponent } from './nav-item.component';
import { LcNavListComponent } from './nav-list.component';

@Component({ template: '' })
class BlankComponent {}

const action = vi.fn();

@Component({
  imports: [LcNavListComponent, LcNavItemComponent],
  template: `
    <lc-nav-list subNav="flyout">
      <button lcNavItem type="button" [subItems]="a()">Alpha</button>
      <button lcNavItem type="button" [subItems]="b">Bravo</button>
    </lc-nav-list>
  `,
})
class Host {
  readonly a = signal<readonly LcNavSubItem[]>([{ label: 'A1', routerLink: '/a1' }, { label: 'Fait', action, children: [{ label: 'Enfant', routerLink: '/enfant' }] }]);
  readonly b: readonly LcNavSubItem[] = [{ label: 'B1', routerLink: '/b1' }];
}

describe('sous-rubriques du menu : correctifs de revue', () => {
  async function mount(wide: boolean) {
    // Largeur simulée : le test navigateur couvre la vraie requête.
    vi.stubGlobal('matchMedia', () => ({ matches: wide, addEventListener: () => undefined, removeEventListener: () => undefined }));
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: BlankComponent }])] });
    const fixture = TestBed.createComponent(Host);
    const root = fixture.nativeElement as HTMLElement;
    const settle = async () => { await fixture.whenStable(); await new Promise((r) => setTimeout(r, 0)); await fixture.whenStable(); };
    await settle();
    const rubric = (label: string) => [...root.querySelectorAll<HTMLElement>('button[lcnavitem]')].find((e) => e.textContent?.includes(label))!;
    const labels = () => [...document.querySelectorAll('[role="menu"]')].map((m) => m.getAttribute('aria-label'));
    return { fixture, root, settle, rubric, labels };
  }

  afterEach(() => { vi.unstubAllGlobals(); action.mockClear(); document.body.replaceChildren(); });

  it('un seul chemin ouvert dans la liste : ouvrir le panneau d\'une rubrique ferme celui d\'une autre', async () => {
    const { settle, rubric, labels } = await mount(true);
    rubric('Alpha').click();
    await settle();
    expect(labels()).toEqual(['Alpha']);
    rubric('Bravo').click();
    await settle();
    expect(labels()).toEqual(['Bravo']);
  });

  it('les sous-rubriques qui changent pendant qu\'un panneau est ouvert s\'affichent', async () => {
    const { fixture, settle, rubric } = await mount(true);
    rubric('Alpha').click();
    await settle();
    expect(document.querySelectorAll('.lc-nav-panel .lc-nav-sub-item')).toHaveLength(2);
    fixture.componentInstance.a.set([{ label: 'Seul', routerLink: '/seul' }]);
    await settle();
    const rows = [...document.querySelectorAll('.lc-nav-panel .lc-nav-sub-item')].map((e) => e.textContent?.trim());
    expect(rows).toEqual(['Seul']);
  });

  it('ligne qui a une action et des enfants, panneau : l\'action s\'exécute une fois et tout se ferme', async () => {
    const { settle, rubric } = await mount(true);
    rubric('Alpha').click();
    await settle();
    [...document.querySelectorAll<HTMLElement>('.lc-nav-panel .lc-nav-sub-item')].find((e) => e.textContent?.includes('Fait'))!.click();
    await settle();
    expect(action).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll('[role="menu"]')).toHaveLength(0);
  });

  it('ligne qui a une action et des enfants, niveau par niveau : l\'action s\'exécute, on n\'entre pas dans le niveau', async () => {
    const { root, settle, rubric } = await mount(false);
    rubric('Alpha').click();
    await settle();
    [...root.querySelectorAll<HTMLElement>('.lc-nav-list__sub-list .lc-nav-sub-item')].find((e) => e.textContent?.includes('Fait'))!.click();
    await settle();
    expect(action).toHaveBeenCalledTimes(1);
    expect(root.querySelector('.lc-nav-list__back')!.textContent).toContain('Alpha');
  });

  it('page changée alors que le focus est dans le niveau : le focus revient à la flèche de la rubrique', async () => {
    const { root, settle, rubric } = await mount(false);
    rubric('Alpha').click();
    await settle();
    expect(document.activeElement).toBe(root.querySelector('.lc-nav-list__back'));
    await TestBed.inject(Router).navigateByUrl('/ailleurs');
    await settle();
    expect(root.querySelector('.lc-nav-list--level')).toBeNull();
    expect(document.activeElement).toBe(rubric('Alpha').nextElementSibling);
  });

  it('page changée alors que le focus est ailleurs : le focus ne bouge pas', async () => {
    const { root, settle, rubric } = await mount(false);
    rubric('Alpha').click();
    await settle();
    const other = document.createElement('button');
    document.body.append(other);
    other.focus();
    await TestBed.inject(Router).navigateByUrl('/ailleurs');
    await settle();
    expect(root.querySelector('.lc-nav-list--level')).toBeNull();
    expect(document.activeElement).toBe(other);
  });
});
