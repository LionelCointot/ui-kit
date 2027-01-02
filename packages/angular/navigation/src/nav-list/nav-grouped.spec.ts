import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterLink, provideRouter } from '@angular/router';
import { LcNavRegistry } from '@lionelcointot/ui-angular';
import { LcNavGroupComponent } from '../nav-group/nav-group.component';
import { LcNavItemComponent } from './nav-item.component';
import { LcNavListComponent } from './nav-list.component';

@Component({ template: '' })
class BlankComponent {}

@Component({
  imports: [LcNavListComponent, LcNavGroupComponent, LcNavItemComponent, RouterLink],
  template: `
    <lc-nav-list variant="grouped" [opensPage]="phone()">
      <lc-nav-group label="Compte">
        <a lcNavItem routerLink="/look" icon="sun" value="Claire">Apparence</a>
        <a lcNavItem routerLink="/alerts">Alertes</a>
      </lc-nav-group>
      <lc-nav-group label="Application"><a lcNavItem routerLink="/language">Langue</a></lc-nav-group>
    </lc-nav-list>`,
})
class HostComponent {
  readonly phone = signal(false);
}

describe('lc-nav-list variant="grouped" (réglages en touches)', () => {
  let release: (() => void) | undefined;
  const setup = async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'look', component: BlankComponent },
          { path: 'alerts', loadComponent: () => new Promise<typeof BlankComponent>((resolve) => (release = () => resolve(BlankComponent))) },
          { path: 'language', component: BlankComponent },
        ]),
      ],
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/look');
    const fixture = TestBed.createComponent(HostComponent);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    return { router, fixture, root, rows: [...root.querySelectorAll<HTMLElement>('.lc-nav-item')] };
  };
  const down = (rows: HTMLElement[]) => rows.map((row) => (row.matches('.lc-nav-item--active, .lc-nav-item--opening') ? 'x' : '.')).join('');

  it('CA-26 : la ligne choisie reste enfoncée pendant que sa page arrive, puis l’ancienne remonte ; aucun fond ne glisse', async () => {
    const { router, fixture, root, rows } = await setup();
    expect(down(rows)).toBe('x..');
    const arrived = router.navigateByUrl('/alerts');
    await vi.waitFor(() => expect(release).toBeDefined());
    fixture.detectChanges();
    expect(down(rows)).toBe('xx.');
    expect(rows[1].hasAttribute('aria-current')).toBe(false);
    release!();
    await arrived;
    await fixture.whenStable();
    expect(down(rows)).toBe('.x.');
    expect(rows[1].getAttribute('aria-current')).toBe('page');
    expect(root.querySelector('.lc-nav-list__indicator')!.classList).toContain('lc-nav-list__indicator--hidden');
  });

  it('CA-28 : au téléphone, flèche sur chaque ligne et aucune touche tenue pendant que la page s’ouvre', async () => {
    const { router, fixture, root, rows } = await setup();
    expect(root.querySelectorAll('.lc-nav-item__chevron')).toHaveLength(0);
    fixture.componentInstance.phone.set(true);
    await router.navigateByUrl('/language');
    void router.navigateByUrl('/alerts');
    await vi.waitFor(() => expect(router.currentNavigation()).not.toBeNull());
    fixture.detectChanges();
    expect(root.querySelectorAll('.lc-nav-item__chevron')).toHaveLength(3);
    expect(rows[1].classList).not.toContain('lc-nav-item--opening');
    release?.();
  });

  it('CA-29 : les flèches, Début et Fin passent d’une ligne à l’autre, groupes compris ; la valeur fait partie du nom', async () => {
    const { rows } = await setup();
    const press = (key: string) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      document.activeElement!.dispatchEvent(event);
      return event.defaultPrevented;
    };
    rows[0].focus();
    press('ArrowDown');
    press('ArrowDown');
    expect(document.activeElement).toBe(rows[2]);
    press('ArrowDown');
    expect(document.activeElement).toBe(rows[2]);
    press('Home');
    expect(document.activeElement).toBe(rows[0]);
    expect(press('Tab')).toBe(false);
    expect(rows[0].textContent).toContain('Claire');
  });

  it('ses lignes ne sont pas des rubriques de l’application, et ne se tirent pas comme un lien', async () => {
    const { rows } = await setup();
    expect(TestBed.inject(LcNavRegistry).items()).toEqual([]);
    expect(rows.every((row) => row.getAttribute('draggable') === 'false')).toBe(true);
  });
});
