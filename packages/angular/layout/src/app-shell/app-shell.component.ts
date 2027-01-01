import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, afterNextRender, afterRenderEffect, booleanAttribute, computed, effect, inject, input, isDevMode, model, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { LC_LABELS, LcButtonComponent, LcIconComponent, LcNavRegistry, lcUniqueId } from '@lionelcointot/ui-angular';
import { LC_PHONE_QUERY } from '../phone-query';
import { LcPageNav } from '../page-transitions/page-nav.service';
import { LcPageTransitionsDirective } from '../page-transitions/page-transitions.directive';
import { LcPageHeaderRegistry } from '../page-header/page-header.registry';
import { LcAppTabbarComponent } from './app-tabbar.component';
import { LC_TABBAR_MAX_TABS, lcPrimaryEntries, lcTabbarTabs } from './tabbar-tabs';

/** Défilement (px) au-delà duquel le titre de la page apparaît dans l'en-tête mobile (valeur de d59). */
const HEADER_TITLE_SCROLL_PX = 80;

/** Hauteur de l'en-tête rendu, écrite sur l'hôte tant que `navSticky` est vrai. */
const HEADER_HEIGHT_PROPERTY = '--lc-shell-header-height';

const NON_TEXT_INPUT_TYPES = new Set(['button', 'submit', 'reset', 'checkbox', 'radio', 'range', 'color', 'file', 'image', 'hidden']);

/** Champ où le clavier du téléphone s'ouvre : `textarea`, `input` de saisie ou élément éditable, ni `readonly` ni `disabled`. */
function isTextField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLTextAreaElement) return !target.readOnly && !target.disabled;
  if (target instanceof HTMLInputElement) return !target.readOnly && !target.disabled && !NON_TEXT_INPUT_TYPES.has(target.type);
  return target.isContentEditable;
}

/**
 * Coquille d'application : lien d'évitement, en-tête, navigation et contenu principal.
 * Navigation latérale (réductible aux icônes) ≥ 1024 px, tiroir en dessous (focus piégé, Échap ferme
 * et rend le focus au bouton de menu). Sur téléphone, la barre d'onglets sort (inerte) tant qu'un champ de saisie a le focus ; la place réservée, `lc-has-tabbar` et l'en-tête ne bougent pas. Un seul `lc-app-shell` par document (la barre d'onglets pose la classe `lc-has-tabbar` sur `:root`). Les changements de page de l'application sont animés (`lcPageTransitions`, sans effet sans routeur). Une carte marquée `data-lc-page-tile` (elle contient, ou elle est, le lien `routerLink`) devient la page ouverte, et la page redevient cette carte au retour ; `data-lc-page-name`, sur son nom, le fait rejoindre le `h1` de la page si c'est le même texte. Emplacements : `[lcShellHeader]`, `[lcShellNav]`, contenu. Règle du contenu : le `router-outlet` est un enfant direct de ce contenu et **tout contenu hors page se place avant lui** ; seuls les frères qui le suivent (les composants routés) sont animés et copiés par les transitions, et sans outlet aucune page ne l'est. Données de route lues par le cadre, posées sur la route feuille : `LcRouteData` (`lcPageTransition`, `lcOwnFocus`, `lcTabbar: 'hidden'` : sur téléphone, la barre d'onglets sort vers le bas et devient inerte pendant que la page s'affiche, le bas du contenu ne lui réserve plus de place ; elle revient sur une route sans cette donnée). Barre de page fournie par la page : `lcPageHeader` (retour, titre `h1`, sous-titre, actions), rendue en haut du contenu, avant le `router-outlet`, à toutes les largeurs ; l'en-tête du cadre n'a alors que le menu et `[lcShellHeader]`, et sur téléphone il se cache (inerte) pendant que la barre prend sa place, retour en chevron seul. Volet latéral fourni par la page : `lcPageAside`, rendu à droite du contenu, sur toute la hauteur depuis le haut de la barre, au-dessus de 1024 px seulement (largeur `--lc-shell-aside-width`) ; avec `mode="overlay"`, il flotte par-dessus la page sans la rétrécir (`--lc-shell-aside-overlay-background`, `--lc-shell-aside-overlay-shadow`).Un élément de marque posé dans `[lcShellHeader]` et marqué `lcShellBrand` est masqué sur téléphone dans une sous-page (bouton retour affiché), pour laisser la place au titre du retour ; il revient sur les rubriques et sur ordinateur (règle de `styles/ui-angular.css`). Couleurs de l'en-tête données par le thème de l'application (jetons `shell.header-*` de son fichier `*.tokens.json`, propriétés CSS) : `--lc-shell-header-background` (fond, existant), `--lc-shell-header-color` (texte et icônes ; le kit ne lui donne pas de valeur, sa présence active une portée de couleurs locale de l'en-tête et de la barre de page : surfaces, texte, filets et anneau de focus se déduisent du fond et du texte, ADR 0014 ; sans elle, rien ne change), `--lc-shell-header-accent` (fond du bouton plein, défaut : l'accent de la page) et `--lc-shell-header-on-accent` (texte sur cet accent, défaut : celui de la page) ; sans effet en contrastes forcés. Thème en relief : avec `--lc-shell-header-color`, les champs et les boutons de l'en-tête sont à plat, ou prennent son propre relief (`--lc-shell-header-relief-pressed`, `-raised`, `-face`, `--lc-shell-header-field-background`, `-field-border`). Cadre flottant (jeton `shell.gap`, 0 par défaut) : au-dessus de 0, l'en-tête, le menu, le volet et la barre d'onglets sont des plaques détachées des bords, sans filet, sur le fond du contenu (`--lc-shell-content-background`), et le contenu qui défile est coupé net sous l'en-tête et sous la barre ; le tiroir suit la même grille mais reste une couche (une ombre portée, un trait fin). Coins et ombres : `--lc-shell-plate-radius`, `--lc-shell-plate-shadow`, `--lc-shell-header-plate-shadow`, `--lc-shell-header-fill-image` ; largeurs du menu : `--lc-shell-nav-width`, `--lc-shell-nav-collapsed-width`. Barre de page sur ordinateur (jetons `shell.page-bar-*`) : `--lc-shell-page-bar-background` (fond, transparence admise ; défaut : celui de l'en-tête) et `--lc-shell-page-bar-color` (texte ; sa présence refait la chaîne de teintes de la barre sur ces deux valeurs, sinon elle garde celles de l'en-tête) ; en haut du téléphone la barre remplace l'en-tête et garde ses couleurs.
 */
