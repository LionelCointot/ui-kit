# K-21 · Info-bulle (`lcTooltip`)        Classe : D    Statut : en vigueur ; la flèche manque au code ; jeton de couleur à ajouter au thème

**Rôle** : dire en une phrase ce qu'un élément fait ou pourquoi il est grisé, quand on le survole ou qu'on le focalise. Un indice, pas de la documentation.

**Composant du kit** : directive `lcTooltip` (`packages/angular/overlay/src/tooltip/tooltip.directive.ts`).

**Une seule façon**
- Délai, flèche, fermeture, largeur : les règles de la section « Règles portées » ci-dessous (n° 26, CTL-43, CTL-44, CTL-45).
- Sur un bouton icône : info-bulle du même texte que le nom accessible (verbe + objet), voir K-01 (« Noms accessibles » de DESIGN.md du kit).
- Raison d'un bouton grisé : dans l'info-bulle (n° 74) ; sur téléphone, où une info-bulle n'existe pas, la raison s'écrit près du bouton (proposé, à confirmer) : voir K-01.
- Au toucher il n'y a pas d'info-bulle (`tooltip.directive.ts:82-83`) : rien d'essentiel n'y est écrit seul.

**Aspect** : jeton de couche `--lc-sys-z-tooltip` (existe dans `sys/default.tokens.json` et `sys/dark.tokens.json`). Couleur de fond et de texte : le code lit `--lc-tooltip-background` et `--lc-tooltip-color`, avec repli sur `on-surface` et `surface` (`tooltip.directive.ts:25-26`) ; **aucun jeton de couleur d'info-bulle n'existe dans les thèmes clair et sombre (`sys/default.tokens.json`, `sys/dark.tokens.json`) : jeton à ajouter au thème** (liste unique : `regles-hors-fiche.md`, section « Jetons à ajouter au thème »).

**Selon l'endroit**

| Endroit | Représentation |
|---|---|
| Tête de page, grand écran | sans objet : l'action porte son mot sous l'icône (D737 E, K-01) ; « sans objet » (proposé, à confirmer) |
| Tête de page, téléphone | aucune (pas d'info-bulle au toucher) (proposé, à confirmer) |
| Ligne de tableau | icône seule avec info-bulle au survol (D737 E ; K-06) ; l'info-bulle et le nom accessible disent l'action et l'objet (« Retirer l'élément 12 », D738 q19) |
| Carte de liste, téléphone | aucune (pas d'info-bulle au toucher) (proposé, à confirmer) |
| Dialogue, feuille | (proposé, à confirmer) |
| Formulaire | (proposé, à confirmer) |

**États** : visible après le délai du n° 26 ; fermée par sortie du pointeur, perte du focus, Échap (CTL-44).

**Interdit** : une information indispensable dans une info-bulle seule (elle n'existe pas au toucher) (proposé, à confirmer) ; plus d'une phrase (proposé, à confirmer : CTL-45 ne dit que « 300 px au plus, une phrase »).

**Source** : n° 26, 74 ; CTL-43, CTL-44, CTL-45 ; DESIGN.md du kit « Noms accessibles ». Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : une phrase, le même texte que le nom accessible du bouton.


## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **CTL-43** : Une info-bulle est reliée à ce qu'elle explique par une flèche.
- **n° 26** (règles d'origine : CTL-42) : Info-bulle : le délai avant qu'elle apparaisse : Apparaît après 300 ms
- **CTL-44** : Une info-bulle se ferme partout : sortie du pointeur, Échap, perte du focus, appui ailleurs. Code : `tooltip.directive.ts:50-52,110` (sortie du pointeur, perte du focus, Échap) ; au toucher il n'y a pas d'info-bulle (`:82-83`), donc « appui ailleurs » est sans objet. Placée avec `lcTooltip` de cette fiche (K-01, K-10 et K-15 n'ont pas d'info-bulle propre).
- **CTL-45** : Une info-bulle fait 300 px de large au plus, une phrase : un indice, pas de la documentation. Code : largeur maximale 256 px (`tooltip.directive.ts:22`, 4 × `space-16`), dans la limite.

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**
