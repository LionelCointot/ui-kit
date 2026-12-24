import { provideLocationMocks } from '@angular/common/testing';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet, type Routes } from '@angular/router';
import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcAvatarComponent, LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';
import { LcBadgeComponent } from '@lionelcointot/ui-angular/feedback';
import { LcFormFieldComponent, LcInputDirective } from '@lionelcointot/ui-angular/forms';
import {
  LcAppShellComponent, LcCardComponent, LcPageAsideDirective, LcPageComponent, LcPageHeaderActionsDirective, LcPageHeaderDirective, LcPageHeaderSubtitleDirective, LcPageHeaderTitleDirective,
  LcShellSearchComponent,
} from '@lionelcointot/ui-angular/layout';
import { LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective, LcNavItemComponent, LcNavListComponent, type LcNavSubItem } from '@lionelcointot/ui-angular/navigation';

// Support de `node tools/qa/shell-gap-browser.mjs` et des captures du cadre flottant (`shell.gap`, spec 2026-12-theme-relief-surfaces, § 7) : le thème est posé par le script.
// Paramètres d'URL : `?collapsed` (menu replié), `?long` (menu plus haut que l'écran), `?detail` (barre de page et volet ; avec `title`, `subtitle`, `actions`, `field` : ce que porte la barre), `?rtl`,
// `?profile` (l'avatar ouvre un menu ; `profile=disabled` : inactif), `?photo`, `?badges` (étiquettes dans l'en-tête), `?counts` (compteurs du menu), `?bell` (bouton d'icône avec compteur, avant la recherche),
// `?heading=` (titre affiché dans l'en-tête au défilement), `?menu` (sans barre d'onglets : le bouton de menu revient au téléphone), `?extra=2` (autres boutons d'icône).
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
  title: path === 'projects' ? (params.get('heading') ?? 'Projets') : 'Rubrique',
  data: { lcPageTransition: false },
  children: [{ path: '', component: FramePageComponent }, { path: ':id', component: FrameDetailPageComponent, data: { lcPageTransition: false } }],
}));

/** Cadre complet : en-tête (bouton de menu, bouton plat, bouton plein, recherche, avatar), menu à sous-rubriques, barre d'onglets, page longue. */
@Component({
  selector: 'lc-qa-floating-frame',
  imports: [
    LcAppShellComponent, LcAvatarComponent, LcBadgeComponent, LcButtonComponent, LcFormFieldComponent, LcIconComponent, LcInputDirective, LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective, LcNavItemComponent, LcNavListComponent,
    LcShellSearchComponent, RouterLink, RouterOutlet,
  ],
  host: { '[attr.dir]': 'rtl ? "rtl" : null' },
  // Au téléphone, l'en-tête tient sur une ligne : bouton plat, loupe, avatar.
  styles: `
    @media (max-width: 767.98px) { #qa-solid, strong { display: none; } }
    #qa-bell { position: relative; margin-inline-start: auto; }
    #qa-bell lc-badge { position: absolute; inset-block-start: 0; inset-inline-end: 0; pointer-events: none; }
    #qa-profile {
      padding: 0; border: 0; border-radius: var(--lc-sys-radius-full); background: none; font-family: inherit;
      --lc-avatar-background: var(--lc-shell-header-accent); --lc-avatar-color: var(--lc-shell-header-on-accent);
    }`,
  template: `
    <lc-app-shell navSticky [(navCollapsed)]="collapsed">
      <strong lcShellHeader lcShellBrand>Application</strong>
      <button lcShellHeader lcButton type="button" id="qa-flat" fillMode="flat" themeColor="neutral">{{ bell ? 'Équipe' : 'Équipe Nord' }}</button>
      <button lcShellHeader lcButton type="button" id="qa-solid">Créer</button>
      @for (n of extra; track n) { <button lcShellHeader lcButton type="button" iconOnly class="qa-extra" fillMode="flat" themeColor="neutral" [attr.aria-label]="'Action ' + n"><lc-icon name="info" /></button> }
      @if (bell) {
        <button lcShellHeader lcButton type="button" iconOnly id="qa-bell" fillMode="flat" themeColor="neutral" aria-label="Alertes, 3 non lues"><lc-icon name="bell" /><lc-badge themeColor="error" fillMode="solid" size="small" aria-hidden="true">3</lc-badge></button>
      }
      <lc-shell-search lcShellHeader>
        <lc-form-field label="Rechercher" labelHidden><lc-icon lcPrefix name="search" /><input lcInput type="search" placeholder="Rechercher" /></lc-form-field>
      </lc-shell-search>
      @if (badges) { <ng-container lcShellHeader><lc-badge status="error" size="small">Urgente</lc-badge><lc-badge size="small">Essai</lc-badge></ng-container> }
      @if (profile) {
        <button lcShellHeader type="button" id="qa-profile" aria-label="Élodie Martin" [style.margin-inline-start]="bell ? null : 'auto'" [lcMenuTriggerFor]="profileMenu" [disabled]="profileDisabled"><lc-avatar name="Élodie Martin" [src]="photo" /></button>
      } @else {
        <lc-avatar lcShellHeader name="Élodie Martin" label="Élodie Martin" style="margin-inline-start:auto" />
      }
      <lc-nav-list lcShellNav subNav="flyout" [collapsed]="collapsed()">
        <a lcNavItem routerLink="/home" icon="house" [primary]="!menu">Accueil</a>
        <a lcNavItem routerLink="/projects" icon="list-checks" [primary]="!menu" [subItems]="subItems" [badge]="counts ? '3' : undefined">Projets</a>
        <a lcNavItem routerLink="/files" icon="file-text" [primary]="!menu" [badge]="counts ? '12' : undefined">Fichiers</a>
        <a lcNavItem routerLink="/calendar" icon="calendar">Agenda</a>
        <a lcNavItem routerLink="/settings" icon="settings">Réglages</a>
        @for (n of more; track n) { <a lcNavItem routerLink="/files" [queryParams]="{ n }" icon="file-text">Dossier {{ n }}</a> }
      </lc-nav-list>
      <router-outlet />
    </lc-app-shell>
    <lc-menu #profileMenu ariaLabel="Profil"><button lcMenuItem icon="settings">Préférences</button><button lcMenuItem icon="x">Se déconnecter</button></lc-menu>`,
})
class QaFloatingFrameComponent {
  protected readonly collapsed = signal(params.has('collapsed'));
  protected readonly rtl = params.has('rtl');
  protected readonly badges = params.has('badges');
  protected readonly counts = params.has('counts');
  protected readonly bell = params.has('bell');
  protected readonly menu = params.has('menu');
  protected readonly extra = Array.from({ length: Number(params.get('extra') ?? 0) }, (_, i) => i + 1);
  protected readonly profile = params.has('profile');
  protected readonly profileDisabled = params.get('profile') === 'disabled';
  /** Photo neutre, sans réseau : un dégradé clair. */
  protected readonly photo = params.has('photo')
    ? `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#e7c9a9"/><circle cx="20" cy="16" r="8" fill="#8a5a3c"/><path d="M4 40c2-12 30-12 32 0" fill="#3f6f7f"/></svg>')}`
    : undefined;
  protected readonly more =params.has('long') ? Array.from({ length: 20 }, (_, i) => i + 1) : [];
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
