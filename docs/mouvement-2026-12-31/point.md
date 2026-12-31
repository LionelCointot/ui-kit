# Point sur les mouvements de Syndeo (2026-12-31)

Rien n'a été codé. À voir avec ce point : `essai.html` (avant et après, jouables ; bouton « Ralenti ×4 »).

**En une phrase.** Le ui-kit sait déjà bien bouger (pages, menus, fenêtres, tableaux, toasts), mais trois choses changent encore d'un coup : l'agenda quand on touche un jour, les icônes, et les listes qui ne sont pas des tableaux.

**Comment c'est établi.** Lecture du code du kit (`efeaf31`, la version installée dans Syndeo) et de `wt-reunion/frontend`, puis mesure sur la vraie application construite, avec des réponses factices rendues en 180 ms (`outils/mesure.txt`). « Mesuré » veut dire vu à l'écran ; le reste est lu dans le code.

## À faire d'abord

Trié par effet visible rapporté à l'effort.

| # | Quoi | Aujourd'hui | Où | Effort |
|---|---|---|---|---|
| 1 | **Toucher un jour ouvre ce jour** | Mesuré : aucune animation. La molette et « ‹ » en ont une, le clic non : il passe par l'adresse, donc hors de `zoomTo` | Kit, `event-calendar.component.ts:569` | Petit |
| 2 | **Les visites déjà lues restent à l'écran** | Mesuré : à chaque changement de vue et de légende, toutes disparaissent, puis reviennent 140 à 190 ms après | Syndeo, `agenda.store.ts:69` (gardées au téléphone, pas à l'ordinateur) | Petit |
| 3 | **Une icône qui change s'échange en fondu** ; une flèche tourne au lieu d'être remplacée | Remplacement sec partout (`innerHTML`) | Kit, `icon.component.ts:25` : un seul endroit pour tous les écrans | Petit |
| 4 | **« À faire », la cloche, les annonces, les pièces jointes** : la ligne part, les suivantes montent | D'un coup | Syndeo : poser `lcFlip` et `lcReveal`, qui existent déjà | Petit |
| 5 | **Mouvement réduit : un fondu de 200 ms** (n° 43, déjà décidé) | Tout est coupé | Kit, `animate.ts:26` et `base.css`. À livrer avec le premier lot : les mouvements neufs s'appuient dessus | Petit |
| 6 | **Alerte reçue** : la pastille arrive, la cloche se balance une fois | D'un coup | Syndeo, `bell.component.html:3` | Petit |
| 7 | **Volet de détail** plus vif, et contenu en fondu quand on passe d'une visite à l'autre | Mesuré : 600 ms à l'ouverture, 320 à la fermeture ; le contenu change d'un coup | Kit (réglage) et Syndeo, `agenda-page.component.html:75` | Petit |
| 8 | **Chargement vers contenu** en fondu ; **avancement d'une demande** qui se remplit | D'un coup | Syndeo, `reading-page.component.ts` et `progress-bar.component.ts:12` | Petit |
| 9 | **Le vrai zoom de l'agenda** : la case devient la colonne, le numéro monte en tête, la visite rejoint son heure | L'ancienne vue disparaît, la nouvelle s'ouvre sur du vide | Kit, `event-calendar.component.ts:569` | Gros |
| 10 | **Déplacer une visite** : elle se soulève, suit la main, se pose | Saute de quart d'heure en quart d'heure | Kit, `calendar-editing.ts` | Moyen |

Les points 1 à 8 forment un premier lot. Le point 1 peut sortir avec l'ouverture actuelle du kit ; le point 9 la remplacera ensuite.

## Questions pour l'utilisateur

1. **Entrée d'une page.** Mesuré : à chaque changement de rubrique, le titre se compose lettre par lettre (850 ms), les cartes montent (800 ms), sur une fenêtre de 1,5 s. C'est le choix « Talmo » du kit. Apple conseille d'éviter le mouvement sur ce qui revient souvent (MOU-04, conseil). A : garder ; B : l'entrée complète une fois par session, puis un fondu court. **Recommandé : B.**
2. **Volet de détail.** A : 600 et 320 ms ; B : 280 et 200 ms, les durées déjà choisies pour le menu latéral (n° 40). **Recommandé : B.** Joué dans `essai.html`.
3. **Filtre d'un tableau.** A : la liste se vide et se recompose (aujourd'hui) ; B : les lignes gardées glissent, les autres s'effacent. **Recommandé : B**, à montrer sur rendus : pas dans `essai.html`.

