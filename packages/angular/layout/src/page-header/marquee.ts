import { DestroyRef, afterNextRender } from '@angular/core';
import { lcPrefersReducedMotion } from '@lionelcointot/ui-angular';

const RUNNING = 'lc-marquee--running';

/**
 * `lcMarquee`, interne au kit : texte d'une ligne trop large, un passage de droite à gauche, puis arrêt au début avec « … » ; un clic ou un toucher le relance. Aucune animation si le texte tient ou en mouvement réduit.
 * Classe simple construite par `lcPageHeaderTitle` (contexte d'injection) plutôt que directive en `hostDirectives` : ng-packagr exigerait de l'exporter du point d'entrée. Pas d'export public.
 * Le mouvement est dans `styles/motion.css` ; ici, la mesure (taille de l'hôte, texte modifié) et la classe `lc-marquee--running`.
 * Le texte reste dans l'hôte, qui est son nom accessible : un `<span class="lc-marquee__text">` l'enveloppe pour porter le décalage.
 * shortcut: sens de lecture de gauche à droite seulement, à reprendre le jour où un consommateur est en RTL.
 */
export class LcMarquee {
  private overflowing = false;
  private width = -1;

  constructor(private readonly host: HTMLElement, destroyRef: DestroyRef) {
    afterNextRender(() => {
      const text = host.ownerDocument.createElement('span');
      text.className = 'lc-marquee__text';
      text.append(...host.childNodes);
      host.append(text);
      const resize = new ResizeObserver(() => { if (host.clientWidth !== this.width) this.measure(); });
      const mutation = new MutationObserver(() => this.measure());
      resize.observe(host);
      mutation.observe(host, { childList: true, characterData: true, subtree: true });
      destroyRef.onDestroy(() => { resize.disconnect(); mutation.disconnect(); });
    });
  }

  start(): void {
    this.host.classList.remove(RUNNING);
    if (!this.overflowing || lcPrefersReducedMotion()) return;
    void this.host.offsetWidth; // l'animation repart de zéro même si elle tournait
    this.host.classList.add(RUNNING);
  }

  end(event: AnimationEvent): void {
    if (event.animationName === 'lc-marquee') this.host.classList.remove(RUNNING);
  }

  /** Mesure au repos (classe retirée : le texte est en ligne, `scrollWidth` donne sa largeur réelle), puis relance si le texte déborde. */
  private measure(): void {
    const host = this.host;
    host.classList.remove(RUNNING);
    const shift = host.scrollWidth - host.clientWidth;
    this.width = host.clientWidth;
    this.overflowing = shift > 1;
    host.style.setProperty('--lc-marquee-shift', `${shift}px`);
    host.style.setProperty('--lc-marquee-factor', String(1 + shift / (host.clientWidth || 1))); // durée proportionnelle à la longueur
    this.start();
  }
}
