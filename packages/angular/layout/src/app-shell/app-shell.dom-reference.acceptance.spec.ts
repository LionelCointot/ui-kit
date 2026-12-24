// CA-1a (spec 2026-12-cadre-menu-en-place) : sans `navSticky`, le HTML rendu par `lc-app-shell` est celui de `main` (7af2156), capturé avant tout code.
// Les chaînes attendues sont littérales ; ne pas les régénérer depuis la sortie du code : un écart est une régression.
import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { LcPageHeaderDirective, LcPageHeaderTitleDirective } from '../page-header/page-header.directive';
import { LcAppShellComponent } from './app-shell.component';

type NavMode = 'auto' | 'side' | 'drawer' | 'none';

@Component({
  imports: [LcAppShellComponent, LcPageHeaderDirective, LcPageHeaderTitleDirective],
  template: `
    <lc-app-shell [navMode]="mode()" [(navOpen)]="open" [(navCollapsed)]="collapsed" navLabel="Navigation principale">
      <strong lcShellHeader>En-tête</strong>
      <ul lcShellNav><li>Page A</li><li>Page B</li></ul>
      @if (bar()) { <ng-template lcPageHeader><h1 lcPageHeaderTitle>Titre</h1></ng-template> }
      <p>Contenu principal</p>
    </lc-app-shell>
  `,
})
class HostComponent {
  readonly mode = signal<NavMode>('auto');
  readonly open = signal(false);
  readonly collapsed = signal(false);
  readonly bar = signal(false);
}

/** Retire ce qui change d'une exécution ou d'une version d'Angular à l'autre : encapsulation, version, réflexion des entrées, identifiants générés ; et les couches d'appui, vides et sans boîte, du gabarit de `lcButton` (pas du cadre). */
const normalize = (html: string) => html
  .replace(/ (?:_ngcontent|_nghost)-[a-z0-9-]+=""/g, '')
  .replace(/ ng-version="[^"]*"/g, '')
  .replace(/<span class="lc-press-layers"><\/span>/g, '')
  .replace(/ ng-reflect-[a-z-]+="[^"]*"/g, '')
  .replace(/\b([a-z]+(?:-[a-z]+)*)-\d+\b/g, '$1-N');

async function render(setup: (host: HostComponent) => void, wide = true): Promise<string> {
  TestBed.configureTestingModule({ providers: [{ provide: BreakpointObserver, useValue: { observe: () => new BehaviorSubject<BreakpointState>({ matches: wide, breakpoints: {} }) } }] });
  const fixture = TestBed.createComponent(HostComponent);
  setup(fixture.componentInstance);
  await fixture.whenStable();
  return normalize((fixture.nativeElement as HTMLElement).innerHTML);
}

