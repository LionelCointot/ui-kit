/**
 * La photo d'une page : seul endroit qui copie la page quittée et qui pose la copie à l'écran (aller, retour, geste, tuile).
 * Aucun `innerHTML` ; la copie ne reçoit ni clic ni focus, et `motion.css` y coupe toute animation.
 */
export const COPY = 'data-lc-page-copy';
/** Ce qui est posé pour le mouvement sans être une page (voile, fond, nom en vol). */
export const VEIL = 'data-lc-page-veil';
/** Fond d'une page en mouvement : celui vu au repos sur `<main>` (`--_ground`), plein (`app-shell.component.css`). */
export const PAGE_FILL = 'var(--_page-fill, var(--lc-sys-color-background))';

const STATE = ['opacity', 'translate', 'scale', 'rotate', 'transform'];
/** Ce qu'un sélecteur du parent (`main > .page`) peut donner à la page, et que sa copie, rangée ailleurs, perdrait. */
const LAYOUT = ['display', 'flex-direction', 'flex-wrap', 'align-items', 'justify-content', 'row-gap', 'column-gap', 'grid-template-columns', 'grid-template-rows', 'padding', 'overflow-x', 'overflow-y'];

/** Écritures de style en ligne, défaites en bloc par `restore()`. */
export function inlineStyles() {
  const undo: (() => void)[] = [];
  return {
    set(element: HTMLElement, name: string, value: string): void {
      const before = element.style.getPropertyValue(name);
      element.style.setProperty(name, value);
      undo.push(() => element.style.setProperty(name, before));
    },
    restore: () => undo.splice(0).reverse().forEach((restore) => restore()),
  };
}

/** Voile de l'empilement : opaque, l'opacité animée est celle du token (Baseline 2024). */
export function stackVeil(rect: DOMRect, zIndex: number): HTMLElement {
  const veil = overlay(VEIL, rect, zIndex);
  veil.style.setProperty('opacity', '0');
  veil.style.setProperty('background', 'var(--lc-sys-color-backdrop)'); // repli si la couleur relative n'est pas prise en charge
  veil.style.setProperty('background', 'rgb(from var(--lc-sys-color-backdrop) r g b / 1)');
  return veil;
}

/** Au-delà de ce nombre d'éléments, la photo ne copie que jusqu'au bas de l'écran (mesuré : 6 000 éléments entiers prennent une centaine de ms à 4 fois moins de processeur). */
export const PHOTO_WHOLE_MAX = 2000;

export interface Photo {
  /** Part visible de la zone des pages : le reste d'une longue page n'est pas peint. */
  readonly rect: DOMRect;
  readonly pages: readonly HTMLElement[];
  /** À refaire à chaque insertion : un élément détaché perd son défilement. */
  readonly scrolls: readonly (readonly [Element, number, number])[];
  /** Éléments `fixed` et `sticky`, avec leur place dans `rect` : recalés une fois posés. */
  readonly pinned: readonly (readonly [HTMLElement, number, number])[];
  /** Feuilles du `<head>` à la capture : Angular retire celles d'un composant détruit, la copie en a encore besoin. */
  readonly sheets: readonly Element[];
}

/** Élément `position: fixed` aux dimensions `rect`, au-dessus de la page courante (`z-index`), qui ne reçoit ni clic ni focus. */
export function overlay(attribute: string, rect: DOMRect, zIndex: number): HTMLElement {
  const element = document.createElement('div');
  element.setAttribute(attribute, '');
  element.setAttribute('aria-hidden', 'true');
  write(element, { position: 'fixed', margin: '0', 'pointer-events': 'none', 'z-index': `${zIndex}`, top: `${rect.top}px`, left: `${rect.left}px`, width: `${rect.width}px`, height: `${rect.height}px` });
  return element;
}

function write(element: HTMLElement | SVGElement, styles: Readonly<Record<string, string>>): void {
  for (const [name, value] of Object.entries(styles)) element.style.setProperty(name, value);
}

/** Décalage d'un `translate` calculé (`none`, px ou %) : les mesures le comprennent, la copie le reçoit de son animation. */
function shift(translate: string | undefined, box: DOMRect): [number, number] {
  const [x = '', y = ''] = (translate ?? '').split(' ');
  const length = (value: string, size: number) => (parseFloat(value) || 0) * (value.endsWith('%') ? size / 100 : 1);
  return [length(x, box.width), length(y, box.height)];
}

