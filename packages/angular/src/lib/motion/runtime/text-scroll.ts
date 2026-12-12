import { lcCssMs } from './motion-tokens';
import { lcPrefersReducedMotion } from './reduced-motion';

/** Défilement d'un texte coupé : `once` aller puis retour sans pause au bout ; `back-and-forth` pause au bout ; `loop` recommence, arrêtable au clic. */
export type LcTextScrollMode = 'once' | 'back-and-forth' | 'loop';

/** Réglages d'un texte précis (ADR 0010) ; une entrée absente prend la valeur du thème. */
export interface LcTextScrollSettings {
  readonly mode?: LcTextScrollMode;
  /** Pixels par seconde. */
  readonly speed?: number;
  /** Durée de chaque pause, en millisecondes. */
  readonly pause?: number;
}

/** Ce qui démarre le défilement d'un texte coupé : `auto` (survol et focus avec un pointeur fin, sinon un seul passage à l'apparition), le survol et le focus (`hover`), ou sa visibilité à l'écran, sans pointeur (`visible`). */
export type LcTextScrollTrigger = 'auto' | 'hover' | 'visible';

const MODES: readonly string[] = ['once', 'back-and-forth', 'loop'];

/** Un point du trajet : `at` en fraction de la durée, `position` en fraction du décalage (0 = début du texte, 1 = fin). */
interface Step {
  readonly at: number;
  readonly position: 0 | 1;
}

/**
 * Trajet d'un passage, à vitesse constante (segments linéaires) : durée totale (ms) et points. `loop` rejoue le trajet de `back-and-forth`.
 *
 * @internal Réservé aux points d'entrée du kit.
 */
export function lcTextScrollPlan(distance: number, mode: LcTextScrollMode, speed: number, pause: number): { readonly duration: number; readonly steps: readonly Step[] } {
  const leg = (distance / speed) * 1000;
  // `once` : pause au début seulement ; les deux autres : aussi au bout.
  const end = mode === 'once' ? 0 : pause;
  const duration = pause + leg + end + leg;
  const at = (time: number): number => time / duration;
  return {
    duration,
    steps: [
      { at: 0, position: 0 },
      { at: at(pause), position: 0 },
      { at: at(pause + leg), position: 1 },
      { at: at(pause + leg + end), position: 1 },
      { at: 1, position: 0 },
    ],
  };
}

/**
 * Réglages résolus d'un élément : le réglage de l'élément, sinon les jetons `--lc-<prefix>-mode|speed|pause` (relus à chaque appel, un thème peut changer).
 * `null` si un réglage manque ou est invalide (feuille du kit non chargée) : rien ne défile, aucune valeur de repli en dur.
 *
 * @internal Réservé aux points d'entrée du kit.
 */
export function lcReadTextScroll(element: Element, prefix: string, overrides: LcTextScrollSettings = {}): Required<LcTextScrollSettings> | null {
  const style = getComputedStyle(element);
  const mode = overrides.mode ?? style.getPropertyValue(`--lc-${prefix}-mode`).trim();
  const speed = overrides.speed ?? parseFloat(style.getPropertyValue(`--lc-${prefix}-speed`));
  const pause = overrides.pause ?? lcCssMs(style, `--lc-${prefix}-pause`);
  return MODES.includes(mode) && speed > 0 && pause >= 0 ? { mode: mode as LcTextScrollMode, speed, pause } : null;
}

/** Déclencheur d'un élément : le réglage de l'élément, sinon le jeton `--lc-<prefix>-trigger` ; `hover` si l'un ou l'autre manque ou est inconnu. @internal */
export function lcReadTextScrollTrigger(element: Element, prefix: string, override?: LcTextScrollTrigger): LcTextScrollTrigger {
  const value = override ?? getComputedStyle(element).getPropertyValue(`--lc-${prefix}-trigger`).trim();
  return value === 'auto' || value === 'visible' ? value : 'hover';
}

/**
 * Fait défiler un élément (Web Animations) : `property` est la propriété animée (`translate`, `textIndent`), `valueOf(px)` sa valeur pour un décalage vers la gauche.
 * `onEnd` est appelé quand un passage fini (modes `once` et `back-and-forth`) ramène le texte au début, jamais sur `stop()`.
 * shortcut: `stop()` rend le texte au début d'un coup (arrêt demandé par la personne, ou pointeur sorti), à lisser si un consommateur le demande.
 *
 * @internal Réservé aux points d'entrée du kit.
 */
export class LcTextScroller {
  private animation: Animation | null = null;
  /** Mode du passage en cours ou du dernier. */
  mode: LcTextScrollMode | null = null;

  constructor(
    private readonly element: HTMLElement,
    private readonly property: 'translate' | 'textIndent',
    private readonly valueOf: (px: number) => string,
    private readonly prefix: string,
    private readonly onEnd: () => void,
  ) {}

  get running(): boolean {
    return this.animation !== null;
  }

  /** Lance un passage sur `distance` pixels ; faux (rien ne bouge) en mouvement réduit, sans `Element.animate`, distance nulle ou réglage manquant. */
  start(distance: number, overrides?: LcTextScrollSettings): boolean {
    this.stop();
    const settings = lcReadTextScroll(this.element, this.prefix, overrides);
    if (!settings || distance <= 0 || lcPrefersReducedMotion() || typeof this.element.animate !== 'function') return false;
    const { duration, steps } = lcTextScrollPlan(distance, settings.mode, settings.speed, settings.pause);
    const animation = this.element.animate(
      steps.map(({ at, position }) => ({ offset: at, [this.property]: this.valueOf(position * distance) })),
      { duration, iterations: settings.mode === 'loop' ? Infinity : 1, easing: 'linear' },
    );
    animation.onfinish = () => {
      this.animation = null;
      this.onEnd();
    };
    this.animation = animation;
    this.mode = settings.mode;
    return true;
  }

  stop(): void {
    const animation = this.animation;
    this.animation = null;
    if (animation) {
      animation.onfinish = null;
      animation.cancel();
    }
  }
}

/** Ordinateur : survol et pointeur fin. Relu à chaque décision (écran hybride), sans écouteur `change`. @internal */
export function lcHasFinePointer(): boolean {
  return typeof matchMedia !== 'function' || matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/** Débordement d'un texte coupé, en pixels. Un `text-indent` négatif fausse `scrollWidth` : on arrête le défilement avant de mesurer. @internal */
export function lcMeasureOverflow(element: HTMLElement, scroller?: LcTextScroller): number {
  scroller?.stop();
  return element.scrollWidth - element.clientWidth;
}

/**
 * Aligne le `title` d'un texte coupé (mouvement réduit : texte entier, seulement s'il déborde) et rend le titre que nous avons posé, `null` sinon.
 * Un `title` qui ne vaut plus ce que nous avons posé est celui du consommateur : on n'y touche plus.
 *
 * @internal
 */
export function lcSyncTitle(element: HTMLElement, owned: string | null, wanted: boolean): string | null {
  if (owned !== null && element.title !== owned) owned = null;
  if (wanted && (owned !== null || !element.hasAttribute('title'))) return (element.title = element.textContent ?? '');
  if (!wanted && owned !== null) {
    element.removeAttribute('title');
    return null;
  }
  return owned;
}

/** Sans survol, un seul passage : `once` imposé, sauf un mode posé sur l'élément. @internal */
export function lcTouchSettings(settings: LcTextScrollSettings, touch: boolean): LcTextScrollSettings {
  return touch && !settings.mode ? { ...settings, mode: 'once' } : settings;
}
