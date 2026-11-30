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
  private text: HTMLElement | null = null;

  constructor(private readonly host: HTMLElement, destroyRef: DestroyRef) {
    afterNextRender(() => {
      const text = host.ownerDocument.createElement('span');
      text.className = 'lc-marquee__text';
      text.append(...host.childNodes);
      host.append(text);
      this.text = text;
      const resize = new ResizeObserver(() => { if (host.clientWidth !== this.width) this.measure(); });
      const mutation = new MutationObserver(() => this.measure());
      resize.observe(host);
      mutation.observe(host, { childList: true, characterData: true, subtree: true });
      // Une police web qui s'applique après la mesure change la largeur du texte sans changer celle de l'hôte.
      const fonts = host.ownerDocument.fonts;
      const remeasure = () => this.measure();
      fonts?.addEventListener('loadingdone', remeasure);
      destroyRef.onDestroy(() => { resize.disconnect(); mutation.disconnect(); fonts?.removeEventListener('loadingdone', remeasure); });
    });
  }

  start(): void {
    this.host.classList.remove(RUNNING);
    if (!this.overflowing || lcPrefersReducedMotion()) return;
    void this.host.offsetWidth; // l'animation repart de zéro même si elle tournait
    this.host.classList.add(RUNNING);
    // Sans durée résolue (jeton absent d'un thème compilé), aucun passage ne démarre et aucune fin n'arrivera : le titre ne reste pas figé dans l'état du passage (rogné, sans « … »).
    if (this.text && getComputedStyle(this.text).animationName === 'none') this.host.classList.remove(RUNNING);
  }

  /** Fin du passage : retour au repos (pas sur l'annulation, qui suit une nouvelle mesure déjà relancée). */
  end(event: AnimationEvent): void {
    if (event.animationName === 'lc-marquee') this.host.classList.remove(RUNNING);
  }

  /** Mesure au repos (classe retirée : le texte est en ligne, `scrollWidth` donne sa largeur réelle), puis relance si le texte déborde. */
  private measure(): void {
    const host = this.host;
    host.classList.remove(RUNNING);
    // Largeur lue sur le `span` du texte (indépendante de l'alignement de l'hôte) : `scrollWidth` compterait mal un texte centré qui déborde.
    const shift = (this.text?.getBoundingClientRect().width ?? host.scrollWidth) - host.clientWidth;
    this.width = host.clientWidth;
    this.overflowing = shift > 1;
    host.style.setProperty('--lc-marquee-shift', `${shift}px`);
    host.style.setProperty('--lc-marquee-factor', String(1 + shift / (host.clientWidth || 1))); // durée proportionnelle à la longueur
    this.start();
  }
}
