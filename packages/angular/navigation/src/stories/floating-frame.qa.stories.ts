import { provideLocationMocks } from '@angular/common/testing';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet, type Routes } from '@angular/router';
import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcAvatarComponent, LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';
import { LcFormFieldComponent, LcInputDirective } from '@lionelcointot/ui-angular/forms';
import {
  LcAppShellComponent, LcCardComponent, LcPageAsideDirective, LcPageComponent, LcPageHeaderActionsDirective, LcPageHeaderDirective, LcPageHeaderSubtitleDirective, LcPageHeaderTitleDirective,
  LcShellSearchComponent,
} from '@lionelcointot/ui-angular/layout';
import { LcNavItemComponent, LcNavListComponent, type LcNavSubItem } from '@lionelcointot/ui-angular/navigation';

// Support de `node tools/qa/shell-gap-browser.mjs` et des captures du cadre flottant (`shell.gap`, spec 2026-12-theme-relief-surfaces, § 7) : le thème est posé par le script.
// Paramètres d'URL : `?collapsed` (menu replié), `?long` (menu plus haut que l'écran), `?detail` (barre de page et volet ; avec `title`, `subtitle`, `actions`, `field` : ce que porte la barre), `?rtl`.
const params = new URLSearchParams(location.search);

@Component({
  imports: [LcPageComponent, LcCardComponent, RouterLink],
  template: `
    <lc-page title="Tableau de bord">
      <p><a id="to-anchor" href="#anchor" (click)="jump($event)">Aller à l'ancre</a></p>
      <div style="display:grid;gap:var(--lc-sys-space-4);grid-template-columns:repeat(auto-fit,minmax(16rem,1fr))">
        @for (n of cards; track n) {
          <lc-card [attr.id]="n === 12 ? 'anchor' : null">
            <h2 style="margin:0 0 var(--lc-sys-space-2)">Projet {{ n }}</h2>
            <p>Trois tâches ouvertes, une revue prévue mardi.</p>
            <a class="qa-link" routerLink="/files">Ouvrir le projet {{ n }}</a>
          </lc-card>
        }
      </div>
    </lc-page>`,
})
class FramePageComponent {
  protected readonly cards = Array.from({ length: 24 }, (_, i) => i + 1);

  /** Le routeur simulé de la story ignore les fragments : même appel que son défilement vers une ancre. */
  protected jump(event: Event): void {
    event.preventDefault();
    document.getElementById('anchor')?.scrollIntoView();
  }
}

@Component({
  imports: [LcPageHeaderDirective, LcPageHeaderTitleDirective, LcPageHeaderSubtitleDirective, LcPageHeaderActionsDirective, LcPageAsideDirective, LcCardComponent, LcButtonComponent, LcIconComponent, LcFormFieldComponent, LcInputDirective],
  template: `
    <ng-template lcPageHeader>
      <h1 lcPageHeaderTitle>{{ title }}</h1>
      @if (subtitle) { <span lcPageHeaderSubtitle>Terminé</span> }
      @if (actions) { <div lcPageHeaderActions><button lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" aria-label="Informations"><lc-icon name="info" /></button></div> }
      @if (field) { <lc-form-field lcPageHeaderActions label="Filtrer" labelHidden><input lcInput id="qa-bar-field" placeholder="Filtrer" /></lc-form-field> }
    </ng-template>
    <ng-template lcPageAside="Informations"><h2 style="margin:0">Informations</h2><p>Équipe Nord, créé en mars.</p></ng-template>
    <div style="display:grid;gap:var(--lc-sys-space-4);padding:var(--lc-sys-space-4)">
      @for (n of lines; track n) { <lc-card><p>Étape {{ n }}</p><button lcButton type="button" fillMode="outline">Modifier l'étape {{ n }}</button></lc-card> }
    </div>`,
})
class FrameDetailPageComponent {
  protected readonly title = params.get('title') ?? 'Projet 1';
  protected readonly subtitle = params.has('subtitle');
  protected readonly actions = params.has('actions');
  protected readonly field = params.has('field');
  protected readonly lines = Array.from({ length: 12 }, (_, i) => i + 1);
}

