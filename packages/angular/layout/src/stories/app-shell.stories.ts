import { provideLocationMocks } from '@angular/common/testing';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink, RouterOutlet, type Routes } from '@angular/router';
import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcAvatarComponent, LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';
import { LcFormFieldComponent, LcInputDirective } from '@lionelcointot/ui-angular/forms';
import { StoryMotionNoticeComponent, fixedExample, replayable } from '@lc/storybook';
import { LcAppShellComponent, LcShellSearchComponent, LcPageAsideDirective, LcPageComponent, LcPageHeaderActionsDirective, LcPageHeaderDirective, LcPageHeaderSubtitleDirective, LcPageHeaderTitleDirective } from '@lionelcointot/ui-angular/layout';
import { AppShellTabbarDemoComponent } from './app-shell-tabbar-demo.component';

/**
 * Application frame: header, side navigation (a drawer on narrow screens) and main content.
 * `navMode` forces the navigation layout; `auto` switches between side and drawer according to the width.
 *
 * Import: `import { LcAppShellComponent } from '@lionelcointot/ui-angular/layout';`
 */
const meta: Meta<LcAppShellComponent> = {
  title: 'Layout/App shell',
  component: LcAppShellComponent,
  decorators: [moduleMetadata({ imports: [LcAppShellComponent, LcButtonComponent, LcIconComponent] })],
  parameters: { layout: 'fullscreen' },
  argTypes: { navMode: { control: 'inline-radio', options: ['auto', 'side', 'drawer', 'none'] } },
  args: { navMode: 'auto', navLabel: 'Navigation principale' },
};
export default meta;
type Story = StoryObj<LcAppShellComponent>;

/** Every input is bound: change them in the Controls panel. */
export const Playground: Story = {
  // Contrôles sans effet dans l'état initial (texte d'état vide, erreur affichée après interaction…) : vérifiés à la main.
  parameters: { controlsCheck: { stateDependent: ['navMode'] } },
  render: (args) => ({
    props: args,
    template: `
      <lc-app-shell [navMode]="navMode" [navLabel]="navLabel">
        <strong lcShellHeader>Application</strong>
        <ul lcShellNav style="margin:0;padding:0;list-style:none">
          <li><a href="#">Première page</a></li>
          <li><a href="#">Seconde page</a></li>
        </ul>
        <p style="padding:16px">Contenu principal.</p>
      </lc-app-shell>`,
  }),
};

/** `navSticky`: the side menu stays in place under the header while the page scrolls (scroll the preview). An `overflow` set by the application on an ancestor of the frame prevents it. */
export const StickyNavigation: Story = {
  parameters: fixedExample,
  args: { navMode: 'side', navSticky: true },
  render: (args) => ({
    props: args,
    template: `
      <lc-app-shell [navMode]="navMode" [navSticky]="navSticky" navLabel="Navigation principale">
        <strong lcShellHeader>Application</strong>
        <ul lcShellNav style="margin:0;padding:0;list-style:none">
          <li><a href="#">Première page</a></li>
          <li><a href="#">Seconde page</a></li>
        </ul>
        <div style="padding:var(--lc-sys-space-4);min-height:300dvh">
          <p>Contenu long : le menu reste visible pendant le défilement.</p>
        </div>
      </lc-app-shell>`,
  }),
};

/** `navMode="none"`: no menu button, navigation or drawer; the header and the full-width content remain. */
export const WithoutNavigation: Story = {
  parameters: fixedExample,
  args: { navMode: 'none' },
  render: (args) => ({
    props: args,
    template: `
      <lc-app-shell [navMode]="navMode">
        <strong lcShellHeader>Application</strong>
        <button lcShellHeader lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" aria-label="Changer de thème" style="margin-inline-start:auto">
          <lc-icon name="sun" />
        </button>
        <div style="display:grid;place-items:center;min-height:60dvh;padding:16px">
          <p>Contenu centré, sans navigation.</p>
        </div>
      </lc-app-shell>`,
  }),
};

/**
 * `lc-shell-search` in `[lcShellHeader]`: the field you project stays in the bar on a computer; under 768 px the bar shows only a magnifier, a tap opens the field over the whole bar
 * (it widens from the magnifier, the rest of the bar fades out) with a cancel button. Escape and cancel close, clear the field and give the focus back to the magnifier.
 * `[(open)]` reads and drives the state (the labels come from `LC_LABELS`: `search`, `cancel`). View under 768 px.
 */
