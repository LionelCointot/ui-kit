# K-11 · Carte de chiffre        Classe : D    Statut : en vigueur

**Rôle** : montrer une valeur clé et, au besoin, mener à son détail.

**Composants du kit** : `lc-kpi-card` (`label`, `value`, `format`, `valueText`, `delta`, `hint`, `loading`, `stale`, `themeColor` neutre par défaut, `fillMode` `outline` | `solid`, `layout`, `visualFill` : `data/src/kpi-card/kpi-card.component.ts:75-98`) ; `a[lcKpiCardLink]` pour le lien vers le détail ; `lc-grid` pour la grille.

**Une seule façon**
- `lc-kpi-card` neutre, une seule taille de valeur ; chiffres **tabulaires** (D735 q20).
- Au plus une carte de chiffre pleine (`solid`) par page ; l'application choisit laquelle, les autres sont neutres : **généralisation de D582 (proposé, à confirmer)**. D738 q31 dit seulement que le tableau de bord de l'exemple d'application garde sa carte pleine et que D582 (décision consignée dans le projet Syndeo) ne vaut que pour les cartes de chiffres de la comptabilité. Exemple d'application : n° 59 (une tuile au fond plein : celle du tableau de bord ; la carte du solde est pleine sur une autre page).
- Grille unique : cases de 12 rem au moins, écart 16 px (D735 q20).
- Chiffre qui mène au détail : `lcKpiCardLink`.
- Un montant tient sur une ligne ; le signe ne passe jamais seul à la ligne (MOB-11).

**Selon l'endroit**

| Endroit | Représentation |
|---|---|
| Tête de page, grand écran | rangée de cartes en grille sous la tête (à confirmer) |
| Tête de page, téléphone | une colonne ; valeur réduite au besoin (à confirmer) |
| Ligne de tableau, carte de liste | sans objet (le montant d'une ligne est du texte tabulaire, K-06) |
| Dialogue, formulaire | total ou résultat dans un pied d'action (K-12) (à confirmer) |

**États** : chargement (squelette) · périmé (`stale`) · valeur vide « — » · survol de la carte lien.

**Interdit** : chiffres proportionnels ; plus d'une carte pleine par page (généralisation de D582, proposé, à confirmer) ; couleur de l'état sans mot ; une tuile d'icône colorée à côté de chaque chiffre : le chiffre est le héros (DON-28).

**Source** : D582 et D735 q20 (carte de chiffre pleine, exemple d'application) ; exemple d'application : n° 59 ; MOB-11, MOB-12 ; DON-28. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : libellé court ; format français (`1 159,92 €`).

## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **ESP-25** : À chaque point de rupture la grille se reconfigure (12, 6, 4, 1 colonnes) ; elle ne disparaît pas.
- **ESP-26** : La gouttière est un choix : 8 px serré et technique, 24 px équilibré, 32 ou 48 px aéré (la vidéo dit 40 px, ramené à l'échelle) ; 16 px par défaut.
- **MOB-11** : Un montant tient sur une ligne ; sur téléphone, les grands chiffres sont réduits pour que le signe ne passe jamais seul à la ligne (insécable entre signe et chiffres).
- **DON-28** : Pas une tuile d'icône colorée par chiffre (bleu `primary`, vert, violet, orange `warning`) : le chiffre est le héros. Cohérent avec n° 23, n° 59 et D581 (pas de vert ni de violet).

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**
