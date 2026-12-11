import { DestroyRef, afterNextRender } from '@angular/core';
import { LcTextScroller, type LcTextScrollSettings } from '@lionelcointot/ui-angular';

const RUNNING = 'lc-marquee--running';

/**
 * `lcMarquee`, interne au kit : texte d'une ligne trop large qui défile de droite à gauche à vitesse constante, selon le mode des jetons `--lc-page-header-title-scroll-*` ou des réglages de l'élément (`once`, `back-and-forth`, `loop`) ; il s'arrête au début avec « … ».
 * Un clic ou un toucher le relance ; en mode `loop`, il l'arrête s'il tourne. Aucune animation si le texte tient ou en mouvement réduit.
 * Classe simple construite par `lcPageHeaderTitle` (contexte d'injection) plutôt que directive en `hostDirectives` : ng-packagr exigerait de l'exporter du point d'entrée. Pas d'export public.
 * Le mouvement est joué par `LcTextScroller` ; ici, la mesure (taille de l'hôte, texte modifié) et la classe `lc-marquee--running` (`styles/motion.css`).
 * Le texte reste dans l'hôte, qui est son nom accessible : un `<span class="lc-marquee__text">` l'enveloppe pour porter le décalage.
 * shortcut: sens de lecture de gauche à droite seulement, à reprendre le jour où un consommateur est en RTL.
 */
export class LcMarquee {
  private overflowing = false;
  private width = -1;
  private text: HTMLElement | null = null;
  private shift = 0;
  private scroller: LcTextScroller | null = null;

  constructor(private readonly host: HTMLElement, destroyRef: DestroyRef, private readonly settings: () => LcTextScrollSettings) {
    afterNextRender(() => {
      const text = host.ownerDocument.createElement('span');
      text.className = 'lc-marquee__text';
      text.append(...host.childNodes);
      host.append(text);
      this.text = text;
      this.scroller = new LcTextScroller(text, 'translate', (px) => `${-px}px 0`, 'page-header-title-scroll', () => host.classList.remove(RUNNING));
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

  /** Clic ou toucher : en mode `loop`, arrête un défilement en cours ; sinon (re)lance. */
  activate(): void {
    if (this.scroller?.running && this.scroller.mode === 'loop') this.stop();
    else this.start();
  }

  start(): void {
    this.stop();
    if (!this.overflowing || !this.scroller) return;
    this.host.classList.add(RUNNING);
    void this.host.offsetWidth; // le span passe en `inline-block` avant le départ
    // Sans réglage résolu (jeton absent d'un thème compilé) ou en mouvement réduit, rien ne démarre : le titre ne reste pas figé dans l'état du passage (rogné, sans « … »).
    if (!this.scroller.start(this.shift, this.settings())) this.host.classList.remove(RUNNING);
  }

  private stop(): void {
    this.scroller?.stop();
    this.host.classList.remove(RUNNING);
  }

  /** Mesure au repos (classe retirée : le texte est en ligne, `scrollWidth` donne sa largeur réelle), puis relance si le texte déborde. */
  private measure(): void {
    const host = this.host;
    this.stop();
    // Largeur lue sur le `span` du texte (indépendante de l'alignement de l'hôte) : `scrollWidth` compterait mal un texte centré qui déborde.
    const shift = (this.text?.getBoundingClientRect().width ?? host.scrollWidth) - host.clientWidth;
    this.width = host.clientWidth;
    this.overflowing = shift > 1;
    this.shift = shift;
    this.start();
  }
}