export const CollapsibleSearch: Story = {
  name: 'Collapsible search',
  parameters: fixedExample,
  args: { navMode: 'none' },
  decorators: [moduleMetadata({ imports: [LcShellSearchComponent, LcFormFieldComponent, LcInputDirective, LcAvatarComponent] })],
  render: (args) => ({
    props: args,
    template: `
      <lc-app-shell [navMode]="navMode">
        <strong lcShellHeader>Application</strong>
        <lc-shell-search lcShellHeader>
          <lc-form-field label="Rechercher" labelHidden>
            <lc-icon lcPrefix name="search" />
            <input lcInput type="search" placeholder="Rechercher" />
          </lc-form-field>
        </lc-shell-search>
        <lc-avatar lcShellHeader name="Élodie Martin" label="Élodie Martin" style="margin-inline-start:auto" />
        <div style="padding:16px"><p>Sous 768 px, appuyez sur la loupe.</p></div>
      </lc-app-shell>`,
  }),
};

/**
 * `collapse="always"`: the search is a magnifier at every width. From 768 px it keeps its place in the bar, the free space before it, and widens over that space towards the start of the line
 * (28rem at most, less if the previous element is closer), the icon inside the field and a cross to close it; nothing else moves. Under 768 px, same as `Collapsible search`.
 */
export const AlwaysCollapsedSearch: Story = {
  name: 'Search collapsed at every width',
  parameters: fixedExample,
  args: { navMode: 'none' },
  decorators: [moduleMetadata({ imports: [LcShellSearchComponent, LcFormFieldComponent, LcInputDirective, LcAvatarComponent] })],
  render: (args) => ({
    props: args,
    template: `
      <lc-app-shell [navMode]="navMode">
        <strong lcShellHeader>Application</strong>
        <lc-shell-search lcShellHeader collapse="always">
          <lc-form-field label="Rechercher" labelHidden>
            <lc-icon lcPrefix name="search" />
            <input lcInput type="search" placeholder="Rechercher" />
          </lc-form-field>
        </lc-shell-search>
        <lc-avatar lcShellHeader name="Élodie Martin" label="Élodie Martin" />
        <div style="padding:16px"><p>Appuyez sur la loupe.</p></div>
      </lc-app-shell>`,
  }),
};

@Component({
  imports: [LcPageComponent, RouterLink],
  template: `
    <lc-page title="Mes demandes" description="Ouvrez une demande : la page s'empile par la droite.">
      <p><a routerLink="/requests/42">Demande n° 42</a></p>
      <p>Chaque page est une vraie route : la page quittée reste visible, figée, le temps de sa sortie.</p>
    </lc-page>`,
})
class RequestsPageComponent {}

@Component({
  imports: [LcPageComponent, RouterLink],
  template: `
    <lc-page title="Demande n° 42" description="Revenir à la liste fait l'inverse : la page glisse vers la droite.">
      <p><a routerLink="/requests">Retour aux demandes</a></p>
      <p>Le titre de cette page reçoit le focus à chaque changement de page.</p>
      @for (line of lines; track line) { <p>Ligne {{ line }} : défilez, le titre de la page vient dans l'en-tête.</p> }
    </lc-page>`,
})
class RequestPageComponent {
  protected readonly lines = Array.from({ length: 30 }, (_, index) => index + 1);
}

// `title` sur la route parente : c'est lui que porte le bouton retour de l'en-tête mobile (`‹ Mes demandes`).
const stackRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'requests' },
  { path: 'requests', title: 'Mes demandes', children: [{ path: '', component: RequestsPageComponent }, { path: '42', component: RequestPageComponent }] },
];

@Component({
  selector: 'lc-app-shell-stack-demo',
  imports: [LcAppShellComponent, LcButtonComponent, RouterOutlet],
  host: { 'data-demo': 'd53' },
  template: `
    <button lcButton fillMode="outline" size="small" type="button" (click)="replay()">Rejouer</button>
    <lc-app-shell navMode="none">
      <strong lcShellHeader>Application</strong>
      <router-outlet />
    </lc-app-shell>`,
})
class AppShellStackDemoComponent {
  private readonly router = inject(Router);

  constructor() {
    // Le routeur global de Storybook (preview.ts) déclare `**` en premier et masque toute route ajoutée par la story : on remplace sa configuration.
    this.router.resetConfig(stackRoutes);
    if (!this.router.navigated || this.router.url === '/') void this.router.navigateByUrl('/requests');
  }

  /** Ouvre la demande depuis la liste, ou revient à la liste depuis la demande : une vraie navigation, donc la vraie transition. */
  protected replay(): void {
    void this.router.navigateByUrl(this.router.url.startsWith('/requests/') ? '/requests' : '/requests/42');
  }
}

