# Cadrage : finir tout ce qui reste à faire dans le kit

- **Statut** : cadrage, décisions de l'utilisateur recueillies le 2026-12-03 ; les 4 lots sont réalisés sur la branche ; validation de fin de lot : section 4.
- **Branche** : `feat/reste-a-faire-du-kit`, une seule pour les 4 lots ; fusion sur `main` à la fin des 4 lots, avec la validation complète (suite longue, verdict de `qa-engineer`).
- **Inventaire de départ** : relevé le 2026-12-03 sur `main` 6236915 (specs, `CLAUDE.md`, branches non fusionnées), vérifié dans le code quand c'est écrit « vérifié ».

## 0. Demande, mot pour mot

- « J'aimerais savoir qu'est-ce qui reste à faire, qui a été commencé ou à développer, spécifié dans UIKit. J'aimerais qu'il n'y ait plus rien à faire sur ce système »
- « Alors on fusionnera sur main a la fin des 4 lot pour aller plus vite. Pose moi toute les question Maintenant »
- Règle générale, voir section 1.

## 1. Règle : des composants génériques, jamais un usage

Mot pour mot : « quand on développe dans UIKit, toujours avoir cette réflexion de composants génériques. Je m'explique. Si je veux un bouton longue presse pour supprimer, et donc par exemple, on reste appuyé 1 seconde pour confirmer la suppression, au lieu d'un clic direct, et ben ce sera un composant générique longue presse, où on peut déterminer la durée, son icône, et automatiquement, comme ça, c'est totalement générique, si on veut en faire pour supprimer, pour accepter, ou que sais-je. »

Lecture : un composant du kit décrit un **comportement** (appui long, emplacement de fichier, liste modifiable), jamais un usage (supprimer, bâtiment, lot). Ce qui dépend de l'application (durée, icône, libellé, couleur, icône seule ou mot écrit) est un réglage. Écrit aussi dans `CLAUDE.md`, section « À ne pas faire ».

## 2. Les 4 lots

1. **Ménage des documents** : statuts et cases des specs livrées, branches de documentation à ramener, promesses retirées (section 3, lot 4).
2. **Défauts notés, non corrigés** : soulèvement `lc-lift` (mouvement réduit, thème sombre), focus au toucher, saisie de date partielle, alignement des lignes du menu, petits défauts relevés dans les écarts des specs.
3. **Saisie en tableau** : emplacement de fichier, carte cliquable, erreur de formulaire, total visible, texte libre, retrait dans une liste.
4. **Outillage** : tests de mouvement restants, contrôle d'accessibilité de Storybook, nettoyages de tests.

## 3. Décisions de l'utilisateur (2026-12-03)

Questions posées en mots simples ; réponses rapportées telles quelles.

