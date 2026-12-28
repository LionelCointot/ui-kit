/** Précautions communes aux surfaces bâties sur un `<dialog>` modal (`lc-sheet`, visionneuse d'images) : page bloquée et conteneur des surcouches. Interne. */

/** Feuilles affichées : tant qu'il y en a une, le document ne défile plus au geste (`overflow: hidden` sur la racine, dans `sheet.component.css`) ; `scrollTo` reste possible, la position est conservée. */
let shownSheets = 0;
const GUTTER = '--lc-sheet-lock-gutter';
export const lockPage = (on: boolean): void => {
  const root = document.documentElement;
  shownSheets += on ? 1 : -1;
  // Barre mesurée avant `overflow: hidden` : sa largeur est reportée en marge pour que la page ne saute pas.
  if (on && shownSheets === 1) root.style.setProperty(GUTTER, `${window.innerWidth - root.clientWidth}px`);
  root.toggleAttribute('data-lc-sheet-lock', shownSheets > 0);
  if (shownSheets <= 0) root.style.removeProperty(GUTTER);
};

/**
 * `<dialog>` modaux ouverts (feuilles, visionneuse), la dernière en tête. Un `<dialog>` modal rend inerte tout ce qui n'est pas en lui : les panneaux CDK (liste d'un combobox, menu),
 * posés dans le conteneur du `body`, s'afficheraient sans répondre à la souris. Le conteneur d'overlay se range donc dans la feuille ouverte, et revient au `body` à la fermeture.
 */
const modalDialogs: HTMLDialogElement[] = [];
export const placeOverlayContainer = (container: HTMLElement, dialog: HTMLDialogElement, shown: boolean): void => {
  const at = modalDialogs.indexOf(dialog);
  if (shown && at < 0) modalDialogs.push(dialog);
  else if (!shown && at >= 0) modalDialogs.splice(at, 1);
  const host = modalDialogs.at(-1) ?? document.body;
  // Feuille ouverte depuis un dialogue CDK : elle est déjà dans le conteneur, qui ne peut pas entrer en elle.
  if (container.parentElement !== host && !container.contains(host)) host.append(container);
};