/** d05 : entrée de la barre du haut au premier rendu seulement ; « Rejouer » recrée la coquille, comme un rechargement. */
@Component({
  selector: 'lc-app-shell-header-demo',
  imports: [LcAppShellComponent, LcButtonComponent],
  host: { 'data-demo': 'd05' },
  // Les coquilles de la page écoutent toutes le défilement de la fenêtre (une seule par application) : le titre d'en-tête se démontre dans d53 / d59, pas ici.
  styles: `:host ::ng-deep lc-app-shell .lc-shell__title { transition: none; }`,
  template: `
    <section #section>
      <button lcButton fillMode="outline" size="small" type="button" (click)="demo.replay(section)">Rejouer</button>
      @for (key of demo.keys(); track key) {
        <lc-app-shell navMode="none" inert>
          <strong lcShellHeader>Halden &amp; Moor</strong>
          <span lcShellHeader>Planner</span>
          <span lcShellHeader>Calendar</span>
          <span lcShellHeader>Tasks</span>
        </lc-app-shell>
      }
    </section>`,
})
class AppShellHeaderDemoComponent {
  protected readonly demo = replayable();
}

/** d59 : le titre de la page vient dans l'en-tête mobile au-delà de 80 px de défilement ; « Rejouer » fait défiler la fenêtre vers le bas puis vers le haut. */
@Component({
  selector: 'lc-app-shell-title-demo',
  imports: [LcButtonComponent],
  host: { 'data-demo': 'd59', style: 'position: fixed; inset-block-end: 16px; inset-inline-end: 16px; z-index: 1' },
  template: `<button lcButton fillMode="outline" size="small" type="button" (click)="replay()">Rejouer</button>`,
})
class AppShellTitleDemoComponent {
  protected replay(): void {
    // One crossing of the 80 px threshold per press (a scroll to the very bottom crosses it with every layout shift of the page).
    window.scrollTo(0, window.scrollY > 0 ? 0 : 120);
  }
}

const ANIMATION_CODE = `import { Component } from '@angular/core';
import { RouterOutlet, type Routes } from '@angular/router';
import { LcAppShellComponent } from '@lionelcointot/ui-angular/layout';

@Component({ selector: 'app-requests-page', template: \`<h1>Demandes</h1>\` })
export class RequestsPage {}
@Component({ selector: 'app-request-page', template: \`<h1>Demande</h1>\` })
export class RequestPage {}
@Component({ selector: 'app-plain-page', template: \`<h1>Page simple</h1>\` })
export class PlainPage {}

// Le \`title\` de la route parente nomme le bouton retour de l'en-tête mobile ; lc-app-shell anime tout seul les changements de page.
export const routes: Routes = [
  { path: 'requests', title: 'Mes demandes', children: [{ path: '', component: RequestsPage }, { path: ':id', component: RequestPage }] },
  { path: 'plain', component: PlainPage, data: { lcPageTransition: false } }, // sans transition
];

@Component({
  selector: 'app-root',
  imports: [LcAppShellComponent, RouterOutlet],
  template: \`
    <lc-app-shell navMode="none">
      <strong lcShellHeader>Application</strong>
      <router-outlet />
    </lc-app-shell>\`,
})
export class AppComponent {}`;

/**
 * Real page changes in `lc-app-shell`: below 768 px the new page stacks in from the right over the old one, which recedes by 30 % under a veil; above, a fade and a short slide.
 * "Rejouer" opens the request, then goes back to the list on the next press. Narrow the window to a phone width to see the stacking.
 * On a phone, a request (level 2) shows a back button `‹ Mes demandes` in the header (the `title` of its parent route; `Retour` without one) and the page title fades in after 80 px of scroll;
 * dragging from the left edge also goes back, the previous page showing under the finger. Give the parent routes a `title` for the back button.
 * The header content (brand, links, tools projected in `[lcShellHeader]`) drops in once, when the shell first renders, and never again on navigation; the first "Rejouer" recreates the shell.
 * Below 768 px, a bottom tab bar also appears for the sections marked `primary` (at most 4, plus "Plus" which opens the drawer): it rises in, and its pill stretches toward the tapped tab.
 */
export const Animation: Story = {
  parameters: { ...fixedExample, docs: { source: { code: ANIMATION_CODE } } },
  decorators: [
    moduleMetadata({ imports: [AppShellHeaderDemoComponent, AppShellStackDemoComponent, AppShellTitleDemoComponent, AppShellTabbarDemoComponent, StoryMotionNoticeComponent] }),
    applicationConfig({ providers: [provideLocationMocks()] }),
  ],
  render: () => ({ template: `<lc-story-motion-notice /><lc-app-shell-header-demo /><lc-app-shell-stack-demo /><lc-app-shell-title-demo /><lc-app-shell-tabbar-demo />` }),
};

