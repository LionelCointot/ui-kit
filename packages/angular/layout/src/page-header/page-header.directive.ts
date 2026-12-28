import { DestroyRef, Directive, ElementRef, OnDestroy, OnInit, TemplateRef, effect, inject, input } from '@angular/core';
import type { LcTextScrollSettings } from '@lionelcointot/ui-angular';
import { LcMarquee } from './marquee';
import { LcPageHeaderRegistry } from './page-header.registry';

/**
 * Barre de page fournie par la page : à poser sur un `ng-template` de la page, que `lc-app-shell` rend en haut de son contenu (après le retour, avant la page) tant que la page est affichée.
 * Zones : `lcPageHeaderTitle` (c'est le `h1` de la page : la page n'en a pas d'autre ; centré sur téléphone, à gauche sur ordinateur), `lcPageHeaderSubtitle` (dessous, ou à la suite), `lcPageHeaderActions` (à droite).
 * Le retour est dans la barre : « < parent » sur ordinateur, chevron seul sur téléphone (nom accessible conservé), où l'en-tête du cadre se cache.
 *
 * @example
 * <ng-template lcPageHeader>
 *   <h1 lcPageHeaderTitle>{{ ticket().subject }}</h1>
 *   <span lcPageHeaderSubtitle>Reçue</span>
 *   <div lcPageHeaderActions><button lcButton iconOnly aria-label="Informations">…</button></div>
 * </ng-template>
 */
@Directive({ selector: 'ng-template[lcPageHeader]' })
export class LcPageHeaderDirective implements OnInit, OnDestroy {
  private readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  private readonly registry = inject(LcPageHeaderRegistry);

  ngOnInit(): void {
    this.registry.register(this.template);
  }

  ngOnDestroy(): void {
    this.registry.unregister(this.template);
  }
}

/**
 * Volet latéral de la page : à poser sur un `ng-template` de la page, que `lc-app-shell` rend à droite de son contenu, sur toute la hauteur depuis le haut de la barre de page, tant que la page est affichée.
 * Au-dessus de 1024 px seulement ; en dessous, rien n'est rendu (la page garde son propre accès à ces informations). Largeur : `--lc-shell-aside-width`.
 * La valeur de l'attribut est le nom accessible du volet (`aria-label` de l'`<aside>`) : à fournir, un repère `complementary` sans nom ne se distingue pas des autres.
 * Avec `mode="overlay"`, le volet se pose par-dessus la page au bord de fin (le contenu garde sa largeur), glisse à l'ouverture et à la fermeture, et n'est pas modal : focus, Échap et fermeture restent à la page.
 *
 * @example
 * <ng-template lcPageAside="Informations sur la demande"><h2>Informations</h2>…</ng-template>
 * @example
 * @if (selected()) { <ng-template lcPageAside="Détail" mode="overlay">…</ng-template> }
 */
@Directive({ selector: 'ng-template[lcPageAside]' })
export class LcPageAsideDirective implements OnInit, OnDestroy {
  private readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  private readonly registry = inject(LcPageHeaderRegistry);
  private readonly aside = this.registry.aside;
  /** Nom accessible du volet. */
  readonly label = input('', { alias: 'lcPageAside' });

  /** `push` : le volet prend sa colonne ; `overlay` : il se pose par-dessus la page. */
  readonly mode = input<'push' | 'overlay'>('push');

  constructor() {
    effect(() => this.registry.asideLabel.set(this.label()));
    effect(() => this.registry.asideOverlay.set(this.mode() === 'overlay'));
  }

  ngOnInit(): void {
    this.aside.register(this.template);
  }

  ngOnDestroy(): void {
    this.aside.unregister(this.template);
  }
}

/**
 * Titre de l'en-tête de page : centré, sur une ligne ; trop long, il défile (aller-retour par défaut, réglable : mode, vitesse, pause) puis s'arrête avec « … » (un clic ou un toucher le relance). À poser sur le `h1`.
 * Le défilement ne se relance pas au clavier ; le nom accessible reste le texte complet.
 * shortcut: titre en texte seulement (le contenu est déplacé dans un span), à lever si un consommateur veut du contenu dynamique.
 */
@Directive({
  selector: '[lcPageHeaderTitle]',
  host: { class: 'lc-page-header__title lc-marquee', tabindex: '-1', '(click)': 'marquee.activate()' },
})
export class LcPageHeaderTitleDirective {
  /** Réglages de ce titre (`mode`, `speed`, `pause`) : `<h1 [lcPageHeaderTitle]="{ mode: 'loop' }">` ; une entrée absente prend le thème (`page-header.title-scroll-*`). */
  readonly lcPageHeaderTitle = input<LcTextScrollSettings | ''>('');
  protected readonly marquee = new LcMarquee(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, inject(DestroyRef), () => this.lcPageHeaderTitle() || {});
}

/** Sous-titre de l'en-tête de page : sous le titre, centré. */
@Directive({ selector: '[lcPageHeaderSubtitle]', host: { class: 'lc-page-header__subtitle' } })
export class LcPageHeaderSubtitleDirective {}

/** Actions de l'en-tête de page : à droite. */
@Directive({ selector: '[lcPageHeaderActions]', host: { class: 'lc-page-header__actions' } })
export class LcPageHeaderActionsDirective {}
