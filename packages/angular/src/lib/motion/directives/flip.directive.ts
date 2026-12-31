import { DestroyRef, Directive, ElementRef, OnChanges, afterNextRender, afterRenderEffect, booleanAttribute, inject, input } from '@angular/core';
import { type LcFlipPoint, lcFlipPlay, lcFlipRead } from '../runtime/flip';

/**
 * Fait glisser les enfants directs d'un conteneur (lignes, éléments empilés, vignettes qui passent à la ligne) quand la liste qu'il affiche change (tri, filtre, suppression) : chaque élément conservé va de son ancienne place à la nouvelle
 * (`transform`, tokens `--lc-list-move-*`) ; les ajoutés entrent par `lcReveal`, les retirés sortent par leur propre sortie. Les enfants `.lc-leave` (lignes, `lcReveal`), `.lc-toast-leave` (toasts) ou `[data-leaving]` (pastilles de `lc-data-table`, qui sortent par leur propre fondu) sont ignorés ;
 * quand un sortant est enfin retiré (retrait différé, vu par un `MutationObserver`), les suivants glissent.
 *
 * Passer à `lcFlip` la liste **immuable** que parcourt le `@for` (une nouvelle référence à chaque changement : une liste modifiée en place n'est pas détectée), et un `track` stable.
 * Rien ne bouge sous « mouvement réduit ».
 */
@Directive({ selector: '[lcFlip]' })
export class LcFlipDirective implements OnChanges {
  readonly lcFlip = input<readonly unknown[]>();
  /** Ce qui suit le conteneur (ses frères suivants : un pied, une autre liste) glisse aussi quand il grandit ou raccourcit. Un élément ne suit qu'une liste : ne pas le poser sur deux listes voisines. */
  readonly lcFlipFollow = input(false, { transform: booleanAttribute });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Positions d'avant le rendu (lues dans `ngOnChanges`, quand le DOM montre encore l'ancienne liste). */
  private before: Map<Element, LcFlipPoint> | undefined;
  /** Positions au dernier rendu : l'état « avant » d'un retrait différé (sortie terminée). */
  private settled = new Map<Element, LcFlipPoint>();
  private playing: Animation[] = [];
  private observer: MutationObserver | undefined;
  /** Glissement de retrait en attente (fin du glissement en cours, puis image suivante). */
  private removal: Promise<void> | undefined;
  private destroyed = false;

  constructor() {
    afterRenderEffect(() => {
      this.lcFlip();
      this.flip();
    });
    afterNextRender(() => {
      if (typeof MutationObserver === 'undefined') return;
      this.observer = new MutationObserver((records) => {
        if (this.removal || !records.some((record) => record.removedNodes.length)) return;
        // Angular retire les sortants un par un (un évènement `animationend` chacun, à quelques ms d'écart) : attendre l'image suivante regroupe tous les retraits d'une même sortie en un glissement.
        // shortcut: un retrait pendant un glissement attend la fin de celui-ci (une seule lecture par lot) ; les suivants sautent puis glissent de leur place d'avant.
        this.removal = Promise.allSettled(this.playing.map((animation) => animation.finished)).then(() => new Promise<void>((frame) => requestAnimationFrame(() => frame()))).then(() => {
          this.removal = undefined;
          if (this.destroyed) return;
          this.before ??= this.settled;
          this.flip();
        });
      });
      this.observer.observe(this.host, { childList: true });
    });
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.observer?.disconnect();
    });
  }

  ngOnChanges(): void {
    this.before ??= lcFlipRead(this.children());
  }

  private children(): Element[] {
    const elements = Array.from(this.host.children);
    if (this.lcFlipFollow()) for (let next = this.host.nextElementSibling; next; next = next.nextElementSibling) elements.push(next);
    return elements.filter((child) => !child.matches('[data-leaving], .lc-leave, .lc-toast-leave'));
  }

  /** Annule les glissements en cours, lit toutes les positions, puis écrit toutes les animations. */
  private flip(): void {
    this.playing.forEach((animation) => animation.cancel());
    const after = lcFlipRead(this.children());
    const before = this.before;
    this.before = undefined;
    this.playing = before ? lcFlipPlay(before, after) : [];
    this.settled = after;
    this.observer?.takeRecords(); // les retraits de ce rendu sont déjà pris en compte
  }
}
