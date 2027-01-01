import { BreakpointObserver } from '@angular/cdk/layout';
import { Location } from '@angular/common';
import { provideLocationMocks, SpyLocation } from '@angular/common/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router, RouterLink, RouterOutlet, type Routes } from '@angular/router';
import { LcNavItemComponent, LcNavListComponent } from '@lionelcointot/ui-angular/navigation';
import { LcPageNav } from './page-nav.service';
import { BehaviorSubject } from 'rxjs';
import { LcPageTransitionsDirective } from './page-transitions.directive';
import { LcAppShellComponent } from '../app-shell/app-shell.component';
import { LcPageComponent } from '../page/page.component';

// Acceptation de docs/specs/2026-12-mouvement-v2.md, T13b (§5.4.3, §6), sous jsdom : ni `Element.animate` ni mise en page, donc seul ce qui ne dépend pas du mouvement s'y prouve
// (pose par `lc-app-shell`, déclenchement, focus, application sans navigation) ; les copies, les durées et le sens à l'écran sont dans tools/qa/page-transitions-browser.mjs.
// Gestes du lien touché (spec 2027-01-mouvement-des-pages, CA-1 à CA-3) : en fin de fichier.
// CONTRAT : `LcPageTransitionsDirective` (sélecteur `[lcPageTransitions]`, `@internal`) est dans `./page-transitions.directive` ; `lc-app-shell` la pose sur `main.lc-shell__main`.
const Directive: (new () => unknown) | undefined = LcPageTransitionsDirective;

@Component({ template: '<h1 tabindex="-1">Page A</h1><button id="a">A</button>' })
class PageA {}
@Component({ template: '<h1 tabindex="-1">Page B</h1>' })
class PageB {}
@Component({ template: '<p>Sans titre</p>' })
class PageSansTitre {}
const routes: Routes = [
  { path: 'a', component: PageA },
  { path: 'b', component: PageB },
  { path: 'sans-titre', component: PageSansTitre },
  { path: 'muet', component: PageB, data: { lcPageTransition: false } },
];

@Component({
  imports: [LcAppShellComponent, RouterOutlet],
  template: '<lc-app-shell navMode="none"><strong lcShellHeader>En-tête</strong><router-outlet /></lc-app-shell>',
})
class Host {}

async function setup() {
  TestBed.configureTestingModule({
    providers: [provideRouter(routes), provideLocationMocks(), { provide: BreakpointObserver, useValue: { observe: () => new BehaviorSubject({ matches: true, breakpoints: {} }) } }],
  });
  const fixture = TestBed.createComponent(Host);
  const router = TestBed.inject(Router);
  const root = fixture.nativeElement as HTMLElement;
  const go = async (url: string) => { await router.navigateByUrl(url); await fixture.whenStable(); fixture.detectChanges(); await new Promise((resolve) => setTimeout(resolve, 50)); };
  return { fixture, root, go, main: root.querySelector('main.lc-shell__main') as HTMLElement };
}

describe('T13b : lcPageTransitions sous jsdom', () => {
  it('CA-33 : la directive est exportée (@internal) et lc-app-shell la pose sur main.lc-shell__main', async () => {
    expect(Directive, 'LcPageTransitionsDirective absente de page-transitions.directive.ts').toBeTypeOf('function');
    const { fixture } = await setup();
    const host = fixture.debugElement.query(By.directive(Directive as new () => unknown));
    expect(host?.nativeElement.matches('main.lc-shell__main')).toBe(true);
  });

  it('CA-32 : sans navigation (application sans routeur actif), rien ne se passe : aucune copie, focus inchangé', async () => {
    expect(Directive, 'directive absente').toBeTypeOf('function');
    const { fixture, root } = await setup();
    const probe = document.createElement('button');
    document.body.append(probe);
    try {
      probe.focus();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(root.querySelector('[inert]')).toBeNull();
      expect(document.activeElement).toBe(probe);
    } finally {
      probe.remove();
    }
  });

  it('CA-32 : le premier affichage ne copie rien et ne déplace pas le focus', async () => {
    expect(Directive, 'directive absente').toBeTypeOf('function');
    const { root, go } = await setup();
    const probe = document.createElement('button');
    document.body.append(probe);
    try {
      probe.focus();
      await go('/a');
      expect(root.querySelector('[inert]')).toBeNull();
      expect(document.activeElement).toBe(probe);
    } finally {
      probe.remove();
    }
  });

  it('CA-35 : après une navigation, le focus est sur le h1 de la nouvelle page et aucune copie ne reste', async () => {
    expect(Directive, 'directive absente').toBeTypeOf('function');
    const { root, go } = await setup();
    await go('/a');
    await go('/b');
    expect(document.activeElement?.tagName).toBe('H1');
    expect(document.activeElement?.textContent).toBe('Page B');
    expect(root.querySelector('[inert]')).toBeNull();
  });

  it('CA-35 : page sans h1, le focus va sur #lc-main', async () => {
    expect(Directive, 'directive absente').toBeTypeOf('function');
    const { go } = await setup();
    await go('/a');
    await go('/sans-titre');
    expect(document.activeElement?.id).toBe('lc-main');
  });

  it('CA-32 : un changement de ?query ou de fragment ne déplace pas le focus', async () => {
    expect(Directive, 'directive absente').toBeTypeOf('function');
    const { go } = await setup();
    await go('/a');
    const button = document.getElementById('a') as HTMLElement;
    button.focus();
    await go('/a?tab=2');
    expect(document.activeElement).toBe(button);
    await go('/a?tab=2#bas');
    expect(document.activeElement).toBe(button);
  });

  it('CA-32 : une route `data: { lcPageTransition: false }` ne laisse aucune copie', async () => {
    expect(Directive, 'directive absente').toBeTypeOf('function');
    const { root, go } = await setup();
    await go('/a');
    await go('/muet');
    expect(root.querySelector('[inert]')).toBeNull();
  });
});

