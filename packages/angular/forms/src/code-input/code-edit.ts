/** Reçoit un signe, rend le signe à garder, ou rien s'il est refusé. */
export type LcCodeCharMap = (char: string) => string | null | undefined;

export interface LcCodeSelection {
  readonly start: number;
  readonly end: number;
}

/** shortcut: un signe = une unité UTF-16, à revoir si un code admet des signes hors du plan de base. */
export const mapCode = (text: string, mapChar: LcCodeCharMap): string =>
  Array.from(text, (char) => mapChar(char)?.charAt(0) ?? '').join('');

/**
 * Règle de saisie (docs/specs/2026-12-champ-de-code.md, §3.3). `previous` : signes affichés avant la saisie, et `selection` :
 * la dernière sélection connue ; `raw` et `caret` : texte et curseur du champ après. Au-delà de `length`, un code entier
 * inséré remplace tout ; sinon les signes en trop sont retirés juste après le curseur, puis à la fin.
 */
export function editCode(
  previous: string,
  raw: string,
  caret: number,
  length: number,
  mapChar: LcCodeCharMap,
  selection: LcCodeSelection | null,
): LcCodeSelection & { readonly value: string } {
  const signs = mapCode(raw, mapChar);
  const before = mapCode(raw.slice(0, caret), mapChar).length;

  // L'insertion va de `start` au curseur ; ce qui suit le curseur vient forcément de l'ancienne valeur.
  const limit = Math.max(0, Math.min(before, selection?.start ?? before, previous.length - (signs.length - before)));
  let start = 0;
  while (start < limit && previous[start] === signs[start]) start++;
  const inserted = signs.slice(start, before);

  // Rien que des signes refusés : la saisie n'a pas eu lieu. Une suppression compte, même si le texte garde des refusés
  // (composition) : il reste alors moins de signes que les anciens hors sélection.
  const kept = previous.length - (selection ? selection.end - selection.start : 0);
  if (!inserted && signs.length < raw.length && signs.length >= kept) {
    return { value: previous, ...(selection ?? { start: before, end: before }) };
  }
  if (signs.length > length && inserted.length >= length) {
    return { value: inserted.slice(0, length), start: length, end: length };
  }
  const excess = Math.max(0, signs.length - length);
  const value = signs.slice(0, before) + signs.slice(before + excess);
  const end = Math.min(before, length);
  return { value: value.slice(0, length), start: end, end };
}
