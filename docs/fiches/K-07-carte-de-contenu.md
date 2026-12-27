# K-07 · Carte de contenu        Classe : D    Statut : en vigueur dans les choix ; le code du kit est en retard

**Rôle** : regrouper des informations qui vont ensemble.

**Composants du kit** : `lc-card` (`elevation` 0 | 1 | 2, `padding`, `collapsible`, `expanded` : `layout/src/card/card.component.ts:48-51`), `lc-card-header` (`title`, `subtitle`, `headingLevel`, `[lcCardActions]`), `a[lcCardLink]`, `lc-card-stack`, `lc-choice-card` (`title`, `description`, `icon`, `layout`).

**Surface** : la carte dit son fond à son contenu (`--lc-surface-background`, survol compris) ; ce qui s'y colle au défilement le prend, sans rectangle d'une autre couleur.

**Une seule façon** (n° 2, 15, 17, 21, 86, 87 ; D735 q13)
- Cadre fin, **sans ombre** (`elevation="0"`), de la **couleur du fond de page**, coins : jeton de rayon du thème `radius-lg`, valeur choisie par le projet (exemple d'application : choix n° 86, 12 px, décision de l'utilisateur consignée dans le projet Syndeo), marge intérieure 24 px (`space-6`, jamais 16).
- **Titre de carte : 24 px**.
- **Titre de section** (titre d'un groupe de contenu, pas d'une carte) : 14 px, rôle Label du DESIGN.md du kit (D736 q2 ; ce n'est pas un jeton : `--lc-sys-font-size-sm` et `--lc-sys-font-weight-medium` existent, **jeton de rôle de texte à ajouter au thème**, liste unique dans `regles-hors-fiche.md`) ; **32 px au-dessus** du titre et **16 px en dessous** (`space-section`, `space-default` ; n° 13).
- Écart entre **cartes de contenu** : 48 px sur grand écran (n° 14). L'écart d'une grille de tuiles est fixé par l'application (exemple d'application : D590, décision consignée dans le projet Syndeo). L'ombre reste aux couches.
- Carte entière cliquable (`lcCardLink`) : monte de 4 px au survol, en 450 ms (n° 11) ; aucun autre élément cliquable dedans. Le n° 10 (surface teintée de 8 % au survol) ne s'applique pas aux cartes ni aux tuiles : il est remplacé par la recommandation que l'utilisateur a acceptée (« on prendra tes recommandations », 2026-12-20 ; D590, point 4 des « Croisements » du `DESIGN.md` du projet Syndeo).
- Carte de choix : même cadre que les cartes (D735 q22). Le n° 3 dit « un fond d'un cran plus foncé, pas de cadre » pour un bloc de saisie ; l'aspect d'une carte de choix choisie n'est écrit nulle part (à confirmer, sur rendus A et B).
- Pliable : K-08. Chiffre : K-11. Un bloc qui a un sens métier est un assemblage de l'application (D599).

**Selon l'endroit**

| Endroit | Représentation |
|---|---|
| Tête de page, grand écran et téléphone | pas de carte autour de la tête (à confirmer) |
| Ligne de tableau | une ligne n'est pas une carte (à confirmer) |
| Carte de liste, téléphone | une carte par ligne (K-06), même cadre |
| Dialogue, feuille | pas de carte dans un dialogue (à confirmer) |
| Formulaire | une carte par groupe de champs ; écart entre cartes sur téléphone : 24 px, `space-6` (D738 q40 ; le n° 14 ne vise que le grand écran ; le code met encore 16 px, `card-stack.component.css:4`) |

**États** : survol (carte lien) : voir « Une seule façon » (n° 11) ; focus : anneau de 2 px ; chargement : squelette ; vide : K-13.

**Interdit** : carte blanche avec ombre ; carte dans une carte (FRM-19, règle d'origine : aplatir l'intérieure, grouper par des séparateurs) ; `padding="4"` ; titre de 16, 18 ou 25 px.

**Source** : n° 2, 3, 10 (non retenu), 11, 14, 15, 17, 21, 86, 87 ; D735 q13, q22 ; D599. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : nom de ce que la carte contient.


## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **ESP-02** : Dans un conteneur, le contenu n'est jamais plus près du bord que de son voisin : marge intérieure de 24 px quand les écarts internes sont de 16 px au plus.
- **FRM-09** : Une seule source de lumière, d'en haut : décalage vertical positif, horizontal nul, pour toutes les ombres.
- **FRM-10** : L'élévation est une échelle de jetons d'au moins deux niveaux ; aucun composant n'a une ombre à lui.
- **FRM-14** : Image bord à bord dans une carte arrondie : la carte la découpe (overflow caché) ; image en retrait : rayon de la carte moins la marge.
- **n° 2** (règles d'origine : FRM-06 ; FRM-05 et FRM-17 remplacées par le choix n° 2 (cadre fin sur les cartes)) : Finition des cartes : filet et ombre au repos : Cadre fin, pas d'ombre ; l'ombre reste au menu
- **n° 11** : Survol d'une carte à lien (kit) : mouvement et durée écrits dans « Une seule façon » ; ombre et teinte d'un coup
- **n° 13** (règles d'origine : ESP-09) : Espace autour d'un titre de section : 32 px au-dessus, 16 px en dessous
- **n° 14** (règles d'origine : ESP-14) : Espace entre les cartes et dans une carte : 48 px entre les cartes, 24 px dans la carte
- **n° 15** (règles d'origine : ESP-01) : Marge intérieure des cartes : 24 px partout
- **n° 17** (règles d'origine : TYP-04) : Taille du titre d'une carte : Titre de 24 px sur texte de 16 px ; tranché à 24 px (D735 q13)
- **n° 21** (règles d'origine : COU-11) : Gris voisins : écart entre fond, carte et texte : Gris identiques (jetons de gris du thème) : carte de la couleur du fond, un seul gris de texte
- **n° 86** : Rayon d'une carte : 16 px ou 12 px : Coins de 12 px
- **n° 87** : Marge intérieure d'une carte : 24 px ou 16 px : 24 px de marge par défaut

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**
