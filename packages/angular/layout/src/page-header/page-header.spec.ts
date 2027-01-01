import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterOutlet, provideRouter, type Routes } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { LcNavRegistry } from '@lionelcointot/ui-angular';
import { LcAppShellComponent } from '../app-shell/app-shell.component';
import { LcPageNav } from '../page-transitions/page-nav.service';
import { LcPageHeaderRegistry } from './page-header.registry';
import { LcPageAsideDirective, LcPageHeaderActionsDirective, LcPageHeaderDirective, LcPageHeaderSubtitleDirective, LcPageHeaderTitleDirective } from './page-header.directive';

const zones = [LcPageHeaderDirective, LcPageHeaderTitleDirective, LcPageHeaderSubtitleDirective, LcPageHeaderActionsDirective];

@Component({
  selector: 'page-a',
  imports: zones,
  template: `
    <ng-template lcPageHeader>
      <h1 lcPageHeaderTitle>Titre A</h1>
      <span lcPageHeaderSubtitle>Reçue</span>
      <div lcPageHeaderActions><button type="button">Cloche</button></div>
    </ng-template>
    <p>Page A</p>`,
})
class PageA {}

@Component({ selector: 'page-b', imports: [LcPageHeaderDirective, LcPageHeaderTitleDirective], template: `<ng-template lcPageHeader><h1 lcPageHeaderTitle>Titre B</h1></ng-template><p>Page B</p>` })
class PageB {}

@Component({ imports: [LcPageAsideDirective], template: `<ng-template lcPageAside="Infos C"><p>Volet C</p></ng-template><p>Page C</p>` })
class PageC {}

@Component({ template: '<p>Sans en-tête</p>' })
class PagePlain {}

@Component({ imports: [LcAppShellComponent, RouterOutlet], template: `<lc-app-shell navMode="none"><router-outlet /></lc-app-shell>` })
class RoutedHost {}

@Component({ imports: [LcAppShellComponent, PageA, PageB], template: `<lc-app-shell navMode="none">@if (a()) { <page-a /> } @if (b()) { <page-b /> }</lc-app-shell>` })
class ToggleHost {
  readonly a = signal(false);
  readonly b = signal(false);
}

const routes: Routes = [
  { path: 'list', title: 'Mes demandes', component: PagePlain },
  { path: 'a', title: 'A', component: PageA },
  { path: 'b', title: 'B', component: PageB },
  { path: 'plain', title: 'Sans', component: PagePlain },
  { path: 'c', title: 'C', component: PageC },
  { path: 'notitle', component: PagePlain },
  { path: 'q', title: 'Rubrique Q', component: PagePlain },
  { path: 'q/x', title: 'X', component: PageA },
  { path: 'p', title: 'Mes demandes', children: [{ path: '', component: PagePlain }, { path: 'a', title: 'A', component: PageA }, { path: 'plain', title: 'Sans', component: PagePlain }] },
];

function setup() {
  TestBed.configureTestingModule({
    providers: [provideRouter(routes), { provide: BreakpointObserver, useValue: { observe: () => new BehaviorSubject({ matches: false, breakpoints: {} }) } }],
  });
}
const headerText = (root: HTMLElement) => root.querySelector('.lc-shell__page-bar')?.textContent?.replace(/\s+/g, ' ').trim() || null;

