import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, RouterLink } from '@angular/router';
import { LcNavRegistry } from '@lionelcointot/ui-angular';
import { LcNavItemComponent } from './nav-item.component';
import { LcNavListComponent } from './nav-list.component';

// Acceptation de docs/specs/2026-12-sous-rubriques-du-menu.md, CA-1 : le DOM d'aujourd'hui, relevé sur la branche avant tout code (commit « test: » de ce fichier), doit rester le même.
// Comparaison : innerHTML sans commentaires (les ancres `<!--container-->` ne sont pas du balisage), sans attributs d'encapsulation `_nghost-*` / `_ngcontent-*`, corps des SVG d'icône réduit.
const subs = [{ label: 'Brouillons', children: [{ label: 'En cours', routerLink: '/docs/drafts' }] }];

const norm = (el: HTMLElement) =>
  el.innerHTML.replace(/<!--[\s\S]*?-->/g, '').replace(/ _ng(?:host|content)-[\w-]+=""/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '<svg></svg>');

// DOM de référence mis à jour pour la spec 2026-12-textes-longs-et-alignement (passe 1, CA-4 et CA-10) : zone de survol `data-lc-truncate-zone` sur l'entrée, libellé coupé par `lcTruncate`. Le reste du DOM est inchangé.
const ICON = '<lc-icon class="lc-icon lc-nav-item__icon" aria-hidden="true"><svg></svg></lc-icon>';
const LINK = (indicated: boolean) => `<a data-lc-truncate-zone="" lcnavitem="" routerlink="/docs" icon="landmark" class="lc-nav-item${indicated ? ' lc-nav-item--indicated' : ''}" href="/docs">${ICON}<span data-lc-truncate-own="" lctruncate="" class="lc-truncate lc-nav-item__label">Documents</span></a>`;
const BUTTON = (indicated: boolean) => `<button data-lc-truncate-zone="" lcnavitem="" type="button" icon="settings" class="lc-nav-item${indicated ? ' lc-nav-item--indicated' : ''}">${ICON}<span data-lc-truncate-own="" lctruncate="" class="lc-truncate lc-nav-item__label">Réglages</span></button>`;
const LIST = `<lc-nav-list class="lc-nav-list lc-nav-list--ready"><span aria-hidden="true" class="lc-nav-list__indicator lc-nav-list__indicator--hidden"><span class="lc-nav-list__stretch"></span></span>${LINK(true)}${BUTTON(true)}</lc-nav-list>`;
const BARE = `${LINK(false)}${BUTTON(false)}`;

@Component({ template: '' })
class BlankComponent {}

@Component({
  imports: [LcNavListComponent, LcNavItemComponent, RouterLink],
  template: `<lc-nav-list [subNav]="'flyout'"><a lcNavItem routerLink="/docs" icon="landmark">Documents</a><button lcNavItem type="button" icon="settings">Réglages</button></lc-nav-list>`,
})
class FlyoutWithoutSubItemsHost {}

@Component({
  imports: [LcNavListComponent, LcNavItemComponent, RouterLink],
  template: `<lc-nav-list [subNav]="'page'"><a lcNavItem routerLink="/docs" icon="landmark" [subItems]="subs">Documents</a><button lcNavItem type="button" icon="settings" [subItems]="subs">Réglages</button></lc-nav-list>`,
})
class PageWithSubItemsHost { readonly subs = subs; }

@Component({
  imports: [LcNavListComponent, LcNavItemComponent, RouterLink],
  template: `<lc-nav-list><a lcNavItem routerLink="/docs" icon="landmark" [subItems]="subs">Documents</a><button lcNavItem type="button" icon="settings" [subItems]="subs">Réglages</button></lc-nav-list>`,
})
class DefaultModeWithSubItemsHost { readonly subs = subs; }

@Component({
  imports: [LcNavItemComponent, RouterLink],
  template: `<a lcNavItem routerLink="/docs" icon="landmark" [subItems]="subs">Documents</a><button lcNavItem type="button" icon="settings" [subItems]="subs">Réglages</button>`,
})
class OutsideListHost { readonly subs = subs; }

async function render(host: new () => unknown) {
  TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: BlankComponent }])] });
  const fixture = TestBed.createComponent(host);
  await fixture.whenStable();
  return fixture;
}

describe('CA-1 : le DOM d\'aujourd\'hui ne change pas', () => {
  it('CA-1a : liste en mode flyout, rubriques sans subItems : même HTML', async () => {
    expect(norm((await render(FlyoutWithoutSubItemsHost)).nativeElement)).toBe(LIST);
  });

  it('CA-1b : liste en mode page (explicite ou par défaut), rubriques avec subItems : même HTML', async () => {
    expect(norm((await render(PageWithSubItemsHost)).nativeElement)).toBe(LIST);
    TestBed.resetTestingModule();
    expect(norm((await render(DefaultModeWithSubItemsHost)).nativeElement)).toBe(LIST);
  });

  it('CA-1c : hors d\'une lc-nav-list, rubriques avec subItems : même HTML', async () => {
    expect(norm((await render(OutsideListHost)).nativeElement)).toBe(BARE);
  });

  it('CA-1d : le registre ne reçoit que les rubriques de niveau 0, jamais une sous-rubrique', async () => {
    await render(PageWithSubItemsHost);
    expect(TestBed.inject(LcNavRegistry).items().map((i) => [i.label, i.url])).toEqual([['Documents', '/docs']]);
    TestBed.resetTestingModule();
    await render(FlyoutWithoutSubItemsHost);
    expect(TestBed.inject(LcNavRegistry).items().map((i) => i.label)).toEqual(['Documents']);
  });
});
