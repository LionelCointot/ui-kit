// Harnais des transitions de page (spec 2026-12-mouvement-v2, CA-32 à CA-35) : application `lc-app-shell` à routeur réel, reprise de l'essai de l'étiquette `archive/spike-motion-pages` (ancienne branche `spike/motion-pages`).
// Elle ne contient aucune logique de transition ni aucune directive de transition : `lc-app-shell` pose `lcPageTransitions` sur son `main` (contrat de T13b).
// CONTRAT (utilisé par tools/qa/page-transitions-browser.mjs ; le développeur ne le change pas, il le signale) :
//   routes : /requests (titre « Mes demandes », niveau 1) > /requests/:id (« Demande n° :id », niveau 2) > /requests/:id/history (« Historique », niveau 3) ; /notifications (« Notifications », niveau 1, 2e rubrique) ;
//            /plain (`data: { lcPageTransition: false }`) ; /old-requests (redirectTo requests/42) ; /secret (garde qui redirige vers /notifications) ; '' redirige vers /requests.
//   page : `.qa-page` (hôte de QaPage) contenant un `h1[tabindex=-1]` (titre de la route), `#note` (champ), `#btn`, `#aud` (audio) et `#play`, les liens `#l-*` ci-dessous et 60 `p.line` (la page défile) ; la page est le seul contenu du routeur.
//   rubriques de la barre latérale (`lc-nav-list`, `a[lcNavItem] primary`) : « Mes demandes » (/requests), « Notifications » (/notifications) ; en-tête : `strong#hdr-title`.
//   `Historique` est la page à `max-width` centrée (`.qa-narrow`, 480 px) : CA-1 de 2026-12-mouvement-complements (empilement sur ordinateur, largeur de `main` et non de la page).
//   /requests/panels (« Panneaux », niveau 2, `QaPanels` : `lc-swipe-panels#qa-strip` pleine largeur (marge négative : la bande touche le bord) de deux panneaux `lcSwipePanel`) ; lien `#l-panels` sur `QaPage`.
//   /requests/short (« Courte », niveau 2, `QaShort` : `.qa-page` court, `.qa-hidden` masqué par la feuille du composant, liens `#l-list` et `#l-deeper`) > /requests/short/deeper (« Plus profond », niveau 3, `QaPage`) ; lien `#l-short` sur `QaPage`.
//   /staff/queue (« Ma file », 2 segments, 3e rubrique : niveau 1) ; /staff/tickets/:id (« Ticket », sans page parente titrée : niveau 3) ; liens #l-queue et #l-ticket.
//   /requests/immersive (« Immersive », niveau 2, `data: { lcTabbar: 'hidden' }`, CT-CA-4) ; lien #l-hidden.
//   /cascade (« Cascade », niveau 1, `QaCascade` : cartes pleine largeur (marge négative : elles touchent le bord, donc débordent), 12 cartes `lcReveal="right"` sous `lcStagger`, puis 12 cartes `card` / `tilt` sans `lcStagger`) : scénario `barre`, ouverte en lien direct.
//   `.qa-banner` : bandeau de 24 px placé AVANT le `router-outlet` (contenu hors page : jamais animé ni copié, CT-CA-1) ; /own-focus (`data: { lcOwnFocus: true }`, CT-CA-2) ; lien #l-own.
//   /header (« En-tête », titre « Électricité ») et /header-long (titre long) : `QaHeaderPage` avec `lcPageHeader` (h1 `lcPageHeaderTitle`, sous-titre, actions), boutons `#set-short` / `#set-long` ; scénarios de tools/qa/page-header-browser.mjs (CT-CA-6).
//   /summary (« Résumé », niveau 1, `QaSummary` : 24 lignes, plus haute que l'écran, bien plus courte que la page quittée) ; lien #l-summary sur `QaPage` (CT-CA-1b).
//   /requests/new (« Nouvelle demande », niveau 2) et /requests/locked (« Verrouillée », niveau 2, `canDeactivate` refuse tant que `window.qaLock`) : `QaForm`, bouton `#send` = `LcPageNav.navigateFrom('/requests', ['/requests', 42])` ; liens #l-new et #l-locked sur `QaPage` (2026-12-retour-page-precedente).
//   /toto (« Toto », niveau 1, `QaTiles` : tuiles `data-lc-page-tile`, dont « Toto » vers /tata et « Carnet » vers /toto/carnet, la dernière tout en bas, et `#tray`, qui ouvre un tiroir non modal où la tuile `#t-tray` mène à /toto/carnet et le ferme, et `#t-tray-notif` à /notifications ; `#go-notif` y va par programme ; la classe `qa-refuse` sur `<body>` fait refuser de quitter la page) ; /tata (« Tata », niveau 1) et /toto/carnet (« Carnet », niveau 2) : `QaRoom`,
//            sans « ‹ » du kit sur ordinateur, boutons #own-back (`LcPageNav.back()`), liens #r-lot (/toto/carnet/lot, « Lot », niveau 3), #r-toto, #r-cascade et #r-notif.
//   Pages réalistes (spec 2027-01-mouvement-des-pages, src/pages.ts ; logo de l'en-tête `#hdr-title`, lien `lcShellBrand` vers /home ; menu : « Accueil », « Dossiers » avant les trois autres) :
//   /home (« Accueil », niveau 1, `QaHome` : 6 tuiles `data-lc-page-tile` + `data-lc-page-name` en grille de 2, `lcReveal="card"` sous `lcStagger="cards"` : #h-folders #h-items #h-talk #h-notif #h-first #h-summary).
//   /folders (« Dossiers », niveau 1, `QaFolders` : 30 lignes-cartes `li.qa-row#f-<n>[data-lc-page-tile]` contenant `a[data-lc-page-name]`, lues en retard de `window.qaLatency ?? 150` ms (squelette `lc-skeleton`, `[aria-busy]`) ;
//            `select#sort` (2e option choisie par programme), cases `#pill-a` `#pill-b`, champ `#search`, `canvas`, bouton `#f-reload` (relit : squelette puis lignes neuves), bouton principal `position: fixed` `.qa-action`).
//   /folders/:id (titre = nom du dossier, connu tout de suite, niveau 2, `QaFolder` : `lc-page`, `#page-back[lcPageBack]` vers /folders, 6 cases `data-lc-page-tile` en `lcReveal="card"`, liens #to-items (/items?folder=:id), #to-talk, #to-query (`?x=1`, empile une entrée)).
//   /items (« Éléments », niveau 1, PAS au menu, `QaItems` : 20 lignes lues en retard, liens vers /folders/:n).
//   /talk/:id (« Discussion », niveau 2, `lcTabbar: 'hidden'`, `QaTalk` : hauteur fixe donnée par le parent, `.qa-log` qui défile et démarre en bas, champ `#say`).
//   liens : #l-list #l-42 #l-42r(replaceUrl) #l-43 #l-hist #l-notif #l-old #l-secret #l-query(?tab=2) #l-fragment(#bas) #l-plain #l-skip(skipLocationChange vers /notifications).
// Se construit par `npm run build` (dist/ui-angular, packages/tokens/dist) puis `node tools/qa/page-transitions-browser.mjs`.
import { Component, inject, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { ActivatedRoute, ActivatedRouteSnapshot, ResolveFn, Router, RouterLink, RouterOutlet, Routes, provideRouter, withInMemoryScrolling } from '@angular/router';
import { LcFillDirective, LcRevealDirective, LcSplitTextDirective, LcStaggerDirective } from '@lionelcointot/ui-angular';
import { LcAppShellComponent, LcPageAsideDirective, LcPageNav, LcPageHeaderActionsDirective, LcPageHeaderDirective, LcPageHeaderSubtitleDirective, LcPageHeaderTitleDirective } from '@lionelcointot/ui-angular/layout';
import { LcDialogComponent, LcDialogRef, LcDialogService } from '@lionelcointot/ui-angular/overlay';
import { LcNavItemComponent, LcNavListComponent, LcSwipePanelDirective, LcSwipePanelsComponent } from '@lionelcointot/ui-angular/navigation';
import { QaFolder, QaFolders, QaHome, QaItems, QaTalk, folderTitle } from './pages';

const demandTitle: ResolveFn<string> = (route: ActivatedRouteSnapshot) => `Demande n° ${route.paramMap.get('id')}`;

@Component({
  selector: 'qa-page',
  imports: [RouterLink],
  host: { class: 'qa-page', '[class.qa-narrow]': "title === 'Historique'" },
  template: `
    <h1 tabindex="-1">{{ title }}</h1>
    <p><input aria-label="Note" id="note" name="note" placeholder="champ interactif"> <button type="button" id="btn">Bouton</button> <button type="button" id="play" (click)="play()">Lire</button> <audio id="aud" loop [src]="sound"></audio></p>
    <p>
      <a id="l-list" routerLink="/requests">Liste</a> ·
      <a id="l-42r" routerLink="/requests/42" [replaceUrl]="true">Demande 42 (replaceUrl)</a> ·
      <a id="l-42" routerLink="/requests/42">Demande 42</a> ·
      <a id="l-43" routerLink="/requests/43">Demande 43</a> ·
      <a id="l-hist" routerLink="/requests/42/history">Historique 42</a> ·
      <a id="l-panels" routerLink="/requests/panels">Page à panneaux balayables</a> ·
      <a id="l-short" routerLink="/requests/short">Page courte (styles propres)</a> ·
      <a id="l-notif" routerLink="/notifications">Notifications</a> ·
      <a id="l-summary" routerLink="/summary">Résumé (rubrique plus courte que la page quittée)</a> ·
      <a id="l-queue" routerLink="/staff/queue">Ma file (rubrique à 2 segments)</a> ·
      <a id="l-ticket" routerLink="/staff/tickets/7">Ticket 7 (sans parent)</a> ·
      <a id="l-old" routerLink="/old-requests">Ancien lien (redirection)</a> ·
      <a id="l-secret" routerLink="/secret">Secret (garde)</a> ·
      <a id="l-query" routerLink="/requests" [queryParams]="{ tab: 2 }">Même page, ?query</a> ·
      <a id="l-fragment" routerLink="/requests" fragment="bas">Même page, fragment</a> ·
      <a id="l-plain" routerLink="/plain">Route sans transition</a> ·
      <a id="l-cascade" routerLink="/cascade">Cascade (même niveau)</a> ·
      <a id="l-header" routerLink="/header">En-tête de page (lcPageHeader)</a> ·
      <a id="l-header-deep" routerLink="/requests/short/header">En-tête de page en sous-page</a> ·
      <a id="l-own" routerLink="/own-focus">Route qui place son focus (lcOwnFocus)</a> ·
      <a id="l-hidden" routerLink="/requests/immersive">Route sans barre d'onglets (lcTabbar)</a> ·
      <a id="l-new" routerLink="/requests/new">Nouvelle demande</a> ·
      <a id="l-locked" routerLink="/requests/locked">Demande verrouillée</a> ·
      <button type="button" id="l-skip" (click)="skip()">Sans changer l'URL (skipLocationChange)</button>
    </p>
    @for (n of lines; track n) { <p class="line">{{ title }} - ligne {{ n }}</p> }
  `,
})
export class QaPage {
  private readonly router = inject(Router);
  protected readonly title = inject(ActivatedRoute).snapshot.title ?? '?';
  protected readonly lines = Array.from({ length: 60 }, (_, i) => i + 1);
  protected readonly sound = URL.createObjectURL(silence());
  protected play(): void { void (document.querySelector('main #aud') as HTMLAudioElement | null)?.play(); }
  protected skip(): void { void this.router.navigateByUrl('/notifications', { skipLocationChange: true }); }
}

/** Tiroir ouvert hors de `<main>` : sa tuile le ferme et mène à « Carnet ». */
@Component({
  selector: 'qa-tray',
  imports: [LcDialogComponent, RouterLink],
  template: `<lc-dialog title="Tiroir"><a data-lc-page-tile id="t-tray" class="qa-tray-tile" routerLink="/toto/carnet" (click)="ref.close()"><span data-lc-page-name>Carnet</span></a><a data-lc-page-tile id="t-tray-notif" class="qa-tray-tile" routerLink="/notifications">Notifications</a></lc-dialog>`,
  styles: '.qa-tray-tile { display: grid; align-content: end; block-size: 120px; padding: 16px; border: 1px solid; border-radius: 12px; font-size: 18px; }',
})
export class QaTray {
  protected readonly ref = inject(LcDialogRef);
}

/** Page de tuiles : la tuile « Toto » mène à une page qui ne porte pas son nom. */
@Component({
  selector: 'qa-tiles',
  imports: [RouterLink],
  host: { class: 'qa-page qa-tiles' },
  template: `
    <h1 tabindex="-1">Toto</h1>
    <p><button type="button" id="tray" (click)="openTray()">Ouvrir le tiroir</button> <button type="button" id="go-notif" (click)="router.navigateByUrl('/notifications')">Aller sans lien</button></p>
    <div class="qa-tiles__grid">
      <a data-lc-page-tile id="t-toto" class="qa-tile" routerLink="/tata"><span data-lc-page-name>Toto</span><small>mène à Tata</small></a>
      <div data-lc-page-tile id="t-carnet" class="qa-tile"><a routerLink="/toto/carnet"><span data-lc-page-name>Carnet</span></a><small>vingt-huit lots</small></div>
      <a data-lc-page-tile id="t-carnet-2" class="qa-tile" routerLink="/toto/carnet"><span data-lc-page-name>Carnet</span><small>encore</small></a>
      <a id="t-plain" class="qa-tile" routerLink="/toto/simple"><span>Simple</span><small>non marquée</small></a>
    </div>
    @for (n of lines; track n) { <p class="line">Toto - ligne {{ n }}</p> }
    <a data-lc-page-tile id="t-bas" class="qa-tile" routerLink="/toto/bas"><span data-lc-page-name>Bas</span></a>
  `,
  styles: '.qa-tiles__grid { display: flex; flex-wrap: wrap; gap: 16px; } .qa-tile { display: grid; gap: 8px; align-content: end; inline-size: 200px; block-size: 120px; padding: 16px; box-sizing: border-box; border: 1px solid; border-radius: 12px; font-size: 18px; } small { font-size: 13px; }',
})
export class QaTiles {
  protected readonly router = inject(Router);
  private readonly dialogs = inject(LcDialogService);
  protected openTray(): void {
    this.dialogs.open(QaTray, { placement: 'end', modal: false });
  }
  protected readonly lines = Array.from({ length: 40 }, (_, i) => i + 1);
}

/** Page ouverte par une tuile : son propre bouton de retour, un lien vers la page des tuiles, un lien ailleurs. */
@Component({
  selector: 'qa-room',
  imports: [LcSplitTextDirective, RouterLink],
  host: { class: 'qa-page' },
  template: `
    <h1 tabindex="-1" [lcSplitText]="title"></h1>
    <p><button type="button" id="own-back" (click)="nav.back()">Revenir</button> · <a id="r-lot" routerLink="/toto/carnet/lot">Un lot</a> · <a id="r-toto" routerLink="/toto">Les tuiles</a> · <a id="r-cascade" routerLink="/cascade">Cascade</a> · <a id="r-notif" routerLink="/notifications">Ailleurs</a></p>
    @for (n of lines; track n) { <p class="line">{{ title }} - ligne {{ n }}</p> }
  `,
})
export class QaRoom {
  protected readonly nav = inject(LcPageNav);
  protected readonly title = inject(ActivatedRoute).snapshot.title ?? '?';
  protected readonly lines = Array.from({ length: 30 }, (_, i) => i + 1);
}

/** Formulaire de création : `#send` ouvre la demande 42 en posant la liste comme page précédente (`navigateFrom`). */
@Component({
  selector: 'qa-form',
  host: { class: 'qa-page' },
  template: `
    <h1 tabindex="-1">{{ title }}</h1>
    <button type="button" id="send" (click)="send()">Envoyer</button>
  `,
})
export class QaForm {
  private readonly nav = inject(LcPageNav);
  protected readonly title = inject(ActivatedRoute).snapshot.title ?? '?';
  protected send(): void { void this.nav.navigateFrom('/requests', ['/requests', 42]); }
}

/** Rubrique de niveau 1 plus courte que la page quittée mais plus haute que l'écran : arriver dessus depuis une page défilée oblige le navigateur à ramener `scrollY` (CT-CA-1b). */
@Component({
  selector: 'qa-summary',
  host: { class: 'qa-page' },
  template: `
    <h1 tabindex="-1">Résumé</h1>
    @for (n of lines; track n) { <p class="line">Résumé - ligne {{ n }}</p> }
  `,
})
export class QaSummary {
  protected readonly lines = Array.from({ length: 24 }, (_, i) => i + 1);
}

/** Page courte dont un élément n'est masqué que par la feuille de style du composant (retirée du `<head>` quand la page est détruite) : CA de la copie figée stylée et de la page entrante qui couvre `main`. */
@Component({
  selector: 'qa-short',
  imports: [RouterLink],
  host: { class: 'qa-page qa-short' },
  template: `
    <h1 tabindex="-1">Courte</h1>
    <p class="qa-hidden">Masqué par le style du composant</p>
    <p><a id="l-list" routerLink="/requests">Liste</a> · <a id="l-deeper" routerLink="/requests/short/deeper">Plus profond</a></p>
  `,
  styles: '.qa-hidden { display: none; }',
})
export class QaShort {}

/** Page à panneaux balayables (`lcSwipePanel`) pleine largeur : le geste de retour parti de la bande de bord ne doit pas être pris par la bande. */
@Component({
  selector: 'qa-panels',
  imports: [RouterLink, LcSwipePanelsComponent, LcSwipePanelDirective],
  host: { class: 'qa-page qa-panels' },
  template: `
    <h1 tabindex="-1">Panneaux</h1>
    <p><a id="l-list" routerLink="/requests">Liste</a></p>
    <lc-swipe-panels id="qa-strip" style="block-size: 70vh; margin-inline: calc(var(--lc-sys-space-4) * -1)">
      <section lcSwipePanel>Premier panneau</section>
      <section lcSwipePanel>Second panneau</section>
    </lc-swipe-panels>
  `,
})
export class QaPanels {}

/** Page d'arrivée en cascade (`lcReveal` en glissement, cartes et indicateurs inclinés, avec et sans `lcStagger`) : /cascade, ouverte en lien direct (aucune transition de page, seule la cascade déborde). */
@Component({
  selector: 'qa-cascade',
  imports: [LcFillDirective, LcRevealDirective, LcSplitTextDirective, LcStaggerDirective],
  host: { class: 'qa-page qa-cascade' },
  template: `
    <h1 tabindex="-1">Cascade</h1>
    <p class="qa-split" lcSplitText="Titre découpé"></p>
    <div class="qa-gauge" [lcFill]="0.6"></div>
    <div lcStagger>@for (n of items; track n) { <div class="qa-card" lcReveal="right">{{ n }}</div> }</div>
    @for (n of items; track n) { <div class="qa-card" [lcReveal]="n % 2 ? 'card' : 'tilt'">{{ n }}</div> }
  `,
  styles: '.qa-gauge { block-size: 8px; background: CanvasText; } .qa-card { block-size: 3rem; margin: 0 -12px 0.5rem; /* = le padding de .qa-page sur téléphone (styles.css) : les cartes touchent le bord */ background: Canvas; border: 1px solid CanvasText; }',
})
export class QaCascade {
  protected readonly items = Array.from({ length: 12 }, (_, i) => i + 1);
}

/** En-tête de page (`lcPageHeader`, CT-CA-6) : /header (titre court) et /header-long (titre trop large pour 390 px) ; `#set-short` / `#set-long` changent le texte du titre sur place. Pas de `h1` dans la page : le titre est celui de l'en-tête. */
@Component({
  selector: 'qa-header-page',
  imports: [LcPageHeaderDirective, LcPageHeaderTitleDirective, LcPageHeaderSubtitleDirective, LcPageHeaderActionsDirective, RouterLink],
  host: { class: 'qa-page' },
  template: `
    <ng-template lcPageHeader>
      <h1 lcPageHeaderTitle>{{ title() }}</h1>
      <span lcPageHeaderSubtitle><span class="qa-pill">Reçue</span></span>
      <div lcPageHeaderActions><button type="button" aria-label="Informations">i</button></div>
    </ng-template>
    <p><button type="button" id="set-short" (click)="title.set('Électricité')">Titre court</button> <button type="button" id="set-long" (click)="title.set(long)">Titre long</button></p>
    <p><a id="l-list" routerLink="/requests">Liste</a> · <a id="l-42" routerLink="/requests/42">Demande 42</a></p>
  `,
})
export class QaHeaderPage {
  protected readonly long = "Fuite d'eau au plafond de la cave du bâtiment B près du local poubelles";
  protected readonly title = signal(inject(ActivatedRoute).snapshot.data['long'] ? this.long : 'Électricité');
}

/** Barre de page et volet latéral (`lcPageAside`, CT-CA-11) : /aside ; liens #l-list (page sans volet) et #l-aside2 (autre page à volet, /aside-b). */
@Component({
  selector: 'qa-aside-page',
  imports: [LcPageHeaderDirective, LcPageHeaderTitleDirective, LcPageHeaderActionsDirective, LcPageAsideDirective, RouterLink],
  host: { class: 'qa-page' },
  template: `
    <ng-template lcPageHeader>
      <h1 lcPageHeaderTitle>Volet {{ name }}</h1>
      <div lcPageHeaderActions><button type="button" aria-label="Informations">i</button></div>
    </ng-template>
    @if (overlay) {
      @if (open()) { <ng-template [lcPageAside]="'Informations ' + name" mode="overlay"><h2 class="qa-aside">Informations {{ name }}</h2></ng-template> }
      <p><button type="button" id="overlay-toggle" (click)="open.set(!open())">Volet</button></p>
    } @else {
      <ng-template [lcPageAside]="'Informations ' + name"><h2 class="qa-aside">Informations {{ name }}</h2><p>Copropriété, lot, déclarant.</p></ng-template>
    }
    <p><a id="l-list" routerLink="/requests">Liste</a> · <a id="l-aside2" routerLink="/aside-b">Autre page à volet</a></p>
  `,
})
export class QaAsidePage {
  protected readonly name = inject(ActivatedRoute).snapshot.data['name'] as string;
  protected readonly overlay = !!inject(ActivatedRoute).snapshot.data['overlay'];
  protected readonly open = signal(false);
}

/** /ephemeral (« Éphémère », niveau 1) : liste dont le lien `#l-eph` (vers /requests/42) n'existe qu'à la première visite, et bouton `#l-prog` qui navigue par programme (CA-14 de 2026-12-corrections-audit-j1e). */
@Component({
  selector: 'qa-ephemeral',
  imports: [RouterLink],
  host: { class: 'qa-page' },
  template: `
    <h1 tabindex="-1">Éphémère</h1>
    @if (firstVisit) { <a id="l-eph" routerLink="/requests/42">Lien éphémère</a> }
    <button type="button" id="l-prog" (click)="go()">Navigation par programme</button>
    @for (n of lines; track n) { <p class="line">Éphémère - ligne {{ n }}</p> }
  `,
})
export class QaEphemeral {
  private static visited = false;
  private readonly router = inject(Router);
  protected readonly firstVisit = !QaEphemeral.visited;
  protected readonly lines = Array.from({ length: 60 }, (_, i) => i + 1);
  constructor() { QaEphemeral.visited = true; }
  protected go(): void { void this.router.navigateByUrl('/requests/42'); }
}

/** /late (« Liste tardive », niveau 1) : liste dont le lien `#l-delayed` (vers /requests/42) n'est rendu que 800 ms après l'arrivée, comme après une réponse d'API (CA-18 de 2026-12-corrections-audit-j1e). */
@Component({
  selector: 'qa-late',
  imports: [RouterLink],
  host: { class: 'qa-page' },
  template: `
    <h1 tabindex="-1">Liste tardive</h1>
    @if (ready()) { <a id="l-delayed" routerLink="/requests/42">Lien rendu en retard</a> }
    @for (n of lines; track n) { <p class="line">Liste tardive - ligne {{ n }}</p> }
  `,
})
export class QaLate {
  protected readonly ready = signal(false);
  protected readonly lines = Array.from({ length: 60 }, (_, i) => i + 1);
  // `qaLateNever` (posé par le test après la 1re visite) : le lien n'est jamais rendu au retour.
  constructor() { if (!(window as unknown as { qaLateNever?: boolean }).qaLateNever) setTimeout(() => this.ready.set(true), 800); }
}

/** Une seconde de silence (WAV 8 kHz, 8 bits) : de quoi avoir un média en lecture. */
function silence(): Blob {
  const data = new Uint8Array(44 + 8000).fill(128);
  const view = new DataView(data.buffer);
  const text = (at: number, value: string) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, 36 + 8000, true); text(8, 'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true); view.setUint32(28, 8000, true); view.setUint16(32, 1, true); view.setUint16(34, 8, true); text(36, 'data'); view.setUint32(40, 8000, true);
  return new Blob([data], { type: 'audio/wav' });
}

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'requests' },
  {
    path: 'requests', title: 'Mes demandes',
    children: [
      { path: '', component: QaPage },
      { path: 'new', title: 'Nouvelle demande', component: QaForm },
      { path: 'locked', title: 'Verrouillée', component: QaForm, canDeactivate: [() => !(window as unknown as { qaLock?: boolean }).qaLock] },
      { path: 'panels', title: 'Panneaux', component: QaPanels },
      { path: 'immersive', title: 'Immersive', data: { lcTabbar: 'hidden' }, component: QaPage },
      { path: 'short', title: 'Courte', children: [{ path: '', component: QaShort }, { path: 'deeper', title: 'Plus profond', component: QaPage }, { path: 'header', title: 'En-tête en sous-page', component: QaHeaderPage }] },
      { path: ':id', title: demandTitle, children: [
        { path: '', component: QaPage },
        { path: 'history', title: 'Historique', component: QaPage },
      ] },
    ],
  },
  { path: 'home', title: 'Accueil', component: QaHome },
  { path: 'folders', title: 'Dossiers', children: [{ path: '', component: QaFolders }, { path: ':id', title: folderTitle, component: QaFolder }] },
  { path: 'items', title: 'Éléments', component: QaItems },
  { path: 'talk/:id', title: 'Discussion', data: { lcTabbar: 'hidden' }, component: QaTalk },
  { path: 'notifications', title: 'Notifications', component: QaPage },
  { path: 'toto', title: 'Toto', component: QaTiles, canDeactivate: [() => !document.body.classList.contains('qa-refuse')] },
  { path: 'toto/carnet', title: 'Carnet', component: QaRoom },
  { path: 'toto/carnet/lot', title: 'Lot', component: QaRoom },
  { path: 'toto/simple', title: 'Simple', component: QaRoom },
  { path: 'toto/bas', title: 'Bas', component: QaRoom },
  { path: 'tata', title: 'Tata', component: QaRoom },
  { path: 'summary', title: 'Résumé', component: QaSummary },
  { path: 'late', title: 'Liste tardive', component: QaLate },
  { path: 'ephemeral', title: 'Éphémère', component: QaEphemeral },
  // Rubrique à 2 segments et détail sans page parente titrée (ni `staff` ni `tickets` n'ont de titre).
  { path: 'staff', children: [{ path: 'queue', title: 'Ma file', component: QaPage }, { path: 'tickets/:id', title: 'Ticket', component: QaPage }] },
  { path: 'cascade', title: 'Cascade', component: QaCascade },
  { path: 'plain', title: 'Sans transition', data: { lcPageTransition: false }, component: QaPage },
  { path: 'header', title: 'En-tête', component: QaHeaderPage },
  { path: 'header-long', title: 'En-tête long', data: { long: true }, component: QaHeaderPage },
  { path: 'notifications/bar', title: 'Une notification', component: QaHeaderPage }, // sœur de /notifications : aucune route parente, le retour prend le libellé de la rubrique
  { path: 'aside', title: 'Volet', data: { name: 'A' }, component: QaAsidePage },
  { path: 'aside-overlay', title: 'Volet par-dessus', data: { name: 'C', overlay: true }, component: QaAsidePage },
  { path: 'aside-b', title: 'Volet B', data: { name: 'B' }, component: QaAsidePage },
  { path: 'header-menu', title: 'En-tête sans onglets', data: { lcTabbar: 'hidden' }, component: QaHeaderPage },
  { path: 'own-focus', title: 'Focus propre', data: { lcOwnFocus: true }, component: QaPage },
  { path: 'old-requests', redirectTo: 'requests/42' },
  { path: 'secret', title: 'Secret', component: QaPage, canActivate: [() => inject(Router).parseUrl('/notifications')] },
];

@Component({
  selector: 'qa-root',
  imports: [RouterOutlet, RouterLink, LcAppShellComponent, LcNavListComponent, LcNavItemComponent],
  template: `
    <lc-app-shell navLabel="Rubriques">
      <a lcShellHeader lcShellBrand id="hdr-title" class="qa-brand" routerLink="/home">Harnais</a>
      <button lcShellHeader type="button" class="hdr-item">Rejouer l'entrée</button>
      <button lcShellHeader type="button" class="hdr-item">Thème sombre</button>
      <lc-nav-list lcShellNav aria-label="Rubriques">
        <a lcNavItem routerLink="/home" primary>Accueil</a>
        <a lcNavItem routerLink="/folders" primary>Dossiers</a>
        <a lcNavItem routerLink="/requests" primary>Mes demandes</a>
        <a lcNavItem routerLink="/notifications" primary>Notifications</a>
        <a lcNavItem routerLink="/staff/queue" primary>Ma file</a>
      </lc-nav-list>
      <div class="qa-banner">Bandeau hors page</div>
      <router-outlet />
    </lc-app-shell>
  `,
})
export class App {}

void bootstrapApplication(App, { providers: [provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }))] });
