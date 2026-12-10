import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, computed, inject, input, model, viewChild } from '@angular/core';
import { LC_LABELS, LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';

/**
 * Recherche repliable de l'en-tête de `lc-app-shell`, à poser dans `[lcShellHeader]` ; le champ se projette dans le contenu.
 * Sur ordinateur (≥ 768 px) le champ reste dans la barre. Sur téléphone la barre ne montre que la loupe : un appui ouvre le champ sur toute la barre
 * (il s'élargit depuis la loupe, le reste de la barre s'efface), avec un bouton d'annulation à droite ; la hauteur de la barre ne change pas.
 * À l'ouverture le focus va au premier `input` ou `textarea` projeté ; Annuler et Échap ferment, vident ce champ et rendent le focus à la loupe.
 * Réglages : `open` (modèle : lire, fermer ou suivre l'ouverture), `label` (nom de la loupe), `cancel` (`true` : libellé du kit, texte : ce libellé, `false` : pas de bouton, Échap ferme encore).
 * shortcut: l'élargissement part de la position de la loupe mesurée à l'ouverture (pas de suivi d'un redimensionnement pendant l'ouverture).
 */
@Component({
  selector: 'lc-shell-search',
  imports: [LcButtonComponent, LcIconComponent],
  template: `
    <button #toggle lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" class="lc-shell-search__toggle"
      [attr.aria-label]="label() ?? labels.search" [attr.aria-expanded]="open()" (click)="show()">
      <lc-icon name="search" />
    </button>
    <div #field class="lc-shell-search__field" (keydown.escape)="hide()"><ng-content /></div>
    @if (cancelText(); as text) {
      <button lcButton type="button" fillMode="flat" themeColor="neutral" class="lc-shell-search__cancel" (click)="hide()">{{ text }}</button>
    }
  `,
  styleUrl: './shell-search.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'lc-shell-search', '[class.lc-shell-search--open]': 'open()', '[class.lc-shell-search--no-cancel]': '!cancelText()' },
})
export class LcShellSearchComponent {
  protected readonly labels = inject(LC_LABELS);
  private readonly injector = inject(Injector);
  private readonly toggle = viewChild.required('toggle', { read: ElementRef<HTMLElement> });
  private readonly field = viewChild.required<ElementRef<HTMLElement>>('field');

  /** Champ ouvert (téléphone). */
  readonly open = model(false);
  /** Nom accessible de la loupe (défaut : `LC_LABELS.search`). */
  readonly label = input<string>();
  /** Bouton d'annulation du téléphone : `true` libellé du kit, texte donné, ou `false` pour aucun. */
  readonly cancel = input<boolean | string>(true);
  protected readonly cancelText = computed(() => { const cancel = this.cancel(); return cancel === true ? this.labels.cancel : cancel || null; });

  protected show(): void {
    // Le champ s'élargit depuis la loupe : son centre, mesuré avant l'ouverture, en pixels depuis le bord gauche du champ.
    const reach = this.toggle().nativeElement.getBoundingClientRect();
    const field = this.field().nativeElement;
    field.style.setProperty('--lc-shell-search-origin', `${reach.left + reach.width / 2 - field.getBoundingClientRect().left}px`);
    this.open.set(true);
    this.focusAfterPaint(() => this.textField());
  }

  protected hide(): void {
    if (!this.open()) return;
    this.open.set(false);
    const input = this.textField();
    if (input?.value) {
      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    this.focusAfterPaint(() => this.toggle().nativeElement);
  }

  private textField(): HTMLInputElement | HTMLTextAreaElement | null {
    return this.field().nativeElement.querySelector('input, textarea');
  }

  /** Au premier calcul de style après le changement d'état, la visibilité du champ est encore en transition (en « réduire les animations », durées forcées à 0,01 ms) : il n'est pas focalisable. Une image plus tard, il l'est. */
  private focusAfterPaint(target: () => HTMLElement | null): void {
    afterNextRender(() => requestAnimationFrame(() => target()?.focus()), { injector: this.injector });
  }
}