@Component({
  selector: 'lc-app-shell',
  imports: [A11yModule, LcAppTabbarComponent, LcButtonComponent, LcIconComponent, LcPageTransitionsDirective, NgTemplateOutlet],
  template: `
    <a class="lc-shell__skip" href="#lc-main" (click)="focusMain($event)">{{ labels.skipToContent }}</a>
    <header #header class="lc-shell__header" [class.lc-shell__header--entering]="entering()" [class.lc-shell__header--away]="headerAway()" [class.lc-shell__header--bar]="!!pageHeader()" (animationend)="endEntering($event)" (animationcancel)="endEntering($event)" [attr.inert]="modalNav() || headerAway() ? '' : null">
      @if (nav.canReturn() && !pageHeader()) {
        <button lcButton type="button" fillMode="flat" themeColor="neutral" class="lc-shell__back" [attr.aria-label]="backLabel()" (click)="nav.back()">
          <lc-icon name="chevron-left" /><span class="lc-shell__back-text">{{ backText() }}</span>
        </button>
      }
      @if (navMode() !== 'none') {
        @if (isDrawer()) {
          <button #menuButton lcButton class="lc-shell__menu" type="button" iconOnly fillMode="flat" themeColor="neutral"
            [attr.aria-label]="navOpen() ? labels.closeNavigation : labels.openNavigation"
            [attr.aria-expanded]="navOpen()" [attr.aria-controls]="navId" (click)="navOpen.set(!navOpen())">
            <lc-icon name="menu" />
          </button>
        } @else {
          <button lcButton type="button" iconOnly fillMode="flat" themeColor="neutral"
            [attr.aria-label]="navCollapsed() ? labels.openNavigation : labels.closeNavigation"
            [attr.aria-expanded]="!navCollapsed()" [attr.aria-controls]="navId" (click)="navCollapsed.set(!navCollapsed())">
            <lc-icon name="menu" />
          </button>
        }
      }
      <span class="lc-shell__title" aria-hidden="true" [class.lc-shell__title--shown]="scrolled() && nav.title() !== ''">{{ nav.title() }}</span>
      <div class="lc-shell__header-content" [class.lc-shell__header-content--hidden]="titleReplacesContent()"><ng-content select="[lcShellHeader]" /></div>
    </header>
    <div class="lc-shell__body">
      @if (navMode() !== 'none') {
        <nav class="lc-shell__nav" [id]="navId" [attr.aria-label]="navLabel() || null"
          [class.lc-shell__nav--drawer]="isDrawer()" [class.lc-shell__nav--open]="navOpen()"
          [class.lc-shell__nav--collapsed]="!isDrawer() && navCollapsed()"
          [class.lc-shell__nav--sticky]="stickyNav()"
          [cdkTrapFocus]="modalNav()" [cdkTrapFocusAutoCapture]="modalNav()"
          (keydown.escape)="closeDrawer()">
          <ng-content select="[lcShellNav]" />
        </nav>
        @if (isDrawer() && navOpen()) {
          <div class="lc-shell__backdrop" animate.leave="lc-leave" (click)="closeDrawer()"></div>
        }
      }
      <main lcPageTransitions [pageEntry]="pageEntry()" class="lc-shell__main" id="lc-main" tabindex="-1" [attr.inert]="modalNav() ? '' : null">
        <div #pageBarHost class="lc-shell__page-bar-host">
          @if (pageHeader(); as template) {
            <div class="lc-shell__page-bar" [class.lc-shell__page-bar--top]="headerAway()">
              @if (nav.canReturn()) {
                <button lcButton type="button" fillMode="flat" themeColor="neutral" class="lc-shell__bar-back" [iconOnly]="phone()" [attr.aria-label]="backLabel()" (click)="nav.back()">
                  <lc-icon name="chevron-left" />@if (!phone()) { <span>{{ backText() }}</span> }
                </button>
              }
              <ng-container *ngTemplateOutlet="template" />
            </div>
          }
        </div>
        @if (nav.canReturn()) {
          <div class="lc-shell__edge" data-lc-page-edge></div>
        }
        <ng-content />
      </main>
      <div #pageAsideHost class="lc-shell__aside-host">
        @if (wide() && aside(); as template) {
          <aside class="lc-shell__aside" [class.lc-shell__aside--overlay]="asideOverlay()" [animate.leave]="asideOverlay() ?'lc-shell__aside--leaving' : ''" [attr.aria-label]="asideLabel() || null" [attr.inert]="modalNav() ? '' : null"><ng-container *ngTemplateOutlet="template" /></aside>
        }
      </div>
    </div>
    @if (hasTabbar()) {
      <lc-app-tabbar [tabs]="tabs()" [expanded]="navOpen()" [controls]="navId" [away]="tabbarAway()" [attr.inert]="modalNav() || tabbarAway() ? '' : null" (moreClick)="navOpen.set(true)" />
    }
  `,
  styleUrl: './app-shell.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'lc-app-shell', '[class.lc-app-shell--tabbar]': 'hasTabbar()', '[class.lc-app-shell--tabbar-hidden]': 'hasTabbar() && nav.tabbarHidden()', '[class.lc-app-shell--sub]': 'nav.canReturn()' },
})
export class LcAppShellComponent {
  protected readonly labels = inject(LC_LABELS);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly nav = inject(LcPageNav);
  /** Gabarit d'en-tête fourni par la page affichée (`lcPageHeader`). */
  private readonly pageHeaderRegistry = inject(LcPageHeaderRegistry);
  protected readonly pageHeader = this.pageHeaderRegistry.template;
  private readonly pageBarHost = viewChild.required<ElementRef<HTMLElement>>('pageBarHost');
  /** Volet latéral fourni par la page affichée (`lcPageAside`), rendu au-dessus de 1024 px seulement. */
  protected readonly aside = this.pageHeaderRegistry.aside.template;
  protected readonly asideLabel = this.pageHeaderRegistry.asideLabel;
  protected readonly asideOverlay = this.pageHeaderRegistry.asideOverlay;
  private readonly pageAsideHost = viewChild.required<ElementRef<HTMLElement>>('pageAsideHost');
  private readonly header = viewChild<ElementRef<HTMLElement>>('header');
  private readonly menuButton = viewChild('menuButton', { read: ElementRef<HTMLButtonElement> });

