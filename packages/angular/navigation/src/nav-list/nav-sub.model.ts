/** Sous-rubrique du menu. Récursive : la profondeur est celle que l'application donne. */
export interface LcNavSubItem {
  readonly label: string;
  /** Nom d'icône, comme l'entrée `icon` de `lcNavItem`. */
  readonly icon?: string;
  /** Adresse, résolue depuis la racine : chaîne ou tableau de segments. */
  readonly routerLink?: string | readonly unknown[];
  /** Action au clic, pour une sous-rubrique sans adresse. */
  readonly action?: () => void;
  readonly children?: readonly LcNavSubItem[];
  /** Donnée propre à l'application (phrase, compteur…), lue seulement par son gabarit. */
  readonly data?: unknown;
}

/** Contexte du gabarit d'une ligne. */
export interface LcNavSubItemContext {
  readonly $implicit: LcNavSubItem;
  /** La ligne est la page en cours, ou l'un de ses ancêtres. */
  readonly active: boolean;
  /** Au moins une ligne du même niveau ou panneau a une icône : le gabarit réserve la place de l'icône sur les lignes qui n'en ont pas, pour aligner les libellés. */
  readonly icons: boolean;
}
