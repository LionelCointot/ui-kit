# K-17 · Étiquette, marque et avatar        Classe : D    Statut : en vigueur

**Rôle** : classer un objet (catégorie) ou identifier une personne.

**Composants du kit** : `lc-badge` **sans** `status` (`themeColor` `neutral`, `fillMode` `flat`, `size`) pour une étiquette de catégorie ; `lc-avatar` (`name`, `src`, `size`, `colorSeed`, `label`).

**Une seule façon**
- Étiquette de catégorie (« Archivé », « Brouillon ») : **grise** (`neutral`), sans bleu (`primary`) ni couleur d'accent (D735 q21). Ce n'est pas un état : K-02.
- Marques « exemple », « proposé », « simulé » : un seul composant d'assemblage de l'application, texte discret (D735 q21).
- Avatar : photo, sinon deux initiales, sinon icône ; couleur tirée du nom ; jamais un carré cassé (ECR-68 à ECR-70).

**Selon l'endroit**

| Endroit | Représentation |
|---|---|
| Tête de page | étiquette sous le titre si elle classe l'objet (à confirmer) |
| Ligne de tableau | étiquette grise (`neutral`) dans la cellule ; avatar 24 px (à confirmer) |
| Carte de liste, téléphone | idem (à confirmer) |
| Dialogue, formulaire | avatar dans la ligne de personne (à confirmer) |

Rayon d'une étiquette de catégorie : à confirmer (D736 q5 ne vise que la pastille d'état).

**États** : étiquette sans survol ; avatar : chargement d'image puis initiales.

**Interdit** : étiquette bleue (`primary`) ou verte ; étiquette de catégorie en pastille d'état.

**Source** : choix n° 61 de l'utilisateur (2026-12-20) ; D735 q21 ; ECR-68 à ECR-71. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : un mot.

## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **ECR-68** : Un avatar montre la photo, sinon les initiales, sinon une icône générique : jamais un carré cassé.
- **ECR-69** : La couleur d'un avatar vient du nom ou de l'identifiant : même personne, même couleur partout et à chaque session.
- **ECR-70** : Un avatar porte deux initiales ; une seule seulement en très petite taille.
- **ECR-71** : Un groupe d'avatars se superpose, plafonné à trois visages puis « +5 ».
- **n° 61** (règles d'origine : ECR-72) : Présence en ligne sur un avatar : Un anneau vert (jeton `success` du thème, mais D581 et D736 q12 écartent le vert pour un état : à confirmer pour une présence) autour de l'avatar en ligne ; 24, 32, 40 px

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**
