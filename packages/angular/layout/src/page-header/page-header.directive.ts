import { DestroyRef, Directive, ElementRef, OnDestroy, OnInit, TemplateRef, inject } from '@angular/core';
import { LcMarquee } from './marquee';
import { LcPageHeaderRegistry } from './page-header.registry';

/**
 * En-tête fourni par la page : à poser sur un `ng-template` de la page, que `lc-app-shell` rend dans son en-tête tant que la page est affichée.
 * Zones : `lcPageHeaderTitle` (centré, c'est le `h1` de la page : la page n'en a pas d'autre), `lcPageHeaderSubtitle` (dessous), `lcPageHeaderActions` (à droite).
 * Avec un en-tête de page, le bouton retour du shell n'est plus qu'un chevron (nom accessible conservé).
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
 * Titre de l'en-tête de page : centré, sur une ligne ; trop long, il défile une fois puis s'arrête avec « … » (un clic ou un toucher le relance). À poser sur le `h1`.
 * Le défilement ne se relance pas au clavier ; le nom accessible reste le texte complet.
 * shortcut: titre en texte seulement (le contenu est déplacé dans un span), à lever si un consommateur veut du contenu dynamique.
 */
@Directive({
  selector: '[lcPageHeaderTitle]',
  host: { class: 'lc-page-header__title lc-marquee', tabindex: '-1', '(click)': 'marquee.start()', '(animationend)': 'marquee.end($event)' },
})
export class LcPageHeaderTitleDirective {
  protected readonly marquee = new LcMarquee(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, inject(DestroyRef));
}

/** Sous-titre de l'en-tête de page : sous le titre, centré. */
@Directive({ selector: '[lcPageHeaderSubtitle]', host: { class: 'lc-page-header__subtitle' } })
export class LcPageHeaderSubtitleDirective {}

/** Actions de l'en-tête de page : à droite. */
@Directive({ selector: '[lcPageHeaderActions]', host: { class: 'lc-page-header__actions' } })
export class LcPageHeaderActionsDirective {}
