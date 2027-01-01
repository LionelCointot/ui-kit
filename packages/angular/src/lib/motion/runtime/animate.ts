import type { LcMotionDuration, LcMotionEasing, LcMotionToken } from '../motion.types';
import { lcReadMotion } from './motion-tokens';
import { lcPrefersReducedMotion } from './reduced-motion';

/** Animation déjà terminée : seuls `playState`, `finished`, `cancel` et `finish` sont fournis (voir `lcAnimate`). */
function finishedAnimation(): Animation {
  const animation = { playState: 'finished', finished: undefined as unknown, cancel() {}, finish() {} };
  animation.finished = Promise.resolve(animation);
  return animation as unknown as Animation;
}

interface AnimateOptions {
  readonly duration: LcMotionDuration | LcMotionToken;
  readonly easing: LcMotionEasing | LcMotionToken;
  readonly delay?: number;
  readonly fill?: FillMode;
  readonly pseudoElement?: string;
  /** `'add'` : le mouvement s'ajoute à celui qui joue déjà sur la même propriété, sans l'interrompre. */
  readonly composite?: CompositeOperation;
}
type ReadMotion = (duration: AnimateOptions['duration'], easing: AnimateOptions['easing']) => ReturnType<typeof lcReadMotion>;

function animate(element: Element, keyframes: Keyframe[], options: AnimateOptions, read: ReadMotion): Animation {
  if (typeof element.animate !== 'function') return finishedAnimation();
  const { delay = 0, fill = 'backwards', pseudoElement, composite } = options;
  if (!lcPrefersReducedMotion()) return element.animate(keyframes, { ...read(options.duration, options.easing), delay, fill, pseudoElement, composite });
  const fade = keyframes.map(({ opacity = 1 }) => ({ opacity }));
  if (fade.every(({ opacity }) => Number(opacity) === Number(fade[0].opacity))) return finishedAnimation();
  return element.animate(fade, { ...read('exit', 'standard'), delay: 0, fill, pseudoElement });
}

/**
 * Joue `keyframes` sur `element` (Web Animations) avec la durée et la courbe demandées, lues dans les tokens de l'élément à chaque appel :
 * un rôle `sys` (`'enter'`, `'entrance'`) ou le nom d'un token composant (`'--lc-sheet-spring-easing'`, réglable par thème). `delay` en millisecondes.
 * `pseudoElement` (`'::backdrop'`, `'::view-transition-new(root)'` sur `<html>`) anime le pseudo-élément, avec les tokens de l'élément.
 * `fill` vaut `'backwards'` par défaut : l'état de départ s'applique pendant le `delay`, l'état final revient au style de l'élément.
 *
 * Sous « mouvement réduit » (n° 43), seule l'opacité des `keyframes` joue, en 200 ms (rôle `exit`) et sans délai : un mouvement qui doit laisser un fondu à sa place
 * donne donc aussi son opacité. L'élément est à la place que lui donne son style : celui qui doit s'effacer là où un geste l'a laissé garde son écriture en ligne. Sans opacité qui change, ou sans `Element.animate` (rendu serveur, jsdom), rien ne joue et l'objet rendu est une animation déjà
 * terminée, qui ne fournit que `playState` (`'finished'`), `finished` (résolue), `cancel()` et `finish()` : n'utiliser que ces membres.
 */
export function lcAnimate(element: Element, keyframes: Keyframe[], options: AnimateOptions): Animation {
  return animate(element, keyframes, options, (duration, easing) => lcReadMotion(element, duration, easing));
}

/**
 * `lcAnimate` pour un lot d'éléments qui partagent leurs tokens : durées et courbes sont lues sur `source`, une seule fois chacune. Un calcul de style par
 * élément coûte cent millisecondes sur une centaine d'éléments, quand chaque animation lancée invalide les styles que la suivante relit.
 *
 * @internal Réservé aux points d'entrée du kit.
 */
export function lcAnimateBatch(source: Element): typeof lcAnimate {
  const known = new Map<string, ReturnType<typeof lcReadMotion>>();
  const read: ReadMotion = (duration, easing) => {
    const key = `${duration} ${easing}`;
    const timing = known.get(key) ?? lcReadMotion(source, duration, easing);
    known.set(key, timing);
    return timing;
  };
  return (element, keyframes, options) => animate(element, keyframes, options, read);
}

/**
 * Une animation née d'un geste : sa durée (ms) et sa courbe viennent de la vitesse des doigts, pas des tokens. Tenue à l'arrivée (`fill: both`) :
 * l'appelant la retire. En mouvement réduit, rien ne suit les doigts : elle est rendue déjà terminée.
 *
 * @internal Réservé aux points d'entrée du kit.
 */
export function lcAnimateGesture(element: Element, keyframes: Keyframe[], duration: number): Animation {
  if (typeof element.animate !== 'function' || lcPrefersReducedMotion()) return finishedAnimation();
  return element.animate(keyframes, { duration, easing: 'linear', fill: 'both' });
}
