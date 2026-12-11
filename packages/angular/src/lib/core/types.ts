/** Vocabulaire commun à tous les composants (API à la Kendo, ADR-0002). */
export type LcThemeColor = 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'highlight' | 'neutral';
export type LcFillMode = 'solid' | 'outline' | 'flat';
export type LcSize = 'small' | 'medium' | 'large';
export type LcRounded = 'none' | 'small' | 'medium' | 'large' | 'full';
export type LcThemeChoice = 'auto' | 'light' | 'dark';
export type LcStatusKind = 'info' | 'success' | 'warning' | 'error';
/** Cran de la grille d'espacement (0, 4, 8, 16, 24, 32, 48, 64 px) ou rôle : `tight` 8, `default` 16, `section` 32. */
export type LcSpace = '0' | '1' | '2' | '4' | '6' | '8' | '12' | '16' | 'tight' | 'default' | 'section';
export type LcValueFormat = 'money' | 'percent' | 'number' | 'integer' | 'date' | 'month' | 'text' | ((value: unknown) => string);

export interface LcOption<T> {
  readonly value: T;
  readonly label: string;
  readonly icon?: string;
  readonly disabled?: boolean;
}

export interface LcDefaults {
  readonly size: LcSize;
  readonly fillMode: LcFillMode;
  readonly rounded: LcRounded;
  readonly themeColor: LcThemeColor;
}

/** Correspondance taille → suffixe des tokens (sm, md, lg). */
export const LC_SIZE_TOKEN: Readonly<Record<LcSize, 'sm' | 'md' | 'lg'>> = { small: 'sm', medium: 'md', large: 'lg' };
