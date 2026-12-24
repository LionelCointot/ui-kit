import { BreakpointObserver } from '@angular/cdk/layout';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { LcAppShellComponent } from './app-shell.component';

@Component({ template: '' })
class PageComponent {}

@Component({
  imports: [LcAppShellComponent],
  template: `<lc-app-shell navMode="none"><strong lcShellHeader>En-tête</strong><p>Contenu</p></lc-app-shell>`,
})
class HostComponent {}

describe('LcAppShellComponent : contenu projeté de l\'en-tête quand le titre est affiché au défilement', () => {
  async function setup(phone: boolean) {
    // Le faux observateur répond la même chose à toutes les requêtes (large et téléphone).
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'page', component: PageComponent, title: 'Page' }]), { provide: BreakpointObserver, useValue: { observe: () => new BehaviorSubject({ matches: phone, breakpoints: {} }) } }],
    });
    const fixture = TestBed.createComponent(HostComponent);
    await TestBed.inject(Router).navigateByUrl('/page');
    await fixture.whenStable();
    const content = () => (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.lc-shell__header-content')!;
    const scrollTo = async (y: number) => {
      Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
      window.dispatchEvent(new Event('scroll'));
      await fixture.whenStable();
    };
    return { content, scrollTo };
  }

  const originalScrollY = Object.getOwnPropertyDescriptor(window, 'scrollY');
  afterEach(() => {
    if (originalScrollY) Object.defineProperty(window, 'scrollY', originalScrollY);
    else Reflect.deleteProperty(window, 'scrollY');
  });

  it('téléphone : masqué quand le titre est affiché, de retour en haut ; jamais inerte (`display: none` suffit, et un thème sans plaque y garde la recherche et l\'avatar)', async () => {
    const { content, scrollTo } = await setup(true);
    expect(content().hasAttribute('inert')).toBe(false);
    await scrollTo(200);
    expect(content().classList.contains('lc-shell__header-content--hidden')).toBe(true);
    expect(content().hasAttribute('inert')).toBe(false);
    await scrollTo(0);
    expect(content().classList.contains('lc-shell__header-content--hidden')).toBe(false);
    expect(content().hasAttribute('inert')).toBe(false);
  });

  it('grand écran : le contenu reste visible après défilement', async () => {
    const { content, scrollTo } = await setup(false);
    await scrollTo(200);
    expect(content().classList.contains('lc-shell__header-content--hidden')).toBe(false);
    expect(content().hasAttribute('inert')).toBe(false);
  });
});
