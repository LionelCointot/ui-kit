// Harnais du cadre : `lc-app-shell` avec un en-tête garni (texte, boutons, champ modifiable, avatar, menu) et une barre de page (tools/qa/cadre-couleurs-browser.mjs, spec 2026-12-cadre-couleurs-d-entete).
// CONTRAT (le développeur ne le change pas, il le signale) : paramètres d'URL seulement.
//   ?data-theme=default|dark   thème de base posé sur <html> (défaut default)
//   ?v=--nom=valeur            propriété personnalisée posée sur <html> (répétable ; valeur encodée : `%23101828`)
//   ?css=/chemin.css           feuille ajoutée en dernier dans <head>, attendue avant le rendu (le banc la sert par page.route)
//   ?bar                       barre de page `lcPageHeader` (titre `h1`)    ?sub   adresse à deux segments : avec ?bar et un téléphone, la barre remplace l'en-tête
// Éléments de l'en-tête (`[lcShellHeader]`) : .qa-text, .qa-muted, .qa-flat (bouton plat), .qa-solid (bouton plein), input.qa-input (modifiable), input.qa-input-page (même champ dans la page, hors de l'en-tête), .qa-avatar, .qa-menu-trigger ; menu : button[lcMenuItem].
import { Component, inject } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { LcAvatarComponent, LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcInputDirective } from '@lionelcointot/ui-angular/forms';
import { LcAppShellComponent, LcPageHeaderDirective, LcPageHeaderTitleDirective } from '@lionelcointot/ui-angular/layout';
import { LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective } from '@lionelcointot/ui-angular/navigation';

const params = new URLSearchParams(location.search);
const root = document.documentElement;
root.setAttribute('data-theme', params.get('data-theme') ?? 'default');
for (const declaration of params.getAll('v')) {
  const at = declaration.indexOf('=');
  root.style.setProperty(declaration.slice(0, at), declaration.slice(at + 1));
}
const sheets = params.getAll('css').map((href) => new Promise<void>((resolve) => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.onload = link.onerror = () => resolve();
  document.head.append(link);
}));

@Component({ selector: 'qa-page', template: '' })
class QaPage {}

@Component({
  selector: 'qa-root',
  imports: [LcAppShellComponent, LcPageHeaderDirective, LcPageHeaderTitleDirective, LcButtonComponent, LcAvatarComponent, LcInputDirective, LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective],
  template: `
    <lc-app-shell navLabel="Rubriques" navMode="none">
      <div lcShellHeader class="qa-hdr">
        <strong class="qa-text">Harnais</strong>
        <small class="qa-muted">Discret</small>
        <button lcButton fillMode="flat" class="qa-flat" type="button">Plat</button>
        <button lcButton fillMode="solid" themeColor="primary" class="qa-solid" type="button">Plein</button>
        <input lcInput class="qa-input" aria-label="Recherche" placeholder="Rechercher" />
        <lc-avatar class="qa-avatar" name="Alice Test" />
        <button lcButton fillMode="flat" class="qa-menu-trigger" type="button" [lcMenuTriggerFor]="menu">Menu</button>
        <lc-menu #menu><button lcMenuItem type="button">Entrée</button></lc-menu>
      </div>
      @if (bar) { <ng-template lcPageHeader><h1 lcPageHeaderTitle>Titre de la page</h1></ng-template> }
      <p>Contenu de la page.</p>
      <input lcInput class="qa-input-page" aria-label="Champ de la page" placeholder="Rechercher" />
    </lc-app-shell>
  `,
})
class App {
  protected readonly bar = params.has('bar');
  constructor() {
    if (params.has('sub')) void inject(Router).navigateByUrl(`/a/b${location.search}`);
  }
}

await Promise.all(sheets);
void bootstrapApplication(App, { providers: [provideRouter([{ path: '**', component: QaPage }])] });
