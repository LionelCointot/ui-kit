# C-01 · Mise en page : largeurs, marges, espacements, grilles, seuil du téléphone

**Rôle** : donner à toutes les pages la même respiration, pour que l'œil sache où il est. Une seule valeur par usage, prise dans l'échelle de jetons du kit, jamais tapée à la main (SYS-02).

**Aspect et valeurs des composants** : fiches du kit `K-07-carte-de-contenu.md`, `K-12-tete-de-page.md`, `K-15-icone.md`, `K-16-libelle-et-valeur.md`, `K-18-coque-d-application.md`. Les valeurs (marges, largeurs, tailles, coins) y sont écrites une seule fois ; cette fiche ne dit que la règle d'usage et renvoie.

## Selon l'endroit

| Endroit | Règle |
|---|---|
| Page, grand écran | Marges de page et largeur maximale du contenu (n° 12 ; D736, question 3) : `K-12-tete-de-page.md`. |
| Page, téléphone | Marges de page sur téléphone : `K-12-tete-de-page.md`. Pas de défilement horizontal de la page : `K-07-carte-de-contenu.md`, `K-12-tete-de-page.md`. |
| Entre blocs | Espace au-dessus et en dessous d'un titre de section (n° 13), entre cartes et dans une carte (n° 14, 15, 87) : `K-07-carte-de-contenu.md`. |
| Formulaire | Espaces libellé-champ et champ-champ (n° 16) : `K-03-champ.md`. Une colonne (ECR-34). |
| Rangée de boutons | Écart entre deux boutons : `K-01-bouton.md`. |
| Tuiles ou cartes en grille | Écart entre elles (D590) : fixé par l'application, voir la fiche du projet. |
| Chiffres clés | Une seule grille pour toutes les cartes de chiffre (D735, question 20) ; cases et écart : `K-11-carte-de-chiffre.md`. |
| Dialogue, feuille | Taille et marge intérieure : `K-04-dialogue-et-feuille.md`. |

## Les règles
- **Seuil du téléphone** : un seul, celui du kit (`K-18-coque-d-application.md`) ; le n° 94, D591 en est une application. Largeurs à contrôler : `K-18-coque-d-application.md`.
- **Un seul pied collant par écran** : celui de l'action principale du téléphone (D735, question 25).
- **Titres** : une seule façon d'écrire le titre de page, le titre de carte et le titre de section (n° 17, 18, 19 ; D735 question 13 ; D736 question 2) ; titre de page : `K-12-tete-de-page.md` ; titres de carte et de section : `K-07-carte-de-contenu.md`.
- **Icônes** : une taille par usage (ligne, bouton, écran vide) (D735, question 25) : `K-15-icone.md`.
- **Alignement** : un seul bord gauche principal par écran (ESP-19) ; deux bords presque alignés mais décalés sont interdits (ESP-20) ; partage 1/3 – 2/3 sur une page de détail (ESP-23). Quand la place manque, on retire un élément avant de réduire un écart (ESP-16).
- **Cartes** : finition et coins (n° 2, 86) : `K-07-carte-de-contenu.md`. Un bloc de saisie se groupe par un fond d'un cran plus foncé, sans cadre (n° 3).
- **Animation d'entrée d'une page** : celle du code, écrite dans la fiche de chaque projet (D735, question 25).

## Interdit
- Une valeur d'espace hors de l'échelle du kit, ou un jeton qui n'existe pas.
- Un second seuil de téléphone : seul celui du kit compte (`K-18-coque-d-application.md`).
- Une largeur maximale propre à une page, sauf pour un formulaire seul (D736, question 3) : valeur dans `K-12-tete-de-page.md`.

## Source
Choix n° 1, 2, 3, 12, 13, 14, 15, 16, 17, 18, 19, 63, 86, 87, 94 de l'utilisateur, 2026-12-20 ; D590, D591 ; D735 (questions 13, 20, 24, 25) et D736 (questions 2, 3) (décisions de l'utilisateur, consignées dans le projet Syndeo) ; ESP-16, ESP-19, ESP-20, ESP-23, SYS-02 (`../regles-detaillees.md`).