  /** `auto` : latéral ≥ 1024 px, tiroir en dessous. `none` : ni bouton de menu, ni `<nav>`, ni tiroir (pages sans navigation, comme la connexion). */
  readonly navMode = input<'auto' | 'side' | 'drawer' | 'none'>('auto');
  /** Tiroir ouvert (mode tiroir). */
  readonly navOpen = model(false);
  /** Navigation latérale réduite aux icônes. */
  readonly navCollapsed = model(false);
  /** `aria-label` du `<nav>`. */
  readonly navLabel = input<string>();
  /**
   * Menu latéral qui reste en place sous l'en-tête pendant que la page défile (hauteur de la fenêtre moins celle de l'en-tête, il défile seul s'il est plus haut). Sans effet en tiroir et avec `navMode="none"`.
   * Limite : un `overflow` posé par l'application sur un ancêtre du cadre (autre que la fenêtre) empêche le collage.
   */
  readonly navSticky = input(false, { transform: booleanAttribute });
  /**
   * Entrée des pages (titre lettre par lettre, cascade des cartes, jauges). `always` : à chaque page où l'on arrive, par un lien ou par le menu ; un retour ne rejoue rien, la page est là avec son défilement
   * (`provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }))`). `once` : complète pour la première page de l'onglet seulement,
   * puis un fondu de 200 ms, rechargements compris (ce qui arrive plus tard dans une page, donnée lue ou ligne ajoutée, le fait aussi en fondu) ; entre deux rubriques, la page change en fondu au lieu de glisser. Empilement, carte qui devient sa page et animations propres des graphiques ne changent pas.
   */
  readonly pageEntry = input<'always' | 'once'>('always');

