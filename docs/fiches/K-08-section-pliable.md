# K-08 · Section pliable        Classe : D    Statut : en vigueur dans les choix ; **manque au kit** sous cette forme

**Rôle** : cacher un bloc qu'on n'a pas besoin de voir tout de suite.

**Composant du kit** : `lc-disclosure` (`expanded`, `headingLevel`, `disabled`, `lazy`, `bordered` ; `lcDisclosureGroup` `exclusive` : `layout/src/disclosure/disclosure.component.ts:104-109`). L'en-tête entier est le bouton.

**Une seule façon** (D736 q10, n° 98, n° 42) : section **encadrée**, flèche **à droite**, une seule flèche (`chevron-right`) qui tourne d'un quart de tour vers le bas, la même partout (choix n° 42 et 98, D736 q10).
- **Manque au kit** : cadre fin complet, flèche à droite, quart de tour. `lc-disclosure` a des filets haut et bas (`bordered`, `disclosure.component.css:6-8`) et une flèche à gauche qui fait un demi-tour (`disclosure.component.ts:55`). À faire en faisant évoluer `lc-disclosure`.
- Les cartes pliables (`lc-card collapsible`) et les sections nues prennent ce cadre.
- Groupe de lignes, arbre, groupe du menu : `chevron-right` qui tourne d'un quart de tour (n° 42).

**Selon l'endroit**

| Endroit | Représentation |
|---|---|
| Tête de page | pas de section pliable (à confirmer) |
| Page, grand écran et téléphone | section encadrée, en-tête de 44 px de haut (à confirmer) |
| Ligne de tableau | groupe de lignes : la même flèche à droite, un quart de tour (n° 42, 98 ; D736 q10) |
| Carte de liste, téléphone | carte repliable de `lc-table` `cards` (K-06) (comportement du code) |
| Dialogue, formulaire | « réglages avancés » pliés par défaut (à confirmer) |

**États** : replié · déplié · survol · focus · désactivé (raison lisible) · `lazy`.

**Interdit** : flèche qui change d'icône ; flèche à gauche ; plusieurs façons de plier.

**Source** : D736 q10 ; n° 42, 98. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : le nom du contenu (« Réglages avancés »).


## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **n° 42** (règles d'origine : DON-43) : Ouverture d'une branche : la flèche : La même flèche, un quart de tour partout
- **n° 98** : Flèche d'une section qui se déplie : Flèche à droite, qui bascule vers le bas

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**
