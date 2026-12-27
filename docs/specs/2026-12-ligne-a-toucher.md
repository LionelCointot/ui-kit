# Spec : une ligne qu'on touche en entier dans `lc-description-list`

- **Statut** : Implémentée (demande de l'utilisateur transmise par le pilote, 2026-12-27) ; tâche, petite.

## 0. Fiche de cadrage
- **Demande** : « Faut avoir un peu de réflexion » (l'utilisateur, sur l'ensemble des écrans) ; du pilote : « une ligne qu'on touche en entier pour changer sa valeur ».
- **Besoin** : une fiche « nom : valeur » où l'on change une valeur en touchant sa ligne, au lieu d'un bouton « Modifier » répété à chaque ligne.

## 1. Solution
- `LcDescriptionItemAction` reçoit `wholeRow?: boolean` (`false`). Vrai : la ligne entière est la cible, un chevron remplace le mot à droite ; la sortie `itemAction` ne change pas.
- Un vrai bouton, un seul par ligne, étendu sur la ligne ; la structure `dl` reste valide. Son nom : `ariaLabel`, sinon terme, valeur et libellé de l'action (« Catégorie : Atelier, modifier ») ; avec un modèle de valeur, `ariaLabel` est conseillé. Le terme et la valeur ne sont pas lus une seconde fois.
- Ligne de 44 px de haut au moins ; survol, appui et anneau de focus sur toute la ligne ; le chevron est décoratif. En empilé, le chevron est à droite, centré.
- Rien d'interactif dans le modèle de valeur d'une telle ligne (documenté).
- `busy?: boolean` sur l'action : la ligne attend une réponse ; indicateur à la place du chevron, même hauteur, `aria-busy`, l'activer n'émet rien, le focus reste.
- Au clic, le bouton prend le focus (Safari ne le fait pas seul) : l'application retrouve l'élément par `document.activeElement`, et un dialogue ou une feuille du kit le lui rend.
- Une valeur vide garde « — » et reste touchable.
- Lignes mélangées : une ligne sans action, ou avec son bouton, garde son rendu ; dès qu'une ligne a un chevron, sa place est réservée sur les lignes sans action, et les valeurs restent alignées.
- Pas de trait après la dernière ligne (n° 6 de `DESIGN.md`, décidé, pas encore codé).

## 2. Critères d'acceptation
- [x] CA-1 (N) : un clic au début, au milieu et à la fin de la ligne émet `itemAction` une fois avec son rang ; Entrée et Espace aussi ; un seul arrêt au clavier par ligne.
- [x] CA-2 : nom du bouton, avec et sans `ariaLabel`, valeur vide comprise ; terme et valeur lus une seule fois ; le mot de l'action n'est plus écrit ; `dl`, `dt`, `dd` valides.
- [x] CA-3 (N) : 44 px au moins ; anneau et survol sur toute la ligne ; en ligne et empilé ; axe dans les quatre thèmes ; 320 px, texte à 200 %, couleurs forcées.
- [x] CA-5 : `busy` : rien n'est émis, `aria-busy`, focus gardé, même hauteur (N). Au clic, le bouton a le focus.
- [x] CA-6 (N) : valeurs alignées entre une ligne à toucher et une ligne sans action.
- [x] CA-4 : sans `wholeRow`, aucun changement, sauf le trait de la dernière ligne ; une ligne de total garde le sien au-dessus.

## 3. Relectures et écarts

Écarts à l'implémentation :
- `busy` s'applique aussi à une action sans `wholeRow` (`loading` du bouton), pour ne pas être ignoré en silence.
- La ligne en attente porte aussi `aria-disabled` sur son bouton.
- Le fond et l'anneau dépassent de `space-2` de chaque côté du texte.
- Nom par défaut : nouveau libellé `LC_LABELS.descriptionRowAction`, initiale du libellé de l'action en minuscule.
- Suite navigateur `description-list` (`tools/qa/description-list-browser.mjs`), Chromium essayé.
- `code-reviewer` APPROUVÉ, `qa-engineer` GO (2026-12-27). Limites écrites : 8 px de marge autour de la liste (dans une carte sans marge, le fond et l'anneau sont coupés) ; en mouvement réduit, une valeur coupée d'une ligne à toucher ne se lit pas en info-bulle, le bouton la recouvre : préférer `wrap`.
- À 320 px avec le texte à 200 %, une valeur à modèle peut recouvrir le terme ; déjà vrai avant, un peu plus avec la place du chevron : noté dans `2026-12-reste-a-faire-du-kit.md`.
- **Non vérifié** : Safari, vrai téléphone, lecteurs d'écran.
