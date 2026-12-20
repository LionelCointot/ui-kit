# C-01 · Mise en page : largeurs, marges, espacements, grilles, seuil du téléphone

**Rôle** : donner à toutes les pages la même respiration, pour que l'œil sache où il est. Une seule valeur par usage, prise dans l'échelle de jetons (0, 4, 8, 16, 24, 32, 48, 64 px), jamais tapée à la main (SYS-02).

**Aspect des composants** : fiches du kit `K-07` (carte de contenu), `K-12` (tête de page), `K-16` (libellé et valeur), `K-18` (coque). Cette fiche ne dit que les distances et les largeurs entre eux.

## Selon l'endroit

| Endroit | Règle |
|---|---|
| Page, grand écran (768 px et plus) | Marges de 48 px tout autour (n° 12). Contenu : 1 280 px au plus ; un formulaire seul : 40 rem (environ 640 px) (D736, question 3). Page de lecture à 48, 58 ou 60 rem : passe à 1 280 px. |
| Page, téléphone (sous 768 px) | Marges 16 / 16 / 32 (haut et côtés / bas). Rien ne défile à l'horizontale à 360 px. |
| Entre blocs | 32 px au-dessus d'un titre de section, 16 px en dessous (n° 13). 48 px entre deux cartes, 24 px de marge dans une carte (n° 14, 15, 87). |
| Formulaire | Libellé à 8 px de son champ, 24 px entre deux champs (n° 16). Une colonne (ECR-34). |
| Rangée de boutons | `space-tight` (8 px) entre deux boutons. |
| Tuiles de navigation | 16 px entre tuiles (D590). |
| Chiffres clés | Une seule grille, cases de 12 rem au moins, 16 px d'écart (D735, question 20). |
| Dialogue, feuille | Fenêtre petite par défaut (D735, question 24). Marge intérieure : fiche `K-04`. |

## Les règles
- **Seuil du téléphone : 768 px**, un seul, celui du kit (n° 94, D591). De 768 à 1 023 px : barre d'icônes du menu toujours visible, pas de tiroir (n° 63). Vérifier à 360, 768, 1 024 et 1 280 px.
- **Un seul pied collant par écran** : celui de l'action principale du téléphone (D735, question 25).
- **Titres** : page 24 px (n° 18) ; titre de carte 24 px aussi (n° 17, D735 question 13) ; titre de section : le petit titre de 14 px, une seule façon (D736, question 2). Le reste suit l'échelle de 1,25 (n° 19).
- **Icônes** : 16 px dans une ligne, 24 px dans un bouton, 40 px dans un écran vide (D735, question 25). Fiche `K-15`.
- **Alignement** : un seul bord gauche principal par écran (ESP-19) ; deux bords décalés de 4 px ou moins sont interdits (ESP-20) ; partage 1/3 – 2/3 sur une page de détail (ESP-23). Quand la place manque, on retire un élément avant de réduire un écart (ESP-16).
- **Cartes** : à plat, cadre fin, sans ombre, coins de 12 px (n° 2, 86). Un bloc de saisie se groupe par un fond d'un cran plus foncé, sans cadre (n° 3).
- **Animation d'entrée d'une page** : celle du code, écrite dans la fiche du projet (D735, question 25).

## Interdit
- Une valeur d'espace hors échelle (12, 20 px) ou un jeton qui n'existe pas (`space-3`, `space-5`).
- Un second seuil de téléphone (480, 600, 900…) ; seul 768 px compte.
- Une largeur maximale propre à une page.

## Source
Choix n° 1, 2, 3, 12, 13, 14, 15, 16, 17, 18, 19, 63, 86, 87, 94 (`choix-2026-12-20.md`, 2026-12-20) ; D590, D591 ; D735 (questions 13, 20, 24, 25) et D736 (questions 2, 3) (décisions de l'utilisateur, projet Syndeo) ; ESP-16, ESP-19, ESP-20, ESP-23, SYS-02 (`../regles-detaillees.md`).

## Code à aligner
Écarts relevés par les inventaires du 2026-12-20, non revérifiés : 4 largeurs maximales au niveau de la page, 3 ou 4 marges de page, 5 gabarits de page, 4 écritures du seuil du téléphone et 5 seuils hors règle, 2 noms de jeton d'espacement dont 4 inexistants (`inventaire-retours-mise-en-page.md`, dépôt syndeo, `docs/documentation/notes/regles-ui-designmotionhq-2026-12-19/fiches-2026-12-20/inventaires/`). Le kit : `lc-page` n'a pas encore les marges de 48 px ; ses valeurs de marge intérieure de carte sont à relire dans `../ui-kit/DESIGN.md`.

## Règles portées
Chaque règle vit ici et nulle part ailleurs ; texte complet : `../regles-detaillees.md` et `choix-2026-12-20.md` (dépôt Syndeo).
- **n° 3** Un bloc de saisie se pose sur un fond d'un cran plus foncé, sans cadre.
- **ESP-12** Une légende est plus près de sa photo (ou de sa pièce jointe) que du paragraphe suivant : la moitié de l'écart, ou moins.
- **ESP-16** Quand la place manque, retire un élément (ou range-le derrière « Plus ») avant de réduire les écarts de l'échelle d'espacement.
- **ESP-17** Une barre d'outils groupe ses boutons par fonction (navigation, actions, réglages), avec un écart plus grand entre groupes ; même chose pour les liens d'un menu latéral.
- **ESP-18** Séparer et grouper par l'espace plutôt que par des filets : 24 px d'écart valent mieux qu'un trait de 1 px entre deux blocs. Suit les choix n° 2, 5, 6 et 7 : l'espace groupe d'abord 
- **ESP-19** Un seul bord gauche principal par écran, 2 ou 3 au plus au total : compter les lignes verticales que tracent les bords du contenu.
- **ESP-20** Deux bords décalés de 4 px (ou moins) se lisent comme une erreur : les aligner exactement, ou les décaler de 16 px ou plus.
- **ESP-22** Chaque élément partage un bord avec au moins un autre : ce qui ne s'aligne sur rien a l'air posé là par hasard.
- **ESP-23** Sur une page de détail, partager 1/3 – 2/3 plutôt que 50/50 : le partage inégal dit quel côté compte.
- **ESP-24** Sur la grille de 12 colonnes, choisir le rapport selon le message : 4 + 8 hiérarchise, 6 + 6 met à égalité, 3 + 9 pousse d'un côté.
- **FRM-16** Une carte = un objet, un titre, une destination ; une section de formulaire n'est pas une carte (utiliser un titre de section).
- **FRM-20** Les images d'une grille de cartes ont le même rapport (16:9 par défaut), recadrées, jamais étirées.
- **TYP-02** Quatre ou cinq tailles de texte par écran ; jamais deux tailles à 1 px d'écart.
- **TYP-11** Texte courant aligné à gauche, jamais justifié.
- **SYS-01** Avant d'inventer une valeur, lire ce que le projet a déjà décidé : DESIGN.md, configuration, variables CSS, jetons, composant le plus réutilisé.
- **SYS-02** Chaque valeur d'un écran vient d'un jeton, jamais tapée à la main. Une valeur hors système est soit une extension approuvée et écrite avec sa raison, soit signalée et remplacée par le jeton le plus proche.
- **SYS-03** Une décision explicite par axe : texte, couleur, espace, finition. Pour la finition, choisir parmi bordure, ombre, plan à plat : ne pas cumuler les trois.

Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).
