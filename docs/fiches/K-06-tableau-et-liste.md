# K-06 · Tableau et liste        Classe : D    Statut : en vigueur ; hauteur unique, tri par défaut et recherche à coder

**Rôle** : lire, comparer, trier, filtrer et ouvrir des lignes.

**Composants du kit** : `lc-data-table` (`source`, `columns`, `trackBy`, `caption`, `query`, `chips`, `emptyMessage` : `data/src/data-table/data-table.component.ts:109`) pour tout tableau qui grandit (D592, D727) ; `lc-table` (`data`, `columns`, `density`, `selectable`, `cards`, `groupBy`, `footer`, `sort`) pour les petits tableaux et la saisie en grille ; `lc-tree-table` ; listes de définitions : K-16. Colonne : `align`, `sortable`, `format` (`data/src/table/table-model.ts:15-16`).

**Une seule façon**
- **Hauteur de ligne : 48 px**, une seule ; deux lignes de texte = plus haute (D736 q4, l'emporte sur n° 52 et n° 90).
- **Tri** : toutes les colonnes présentes se trient par défaut ; l'application règle celles qui restent triables, page par page (D735 q23). Flèche seulement sur la colonne triée (n° 53).
- **Filtres** : bouton « Filtres (N) », pastilles, « n sur total » (D727).
- **Recherche** au-dessus de la liste, texte indicatif de l'objet (D735 q23) : **manque au kit** (seul existe le filtre de texte d'une colonne).
- **Chargement à la demande** au-delà de 50 lignes (D735 q23) : **manque au kit** (aucune entrée de pagination dans `lc-data-table`).
- Chiffres à droite et tabulaires, texte à gauche, en-tête compris. Pas de trait sous la dernière ligne (n° 5). Cellule vide « — ». Titre de ligne = lien vers la fiche (K-14).

**Selon l'endroit** ([C-07 listes](../../.claude/skills/common-ui-rules/references/fiches/C-07-listes.md))

| Endroit | Représentation |
|---|---|
| Tête de page, grand écran | barre d'outils `[lcPageToolbar]` : recherche, « Filtres » ; tableau dessous (à confirmer) |
| Tête de page, téléphone | idem ; pastilles de filtre sur **une rangée qui défile**, bord estompé (n° 28) |
| Ligne de tableau | actions : K-01 (icône seule + info-bulle) ou K-10 (⋮) (D737 E) ; seule action « Retirer » : icône `trash-2` au survol de la ligne et au focus clavier (D738 q19, K-10) |
| Carte de liste, téléphone | une carte par ligne : titre à gauche, état à droite, montant en haut à droite, le reste dessous ; ⋮ seul, et pour une seule action « Retirer » un petit bouton `trash-2` avec le mot (D738 q19) (MOB-08 à MOB-13, D727). Le tri devient un contrôle ; un appui sur une ligne la déplie sur place ou ouvre une feuille, jamais une nouvelle page pour un simple coup d'œil (MOB-14, règle portée par C-07 ; **forme du contrôle de tri : à confirmer**, aucune source ne la décrit) |
| Dialogue, feuille | même tableau, sans cartes tant que la largeur le permet (à confirmer) |
| Formulaire | saisie en grille `lc-table` `cards` : sous 50 rem, chaque ligne devient une carte repliable (comportement du code) |

**États** : chargement : squelette à la forme des lignes, avec le délai du squelette de K-13 (n° 44, 45) · vide et erreur : K-13 · survol éclairé · focus à l'intérieur de la ligne (n° 100).

**Interdit** : filets verticaux, zébrures ; bouton « Ouvrir » à côté du titre ; double flèche de tri ; entonnoir de filtre au bureau (D727) ; trois densités.

**Source** : D592, D727, D735 q23, D736 q4 ; n° 5, 28, 44, 45, 53, 100. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : « Filtres (N) » (`packages/angular/src/lib/core/labels.ts:355`) ; recherche : « Rechercher <objet> ».


## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **TYP-14** : Tableaux denses : chiffres tabulaires et police dont les lettres restent distinctes en petite taille (l/I, 0/O).
- **TYP-15** : Chiffres tabulaires sur tout nombre en colonne ou mis à jour en direct, pour que la ligne ne bouge pas. Dans un tableau de bord, une petite courbe plutôt qu'un badge de variation. [tranché : tabulaires partout (D735 q20)]
- **CTL-23** : Une pastille de filtre a trois états bien distincts : inactif, actif, désactivé ; un actif qui ressemble à un inactif fait croire le filtre cassé.
- **CTL-24** : Dans un même groupe de filtres, « OU » (plus de résultats) ; entre les groupes, « ET » (moins de résultats).
- **CTL-25** : Le bouton « Tout effacer » indique le nombre de filtres qu'il retire.
- **CTL-27** : Les filtres actifs restent épinglés en haut du tableau : on voit pourquoi la liste a rétréci.
- **NAV-17** : Le nombre de résultats se lit près des filtres ou sur le bouton de validation et se met à jour à chaque critère : on sait ce qui reste avant de valider.
- **NAV-30** : Pour une liste paginée côté serveur, paginer par curseur (« après cet identifiant ») plutôt que par décalage : une ligne ajoutée en tête ne fait pas voir deux fois le même élément.
- **NAV-32** : Pages abrégées : première page, « … », pages autour de la courante, « … », dernière ; la première et la dernière restent toujours atteignables.
- **ACT-09** : « Tout sélectionner » prend les lignes visibles et dit leur nombre ; un second geste propose « Sélectionner les 247 » (nombre mis à jour avec le filtre).
- **ACT-10** : Maj + clic sélectionne une plage de lignes.
- **ACT-11** : La sélection survit au changement de page : elle vit dans l'état de l'application, pas dans les lignes affichées.
- **ACT-25** : Le sens du glissement d'une ligne est un langage : vers la droite les actions sûres (archiver, marquer lu), vers la gauche les destructrices ; ne jamais les inverser.
- **ACT-26** : Les gestes de glissement sont invisibles : au premier lancement, la première ligne s'entrouvre puis se referme pour les montrer. Non retenue (D738 q22) : pas de geste caché ; chaque carte garde son ⋮ visible, rien n'est à découvrir. Si le glissement du n° 78 est un jour codé, la démonstration serait à reposer sur rendus A et B (proposé).
- **ATT-06** : Un élément nouveau, pas encore confirmé par le serveur, s'affiche « en attente » à 60 % d'opacité, puis passe en plein à la confirmation.
- **MOB-07** : Tirer pour actualiser ne se déclenche qu'au-delà d'un seuil, avec une résistance ; un petit retour haptique au seuil est un plus (la vibration n'existe pas partout sur le web) ; la liste reste utilisable pendant le rechargement.
- **MOB-08** : Sous le seuil téléphone (la vidéo dit environ 640 px ; **cède au seuil unique de K-18**), chaque ligne de tableau devient une carte (ou seules les colonnes clés restent).
- **MOB-09** : Ne pas rétrécir le tableau, le restructurer : garder les colonnes par usage (identité, valeur, état) ; l'identifiant passe en premier.
- **MOB-10** : En carte, deux lignes : le nom à gauche et la valeur ou le montant à droite ; l'état et l'échéance dessous. Pas de défilement horizontal.
- **MOB-12** : Le montant est toujours au même endroit (en haut à droite de la carte) et en chiffres tabulaires : une liste de cartes reste une colonne de nombres.
- **MOB-13** : En carte, sans en-tête de colonne, libeller ce qui est ambigu (« Échéance 4 mars ») ; un montant n'a pas besoin de libellé (D738 q11 : un montant seul sur une carte, avec son symbole € et son titre, n'a pas de libellé ; dès qu'une carte porte deux montants, chacun a le sien).
- **MOB-15** : Le point de rupture appartient au tableau, pas à l'écran (requête de conteneur) : le même tableau dans un panneau latéral passe aussi en cartes. La valeur du seuil n'est pas ici : **elle cède au seuil unique de K-18** ; seul le principe (le tableau juge sa propre largeur) reste. Écart de code connu : `lc-table` coupe aujourd'hui à 50 rem de conteneur (`table/table-cards.css:2-5`).
- **DON-01** : Tableau : filets horizontaux seulement, pas de filets verticaux ni de lignes zébrées ; la ligne survolée est éclairée. Zébrage seulement pour des lignes très larges.
- **DON-04** : La densité (lignes serrées) vaut pour les tableaux et les listes, jamais pour les formulaires : aucun réglage de densité sur les champs.
- **DON-05** : Le choix de densité est gardé par utilisateur et par vue. [sans objet : une seule hauteur de ligne, D736 q4]
- **DON-06** : Densité par défaut selon le pointeur : confortable (56 px) au doigt, compacte à la souris. [sans objet : une seule hauteur de ligne, D736 q4]
- **DON-07** : Au défilement, la première colonne et l'en-tête restent figés : on ne perd jamais le nom de la ligne.
- **DON-08** : Une cellule vide affiche un tiret « — » : une valeur manquante, un zéro et un chargement ne se confondent pas. Zéro s'écrit « 0 » ; le chargement est un squelette.
- **DON-12** : Dans un tableau, les chiffres sont alignés à droite et le texte à gauche, dans toutes les colonnes, en-tête compris.
- **DON-13** : Grands nombres compacts (1 000 → 1 k, 1 000 000 → 1 M) avec la valeur complète au survol, sauf pour les montants comptables qui restent entiers.
- **DON-16** : Dans un enfant flex, l'ellipse ne se déclenche que si l'enfant qui doit rétrécir porte min-width: 0 ; sinon un nom long pousse le bouton hors de la carte.
- **DON-17** : Tronquer au milieu les noms de fichier et les adresses : l'extension et le domaine sont l'information utile. Retenue (D738 q14) : couper au milieu un nom de fichier ou une adresse ; le nom entier reste dans l'info-bulle et pour le lecteur d'écran. Le kit coupe aujourd'hui en fin de texte par « … » (n° 55) : mode de plus à ajouter à `lcTruncate`.
- **DON-18** : Les URL et identifiants longs portent overflow-wrap: anywhere : sinon le conteneur s'étire et casse la mise en page. Le texte courant, lui, passe à la ligne par mots.
- **DON-42** : Un cran de retrait par niveau et un fin trait vertical sous chaque dossier ouvert.
- **DON-44** : Tout au clavier dans un arbre : droite ouvre, gauche ferme, haut et bas changent de ligne.
- **DON-45** : Un grand dossier charge ses enfants à l'ouverture, avec des lignes squelettes ; le reste de l'arbre reste utilisable.
- **DON-46** : Un fichier glissé sur un dossier fermé l'ouvre après une courte pause.
- **n° 5** (règles d'origine : FRM-02) : Filet sous la dernière ligne d'un tableau : Un seul trait en bas : celui du cadre
- **n° 28** (règles d'origine : CTL-26) : Pastilles de filtre sur téléphone : Une seule rangée qui défile, bord estompé
- **n° 52** (règles d'origine : DON-02, DON-03 remplacées par le choix n° 52, lui-même remplacé par une seule hauteur de 48 px (D736 q4)) : Densité des tableaux : Trois densités : lignes de 56, 48 ou 40 px, texte compris ; remplacé par une seule hauteur de 48 px (D736 q4)
- **n° 53** (règles d'origine : DON-11) : Flèches de tri : Une flèche seulement sur la colonne triée
- **n° 55** (règles d'origine : DON-09 ; l'info-bulle au survol et « un nombre n'est jamais coupé » ne sont pas dans le choix (proposé, à confirmer)) : Texte long coupé : Coupé par « … », le texte défile
- **n° 78** (règles d'origine : ACT-24 ; seul « glisser révèle les boutons » est choisi : le second seuil, long, qui déclenche l'action au relâchement (proposé, à confirmer)) : Glisser une ligne sur téléphone : Glisser révèle les boutons

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**