/**
 * Un `transform` sur la page (ou sur `<main>`) change le repère de ses `fixed` : ils y sont pris le temps du mouvement, à la place qu'ils auront à l'écran.
 * Les styles passent par `set`. Rend l'arrêt du suivi du défilement, que le routeur peut remettre pendant le mouvement.
 * shortcut: un `fixed` ajouté pendant le mouvement n'est pas pris (sa place ne se mesure pas sur une page déplacée) ; à reprendre si une page en monte un après coup.
 */
export function pinFixed(pages: readonly HTMLElement[], set: (element: HTMLElement, name: string, value: string) => void): () => void {
  const fixed = pages.flatMap((page) => [...page.querySelectorAll<HTMLElement>('*')]).filter((element) => getComputedStyle(element).position === 'fixed');
  const places = fixed.map((element) => [element, element.getBoundingClientRect()] as const);
  const tops: [HTMLElement, number][] = [];
  for (const [element, place] of places) {
    for (const [name, value] of Object.entries({ position: 'absolute', right: 'auto', bottom: 'auto', left: '0px', top: '0px', margin: '0', 'box-sizing': 'border-box', width: `${place.width}px`, height: `${place.height}px` })) set(element, name, value);
    const now = element.getBoundingClientRect();
    set(element, 'left', `${place.left - now.left}px`);
    set(element, 'top', `${place.top - now.top}px`);
    tops.push([element, place.top - now.top]);
  }
  const view = pages[0]?.ownerDocument.defaultView;
  if (!view || !tops.length) return () => {};
  const from = view.scrollY;
  const follow = () => { for (const [element, top] of tops) element.style.top = `${top + view.scrollY - from}px`; };
  view.addEventListener('scroll', follow, { passive: true });
  return () => view.removeEventListener('scroll', follow);
}

/** Photographie les pages affichées ; `area` : leur zone. Lit les pages vivantes, n'écrit que sur les clones détachés. */
export function photograph(pages: readonly Element[], area: DOMRect): Photo {
  const top = Math.max(0, area.top);
  const rect = new DOMRect(area.left, top, area.width, Math.max(0, innerHeight - top));
  const scrolls: [Element, number, number][] = [];
  const pinned: [HTMLElement, number, number][] = [];
  const clones = pages.map((page) => {
    const clone = page.cloneNode(true) as HTMLElement;
    const large = page.getElementsByTagName('*').length > PHOTO_WHOLE_MAX;
    const sources: Element[] = [];
    const targets: HTMLElement[] = [];
    // Dans l'ordre du document ; d'une grande page, ce qui commence sous l'écran n'est ni lu ni gardé : le reste, au-dessus, ne bouge pas.
    const pair = (source: Element, target: HTMLElement) => {
      sources.push(source);
      targets.push(target);
      const copies = [...target.children] as HTMLElement[];
      [...source.children].forEach((child, index) => {
        if (large && child.getBoundingClientRect().top >= innerHeight) copies[index].remove();
        else pair(child, copies[index]);
      });
    };
    pair(page, clone);
    const moving = new Set(page.getAnimations?.({ subtree: true }).map((animation) => (animation.effect as KeyframeEffect | null)?.target));
    const box = page.getBoundingClientRect();
    const style = getComputedStyle(page);
    const [dx, dy] = shift(style.translate, box);
    // Un composant routé sans sélecteur est `inline` : sa boîte ne tiendrait pas.
    const layout = Object.fromEntries(LAYOUT.map((name) => [name, style.getPropertyValue(name)]).filter(([, value]) => value));
    if (layout['display'] === 'inline') layout['display'] = 'block';

    // Ni document relu ni script relancé par la copie.
    for (const frame of targets) if (frame instanceof HTMLIFrameElement) for (const name of ['src', 'srcdoc']) frame.removeAttribute(name);

    sources.forEach((source, index) => {
      const target = targets[index];
      // Sans `id` ni `name` (doublons, gestionnaires de mots de passe ; un radio copié décocherait celui de la page).
      target.removeAttribute('id');
      target.removeAttribute('name');
      if (source.scrollTop || source.scrollLeft) scrolls.push([target, source.scrollLeft, source.scrollTop]);
      if (source instanceof HTMLInputElement && source.type !== 'file') {
        const input = target as HTMLInputElement;
        // Un mot de passe n'est ni copié ni retenu : ses puces seulement.
        input.value = source.type === 'password' ? '•'.repeat(source.value.length) : source.value;
        if (source.type === 'password') input.removeAttribute('value');
        input.checked = source.checked;
        input.indeterminate = source.indeterminate;
      } else if (source instanceof HTMLTextAreaElement) (target as HTMLTextAreaElement).value = source.value;
      else if (source instanceof HTMLOptionElement) (target as HTMLOptionElement).selected = source.selected;
      else if (source instanceof HTMLCanvasElement && source.width && source.height) (target as HTMLCanvasElement).getContext('2d')?.drawImage(source, 0, 0);
      else if (source instanceof HTMLMediaElement) {
        target.removeAttribute('autoplay');
        (target as HTMLMediaElement).pause();
      }
      if (!index) return;
      const shown = getComputedStyle(source);
      if (moving.has(source)) for (const name of STATE) write(target, { [name]: shown.getPropertyValue(name) });
      if (shown.position !== 'fixed' && shown.position !== 'sticky') return;
      const place = source.getBoundingClientRect();
      pinned.push([target, place.left - dx - rect.left, place.top - dy - rect.top]);
      // `fixed` viserait l'écran et `sticky` le défilement du document : la copie les garde où ils étaient dans la page.
      write(target, shown.position === 'sticky' ? { position: 'relative' } : { position: 'absolute', right: 'auto', bottom: 'auto', margin: '0', 'box-sizing': 'border-box', width: `${place.width}px`, height: `${place.height}px`, 'min-width': '0', 'min-height': '0', 'max-width': 'none', 'max-height': 'none', translate: 'none', scale: 'none', rotate: 'none', transform: 'none' });
    });

    // Boîte mesurée : une hauteur donnée par le parent et une page centrée (`max-width`) restent les mêmes.
    write(clone, { ...layout, position: 'absolute', left: `${box.left - dx - rect.left}px`, top: `${box.top - dy - rect.top}px`, width: `${box.width}px`, height: `${box.height}px`, margin: '0', 'box-sizing': 'border-box', 'min-width': '0', 'min-height': '0', 'max-width': 'none', 'max-height': 'none', translate: 'none' });
    return clone;
  });
  return { rect, pages: clones, scrolls, pinned, sheets: [...document.head.querySelectorAll('style, link[rel="stylesheet"]')] };
}

