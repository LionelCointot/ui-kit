// Harnais des sous-rubriques du menu (spec 2026-12-sous-rubriques-du-menu, suite tools/qa/nav-flyout-browser.mjs) : `lc-app-shell` + `lc-nav-list` en mode `flyout`, sous un routeur à une route joker.
// CONTRAT (utilisé par la suite navigateur ; le développeur ne le change pas, il le signale) :
//   configuration lue UNE FOIS dans `location.search` au démarrage (une navigation dans l'application ne la perd donc pas) : `?shell=side|drawer|auto` (défaut `side`, passé à `navMode`), `?collapsed` (menu réduit aux icônes) ;
//   en `drawer` ou `auto` le tiroir est ouvert d'office (`[navOpen]="true"`).
//   route : `**`, une page unique (`h1` « Page ») ; l'adresse se lit dans `location.pathname`.
//   rubriques (`lc-nav-list[subNav=flyout]` dans `lcShellNav`) : « Accueil » (lien /home, sans sous-rubrique) ; « Documents » (lien /docs, `subItems` DOCS) ; « Rapports » (lien /reports, `subItems` REPORTS) ;
//   « Réglages » (`button`, `subItems` SETTINGS ; chaque clic incrémente `#click-count`) ; « Profond » (lien /deep, `subItems` : douze niveaux « Niveau 1 » à « Niveau 12 »). Toutes ont une icône.
//   DOCS : Brouillons (icône ; enfants : En cours, Relus (enfants : Validés /docs/drafts/reviewed/validated, Refusés), Rejetés, Corbeille) · Tous les documents (/docs/all ; enfants : Récents, Partagés) · Modèles (/docs/templates) · Archives (inerte) · Lettres (action, incrémente `#action-count` ; dernière ligne : la touche Fin y mène).
//   puis « Dossiers » (lien /folders, `subItems` FOLDERS : trois niveaux, dont « Cible » /elsewhere/target ; sert à CA-12b : adresse qui ne prolonge pas /elsewhere/target) et, dans `lc-nav-group` « Groupe », « Dans le groupe » (lien /grp, `subItems` GROUPED) ; REPORTS finit par une ligne au libellé très long (/reports/long).
//   `#ref-chevron` : `lc-icon name="chevron-right"` de référence ; `#after` : bouton qui suit le menu dans l'ordre de Tab.
import { Component, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { RouterLink, RouterOutlet, provideRouter } from '@angular/router';
import { LcIconComponent } from '@lionelcointot/ui-angular';
import { LcAppShellComponent } from '@lionelcointot/ui-angular/layout';
import { LcNavGroupComponent, LcNavItemComponent, LcNavListComponent } from '@lionelcointot/ui-angular/navigation';
import type { LcNavSubItem } from '@lionelcointot/ui-angular/navigation';

const params = new URLSearchParams(location.search);
const shell = (params.get('shell') ?? 'side') as 'side' | 'drawer' | 'auto';
const collapsed = params.has('collapsed');

@Component({ selector: 'qa-page', template: `<h1>Page</h1>` })
class QaPage {}

const chain = (n: number): readonly LcNavSubItem[] => {
  let node: LcNavSubItem = { label: `Niveau ${n}`, routerLink: '/deep/end' };
  for (let i = n - 1; i >= 1; i--) node = { label: `Niveau ${i}`, children: [node] };
  return [node];
};

@Component({
  selector: 'qa-root',
  imports: [RouterOutlet, RouterLink, LcAppShellComponent, LcNavListComponent, LcNavItemComponent, LcNavGroupComponent, LcIconComponent],
  template: `
    <lc-app-shell [navMode]="shell" [navOpen]="true" [navCollapsed]="collapsed" navLabel="Rubriques">
      <lc-nav-list lcShellNav aria-label="Rubriques" subNav="flyout" [collapsed]="collapsed">
        <a lcNavItem routerLink="/home" icon="info">Accueil</a>
        <a lcNavItem routerLink="/docs" icon="file-text" [subItems]="docs">Documents</a>
        <a lcNavItem routerLink="/reports" icon="landmark" [subItems]="reports">Rapports</a>
        <button lcNavItem type="button" icon="settings" [subItems]="settings" (click)="clicks.update(n => n + 1)">Réglages</button>
        <a lcNavItem routerLink="/deep" icon="info" [subItems]="deep">Profond</a>
        <a lcNavItem routerLink="/folders" icon="landmark" [subItems]="folders">Dossiers</a>
        <lc-nav-group label="Groupe"><a lcNavItem routerLink="/grp" icon="info" [subItems]="grouped">Dans le groupe</a></lc-nav-group>
      </lc-nav-list>
      <router-outlet />
      <p class="qa-page">
        <output id="click-count">{{ clicks() }}</output> <output id="action-count">{{ actions() }}</output>
        <lc-icon id="ref-chevron" name="chevron-right" /> <button type="button" id="after">Après le menu</button>
      </p>
    </lc-app-shell>
  `,
})
class App {
  protected readonly shell = shell;
  protected readonly collapsed = collapsed;
  protected readonly clicks = signal(0);
  protected readonly actions = signal(0);

  protected readonly docs: readonly LcNavSubItem[] = [
    {
      label: 'Brouillons', icon: 'file-text',
      children: [
        { label: 'En cours', routerLink: '/docs/drafts/current' },
        { label: 'Relus', children: [{ label: 'Validés', routerLink: '/docs/drafts/reviewed/validated' }, { label: 'Refusés', routerLink: '/docs/drafts/reviewed/refused' }] },
        { label: 'Rejetés', routerLink: '/docs/drafts/rejected' },
        { label: 'Corbeille', routerLink: '/docs/drafts/trash' },
      ],
    },
    { label: 'Tous les documents', routerLink: '/docs/all', children: [{ label: 'Récents', routerLink: '/docs/all/recent' }, { label: 'Partagés', routerLink: '/docs/all/shared' }] },
    { label: 'Modèles', routerLink: '/docs/templates' },
    { label: 'Archives' },
    { label: 'Lettres', action: () => this.actions.update((n) => n + 1) },
  ];
  protected readonly reports: readonly LcNavSubItem[] = [
    { label: 'Mensuels', children: [{ label: 'Janvier', routerLink: '/reports/monthly/jan' }, { label: 'Février', routerLink: '/reports/monthly/feb' }] },
    { label: 'Annuels', routerLink: '/reports/yearly' },
    { label: 'Un libellé de sous-rubrique extrêmement long, bien plus large que le panneau qui doit le couper', routerLink: '/reports/long' },
  ];
  protected readonly settings: readonly LcNavSubItem[] = [
    { label: 'Profil', routerLink: '/settings/profile' },
    { label: 'Apparence', children: [{ label: 'Clair', action: () => this.actions.update((n) => n + 1) }, { label: 'Sombre', action: () => this.actions.update((n) => n + 1) }] },
  ];
  protected readonly deep = chain(12);
  protected readonly folders: readonly LcNavSubItem[] = [{ label: 'Niveau A', children: [{ label: 'Niveau B', children: [{ label: 'Cible', routerLink: '/elsewhere/target' }] }] }];
  protected readonly grouped: readonly LcNavSubItem[] = [{ label: 'Premier', routerLink: '/grp/one' }, { label: 'Second', routerLink: '/grp/two' }];
}

void bootstrapApplication(App, { providers: [provideRouter([{ path: '**', component: QaPage }])] });
