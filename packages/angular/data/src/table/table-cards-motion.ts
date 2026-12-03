import { lcAnimate } from '@lionelcointot/ui-angular';

// Mouvement des cartes repliables de `lc-table` (spec 5.5), hors API publique : lire, appliquer l'état, lire l'arrivée, animer.

/** Posé sur la ligne pendant son mouvement : champs et résumé restent affichés (le CSS s'y accroche). */
export const TOGGLING = 'data-lc-toggling';

const SUMMARY = '.lc-table__card-summary';
const FIELDS = ':scope > td:not(.lc-table__card-header):not(.lc-table__select)';

/** Valeurs de départ lues avant que l'état change : hauteurs, et opacité et glissement courants si une animation est en cours. */
export interface CardStart {
  readonly row: HTMLElement;
  /** Vrai si la carte passe de repliée à ouverte. */
  readonly opening: boolean;
  readonly height: number;
  readonly summaryHeight: number;
  readonly summaryOpacity: number;
  readonly fieldOpacity: number;
  readonly fieldTranslate: string;
  readonly offset: string;
}

/** Lecture seule (aucune écriture) : à faire pour toutes les lignes avant d'arrêter la moindre animation. */
export function readCardStart(row: HTMLElement, opening: boolean): CardStart {
  const moving = row.hasAttribute(TOGGLING);
  const summary = row.querySelector<HTMLElement>(SUMMARY);
  const field = row.querySelector<HTMLElement>(FIELDS);
  const offset = getComputedStyle(row).getPropertyValue('--lc-disclosure-offset').trim() || '0px';
  // Au repos, une carte repliée a ses champs en `display: none` (opacité calculée 1, faux) : l'état de départ est celui de l'état final précédent.
  const fieldStyle = moving && field ? getComputedStyle(field) : null;
  const summaryStyle = moving && summary ? getComputedStyle(summary) : null;
  return {
    row,
    opening,
    height: row.getBoundingClientRect().height,
    summaryHeight: summary?.getBoundingClientRect().height ?? 0,
    summaryOpacity: summaryStyle ? parseFloat(summaryStyle.opacity) : opening ? 1 : 0,
    fieldOpacity: fieldStyle ? parseFloat(fieldStyle.opacity) : opening ? 0 : 1,
    fieldTranslate: fieldStyle ? fieldStyle.translate : opening ? `0 ${offset}` : '0 0',
    offset,
  };
}

/** Hauteurs d'arrivée, lues une fois l'état appliqué. Lecture seule : à faire pour toutes les lignes avant de créer la moindre animation. */
export interface CardEnd {
  readonly height: number;
  readonly summaryHeight: number;
}

export function readCardEnd({ row }: CardStart): CardEnd {
  return { height: row.getBoundingClientRect().height, summaryHeight: row.querySelector<HTMLElement>(SUMMARY)?.getBoundingClientRect().height ?? 0 };
}

/** Anime ensemble la ligne (hauteur, rognée), le résumé (hauteur et opacité) et les champs (opacité et glissement) : mêmes durée et courbe que `lc-card`. Aucune lecture du DOM. */
export function playCard(start: CardStart, end: CardEnd): Animation[] {
  const { row, opening } = start;
  const summary = row.querySelector<HTMLElement>(SUMMARY);
  const endHeight = end.height;
  const endSummaryHeight = end.summaryHeight;
  const play = (element: Element, keyframes: Keyframe[]) => lcAnimate(element, keyframes, {
    duration: opening ? '--lc-disclosure-enter-duration' : '--lc-disclosure-exit-duration', easing: 'standard', fill: 'both',
  });
  const clip = { overflow: 'hidden' };
  const animations = [play(row, [{ height: `${start.height}px`, ...clip }, { height: `${endHeight}px`, ...clip }])];
  if (summary) {
    animations.push(play(summary, [
      { height: `${start.summaryHeight}px`, opacity: start.summaryOpacity, ...clip },
      { height: `${endSummaryHeight}px`, opacity: opening ? 0 : 1, ...clip },
    ]));
  }
  for (const field of row.querySelectorAll<HTMLElement>(FIELDS)) {
    animations.push(play(field, [
      { opacity: start.fieldOpacity, translate: start.fieldTranslate },
      { opacity: opening ? 1 : 0, translate: opening ? '0 0' : `0 ${start.offset}` },
    ]));
  }
  return animations;
}
