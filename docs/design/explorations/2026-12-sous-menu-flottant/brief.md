# Menu latéral : panneau flottant des sous-rubriques, trois directions

Maquette : `index.html` (ouvrir dans un navigateur ; les jetons du kit sont copiés dans `jetons/`). Captures à 1 280 px, panneau ouvert sur « Documents » (9 sous-rubriques) : `A-1280.png`, `B-1280.png`, `C-1280.png` ; direction recommandée en menu réduit aux icônes : `A-1280-icones.png` ; en thème sombre : `A-1280-sombre.png` (et `C-1280-sombre.png`). Libellés, compteurs et délais sont des valeurs d'exemple.

## Direction A : liste simple, la rubrique ouvre sa page
- Le panneau est une liste de liens, séparée en deux blocs par un simple filet. Pas de compteur, pas d'intitulé.
- Cliquer la rubrique ouvre sa page, comme aujourd'hui : le panneau n'est qu'un raccourci en plus.
- Ouverture après 150 ms de survol ; en passant d'une rubrique à l'autre, le panneau suit tout de suite. À la sortie, il reste 300 ms, assez pour aller de la rubrique au panneau.
- Forces : la plus simple à comprendre, la plus proche de ce qui existe, l'application ne fournit que des liens.
- Limites : aucune aide pour s'y retrouver dans 9 liens ; en traversant en diagonale, un autre panneau peut s'ouvrir par erreur.
- Menu réduit : le panneau porte le nom de la rubrique en titre ; en menu large, le titre est inutile (la rubrique est juste à côté).

## Direction B : liste détaillée, la rubrique épingle le panneau
- Le panneau a un titre, un lien « Ouvrir la page Documents », de petits intitulés (« Fichiers », « Classement ») et des compteurs.
- Cliquer la rubrique épingle le panneau : il reste ouvert jusqu'à un nouveau clic, Échap ou un clic ailleurs. La page de la rubrique s'ouvre depuis le panneau.
- Ouverture après 200 ms ; la souris peut couper en diagonale vers le panneau sans le fermer (zone de tolérance en triangle) ; fermeture 150 ms après.
- Forces : le plus lisible pour 9 liens ; les compteurs évitent d'ouvrir pour rien ; la diagonale ne fait pas de faux départ.
- Limites : le clic sur la rubrique ne mène plus à la page, ce qui surprend ; un lien qui n'ouvre pas de page est mal annoncé par les lecteurs d'écran ; sur tablette ou téléphone, la rubrique doit ouvrir une page, donc l'application doit toujours en fournir une. Plus de code (état épinglé, triangle).

## Direction C : panneau large avec les cartes de la rubrique
- Le panneau, large, reprend les cartes de la page de rubrique (titre, une phrase, compteur) sous deux intitulés.
- Cliquer la rubrique ouvre sa page, qui montre les mêmes cartes.
- Ouverture lente (300 ms) car le panneau est grand et cache le contenu ; fermeture 400 ms.
- Forces : on comprend ce que contient chaque sous-rubrique sans l'ouvrir ; même présentation dans le panneau et dans la page.
- Limites : couvre une grande partie de l'écran à chaque survol, d'où un risque d'ouverture gênante ; l'application doit écrire une phrase par sous-rubrique ; deux listes à garder identiques ; il faut de la place (inutilisable dans une fenêtre étroite).

## Ce qui est commun
- **Accessibilité** : modèle « navigation à dévoilement », pas un `role="menu"`. La rubrique reste un lien (`<a>`) avec `aria-expanded` et `aria-controls` ; le panneau est une `nav` nommée d'après la rubrique, avec une liste de liens. Un `role="menu"` imposerait le mode « application » des lecteurs d'écran, des flèches seulement, et ferait de la rubrique un simple bouton alors qu'elle mène à une page.
- **Clavier** : Tab atteint la rubrique (le panneau n'est jamais dans l'ordre de Tab quand il est fermé) ; flèche droite ouvre le panneau et place le focus sur le premier lien ; flèches haut et bas, Début et Fin parcourent les liens ; Échap ou flèche gauche ferme et rend le focus à la rubrique. Le focus seul n'ouvre pas le panneau. Le panneau reste ouvert tant que la souris est dessus et se ferme avec Échap (règle WCAG 1.4.13).
- **Tactile** : pas de survol, donc pas de panneau ; le clic ouvre la page. Idem sous 1 024 px (tiroir) et sur téléphone (barre d'onglets) : les sous-rubriques sont alors dans la page.
- **Mouvement** : fondu et léger glissement (jetons `--lc-overlay-*` et `--lc-sys-motion-offset-sm`) ; aucun mouvement avec « réduire les animations ».
- **Jetons à ajouter au kit** (proposés dans la maquette) : largeur du panneau et trois délais (`--lc-nav-flyout-*`). Rien d'autre n'est nouveau.

## Recommandation : A
C'est la plus simple et la moins risquée : le clic garde son sens actuel, le panneau ne coûte à l'application qu'une liste de liens, et la même règle vaut sur tablette. Le menu réduit y fonctionne avec le nom de la rubrique en titre. Si les listes longues gênent, on peut lui emprunter à B les petits intitulés et les compteurs sans changer le reste. Je déconseille B tant que la rubrique doit rester un lien (clic qui n'ouvre pas la page) et C tant que les phrases des cartes ne sont pas fournies par l'application.