const PATHS = ['home', 'projects', 'files', 'calendar', 'settings'];
const ROUTES: Routes = PATHS.map((path) => ({
  path,
  title: path === 'projects' ? 'Projets' : 'Rubrique',
  data: { lcPageTransition: false },
  children: [{ path: '', component: FramePageComponent }, { path: ':id', component: FrameDetailPageComponent, data: { lcPageTransition: false } }],
}));

/** Cadre complet : en-tête (bouton de menu, bouton plat, bouton plein, recherche, avatar), menu à sous-rubriques, barre d'onglets, page longue. */
@Component({
  selector: 'lc-qa-floating-frame',
  imports: [LcAppShellComponent, LcAvatarComponent, LcButtonComponent, LcFormFieldComponent, LcIconComponent, LcInputDirective, LcNavItemComponent, LcNavListComponent, LcShellSearchComponent, RouterLink, RouterOutlet],
  host: { '[attr.dir]': 'rtl ? "rtl" : null' },
  // Au téléphone, l'en-tête tient sur une ligne : bouton plat, loupe, avatar.
  styles: `@media (max-width: 767.98px) { #qa-solid, strong { display: none; } }`,
  template: `
    <lc-app-shell navSticky [(navCollapsed)]="collapsed">
      <strong lcShellHeader lcShellBrand>Application</strong>
      <button lcShellHeader lcButton type="button" id="qa-flat" fillMode="flat" themeColor="neutral">Équipe Nord</button>
      <button lcShellHeader lcButton type="button" id="qa-solid">Créer</button>
      <lc-shell-search lcShellHeader>
        <lc-form-field label="Rechercher" labelHidden><lc-icon lcPrefix name="search" /><input lcInput type="search" placeholder="Rechercher" /></lc-form-field>
      </lc-shell-search>
      <lc-avatar lcShellHeader name="Élodie Martin" label="Élodie Martin" style="margin-inline-start:auto" />
      <lc-nav-list lcShellNav subNav="flyout" [collapsed]="collapsed()">
        <a lcNavItem routerLink="/home" icon="house" primary>Accueil</a>
        <a lcNavItem routerLink="/projects" icon="list-checks" primary [subItems]="subItems">Projets</a>
        <a lcNavItem routerLink="/files" icon="file-text" primary>Fichiers</a>
        <a lcNavItem routerLink="/calendar" icon="calendar">Agenda</a>
        <a lcNavItem routerLink="/settings" icon="settings">Réglages</a>
        @for (n of more; track n) { <a lcNavItem routerLink="/files" [queryParams]="{ n }" icon="file-text">Dossier {{ n }}</a> }
      </lc-nav-list>
      <router-outlet />
    </lc-app-shell>`,
})
class QaFloatingFrameComponent {
  protected readonly collapsed = signal(params.has('collapsed'));
  protected readonly rtl = params.has('rtl');
  protected readonly more = params.has('long') ? Array.from({ length: 20 }, (_, i) => i + 1) : [];
  protected readonly subItems: readonly LcNavSubItem[] = [{ label: 'En cours', routerLink: '/projects/1' }, { label: 'Terminés', routerLink: '/projects/2' }];

  constructor() {
    const router = inject(Router);
    router.resetConfig(ROUTES); // le routeur global de Storybook masque les routes ajoutées par la story
    void router.navigateByUrl(params.has('detail') ? '/projects/1' : '/projects');
  }
}

const meta: Meta = {
  title: 'QA/Navigation/Floating frame',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [moduleMetadata({ imports: [QaFloatingFrameComponent] }), applicationConfig({ providers: [provideLocationMocks()] })],
  render: () => ({ template: '<lc-qa-floating-frame />' }),
};
export default meta;

export const Frame: StoryObj = {};
