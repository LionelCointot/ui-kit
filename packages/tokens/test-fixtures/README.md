# Thèmes figés d'exemple

Thèmes d'applications consommatrices, recopiés tels quels le 2026-12-08 puis renommés en noms neutres (le kit ne nomme aucune application) (tâche T0 de `docs/specs/2026-12-effets-et-decor.md`). Ne pas les mettre à jour : elles servent à prouver que le kit ne change rien pour un thème qui ne règle pas de matière (CA-1, O4).

| Fichier | Origine | Commit source |
|---|---|---|
| `exemple-clair.tokens.json` | thème d'une application, extends `default`, sélecteur `[data-theme="exemple-clair"]` | — |
| `exemple-sombre.tokens.json` | idem (extends `dark`, `[data-theme="exemple-sombre"]`) | idem |
| `exemple-global.tokens.json` | thème appliqué sans attribut (extends `default`, sélecteur `html:not([data-theme]), html[data-theme]`) | — |

Seuls les `.tokens.json` sont copiés ; le CSS est recompilé à chaque passage par `lc-tokens build` (`tools/qa/effets-decor/lib.mjs`).

`snapshots/` : instantanés « avant » pris avec le kit à `4362f6f` (code du kit inchangé depuis) par `node tools/qa/effets-decor/snapshot-avant.mjs` (`variables.json` : valeurs calculées des `--lc-*` sur `<html>` ; `page.json` : `backdrop-filter`, `-webkit-backdrop-filter`, `background-image`, `background-color` de la page de test). Ne pas les régénérer après le début du développement des effets.

## Thème de démonstration « Verre » (T6)

Pas une copie : thème écrit pour la spec (§ 5.4), témoin des tests et référence pour les applications. `verre-clair.tokens.json` (`--extends default`) et `verre-sombre.tokens.json` (`--extends dark`) ; `npx lc-tokens check --theme <fichier> [--extends dark]` passe. La zone de contenu transparente (`shell.content-background: transparent`) n'est pas un jeton de thème : elle se pose en variable de composant dans la feuille de l'application. Il dessine les cases et radios à plat (`relief.control-edge`), avec une pastille en fondu (`checkbox.enter-scale` à 1).

## Thème de démonstration « Relief »

`relief-clair.tokens.json` (`--extends default`) et `relief-sombre.tokens.json` (`--extends dark`), spec `docs/specs/2026-12-theme-relief-surfaces.md` : des jetons seulement, aucune règle CSS ; `npx lc-tokens check --theme <fichier> [--extends dark]` passe. Choix retenu : étiquettes un peu creusées, segment choisi rempli. Variantes, par jetons seuls :

- étiquettes à plat : retirer `badge.shadow` ; sorties : lui donner des ombres externes (clair : `2px 2px 5px rgba(92, 84, 68, 0.3), -2px -2px 4px rgba(255, 255, 255, 0.85)`) ;
- surfaces pleines (boutons, cartes de chiffres clés, segment choisi) à plat : retirer `relief.solid-*` et `kpi-card.solid-shadow` ; elles reprennent `relief.raised` et `relief.pressed` ;
- segment choisi pâle : retirer `segmented-control.pill-bg` et `pill-fg`, et régler `segmented-control.selected-outline` (couleur `border-strong`).
- case, radio, curseur et interrupteur sans trait autour du creux : `relief.control-edge` à `rgba(0, 0, 0, 0)` (sous 3:1, spec § 5) ;
- champs du thème sombre aussi creusés que le reste : retirer `input.shadow` et `input.background`, et remettre `message-composer.shadow` à la valeur de `relief.pressed` sans `message-composer.background` ;
- champs avec un trait : régler `relief.pressed-edge` à la valeur de `color.border-strong` (l'exemple le laisse transparent, sous 3:1, spec § 5) ;
- liste déroulante sortie : régler `select.shadow` à la valeur de `relief.raised`.

Les deux fichiers règlent aussi le cadre flottant (`shell.gap`, `shell.plate-shadow`…) et un en-tête sans plaque (`shell.header-fade`, spec § 18) : les boutons flottent sur le fond de la page. Un thème qui hérite d'un en-tête coloré doit redéclarer ces couleurs, pas seulement les retirer.

En-tête coloré, à la place : retirer `shell.header-fade` et régler `shell.header-color`, `-background`… (exemple : `tools/qa/coloured-header.mjs`). Sous `shell.header-color`, le relief de la page ferait un halo : les champs et les boutons de l'en-tête sont à plat tant que `shell.header-relief-raised`, `-face` et `-pressed` ne sont pas réglés. Leurs couleurs sont calculées d'avance à partir du fond de l'en-tête (le kit n'accepte que l'hexadécimal et `rgb()`) : une autre couleur d'en-tête demande d'autres valeurs. Cadre collé aux bords : retirer `shell.gap`.

## Appui des deux thèmes

Relief s'enfonce sans rétrécir (`press.*`, `button.press-scale` à 1) ; Verre s'éclaire (`press.*`, `material.press.glow`) et garde le rétrécissement du kit. Aucun des deux ne règle un rebond. Valeurs : spec `docs/specs/2026-12-theme-relief-surfaces.md`, § 14.