## Règles portées
Chaque règle vit ici et nulle part ailleurs ; texte complet : `../regles-detaillees.md` et la trace des choix de l'utilisateur du 2026-12-20 (projet Syndeo, `choix-2026-12-20.md`).
- **n° 3** Un bloc de saisie (un groupe de champs liés) se pose sur un fond d'un cran plus foncé, sans cadre ; le cadre reste libre pour dire « sélectionné ». (règles d'origine : **FRM-01**)
- **ESP-12** Une légende est plus près de sa photo que du paragraphe suivant : la moitié de l'écart, ou moins.
- **FRM-13** Coins imbriqués : le rayon extérieur égale le rayon intérieur plus la marge entre les deux ; le même rayon partout donne des coins pincés. Valeurs : rayons du kit (fiches K).
- **ESP-16** Quand la place manque, retire un élément (ou range-le derrière « Plus ») avant de réduire les écarts de l'échelle d'espacement.
- **ESP-17** Une barre d'outils groupe ses boutons par fonction (navigation, actions, réglages), avec un écart plus grand entre groupes ; même chose pour les liens d'un menu latéral.
- **ESP-18** Séparer et grouper par l'espace plutôt que par des filets  : un écart vaut mieux qu'un trait entre deux blocs (valeur : regles-hors-fiche du kit (ESP-18) ; échelle : fiches K). Suit les choix n° 2, 5, 6 et 7 : l'espace groupe d'abord ; le cadre fin des cartes et les traits de lignes de tableau restent. 
- **ESP-19** Un seul bord gauche principal par écran, 2 ou 3 au plus au total (seuil de la règle d'origine) : compter les lignes verticales que tracent les bords du contenu.
- **ESP-20** Deux bords à peine décalés se lisent comme une erreur : les aligner exactement, ou les décaler nettement (valeur : regles-hors-fiche du kit (ESP-20) ; échelle : fiches K).
- **ESP-22** Chaque élément partage un bord avec au moins un autre : ce qui ne s'aligne sur rien a l'air posé là par hasard.
- **ESP-23** Sur une page de détail, partager 1/3 – 2/3 plutôt que 50/50 (seuil de la règle d'origine) : le partage inégal dit quel côté compte.
- **ESP-24** Sur la grille de 12 colonnes, choisir le rapport selon le message : 4 + 8 hiérarchise, 6 + 6 met à égalité, 3 + 9 pousse d'un côté (seuil de la règle d'origine).
- **FRM-16** Une carte = un objet, un titre, une destination ; une section de formulaire n'est pas une carte (utiliser un titre de section).
- **FRM-20** Les images d'une grille de cartes ont le même rapport (16:9 par défaut ; seuil de la règle d'origine), recadrées, jamais étirées.
- **TYP-12** La police vient du monde du produit, pas de la pile par défaut ; elle se règle une fois, dans le thème (jeton), jamais dans un composant. Sa valeur est celle du thème du kit : un projet n'en change que par un choix de l'utilisateur sur rendus A et B (D734).
- **TYP-13** La police du thème est servie par l'application (fichiers embarqués) ; on la contrôle sur une machine qui ne l'a pas installée, sinon c'est la police de secours qui s'affiche.
- **TYP-02** Quatre ou cinq tailles de texte par écran ; jamais deux tailles trop proches (échelle de texte : `regles-hors-fiche.md` du kit, n° 19).
- **TYP-11** Texte courant aligné à gauche, jamais justifié.
- **SYS-01** Avant d'inventer une valeur, lire ce que le projet a déjà décidé : DESIGN.md, configuration, variables CSS, jetons, composant le plus réutilisé.
- **SYS-02** Chaque valeur d'un écran vient d'un jeton, jamais tapée à la main. Une valeur hors système est soit une extension approuvée et écrite avec sa raison, soit signalée et remplacée par le jeton le plus proche.
- **ACC-03** L'ordre à l'écran suit l'ordre du document : pas de `order`, de placement de grille ni de `flex-direction: *-reverse` qui change la lecture ; on réordonne dans le HTML, sinon la tabulation saute d'un bout à l'autre de la page.
- **SYS-03** Une décision explicite par axe : texte, couleur, espace, finition. Pour la finition, choisir parmi bordure, ombre, plan à plat : ne pas cumuler les trois.
- **SYS-04** Une couleur se nomme par son rôle (fond, surface, texte, discret, principal, erreur), jamais par sa teinte ni en valeur brute ; la gamme de nuances vient de la teinte choisie ; le mode sombre change les rôles, pas les composants. Gammes et rôles du kit : `K-02-etat.md`.

Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).