@Component({
  imports: [LcPageAsideDirective, LcPageHeaderDirective, LcPageHeaderTitleDirective, LcPageHeaderSubtitleDirective, LcPageHeaderActionsDirective, LcButtonComponent, LcIconComponent, RouterLink],
  template: `
    <ng-template lcPageAside="Informations sur la demande" [mode]="mode()">
      <h2 style="margin:0 0 8px;font-size:1rem">Informations</h2>
      <p style="margin:0">Visible à droite, du haut de la barre jusqu'en bas, au-dessus de 1024 px ; en dessous, la page n'affiche que le « i ».</p>
    </ng-template>
    <ng-template lcPageHeader>
      <h1 lcPageHeaderTitle>{{ subject }}</h1>
      <span lcPageHeaderSubtitle>Reçue</span>
      <div lcPageHeaderActions><button lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" aria-label="Informations"><lc-icon name="info" /></button></div>
    </ng-template>
    <div style="padding:16px">
      <p>Le titre est celui de la page (<code>h1</code>), dans la barre en haut du contenu (centré sur téléphone, à gauche sur ordinateur) ; trop long, il défile une fois puis s'arrête avec « … » (touchez-le pour le relancer).</p>
      <p><a routerLink="/requests/short">Titre court</a> · <a routerLink="/requests/long">Titre long</a></p>
      <p><button lcButton type="button" [attr.aria-pressed]="mode() === 'overlay'" (click)="mode.set(mode() === 'push' ? 'overlay' : 'push')">Volet par-dessus</button></p>
    </div>`,
})
class PageHeaderPageComponent {
  protected readonly subject = inject(ActivatedRoute).snapshot.data['subject'] as string;
  protected readonly mode = signal<'push' | 'overlay'>('push');
}

@Component({
  imports: [LcPageComponent, RouterLink],
  template: `<lc-page title="Mes demandes"><p><a routerLink="/requests/long">Ouvrir une demande</a></p></lc-page>`,
})
class PageHeaderListComponent {}

const pageHeaderRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'requests' },
  {
    path: 'requests', title: 'Mes demandes',
    children: [
      { path: '', component: PageHeaderListComponent },
      { path: 'short', component: PageHeaderPageComponent, data: { subject: 'Électricité' } },
      { path: 'long', component: PageHeaderPageComponent, data: { subject: "Fuite d'eau au plafond de la cave du bâtiment B près du local poubelles" } },
    ],
  },
];

@Component({
  selector: 'lc-app-shell-page-header-demo',
  imports: [LcAppShellComponent, RouterOutlet],
  template: `<lc-app-shell navMode="none"><strong lcShellHeader lcShellBrand>Application</strong><router-outlet /></lc-app-shell>`,
})
class AppShellPageHeaderDemoComponent {
  constructor() {
    const router = inject(Router);
    router.resetConfig(pageHeaderRoutes); // le routeur global de Storybook masque les routes ajoutées par la story
    if (!router.navigated || router.url === '/') void router.navigateByUrl('/requests');
  }
}

const PAGE_HEADER_CODE = `import { Component, signal } from '@angular/core';
import { LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';
import { LcPageHeaderActionsDirective, LcPageHeaderDirective, LcPageHeaderSubtitleDirective, LcPageHeaderTitleDirective } from '@lionelcointot/ui-angular/layout';

@Component({
  selector: 'app-ticket-page',
  imports: [LcPageHeaderDirective, LcPageHeaderTitleDirective, LcPageHeaderSubtitleDirective, LcPageHeaderActionsDirective, LcButtonComponent, LcIconComponent],
  template: \`
    <ng-template lcPageHeader>
      <h1 lcPageHeaderTitle>{{ subject() }}</h1>
      <span lcPageHeaderSubtitle>Reçue</span>
      <div lcPageHeaderActions>
        <button lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" aria-label="Informations"><lc-icon name="info" /></button>
      </div>
    </ng-template>
    <p>Contenu de la page.</p>\`,
})
export class TicketPageComponent {
  protected readonly subject = signal('Électricité');
}`;

