# Mouvement des pages : le geste décide, l'écran reste

Statut : correctifs demandés le 2027-01-01. Angles : écran (ouvert), architecture (ouvert : contrat de `LcPageNav` et de `lc-app-shell`), sécurité (fermé : rien d'enregistré hors de la mémoire de la page).

## 0. Cadrage
Demande, mot pour mot :
> « Les animations, notamment entre les pages, sont bizarres, pas intuitives. On avance et, par exemple, lorsqu'on va sur une copropriété, puis qu'on clique sur ses demandes, il y a une animation comme si on revenait en arrière. […] J'aimerais vraiment une animation clean, comme celui d'Apple, agréable, et avoir un feeling agréable pour les utilisateurs. »
> « je remarque qu'il n'y a plus les belles animations d'arrivée, je sais plus comment on appelle ça, mais les tuiles arrivent 125 ms de décalage, etc. »

Source des constats : dépôt `syndeo`, branche `claude/audit-animations`, `docs/documentation/notes/audit-animations-2027-01-01/constats.md` (les numéros des §1 à §7 sont ceux des dix premiers constats ; ceux de l'audit complet, 25 défauts, sont au §10).
Hors périmètre : paquet `calendar` ; bibliothèque nouvelle ; View Transitions (hors Baseline 2024, ADR 0009).

## 1. Le sens vient du geste (constat 1)
Plus aucun calcul sur le niveau ou l'ordre des adresses pour le sens (`compare`, `sectionRank` disparaissent ; `lcPathLevel` ne sert plus qu'à l'en-tête).

| Geste | Sens (`LcPageDirection`) | Mouvement |
|---|---|---|
| Lien ou bouton du contenu, d'un tiroir, d'un menu déroulant ; `router.navigate` ; Suivant du navigateur | `forward` | la nouvelle page arrive par la droite |
| `LcPageNav.back()`, glissement du bord, Précédent, lien posé dans `[lcPageBack]` | `back` | la page repart par la droite |
| Lien du menu (`.lc-shell__nav`), de la barre du bas, ou de l'en-tête du cadre (logo), hors `dialog` et `[popover]` | `section` (remplace `same`) | immédiat : la page d'avant s'en va d'un coup, aucune copie, jamais deux pages lisibles à la fois ; la cascade fait l'arrivée, seule la pastille de la barre glisse [proposé] |

- L'historique du kit porte une clé par entrée. Précédent et Suivant se reconnaissent à l'identifiant que le routeur range dans `history.state` (`navigationId`), sinon au chemin. Entrée inconnue (rechargement) : `back`, et l'entrée est ajoutée devant la pile.
- `back()` revient à la page vraiment quittée : la dernière entrée d'un autre chemin (un filtre écrit dans `?query` n'est pas une page), par `Location.historyGo`. Sans page d'avant (lien direct, rechargement) : la page parente, sinon la rubrique, en remplaçant l'entrée ; toujours `back`. `backTarget` et le libellé du bouton disent la même chose.
- La flèche (et la bande du geste) se montre sur une sous-page, et sur une page de premier niveau ouverte par un lien du contenu s'il y a une page d'avant ; pas sur une rubrique ouverte par le menu, ni à l'arrivée (`LcPageNav.canReturn`, repris de `claude/mouvement`). Une entrée remplacée garde ce qui l'avait ouverte.
- Comptent comme changement de rubrique : menu, sous-menu ouvert hors du menu (`.lc-nav-sub-item`), barre du bas, `role="tablist"` (flèches du clavier comprises), en-tête du cadre.
- Un lien de `[lcPageBack]` dont l'adresse est celle de la page d'avant revient dans l'historique au lieu d'empiler.

CA-1 : d'une fiche (niveau 2) vers une liste (niveau 1) par un lien du contenu, `forward`, à 390 et 1280 px. CA-2 : Précédent, `back()`, glissement et `[lcPageBack]` donnent `back`. CA-3 : barre, menu et logo donnent `section`, même depuis une page profonde. CA-4 : A → B → A, Précédent, Suivant : `back` puis `forward`. CA-5 : A → B → B?x=1 → `back()` mène à A. CA-6 : sans page d'avant, `back()` remplace par la page parente, sens `back`.

## 2. La page qui part est une photo (constats 2, 3, 10)
Un seul module, `page-photo.ts`, fait la copie ; il sert à l'aller, au retour, au geste et à la carte.
- Fond plein ; la copie occupe la part visible de `<main>` (de son haut, ou de celui de l'écran, jusqu'au bas de l'écran), la page décalée dedans : la partie hors de l'écran n'est pas peinte.
- Gardés : largeur et hauteur de chaque page, défilements intérieurs, valeur des champs (liste choisie comprise), dessin des `canvas`, place des éléments `fixed` et `sticky`, état affiché de ce qui était en train de bouger.
- Aucune animation ni transition CSS dans une copie (`motion.css`).
- L'ombre (voile) est entre les deux pages : elle ne se voit que là où la page du dessous se découvre.

CA-7 : au retour, la copie est opaque et passe devant le voile. CA-8 : une page à hauteur fixe donnée par son parent garde sa hauteur et son défilement intérieur dans la copie. CA-9 : liste choisie, champ rempli, case cochée gardés. CA-10 : aucune animation CSS ne tourne dans une copie. CA-11 : un bouton `fixed` de la page garde sa place à l'écran au départ de la copie.

## 3. La carte devient sa page, et la page sa carte (constats 4, 7)
- Aller : la vraie page est réduite à la largeur de la carte (échelle uniforme), coupée à sa hauteur, et grandit jusqu'à sa place. Sans `clip-path` animé, qui repeint à chaque image : une fenêtre (`overflow: clip`, coins de la carte) bouge et la page bouge en sens inverse dedans, deux `transform` seulement. À l'aller la fenêtre est `<main>` lui-même, et la photo de l'ancienne page se pose à côté de lui, dessous ; au retour, c'est le cadre de la photo. Elle est visible dès le départ : son seul fondu, court (`fast`), part à 0 par-dessus la carte encore là. L'ancienne page reste dessous. Plus d'aplat.
- Retour : la photo de la page fait le chemin inverse jusqu'à sa carte et s'y efface à la fin.
- Le nom rejoint le titre comme avant.
- Carte absente ou hors de l'écran : retour habituel.

CA-12 : pendant l'aller, à chaque image, la page entrante est peinte (opacité totale ≥ 0,9 après 120 ms) et contient du contenu visible dans la carte. CA-13 : au retour vers une liste relue (squelette), la page rejoint la carte d'origine. CA-14 : même chose à 1280 px.

## 4. Revenir retrouve l'écran laissé (constat 5)
Le kit garde par entrée d'historique : défilement, hauteur, lien touché (et sa carte), et la photo des 5 dernières pages quittées. Cela remplace `previous`, `openedBy` et `tiles`.
- `history.scrollRestoration` passe à `manual` tant que la page vit, `auto` à `pagehide`.
- Au retour : hauteur tenue, défilement remis avant la première image. Si la page n'a pas encore son contenu, la photo laissée la couvre, et s'en va quand il est là : pas plus d'éléments en attente (`[aria-busy="true"]`, `lc-skeleton`, `lc-spinner`) que sur la photo, au moins la moitié de son texte, et assez de hauteur pour le défilement. Au plus 2 s, et aussitôt au premier geste de la personne.

CA-15 : retour (bouton, navigateur, glissement) à la même hauteur, liste relue comprise, sans squelette vu. CA-16 : photo retirée après 2 s si le contenu ne vient pas. CA-17 : aucune entrée en cascade au retour.

## 5. Arrivée en cascade (demande de l'utilisateur)
`pageEntry` disparaît du contrat : la cascade rejoue à chaque arrivée vers l'avant et à chaque changement de rubrique, au rythme d'avant `f921b16f`.
- Départ : `page.cascade-delay` (250 ms, la page a fait 90 % de sa course) à l'empilement ; tout de suite à un changement de rubrique.
- Carte qui devient sa page : le contenu est là dès le départ (§3) ; les éléments montent à leur place l'un après l'autre sans partir invisibles ni attendre.
- Retour : rien, ni titre, ni jauge, ni compteur, ni graphique (`data-lc-page-return` sur `<main>`, lu par `lc-chart`).
- La fenêtre des couches de `lc-page` s'allonge de l'attente de la page.
- Une fois la première cascade finie, ce qui arrive ensuite dans la page le fait en fondu de 200 ms : rien ne rejoue.

CA-18 : deux arrivées vers l'avant de suite jouent chacune la cascade, rangs décalés. CA-19 : la cascade ne démarre pas avant `page.cascade-delay`. CA-20 : une liste remplacée après la cascade apparaît en fondu, sans décalage. CA-21 : changement de rubrique : à aucune image deux pages ne sont lisibles, et la cascade part aussitôt.

## 6. Interruption
- Retour pendant l'aller (ou l'inverse) : les deux pages et le voile repartent de ce qui est affiché, durée en proportion du chemin restant.
- Autre navigation en plein mouvement : le mouvement en cours se termine aussitôt, le suivant part de l'état affiché.
- Un second toucher au même endroit, moins de 300 ms après celui qui a ouvert la page, est ignoré (double toucher).
- Précédent déjà animé par le navigateur (`PopStateEvent.hasUAVisualTransition`) : aucune animation du kit. À essayer sur un iPhone.
CA-22 : Précédent à mi-course : aucun saut de position de plus de 15 % de la largeur entre deux images. CA-23 : double toucher sur un lien : une seule navigation. CA-24 : quatre navigations en rafale : une page, aucune copie.

## 7. Le reste bouge avec la page (constats 6, 8, 9), seconde étape
- Barre du bas : même durée, même courbe et même instant que la page ; son entrée longue seulement au premier affichage.
- Éléments `fixed` de la page qui arrive : pris dans la page le temps du mouvement, à la place qu'ils auront.
- En-tête du téléphone : titre et contenu s'échangent par un même fondu.
- Une seule règle à toutes les tailles ; une application peut nommer les paramètres d'adresse qui changent de page.

## 8. Mouvement réduit
Fondu de 200 ms partout où la page glisse ou grandit, mêmes règles de sens, de photo et de retour.

## 9. Relectures et écarts
- 2027-01-01 : la branche `claude/mouvement` (`153073e2`) traitait déjà le sens et la cascade. Réunie ici : son code de `layout` laisse la place à celui de cette spec (mémoire par entrée d'historique, nécessaire aux §3 et §4) ; repris d'elle : `canReturn`, sous-menus et onglets, graphiques au retour, fenêtre des couches, jeton `page.cascade-delay`.
- Livré et prouvé (`tools/qa/page-transitions-browser.mjs`) : CA-1 à CA-24. CA-25 (trace) : mesurée avant, seulement en partie après ; l'outil est `mesures/trace-pages.mjs`.
- Écarts : la fiche ne redevient sa carte qu'au retour, pas par un lien vers l'avant ; le voyage d'une carte interrompu se termine d'un coup (§6) ; au-delà de 2 000 éléments, pas de photo au changement de rubrique et photo coupée au bas de l'écran ; rang de la cascade dans une page née d'une carte : décalage de 8 px, contenu visible d'emblée.
- Ajouté après relecture : `LcPageNav.forget()` (§4), à appeler à la déconnexion.
- Relectures : `code-reviewer` neuf sur les §1 à 6, puis sur le §4, sur les feuilles et sur l'aspect ; `ui-ux-designer` neuf sur les images de la première partie et sur l'essai des touches.

## 10. Audit complet (25 défauts, 2027-01-01)
Lot du kit, dans cet ordre : 1, 2, 3, 13, 6, 19, 20 et la cascade (première partie, à essayer sur iPhone) ; puis 7 (partie kit), qui ouvre 8, 10 et 12 ; puis 4, 5, 9, 11, 14, 15, 16 (menu), 17, 18, 21 (`lc-stepper`), 24.

| Audit | Ici |
|---|---|
| 1, 14 | §1 |
| 2, 3, 13, 17 | §2 |
| 6, 10 | §3 |
| 7, 8 | §4, et `lc-data-table` garde ses dernières lignes pendant une relecture |
| 19 | §1, `section` |
| 20, 24 | §6 |
| 4, 5, 9, 11, 12, 15, 16, 18, 21 | §7, à détailler avant la seconde étape |

Choix [proposé], que l'utilisateur juge au doigt : la page redevient sa carte au retour (10) ; la flèche ramène à la page d'où l'on vient (14) ; changer de rubrique est immédiat (19). Gardés, car choisis par lui : 500 ms d'ouverture d'une fenêtre, zoom des lignes de liste.

## 11. Après la première partie : liste groupée
Demande du 2027-01-01, mot pour mot : « il faudrait que tu regardes pour ces boutons, mais je pensais qu'il y aurait aussi un peu du motion design pour cela » (page Réglages sur Mac : liste « Compte », Apparence, Alertes, contenu à droite).
Puis, mot pour mot : « En fait, je le voyais plutôt comme des boutons, donc comme s'ils se relevaient et l'autre se faisait appuyer. Pas comme […] le truc tout à gauche avec la navigation. Pour moi, c'est pas pareil. »
- Une variante de `lc-nav-list`, pas un composant de plus : titre de groupe, lignes avec icône, libellé, valeur, flèche au téléphone. Remplace dans Syndeo `shell/src/app/settings-nav.component.ts`.
- Des touches liées, dans le relief du thème : la ligne s'enfonce dès le toucher, reste enfoncée au choix, et l'ancienne remonte du même mouvement court ; glisser hors de la ligne annule. Aucun fond qui se déplace. Le contenu de droite change par un fondu court.
- À écrire dans `DESIGN.md` : une navigation entre rubriques glisse, un choix dans une liste de réglages s'enfonce.
- D'abord un essai à toucher, un seul fichier sans rien charger, `docs/mouvement-2026-12-31/prototype-touches.html`, aux couleurs et ombres du thème de Syndeo, clair et sombre : A, lignes groupées dans la même carte ; B, chaque ligne est une touche à part. Jugé par un `ui-ux-designer` neuf, annoncé dans `SUITE.md` ; l'utilisateur choisit, puis on code.
- **Choix de l'utilisateur, 2027-01-01 : A**, mot pour mot « A », après l'essai (`ad034a9`) ; transmis par la conversation principale. Ce n'était pas la recommandation (B) : ne pas la reposer.
- Creux 100 ms, remontée 250 ms, opacité et `transform` seulement, sur les couches d'appui du kit. La ligne quittée dépasse d'un point puis se pose ; pas de relief séparé. D1032 (lignes de liste à plat) est respectée.
- Ordinateur : la ligne reste enfoncée tant que son contenu est à côté. Téléphone : elle s'enfonce, la page s'ouvre, elle est relevée au retour [proposé].
- CA-26 : au choix, la nouvelle ligne est enfoncée et l'ancienne remonte, aucun élément ne va de l'une à l'autre. CA-27 : glisser hors de la ligne avant de relâcher ne change rien. CA-28 : au téléphone, aucune ligne enfoncée au retour. CA-29 : flèches et Entrée, `aria-current`, choix reconnaissable sans couleur. CA-30 : mouvement réduit, état final sans déplacement.

## 12. Fluidité
Règle du 2027-01-01, après un essai sur un vrai iPhone (« effet laggy » quand un mouvement recalcule la page) : pendant un mouvement, seulement `transform` et `opacity` (et `translate`, `scale`, `rotate`) sur des calques déjà peints ; aucune mise en page ni peinture par image ; aucune ombre ni flou animés, un calque déjà peint s'estompe à la place. Le geste au doigt applique le dernier point reçu dans la même image. Ce qui coûte au départ (photo, premier rendu, mesures) se fait avant le départ ou après la pose.
CA-25 : trace du navigateur, à l'aller, au retour, à la carte et au geste : entre la première et la dernière image du mouvement, aucune mise en page due au kit, et aucune peinture de page par image. Trace avant et après dans `docs/mouvement-2026-12-31/mesures/`. Règle écrite dans `DESIGN.md`.
Trouvé par la trace d'avant : la pastille de la barre du bas (et `lcPlaceIndicator` en mode `edges`) anime `left` et `right`, soit 25 à 30 mises en page par passage d'une rubrique à l'autre. À passer en transformations, seconde étape.

## 13. En attente du signal de la conversation principale (2027-01-01)
Ordre de l'utilisateur : le lot 3 de Syndeo d'abord, les animations ensuite. Rien ne se commence avant le signal. Dans cet ordre, source `constats.md` du dépôt `syndeo`, branche `claude/audit-animations` :
1. **Liste de réglages en touches**, variante A (D1239), §11.
2. **M1, M2, M13** : tout ce qui se touche répond tout de suite, à sa forme ; le rectangle gris du navigateur ne disparaît qu'ensuite. **Commencé, arrêté en cours, ni relu ni testé** : `docs/mouvement-2026-12-31/appui-en-attente.patch` (à partir de `3d9d49a`), avec une petite application d'essai. Reste : finir de n'écrire qu'une fois la liste des sélecteurs ; voir les vrais composants (tableau à colonne collée, ligne-carte appuyée en relief sombre, pastilles sous le texte) ; mettre à jour `tools/qa/relief-surfaces.static.test.mjs:117`. La liste en touches emploie ces couches : reprendre ce point avec elle.
3. **M6, M7, M8** : une seule ouverture de hauteur, courte, texte lisible dès la première image. À concilier avec §12 : une hauteur animée refait la mise en page à chaque image.
4. **M10, M12.**
5. **§7 et le reste de l'audit** : 4, 5, 9, 11, 12, 15, 16, 18, 21 ; pastille de la barre du bas en transformations, et moins étirée entre deux onglets éloignés ; voyage d'une carte interrompu en plein mouvement ; règle de fluidité et trace dans `DESIGN.md`.
6. **Suite complète `npm run qa`, une fois**, après accord de l'utilisateur pour régénérer `CATALOGUE.md` et construire Storybook.

« Glisser ou s'enfoncer » et « À laisser immédiat » vont dans `DESIGN.md`, marqués [proposé] (déjà écrits dans la reprise du point 2).