// docs/specs/2027-01-mouvement-des-pages.md, §1 : le geste se lit sur le lien touché (menu, barre du bas, logo, `[lcPageBack]`, contenu).
@Component({
  imports: [LcPageComponent, RouterLink],
  template: '<lc-page title="Fiche"><a lcPageBack id="page-back" routerLink="/list">Retour</a><a id="to-list" routerLink="/list">Liste</a><a id="to-other" routerLink="/other">Autre</a></lc-page>',
})
class Sheet {}
@Component({ imports: [RouterLink], template: '<h1 tabindex="-1">Liste</h1><a id="to-sheet" routerLink="/list/7">Fiche</a>' })
class List {}
@Component({
  imports: [LcAppShellComponent, LcNavListComponent, LcNavItemComponent, RouterLink, RouterOutlet],
  template: `<lc-app-shell navLabel="Rubriques">
    <a lcShellHeader lcShellBrand id="logo" routerLink="/home">Logo</a>
    <div lcShellHeader popover="manual"><a id="in-popover" routerLink="/other">Dans un menu déroulant</a></div>
    <lc-nav-list lcShellNav aria-label="Rubriques"><a lcNavItem routerLink="/list" primary>Liste</a><a lcNavItem routerLink="/other" primary>Autre</a></lc-nav-list>
    <router-outlet />
  </lc-app-shell>`,
})
class NavHost {}

async function gestures(start: string) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'home', component: PageA }, { path: 'list', component: List }, { path: 'list/:id', component: Sheet }, { path: 'list/:id/history', component: PageB }, { path: 'other', component: PageB }]),
      provideLocationMocks(),
      { provide: BreakpointObserver, useValue: { observe: () => new BehaviorSubject({ matches: true, breakpoints: {} }) } },
    ],
  });
  const fixture = TestBed.createComponent(NavHost);
  const router = TestBed.inject(Router);
  router.setUpLocationChangeListener();
  (TestBed.inject(Location) as SpyLocation).normalize = (url: string) => url; // le `SpyLocation` d'Angular rend `null`
  const root = fixture.nativeElement as HTMLElement;
  document.body.append(root);
  onTestFinished(() => root.remove());
  const settle = async () => { await new Promise((resolve) => setTimeout(resolve, 20)); await fixture.whenStable(); fixture.detectChanges(); await new Promise((resolve) => setTimeout(resolve, 20)); };
  const go = async (url: string) => { await router.navigateByUrl(url); await settle(); };
  const click = async (selector: string) => {
    const link = root.querySelector<HTMLElement>(selector);
    expect(link, `lien absent : ${selector}`).toBeTruthy();
    link!.click();
    await settle();
  };
  await go(start);
  return { root, go, click, settle, nav: TestBed.inject(LcPageNav), location: TestBed.inject(Location) as SpyLocation };
}

describe('§1 : le geste lu sur le lien touché', () => {
  it('CA-1 : d’une fiche (niveau 2) vers la liste (niveau 1) par un lien du contenu : forward', async () => {
    const { go, click, nav, location } = await gestures('/list');
    await go('/list/7');
    await click('#to-list');
    expect(location.path()).toBe('/list');
    expect(nav.direction()).toBe('forward');
  });

  it.each([
    ['le menu', '.lc-shell__nav a[href="/other"]', '/other'],
    ['la barre du bas', 'lc-app-tabbar a[href="/other"]', '/other'],
    ['le logo de l’en-tête', '#logo', '/home'],
  ])('CA-3 : %s donne section, depuis une page profonde', async (_nom, selector, url) => {
    const { go, click, nav, location } = await gestures('/list');
    await go('/list/7');
    await go('/list/7/history');
    await click(selector);
    expect(location.path()).toBe(url);
    expect(nav.direction()).toBe('section');
  });

  it('§1 : un lien d’un menu déroulant ([popover]) de l’en-tête reste forward', async () => {
    const { click, nav } = await gestures('/list');
    await click('#in-popover');
    expect(nav.direction()).toBe('forward');
  });

  it('CA-3 : après un lien du menu, une navigation par programme redevient forward', async () => {
    const { go, click, nav } = await gestures('/list');
    await click('.lc-shell__nav a[href="/other"]');
    await go('/home');
    expect(nav.direction()).toBe('forward');
  });

  it('CA-2 : [lcPageBack] vers la page d’avant revient dans l’historique (back), sans empiler', async () => {
    const { click, settle, nav, location } = await gestures('/list');
    await click('#to-sheet');
    await click('#page-back');
    expect(location.path()).toBe('/list');
    expect(nav.direction()).toBe('back');
    location.forward(); // la fiche est encore devant : on est revenu, pas allé
    await settle();
    expect(location.path()).toBe('/list/7');
    expect(nav.direction()).toBe('forward');
  });

  it('CA-2 : [lcPageBack] vers une autre adresse que la page d’avant : back', async () => {
    const { go, click, nav, location } = await gestures('/other');
    await go('/list/7');
    await click('#page-back');
    expect(location.path()).toBe('/list');
    expect(nav.direction()).toBe('back');
  });
});
