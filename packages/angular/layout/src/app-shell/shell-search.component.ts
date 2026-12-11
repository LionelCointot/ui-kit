import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, afterNextRender, effect, inject, model, untracked, viewChild } from '@angular/core';
import { LC_LABELS, LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';

/**
 * Recherche repliable de l'en-tête de `lc-app-shell`, à poser dans `[lcShellHeader]` ; le champ se projette dans le contenu.
 * Sur ordinateur (≥ 768 px) le champ reste dans la barre. Sur téléphone la barre ne montre que la loupe : un appui ouvre le champ sur toute la barre
 * (il s'élargit depuis la loupe, le reste de la barre s'efface), avec un bouton « Annuler » à droite (au doigt, Échap n'existe pas) ; la hauteur de la barre ne change pas.
 * Libellés de `LC_LABELS` (`search` : nom de la loupe, `cancel` : bouton). Seul réglage : `open` (`[(open)]`, lire, ouvrir, fermer ou suivre l'état ; piloté de l'extérieur, il se comporte comme l'appui sur la loupe).
 * À l'ouverture le focus va au premier `input` ou `textarea` projeté. Annuler et Échap ferment, rendent le focus à la loupe et vident ce champ en lui envoyant un événement `input`
 * (comme iOS : l'application qui filtre voit la valeur repasser à vide) ; Échap, quand il ferme, n'est pas propagé.
 * Ouverte, la recherche se ferme aussi quand le focus la quitte, comme Annuler mais sans rendre le focus à la loupe (il est déjà ailleurs) : un focus qui passe du champ à la croix d'effacement ou à Annuler ne ferme pas ;
 * une fenêtre ou un onglet qui perd la main (`document.hasFocus()` faux ou page cachée) ne ferme pas, la recherche est toujours ouverte au retour ; le clavier qui se replie sans autre cible ferme.
 * `aria-expanded` de la loupe n'est lisible que repliée : ouverte, elle sort de l'arbre d'accessibilité et le focus est dans le champ.
 * shortcut: l'élargissement part de la position de la loupe mesurée à l'ouverture (pas de suivi d'un redimensionnement pendant l'ouverture).
 */
@Component({
  selector: 'lc-shell-search',
  imports: [LcButtonComponent, LcIconComponent],
  template: `
    <button #toggle lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" class="lc-shell-search__toggle"
      [attr.aria-label]="labels.search" [attr.aria-expanded]="open()" (click)="open.set(true)">
      <lc-icon name="search" />
    </button>
    <div #field class="lc-shell-search__field" (keydown.escape)="escape($event)"><ng-content /></div>
    <button lcButton type="button" fillMode="flat" themeColor="neutral" class="lc-shell-search__cancel" (click)="open.set(false)">{{ labels.cancel }}</button>
  `,
  styleUrl: './shell-search.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'lc-shell-search', '[class.lc-shell-search--open]': 'open()', '(focusout)': 'focusLeft($event)' },
})
export class LcShellSearchComponent {
  protected readonly labels = inject(LC_LABELS);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly toggle = viewChild.required('toggle', { read: ElementRef<HTMLElement> });
  private readonly field = viewChild.required('field', { read: ElementRef<HTMLElement> });
  private frame = 0;
  private keepFocus = false;

  /** Champ ouvert (téléphone). */
  readonly open = model(false);

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
    let wasOpen = false;
    // Un seul chemin pour l'appui sur la loupe, Annuler, Échap et un `open` piloté de l'extérieur.
    effect(() => {
      const open = this.open();
      untracked(() => {
        if (open) this.onOpen();
        else if (wasOpen) this.onClose();
        wasOpen = open;
      });
    });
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
    this.focusAfterPaint(() => this.textField());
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
    afterNextRender(() => { this.frame = requestAnimationFrame(() => target()?.focus()); }, { injector: this.injector });
  }
}
