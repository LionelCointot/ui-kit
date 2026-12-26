import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, afterNextRender, effect, inject, input, model, untracked, viewChild } from '@angular/core';
import { LC_LABELS, LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';

/**
 * Recherche repliable de l'en-tête de `lc-app-shell`, à poser dans `[lcShellHeader]` ; le champ se projette dans le contenu.
 * Sur ordinateur (≥ 768 px) le champ reste dans la barre, sauf avec `collapse="always"`. Sur téléphone la barre ne montre que la loupe : un appui ouvre le champ sur toute la barre
 * (il s'élargit depuis la loupe, le reste de la barre s'efface), avec un bouton « Annuler » à droite (au doigt, Échap n'existe pas) ; la hauteur de la barre ne change pas.
 * `collapse="always"` replie aussi à partir de 768 px : la loupe seule à sa place, la place libre avant elle ; ouverte, loupe et champ s'élargissent (même durée, même courbe) vers le début de la ligne,
 * par-dessus ce vide : 28rem au plus, moins si l'élément précédent de la barre est plus près, 12rem au moins (il est alors recouvert) ; une croix, dans le champ, remplace « Annuler ».
 * La place libre se mesure jusqu'à l'élément précédent : il ne doit ni s'étirer (`flex: 1`) ni porter de marge automatique.
 * Libellés de `LC_LABELS` (`search` : nom de la loupe, `cancel` : bouton). Réglages : `collapse` (`'phone'` par défaut) et `open` (`[(open)]`, lire, ouvrir, fermer ou suivre l'état ; piloté de l'extérieur, il se comporte comme l'appui sur la loupe).
 * À l'ouverture le focus va au premier `input` ou `textarea` projeté. Annuler et Échap ferment, rendent le focus à la loupe et vident ce champ en lui envoyant un événement `input`
 * (comme iOS : l'application qui filtre voit la valeur repasser à vide) ; Échap, quand il ferme, n'est pas propagé.
 * Ouverte, la recherche se ferme aussi quand le focus la quitte, comme Annuler mais sans rendre le focus à la loupe (il est déjà ailleurs) : un focus qui passe du champ à la croix d'effacement ou à Annuler ne ferme pas ;
 * une fenêtre ou un onglet qui perd la main (`document.hasFocus()` faux ou page cachée) ne ferme pas, la recherche est toujours ouverte au retour ; le clavier qui se replie sans autre cible ferme.
 * `aria-expanded` de la loupe n'est lisible que repliée : ouverte, elle sort de l'arbre d'accessibilité et le focus est dans le champ.
 * Sous un thème qui règle `shell.header-fade` (en-tête sans plaque), la loupe elle-même s'élargit et se creuse pour devenir le champ, l'avatar reste, et une croix du même nom remplace « Annuler » ; rien d'autre ne change.
 * shortcut: l'élargissement part des positions mesurées à l'ouverture (pas de suivi d'un redimensionnement pendant l'ouverture).
 */
@Component({
  selector: 'lc-shell-search',
  imports: [LcButtonComponent, LcIconComponent],
  template: `
    <button #toggle lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" class="lc-shell-search__toggle"
      [attr.aria-label]="labels.search" [attr.aria-expanded]="open()" [attr.aria-hidden]="open() ? true : null" [attr.tabindex]="open() ? -1 : null" (click)="openFromTouch()">
      <lc-icon name="search" />
    </button>
    <div #field class="lc-shell-search__field"><ng-content /></div>
    <button lcButton type="button" fillMode="flat" themeColor="neutral" class="lc-shell-search__cancel" [attr.aria-label]="labels.cancel" (click)="open.set(false)"><span class="lc-shell-search__cancel-text">{{ labels.cancel }}</span><lc-icon class="lc-shell-search__cross" name="x" /></button>
  `,
  styleUrl: './shell-search.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'lc-shell-search', '[class.lc-shell-search--open]': 'open()', '[class.lc-shell-search--always]': "collapse() === 'always'", '(focusout)': 'focusLeft($event)', '(keydown.escape)': 'escape($event)' },
})
export class LcShellSearchComponent {
  protected readonly labels = inject(LC_LABELS);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly toggle = viewChild.required('toggle', { read: ElementRef<HTMLElement> });
  private readonly field = viewChild.required('field', { read: ElementRef<HTMLElement> });
  private frame = 0;
  private keepFocus = false;
  /** Champ rendu visible par l'appui, tant que la recherche est ouverte. */
  private reachable: HTMLElement | null = null;

  /** Repliée en loupe sous 768 px seulement (`phone`) ou à toutes les largeurs (`always`). */
  readonly collapse = input<'phone' | 'always'>('phone');
  /** Champ ouvert (recherche repliée). */
  readonly open = model(false);

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
    let wasOpen = false;
    // Un seul chemin pour l'appui sur la loupe, Annuler, Échap et un `open` piloté de l'extérieur.
    effect(() => {
      const open = this.open();
      untracked(() => {
        if (open) this.onOpen();
        else {
          this.releaseField();
          if (wasOpen) this.onClose();
        }
        wasOpen = open;
      });
    });
  }

  /**
   * Safari iOS n'ouvre le clavier que si le champ reçoit le focus pendant l'événement du toucher. Son conteneur est encore replié (`visibility: hidden`) : l'`input` lui-même est rendu visible, sans transition
   * (en « réduire les animations », `base.css` en donne une à chaque élément), jusqu'à la fermeture. Un `open` piloté de l'extérieur garde le focus au rendu (`onOpen`).
   */
  protected openFromTouch(): void {
    this.open.set(true);
    const input = this.textField();
    if (!input) return;
    input.style.setProperty('transition', 'none');
    input.style.setProperty('visibility', 'visible');
    input.focus({ preventScroll: true });
    this.reachable = input;
  }

  /** Replié, le champ dépend de nouveau de son conteneur : hors du clavier et des lecteurs d'écran. */
  private releaseField(): void {
    this.reachable?.style.removeProperty('visibility');
    this.reachable?.style.removeProperty('transition');
    this.reachable = null;
  }

  protected escape(event: Event): void {
    if (!this.open()) return;
    event.stopPropagation();
    this.open.set(false);
  }

  protected focusLeft(event: FocusEvent): void {
    const leaving = event.relatedTarget instanceof Node && this.host.contains(event.relatedTarget);
    // La loupe se masque à l'ouverture : le navigateur peut lui retirer le focus, ce n'est pas une sortie.
    if (!this.open() || leaving || event.target === this.toggle().nativeElement || !document.hasFocus() || document.hidden) return;
    this.keepFocus = true;
    this.open.set(false);
  }

  private onOpen(): void {
    // Le champ s'élargit depuis la loupe : son centre, mesuré avant l'ouverture, en pixels depuis le bord gauche du champ.
    const reach = this.toggle().nativeElement.getBoundingClientRect();
    const field = this.field().nativeElement;
    field.style.setProperty('--lc-shell-search-origin', `${reach.left + reach.width / 2 - field.getBoundingClientRect().left}px`);
    // En-tête sans plaque (`shell.header-fade`) : la loupe s'élargit jusqu'au début de la barre, distance mesurée dans le sens de lecture.
    const bar = this.host.closest('.lc-shell__header')?.getBoundingClientRect();
    if (bar) this.host.style.setProperty('--lc-shell-search-reach', `${getComputedStyle(this.host).direction === 'rtl' ? bar.right - reach.left : reach.right - bar.left}px`);
    // Repliée aussi sur grand écran : le champ s'arrête à l'élément précédent affiché de la barre, sinon à son début.
    if (this.collapse() === 'always') this.host.style.setProperty('--lc-shell-search-room', `${this.room()}px`);
    this.focusAfterPaint(() => this.textField());
  }

  /** Place du bord de fin de la recherche à ce qui la précède, dans le sens de lecture. */
  private room(): number {
    let before = this.host.previousElementSibling;
    while (before && !before.getClientRects().length) before = before.previousElementSibling;
    const host = this.host.getBoundingClientRect();
    const edge = (before ?? this.host.parentElement!).getBoundingClientRect();
    if (getComputedStyle(this.host).direction === 'rtl') return (before ? edge.left : edge.right) - host.left;
    return host.right - (before ? edge.right : edge.left);
  }

  private onClose(): void {
    const input = this.textField();
    if (input?.value) {
      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (!this.keepFocus) this.focusAfterPaint(() => this.toggle().nativeElement);
    this.keepFocus = false;
  }

  private textField(): HTMLInputElement | HTMLTextAreaElement | null {
    return this.field().nativeElement.querySelector('input, textarea');
  }

  /** Au premier calcul de style après le changement d'état, la visibilité du champ est encore en transition (en « réduire les animations », durées forcées à 0,01 ms) : il n'est pas focalisable. Une image plus tard, il l'est. */
  private focusAfterPaint(target: () => HTMLElement | null): void {
    afterNextRender(() => { this.frame = requestAnimationFrame(() => target()?.focus({ preventScroll: true })); }, { injector: this.injector });
  }
}
