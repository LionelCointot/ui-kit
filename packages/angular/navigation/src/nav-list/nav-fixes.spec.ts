import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import type { LcNavSubItem } from '../public-api';
import { LcNavItemComponent } from './nav-item.component';
import { LcNavListComponent } from './nav-list.component';
import { LC_NAV_SUB_OPEN_DELAY_MS, LcNavTrigger } from './nav-sub';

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

  it('menu détruit pendant l\'attente du survol : rien ne s\'ouvre ensuite', async () => {
    const { fixture, rubric, settle } = await mount(true);
    const open = vi.spyOn(LcNavTrigger.prototype, 'open').mockImplementation(() => undefined);
    rubric('Alpha').dispatchEvent(Object.assign(new Event('pointerenter'), { pointerType: 'mouse' }));
    fixture.destroy();
    await new Promise((resolve) => setTimeout(resolve, LC_NAV_SUB_OPEN_DELAY_MS + 50));
    await settle().catch(() => undefined);
    expect(open).not.toHaveBeenCalled();
    open.mockRestore();
  });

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

@Component({
  imports: [LcNavListComponent, LcNavItemComponent],
  template: `
    <ng-template #tpl let-item let-icons="icons"><span class="probe">{{ item.label }}:{{ icons }}</span></ng-template>
    <lc-nav-list subNav="flyout" [subItemTemplate]="tpl">
      <button lcNavItem type="button" [subItems]="mixed">Mixte</button>
      <button lcNavItem type="button" [subItems]="plain">Nu</button>
    </lc-nav-list>
  `,
})
class IconsHost {
  readonly mixed: readonly LcNavSubItem[] = [{ label: 'Avec', icon: 'home', routerLink: '/a' }, { label: 'Sans', routerLink: '/b' }];
  readonly plain: readonly LcNavSubItem[] = [{ label: 'Rien', routerLink: '/c' }];
}

describe('gabarit de ligne : réserve d\'icône du niveau', () => {
  afterEach(() => { vi.unstubAllGlobals(); document.body.replaceChildren(); });

  it('le contexte dit si une ligne du niveau a une icône, pour que l\'application aligne les libellés', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }));
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: BlankComponent }])] });
    const fixture = TestBed.createComponent(IconsHost);
    const settle = async () => { await fixture.whenStable(); await new Promise((r) => setTimeout(r, 0)); await fixture.whenStable(); };
    await settle();
    const probes = () => [...document.querySelectorAll('.lc-nav-panel .probe')].map((e) => e.textContent);
    const rubric = (label: string) => [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('button[lcnavitem]')].find((e) => e.textContent?.includes(label))!;
    rubric('Mixte').click();
    await settle();
    expect(probes()).toEqual(['Avec:true', 'Sans:true']);
    rubric('Nu').click();
    await settle();
    expect(probes()).toEqual(['Rien:false']);
  });
});

@Component({
  imports: [LcNavListComponent, LcNavItemComponent],
  template: `
    <lc-nav-list subNav="flyout" class="un"><button lcNavItem type="button" [subItems]="kids">{{ title() }}</button></lc-nav-list>
    <lc-nav-list subNav="flyout" class="deux"><button lcNavItem type="button" [subItems]="kids">Autre</button></lc-nav-list>
  `,
})
class TwoListsHost {
  readonly title = signal('Premier');
  readonly kids: readonly LcNavSubItem[] = [{ label: 'K1', routerLink: '/k1' }];
}

describe('flèche des sous-rubriques : plusieurs listes et libellé changeant', () => {
  async function mount() {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }));
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: BlankComponent }])] });
    const fixture = TestBed.createComponent(TwoListsHost);
    const settle = async () => { await fixture.whenStable(); await new Promise((r) => setTimeout(r, 0)); await fixture.whenStable(); };
    await settle();
    return { fixture, settle, root: fixture.nativeElement as HTMLElement };
  }
  afterEach(() => { vi.unstubAllGlobals(); document.body.replaceChildren(); });

  it('un seul chemin ouvert pour toute la page : ouvrir une rubrique d\'une autre liste ferme la première', async () => {
    const { settle, root } = await mount();
    const rubric = (list: string) => root.querySelector<HTMLElement>(`.${list} button[lcnavitem]`)!;
    rubric('un').click();
    await settle();
    expect([...document.querySelectorAll('[role="menu"]')].map((m) => m.getAttribute('aria-label'))).toEqual(['Premier']);
    rubric('deux').click();
    await settle();
    expect([...document.querySelectorAll('[role="menu"]')].map((m) => m.getAttribute('aria-label'))).toEqual(['Autre']);
  });

  it('le nom de la flèche suit le libellé de la rubrique quand il change seul', async () => {
    const { fixture, settle, root } = await mount();
    const arrow = () => root.querySelector('.un .lc-nav-item__arrow')!.getAttribute('aria-label');
    const before = arrow();
    expect(before).toContain('Premier');
    fixture.componentInstance.title.set('Renommé');
    await settle();
    expect(arrow()).toContain('Renommé');
  });
});
