import { lcAnimateBatch, lcCssMs } from '@lionelcointot/ui-angular';
import { PAGE_FILL, overlay, showStill } from './page-photo';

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

/**
 * Le chemin d'une carte à sa page (`into`) en images clés, deux `transform` seulement : la fenêtre `view` (dans la boîte `box`, qui porte le `transform`, origine 0 0)
 * a pour bords gauche, droit et bas ceux de la carte interpolée ; la page dedans descend jusqu'à son haut. Ce décalage n'est pas linéaire en avancement,
 * d'où `steps` images également espacées ; la courbe de l'effet transforme le temps en avancement.
 */
export function travelFrames(card: DOMRect, view: DOMRect, box: DOMRect, into: boolean, steps = 12): { readonly frame: Keyframe[]; readonly inner: Keyframe[] } {
  const frame: Keyframe[] = [];
  const inner: Keyframe[] = [];
  for (let step = 0; step <= steps; step++) {
    const p = (into ? step : steps - step) / steps;
    const at = (from: number, to: number) => from * (1 - p) + to * p;
    const [left, top, width, height] = [at(card.left, view.left), at(card.top, view.top), at(card.width, view.width), at(card.height, view.height)];
    const s = width / view.width;
    frame.push({ transform: `translate(${left - box.left - s * (view.left - box.left)}px, ${top + height - box.top - s * (view.bottom - box.top)}px) scale(${s})` });
    inner.push({ translate: `0px ${view.height - height / s}px` });
  }
  return { frame, inner };
}

/** Élément fixe à la place `rect`, décor sans clic ni lecture. */
function decor(parent: HTMLElement, rect: DOMRect, zIndex: number, styles: Readonly<Record<string, string>>): HTMLElement {
  const element = overlay('data-lc-page-veil', rect, zIndex);
  for (const [name, value] of Object.entries(styles)) element.style.setProperty(name, value);
  parent.append(element);
  return element;
}

/** Ce qui précède l'outlet dans `<main>` (bandeau, barre de page) et a une boîte ; un hôte `display: contents` laisse ses enfants. */
function head(host: HTMLElement): HTMLElement[] {
  const boxes = (element: Element): HTMLElement[] => {
    if (element.hasAttribute('data-lc-page-edge')) return [];
    return getComputedStyle(element).display === 'contents' ? [...element.children].flatMap(boxes) : [element as HTMLElement];
  };
  const children = [...host.children];
  return children.slice(0, Math.max(0, children.findIndex((child) => child.localName === 'router-outlet'))).flatMap(boxes);
}

type SetStyle = (element: HTMLElement, name: string, value: string) => void;

/**
 * `<main>` devient la fenêtre du voyage, la vraie page dedans. Un `transform` sur lui change le repère de ses `fixed` : ceux de la page y sont pris le temps
 * du mouvement, à la place qu'ils auront ; ce qui précède l'outlet, qui ne bouge pas, est montré par une photo posée à côté et caché dedans.
 */
function openWindow(host: HTMLElement, view: DOMRect, radius: string, pages: readonly HTMLElement[], set: SetStyle): { box: DOMRect; nodes: HTMLElement[] } {
  const parent = host.parentElement ?? host;
  for (const page of pages) {
    if (getComputedStyle(page).display === 'inline') set(page, 'display', 'block');
    set(page, 'position', 'relative');
    set(page, 'z-index', '1');
    // Une page courte va jusqu'au bas de la fenêtre : le voyage part de sa pleine hauteur.
    set(page, 'min-block-size', `${Math.max(0, innerHeight - page.getBoundingClientRect().top)}px`);
  }
  const fixed = pages.flatMap((page) => [...page.querySelectorAll<HTMLElement>('*')]).filter((element) => getComputedStyle(element).position === 'fixed');
  const places = fixed.map((element) => [element, element.getBoundingClientRect()] as const);
  for (const [element, place] of places) {
    for (const [name, value] of Object.entries({ position: 'absolute', right: 'auto', bottom: 'auto', left: '0px', top: '0px', margin: '0', 'box-sizing': 'border-box', width: `${place.width}px`, height: `${place.height}px` })) set(element, name, value);
    const now = element.getBoundingClientRect();
    set(element, 'left', `${place.left - now.left}px`);
    set(element, 'top', `${place.top - now.top}px`);
  }

  const box = host.getBoundingClientRect();
  const nodes: HTMLElement[] = [];
  const above = head(host);
  if (above.length && view.top - box.top > 0.5) {
    const copy = showStill(parent, above, box, view.top, 3);
    nodes.push(copy);
  }
  for (const element of above) set(element, 'opacity', '0');

  // Le fond plein voyage avec la page (aussi sous une page à `max-width`) ; `<main>` et son haut restent transparents.
  const back = host.ownerDocument.createElement('div');
  back.setAttribute('data-lc-page-veil', '');
  back.setAttribute('aria-hidden', 'true');
  for (const [name, value] of Object.entries({ position: 'absolute', 'inset-inline': '0', top: `${view.top - box.top}px`, height: `${view.height}px`, 'z-index': '0', 'pointer-events': 'none', background: PAGE_FILL, 'border-radius': `${radius} ${radius} 0 0` })) back.style.setProperty(name, value);
  host.append(back);
  nodes.push(back);

  set(parent, 'background', PAGE_FILL); // ce que la fenêtre ne couvre pas, au-dessus de la photo, garde le fond de la page
  set(host, 'background', 'none');
  set(host, 'position', 'relative');
  set(host, 'z-index', '2');
  set(host, 'transform-origin', '0 0');
  set(host, 'clip-path', `inset(0 0 ${Math.max(0, box.bottom - view.bottom)}px 0 round ${radius})`);
  return { box, nodes };
}