### Lot 3, saisie en tableau
- **Total** (« le total doit-il rester toujours visible à l'écran pendant qu'on fait défiler, ou suffit-il qu'il soit en bas de la liste ? ») : **« Toujours visible »**.
- **Texte libre dans `lc-combobox`** (« doit-on pouvoir taper une valeur qui n'est pas dans la liste ? ») : **« C'est en options à activer ou non »**. Option générique, éteinte par défaut.
- **Erreur de formulaire** (« qui fait secouer le champ en erreur, et ouvrir la carte, défiler jusqu'à lui ? ») : **« Le kit tout seul mais les validator c'est l'application qui les donne non? »**. Oui : l'application donne les règles de validation ; le kit montre seul le contour, le message, la secousse, ouvre la carte et défile jusqu'à la première erreur.
- **Refus d'un fichier** (« la ligne reste « Manquant » avec la raison en rouge dessous, comme dessiné ? ») : **« Oui, comme dessiné »**.
- **Icône seule ou mot écrit sur « Déposer » / « Remplacer »** : **« Encore une fois c'est spécifique ça »**. Lu comme : réglage de l'application, pas un choix du kit.
- **Retrait dans `lc-list-editor`** et **composant `lc-file-slot` à part** : l'utilisateur ne comprend pas sans images (« Il faut que tu me donnes des exemples, des images, car je comprends pas » ; « c'est du métier ça non? »). **À reposer avec des images**, sans exemple de métier.
- **Reposé avec des images** (page « Questions en images » : `lc-list-editor` actuel et maquette avec corbeille ; `lc-file-upload` actuel et dessin F2b), réponse mot pour mot : « Alors oui, par contre, il faudrait rajouter cette fonctionnalité de retrait pour la liste. Par contre, pour le déplacement, il faudrait faire un peu comme ce que fait Kendo. C'est des sortable lists. Et donc, c'est beaucoup mieux. Car là, on est obligé de cliquer sur les petits points pour déplacer, alors qu'en fait, on aimerait déplacer toute la tuile n'importe où. Tu peux regarder sur le site de Kendo comment c'est fait. Et pour la deuxième question, Oui, on pourrait faire un composant, je ne sais pas comment on pourrait l'appeler génériquement, mais oui. »
  - `lc-list-editor` : option de retrait (éteinte par défaut, refus expliqué par ligne) ; **déplacement par la tuile entière**, à la façon du Sortable de Kendo UI, au lieu de la seule poignée.
  - Référence Kendo UI : le site de l'éditeur ne répond pas depuis la session ; lu dans le paquet npm `@progress/kendo-angular-sortable` 27.0.0 (types et code). L'élément entier se déplace, sans poignée ; un appui sur un élément interactif (lien, champ, bouton) ne lance pas le déplacement (`allowDrag`) ; au clavier, flèches pour aller d'un élément à l'autre, Ctrl + flèche pour déplacer ; options : éléments désactivés, zones de transfert entre listes, animation, gabarit d'emplacement ; au toucher, le déplacement part dès l'appui (`preventDefault`), ce qui empêche de faire défiler en glissant sur les éléments.
  - Question (« au doigt sur téléphone : la tuile se déplace dès qu'on pose le doigt, ou après un appui court d'environ un tiers de seconde ? ») : **« Après un appui court »**. À la souris, départ immédiat ; au doigt, appui court puis déplacement, le glisser sans attendre fait défiler ; le délai est un réglage. Le clavier actuel du kit (Espace puis flèches, Alt + flèche) est gardé.
  - Composant à part pour l'emplacement de fichier : accepté ; nom générique proposé par la session : `lc-file-slot` (« emplacement de fichier »).

### Lot 2, défauts
- **Focus au toucher** (« on corrige pour qu'il n'y ait plus de contour au doigt, le clavier le garde ? ») : **« Corrige et de manière générale le dialog doit se fermer lorsqu'on clique en dehors »**. Deux choses : pas d'anneau au doigt ; toute fenêtre ou tout panneau du kit (`lc-dialog`, `lc-sheet`…) se ferme au clic ou au toucher en dehors.
  - Portée de la correction de l'anneau (commit `e8abee8`) : `lc-sheet` et `lc-dialog`, les deux seuls endroits où le kit donnait lui-même le focus à un bouton à l'ouverture. Ailleurs, l'anneau est dessiné par `:focus-visible` (65 règles), que le navigateur ne montre pas après un toucher ; les champs de saisie gardent leur contour au toucher, comme partout. Non vérifié sur un iPhone réel.

- **Saisie de date, chiffre impossible** (règle validée auparavant, reposée) : réponse d'abord « C'est quoi le comportement naturellement des autres picker de date ? » ; après la vérification sous Chromium (le champ natif ramène au maximum et avance), **« Garder la règle du kit »**.

### Cadre de l'application
- **Couleurs de la barre du haut** (Q1 de `2026-12-cadre-couleurs-d-entete.md`) : **« Ben c'est du style non? C'est purement du thème normalement »**. Les couleurs de l'en-tête viennent du thème (jetons de composant `--lc-shell-header-*`, repli sur `sys`) ; tout ce que l'en-tête contient suit seul ; l'application n'écrit plus de style. Q2 (barre de page sous l'en-tête) : réponse illisible (« So ») ; **à reposer**. En attendant, la barre garde le comportement d'aujourd'hui (elle suit l'en-tête) : spec v3, sections 1.2 et 4.
- **Menu à sous-rubriques (S1 à S11) et menu en place (S1, option éteinte par défaut)** : **« Validé tel quel »**. Sujets fermés.

### Lot 4, outillage
- **Versions numérotées publiées (release-please)** : **« Pas maintenant »**. Promesse retirée de `CLAUDE.md` et des specs.
- **Tests lancés par GitHub à chaque envoi** : **« Non, on les lance nous »**.
- **Tests de captures au pixel et contrôle du CSS (stylelint)** : **« Retirer du plan »**.
- **Vitrine Storybook sur GitHub Pages** : **« Pas besoin »**. Promesse retirée ; le workflow `storybook-pages.yml` est à retirer ou à laisser inactif (à trancher au lot 1, le plus petit changement).

## 4. Validation de fin de lot (2026-12-04)

Neuf passes complètes de `node tools/qa/run.mjs --rebuild` (toutes les suites : unitaires, statiques, outils, navigateur, fidélité, vitesse), en trois séries de trois, chacune à une version figée. Entre deux séries, seuls les défauts trouvés par la série ont été corrigés.

| Série | Version | Passes | Résultat | Suite donnée |
| --- | --- | --- | --- | --- |
| 1 | `121db28` | 1, 2, 3 | `snippets` rouge 3 fois ; `outils` rouge 2 fois ; `page-transitions` rouge 1 fois | Défaut réel : le code affiché de quatre stories ne compilait pas (`a05624f`, `5e2bf84`) ; le banc s'arrêtait au premier fichier fautif (`9c94c4c`, `cc49441`). Défaut de test, hérité de `main` : les tests des jetons réécrivaient un dossier partagé (`bce19d5`). Défaut de banc : relevé pris trop tôt sous mouvement réduit (`bce19d5`). |
| 2 | `9c94c4c` | 4, 5, 6 | 4 et 6 toutes vertes ; passe 5 : `page-header` rouge sur 1 contrôle | Défaut de banc : l'attente était déjà vraie avant le changement (`91550db`). Le produit était correct. |
| 3 | `91550db` | 7, 8, 9 | 8 et 9 toutes vertes ; passe 7 : `unit` rouge (1 test sur 3 260) et `file-slot` rouge (1 contrôle sur 34) | Voir ci-dessous. |

Les deux rouges de la passe 7, vus une seule fois en neuf passes :

- `unit` : `packages/angular/overlay/src/toggletip/toggletip.acceptance.spec.ts:105` (CA-K2-2) attend qu'aucun élément `[role="status"]` ne soit dans le document et en trouve un, vide et masqué. Le dossier `toggletip` n'est pas modifié par la branche.
- `file-slot` : `CA-19 axe 1280 px default` : exception du banc « Axe is already running », pas une violation d'accessibilité relevée.

Verdict de `qa-engineer` (2026-12-04) : **NO-GO** pour la fusion, selon la règle du dépôt (un rouge, même instable, l'empêche). Les deux rouges, relancés seuls, ne sont pas reproduits : 0 échec en 36 lancements (`toggletip` seul 8 fois, puis 4 fois sous charge ; suite unitaire entière 3 fois ; banc `file-slot` 8 fois en mode `axe`, 8 fois entier, 5 fois sous charge). Aucun défaut du produit n'est établi.

- `toggletip` : cause non établie. Le test cherche `[role="status"]` dans tout le document et voit sans doute la région d'un autre fichier de test restée là (`list-editor.component.ts` et `file-upload.component.ts` posent cet élément). Non vérifié sur `main`.
- `file-slot` : cause probable, lue dans le code et non reproduite : Storybook lance son propre contrôle d'accessibilité (`@storybook/addon-a11y`, `.storybook/main.ts:33`) et le banc lance le sien sans attendre la fin du premier.
- Pour lever le NO-GO : faire attendre le banc ; trouver la fuite du test `toggletip` ou limiter sa recherche à son propre montage (test d'acceptation : décision à prendre) ; puis trois passes vertes de suite à la version finale.

Autres contrôles à `91550db` : l'application voisine, sur un clone neuf, se construit et ses tests passent (2 007 et 197) ; `scripts/check-tests-not-weakened.sh origin/main` est vert. Le contrôle de vitesse (CA-6 de la vitrine, seuil de 500 ms) est vert aux neuf passes (médianes de 382 à 443 ms) ; il a été mesuré au-dessus du seuil plus tôt le même jour, sur la branche comme sur `main` : le seuil reste une question à l'utilisateur.

Conséquences :

- **Pas de fusion sans accord** : la règle de fusion sans demande vaut « si tout est bon » ; une passe rouge sur trois à la dernière version ne le permet pas. La demande de fusion est ouverte avec ces preuves.
- `2026-12-tests-mouvement.md`, CA-1 et T6 (« trois passages de suite, mêmes verdicts ») : non tenus, aucune des trois séries n'a trois passes identiques ; cases laissées ouvertes.
- Non vérifié nulle part : Safari et WebKit, iPhone réel, pavé tactile réel, lecteur d'écran.

### Séries suivantes (depuis `91550db`) et verdict final (2026-12-04)

Mêmes passes complètes (`node tools/qa/run.mjs --rebuild`), chaque série à une version figée. Les passes de cette partie sont numérotées dans leur série.

| Série | Version | Passes | Résultat | Cause établie, commit qui corrige |
| --- | --- | --- | --- | --- |
| 4 | `f8945bf` | 2 | `outils` rouge 2 fois ; `perf` rouge 1 fois (médiane 542 ms) | `outils` : le spec de `lc-file-upload` avait été modifié, la garde CA-C5 l'exige à l'identique ; corrigé par `1af7df5`. `perf` : voir série 5. |
| 5 | `1af7df5` | 3 | `perf` rouge 3 fois (médianes 562, 567, 500 ms, seuil 500 ms) | Le seuil absolu de 500 ms dépend de la machine : médianes de 382 à 443 ms aux neuf premières passes, de 500 à 567 ms ici, sans changement du composant. Critère changé en rapport à une référence mesurée sur la même page, avec l'accord de l'utilisateur (`5cbef2c`, `d4e2c1d`, `58dfa14`). |
| 6 | `58dfa14` | 3 | 1 et 2 vertes ; passe 3 : `motion` rouge, contrôle CA-2 « mouvement réduit, ouverture » (relevé `[3,3,3,3,3,3,3,3]`) | Le contrôle exigeait les lignes dans les 6 premières images, donc du temps réel. Sans animation, les lignes sont arrivées plus tard : défaut de test. Corrigé par `b34f6ea`, puis `66aa81e` (état de départ relevé avant l'action). |
| 7 | `66aa81e` | 3 | 1 et 3 vertes ; passe 2 : `ios-motion` rouge, `CA-H2 section ouverture` (`visibility: hidden`) | Le relevé lisait la visibilité à la première image, parfois à 0 ms, où la transition de `visibility` vaut encore `hidden`. Défaut de test ; le composant est correct. Corrigé par `2195bc4`, écart écrit par `28ee0ac`. |
| 8 | `28ee0ac` | 3 | 1, 2 et 3 vertes : 51 suites sur 51 chaque fois, 0 KO | Aucune. |

Preuves de la série 8 (journaux hors dépôt, dossier du banc) : `HEAD` = `28ee0ac` vérifié par le lanceur avant chaque passe ; `unit` : 208 fichiers, 3 253 tests passés, 7 ignorés (hérités, `check-tests-not-weakened.sh origin/main` vert), 0 échec, aux trois passes ; `perf` : médianes 558, 604 et 629 ms contre des références de 240, 272 et 267 ms, soit 2,33, 2,22 et 2,36 fois (seuil 3 fois), pire passe 709 ms au plus (garde-fou 1 000 ms) ; `motion` et `treegrid` : les quatre contrôles CA-2 « mouvement réduit » verts aux trois passes ; `ios-motion` : les trois lignes `CA-H2 … ouverture` vertes aux trois passes. Contrôle complémentaire : cinq tours des 44 suites en navigateur (`--only`, sans reconstruction) sur `2195bc4`, tous verts ; `28ee0ac` n'en diffère que par une phrase d'une spec. Contrôles rapides relancés au verdict : 136 tests des outils verts, 210 tests des jetons verts, `criteres.mjs --check` vert, `catalogue:check` vert, `check-tests-not-weakened.sh origin/main` vert.

Les trois changements de mesure, jugés par `qa-engineer` :

- **Vitesse du grand tableau (CA-6 mouvement, CA-K3.5 tableau de bord)** : acceptable, décidé par l'utilisateur. Détecte encore un tableau plus de trois fois plus lent que la référence de la même page, et toute passe au-dessus de 1 000 ms. Ne détecte plus : une lenteur absolue sous 1 000 ms, ni une lenteur qui touche aussi la référence. Le texte « 500 ms » des deux critères n'est plus prouvé tel quel ; les specs portent le nouveau texte. Marge mesurée : 2,2 à 2,4 fois pour 3.
- **Mouvement réduit, CA-2 (quatre contrôles)** : acceptable. Détectent encore toute animation, toute ligne sortante et toute valeur intermédiaire du nombre de lignes. Ne détectent plus une apparition tardive faite en une étape et sans animation (angle mort écrit dans `2026-12-mouvement-complements.md`).
- **`CA-H2 ouverture` à 1 ms** : acceptable, écart n° 15 de `2026-11-mouvement-ios.md`. Prouve « visible dès le début de l'ouverture ». Ne prouve plus « visible à la toute première image » : une région encore masquée pendant une image seulement ne serait pas vue. Le texte du critère est écarté dans l'écart écrit.

**Verdict : GO** pour la fusion, sur ce que le testeur a lu et relancé : trois passes complètes vertes de suite à la version finale, aucun test désactivé ni assoupli dans le diff, tous les critères cochés prouvés, sous réserve des points ci-dessous. L'accord de l'utilisateur reste nécessaire.

- Vérification de l'application consommatrice sur clones neufs à `28ee0ac` (faite par la session principale après ce verdict) : construction du kit, installation, contrôle du thème, construction de l'application et tests (2 007 et 197 passés, 0 échec), tous verts.
- `2026-12-tests-mouvement.md`, CA-1 et T6 : tenus au vu des trois passes de la série 8 (mêmes verdicts, aucun KO, y compris `axe-autres`) ; « chaque suite seule » est couvert par les cinq tours de `--only`.
- Rectification de la session principale, 2026-12-04 : la case CA-1 reste ouverte. Ses trois passages de suite sont tenus. « Chaque suite seule » n'a pas été lancé tel quel : les cinq tours de `--only` font tourner 44 suites en navigateur ensemble, et `unit`, `statique`, `outils`, `axe`, `axe-autres`, `snippets` et `controls` n'ont tourné que dans les passes complètes.
- Fusion, 2026-12-04 : faite sous la règle permanente donnée par l'utilisateur (fusionner sans nouvelle demande quand tout est vert). Le changement de mesure du temps (CA-6, CA-K3.5) a son accord. Les changements de mesure de CA-2 (mouvement réduit) et de `CA-H2 ouverture` lui ont été signalés, sans réponse de sa part au moment de la fusion : ils peuvent être défaits par une nouvelle demande de fusion.

Non vérifié :

- Safari et WebKit, iPhone réel, pavé tactile réel, lecteur d'écran.
- Une autre machine : toutes les passes ont tourné sur la même, dont la vitesse a varié d'une série à l'autre.
- La source de la région `status` laissée par un autre fichier de test : le test du toggletip (CA-K2-2) est limité à son conteneur d'overlay, la fuite n'a pas été trouvée. Le test passe, la cause reste inconnue.
- Les journaux des séries 4 à 8 sont hors dépôt ; seuls les résumés ci-dessus sont versionnés.

## 5. Reste à faire, tenu à jour (depuis le 2026-12-12)

Liste des défauts et des points « non vérifié » trouvés en route (règle de `delivery-workflow`). Ils ne se lancent pas sans l'accord de l'utilisateur. Une ligne retirée quand elle est faite ou abandonnée, avec la raison.

### En pause (2026-12-27, arrêt demandé)
Reste à faire, dans cet ordre :
- `lc-event-calendar`, semaine et jour : corrections posées mais non validées : suite `event-calendar` KO sur un cas (CA-22 à 1280 px, vingt blocs à la même heure), relecture et verdict à faire ; ne pas reprendre dans une application avant.
- `lc-thumbnail` et la visionneuse : essais ciblés verts et relecture faite ; verdict `qa-engineer` non rendu. `lc-code-input` `fullWidth` : relecture indépendante non rendue.
- Listes plus calmes, livraison A : à moitié faite, casse des essais existants (entrée `chips` retirée), donc gardée à part, non appliquée : `docs/specs/en-cours/listes-plus-calmes-A.patch`, à appliquer sur `743537d3`. Ensuite livraison B (`toolsFrom`, `emptyIcon`).
- « ⋮ » des messages ; vignette refusée qui ne dit pas « Échec de l'envoi ».
- Calendrier : téléphone, zoom, création et déplacement.

### Défauts
- Cartes de `lc-data-table` (spec `2026-12-textes-longs-et-alignement.md`, points ouverts) : valeur d'une colonne `wrap` alignée à droite ; en-tête long qui écrase la valeur ; titre du tableau sur un mot par ligne ; pastille de même teinte qu'une rangée survolée.
- `lc-data-table` avec `chips="never"` : le kit affiche encore « Aucun filtre » (vu dans la maquette Syndeo).
- En-tête de l'application sur téléphone : le titre passe à la ligne (vu dans la maquette Syndeo).
- `lc-data-table` étroit : colonnes « Lots » et « État » serrées sur la liste des structures de la maquette Syndeo (à confirmer : réglage de la maquette ou largeur minimale du kit).
- `lc-description-list` : plus d'espace entre la valeur et le détail dans un `dd` (signalé par copro-ticket, 2026-12-12) ; gêne possible à la lecture à voix haute et au copier-coller.
- Fenêtres de `LcDialogService` (D) : `size` `small`, `medium` et `large` ignoré à l'exécution, car le CDK pose `.cdk-overlay-pane { max-width: 100% }` à même spécificité que `.lc-dialog-panel--*` (`ui-angular.css:274-284`) ; mesuré à 1280 px, 1248 px au lieu de 384 et 576. Vu dans la maquette Syndeo (`maquette/RACCOURCIS.md:25` et `:96`, 2026-12-14). Contournement : sélecteur doublé `.cdk-overlay-pane.lc-dialog-panel--*` dans `coque.css`, et une règle de 40 rem pour une fenêtre.
- `lc-sheet` (D) : ignore `cdkFocusInitial` (le focus va au panneau, `sheet.component.ts:154`), alors que la fenêtre du CDK le suit (`dialog.service.ts:127`). Vu dans la maquette Syndeo (`maquette/RACCOURCIS.md:102`, 2026-12-14). Contournement : l'écran reprend le focus en observant le `<dialog>` interne.
- `lc-sheet` (D) : ne se ferme pas au changement d'adresse, alors que la fenêtre du CDK le fait. Vu dans la maquette Syndeo (`maquette/RACCOURCIS.md:100`, 2026-12-14). Contournement : `close-on-navigation.ts` côté application. Non vérifié : aucune mention de navigation dans `sheet.component.ts`, rendu non mesuré.
- Dialogue présenté en feuille sous 768 px (D, non vérifié) : la hauteur ne suit pas l'écran (`max-height: inherit` de `lc-dialog` ne traverse pas le composant de l'application) et le pied du composant ne reste pas collé en bas, dans la zone sûre. Vu dans la maquette Syndeo (`maquette/RACCOURCIS.md:100`, 2026-12-14). Contournement : hauteur et pied posés dans `coque.css`. Rendu non mesuré ici ; le kit a `lcSheetFooter` pour `lc-sheet` direct, pas pour un composant ouvert par `LcDialogService`.
- `lc-data-table` (D) : le texte `noFilter` (« Aucun filtre. Touchez « Filtres » pour filtrer. », `labels.ts:359`) s'affiche sur ordinateur avec des pastilles toujours affichées, alors qu'il n'y a ni bouton « Filtres » ni écran tactile ; le bouton « Filtres » et la ligne s'affichent aussi quand aucune colonne n'est filtrable. Vu dans la maquette Syndeo (`maquette/RACCOURCIS.md:58` et `:65`, 2026-12-14). Voir aussi le point `chips="never"` ci-dessus. Contournement : la maquette déclare un filtre sur les colonnes de chaque tableau.
- `lc-data-table`, panneau des filtres sur téléphone (D) : le bouton « Afficher 20 demandes » (`showRows`, `labels.ts:317`) passe sur deux lignes. Vu dans la maquette Syndeo (`docs/LISEZ-MOI.md`, puces « Reste à faire » de la maquette, 2026-12-14). Pas de contournement.
- Barre de page (D) : la grille réserve la place de deux boutons à droite (`--lc-shell-header-side`, `app-shell.component.css:3`) même sans actions, donc le titre est étroit (« Nouvelle deman… »). Attendu : colonne de droite seulement pour les actions présentes, titre centré sans sous-titre. Vu dans la maquette Syndeo (`maquette/RACCOURCIS.md:21` et `:66`, 2026-12-14). Contournement : réduction du jeton dans `coque.css`.
- En-tête sur téléphone (D, non vérifié ailleurs) : un retour d'en-tête au libellé long fait passer les boutons de l'en-tête en colonne (règle du shell). Vu dans la maquette Syndeo (`docs/LISEZ-MOI.md`, puce « Comptabilité, lisibilité », 2026-12-14). Pas de contournement.
- `lc-message-thread` (D) : le fil ne reste collé en bas que s'il l'était avant ; une saisie de plusieurs lignes le rétrécit et le décolle (`message-thread.component.ts`, `measureBefore`). Attendu : rester collé en bas quand il rétrécit. Vu dans la maquette Syndeo (`maquette/RACCOURCIS.md:22` (d) et `:81`, 2026-12-14). Contournement : l'écran ramène le fil en bas après un envoi.
- `lc-segmented-control` à côté d'un texte long (D) : le libellé choisi peut être coupé alors que la place existe. Dans une enveloppe (barre, colonne `min-content`), le contrôle descend à la somme des libellés : deux options dans une barre de 500 px, 209 px au lieu de 241, « Par équipe » visible sur 66 px sur 83. Placé directement dans la barre, il rétrécit encore : 118 px, 21 px visibles. Le CSS ne permet pas à l'enveloppe de garder la pleine largeur quand la place existe et de céder sinon. La largeur minimale tient à `minmax(0%, 1fr)`, prouvé sous Chromium seulement : non vérifié sous Firefox et WebKit. Mesures de `QA/Segmented width`, 2026-12-24.
- `lc-segmented-control` (à trancher) : sans la coche, la pastille porte seule le choix, avec un contraste de 1,15:1 contre la piste (thème clair, verre clair) et 1,19:1 (sombre, verre sombre), sous les 3:1 ; relief : 5,8:1 et 7,8:1. `segmented-control.selected-outline` permet à un thème d'ajouter un contour. En contraste élevé et en couleurs forcées, un contour est toujours là.
- `lc-stepper` (D) : pas de jeton pour la couleur de l'icône d'une étape faite (seul `--lc-stepper-done-background` existe, l'icône prend `--lc-sys-color-on-primary`, `stepper.component.css:102-106`). Vu dans la maquette Syndeo (`docs/LISEZ-MOI.md`, puce « Comptabilité, lisibilité », 2026-12-14). Pas de contournement.
- `[lcLongPress]` (D) : l'anneau, dessiné hors du bouton, est coupé en haut dans le contenu de `lc-dialog` et de la feuille au téléphone. Vu sous Chromium, 2026-12-27. Contournement : une marge de 8 px autour du bouton.
- `[lcPageBack]`, page défilée au téléphone (à trancher) : le titre passe dans le bandeau et remplace la marque et ses boutons, avec le retour du cadre (`styles/ui-angular.css`, règles `.lc-shell__title--shown`). Demandé par une application : le bandeau reste entier quand la page porte son retour. Signalé 2026-12-27.
- `lcSplitText` (D) : un très long mot ne passe pas à la ligne (`.lc-split-word { white-space: nowrap }`, `styles/motion.css`) et fait défiler la page de côté à 360 px. Attendu : coupure, au trait d'union de préférence. Signalé 2026-12-27.
- `[lcPageBack]` (à voir) : 60 px entre le bord et le titre avec un retour, 40 voulus ; et une place dans la tête de page pour une action secondaire au téléphone, `[lcPageActions]` l'envoyant plus bas. Signalé 2026-12-27.
- `lc-card` à lien (à voir) : aucun réglage pour ôter le chevron ; la marge se règle déjà par `padding`. Signalé 2026-12-27.
- `lc-description-list` (D) : à 320 px avec le texte à 200 %, une valeur donnée par un modèle peut recouvrir le terme (en `inline`). Vu sous Chromium, 2026-12-27. Contournement : `layout="stacked"` en étroit.
- `lc-menu` (D) : Tab dans un menu ouvert ferme le menu sans rendre le focus à son bouton (`closeRequest(false)`, `menu.component.ts:61`) ; le focus tombe sur la page. Gênant surtout quand le menu est ouvert depuis un panneau `[lcPopover]`, qui reste alors ouvert (Échap le ferme). Attendu : focus rendu au bouton avant que Tab avance. Mesuré sous Chromium, 2026-12-27.
- `data/src/public-api.ts` (D) : le commentaire d'en-tête cite une « pagination » que le point d'entrée n'exporte pas (aucun composant de pagination ni entrée de page dans `data`), ce qui laisse croire qu'elle existe. Vu en cherchant la pagination de `lc-data-table` (cahier de Syndeo, 2026-12-16). Corriger le commentaire, ou ajouter la pagination (voir « Réglages manquants »).
- `lcButton` en chargement, couleurs forcées : le texte, caché par `color: transparent`, est repeint par le système et passe sous l'anneau (vu le 2026-12-24 dans la story `QA/Solid relief`, sans lien avec le relief).
- En-tête sans plaque, recherche ouverte puis fenêtre rétrécie (390 vers 320 px) : le champ commence à -46 px et le début du texte sort de l'écran ; à 700 px, il ne va plus jusqu'au début de la barre. Limite annoncée au § 18 de `2026-12-theme-relief-surfaces.md` ; une borne CSS sur la largeur éviterait le texte coupé.
- En-tête sans plaque : son voile dépasse de 16 px sur le haut du volet latéral, et du menu s'il n'est pas `navSticky` (`app-shell.component.css`, `.lc-shell__header::before`) ; leur bord supérieur est légèrement délavé, à peine visible en clair.
- `data-table.stories.ts` et `activity-feed.stories.ts` : vocabulaire métier dans les exemples de ces deux fichiers, contraire à la règle de généricité.

### Réglages manquants vus dans la maquette Syndeo (B)
Chaque ligne : le manque, la preuve (fichier et ligne de la maquette Syndeo, date de lecture), le contournement. Réglages génériques de la revue du 2026-12-14 (`docs/maquettes/cahiers/assemblages-et-kit-2026-12-14.md` du dépôt Syndeo, D599), revérifiés dans le code du kit à `b45db2dc`. Ce qui a un sens métier reste un assemblage dans l'application.
- `a[lcCardLink]` : position du chevron réglable (centré ou en haut) ; il est centré et sa place est réservée à droite du texte (`card.component.css:37-47`), ce qui coupe les titres d'une grande tuile. Preuve : `maquette/RACCOURCIS.md:12`, 2026-12-14. Contournement : sélecteur sur `.lc-card__chevron` dans `coque.css`.
- `lc-data-table` : seuil de passage en cartes réglable, ou colonnes qui se masquent selon la largeur ; le seuil est fixé à 768 px (`data-table.component.ts:29`). Preuve : `maquette/RACCOURCIS.md:14`, 2026-12-14. Contournement : `BreakpointObserver` côté application, colonnes retirées entre 768 et 1279 px.
- `lc-data-table` : pagination ou « voir plus » en cartes ; aucune pagination dans `data-table.component.ts`, le compteur dit « 10 résultats » quand l'application coupe. Preuve : `maquette/RACCOURCIS.md:101`, 2026-12-14. Contournement : source enveloppée pour rendre dix cartes avec un bouton « Voir plus ».
- `lc-data-table` : `selectable` avec `isRowSelectable`, que `lc-table` a déjà (`table.component.ts:137`). Preuve : `docs/maquettes/cahiers/maquette-comptabilite-tranche-2.md:239` du dépôt Syndeo, 2026-12-14. Contournement : `lc-table` sans filtre de colonne.
- `lc-table` en `cards` : prise en charge de `groupBy` et de `footer`, aujourd'hui ignorés avec un avertissement (`table.component.ts:29`). Preuve : `docs/maquettes/cahiers/maquette-par-rubrique-comptabilite.md:168` du dépôt Syndeo, 2026-12-14. Contournement : aucun groupe ni pied en cartes.
- `lc-kpi-card` : entrée `size` (`compact`) et taille du chiffre réglable ; `layout` existe, pas `size` (`kpi-card.component.ts:93`). Preuve : `maquette/RACCOURCIS.md:26`, 2026-12-14. Contournement : rembourrage posé sur l'hôte et jeton local `--lc-sys-font-size-3xl`.
- Toasts en pile, le plus récent devant (`DESIGN.md` n° 66) : aujourd'hui en colonne, le plus récent en bas ; demande une autre mise en page et un autre mouvement, écartée de `2026-12-duree-des-toasts-et-retour-de-page.md`.
- `lc-kpi-card` : `themeColor="info"` ; `LcThemeColor` n'a pas `info` (`core/types.ts:2`). Preuve : `docs/LISEZ-MOI.md` du dépôt Syndeo, puce « Comptabilité, lisibilité », 2026-12-14. Contournement : tuile neutre.
- `lc-grid` : clé `base` dans `columns` à côté de `sm`, `md`, `lg` et `xl` ; avec un objet, `base` vaut toujours `null` (`space.ts:14-17`). Preuve : `docs/LISEZ-MOI.md` du dépôt Syndeo, puce « Comptabilité, lisibilité », 2026-12-14. Contournement : 2 colonnes à 358 px posées par CSS.
- `lc-list-editor` : réglage pour masquer l'interrupteur d'activation, toujours rendu hors lignes verrouillées (`list-editor.component.ts:234`) ; `removable` existe déjà. Preuve : `maquette/RACCOURCIS.md:17`, 2026-12-14. Contournement : une ligne champ et bouton de retrait par élément, sans `lc-list-editor`.
- `LcDialogService.confirm` : réglage du focus initial (`initialFocus`, par exemple sur « Annuler » pour une action qui sort vers l'extérieur) ; `LcConfirmOptions` n'a pas ce champ, le kit a `lcDialogInitialFocus` pour les dialogues à gabarit. Preuve : `maquette/RACCOURCIS.md:50`, 2026-12-14. Contournement : le focus part sur le premier bouton, accepté.
- `lc-app-shell` : donnée de route « page à hauteur fixe » (le document ne défile pas, le fil défile, la saisie reste en bas), dans le style de `LcRouteData` (`page-nav.service.ts:13-18`). Preuve : `maquette/RACCOURCIS.md:22` (a), 2026-12-14. Contournement : trois règles `:has()` dans `coque.css`.
- `LcRouteData` : donnée de route qui cache le retour du bandeau sur téléphone, à côté de `lcPageTransition`, `lcOwnFocus` et `lcTabbar`. Preuve : `maquette/RACCOURCIS.md:24` (a), 2026-12-14. Contournement : règle `:has(app-back-link)` dans `coque.css`.
- Barre de page : une page de premier niveau sans barre du bas cède aussi l'en-tête du cadre à sa barre de page, avec un retour explicite possible. Preuve : `maquette/RACCOURCIS.md:66`, 2026-12-14. Non vérifié dans le code du kit. Contournement : lien local « ‹ Structures » et barre du bas gardés.
- `lc-stepper` : forme compacte selon la largeur du conteneur, pas de l'écran ; `compact: 'auto'` suit un `@media (max-width: 767.98px)` (`stepper.component.css:232`). Preuve : `maquette/RACCOURCIS.md:71`, 2026-12-04, et les 8 ronds de l'assistant à 360 px (`docs/LISEZ-MOI.md`, 2026-12-14). Contournement : `lc-stepper` vertical dès que le volet est ouvert. Le débordement des 8 ronds est corrigé (2026-12-24 : deux rangées quand les cibles ne tiennent pas) ; reste la forme compacte selon le conteneur.
- Coupe d'étiquette (`lcTruncate`) : nombre de lignes réglable (deux lignes pour un nom de document) ; la coupe est sur une ligne (ADR 0016). Preuve : `maquette/RACCOURCIS.md:104`, 2026-12-14. Contournement : `-webkit-line-clamp` et `title`.
- `lc-data-table` : entrée `density` (`compact`) ; `lc-table` l'a déjà (`table.component.ts:242`, classe `lc-table--compact`), pas `lc-data-table` (aucune occurrence de `density` dans `data-table.component.ts` ni son gabarit). Huit colonnes ne tiennent pas dans 990 px. Preuve : `docs/maquettes/cahiers/maquette-comptabilite-tranche-3.md:350` et `:363` du dépôt Syndeo, 2026-12-16. Contournement : icône retirée, `wrap: true` et `minWidth` sur les colonnes (déjà possibles), boutons de ligne carrés.
- `lc-data-table` en cartes : réglage pour ne pas rendre la ligne d'une cellule vide ; un gabarit `lcCell` qui ne rend rien laisse l'étiquette (`td::before`, `data-table.component.css:467`) devant une valeur absente, et une colonne d'action vide ouvre la carte sur une ligne vide. Preuve : `docs/maquettes/cahiers/maquette-comptabilite-tranche-3.md:351` et `:375`, 2026-12-16. Contournement : le gabarit rend lui-même un tiret ; colonne d'action en `show: 'cards'` ou `'table'` selon le cas.
- `lc-combobox` : valeurs multiples (`value` est une seule valeur, `CATALOGUE.md:90`) ; comportement générique d'un choix de plusieurs éléments dans une liste cherchable. Preuve : `docs/maquettes/cahiers/maquette-comptabilite-tranche-3.md:376` du dépôt Syndeo, 2026-12-16. Contournement : écran non écrit. À décider : réglage de `lc-combobox` (pastilles retirables) ou composant voisin.
- `lc-message-composer` et `lc-message-thread` : refaire leurs vignettes sur `lc-thumbnail` (poids, progression et « Réessayer » en contenu libre) ; touche des jetons publics (`message-composer.thumb-*`, `remove-size`). Reporté par `2026-12-visionneuse-et-vignette.md`.
- Visionneuse d'images : zoom propre (déplacement, clavier, conflit avec le balayage) ; aujourd'hui, celui de la page.
- Toasts (`lc-toast-outlet`, à la racine) : cachés par tout `<dialog>` modal (`lc-sheet`, visionneuse) ; seuls les panneaux CDK suivent.

### Non vérifié
- Visionneuse d'images et `lc-thumbnail` (2026-12-27) : Safari, vrai iPhone (pincement, zones sûres, balayage), Firefox, retour du système Android, VoiceOver, TalkBack, NVDA. Contrôlé sous Chromium seulement.
- Textes longs : WebKit et Safari (WebKit absent du conteneur), VoiceOver, vrai téléphone, thèmes verre et sombre.
- Relief : étiquettes creusées, avatar de l'en-tête, appui bref et pastille en trois morceaux pendant le trajet : WebKit, Safari et Firefox, vrai téléphone (attente avant `:active` au doigt, fluidité du trajet), droite à gauche.
- En-tête sans plaque et recherche au téléphone : WebKit et Safari, ouverture réelle du clavier sur iPhone (le focus est donné pendant l'appui, condition vérifiée sous Chromium seulement), Firefox, vrai téléphone.
- `[lcLongPress]` (2026-12-27) : Safari et vrai iPhone (loupe, menu système, `click` tardif), VoiceOver, TalkBack, NVDA, JAWS, commande vocale et contrôle de sélection (un outil qui imite un vrai doigt ne peut que voir « Maintenir appuyé »). À lever sur appareil avant d'en faire la seule voie d'une suppression.
- `lc-toast`, trait du temps restant (2026-12-27) : mouvement réduit, contraste forcé et droite à gauche dans un navigateur ; au doigt, un appui sur le toast peut arrêter la minuterie (`mouseenter` émulé) sans arrêter le trait.
- `[lcPopover]` (2026-12-27) : Safari, vrai téléphone, annonce du panneau par un lecteur d'écran.
- `lc-code-input` (2026-12-26) : Safari, vrai iPhone et Android (code proposé par le clavier, menu Coller, composition), gestionnaire de mots de passe, lecteur d'écran. À lever sur un vrai téléphone avec un code reçu par SMS.
- `lc-message-thread`, `caption` et `actionLabel` (2026-12-26) : Safari, Firefox, vrai téléphone, annonce de « Vu » par un lecteur d'écran (zone `role="log"`).
- Essais liés à la date réelle (relevés le 2027-01-01, jamais vus en échec) : au passage de minuit, `date-range-input.acceptance.qa.stories.ts` (« 7 derniers jours »), `date-input-panel.acceptance.qa.stories.ts` et `date-input.stories.ts` (jour lu avant le rendu).
- Mouvement de fin décembre (2026-12-31 : zoom de l'agenda, déplacement d'un événement, carte qui devient sa page, `pageEntry`) : Safari, Firefox, vrai téléphone, droite à gauche à l'écran, lecteur d'écran. Contrôlé sous Chromium seulement.
- `lc-event-calendar` (2026-12-27) : Safari, vrai iPhone (voile au doigt, glissement, texte agrandi), VoiceOver, TalkBack, NVDA et JAWS (grille, barres sur plusieurs jours, boutons masqués), commande vocale. Contrôlé sous Chromium seulement.