const REF: Record<string, string> = {
  'large':
    '<lc-app-shell navlabel="Navigation principale" class="lc-app-shell"><a href="#lc-main" class="lc-shell__skip">Aller au contenu</a><header class="lc-shell__header lc-shell__header--entering"><!--container--><!--container--><button lcbutton="" type="button" icononly="" fillmode="flat" themecolor="neutral" class="lc-button lc-button--flat lc-button--medium lc-button--neutral lc-button--rounded-medium lc-button--icon-only" aria-label="Fermer la navigation" aria-expanded="true" aria-controls="lc-shell-nav-N"><lc-icon name="menu" class="lc-icon" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M4 5h16"></path><path d="M4 12h16"></path><path d="M4 19h16"></path></svg></lc-icon></button><!--container--><!--container--><span aria-hidden="true" class="lc-shell__title"></span><div class="lc-shell__header-content"><strong lcshellheader="">En-tête</strong></div></header><div class="lc-shell__body"><div class="cdk-visually-hidden cdk-focus-trap-anchor" aria-hidden="true"></div><nav class="lc-shell__nav" id="lc-shell-nav-N" aria-label="Navigation principale"><ul lcshellnav=""><li>Page A</li><li>Page B</li></ul></nav><div class="cdk-visually-hidden cdk-focus-trap-anchor" aria-hidden="true"></div><!--container--><!--container--><main lcpagetransitions="" id="lc-main" tabindex="-1" class="lc-shell__main"><div class="lc-shell__page-bar-host"><!--container--></div><!--container--><!--container--><p>Contenu principal</p></main><div class="lc-shell__aside-host"><!--container--></div></div><!--container--></lc-app-shell>',
  'large réduit':
    '<lc-app-shell navlabel="Navigation principale" class="lc-app-shell"><a href="#lc-main" class="lc-shell__skip">Aller au contenu</a><header class="lc-shell__header lc-shell__header--entering"><!--container--><!--container--><button lcbutton="" type="button" icononly="" fillmode="flat" themecolor="neutral" class="lc-button lc-button--flat lc-button--medium lc-button--neutral lc-button--rounded-medium lc-button--icon-only" aria-label="Ouvrir la navigation" aria-expanded="false" aria-controls="lc-shell-nav-N"><lc-icon name="menu" class="lc-icon" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M4 5h16"></path><path d="M4 12h16"></path><path d="M4 19h16"></path></svg></lc-icon></button><!--container--><!--container--><span aria-hidden="true" class="lc-shell__title"></span><div class="lc-shell__header-content"><strong lcshellheader="">En-tête</strong></div></header><div class="lc-shell__body"><div class="cdk-visually-hidden cdk-focus-trap-anchor" aria-hidden="true"></div><nav class="lc-shell__nav lc-shell__nav--collapsed" id="lc-shell-nav-N" aria-label="Navigation principale"><ul lcshellnav=""><li>Page A</li><li>Page B</li></ul></nav><div class="cdk-visually-hidden cdk-focus-trap-anchor" aria-hidden="true"></div><!--container--><!--container--><main lcpagetransitions="" id="lc-main" tabindex="-1" class="lc-shell__main"><div class="lc-shell__page-bar-host"><!--container--></div><!--container--><!--container--><p>Contenu principal</p></main><div class="lc-shell__aside-host"><!--container--></div></div><!--container--></lc-app-shell>',
  'tiroir fermé':
    '<lc-app-shell navlabel="Navigation principale" class="lc-app-shell"><a href="#lc-main" class="lc-shell__skip">Aller au contenu</a><header class="lc-shell__header lc-shell__header--entering"><!--container--><button lcbutton="" type="button" icononly="" fillmode="flat" themecolor="neutral" class="lc-button lc-shell__menu lc-button--flat lc-button--medium lc-button--neutral lc-button--rounded-medium lc-button--icon-only" aria-label="Ouvrir la navigation" aria-expanded="false" aria-controls="lc-shell-nav-N"><lc-icon name="menu" class="lc-icon" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M4 5h16"></path><path d="M4 12h16"></path><path d="M4 19h16"></path></svg></lc-icon></button><!--container--><!--container--><!--container--><span aria-hidden="true" class="lc-shell__title"></span><div class="lc-shell__header-content"><strong lcshellheader="">En-tête</strong></div></header><div class="lc-shell__body"><div class="cdk-visually-hidden cdk-focus-trap-anchor" aria-hidden="true"></div><nav class="lc-shell__nav lc-shell__nav--drawer" id="lc-shell-nav-N" aria-label="Navigation principale"><ul lcshellnav=""><li>Page A</li><li>Page B</li></ul></nav><div class="cdk-visually-hidden cdk-focus-trap-anchor" aria-hidden="true"></div><!--container--><!--container--><main lcpagetransitions="" id="lc-main" tabindex="-1" class="lc-shell__main"><div class="lc-shell__page-bar-host"><!--container--></div><!--container--><!--container--><p>Contenu principal</p></main><div class="lc-shell__aside-host"><!--container--></div></div><!--container--></lc-app-shell>',
  'tiroir ouvert':
    '<lc-app-shell navlabel="Navigation principale" class="lc-app-shell"><a href="#lc-main" class="lc-shell__skip">Aller au contenu</a><header class="lc-shell__header lc-shell__header--entering" inert=""><!--container--><button lcbutton="" type="button" icononly="" fillmode="flat" themecolor="neutral" class="lc-button lc-shell__menu lc-button--flat lc-button--medium lc-button--neutral lc-button--rounded-medium lc-button--icon-only" aria-label="Fermer la navigation" aria-expanded="true" aria-controls="lc-shell-nav-N"><lc-icon name="menu" class="lc-icon" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M4 5h16"></path><path d="M4 12h16"></path><path d="M4 19h16"></path></svg></lc-icon></button><!--container--><!--container--><!--container--><span aria-hidden="true" class="lc-shell__title"></span><div class="lc-shell__header-content"><strong lcshellheader="">En-tête</strong></div></header><div class="lc-shell__body"><div tabindex="0" class="cdk-visually-hidden cdk-focus-trap-anchor" aria-hidden="true"></div><nav class="lc-shell__nav lc-shell__nav--drawer lc-shell__nav--open" id="lc-shell-nav-N" aria-label="Navigation principale"><ul lcshellnav=""><li>Page A</li><li>Page B</li></ul></nav><div tabindex="0" class="cdk-visually-hidden cdk-focus-trap-anchor" aria-hidden="true"></div><div class="lc-shell__backdrop"></div><!--container--><!--container--><main lcpagetransitions="" id="lc-main" tabindex="-1" class="lc-shell__main" inert=""><div class="lc-shell__page-bar-host"><!--container--></div><!--container--><!--container--><p>Contenu principal</p></main><div class="lc-shell__aside-host"><!--container--></div></div><!--container--></lc-app-shell>',
  'none':
    '<lc-app-shell navlabel="Navigation principale" class="lc-app-shell"><a href="#lc-main" class="lc-shell__skip">Aller au contenu</a><header class="lc-shell__header lc-shell__header--entering"><!--container--><!--container--><span aria-hidden="true" class="lc-shell__title"></span><div class="lc-shell__header-content"><strong lcshellheader="">En-tête</strong></div></header><div class="lc-shell__body"><!--container--><main lcpagetransitions="" id="lc-main" tabindex="-1" class="lc-shell__main"><div class="lc-shell__page-bar-host"><!--container--></div><!--container--><!--container--><p>Contenu principal</p></main><div class="lc-shell__aside-host"><!--container--></div></div><!--container--></lc-app-shell>',
  'barre':
    '<lc-app-shell navlabel="Navigation principale" class="lc-app-shell"><a href="#lc-main" class="lc-shell__skip">Aller au contenu</a><header class="lc-shell__header lc-shell__header--entering lc-shell__header--bar"><!--container--><!--container--><button lcbutton="" type="button" icononly="" fillmode="flat" themecolor="neutral" class="lc-button lc-button--flat lc-button--medium lc-button--neutral lc-button--rounded-medium lc-button--icon-only" aria-label="Fermer la navigation" aria-expanded="true" aria-controls="lc-shell-nav-N"><lc-icon name="menu" class="lc-icon" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M4 5h16"></path><path d="M4 12h16"></path><path d="M4 19h16"></path></svg></lc-icon></button><!--container--><!--container--><span aria-hidden="true" class="lc-shell__title"></span><div class="lc-shell__header-content"><strong lcshellheader="">En-tête</strong></div></header><div class="lc-shell__body"><div class="cdk-visually-hidden cdk-focus-trap-anchor" aria-hidden="true"></div><nav class="lc-shell__nav" id="lc-shell-nav-N" aria-label="Navigation principale"><ul lcshellnav=""><li>Page A</li><li>Page B</li></ul></nav><div class="cdk-visually-hidden cdk-focus-trap-anchor" aria-hidden="true"></div><!--container--><!--container--><main lcpagetransitions="" id="lc-main" tabindex="-1" class="lc-shell__main"><div class="lc-shell__page-bar-host"><div class="lc-shell__page-bar"><!--container--><h1 tabindex="-1" lcpageheadertitle="" class="lc-page-header__title lc-marquee"><span class="lc-marquee__text">Titre</span></h1><!--container--></div><!--container--></div><!--container--><!--container--><!--container--><p>Contenu principal</p></main><div class="lc-shell__aside-host"><!--container--></div></div><!--container--></lc-app-shell>',
};

describe('lc-app-shell : HTML de référence sans navSticky (CA-1a)', () => {
  it('large', async () => { expect(await render(() => {})).toBe(REF['large']); });
  it('large réduit', async () => { expect(await render((h) => h.collapsed.set(true))).toBe(REF['large réduit']); });
  it('tiroir fermé', async () => { expect(await render((h) => h.mode.set('drawer'), false)).toBe(REF['tiroir fermé']); });
  it('tiroir ouvert', async () => { expect(await render((h) => { h.mode.set('drawer'); h.open.set(true); }, false)).toBe(REF['tiroir ouvert']); });
  it('navMode="none"', async () => { expect(await render((h) => h.mode.set('none'))).toBe(REF['none']); });
  it('avec barre de page', async () => { expect(await render((h) => h.bar.set(true))).toBe(REF['barre']); });
});
