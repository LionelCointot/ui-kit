import { ChangeDetectionStrategy, Component, ElementRef, effect, inject } from '@angular/core';
import { LC_LABELS, LcFlipDirective, LcIconComponent } from '@lionelcointot/ui-angular';
import { LC_STATUS_ICONS } from '../status-icons';
import { LcToast, LcToastService } from './toast.service';

/** Ce qui, collé en bas, s'utilise encore : la pile passe au-dessus. Une application marque le sien (action de page fixe) par `data-lc-toast-anchor`. */
const ANCHORED = '.lc-sheet__footer, .lc-drawer__actions, .lc-dialog__actions, lc-message-composer, .lc-tabbar, [data-lc-toast-anchor]';
const FRAMES_PER_MEASURE = 6;
/** Écart toléré entre deux éléments ancrés, l'un sur l'autre (la barre d'onglets, puis l'action de page au-dessus). */
const ANCHOR_REACH_PX = 48;

/**
 * Zone d'affichage des toasts de `LcToastService`, à placer une fois à la racine de l'application.
 * Les annonces aux lecteurs d'écran passent par le seul `LiveAnnouncer` de `LcToastService` (conteneur permanent) : aucun rôle `status` ni `alert` ici, qui doublerait l'annonce.
 * La pile passe d'elle-même au-dessus de ce qui est ancré en bas (pied de tiroir ou de feuille, saisie de message, barre d'onglets, élément marqué
 * `data-lc-toast-anchor`). Variable CSS `--lc-toast-offset-block-end` : décalage de la pile vers le haut, toujours respecté.
 */
@Component({
  selector: 'lc-toast-outlet',
  imports: [LcFlipDirective, LcIconComponent],
  template: `
    @if (toasts().length > 0) {
      <section class="lc-toast-outlet__region" [attr.aria-label]="labels.notifications" [lcFlip]="toasts()">
        @for (toast of toasts(); track toast.id) {
          <div class="lc-toast" [class]="'lc-toast--' + toast.kind" animate.enter="lc-toast-enter" animate.leave="lc-toast-leave"
            (mouseenter)="service.pause(toast.id, 'pointer')" (mouseleave)="service.resume(toast.id, 'pointer')"
            (focusin)="service.pause(toast.id, 'focus')" (focusout)="service.resume(toast.id, 'focus')">
            <lc-icon class="lc-toast__icon" [name]="icons[toast.kind]" />
            <div class="lc-toast__body">
              <p class="lc-toast__message">{{ toast.message }}</p>
              @if (toast.action; as action) {
                <button type="button" class="lc-toast__action" (click)="runAction(toast)">{{ action.label }}</button>
              }
            </div>
            <button type="button" class="lc-toast__close" [attr.aria-label]="labels.close" (click)="service.dismiss(toast.id)">
              <lc-icon name="x" />
            </button>
            @if (toast.durationMs; as duration) {
              <span class="lc-toast__time" aria-hidden="true" [style.--_duration.ms]="duration"></span>
            }
          </div>
        }
      </section>
    }
  `,
  styleUrl: './toast-outlet.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'lc-toast-outlet' },
})
export class LcToastOutletComponent {
  protected readonly service = inject(LcToastService);
  protected readonly labels = inject(LC_LABELS);
  protected readonly icons = LC_STATUS_ICONS;
  protected readonly toasts = this.service.toasts;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private raisedFor = 0;
  /** La surcouche devant laquelle la pile est montée : une autre, ouverte après elle, la fait remonter. */
  private raisedOver: Element | undefined;

  constructor() {
    // shortcut: relevé toutes les quelques images tant qu'un toast est affiché (apparition, départ, glissement, clavier virtuel) ; des observateurs
    // par élément le jour où cela se mesure dans un profil.
    effect((onCleanup) => {
      if (this.toasts().length === 0) return;
      let frame = 0;
      let count = 0;
      const follow = () => {
        frame = requestAnimationFrame(follow);
        if (count++ % FRAMES_PER_MEASURE === 0) this.place();
      };
      frame = requestAnimationFrame(follow);
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }

  /** Donne à la pile la hauteur occupée en bas par ce qui y est ancré et s'utilise, les uns au-dessus des autres (`--_lc-anchored`). */
  private place(): void {
    const region = this.host.querySelector<HTMLElement>('.lc-toast-outlet__region');
    if (!region) return;
    const viewport = window.visualViewport;
    const bottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
    let floor = bottom;
    const { left, right } = region.getBoundingClientRect();
    // Dans une feuille, seul ce qu'elle porte compte : le reste est derrière elle.
    const scope: ParentNode = this.host.closest('dialog') ?? document;
    const anchored = Array.from(scope.querySelectorAll(ANCHORED), (element) => element.getBoundingClientRect())
      .filter((rect) => rect.height > 0 && rect.right > left && rect.left < right)
      .sort((a, b) => b.bottom - a.bottom);
    for (const rect of anchored) {
      if (rect.bottom >= floor - ANCHOR_REACH_PX && rect.top < floor) floor = rect.top;
    }
    // Rien d'ancré : un zoom ou une barre de défilement, qui raccourcissent la fenêtre visible, ne déplacent pas la pile.
    const lift = floor < bottom ? Math.round(window.innerHeight - floor) : 0;
    if (lift > 0) region.style.setProperty('--_lc-anchored', `${lift}px`);
    else region.style.removeProperty('--_lc-anchored');
    this.raise(region);
  }

  /**
   * Un dialogue ou un tiroir du CDK est dans la couche supérieure du navigateur, au-dessus de tout `z-index` : la pile qu'il couvre y monte à son tour,
   * à chaque arrivée de toast et pour chaque surcouche ouverte après. Pas devant un `<dialog>` modal : elle y serait inerte.
   */
  private raise(region: HTMLElement): void {
    const newest = this.toasts().at(-1)?.id;
    if (newest === undefined || !region.showPopover) return;
    const rect = region.getBoundingClientRect();
    const over = document.elementFromPoint?.(rect.x + rect.width / 2, rect.y + rect.height / 2)?.closest('.cdk-overlay-popover');
    if (!over || over.contains(region) || (over === this.raisedOver && newest === this.raisedFor) || document.querySelector('dialog:modal')) return;
    this.raisedFor = newest;
    this.raisedOver = over;
    if (region.popover) region.hidePopover();
    region.popover = 'manual';
    region.showPopover();
  }

  protected runAction(toast: LcToast): void {
    toast.action?.run();
    this.service.dismiss(toast.id);
  }
}