describe('lcPageHeader : en-tête fourni par la page (CA-5)', () => {
  beforeEach(setup);

  it('apparaît avec sa page, disparaît avec elle', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(RoutedHost);
    const root = fixture.nativeElement as HTMLElement;
    const go = async (url: string) => { await router.navigateByUrl(url); await fixture.whenStable(); };
    await go('/plain');
    expect(headerText(root)).toBeNull();
    await go('/a');
    expect(headerText(root)).toContain('Titre A');
    await go('/b');
    expect(headerText(root)).toBe('Titre B');
    await go('/plain');
    expect(headerText(root)).toBeNull();
  });

  it('la destruction de la page précédente n\'efface pas l\'en-tête de la suivante', async () => {
    const fixture = TestBed.createComponent(ToggleHost);
    const root = fixture.nativeElement as HTMLElement;
    const set = async (a: boolean, b: boolean) => { fixture.componentInstance.a.set(a); fixture.componentInstance.b.set(b); await fixture.whenStable(); };
    await set(true, false);
    expect(headerText(root)).toContain('Titre A');
    await set(true, true); // la suivante s'inscrit avant que la précédente ne soit détruite
    expect(headerText(root)).toBe('Titre B');
    await set(false, true);
    expect(headerText(root)).toBe('Titre B');
    await set(false, false);
    expect(headerText(root)).toBeNull();
  });

  it('zones : titre (h1), sous-titre, actions', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(RoutedHost);
    const root = fixture.nativeElement as HTMLElement;
    await router.navigateByUrl('/a');
    await fixture.whenStable();
    const header = root.querySelector('.lc-shell__page-bar')!;
    expect(header.querySelector('h1.lc-page-header__title')?.textContent?.trim()).toBe('Titre A');
    expect(header.querySelector('.lc-page-header__subtitle')?.textContent?.trim()).toBe('Reçue');
    expect(header.querySelector('.lc-page-header__actions button')?.textContent?.trim()).toBe('Cloche');
    expect(root.querySelector('.lc-shell__main')!.contains(header)).toBe(true);
    expect(root.querySelector('.lc-shell__header')!.contains(header)).toBe(false);
    expect(header.parentElement?.nextElementSibling?.tagName).toBe('ROUTER-OUTLET'); // avant l'outlet (K1)
  });

  it('retour : dans la barre, « parent » sur ordinateur, chevron seul sur téléphone, jamais dans l\'en-tête du cadre', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(RoutedHost);
    const root = fixture.nativeElement as HTMLElement;
    const go = async (url: string) => { await router.navigateByUrl(url); await fixture.whenStable(); };
    await go('/p');
    await go('/p/a');
    const back = root.querySelector<HTMLElement>('.lc-shell__bar-back')!;
    expect(back.textContent?.trim()).toBe('Mes demandes');
    expect(back.getAttribute('aria-label')).toBe('Retour à Mes demandes');
    expect(root.querySelector('.lc-shell__header .lc-shell__back')).toBeNull();
    await go('/p/plain');
    expect(root.querySelector('.lc-shell__bar-back')).toBeNull();
    expect(root.querySelector('.lc-shell__header .lc-shell__back-text')?.textContent).toBe('A'); // la page quittée, pas la route parente
  });

  it('retour d\'une sous-page sans route parente ni historique : libellé de sa rubrique ; « Retour » en dernier repli', async () => {
    const router = TestBed.inject(Router);
    const registry = TestBed.inject(LcNavRegistry);
    const fixture = TestBed.createComponent(RoutedHost);
    const root = fixture.nativeElement as HTMLElement;
    const text = () => root.querySelector('.lc-shell__bar-back')!.textContent!.trim();
    await router.navigateByUrl('/q/x');
    await fixture.whenStable();
    expect(text()).toBe('Retour');
    registry.register(document.createElement('a'), { url: '/q', label: 'Rubrique Q', icon: undefined, primary: false });
    await fixture.whenStable();
    expect(text()).toBe('Rubrique Q');
    expect(root.querySelector('.lc-shell__bar-back')!.getAttribute('aria-label')).toBe('Retour à Rubrique Q');
    root.querySelector<HTMLElement>('.lc-shell__bar-back')!.click(); // chargement direct : pas d'historique, le retour va à la rubrique
    await fixture.whenStable();
    expect(router.url).toBe('/q');
  });

  it('une seule cible de retour : avec un historique, le libellé n\'annonce pas la rubrique quand l\'action fait Location.back() vers une page sans titre', async () => {
    const router = TestBed.inject(Router);
    const nav = TestBed.inject(LcPageNav);
    TestBed.inject(LcNavRegistry).register(document.createElement('a'), { url: '/q', label: 'Rubrique Q', icon: undefined, primary: false });
    const fixture = TestBed.createComponent(RoutedHost);
    const root = fixture.nativeElement as HTMLElement;
    await router.navigateByUrl('/notitle'); // page précédente sans titre
    await router.navigateByUrl('/q/x');
    await fixture.whenStable();
    expect(nav.backTarget()).toEqual({ url: null, label: '', replace: false }); // action : Location.back()
    expect(root.querySelector('.lc-shell__bar-back')!.textContent!.trim()).toBe('Retour'); // libellé : le même calcul
  });

  it('téléphone : chevron seul avec son nom accessible, en-tête du cadre inerte', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: BreakpointObserver, useValue: { observe: () => new BehaviorSubject({ matches: true, breakpoints: {} }) } }],
    });
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(RoutedHost);
    const root = fixture.nativeElement as HTMLElement;
    await router.navigateByUrl('/p');
    await router.navigateByUrl('/p/a');
    await fixture.whenStable();
    const back = root.querySelector<HTMLElement>('.lc-shell__bar-back')!;
    expect(back.textContent?.trim()).toBe('');
    expect(back.getAttribute('aria-label')).toBe('Retour à Mes demandes');
    expect(root.querySelector('.lc-shell__header')!.hasAttribute('inert')).toBe(true);
    await router.navigateByUrl('/p/plain');
    await fixture.whenStable();
    expect(root.querySelector('.lc-shell__header')!.hasAttribute('inert')).toBe(false);
  });

  it('téléphone, page à barre de premier niveau sans barre d\'onglets : l\'en-tête du cadre n\'est pas caché', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: BreakpointObserver, useValue: { observe: () => new BehaviorSubject({ matches: true, breakpoints: {} }) } }],
    });
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(RoutedHost);
    const root = fixture.nativeElement as HTMLElement;
    await router.navigateByUrl('/a');
    await fixture.whenStable();
    const header = root.querySelector('.lc-shell__header')!;
    expect(root.querySelector('.lc-shell__page-bar')).not.toBeNull();
    expect(header.hasAttribute('inert')).toBe(false);
    expect(header.classList.contains('lc-shell__header--away')).toBe(false);
  });

  it('après navigation, le focus va sur le h1 de l\'en-tête de page', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(RoutedHost);
    document.body.append(fixture.nativeElement);
    try {
      await router.navigateByUrl('/plain');
      await fixture.whenStable();
      await router.navigateByUrl('/a');
      await fixture.whenStable();
      expect(document.activeElement).toBe(fixture.nativeElement.querySelector('.lc-shell__page-bar h1'));
    } finally {
      fixture.nativeElement.remove();
    }
  });

  it('page avec en-tête, puis page sans h1 : le focus ne retombe pas sur l\'en-tête périmé, il va sur <main>', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(RoutedHost);
    document.body.append(fixture.nativeElement);
    try {
      await router.navigateByUrl('/a');
      await fixture.whenStable();
      await router.navigateByUrl('/plain');
      await fixture.whenStable();
      expect(document.activeElement).toBe(fixture.nativeElement.querySelector('main'));
    } finally {
      fixture.nativeElement.remove();
    }
  });

  it('la page quittée rend le conteneur inerte et aria-hidden tout de suite, la suivante le rend ; une page quittée en retard n\'efface pas la suivante', () => {
    const host = document.createElement('div');
    const registry = TestBed.inject(LcPageHeaderRegistry);
    registry.host = host;
    const a = {} as never, b = {} as never;
    registry.register(a);
    registry.unregister(a);
    expect(host.hasAttribute('inert') && host.getAttribute('aria-hidden') === 'true').toBe(true);
    registry.register(b);
    registry.unregister(a); // la précédente, détruite en retard : sans effet
    expect(host.hasAttribute('inert') || host.hasAttribute('aria-hidden')).toBe(false);
    expect(registry.template()).toBe(b);
    registry.host = null;
  });

  it('volet latéral : rendu à droite au-dessus de 1024 px, retiré avec sa page, jamais rendu en dessous', async () => {
    const run = async (matches: boolean) => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [provideRouter(routes), { provide: BreakpointObserver, useValue: { observe: () => new BehaviorSubject({ matches, breakpoints: {} }) } }],
      });
      const router = TestBed.inject(Router);
      const fixture = TestBed.createComponent(RoutedHost);
      const root = fixture.nativeElement as HTMLElement;
      await router.navigateByUrl('/c');
      await fixture.whenStable();
      const shown = root.querySelector('aside.lc-shell__aside')?.textContent?.trim() ?? null;
      const name = root.querySelector('aside.lc-shell__aside')?.getAttribute('aria-label') ?? null;
      const afterMain = root.querySelector('main')!.nextElementSibling?.querySelector('aside.lc-shell__aside') !== null && root.querySelector('main')!.querySelector('aside') === null;
      await router.navigateByUrl('/plain');
      await fixture.whenStable();
      return { shown, name, afterMain, after: root.querySelector('aside.lc-shell__aside'), host: root.querySelector('.lc-shell__aside-host')!.hasAttribute('inert') };
    };
    const wide = await run(true);
    expect(wide.shown).toBe('Volet C');
    expect(wide.name).toBe('Infos C'); // nom accessible de l\'aside
    expect(wide.afterMain).toBe(true); // frère après <main>, hors des pages animées
    expect(wide.after).toBeNull();
    expect(wide.host).toBe(true); // la rustine : le conteneur est inerte dès la désinscription
    const narrow = await run(false);
    expect(narrow.shown).toBeNull();
  });
});