/**
 * La carte devient sa page, ou la page redevient sa carte (`into` faux) : la vraie page (`<main>` en fenêtre) ou sa photo (`copy`, `inner`) va de l'une à l'autre.
 * La page qui arrive est visible dès le départ, par un seul fondu court ; au retour, la photo s'efface sur sa carte à la fin. Le nom rejoint le titre quand
 * c'est le même, agrandi sans être déformé. `view` : la part visible de la zone des pages. `remove` retire ce qui a été ajouté ; les styles passent par `set`.
 */
export function playTile(host: HTMLElement, move: { readonly into: boolean; readonly tile: TileShot; readonly view: DOMRect; readonly title: TextShot | null; readonly pages: readonly HTMLElement[]; readonly copy: HTMLElement; readonly inner: HTMLElement; readonly set: SetStyle }): { readonly animations: Animation[]; readonly remove: () => void } {
  const { into, tile, view, title, pages, copy, inner, set } = move;
  const style = getComputedStyle(host);
  const play = lcAnimateBatch(host);
  const ms = (name: string) => lcCssMs(style, name) || 0;
  const travel = { duration: 'enter', easing: 'stack', fill: 'both' } as const;
  const radius = tile.radius.split(' ')[0] || '0px';
  const parent = host.parentElement ?? host;
  const opened = into ? openWindow(host, view, radius, pages, set) : null;
  const nodes = opened?.nodes ?? [];
  const frames = travelFrames(tile.rect, view, opened?.box ?? view, into);
  const animations: Animation[] = [];
  if (opened) {
    const back = nodes[nodes.length - 1];
    animations.push(
      play(host, frames.frame, travel),
      ...[back, ...pages].map((element) => play(element, frames.inner, travel)),
      play(host, [{ opacity: 0 }, { opacity: 1 }], { duration: 'fast', easing: 'standard' }),
    );
  } else {
    copy.style.setProperty('transform-origin', '0 0');
    copy.style.setProperty('border-radius', radius);
    inner.style.setProperty('border-radius', `${radius} ${radius} 0 0`);
    animations.push(
      play(copy, frames.frame, travel),
      play(inner, frames.inner, travel),
      play(copy, [{ opacity: 1 }, { opacity: 0 }], { duration: 'fast', easing: 'standard', fill: 'both', delay: Math.max(0, ms('--lc-sys-duration-enter') - ms('--lc-sys-duration-fast')) }),
    );
  }
  if (title && tile.name && sameName(tile.name, title)) {
    const { rect, ink, size, styles } = title;
    const [dx, dy] = [ink.left - rect.left, ink.top - rect.top];
    const flying = decor(parent, rect, 4, { ...styles, 'white-space': 'nowrap', 'transform-origin': `${dx}px ${dy}px` });
    flying.textContent = title.text;
    const small = { transform: `translate(${tile.name.ink.left - ink.left}px, ${tile.name.ink.top - ink.top}px) scale(${tile.name.size / size})` };
    animations.push(play(flying, into ? [small, { transform: 'none' }] : [{ transform: 'none' }, small], travel));
    nodes.push(flying);
  }
  return { animations, remove: () => nodes.forEach((node) => node.remove()) };
}
