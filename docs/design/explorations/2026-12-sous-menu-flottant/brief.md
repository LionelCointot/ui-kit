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

## Sous-rubriques à plusieurs niveaux

Maquette : `niveaux.html` (états empilés, libellés d'exemple). Captures à 1 280 px : `N1-variante-1-1280.png`, `N1-variante-2-1280.png`, `N1-sombre-1280.png` (variante 2, thème sombre) ; bouton de dépliage : `N2-chevron-1280.png` ; tiroir : `N3-tiroir-768.png`, `N3-tiroir-390.png` ; menu réduit : `N4-reduit-1280.png`. Rendu commun : une ligne = icône facultative + libellé ; une ligne à enfants porte un chevron (à droite, un quart de tour à l'ouverture) ; page en cours = fond coloré et gras, ancêtres = gras (jamais la couleur seule), rubrique du haut surlignée. Mouvement prévu : dépliage en hauteur et rotation du chevron, jetons du kit ; aucun mouvement avec « réduire les animations ».

### Variante 1 : simple retrait
- Chaque niveau est décalé d'un retrait (`--lc-nav-sub-indent`) ; rien d'autre. La plus proche de « liste simple », aucun élément de plus à dessiner.
- Limite : à trois niveaux, on rattache un enfant à son parent surtout par la graisse du parent et l'alignement ; la ligne en cours déborde un peu à gauche de ses voisines.

### Variante 2 : filet vertical
- Un filet (jeton `border-strong`) relie les enfants à leur parent, aligné sous l'icône du parent. La hiérarchie se lit d'un coup d'œil, y compris au-delà de quatre niveaux où le retrait est plafonné.
- Limite : un peu plus chargée ; le filet et le retrait mangent ~1,5 rem de largeur par niveau (« Tous les documents » passe sur une ligne à 16 rem, de justesse).

### Recommandation
Variante 2 : la lecture de la branche en cours est plus sûre, surtout dans le tiroir à 390 px, et le coût est une bordure. Si le propriétaire préfère la sobriété absolue, la variante 1 reste correcte jusqu'à trois niveaux.

### Ce que le dessin change dans la spec
1. **Menu réduit (CA-12)** : la colonne mesure 4,5 rem ; une cible de 44 × 44 px pour le chevron n'y tient pas à côté de l'icône. Dessiné : pastille de ~20 px de large sur toute la hauteur de la ligne (44 px), soit 20 × 44 px (conforme au minimum WCAG 2.5.8 de 24 px à une marge près, pas aux 44 px du doigt). Décision à prendre : accepter cette cible étroite (sur écran tactile large, c'est le seul cas), ou ouvrir le panneau d'une rubrique réduite au toucher de l'icône quand elle n'a pas d'adresse. À écrire dans la spec §5.4 et CA-12.
2. **Icônes facultatives** : les lignes sans icône ne réservent pas de colonne ; le libellé s'aligne alors à gauche des lignes avec icône du même niveau (visible sur « Corbeille »). Soit le kit réserve la colonne dès qu'un frère a une icône, soit on l'accepte ; à trancher en §5.4 (CA-6).
3. **Rubrique du haut active par un descendant** (CA-10) : vérifié visuellement, elle prend le fond « actif » ; la ligne en cours dans le panneau prend le même fond, ce qui fait deux surfaces colorées : sobre mais à garder en tête.
4. **Tiroir** : la liste dépliée est plus longue que l'écran ; le menu doit défiler (rien dans la spec ne le dit). Lignes de 44 px (`control-height-md`) dans le tiroir, 36 px dans le panneau à la souris.
5. **Jetons** : `--lc-nav-flyout-width` (16 rem) et `--lc-nav-sub-indent` (`space-4`) suffisent ; aucun autre jeton nouveau.
