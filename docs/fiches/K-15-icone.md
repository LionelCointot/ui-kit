# K-15 · Icône        Classe : D    Statut : en vigueur

**Rôle** : illustrer une action ou un état, jamais seule porteuse du sens.

**Composant du kit** : `lc-icon` (`name` requis, `size`, `label`) ; un seul jeu, Lucide, registre `icon/default-icons.ts` ; une icône absente s'ajoute au registre du kit (`tools/generate-icons.mjs`), jamais dans l'application.

**Une seule façon**
- Tailles (D735 q25) : **16 px** dans une ligne = `--lc-sys-icon-size-sm` (aussi l'icône d'un bouton `small`, `button.component.css:224`) ; **24 px** dans un bouton = `--lc-sys-icon-size-lg`, alors que le code donne aujourd'hui 20 px (`--lc-sys-icon-size-md`) au bouton moyen (`button.component.css:12`) : écart de code connu ; **40 px** dans un état vide : valeur écrite en dur dans le code (`empty-state.component.css:13`), aucun jeton : **jeton à ajouter au thème** (liste unique dans `regles-hors-fiche.md`). Le jeton `--lc-sys-icon-size-md` (20 px) n'a pas d'emploi dans les décisions : à trancher.
- Une action = une icône (tableau « Actions et icônes » du DESIGN.md) ; jamais deux icônes pour une même action.
- Icône décorative à côté d'un texte : sans `label` (déjà `aria-hidden`). Icône seule : nom accessible porté par le bouton.
- Trait selon la graisse du texte voisin : 1,5 / 1,75 / 2 (n° 9).
- Contraste 3:1 au moins (COU-09).

**Selon l'endroit**

| Endroit | Représentation |
|---|---|
| Tête de page | 24 px ; quelle action et avec quel mot : C-02 (forme du bouton : K-01) |
| Ligne de tableau | 16 px, seule, avec info-bulle |
| Carte de liste, téléphone | 16 à 24 px (à confirmer) |
| Dialogue, formulaire | 16 px dans les messages ; 40 px dans un état vide |

**États** : `currentColor` ; la coche de copie revient à l'icône après la durée de K-01 (ECR-57).

**Mouvement**
- `name` qui change : l'ancien dessin se réduit en fondu, le nouveau arrive (jeton `icon.swap-scale`) ; rien au premier affichage. Mouvement réduit : le fondu seul.
- Même icône orientée autrement (flèche de tri, chevron) : elle tourne, `data-lc-turn` et `--_turn`, jamais remplacée (n° 42).
- État dit par une icône : elle change d'un coup, d'office dans `lc-badge[status]`, ailleurs avec `data-lc-still`.

**Interdit** : SVG hors registre ; même icône pour deux actions sans texte ; icône seule sans nom accessible.

**Source** : choix n° 9 de l'utilisateur (2026-12-20) ; D735 q25 ; FRM-21. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : sans objet.

## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **FRM-21** : Un seul jeu d'icônes par produit (Lucide) ; une icône absente s'ajoute au registre du kit.
- **FRM-23** : Une icône dont la forme est lourde d'un côté se centre sur son centre de gravité visuel, pas sur sa boîte : le triangle « lecture » se décale un peu à droite.
- **COU-09** : Icônes et bordures de champ : contraste d'au moins 3:1 ; un champ garde sa bordure, car sans bord il ressemble à du texte.
- **n° 9** (règles d'origine : FRM-22) : Épaisseur du trait des icônes : Trait suivant la graisse du texte (1,5 / 1,75 / 2)

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**
