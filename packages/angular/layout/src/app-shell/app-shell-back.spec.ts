/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, type Routes } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { LcNavRegistry } from '@lionelcointot/ui-angular';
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
    return { go, back, shell: root.querySelector('lc-app-shell')! };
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

  it('la page précédente passe avant un parent déclaré', async () => {
    const { go, back } = await setup();
    await go('/x/list');
    await go('/p/child');
    expect(back()).toEqual({ text: 'Mes demandes', label: 'Retour à Mes demandes' });
  });

  it('titre de route en fonction : le titre résolu à la visite', async () => {
    const { go, back } = await setup();
    cabinet.set(true);
    await go('/x/queue');
    cabinet.set(false);
    await go('/x/detail');
    expect(back()).toEqual({ text: 'File du cabinet', label: 'Retour à File du cabinet' });
  });

  it('classe de sous-page sur l\'hôte : posée avec le bouton retour, absente sur une rubrique', async () => {
    const { go, shell } = await setup();
    await go('/p');
    expect(shell.classList.contains('lc-app-shell--sub')).toBe(false);
    await go('/p/child');
    expect(shell.classList.contains('lc-app-shell--sub')).toBe(true);
  });

  it('rubrique ouverte par un lien du contenu : bouton retour et classe de sous-page', async () => {
    const { go, back, shell } = await setup();
    for (const url of ['/x', '/p']) TestBed.inject(LcNavRegistry).register(shell.appendChild(document.createElement('a')), { url, label: url, icon: '', primary: false });
    await go('/x/detail');
    await go('/p');
    expect(back()).toEqual({ text: 'Détail', label: 'Retour à Détail' });
    expect(shell.classList.contains('lc-app-shell--sub')).toBe(true);
  });

  it('la feuille globale masque `lcShellBrand` sur téléphone sous cette classe, et seulement là', () => {
    const css = readFileSync(resolve(__dirname, '../../../styles/ui-angular.css'), 'utf8');
    expect(css).toMatch(/@media \(max-width: 767\.98px\) \{[\s\S]*\.lc-app-shell--sub:not\(:has\(\.lc-page__back[^\[]*\[data-lc-page-copy\] \*\)\)\) \[lcShellBrand\] \{\s*display: none;/);
  });
});