## Règles communes

**Durées et courbes : celles du kit.** Un seul réglage change, le volet, si la question 2 donne B.

| Rôle | Variables | Valeur |
|---|---|---|
| Réponse à un geste, sortie d'icône | `--lc-sys-duration-fast` + `easing-standard` | 150 ms |
| Sortie, fondu | `--lc-sys-duration-exit` + `easing-exit` ou `standard` | 200 ms |
| Changement d'état, pose | `--lc-sys-duration-normal` + `easing-out` | 250 ms |
| Déplacement, zoom | `--lc-sys-duration-enter` + `easing-stack` | 450 ms |
| Petite confirmation | `--lc-sys-easing-pop` | léger rebond, admis dans tous les thèmes (D1037) |

**Fluidité.**
- Seulement `transform` (`translate`, `scale`, `rotate`) et `opacity`. Toute exception est écrite dans l'inventaire.
- Le premier affichage lent (120 à 520 ms sur le Mac ; chiffre de la demande, non remesuré) ne doit pas grossir : aucun mouvement ne retarde une lecture ni un rendu.
- L'ancienne vue commence à bouger dès le geste, avant le rendu lourd de la nouvelle : le navigateur continue ce mouvement pendant que le script travaille.
- Des données qui arrivent pendant un mouvement attendent sa fin. Vérifié dans l'essai : les redessiner au milieu faisait perdre des images.
- Un nouveau geste repart de ce qui est à l'écran ; personne n'attend la fin (MOU-05, consigne).

**Mouvement réduit** (MOU-07, ferme ; MOU-08, conseil ; n° 43) : partout, le même changement en fondu de 200 ms, sans déplacement. La colonne « Proposé » le sous-entend à chaque ligne.

**Techniques.**
- `lcAnimate`, `lcFlip`, `lcReveal` du kit, et `@starting-style`, déjà employé.
- Pas de View Transitions pour les pages ni l'agenda : disponibles partout depuis le 2025-10-14 seulement, alors que le kit vise Baseline 2024 et les a écartées (`2026-12-mouvement-v2.md:52` et `:341`).
- Pas d'`interpolate-size` : il anime la hauteur. Pas d'animation liée au défilement : aucun écran n'en a besoin.

