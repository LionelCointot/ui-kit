# Ce qui change entre téléphone et ordinateur

Pages lues le 2026-12-10. Les règles de fond sont communes : couleur jamais seule (COU-06), contraste (COU-01, COU-02), mode sombre (COU-15), verre réservé à la navigation (MAT-01), mouvement facultatif (MOU-02), mêmes fonctions partout (MEP-04). Ce qui change, c'est la densité, la place des commandes et la façon de fermer ou d'aider.

## Tableau des écarts

| Sujet | Téléphone (iPhone) | Ordinateur (Mac) | Règles | Source, lue le 2026-12-10 |
|---|---|---|---|---|
| Taille des commandes | 44 x 44 points par défaut, 28 au minimum (Accessibility) ; 44 pour tout bouton (Buttons) | 28 x 28 points par défaut, 20 au minimum (Accessibility) ; 44 pour tout bouton, pointeur compris (Buttons) | MEP-14, MEP-15 ; voir `contradictions.md` | [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) |
| Corps de texte | 17 points, 11 au minimum ; texte agrandissable par Dynamic Type | 13 points, 10 au minimum ; « macOS doesn't support Dynamic Type » | TYP-01, TYP-06 | [Typography](https://developer.apple.com/design/human-interface-guidelines/typography) |
| Posture | Tenu en main, vu de près, sessions courtes | Posé sur un bureau, clavier et pointeur, sessions longues | MEP-10, MEP-13 | [Designing for iOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-ios), [Designing for macOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos) |
| Navigation | Barre d'onglets en bas, une colonne à la fois | Barre latérale et colonnes côte à côte, moins de niveaux, moins de modales | NAV-18, NAV-22, MEP-05, MEP-13 | [Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars), [Split views](https://developer.apple.com/design/human-interface-guidelines/split-views), [Designing for macOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos) |
| Place des commandes | Au milieu ou en bas, à portée du pouce | Rien d'important en bas de la fenêtre | MEP-10, MEP-12, NAV-20 | [Designing for iOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-ios), [Layout](https://developer.apple.com/design/human-interface-guidelines/layout) |
| Recherche | Onglet ou barre en bas ; champ au-dessus d'une liste | À droite de la barre du haut ; en tête de la barre latérale | REC-01 à REC-06 | [Search fields](https://developer.apple.com/design/human-interface-guidelines/search-fields) |
| Actions en trop | Menu « Plus » créé par l'application | Menu de débordement ajouté par le système | NAV-26, NAV-27 | [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars) |
| Action principale | Souvent une coche bleue | Souvent un bouton texte mis en avant | NAV-13 | [WWDC25, session 356](https://developer.apple.com/videos/play/wwdc2025/356/) |
| Fermer une modale | Bouton dans la barre du haut, ou glisser vers le bas | Bouton dans le contenu | RET-27 | [Modality](https://developer.apple.com/design/human-interface-guidelines/modality) |
| Feuilles | Modale ou non ; Annuler en haut à gauche, Terminé en haut à droite | Toujours modale, posée sur la fenêtre, les autres fenêtres restent utilisables | RET-33, RET-36 | [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) |
| Fenêtres contextuelles | À éviter en largeur étroite, remplacées par une feuille | Possibles, détachables | RET-41 | [Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers) |
| Infobulles | Aucune décrite par Apple | Au survol, 60 à 75 caractères | RET-49 à RET-52 | [Offering help](https://developer.apple.com/design/human-interface-guidelines/offering-help) |
| Clavier | Virtuel, adapté au contenu ; touche Entrée parlante ; « A virtual keyboard doesn't support keyboard shortcuts » | Physique ; Entrée pour le bouton principal, Échap pour annuler ; raccourcis standard | SAI-16, SAI-17, SAI-21, SAI-23, RET-16 | [Virtual keyboards](https://developer.apple.com/design/human-interface-guidelines/virtual-keyboards), [Keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards) |
| Focus clavier géré par l'application | « Not supported in iOS or watchOS » (système de focus) | Pour les éléments de contenu seulement (avis, pas Apple : ne se transpose pas au web, où chaque commande doit être atteignable par Tab) | ACC-13 à ACC-17 ; voir `contradictions.md` | [Focus and selection](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection) |
| Effet de bord au défilement | Doux (flou progressif), par défaut | Net, surtout sous les en-têtes de tableau | MAT-06, MAT-08 | [WWDC25, session 356](https://developer.apple.com/videos/play/wwdc2025/356/) |
| Forme des barres | Capsule avec une marge au bord de l'écran | Forme qui suit les coins de la fenêtre | aucune | [WWDC25, session 356](https://developer.apple.com/videos/play/wwdc2025/356/) |
| Progression | Mise à jour automatique en plus de « tirer pour actualiser » | Roue sans texte pour les tâches de fond | ETA-13, ETA-14 | [Progress indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators) |
| Écran de lancement | Oui, presque identique au premier écran | Sans objet | ETA-16 | [Launching](https://developer.apple.com/design/human-interface-guidelines/launching) |
| Couleur d'accent | Celle de l'application | Celle choisie par la personne, sauf en « multicolor » | aucune | [Color](https://developer.apple.com/design/human-interface-guidelines/color) |
| Mouvement du verre | Plus marqué au doigt | Plus discret au pavé tactile | aucune | [Motion](https://developer.apple.com/design/human-interface-guidelines/motion) |
| Annuler et rétablir | Secouer, balayer à trois doigts | Menu Édition, Commande-Z et Maj-Commande-Z | RET-23, SAI-27 | [Undo and redo](https://developer.apple.com/design/human-interface-guidelines/undo-and-redo) |
| Écran tactile | Toujours | Nouveau (28 octobre 2026) : cibles agrandies au toucher, même densité qu'au pointeur | MEP-22, ACC-23, ACC-24 | [Designing for macOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos) |
| Mots | « toucher » | « cliquer » | RET-55, ETA-27 | [Writing](https://developer.apple.com/design/human-interface-guidelines/writing) |

« Aucune » dans la colonne Règles : la page décrit un comportement du système, pas une règle à appliquer.

## Quand basculer d'une présentation à l'autre

Ce qu'Apple dit :
- décider selon la place disponible, pas selon le type d'appareil ni l'orientation (MEP-03) ;
- garder les mêmes fonctions quelle que soit la place, seule la quantité visible change (MEP-04) ;
- profiter d'une grande largeur pour passer de la barre d'onglets à la barre latérale (MEP-05) ;
- sur un ordinateur à écran tactile, agrandir la zone de toucher sans changer la densité (MEP-22).

Lecture qui en ressort pour une application web servie aux deux (avis, pas Apple) : un seul jeu d'écrans, deux densités, et une bascule fondée sur la largeur disponible et le type de pointeur plutôt que sur l'appareil.

Le critère précis (largeurs de bascule, détection du pointeur) est un choix du projet. Il se lit dans le `DESIGN.md` du projet, section « Choix sur les règles d'Apple ». S'il n'y est pas, le dire et le demander ; ne pas en inventer un au nom d'Apple.
