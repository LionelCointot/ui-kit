import { lcAnimateBatch, lcCssMs } from '@lionelcointot/ui-angular';

/** Posé par l'application sur la carte qui contient (ou qui est) le lien vers sa page. */
export const TILE = '[data-lc-page-tile]';
/** Posé sur le nom, dans la tuile : il rejoint le titre de la page si c'est le même texte. */
export const TILE_NAME = '[data-lc-page-name]';

/** Un texte relevé à l'écran : sa boîte, la place de ses lettres et l'aspect qu'il faut à sa copie. */
export interface TextShot {
  readonly text: string;
  readonly rect: DOMRect;
  readonly ink: DOMRect;
  readonly size: number;
  readonly styles: Readonly<Record<string, string>>;
}

export interface TileShot {
  readonly rect: DOMRect;
  readonly radius: string;
  readonly name: TextShot | null;
}

const LOOK = ['color', 'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'line-height', 'text-align', 'text-transform', 'direction'];

export function shootText(element: HTMLElement | null | undefined): TextShot | null {
  // Titre écrit lettre par lettre (`lcSplitText`) : le texte entier est dans sa copie masquée, les lettres dans leurs mots.
  const words = element?.querySelectorAll('.lc-split-word') ?? [];
  const text = (words.length ? element?.querySelector('.lc-visually-hidden') : element)?.textContent?.replace(/\s+/g, ' ').trim();
  if (!element || !text) return null;
  const style = getComputedStyle(element);
  const range = element.ownerDocument.createRange();
  range.selectNodeContents(element);
  let ink = range.getBoundingClientRect();
  if (words.length) {
    // Les mots seuls : leurs lettres attendent plus bas, décalées.
    const rects = Array.from(words, (word) => word.getBoundingClientRect());
    const [left, top] = [Math.min(...rects.map((rect) => rect.left)), Math.min(...rects.map((rect) => rect.top))];
    ink = new DOMRect(left, top, Math.max(...rects.map((rect) => rect.right)) - left, Math.max(...rects.map((rect) => rect.bottom)) - top);
  }
  const size = parseFloat(style.fontSize) || 1;
  // Sur plusieurs lignes, ou coupé : sa copie, d'une seule ligne, sauterait à l'arrivée. Il ne voyage pas.
  if (ink.height >= 2 * size || element.scrollWidth > element.clientWidth + 1 && element.clientWidth) return null;
  return { text, rect: element.getBoundingClientRect(), ink, size, styles: Object.fromEntries(LOOK.map((name) => [name, style.getPropertyValue(name)])) };
}

export function shootTile(tile: HTMLElement): TileShot {
  return { rect: tile.getBoundingClientRect(), radius: getComputedStyle(tile).borderRadius, name: shootText(tile.querySelector<HTMLElement>(TILE_NAME)) };
}

/** Vrai si le nom de la tuile et le titre de la page sont le même texte : il voyage de l'un à l'autre. Des noms différents ne disent rien du lien. */
export const sameName = (name: TextShot | null, title: TextShot | null): boolean => !!name && !!title && name.text === title.text;

/** Élément fixe à la place `rect`, décor sans clic ni lecture. */
function decor(host: HTMLElement, rect: DOMRect, zIndex: number, styles: Readonly<Record<string, string>>): HTMLElement {
  const element = host.ownerDocument.createElement('div');
  element.setAttribute('data-lc-page-veil', '');
  element.setAttribute('aria-hidden', 'true');
  const place = { position: 'fixed', margin: '0', 'pointer-events': 'none', 'z-index': `${zIndex}`, top: `${rect.top}px`, left: `${rect.left}px`, width: `${rect.width}px`, height: `${rect.height}px` };
  for (const [name, value] of Object.entries({ ...place, ...styles })) element.style.setProperty(name, value);
  host.append(element);
  return element;
}

/**
 * La tuile devient la page, ou la page redevient sa tuile (`into` faux) : un aplat va d'un rectangle à l'autre, sans texte étiré ; il apparaît sur la tuile,
 * ou s'efface sur elle. Le nom rejoint le titre quand c'est le même, agrandi sans être déformé. Contenus : ceux qui arrivent après ceux qui partent.
 * `area` : la part visible de la page. Tout est retiré avec la dernière animation, ou par la navigation suivante (`data-lc-page-veil`).
 */
export function playTile(host: HTMLElement, move: { readonly into: boolean; readonly tile: TileShot; readonly area: DOMRect; readonly title: TextShot | null; readonly arriving: readonly Element[]; readonly leaving: Element | null }): Animation[] {
  const { into, tile, area, title, arriving, leaving } = move;
  const style = getComputedStyle(host);
  const play = lcAnimateBatch(host);
  const [fast, exit] = [lcCssMs(style, '--lc-sys-duration-fast') || 0, lcCssMs(style, '--lc-sys-duration-exit') || 0];
  const way = (small: Keyframe, large: Keyframe) => (into ? [small, large] : [large, small]);
  const travel = { duration: 'enter', easing: 'stack', fill: 'both' } as const;

  // L'ombre dessine le bord de l'aplat, de la couleur du fond ; coupée à la page, elle n'en dépasse pas à l'arrivée.
  const frame = decor(host, area, 2, { overflow: 'clip' });
  const shell = host.ownerDocument.createElement('div');
  for (const [name, value] of Object.entries({ 'block-size': '100%', background: `linear-gradient(${style.backgroundColor} 0 0) var(--lc-sys-color-background)`,'border-radius': tile.radius, 'box-shadow': 'var(--lc-sys-shadow-2)', 'transform-origin': '0 0' })) shell.style.setProperty(name, value);
  frame.append(shell);
  const animations = [
    play(shell, way({ transform: `translate(${tile.rect.left - area.left}px, ${tile.rect.top - area.top}px) scale(${tile.rect.width / area.width}, ${tile.rect.height / area.height})` }, { transform: 'none' }), travel),
    into
      ? play(shell, [{ opacity: 0 }, { opacity: 1 }], { duration: 'fast', easing: 'standard' })
      : play(shell, [{ opacity: 1 }, { opacity: 0 }], { duration: 'normal', easing: 'standard', delay: exit, fill: 'both' }),
    ...arriving.map((page) => play(page, [{ opacity: 0 }, { opacity: 1 }], { duration: into ? 'normal' : 'fast', easing: 'standard', delay: fast })),
    ...(!into && leaving ? [play(leaving, [{ opacity: 1 }, { opacity: 0 }], { duration: 'fast', easing: 'standard', fill: 'forwards' })] : []),
  ];
  const nodes = [frame];
  if (title && tile.name && sameName(tile.name, title)) {
    const { rect, ink, size, styles } = title;
    const [dx, dy] = [ink.left - rect.left, ink.top - rect.top];
    const flying = decor(host, rect, 4, { ...styles, 'white-space': 'nowrap', 'transform-origin': `${dx}px ${dy}px` });
    flying.textContent = title.text;
    const small = { transform: `translate(${tile.name.ink.left - ink.left}px, ${tile.name.ink.top - ink.top}px) scale(${tile.name.size / size})` };
    animations.push(play(flying, way(small, { transform: 'none' }), travel));
    nodes.push(flying);
  }
  void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => nodes.forEach((node) => node.remove()));
  return animations;
}