/**
 * Page bar: a page puts `lcPageHeader` on an `ng-template` and `lc-app-shell` renders it at the top of its content, before the page, while the page is shown: back, title (`h1`), subtitle, actions on the right.
 * On desktop the back button reads "< parent" and the shell header keeps only the brand. Below 768 px the shell header hides (inert), the bar takes its place with a centered title and the back becomes a chevron alone (it keeps its accessible name); the bar fades when the page changes instead of sliding with it.
 * `lcPageAside` (on an `ng-template` too) adds a side panel: above 1024 px the shell puts it on the right of its content, full height from the top of the bar, which only covers the content column; below, nothing is rendered. Its width is `--lc-shell-aside-width`.
 * With `mode="overlay"` (default `push`), the panel floats above the page at its end edge (the content keeps its width) and slides in and out; it is not modal.
 * Open the long title: it scrolls once from right to left, then stops at the start with an ellipsis.
 */
export const PageHeader: Story = {
  parameters: { ...fixedExample, docs: { source: { code: PAGE_HEADER_CODE } } },
  decorators: [
    moduleMetadata({ imports: [AppShellPageHeaderDemoComponent] }),
    applicationConfig({ providers: [provideLocationMocks()] }),
  ],
  render: () => ({ template: `<lc-app-shell-page-header-demo />` }),
};

@Component({
  selector: 'lc-app-shell-themed-header-demo',
  imports: [LcAppShellComponent, LcPageHeaderDirective, LcPageHeaderTitleDirective, LcPageHeaderSubtitleDirective, LcButtonComponent, LcAvatarComponent, LcInputDirective],
  template: `
    <div style="--lc-shell-header-background:#101828;--lc-shell-header-color:#f8fafc;--lc-shell-header-accent:#f59e0b;--lc-shell-header-on-accent:#111827">
      <lc-app-shell navMode="none">
        <strong lcShellHeader>Application</strong>
        <button lcShellHeader lcButton type="button" fillMode="flat" themeColor="neutral">Aide</button>
        <button lcShellHeader lcButton type="button">Nouveau</button>
        <input lcShellHeader lcInput aria-label="Rechercher" placeholder="Rechercher" style="flex:0 1 calc(var(--lc-sys-space-16) * 4);margin-inline-start:auto" />
        <lc-avatar lcShellHeader name="Élodie Martin" label="Élodie Martin" />
        <ng-template lcPageHeader>
          <h1 lcPageHeaderTitle>Mon projet</h1>
          <span lcPageHeaderSubtitle>En cours</span>
        </ng-template>
        <p style="padding:16px">Contenu de la page.</p>
      </lc-app-shell>
    </div>`,
})
class AppShellThemedHeaderDemoComponent {}

const THEMED_HEADER_CODE = `import { Component } from '@angular/core';
import { LcAvatarComponent, LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcInputDirective } from '@lionelcointot/ui-angular/forms';
import { LcAppShellComponent } from '@lionelcointot/ui-angular/layout';

// In a theme file (*.tokens.json) built by lc-tokens: shell.header-background, shell.header-color, shell.header-accent,
// shell.header-on-accent (literal colors). Here the same four properties are set on a container.
@Component({
  selector: 'app-root',
  imports: [LcAppShellComponent, LcButtonComponent, LcAvatarComponent, LcInputDirective],
  template: \`
    <div style="--lc-shell-header-background:#101828;--lc-shell-header-color:#f8fafc;--lc-shell-header-accent:#f59e0b;--lc-shell-header-on-accent:#111827">
      <lc-app-shell navMode="none">
        <strong lcShellHeader>Application</strong>
        <button lcShellHeader lcButton type="button" fillMode="flat" themeColor="neutral">Aide</button>
        <button lcShellHeader lcButton type="button">Nouveau</button>
        <input lcShellHeader lcInput aria-label="Rechercher" placeholder="Rechercher" style="flex:0 1 calc(var(--lc-sys-space-16) * 4);margin-inline-start:auto" />
        <lc-avatar lcShellHeader name="Élodie Martin" label="Élodie Martin" />
      </lc-app-shell>
    </div>\`,
})
export class AppComponent {}`;

/**
 * Header colors given by the theme: `--lc-shell-header-background`, `--lc-shell-header-color` (its presence turns the local color scope on), `--lc-shell-header-accent` and `--lc-shell-header-on-accent`.
 * Text, flat and filled buttons, the editable field, the avatar and the page bar stay readable on the dark header; `lc-tokens check` verifies the text contrast.
 */
export const ThemedHeader: Story = {
  name: 'Themed header',
  parameters: { ...fixedExample, docs: { source: { code: THEMED_HEADER_CODE } } },
  decorators: [moduleMetadata({ imports: [AppShellThemedHeaderDemoComponent] })],
  render: () => ({ template: `<lc-app-shell-themed-header-demo />` }),
};
