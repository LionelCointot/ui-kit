// Harnais du cadre : `lc-app-shell` avec un menu de N rubriques et une page de hauteur choisie (tools/qa/cadre-menu-browser.mjs, spec 2026-12-cadre-menu-en-place).
// CONTRAT (le développeur ne le change pas, il le signale) : paramètres d'URL de structure seulement.
//   ?sticky            navSticky vrai          ?collapsed   navCollapsed vrai        ?navMode=side|drawer|none (défaut auto)
//   ?rows=N            rubriques du menu (défaut 10) : `ul[lcShellNav] > li.qa-row > a`
//   ?page=PX           hauteur du contenu de la page en px (défaut 4000), `.qa-filler`
//   ?wide-header       9 éléments de 110 px dans `[lcShellHeader]` : une ligne à 1 280 px, deux à 1 024 px
//   ?bar               barre de page `lcPageHeader` (titre `h1`)
//   ?sub               adresse à deux segments (/a/b) : niveau 2, comme une sous-page (avec ?bar et un téléphone, l'en-tête du cadre cède sa place)
//   window.__qa.setSticky(boolean) : change navSticky à chaud (CA-6).
// `NO_ERRORS_SCHEMA` : la liaison `[navSticky]` se construit avant que l'entrée existe (elle est alors posée sur l'élément sans effet) ; elle est prise pour l'entrée une fois T1 faite.
import { NO_ERRORS_SCHEMA, Component, inject, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { LcAppShellComponent, LcPageHeaderDirective, LcPageHeaderTitleDirective } from '@lionelcointot/ui-angular/layout';

const params = new URLSearchParams(location.search);
const number = (name: string, fallback: number) => (params.has(name) ? Number(params.get(name)) : fallback);

@Component({
  selector: 'qa-page',
  template: '',
})
class QaPage {}

@Component({
  selector: 'qa-root',
  imports: [LcAppShellComponent, LcPageHeaderDirective, LcPageHeaderTitleDirective],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <lc-app-shell navLabel="Rubriques" [navMode]="navMode" [navCollapsed]="collapsed" [navSticky]="sticky()">
      <strong lcShellHeader>Harnais</strong>
      @for (n of headerItems; track n) { <span lcShellHeader class="qa-hdr-item">Action {{ n }}</span> }
      <ul lcShellNav>
        @for (n of rows; track n) { <li class="qa-row"><a href="#r{{ n }}" id="r{{ n }}">Rubrique {{ n }}</a></li> }
      </ul>
      @if (bar) { <ng-template lcPageHeader><h1 lcPageHeaderTitle>Titre de la page</h1></ng-template> }
      <div class="qa-filler" [style.block-size.px]="pageHeight"></div>
    </lc-app-shell>
  `,
})
class App {
  protected readonly navMode = (params.get('navMode') ?? 'auto') as 'auto' | 'side' | 'drawer' | 'none';
  protected readonly collapsed = params.has('collapsed');
  protected readonly sticky = signal(params.has('sticky'));
  protected readonly bar = params.has('bar');
  protected readonly pageHeight = number('page', 4000);
  protected readonly rows = Array.from({ length: number('rows', 10) }, (_, i) => i + 1);
  protected readonly headerItems = params.has('wide-header') ? Array.from({ length: 9 }, (_, i) => i + 1) : [];

  constructor() {
    (window as unknown as { __qa: unknown }).__qa = { setSticky: (value: boolean) => this.sticky.set(value) };
    if (params.has('sub')) void inject(Router).navigateByUrl(`/a/b${location.search}`);
  }
}

void bootstrapApplication(App, { providers: [provideRouter([{ path: '**', component: QaPage }])] });
