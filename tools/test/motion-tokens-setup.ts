// Tests unitaires (jsdom) : la feuille de tokens du kit n'est pas chargée ; les directives qui lisent `--lc-sys-duration-*` y trouveraient une durée nulle et ne joueraient rien.
// On pose ici les deux tokens du compteur (valeurs de packages/tokens), pour que sa boucle rAF soit exercée avec une horloge fictive.
const root = document.documentElement.style;
root.setProperty('--lc-count-up-duration', '1200ms');
root.setProperty('--lc-sys-easing-out', 'cubic-bezier(0.215, 0.61, 0.355, 1)');
// Texte coupé (`lcTruncate`, `lcTruncateGroup`) : sans ces jetons du thème, aucun défilement ne démarre (aucune valeur de repli en dur).
root.setProperty('--lc-truncate-mode', 'loop');
root.setProperty('--lc-truncate-speed', '40');
root.setProperty('--lc-truncate-pause', '1500ms');

// Les tests ne sont pas isolés : un faux posé sur un prototype (`Element.animate`, `scrollIntoView`, `getAnimations`, `checkVisibility`, `scrollBy`, `scrollTo`) et non rétabli reste actif pour le fichier suivant du même worker
// (par exemple `vi.fn()` rend `undefined` et casse les feuilles, `hide()`). On rétablit après chaque test l'original, ou l'absence de la fonction dans jsdom.
import { afterEach } from 'vitest';
const faked = ['animate', 'getAnimations', 'checkVisibility', 'scrollIntoView', 'scrollBy', 'scrollTo'];
const originals = [Element.prototype, HTMLElement.prototype].map((proto) => [proto, faked.map((name) => [name, Object.getOwnPropertyDescriptor(proto, name)] as const)] as const);
afterEach(() => {
  for (const [proto, members] of originals) {
    for (const [name, descriptor] of members) {
      if (descriptor) Object.defineProperty(proto, name, descriptor);
      else delete (proto as unknown as Record<string, unknown>)[name];
    }
  }
});