  /** En-tête mobile : titre du parent déclaré, sinon de la page précédente de l'historique (repli `labels.back`), et nom accessible qui le contient. */
  private readonly backTitle = computed(() => this.nav.backTarget().label);
  protected readonly backText = computed(() => this.backTitle() || this.labels.back);
  protected readonly backLabel = computed(() => { const title = this.backTitle(); return title ? this.labels.backTo(title) : this.labels.back; });
  protected readonly scrolled = signal(false);
  /** Téléphone, titre affiché au défilement : le contenu projeté de l'en-tête n'a plus de place, il est masqué jusqu'au retour en haut (`display: none` : ni clavier, ni lecteur d'écran), sauf les boutons d'icône, la recherche et l'avatar sous un thème sans plaque (`shell.header-fade`). */
  protected readonly titleReplacesContent = computed(() => this.phone() && this.scrolled() && this.nav.title() !== '');

  protected readonly navId = lcUniqueId('shell-nav');
  protected readonly wide = toSignal(this.breakpoints.observe('(min-width: 1024px)').pipe(map((state) => state.matches)), { initialValue: true });
  protected readonly isDrawer = computed(() => this.navMode() === 'drawer' || (this.navMode() === 'auto' && !this.wide()));

  /** Menu en place : demandé, sur le côté (ni tiroir, ni `navMode="none"`). */
  protected readonly stickyNav = computed(() => this.navSticky() && this.navMode() !== 'none' && !this.isDrawer());

  /** Tiroir ouvert : le reste de la page est inerte (il l'est aussi pour le clavier et les lecteurs d'écran). */
  protected readonly modalNav = computed(() => this.isDrawer() && this.navOpen());

  // Barre d'onglets : rubriques `primary` du registre (au plus 4), sous 768 px seulement (media query CSS, `LC_PHONE_QUERY`) ; sans rubrique `primary`, ni barre ni changement.
  private readonly registry = inject(LcNavRegistry);
  private readonly phone = toSignal(this.breakpoints.observe(LC_PHONE_QUERY).pipe(map((state) => state.matches)), { initialValue: false });
  private readonly tabbar = viewChild(LcAppTabbarComponent);
  protected readonly tabs = computed(() => lcTabbarTabs(this.registry.items()));
  protected readonly hasTabbar = computed(() => this.navMode() !== 'none' && this.navMode() !== 'side' && this.tabs().length > 0);
  /** Un champ de saisie a le focus : sur téléphone, la barre sort le temps de la saisie (le clavier prend sa place). Seule la barre bouge : ni `lc-has-tabbar`, ni `headerAway`. */
  private readonly typing = signal(false);
  protected readonly tabbarAway = computed(() => this.nav.tabbarHidden() || (this.typing() && this.phone()));
  /** Téléphone : l'en-tête du cadre cède sa place à la barre de page, seulement si la navigation reste atteignable sans lui (barre d'onglets visible, ou retour dans la barre) ; sinon il garde son bouton de menu. */
  protected readonly headerAway = computed(() => this.phone() && !!this.pageHeader() && ((this.hasTabbar() && !this.nav.tabbarHidden()) || this.nav.canReturn()));

