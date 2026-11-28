import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, type Routes } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { LcAppShellComponent } from './app-shell.component';

@Component({ template: '' })
class PageComponent {}

@Component({ imports: [LcAppShellComponent], template: `<lc-app-shell navMode="none"><p>Contenu</p></lc-app-shell>` })
class HostComponent {}

describe('LcAppShellComponent : bouton retour (texte et nom accessible)', () => {
  const cabinet = signal(false);
  const page = (path: string, title: string | (() => string)) => ({ path, component: PageComponent, title });
  const routes: Routes = [
    page('x/list', 'Mes demandes'),
    page('x/detail', 'Détail'),
    page('x/queue', () => (cabinet() ? 'File du cabinet' : 'Ma file')),
    { path: 'p', title: 'Parent', children: [{ path: '', component: PageComponent }, page('child', 'Enfant')] },
  ];

  async function setup() {
    cabinet.set(false);
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: BreakpointObserver, useValue: { observe: () => new BehaviorSubject({ matches: false, breakpoints: {} }) } }],
    });
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(HostComponent);
    const root = fixture.nativeElement as HTMLElement;
    const go = async (url: string) => {
      await router.navigateByUrl(url);
      await fixture.whenStable();
    };
    const back = () => {
      const button = root.querySelector<HTMLElement>('.lc-shell__back')!;
      return { text: button.querySelector('.lc-shell__back-text')!.textContent!.trim(), label: button.getAttribute('aria-label') };
    };
    return { go, back };
  }

  it('sans parent, avec un historique : le titre de la page précédente', async () => {
    const { go, back } = await setup();
    await go('/x/list');
    await go('/x/detail');
    expect(back()).toEqual({ text: 'Mes demandes', label: 'Retour à Mes demandes' });
  });

  it('arrivée directe : « Retour »', async () => {
    const { go, back } = await setup();
    await go('/x/detail');
    expect(back()).toEqual({ text: 'Retour', label: 'Retour' });
  });

  it('un parent déclaré passe avant la page précédente', async () => {
    const { go, back } = await setup();
    await go('/x/list');
    await go('/p/child');
    expect(back()).toEqual({ text: 'Parent', label: 'Retour à Parent' });
  });

  it('titre de route en fonction : le titre résolu à la visite', async () => {
    const { go, back } = await setup();
    cabinet.set(true);
    await go('/x/queue');
    cabinet.set(false);
    await go('/x/detail');
    expect(back()).toEqual({ text: 'File du cabinet', label: 'Retour à File du cabinet' });
  });
});
