# Saisie en tableau, emplacement de fichier compact, carte cliquable : directions au choix

Maquettes HTML autonomes dans ce dossier (ouvrir `index.html`), images PNG à côté. Jetons du kit (`jetons/`), clair partout, sombre pour les directions recommandées. Toutes les valeurs sont des exemples. Les captures se refont par `capturer.mjs`.

Ce que ces maquettes ne montrent pas : le texte exact à employer pour chaque libellé reste à valider avec vous, et le comportement au clavier et au lecteur d'écran n'est pas testé ici.

## Sujet T : un tableau de saisie qui devient une suite de cartes

Le tableau large est le même dans les trois directions : `T-large-1280.png`. Les cartes apparaissent quand la place disponible pour le tableau est étroite, pas quand la fenêtre est étroite (aujourd'hui : sous 50 rem de large).

| Direction | Ce que l'on voit | Ce qu'on y gagne | Ce qu'on y perd |
|---|---|---|---|
| **T1** `T1-390.png` | Une carte par ligne, chaque champ sous son nom, l'un sous l'autre ; un bouton « Retirer la ligne » en bas de carte. | Très simple, lisible du premier coup, gros champs faciles à toucher. | Très long : 5 lignes font près de 4 écrans de téléphone (T2 : 2 écrans). |
| **T2** `T2-390.png` | Une carte par ligne avec un titre « Ligne 1 », la corbeille en haut à droite, les champs rangés deux par deux. | Tout reste visible et modifiable, carte deux fois plus courte que T1, l'erreur se voit tout de suite. | Champs plus étroits ; les textes longs sont tronqués dans le champ. |
| **T3** `T3-390.png` | Chaque ligne est un résumé d'une ligne (nom, type, quantité) ; on touche pour l'ouvrir et saisir. Une ligne en erreur est ouverte d'office, avec la mention « À corriger ». | Vue d'ensemble de toutes les lignes sans défiler ; très court. | Un geste de plus pour modifier ; les valeurs ne se voient qu'en résumé ; le total ne se contrôle pas d'un coup d'œil. |

**Recommandation : T2** (`T2-sombre-1280.png`, `T2-sombre-390.png` en sombre). C'est la seule où l'on voit et modifie tout sans geste de plus, sur une hauteur raisonnable. T3 est à garder si les lignes sont nombreuses (plus d'une dizaine).

Questions :
1. Combien de lignes un utilisateur saisit-il en général : cinq, ou plus de dix ? (au-delà, T3 devient plus intéressant)
2. Le pied « Total 950 sur 1 000 : il manque 50 » peut-il rester en bas de la liste, ou doit-il rester visible en permanence sur téléphone ?

## Sujet F : un emplacement de fichier compact par document attendu

Montage : 6 documents, 3 fournis, 3 manquants dont un fichier refusé (trop lourd). L'état est toujours écrit (« Fourni », « Manquant ») avec une icône, jamais par la couleur seule.

| Direction | Ce que l'on voit | Ce qu'on y gagne | Ce qu'on y perd |
|---|---|---|---|
| **F1** `F1-1280.png`, `F1-390.png` | Une ligne de liste : nom et fichier à gauche, état, puis les boutons écrits (« Remplacer », « Retirer » ou « Déposer »). | Boutons écrits, aucune devinette ; familier. | Plus haut (deux lignes de texte par document) ; sur téléphone les boutons prennent une ligne de plus. |
| **F2** `F2-1280.png`, `F2-390.png` | L'état en premier, dans une colonne alignée, puis le nom, le fichier et les actions en icônes. Sur téléphone, les boutons « Déposer » et « Remplacer » gardent leur texte. | La plus compacte ; on balaie la colonne « Fourni / Manquant » du regard pour voir ce qui reste à faire. | Sur grand écran, des icônes sans texte (info-bulle seulement, jamais au toucher) ; le sens « remplacer » est moins évident. |
| **F3** `F3-1280.png`, `F3-390.png` | Une petite carte par document : nom et état en haut ; en bas le fichier dans une pastille grise et les boutons. | Chaque document est bien séparé, le fichier fourni ressort. | La plus haute des trois ; 6 documents occupent 2 écrans. |

**Recommandation : F2** (`F2-sombre-1280.png` en sombre). Neuf documents tiennent sans défiler sur grand écran, et la colonne d'états dit où l'on en est. Si les utilisateurs sont peu à l'aise avec les icônes, F1 en reprend la structure avec des boutons écrits.

Questions :
1. Le fichier refusé doit-il garder l'état « Manquant » avec la raison en rouge dessous (maquettes), ou afficher un troisième état « Refusé » ?
2. Sur grand écran, les icônes sans texte vous conviennent-elles, ou veut-on toujours les boutons écrits ?

## Sujet C : une carte entière qui se clique

Chaque page montre les quatre états côte à côte (`C1-etats.png`, `C2-etats.png`, `C3-etats.png`), puis la grille à 1 280 px et à 390 px (`C1-1280.png`, `C1-390.png`, etc.). Valeurs d'exemple : le compteur facultatif est le petit rond avec un chiffre.

| Direction | Ce que l'on voit | Ce qu'on y gagne | Ce qu'on y perd |
|---|---|---|---|
| **C1** | Un chevron « > » discret à droite de chaque carte ; il avance et devient bleu au survol ; le fond grisonne au survol et à l'appui. | Le seul indice présent au repos et sur téléphone, où il n'y a pas de survol. | Un élément de plus à droite, qui partage la place avec le compteur. |
| **C2** | Rien au repos ; au survol la carte se soulève, son bord devient bleu et son titre se souligne ; à l'appui elle se repose avec un bord épais. | Très sobre, aucun signe en plus. | Sans souris, rien ne dit que la carte se touche : on ne le découvre qu'en essayant. |
| **C3** | Rien au repos ; au survol et au focus clavier, un trait bleu apparaît sur le bord gauche et le fond grisonne ; il s'élargit à l'appui. | Net au clavier et à la souris, plus lisible que le seul relief. | Même limite que C2 sur téléphone : rien au repos. |

**Recommandation : C1** (`C1-sombre-1280.png`, `C1-etats-sombre.png` en sombre). Sur téléphone, l'écran où l'on en a le plus besoin, c'est le seul signe visible sans survol.

Questions :
1. Les cartes servent-elles surtout sur téléphone (alors C1) ou surtout sur ordinateur avec une souris (alors C3 est possible) ?
2. Le compteur doit-il dire ce qu'il compte (« 4 à traiter ») plutôt qu'un simple chiffre ?

## Pour le kit (hors décision de direction)

- T : une variante de `lc-table` en cartes demande de montrer le libellé de chaque champ (étiquette de colonne répétée) quand le conteneur est étroit ; elle est à écrire dans `lc-table`, avec la requête de conteneur à 50 rem.
- F : une ligne compacte serait une variante de `lc-file-upload` (ou un nouveau composant à une ligne) ; le choix dépend de la direction retenue.
- C : `a[lcCard]` suit le précédent `a[lcKpiCardLink]` (toute la carte est cliquable par un lien étiré, un seul lien par carte).