  constructor() {
    const destroyRef = inject(DestroyRef);
    const doc = inject(DOCUMENT);
    afterNextRender(() => {
      this.pageHeaderRegistry.host = this.pageBarHost().nativeElement;
      this.pageHeaderRegistry.aside.host = this.pageAsideHost().nativeElement;
      destroyRef.onDestroy(() => { this.pageHeaderRegistry.host = null; this.pageHeaderRegistry.aside.host = null; });
      const onScroll = () => this.scrolled.set(window.scrollY > HEADER_TITLE_SCROLL_PX);
      window.addEventListener('scroll', onScroll, { passive: true });
      destroyRef.onDestroy(() => window.removeEventListener('scroll', onScroll));
      onScroll();
      // D'un champ à l'autre, `focusout` puis `focusin` arrivent dans la même tâche : aucun rendu entre les deux, la barre ne revient pas.
      const onFocusIn = (event: FocusEvent) => this.typing.set(isTextField(event.target));
      const onFocusOut = () => this.typing.set(false);
      doc.addEventListener('focusin', onFocusIn);
      doc.addEventListener('focusout', onFocusOut);
      destroyRef.onDestroy(() => { doc.removeEventListener('focusin', onFocusIn); doc.removeEventListener('focusout', onFocusOut); });
    });
    // Hauteur de l'en-tête rendu, lue par le menu en place et le volet `overlay` (propriété privée sur l'hôte, jamais de `style` sur le `nav`). Sans `ResizeObserver` (jsdom), ils collent en haut de la fenêtre.
    afterRenderEffect((onCleanup) => {
      const header = this.header()?.nativeElement;
      if (!(this.stickyNav() || this.asideOverlay()) || !header ||typeof ResizeObserver === 'undefined') return;
      const style = this.host.nativeElement.style;
      const observer = new ResizeObserver((entries) => style.setProperty(HEADER_HEIGHT_PROPERTY, `${entries[0].borderBoxSize[0].blockSize}px`));
      observer.observe(header);
      onCleanup(() => { observer.disconnect(); style.removeProperty(HEADER_HEIGHT_PROPERTY); });
    });
    // Un champ retiré du DOM alors qu'il a le focus (un `@if`) ne lance pas de `focusout` : tant que la saisie est en cours, les retraits du DOM relisent le focus.
    effect((onCleanup) => {
      if (!this.typing() || typeof MutationObserver === 'undefined') return;
      const observer = new MutationObserver(() => { if (!isTextField(doc.activeElement)) this.typing.set(false); });
      observer.observe(doc.body, { childList: true, subtree: true });
      onCleanup(() => observer.disconnect());
    });
    // Relit le focus réel au premier rendu (`autofocus`) et à chaque navigation : un champ retiré du DOM par un changement de route ne lance pas de `focusout`.
    afterRenderEffect(() => {
      this.nav.change();
      this.typing.set(isTextField(doc.activeElement));
    });
    // Le toast vit dans une surcouche hors du shell : la classe sur `:root` lui apporte `--lc-shell-tabbar-space` (feuille globale).
    const root = doc.documentElement;
    effect(() => root.classList.toggle('lc-has-tabbar', this.hasTabbar() && !this.nav.tabbarHidden()));
    destroyRef.onDestroy(() => root.classList.remove('lc-has-tabbar'));
    // Le menu en tiroir montre ses sous-rubriques niveau par niveau : `lc-nav-list` lit cet état dans le registre.
    effect(() => this.registry.drawer.set(this.isDrawer()));
    destroyRef.onDestroy(() => this.registry.drawer.set(false));
    effect(() => {
      if (isDevMode() && lcPrimaryEntries(this.registry.items()).length > LC_TABBAR_MAX_TABS) {
        console.warn(`lc-app-shell : la barre d'onglets affiche les ${LC_TABBAR_MAX_TABS} premières rubriques « primary » ; les suivantes ne sont que dans le tiroir.`);
      }
    });
  }

  /** Entrée de l'en-tête : vraie au premier rendu seulement, retirée à la fin de l'animation témoin de l'en-tête (pas celle d'un enfant). */
  protected readonly entering = signal(true);

  protected endEntering(event: AnimationEvent): void {
    if (event.target === event.currentTarget && event.animationName === 'lc-page-entering') this.entering.set(false);
  }

  protected closeDrawer(): void {
    if (!this.navOpen()) return;
    this.navOpen.set(false);
    // Après le rendu : le déclencheur est encore inerte tant que le tiroir n'est pas refermé dans le DOM. Le focus lui revient : « Plus » quand la barre remplace le bouton de menu (téléphone), sinon le bouton de menu.
    afterNextRender(() => this.focusDrawerTrigger(), { injector: this.injector });
  }

  /** Seul endroit qui choisit où va le focus à la fermeture du tiroir. */
  private focusDrawerTrigger(): void {
    if (this.hasTabbar() && this.phone()) this.tabbar()?.focusMore();
    else this.menuButton()?.nativeElement.focus();
  }

  protected focusMain(event: Event): void {
    event.preventDefault();
    this.host.nativeElement.querySelector<HTMLElement>('#lc-main')?.focus();
  }
}
