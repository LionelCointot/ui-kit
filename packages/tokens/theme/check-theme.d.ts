import type { LcThemeBase, LcThemeIssue } from './index';

/**
 * Contrôle de contraste complet d'un thème déjà validé : paires de base (`contrast-insufficient`), puis teintes transparentes composées
 * sur le fond et sur chaque arrêt du décor (`contrast-translucent`). Chargé à la demande par `LcThemeService.registerThemes`.
 * Liste vide : le thème est lisible. `path` est le jeton de texte ou de contour de la paire ; `message` nomme la paire, l'échantillon, le ratio et le seuil.
 */
export declare function themeContrastIssues(definition: { readonly extends: LcThemeBase; readonly overrides: Readonly<Record<string, string>> }): LcThemeIssue[];
