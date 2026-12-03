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
| **F2b** `F2b-1280.png`, `F2b-glisser-1280.png`, `F2b-sombre-glisser-1280.png`, `F2b-390.png` | F2 avec la même icône d'import pour « Déposer » (bouton à contour) et « Remplacer » (bouton à plat). Toute la ligne reçoit un fichier glissé : elle prend le fond teinté et le trait de la zone active de `lc-file-upload`, et son texte devient « Déposez le fichier ici » (ligne Manquant) ou « Déposez pour remplacer » (ligne Fourni). Un exemple de refus : « Un seul fichier par document : le premier est pris, le second est refusé. » | Un geste de plus (glisser) sans place en plus ; une seule icône à apprendre. | Le sens « déposer » et « remplacer » ne tient plus qu'à la forme du bouton (contour ou plat) et au texte en info-bulle : sur grand écran la différence de style est discrète, le mot ne se lit qu'au survol. À 390 px, le texte du bouton reste. |

| **F2c** `F2c-1280.png`, `F2c-390.png`, `F2c-sombre-1280.png`, `F2c-glisser-1280.png` | F2b avec une limite de fichiers par ligne, option réglable (1 par défaut : la ligne est alors exactement F2b). Ici trois lignes à limite 3. Aucun fichier : comme une ligne à limite 1 (« Manquant », « Déposer », plus « jusqu'à 3 »). Plusieurs fichiers : les fichiers l'un sous l'autre (icône, nom, poids · date), chacun avec son « Retirer » au bord droit, puis un pied « 2 sur 3 fichiers » avec un seul bouton « Ajouter » (mot visible à 390 px, info-bulle au-dessus de 48 rem). Limite atteinte, comme `lc-file-upload` : le bouton « Ajouter » reste visible mais n'agit plus (`aria-disabled`, pas de survol), relié par `aria-describedby` au texte du kit « Maximum atteint : 3 fichiers. Vous ne pouvez plus en ajouter. ». Glisser : s'il reste de la place, « Déposez pour ajouter (1 place libre) » ; limite atteinte, rien ne se signale (le kit refuse le dépôt sans teinter la zone). Refus : « Une seule place restante : le premier fichier est pris, le second est refusé. » sous la ligne. | Un seul réglage pour passer d'un fichier à plusieurs ; une ligne à limite 1 ne change pas. | La ligne grandit avec les fichiers (44 px par fichier). Pendant le glisser, le texte d'invite recouvre la liste des fichiers : on ne les voit plus le temps du survol. Pas de « Remplacer » : il faut retirer, puis ajouter. |

Recommandations F2c : la pastille reste « Fourni » dès un fichier (la pièce est fournie) ; le compte « 2 sur 3 » est écrit dans la colonne du fichier, sous la liste, pas dans la pastille. Si un jour une ligne exige un minimum de plusieurs fichiers, la pastille devra dire « 1 sur 2 » ; ce n'est pas dessiné. Les pastilles, noms et boutons de la première rangée sont tous alignés en haut de la ligne (rangées de 44 px), pas au milieu : la ligne grandit vers le bas. Sur téléphone, les fichiers s'empilent sous le nom, le « Retirer » de chaque fichier à droite, le compte à gauche et « Ajouter » à droite du pied. Limites de F2c : le vrai glisser n'est pas essayé (état forcé par classe) ; aucun lecteur d'écran essayé (pas d'annonce « fichier ajouté » ou « refusé » dessinée) ; le cas de plusieurs fichiers déposés d'un coup dont certains dépassent le poids n'est pas dessiné.

Limites de F2b : l'état « glissé » est forcé par une classe pour les captures ; la page réagit aussi à un vrai glisser, mais aucun fichier n'est lu et le vrai glisser depuis le bureau n'est pas essayé. À 390 px on ne glisse pas de fichier : aucun état de glisser n'y est dessiné. Le trait de la zone est celui du kit (fin) ; sur une ligne de liste il se voit surtout par le fond teinté. Lecteur d'écran : le texte de l'état glissé est caché (`aria-hidden`), la maquette ne dit pas comment annoncer l'état ; le trait n'est pas la seule indication, mais la couleur reste le principal signe.

**F2c refait en trois directions** (F2c jugée laide : lignes trop hautes et vides, « Ajouter » sans cadre ni axe, bouton inactif sans signe visible). Exemple commun (`F2c-commun.js`) : justificatif (1 fichier, fourni) et pièce d'identité (manquante), identiques à F2b, puis trois lignes à limite 3 (vide, 2 sur 3, 3 sur 3) et « Relevés de compteur » (2 sur 3, un fichier refusé pour son type). Pastille inchangée : « Fourni » dès un fichier, la limite est un maximum, pas un minimum. Limite atteinte : bouton visible et grisé (le kit grise déjà `aria-disabled`, `button.component.css:72-76`).
- **F2c-A cartes empilées** (`F2c-A-1280.png`, `-390`, `-sombre-1280`, `-glisser-1280`) : rangée du haut comme F2b avec le compte et « Ajouter » (cadre, même icône d'import) ; une carte à bordure par fichier dessous, corbeille comme la ligne voisine, refus sous les cartes. Glisser : la ligne se teinte, le texte d'invite remplace le compte, les cartes restent.
- **F2c-B pile compacte** (`F2c-B-*.png`) : le premier fichier sur la rangée du nom, les autres dessous (44 px chacun), « Ajouter » à la place de « Remplacer », compte ou limite en dernière rangée. La plus proche de F2b, la moins encadrée. **Écartée par la critique indépendante** : corbeilles désalignées, compte tout en bas, ligne haute et vide.
- **F2c-C résumé et feuille** (`F2c-C-*.png`, `F2c-C-panneau-1280.png`, `F2c-C-panneau-390.png`) : toutes les lignes font 44 px ; « Gérer » ouvre une feuille avec le `lc-file-upload` du kit (zone, « Choisir des fichiers », cartes avec « Retirer »). Ligne vide : « Ajouter » ouvre directement le choix de fichiers.
**Ce qui est inventé et n'existe pas dans le kit aujourd'hui**
- A : la carte de fichier est une version compacte de celle du kit (autre marge intérieure, pas d'aperçu de 56 px, corbeille rouge à droite au lieu de « Retirer » ou de la croix neutre) ; sur téléphone, poids et date sont toujours sous le nom (correction après critique). Le grisé du bouton à la limite retire aussi l'effet de survol (`F2c-commun.css:24`), ce que le kit ne fait pas.
- C : la feuille est un `<dialog>` recopié, pas `lc-sheet` ; la croix, la poignée et le bouton « Terminé » sont dans la maquette ; l'icône de dossier de « Gérer » s'ajoute à l'icône d'import demandée par l'utilisateur pour déposer, remplacer et ajouter.
- Textes absents de `packages/angular/src/lib/core/labels.ts` (recherche faite), à ajouter au kit si la direction est retenue : « Déposez pour ajouter (N places libres) », « Aucun fichier · jusqu'à N », « N sur M fichiers », « Gérer ». Textes déjà présents : « Ajouter » (`listEditorAdd`, ligne 724, libellé d'un éditeur de liste, à confirmer pour ce usage), « Terminé » (`fileUploadDone`, ligne 706, mais c'est l'état d'un envoi réussi, pas un bouton de fermeture), « Fermer » (`close`, ligne 655), « Glissez vos fichiers ici, ou » (ligne 698), « Choisir des fichiers » (ligne 697), « Retirer » (ligne 703), phrase de limite (ligne 700). Le refus du dessin (« n'est pas un PDF, JPG ou PNG ») diffère des textes du kit : `composerRejected` (ligne 716) et `composerRejectedType` (ligne 717 : « … n'est pas accepté. Fichiers acceptés : … »).

Limites de ces trois dessins : glisser forcé par une classe ; feuille simulée avec un `<dialog>` et les règles de `lc-sheet`, pas le composant ; texte « Terminé » du pied de feuille, absent des libellés du kit ; icône de fichier du dessin, pas celle du kit (`file-text`).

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
| **C4** | Flèche (chevron droit) visible dès que la carte est un lien, de la couleur du texte comme dans `lc-kpi-card` ; au survol d'un pointeur fin la carte se lève par la classe `lc-lift` du kit, telle quelle (4 px vers le haut, 450 ms à la montée et 500 ms au retour, jetons `--lc-lift-*`, aucune règle de mouvement ajoutée, aucune ombre qui change). Focus clavier : le contour du kit, sans soulèvement. Rien au toucher. Une carte sans lien n'a ni flèche ni soulèvement. | Dit « ça mène ailleurs » sans survol (téléphone) et rend la souris vivante. Choix de l'utilisateur. | Pas d'état « enfoncée » ni de flèche qui change de couleur (le kit n'en a pas). Sous mouvement réduit, `lc-lift` coupe la transition mais la carte se déplace quand même de 4 px, sans animation. En sombre le soulèvement se voit peu : le kit n'y ajoute rien. Ouvrir `C4-fleche-et-relief.html` dans un navigateur avec une souris pour voir le mouvement ; l'image fixe force l'état par classe. Non vérifié : l'usage au lecteur d'écran. |

**Recommandation : C1** (`C1-sombre-1280.png`, `C1-etats-sombre.png` en sombre). Sur téléphone, l'écran où l'on en a le plus besoin, c'est le seul signe visible sans survol.

Questions :
1. Les cartes servent-elles surtout sur téléphone (alors C1) ou surtout sur ordinateur avec une souris (alors C3 est possible) ?
2. Le compteur doit-il dire ce qu'il compte (« 4 à traiter ») plutôt qu'un simple chiffre ?

## Pour le kit (hors décision de direction)

- T : une variante de `lc-table` en cartes demande de montrer le libellé de chaque champ (étiquette de colonne répétée) quand le conteneur est étroit ; elle est à écrire dans `lc-table`, avec la requête de conteneur à 50 rem.
- F : une ligne compacte serait une variante de `lc-file-upload` (ou un nouveau composant à une ligne) ; le choix dépend de la direction retenue.
- C : `a[lcCard]` suit le précédent `a[lcKpiCardLink]` (toute la carte est cliquable par un lien étiré, un seul lien par carte).

## T4 : direction retenue par l'utilisateur (mélange de T2 et T3)

Page `T4-carte-repliable.html` ; états au choix par les liens en haut de la page. Images : `T4-deplie-390.png`, `T4-deplie-600.png`, `T4-deplie-780.png` (tout déplié, défaut), `T4-replie-390.png` (tout replié), `T4-une-ouverte-390.png` (une seule ouverte à la fois), `T4-sombre-390.png` et `T4-replie-sombre-390.png` (thème sombre). Le tableau large reste `T-large-1280.png`.

**Ce que l'on voit**
- Carte dépliée : comme T2 (titre « Ligne n », corbeille en haut à droite, les champs), avec en plus une flèche à gauche du titre. Toucher le titre ou la flèche replie la carte. Ce bouton et la corbeille sont deux boutons séparés, de 44 px chacun.
- Carte repliée : une seule ligne de résumé sous le titre, par exemple « Câble réseau 5 m · 200 pièces ». Sur téléphone on garde la désignation et la quantité ; dès que la place le permet, le type s'ajoute devant. Un texte trop long se coupe par « … » ; il reste lu en entier par le lecteur d'écran.
- Carte en erreur : repliée ou dépliée, elle porte la pastille « À corriger » avec une icône et un contour rouge épais. Le mot et l'icône suffisent : la couleur n'est jamais seule.
- Par défaut tout est déplié. Un bouton « Tout replier » / « Tout déplier » au-dessus de la liste (téléphone et conteneur moyen seulement) replie ou déplie tout d'un coup.
- Mode « une seule ouverte à la fois » : ouvrir une carte referme les autres, utile sur téléphone. Dans ce mode le bouton « Tout replier » n'a plus de sens et disparaît.
- Le pied de total et « Ajouter une ligne » sont comme dans T2. Le repli est instantané dans la maquette (seule la flèche pivote, et pas si la personne a demandé moins d'animations) ; le composant du kit, lui, anime la hauteur.

**Comment les champs se rangent seuls**
Chaque champ a une largeur de départ : petit (n°, quantité) 6 rem, moyen (type, unité, référence) 10 rem, grand (désignation) 16 rem. Les champs se mettent côte à côte tant que la ligne le permet, passent à la ligne sinon, et s'étirent pour remplir la ligne. C'est la technique « flex qui passe à la ligne » (`flex-wrap` avec `flex: 1 1 <largeur>`), retenue plutôt que la grille `auto-fit` : la grille donne la même largeur à tous les champs, alors qu'ici un n° ne doit pas être aussi large qu'une désignation. Preuve : à 390 px on a 2 + 1 + 1 + 2 champs par ligne, à 600 px 3 + 3, à 780 px 4 + 2.

Limites à connaître :
- Une dernière ligne « orpheline » : à 780 px, unité et quantité occupent seules toute la ligne et deviennent très larges ; à 390 px la référence et la désignation prennent chacune une ligne entière.
- Les colonnes ne s'alignent pas d'une largeur à l'autre (le même champ n'est pas toujours au même endroit) ; d'une carte à l'autre, à largeur égale, le rangement est identique puisque les champs sont les mêmes.
- Les largeurs de départ sont des choix à ajuster avec de vraies données (références longues, grandes quantités).
- Au clavier, la corbeille vient après les champs de sa carte (elle est affichée en haut mais placée après dans la page) ; c'est le même défaut que T2, à corriger dans le vrai composant en la plaçant juste après le bouton de repli.

**Ce que je recommande**
- Ligne de résumé : désignation et quantité toujours, type en plus quand la place le permet ; l'erreur est dite par « À corriger » et le contour, sans recopier le message (il se lit en dépliant).
- « Tout replier / Tout déplier » : à garder. Sur téléphone, 5 cartes dépliées font trois écrans ; replier tout donne la vue d'ensemble en un geste, et c'est le seul moyen de tout rouvrir sans 20 touchers si la liste s'allonge. Un seul bouton dont le libellé annonce l'action suivante.

**Variantes de l'en-tête de T4** (seul l'en-tête change ; images `T4b-*.png` et `T4c-*.png`, à 390 px)

| Variante | Ce que l'on voit | Ce qu'on y gagne | Ce qu'on y perd |
|---|---|---|---|
| **T4b** `T4b-chevron-a-droite.html` | Titre au bord gauche, aligné avec les champs ; à droite, dans l'ordre, pastille « À corriger », corbeille, chevron au bout. Toute la zone du titre (hors corbeille) replie ; le chevron est un second bouton de 44 px pour la souris et le doigt, hors tabulation. Au clavier : repli, corbeille, puis les champs (défaut de T4 corrigé). | Titre et champs alignés comme T2 ; le chevron au bout comme T3. | Deux cibles côte à côte (4 px entre elles) : un doigt peut viser la corbeille en voulant replier. La corbeille, qui détruit, est plus proche du geste le plus fréquent que dans T4. |
| **T4c (retenue)** `T4c-chevron-a-gauche-equilibre.html` | T4 avec le chevron à gauche. Le tracé visible du chevron est sur la même verticale que le bord gauche des champs et des libellés (16 px de la carte) ; l'espace visible est le même de chaque côté (bord de la carte → chevron = chevron → titre = 16 px) ; le dessin de la corbeille est sur le bord droit des champs ; le chevron reste sur la ligne du titre, replié ou déplié. Au clavier : repli, corbeille, puis les champs. Images : `T4c-replie-390.png`, `T4c-deplie-390.png`, `T4c-une-ouverte-390.png`, `T4c-deplie-780.png`, `T4c-replie-sombre-390.png`. | Un seul alignement net à gauche et à droite ; le défaut de tabulation de T4 est corrigé. | Le titre est décalé du bord gauche par le chevron, donc non aligné avec les champs. Les boutons débordent dans la marge de la carte (la corbeille de 13 px). La cible du chevron est la zone du titre : 44 px de haut au moins, plus large que le dessin. Replié, le chevron et la corbeille sont centrés sur le bloc titre + résumé (même axe à 0,5 px près, à 390 px) ; déplié, sur le titre. Pas de pastille « À corriger » (décision de l'utilisateur) : la carte en erreur a le même en-tête que les autres, même hauteur repliée (67,5 px), et le résumé reste entier. Le signal d'erreur est un contour rouge de 2 px (`--lc-sys-border-width-thick`, `--lc-sys-color-error`) contre 1 px pour la bordure normale, le nom accessible du bouton de repli (« Ligne 3, à corriger », texte réservé au lecteur d'écran), et, carte dépliée, le message sous le champ fautif (« Indiquez une référence. », style d'erreur du kit, `T4c-erreur-ouverte-390.png`). Contraste du contour : 4,56:1 sur la page et 4,80:1 sur la carte en clair, 6,02:1 et 4,87:1 en sombre (seuil 3:1 pour un élément graphique). Limite : repliée, la carte en erreur ne se distingue que par le contour (rouge et plus épais) ; l'erreur précise ne se lit qu'en dépliant. Non essayé au lecteur d'écran. |

Ce que la maquette ne prouve pas : le défaut de tabulation est corrigé pour les cartes ; en tableau large la corbeille est remise en dernière colonne par une grille CSS (essai à 1 280 px seulement) ; le chevron de T4b est caché des lecteurs d'écran, c'est la zone du titre qui porte l'état « replié / déplié » ; non essayé au lecteur d'écran.

**Questions qui restent**
1. Au clic sur « Enregistrer » avec une carte en erreur repliée : faut-il l'ouvrir d'office et placer le curseur sur le champ à corriger ? (je le recommande ; non montré)
2. Ajout d'une ligne : la nouvelle carte arrive-t-elle ouverte, les autres restant comme elles sont ?
3. Sur téléphone, le mode « une seule ouverte à la fois » doit-il être le défaut, ou le défaut reste-t-il « tout déplié » avec la possibilité de replier ?
