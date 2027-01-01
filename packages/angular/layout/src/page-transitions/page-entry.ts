import { LC_REVEAL_ANIMATION, lcAnimationsSettled, lcCssMs, lcSkipDelay } from '@lionelcointot/ui-angular';

// Arrivée en cascade (spec 2027-01-mouvement-des-pages, §5) : ce que `<main>` dit aux entrées de la page affichée (`motion.css`, `lc-page`, `lc-chart`, `lcCountUp`).

/** Absent : cascade ; `tile` : le contenu est là et monte à sa place ; `back` : rien ne rejoue ; `fade` : la première cascade est passée, la suite arrive en fondu. */
const ENTRY = 'data-lc-page-entry';
/** Tant que la page affichée l'est par un retour. */
const RETURN = 'data-lc-page-return';
/** Attente ajoutée au délai des cascades et jauges, le temps que la page soit presque en place. */
const FADE_DELAY = '--lc-page-fade-delay';
/** Posé par `lcReveal` tant qu'une entrée joue. */
const REVEALING = 'data-lc-revealing';
/** Ce qui lit l'attente : animations d'entrée et transitions des jauges. */
const ENTRANCES = [LC_REVEAL_ANIMATION, 'lc-split-char-in', 'lc-title-line-in', 'lc-fill-front-in', 'scale', 'stroke-dashoffset'];

/** Avant la création de la page : ses entrées lisent ces marques en démarrant. */
export function markPageEntry(host: HTMLElement, { back, tile, wait }: { readonly back: boolean; readonly tile: boolean; readonly wait: boolean }): void {
  if (back || tile) host.setAttribute(ENTRY, back ? 'back' : 'tile');
  else host.removeAttribute(ENTRY);
  host.toggleAttribute(RETURN, back);
  if (wait) host.style.setProperty(FADE_DELAY, getComputedStyle(host).getPropertyValue('--lc-page-cascade-delay'));
  else host.style.removeProperty(FADE_DELAY);
}

/**
 * Page rendue : une fois ses entrées finies, l'attente est retirée ; une fois sa première cascade finie (ou tout de suite au retour), ce qui arrive ensuite le fait en fondu.
 * Rien n'est changé tant qu'une entrée joue : la règle changerait sous elle. Rend l'arrêt du guet.
 */
export function watchPageEntry(host: HTMLElement): () => void {
  if (host.getAttribute(ENTRY) === 'back') {
    const frame = requestAnimationFrame(() => host.setAttribute(ENTRY, 'fade'));
    return () => cancelAnimationFrame(frame);
  }
  let live = true;
  let revealed = host.hasAttribute(REVEALING);
  const stop = () => {
    live = false;
    observer.disconnect();
    clearTimeout(timer);
  };
  const check = () => {
    if (!live) return;
    void lcAnimationsSettled(host, ENTRANCES).then((played) => {
      if (!live) return;
      if ((played as unknown[]).length) return check(); // d'autres ont pu naître pendant l'attente
      host.style.removeProperty(FADE_DELAY);
      if (!revealed || host.hasAttribute(REVEALING)) return; // aucune cascade encore : une liste en retard garde la sienne
      stop();
      host.setAttribute(ENTRY, 'fade');
    });
  };
  const wait = lcCssMs(getComputedStyle(host), FADE_DELAY) || 0;
  const since = performance.now();
  const observer = new MutationObserver(() => {
    // Liste arrivée après la page : ses cartes, juste nées, n'attendent que ce qui reste de l'attente (sinon la page reste vide).
    if (!revealed) lcSkipDelay(host, LC_REVEAL_ANIMATION, Math.min(wait, performance.now() - since));
    revealed = true;
    check();
  });
  observer.observe(host, { attributes: true, attributeFilter: [REVEALING] });
  // Pas avant la fin de l'attente : sans rien en cours (squelette), la page glisse encore.
  const timer = setTimeout(check, wait);
  return stop;
}
