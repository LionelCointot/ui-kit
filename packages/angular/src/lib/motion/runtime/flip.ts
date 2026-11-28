import { lcReadMotion } from './motion-tokens';
import { lcPrefersReducedMotion } from './reduced-motion';

/** Écart minimal (px) à partir duquel un élément est considéré déplacé.
 *
 * @internal Réservé aux points d'entrée du kit. */
export const FLIP_THRESHOLD_PX = 0.5;

/** Nombre d'éléments déplacés jusqu'auquel tous glissent, vus ou non ; au-delà, seuls ceux près de l'écran. */
const FLIP_ALL_MAX = 100;

/**
 * Position d'un élément dans la fenêtre (coin haut gauche, px).
 *
 * @internal Réservé aux points d'entrée du kit.
 */
export interface LcFlipPoint {
  readonly x: number;
  readonly y: number;
}

/**
 * Position (haut et gauche) de chaque élément, toutes lues d'un lot (aucune écriture entre deux lectures).
 * Vide sous « mouvement réduit » ou sans Web Animations : rien ne sera animé, inutile de lire.
 *
 * @internal Réservé aux points d'entrée du kit.
 */
export function lcFlipRead(elements: Iterable<Element>): Map<Element, LcFlipPoint> {
  const list = [...elements];
  if (!list.length || lcPrefersReducedMotion() || typeof list[0].animate !== 'function') return new Map();
  return new Map(
    list.map((element) => {
      const { left, top } = element.getBoundingClientRect();
      return [element, { x: left, y: top }];
    }),
  );
}

/**
 * FLIP : chaque élément présent dans `before` et `after` glisse de son ancienne place à la nouvelle (`transform`, tokens `--lc-list-move-*`, sans délai) ;
 * ceux qui n'ont pas bougé de 0,5 px au moins, ajoutés ou retirés n'animent rien. Écritures seulement : l'appelant a déjà fait toutes ses lectures.
 * Renvoie les animations jouées, pour que l'appelant puisse les annuler avant sa prochaine lecture.
 *
 * @internal Réservé aux points d'entrée du kit.
 */
export function lcFlipPlay(before: ReadonlyMap<Element, LcFlipPoint>, after: ReadonlyMap<Element, LcFlipPoint>): Animation[] {
  const displaced = [...after].filter(([element, to]) => {
    const from = before.get(element);
    return from !== undefined && Math.max(Math.abs(from.x - to.x), Math.abs(from.y - to.y)) >= FLIP_THRESHOLD_PX;
  });
  // Hors de l'écran avant comme après (jusqu'à une hauteur de fenêtre de marge), un glissement ne se voit pas : 1 600 animations d'un coup sur 2 000 lignes pèsent des secondes.
  // Jusqu'à `FLIP_ALL_MAX` éléments, tous glissent (coût négligeable, et une ligne loin sous l'écran peut y être ramenée par un défilement pendant le glissement).
  const near = (y: number) => y > -window.innerHeight && y < 2 * window.innerHeight;
  const moved = displaced.length <= FLIP_ALL_MAX ? displaced : displaced.filter(([element, to]) => near(before.get(element)!.y) || near(to.y));
  if (!moved.length) return [];
  // Les éléments d'une même liste partagent leurs tokens : une seule lecture (une par élément forcerait un calcul de style après chaque écriture, soit des secondes sur 2 000 lignes).
  const timing = lcReadMotion(moved[0][0], '--lc-list-move-duration', '--lc-list-move-easing');
  return moved.map(([element, to]) => {
    const from = before.get(element)!;
    return element.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: 'none' }], { ...timing, delay: 0, fill: 'backwards' });
  });
}