**Sources Apple.** Les règles citées viennent des pages [Motion](https://developer.apple.com/design/human-interface-guidelines/motion), [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop) et [Loading](https://developer.apple.com/design/human-interface-guidelines/loading). Apple ne donne aucune durée. « Observé » : usage vu dans ses applications, non sourcé.

## Inventaire

### Agenda

| Élément | Aujourd'hui | Apple | Proposé | Où | Effort | Fluidité |
|---|---|---|---|---|---|---|
| Toucher un jour (mois vers jour) | Mesuré : rien ne bouge | Observé : le jour s'ouvre sur place. MOU-06 (conseil) : suivre le geste | Même ouverture que le zoom, depuis la case touchée | Kit | Petit | Bonne |
| Zoom avant, molette ou pincement | Mesuré : 500 ms, la vue neuve se découvre depuis la case ; l'ancienne a déjà disparu | Observé : la semaine choisie monte, le reste s'écarte | Case vers colonne, numéro vers l'en-tête, visite vers son heure ; le reste s'écarte de 64 px et s'efface en 200 ms. `enter` + `stack` | Kit ; les repères existent déjà (`data-date`, `data-event-id`) | Gros | Mieux : `clip-path` redessine tout le calendrier à chaque image. Texte jamais étiré |
| Zoom arrière | Mesuré : simple fondu de 500 ms sur du vide | Observé : le chemin inverse | Le même trajet à l'envers | Kit | Avec le précédent | Idem |
| Période suivante ou précédente | Mesuré : glissement entier, 500 ms. Bon | Observé : même chose | Garder. Le titre glisse dans le même sens (200 ms) au lieu de changer d'un coup | Kit | Petit | Bonne |
| Visites pendant la lecture | Mesuré : elles s'effacent, un squelette, elles reviennent | ETA-03 (Loading) : montrer au plus tôt | Garder celles déjà lues ; les nouvelles arrivent en fondu, `exit` | Syndeo puis kit | Petit | Mieux : moins de rendus |
| Légende (masquer un type) | Mesuré : tout disparaît, puis ce qui reste revient | Observé : seul le type masqué s'efface | Filtrer tout de suite ce qui est lu ; fondu de `fast` | Syndeo | Petit | Mieux |
| Ouvrir une visite | Mesuré : volet, 600 ms ; feuille au téléphone, 550 ms | Observé : panneau bref | Volet 280 ms, sortie 200 ms (question 2) ; feuille gardée | Kit, réglage | Petit | Bonne |
| Passer à une autre visite | Mesuré : le contenu change d'un coup | Observé : fondu | Fondu croisé, 150 puis 250 ms ; le volet ne bouge pas | Syndeo | Petit | Bonne |
| Créer en tirant | La plage saute par quart d'heure, puis disparaît et une page s'ouvre | MOU-03 (conseil) : retour bref et précis | La plage reste posée jusqu'à l'arrivée de la page | Kit | Moyen | Bonne |
| Déplacer | Saute d'une place à l'autre, sans se détacher | DON-33 (consigne) : une image translucide suit le pointeur jusqu'au dépôt | Soulevée (échelle 1,03, ombre en fondu), elle suit la main ; un tracé montre la place ; pose en `normal` + `stack` | Kit | Moyen | Ombre déjà dessinée, seule son opacité bouge |
| Dépôt refusé ou « Annuler » | Retour d'un coup, avec un toast | DON-35 (consigne) : un retour visuel ; DON-32 (conseil) : pouvoir annuler | Elle revient en glissant, `enter` + `stack` | Kit | Petit après « Déplacer » | Bonne |
| Visite annulée, puis rétablie | L'annulation se fait sur une autre page ; « Annuler » du toast fait réapparaître la visite d'un coup | Observé : réduction en fondu | Entrée en fondu, échelle 0,94, `pop` | Kit | Petit | Bonne |
| « Aujourd'hui » | Glisse si la période change ; sinon rien | Observé | Si le jour est déjà affiché, son rond répond une fois (échelle 1,1) | Kit | Petit | Bonne |
| Mois qui se suivent, jours au doigt (téléphone) | Défilement natif, suit le doigt | MOU-06 | Garder | | | |
| Heure actuelle | Avance chaque minute, d'un coup | | Garder : rien à signaler | | | |

### Icônes

| Icône | Aujourd'hui | Proposé | Où | Effort |
|---|---|---|---|---|
| Toute icône dont le nom change | D'un coup | L'ancienne se réduit à 0,6 en fondu (`fast`), la nouvelle arrive (`normal`). Jamais au premier affichage, jamais dans un badge d'état (règle du kit) | Kit, `lc-icon` | Petit |
| Œil du mot de passe | D'un coup | Échange commun | Kit, `password-input.component.ts:56` | Compris |
| Condition remplie (mot de passe) | D'un coup | Échange commun, coche en `pop` | Syndeo, `choose-password-page.component.html:46` | Petit |
| Tri d'un tableau | La flèche est remplacée | Montante vers descendante : demi-tour. Sans tri vers trié : échange commun | Kit, `table-shared.ts:17` | Petit |
| Chevrons de groupe et d'étapes | Remplacés dans trois composants, alors que les sections pliables tournent | Un quart de tour (n° 42, déjà décidé), avec `data-lc-turn` | Kit, `table.component.ts:98`, `tree-table.component.ts:64`, `stepper.component.ts:79` | Petit |
| Envoi d'un message | Avion, puis anneau, puis avion, d'un coup | L'avion part, l'anneau, puis une coche brève | Kit, `message-composer.component.ts:155` | Petit |
| Cloche | La pastille apparaît d'un coup | Pastille en `pop` ; un seul balancement de 600 ms, sur une alerte neuve, jamais au chargement | Syndeo | Petit |
| Menu | Ne change jamais | Croix quand le tiroir est ouvert. Peu utile : à l'ordinateur il replie, au téléphone la barre du bas le remplace | Kit, `app-shell.component.ts:52` | Petit, en dernier |
| Copropriété choisie dans le menu | Le menu se ferme aussitôt | Rien : le changement ne se voit pas | | |
| Filtre d'une colonne, copie, lecture | Le filtre prend une teinte ; aucun bouton « Copier » ni lecteur dans ces écrans | Échange commun le jour venu | | |

Apple : ces échanges sont observés ; la règle lue est MOU-03 (conseil), des retours brefs et précis. Fluidité : une icône de 20 px, effet nul. L'état reste dit par le nom du bouton, jamais par le mouvement seul (MOU-02, ferme).

### Listes, compteurs, pastilles

| Élément | Aujourd'hui | Proposé | Où | Effort | Fluidité |
|---|---|---|---|---|---|
| Tableaux : tri, ajout, retrait | Les lignes glissent (420 ms), les nouvelles entrent, les retirées s'effacent | Garder | Kit | | Au-delà de 100 lignes, seules les visibles bougent |
| Tableaux : filtre | La liste se vide, puis revient en cascade | Question 3 | Kit, `data-table.component.ts:275` | Moyen | Moins de lignes recréées |
| « À faire » : tâche terminée, relecture | D'un coup | La ligne sort (`fast`), les suivantes montent (`enter`) | Syndeo, `todo-page.component.html:34` | Petit | Bonne |
| « À faire » : replis et copropriétés d'une ligne | D'un coup | Ouverture du kit (`lc-disclosure`, 300 et 100 ms) | Syndeo, `todo-page.component.html:51` et `:132` | Moyen | Anime la hauteur : voir « Coûts existants » |
| Alertes de la cloche, « Tout retirer » | D'un coup | Comme « À faire » | Syndeo, `bell-panel.component.html` | Petit | Bonne |
| Annonces : passage d'une colonne à l'autre | D'un coup | Fondu : la ligne change de liste, un trajet demanderait un composant neuf | Syndeo | Petit | Bonne |
| Annonces : « Copropriété » ou « État » | Le choix glisse, le contenu change d'un coup | Garder : même règle que les onglets (n° 38) | | | |
| Pièces jointes : retrait | D'un coup | `lcFlip` et `lcReveal` | Syndeo, `attachments.component.ts` | Petit | Bonne |
| Liste modifiable (réglages), envoi de fichiers | Glissent déjà | Garder | Kit | | |
| Compteur (cloche, non lus, groupes) | D'un coup | Le chiffre défile : vers le haut s'il monte, vers le bas s'il baisse. 200 ms | Kit, dans `lc-badge` | Petit | Bonne |
| Grands chiffres du tableau de bord | Comptent jusqu'à la valeur (1,2 s) | Garder : une relecture repart déjà de la valeur affichée | Kit | | |
| Barre des demandes ouvertes | Parts changées d'un coup | `scale` depuis la gauche | Syndeo, `dashboard-page.component.html:82` | Moyen | `flex-grow` ne s'anime pas : il recalcule la page |
| Badge d'état | D'un coup, exprès | Garder (kit, Do's and Don'ts) | | | |

### Navigation et pages

| Élément | Aujourd'hui | Proposé | Où | Effort | Fluidité |
|---|---|---|---|---|---|
| Rubrique vers rubrique | Mesuré : fondu de 700 ms, titre par lettres, cartes en cascade | Question 1 | Kit | Petit | Mieux |
| Liste vers fiche, et retour | Empilement façon iPhone, retour au doigt | Garder | Kit | | |
| Tuile vers page | Même empilement | La tuile grandit et devient la page, son nom monte en titre ; retour inverse (MVT-07, à coder). `enter` + `stack` | Kit, `page-transitions` | Gros | Carte sans texte étirée ; le texte se déplace |
| Demande, visite | Transition coupée (`lcPageTransition: false`) : la page arrive avant sa lecture | Fondu de 200 ms, sans attendre | Syndeo, `deadlines/public-api.ts:30`, `tickets/public-api.ts:69` | Petit | Bonne |
| Menu : rubrique active | Le repère glisse | Garder l'effet, changer la technique | Kit | Moyen | Voir « Coûts existants » |
| Menu replié | Mesuré : la largeur s'anime 350 ms | Même effet : la page prend sa place d'un coup, puis glisse | Kit | Moyen | Voir « Coûts existants » |
| Menu en tiroir | 500 et 250 ms ; le voile apparaît d'un coup | 280 et 200 ms (n° 40, déjà décidé) ; voile en fondu | Kit, `app-shell.component.css:266` et `:281` | Petit | Bonne |
| Onglets | Le trait glisse, le contenu change d'un coup | Garder (n° 38) | | | |
| Barre du bas, recherche au téléphone | Déjà animées | Garder | | | |
| Clair ou sombre | D'un coup dans les réglages ; le kit a une révélation en cercle | Fondu de 200 ms de la page | Syndeo, `appearance.store.ts` | Moyen | Une image de la page, brève |

### Attente, retours, fenêtres

| Élément | Aujourd'hui | Proposé | Où | Effort |
|---|---|---|---|---|
| Rien, puis squelette | 300 ms, puis fondu de 200 ms | Garder (n° 44) | | |
| Squelette vers contenu | D'un coup | Fondu croisé, `exit`. Contenu visible tout de suite s'il n'y a pas eu de squelette. ETA-03 | Syndeo | Petit |
| Résumé d'une tuile | Arrive d'un coup, place réservée | Fondu, `fast` | Syndeo, `tile.component.ts` | Petit |
| Notifications | Montent, repartent, la pile glisse | Garder | Kit | |
| Message d'alerte dans la page | D'un coup, la page saute | Fondu ; les blocs suivants glissent (`lcFlip`) | Kit, `lc-alert` | Moyen |
| Bouton qui travaille | Le rond d'attente remplace le texte d'un coup | Fondu, `fast` | Kit, `lc-button` | Petit |
| Champ en erreur | Secousse sèche de 250 ms | 650 ms amortie (n° 41, déjà décidé) | Kit, `motion.css`, `.lc-shake` | Petit |
| Avancement d'une demande | D'un coup | L'étape franchie se remplit, `enter` + `entrance` ; son nom en fondu | Syndeo | Petit |
| Étapes de « Nouvelle demande » | La barre s'anime ; la question change d'un coup | La question glisse de 24 px dans le sens de la marche | Syndeo, `new-request-page.component.html` | Petit |
| Fil de messages | Déjà complet | Garder | | |
| Fenêtre, menu, question | Déjà animés, depuis le bouton | Garder (n° 27, 39) | | |
| Photo agrandie | Fondu avec légère échelle | Partir de la vignette, y revenir | Kit, `image-viewer.component.ts:132` | Moyen |
| Carte des demandes | Saut au groupe touché | Trajet de 450 ms ; saut gardé en mouvement réduit | Syndeo, `city-map.component.ts:217` et `:226` | Petit ; coût à mesurer |

## Coûts existants

Ces mouvements recalculent la mise en page à chaque image. Ils ne sont pas cassés, mais pèsent sur une page chargée.

- **Repli du menu** : la largeur s'anime (240 à 60 px, mesuré), donc toute la page est remise en page pendant 350 ms. Le premier à corriger.
- **Repère du menu** : `top`, `height` et `clip-path` (mesuré). **Repère des onglets** : `left`, `width` et `clip-path`.
- **Sections pliables et cartes de tableau** : la hauteur s'anime. Raison valable, le contenu dessous doit suivre ; à garder sur les petits blocs.

## Ce qui ne doit pas bouger

Badge d'état, info-bulle, survol d'une ligne, contenu d'un onglet, date choisie (fondu seul, n° 101). Aucune boucle décorative (MOU-01, ferme).

## Écarts relevés entre textes et code

- `DESIGN.md` de Syndeo et du kit : n° 40, 41, 42 (trois composants) et 43 sont décidés, pas codés.
- Fiche K-22 du kit : dit que le zoom, la création et le déplacement « manquent au code » ; ils y sont.
- DON-33 parle d'une image de glissement au doigt aussi ; le kit réserve exprès le déplacement à la souris (`calendar-editing.ts`). Non remis en cause.

## Vérifié sur `essai.html`

- 1280 et 360 px : aucun débordement, aucune erreur (`captures/`).
- Côté « Après » : seulement `transform`, `translate`, `rotate` et `opacity`. `clip-path` n'est joué que côté « Avant », comme dans le code actuel.
- Vitesse normale : 60 images par seconde. Une seule image en retard (33 ms), au tout premier zoom, sur l'ensemble des quinze gestes.
- Processeur bridé ×4, sans carte graphique, pire de deux passages : le zoom « Après » perd jusqu'à 6 images à 1280 px (écart de 83 ms) et 8 à 360 px (50 ms) ; « Avant », 2 au plus (33 ms). **Le nouveau zoom coûte donc plus cher sur une machine lente** : à mesurer sur le Mac avant de le retenir.
- 40 gestes enchaînés toutes les 70 ms : aucune vue en double, aucun texte perdu.
- Mouvement réduit : aucune propriété de déplacement jouée. Au doigt (écran tactile simulé) : toucher un jour, tirer une visite et ralentir marchent.
- La police est dans `polices/`, à côté de la page : le garde-fou du dépôt refuse qu'un script l'intègre au fichier. Déplacée seule, la page prend la police de l'appareil.
- Non vérifié : Safari, vrai iPhone, le Mac de l'utilisateur, le thème sombre.
