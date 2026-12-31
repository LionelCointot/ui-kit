// Mouvement réduit (n° 43) : une animation est soit coupée (0,01 ms, `base.css`), soit un fondu de 200 ms sur place et sans délai (`--lc-sys-duration-exit`).
/** `props` : propriétés animées, mêlées ou non aux clés d'une image (`offset`, `easing`…). Sans dépendance : une suite peut l'injecter dans la page. */
export const isCalm = ({ duration, delay = 0, props = [] }) => {
  const animated = props.filter((p) => !['offset', 'computedOffset', 'easing', 'composite'].includes(p));
  return delay <= 0.01 && (duration <= 0.01 || (Math.abs(duration - 200) < 0.5 && animated.length > 0 && animated.every((p) => p === 'opacity')));
};
/** Le fondu a vraiment joué : sans ce contrôle, « tout coupé » passerait pour conforme. */
export const hasFade = (list) => list.some((a) => a.duration > 1 && isCalm(a));
