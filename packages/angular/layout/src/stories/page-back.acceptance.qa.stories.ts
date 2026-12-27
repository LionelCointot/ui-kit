import { provideLocationMocks } from '@angular/common/testing';
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet, type Routes } from '@angular/router';
import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';
import { LcAppShellComponent, LcPageComponent } from '@lionelcointot/ui-angular/layout';

// Fixtures de docs/specs/2026-12-duree-des-toasts-et-retour-de-page.md, CA-4 et CA-5 ; pilotées par tools/qa/page-back-browser.mjs, sans `play`.

const IMPORTS = [LcPageComponent, LcButtonComponent, LcIconComponent, RouterLink];
const BACK = '<a lcPageBack lcButton iconOnly fillMode="flat" themeColor="neutral" routerLink="/liste" aria-label="Retour à Liste"><lc-icon name="chevron-left" /></a>';

@Component({
  imports: IMPORTS,
  template: `<lc-page title="Liste"><a id="to-back" routerLink="/liste/42">Avec retour</a> <a id="to-plain" routerLink="/liste/43">Sans retour</a></lc-page>`,
})
class ListPageComponent {}

@Component({
  imports: IMPORTS,
  template: `<lc-page title="Détail">${BACK}<a id="to-list" routerLink="/liste">Liste</a> <a id="to-plain" routerLink="/liste/43">Sans retour</a><div style="block-size:150vh"></div></lc-page>`,
})
class BackPageComponent {}

@Component({ imports: IMPORTS, template: `<lc-page title="Sans retour"><a id="to-back" routerLink="/liste/42">Avec retour</a></lc-page>` })
class PlainPageComponent {}

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'liste' },
  { path: 'liste', title: 'Liste', children: [{ path: '', component: ListPageComponent }, { path: '42', component: BackPageComponent }, { path: '43', component: PlainPageComponent }] },
];

@Component({
  selector: 'lc-qa-page-back-app',
  imports: [LcAppShellComponent, RouterOutlet],
  template: `<lc-app-shell navMode="none"><strong lcShellHeader lcShellBrand>Marque</strong><router-outlet /></lc-app-shell>`,
})
class PageBackAppComponent {
  constructor() {
    // Le routeur de Storybook (preview.ts) déclare `**` en premier : on remplace sa configuration.
    const router = inject(Router);
    router.resetConfig(routes);
    if (!router.navigated || router.url === '/') void router.navigateByUrl('/liste');
  }
}

const meta: Meta = {
  title: 'QA/Layout/Page : retour',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [moduleMetadata({ imports: [PageBackAppComponent, ...IMPORTS] }), applicationConfig({ providers: [provideLocationMocks()] })],
};
export default meta;
type Story = StoryObj;

/** Coquille à routeur : liste (niveau 1), sous-page avec `[lcPageBack]` (`#to-back`) et sous-page sans (`#to-plain`). */
export const Shell: Story = { render: () => ({ template: `<lc-qa-page-back-app />` }) };

const LONG = 'Tableau de bord des demandes en attente de validation par le responsable';

/** Titre court puis long, avec description et actions, puis une page sans retour. */
export const Titles: Story = {
  render: () => ({
    props: { long: LONG },
    template: `
      <lc-page id="short" title="Tableau de bord">${BACK}<button lcPageActions lcButton type="button">Ajouter</button></lc-page>
      <lc-page id="long" [title]="long" description="Toutes les demandes du mois, de la plus récente à la plus ancienne, avec leur état.">${BACK}<button lcPageActions lcButton type="button">Ajouter</button></lc-page>
      <lc-page id="none" title="Tableau de bord" description="Sans retour."><button lcPageActions lcButton type="button">Ajouter</button></lc-page>`,
  }),
};