@Component({
  imports: [LcAppShellComponent, LcPageAsideDirective],
  template: `<lc-app-shell navMode="none">@if (open()) { @if (overlay) { <ng-template lcPageAside="Détail" mode="overlay"><p>Contenu</p></ng-template> } @else { <ng-template lcPageAside="Détail"><p>Contenu</p></ng-template> } }</lc-app-shell>`,
})
class AsideHost {
  readonly open = signal(true);
  overlay = false;
}

describe('lcPageAside : `mode`', () => {
  beforeEach(() => TestBed.configureTestingModule({
    providers: [{ provide: BreakpointObserver, useValue: { observe: () => new BehaviorSubject({ matches: true, breakpoints: {} }) } }],
  }));

  for (const overlay of [false, true]) {
    it(overlay ? 'avec `mode="overlay"`, la classe est posée, et le volet se ferme avec la page' : 'par défaut (`push`), rien ne change', async () => {
      const fixture = TestBed.createComponent(AsideHost);
      fixture.componentInstance.overlay = overlay;
      await fixture.whenStable();
      const root = fixture.nativeElement as HTMLElement;
      const aside = root.querySelector('aside.lc-shell__aside')!;
      expect(aside.getAttribute('aria-label')).toBe('Détail');
      expect(aside.classList.contains('lc-shell__aside--overlay')).toBe(overlay);
      fixture.componentInstance.open.set(false);
      await fixture.whenStable();
      expect(root.querySelector('.lc-shell__aside-host')!.hasAttribute('inert')).toBe(true);
    });
  }
});
