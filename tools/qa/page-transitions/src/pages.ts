// Pages « réalistes » du harnais (spec 2027-01-mouvement-des-pages), filmées et jugées ; contrat en tête de main.ts. Aucun vocabulaire métier, aucune donnée réelle.
import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, ResolveFn, RouterLink } from '@angular/router';
import { LcButtonComponent, LcCountUpDirective, LcFillDirective, LcIconComponent, LcRevealDirective,LcSkeletonComponent, LcStaggerDirective } from '@lionelcointot/ui-angular';
import { LcPageComponent } from '@lionelcointot/ui-angular/layout';

const NAMES = [
  'Atelier Nord', 'Jardin partagé', 'Salle des cartes', 'Verrière', 'Cour intérieure', 'Bibliothèque', 'Passerelle', 'Terrasse', 'Serre chaude', 'Grenier',
  'Belvédère', 'Pavillon bleu', 'Allée des tilleuls', 'Orangerie', 'Kiosque', 'Remise', 'Galerie', 'Préau', 'Lanterne', 'Source claire',
  'Colombier', 'Clairière', 'Quai des brumes', 'Moulin', 'Rotonde', 'Esplanade', 'Clos des pins', 'Mezzanine', 'Fontaine', 'Tour de guet',
];
export const folderName = (id: string | number): string => NAMES[(Number(id) - 1) % NAMES.length] ?? `Dossier ${id}`;
export const folderTitle: ResolveFn<string> = (route) => folderName(route.paramMap.get('id') ?? '1');

/** `ready` faux (squelette) puis vrai après `window.qaLatency ?? 150` ms : comme une réponse d'API, relue à chaque arrivée. */
function lateReading() {
  const ready = signal(false);
  let timer: ReturnType<typeof setTimeout>;
  const load = () => {
    clearTimeout(timer);
    ready.set(false);
    timer = setTimeout(() => ready.set(true), (window as { qaLatency?: number }).qaLatency ?? 150);
  };
  inject(DestroyRef).onDestroy(() => clearTimeout(timer));
  load();
  return { ready, load };
}

const SKELETON = `<div class="qa-list" aria-busy="true">@for (n of six; track n) { <div class="qa-row"><lc-skeleton width="55%" /><lc-skeleton width="30%" /></div> }</div>`;

@Component({
  selector: 'qa-home',
  imports: [RouterLink, LcRevealDirective, LcStaggerDirective],
  host: { class: 'qa-page qa-home' },
  template: `
    <h1 tabindex="-1">Accueil</h1>
    <p class="qa-lead">Six raccourcis</p>
    <div class="qa-grid" lcStagger="cards">
      @for (tile of tiles; track tile.id) {
        <a class="qa-box" data-lc-page-tile lcReveal="card" [id]="tile.id" [routerLink]="tile.link">
          <span class="qa-box__name" data-lc-page-name>{{ tile.name }}</span>
          <span class="qa-box__hint">{{ tile.hint }}</span>
        </a>
      }
    </div>
  `,
})
export class QaHome {
  protected readonly tiles = [
    { id: 'h-folders', link: '/folders', name: 'Dossiers', hint: '30 dossiers' },
    { id: 'h-items', link: '/items', name: 'Éléments', hint: 'Tout ce qui est rangé' },
    { id: 'h-talk', link: '/talk/1', name: 'Discussion', hint: '24 messages' },
    { id: 'h-notif', link: '/notifications', name: 'Notifications', hint: 'Rien de neuf' },
    { id: 'h-first', link: '/folders/1', name: 'Atelier Nord', hint: 'Ouvert hier' },
    { id: 'h-summary', link: '/summary', name: 'Résumé', hint: 'Vue du mois' },
  ];
}

@Component({
  selector: 'qa-folders',
  imports: [RouterLink, LcRevealDirective, LcSkeletonComponent, LcStaggerDirective],
  host: { class: 'qa-page qa-folders' },
  template: `
    <h1 tabindex="-1">Dossiers</h1>
    <div class="qa-filters">
      <select id="sort" aria-label="Tri">
        @for (option of sorts; track option; let second = $odd) { <option [value]="option" [selected]="second">{{ option }}</option> }
      </select>
      <label class="qa-check"><input type="checkbox" id="pill-a" /> Récents</label>
      <label class="qa-check"><input type="checkbox" id="pill-b" /> Suivis</label>
      <input id="search" type="text" aria-label="Rechercher" placeholder="Rechercher" />
      <canvas #spark width="90" height="32" aria-label="Activité" role="img"></canvas>
      <button type="button" id="f-reload" (click)="reload()">Actualiser</button>
    </div>
    @if (list.ready()) {
      <ul class="qa-list" lcStagger>
        @for (folder of folders(); track folder.key) {
          <li class="qa-row" data-lc-page-tile lcReveal [id]="'f-' + folder.id">
            <a class="qa-row__link" data-lc-page-name [routerLink]="['/folders', folder.id]">{{ folder.name }}</a>
            <span class="qa-row__hint">{{ folder.count }} éléments</span>
          </li>
        }
      </ul>
    } @else {
      ${SKELETON}
    }
    <button type="button" class="qa-action">Ajouter un dossier</button>
  `,
})
export class QaFolders {
  protected readonly sorts = ['Par nom', 'Par activité', 'Par date'];
  protected readonly six = [1, 2, 3, 4, 5, 6];
  protected readonly list = lateReading();
  private round = 0;
  protected readonly folders = signal(this.read());
  private readonly spark = viewChild.required<ElementRef<HTMLCanvasElement>>('spark');
  constructor() {
    afterNextRender(() => {
      const canvas = this.spark().nativeElement;
      const pen = canvas.getContext('2d');
      if (!pen) return;
      pen.fillStyle = getComputedStyle(canvas).color;
      [12, 20, 9, 28, 16, 24, 31, 18].forEach((height, i) => pen.fillRect(i * 11, 32 - height, 8, height));
    });
  }
  protected reload(): void {
    this.round++;
    this.folders.set(this.read());
    this.list.load();
  }
  private read() {
    return NAMES.map((name, i) => ({ key: `${this.round}-${i}`, id: i + 1, name, count: 3 + ((i * 7) % 23) }));
  }
}