/** Pose la photo dans `host`. `inner` porte la page : c'est lui qu'on anime. Une photo se remontre, mais à un seul endroit à la fois. */
export function showPhoto(host: HTMLElement, photo: Photo, zIndex: number): { readonly copy: HTMLElement; readonly inner: HTMLElement } {
  const copy = overlay(COPY, photo.rect, zIndex);
  copy.setAttribute('inert', '');
  copy.style.setProperty('overflow', 'clip');
  const inner = document.createElement('div');
  write(inner, { position: 'relative', 'block-size': '100%', background: PAGE_FILL });
  inner.append(...photo.pages);
  // Retirées avec la copie ; déjà prêtées à une autre copie, elles sont doublées.
  const sheets = photo.sheets.filter((sheet) => sheet.parentNode !== document.head).map((sheet) => (sheet.isConnected ? sheet.cloneNode(true) : sheet));
  copy.append(inner, ...sheets);
  host.append(copy);

  for (const [element, left, top] of photo.scrolls) {
    element.scrollLeft = left;
    element.scrollTop = top;
  }
  // Un par un, dans l'ordre du document : un élément recalé déplace ceux qu'il contient.
  for (const [element, x, y] of photo.pinned) {
    write(element, { left: '0px', top: '0px' });
    const [now, origin] = [element.getBoundingClientRect(), inner.getBoundingClientRect()];
    write(element, { left: `${x - (now.left - origin.left)}px`, top: `${y - (now.top - origin.top)}px` });
  }
  return { copy, inner };
}

/** Photo immobile de ce qui précède les pages, de `area` jusqu'à `bottom` : un voile, pas une page de plus ; ses animations, reparties avec le clone, sont annulées. */
export function showStill(host: HTMLElement, elements: readonly Element[], area: DOMRect, bottom: number, zIndex: number): HTMLElement {
  const photo = photograph(elements, area);
  const { copy } = showPhoto(host, photo, zIndex);
  copy.removeAttribute(COPY);
  copy.setAttribute(VEIL, '');
  copy.style.setProperty('height', `${bottom - photo.rect.top}px`);
  for (const animation of copy.getAnimations?.({ subtree: true }) ?? []) animation.cancel();
  return copy;
}
