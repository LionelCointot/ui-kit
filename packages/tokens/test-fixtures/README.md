# Copies figées de thèmes consommateurs

Sources lues en lecture seule, recopiées telles quelles le 2026-12-08 (tâche T0 de `docs/specs/2026-12-effets-et-decor.md`). Ne pas les mettre à jour : elles servent à prouver que le kit ne change rien pour un thème qui ne règle pas de matière (CA-1, O4).

| Fichier | Origine | Commit source |
|---|---|---|
| `harmonie-clair.tokens.json` | `copro-ticket/frontend/src/theme/` (extends `default`, sélecteur `[data-theme="harmonie-clair"]`) | `76cc3342e35c18e63c5492b475078a02aee45263` |
| `harmonie-sombre.tokens.json` | idem (extends `dark`, `[data-theme="harmonie-sombre"]`) | idem |
| `syndeo.tokens.json` | `syndeo/maquette/src/theme/` (extends `default`, sélecteur `html:not([data-theme]), html[data-theme]`) | `69f1346971159e539fe43582c1b7f4304a2ae480` |

Seuls les `.tokens.json` sont copiés ; le CSS est recompilé à chaque passage par `lc-tokens build` (`tools/qa/effets-decor/lib.mjs`).

`snapshots/` : instantanés « avant » pris avec le kit à `4362f6f` (code du kit inchangé depuis) par `node tools/qa/effets-decor/snapshot-avant.mjs` (`variables.json` : valeurs calculées des `--lc-*` sur `<html>` ; `page.json` : `backdrop-filter`, `-webkit-backdrop-filter`, `background-image`, `background-color` de la page de test). Ne pas les régénérer après le début du développement des effets.

## Thème de démonstration « Verre » (T6)

Pas une copie : thème écrit pour la spec (§ 5.4), témoin des tests et référence pour Syndeo. `verre-clair.tokens.json` (`--extends default`) et `verre-sombre.tokens.json` (`--extends dark`) ; `npx lc-tokens check --theme <fichier> [--extends dark]` passe. La zone de contenu transparente (`shell.content-background: transparent`) n'est pas un jeton de thème : elle se pose en variable de composant dans la feuille de l'application.