@Component({
  selector: 'qa-folder',
  imports: [RouterLink, LcButtonComponent, LcCountUpDirective, LcFillDirective, LcIconComponent, LcRevealDirective, LcStaggerDirective, LcPageComponent],
  host: { class: 'qa-page qa-folder' },
  template: `
    <lc-page [title]="name">
      <a lcPageBack lcButton iconOnly fillMode="flat" themeColor="neutral" routerLink="/folders" aria-label="Retour à Dossiers" id="page-back"><lc-icon name="chevron-left" /></a>
      <div class="qa-grid" lcStagger="cards">
        @for (box of boxes; track box.name) {
          <div class="qa-box" data-lc-page-tile lcReveal="card">
            <span class="qa-box__name" [lcCountUp]="box.value" lcCountUpFormat="integer"></span>
            <span class="qa-box__hint">{{ box.name }}</span>
            <span class="qa-meter" [lcFill]="box.value / 50"></span>
          </div>
        }
      </div>
      <p class="qa-links">
        <a id="to-items" routerLink="/items" [queryParams]="{ folder: id }">Voir les éléments</a>
        <a id="to-talk" [routerLink]="['/talk', id]">Ouvrir la discussion</a>
        <a id="to-query" routerLink="." [queryParams]="{ x: 1 }">Filtrer</a>
      </p>
    </lc-page>
  `,
})
export class QaFolder {
  protected readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '1';
  protected readonly name = folderName(this.id);
  protected readonly boxes = [
    { name: 'Éléments', value: 18 }, { name: 'Messages', value: 24 }, { name: 'En attente', value: 3 },
    { name: 'Terminés', value: 11 }, { name: 'Personnes', value: 5 }, { name: 'Fichiers', value: 42 },
  ];
}

@Component({
  selector: 'qa-items',
  imports: [RouterLink, LcRevealDirective, LcSkeletonComponent, LcStaggerDirective],
  host: { class: 'qa-page qa-items' },
  template: `
    <h1 tabindex="-1">Éléments</h1>
    @if (list.ready()) {
      <ul class="qa-list" lcStagger>
        @for (item of items; track item.id) {
          <li class="qa-row" lcReveal [id]="'i-' + item.id">
            <a class="qa-row__link" [routerLink]="['/folders', item.folder]">{{ item.name }}</a>
            <span class="qa-row__hint">{{ item.where }}</span>
          </li>
        }
      </ul>
    } @else {
      ${SKELETON}
    }
  `,
})
export class QaItems {
  protected readonly six = [1, 2, 3, 4, 5, 6];
  protected readonly list = lateReading();
  protected readonly items = Array.from({ length: 20 }, (_, i) => ({ id: i + 1, name: `Élément ${String(i + 1).padStart(2, '0')}`, folder: (i % 30) + 1, where: folderName(i + 1) }));
}

/** Page à hauteur fixe donnée par son parent (`.lc-shell__main > .qa-talk`, styles.css) : les messages défilent à l'intérieur et démarrent en bas. */
@Component({
  selector: 'qa-talk',
  host: { class: 'qa-page qa-talk' },
  template: `
    <h1 tabindex="-1">Discussion</h1>
    <ol #log class="qa-log">
      @for (message of messages; track message.id) {
        <li [class.qa-log__mine]="message.id % 3 === 0">Message {{ message.id }} : on se retrouve à la verrière ?</li>
      }
    </ol>
    <input class="qa-talk__input" id="say" type="text" aria-label="Votre message" placeholder="Votre message" />
  `,
})
export class QaTalk {
  protected readonly messages = Array.from({ length: 24 }, (_, i) => ({ id: i + 1 }));
  private readonly log = viewChild.required<ElementRef<HTMLElement>>('log');
  constructor() {
    afterNextRender(() => { const log = this.log().nativeElement; log.scrollTop = log.scrollHeight; });
  }
}
