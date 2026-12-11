# Spec : Textes longs et alignement (texte coupé par défaut, modèles de contenu, lignes alignées)

- **Statut** : Validée par l'utilisateur le 2026-12-11
- **Auteur** : session principale, avec l'utilisateur
- **Date** : 2026-12-11
- **ADR liés** : ADR-0010 (réglages groupés), ADR-0011 (mouvement), ADR-0009 (cible Baseline 2024)

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** (2026-12-11, en regardant la maquette Syndeo) : « souvent il n'y a pas grand-chose qui est aligné, notamment les pastilles. Et en fait, il faudrait toujours que ce soit harmonisé, quitte à gérer les ellipsis, mais il ne faut pas qu'une organisation par tuile ou quelque chose comme ça soit désorganisée parce qu'on a un texte qui est trop long, c'est-à-dire wrappé. Et donc toujours avoir un ellipsis et avec soit automatique, soit au survol, avoir le texte qui défile. »
- **Question de l'utilisateur sur les modèles** : « Ben je pense aux carte, normalement c'est comme kendo et il y a des directive a mettre pour faire les template non? ». Réponse vérifiée dans le kit : les cartes ont déjà leurs emplacements (`lc-card-header`, `[lcCardActions]`, `[lcCardFooter]`, `a[lcCardLink]`) ; `lc-table` a `lcCardTitle`, `lcCardSummary`, `lcCardAction` ; `lc-data-table` a `lcCell`. Il manque un modèle à `lc-description-list` (données seules aujourd'hui). La pratique Kendo (modèles par `ng-template` et directive) est citée de mémoire, non revérifiée : la page de documentation n'a pas pu être lue.
- **Besoin en trois phrases** : Dans les tuiles, cartes, lignes de liste et de tableau, pastilles, onglets et en-têtes, un texte trop long passe aujourd'hui à la ligne et décale la rangée. Le kit doit couper ces textes sur une ligne avec « … », les faire défiler (au survol sur ordinateur, tout seul une fois sur téléphone), et garder pastilles, boutons et hauteurs alignés. Les paragraphes et messages continuent de passer à la ligne.
- **Décisions de l'utilisateur** (2026-12-11) :
  1. Règle écrite dans le skill `ui-kit` et l'agent `ui-ux-designer` (fait, dépôt `project-template`, branche `claude/regle-textes-longs`).
  2. Périmètre : **le lot du kit complet** (tous les composants listés en 5.4), pas seulement les cartes.
  3. Défilement : **survol sur ordinateur, automatique sur tactile**. Sur ordinateur, le texte défile au survol ou au focus clavier. Sur téléphone, il défile tout seul une fois quand il apparaît à l'écran, puis s'arrête. Avec « réduire les animations », rien ne bouge et le texte entier est dans `title`.
  4. `lc-data-table` sur ordinateur : **couper par défaut**, `wrap` par colonne pour passer à la ligne (question 1 de la section 12).
  5. Menus déroulants (`lc-menu-item`) : **laissés à la ligne** (question 2 de la section 12).
  6. Spec validée, code lancé (T1 à T7).
- **Contrat public** : changement de comportement par défaut de plusieurs composants et nouvelles entrées. Phase de développement : pas de rétrocompatibilité, les consommateurs (copro-ticket, maquette Syndeo) sont corrigés dans la même passe.

## 1. Contexte et problème
Inventaire du kit (branche principale, 2026-12-11, lecture seule) :
- Aucun composant n'utilise `lcTruncate` ; la directive existe (`src/lib/truncate/truncate.directive.ts`), déclencheurs `hover` et `visible`, défaut `hover` (jeton `truncate.trigger`, `packages/tokens/src/components/motion.tokens.json:269-274`). Sur tactile, `hover` ne défile jamais.
- `lc-card-header` : titre et sous-titre passent à la ligne (`layout/src/card/card-header.component.css:1-6`).
- `lc-description-list` : aucune coupure ; la ligne en ligne est un flex aligné sur la ligne de base (`data/src/description-list/description-list.component.css:22-27`) ; l'action est en `align-self: center` (l. 89-92), d'où le décalage vu dans la maquette ; pas de `min-width: 0` ; pas de modèle de valeur.
- `lc-kpi-card` : le libellé passe à la ligne.
- `lc-data-table` : tableau en `table-layout: fixed` (l. 183), colonnes réglées par `width` et `minWidth` (`data-table-model.ts:35-37`) : une cellule peut donc être plus étroite que son texte, et « … » fonctionne sans entrée nouvelle de largeur ; cellules en `overflow-wrap: anywhere` (l. 210) ; titre de la vue en cartes non coupé (l. 474-478).
- `lc-table` (bureau) : cellules déjà sur une ligne (`white-space: nowrap`, `table.component.css:65`), le tableau défile de côté dans sa zone. `lc-tree-table` : aucune règle, les cellules passent à la ligne.
- Contrat de colonne : `LcColumnBase` (`table/table-model.ts:7-19`) est commun à `lc-table` et `lc-data-table` ; `minWidth`, `show`, `filter` sont propres à `LcDataColumn`.
- Déjà sur une ligne : `lc-timeline-bar` (étiquettes), barre d'onglets et en-tête de l'`lc-app-shell` (coupés), `lc-tabs`.
- `lc-table` en cartes : titre à la ligne (`data/src/table/table-cards.css:277-281`) ; le résumé est déjà coupé (l. 282-288).
- `lc-segmented-control` : libellés à la ligne.
- `lc-badge` : coupé seulement en mode `status` (`feedback/src/badge/badge.component.css:188-193`), sinon il déborde.
- `lcNavItem` : libellé à la ligne exprès (`navigation/src/nav-list/nav-item.component.css:48-50`, commentaire « Passe à la ligne : le texte entier reste lisible au clavier et au toucher ») ; la pastille n'est pas `flex: none`. Ce choix n'est pas une décision écrite de l'utilisateur (absent de `2026-12-sous-rubriques-du-menu.md`) ; sa raison tombe avec le déclencheur `auto` (défilement au clavier et au toucher). Il est inversé ici.
- `lc-activity-feed` : titre à la ligne.
- `lc-grid` : les cellules s'étirent (grille CSS), mais `lc-card` est `display: block` sans hauteur : deux cartes d'une rangée n'ont pas forcément la même hauteur. À vérifier en T2.
- Déjà bons : titre de `lcPageHeader` (coupé, `lcMarquee`), `lc-tabs` (une ligne, bande qui défile).

## 2. Objectifs
- Un texte d'étiquette (titre de carte, terme, valeur courte, libellé, pastille) tient sur une ligne, coupé par « … », dans tous les composants listés en 5.4, sans réglage de l'application.
- Le texte entier reste lisible : défilement (survol ou focus sur ordinateur, une fois à l'apparition sur tactile), `title` avec mouvement réduit, et lecteur d'écran (le texte reste dans le DOM).
- Pastilles, boutons et actions ne changent ni de ligne ni la hauteur de la rangée ; les tuiles d'une rangée ont la même hauteur.
- Un modèle de valeur pour `lc-description-list`, sur le principe des modèles existants (`lcCell`, `lcCardTitle`).
- Un texte long voulu (adresse complète, note) peut passer à la ligne par un réglage explicite.

## 3. Hors périmètre (non-objectifs)
- Les paragraphes et messages : description de `lc-page`, `lc-alert`, `lc-empty-state`, `lc-error-state`, `lc-message-thread`, `lc-toast`, `lc-stepper` (texte d'étape). Ils passent à la ligne.
- `lc-tabs` (déjà une ligne avec bande qui défile) et le titre de `lcPageHeader` (déjà coupé).
- Les menus déroulants (`lc-menu-item`) : laissés à la ligne (décision 5).
- `lc-table` sur ordinateur : déjà une ligne, défilement de côté (choix existant, gardé). `lc-tree-table` : mis au même régime que `lc-table` (une ligne, défilement de côté) dans T6, sans `wrap`.
- Titres de `lc-dialog` et de `lc-sheet` : ce sont des titres de page, comme le `h1` de `lc-page`, ils passent à la ligne.
- Libellés de boutons (`lcButton`) et étiquettes de champs (`forms`) : courts et écrits par l'application ; un bouton ou une étiquette coupés cachent l'action ou la question. Ils passent à la ligne.
- Titre de `lc-disclosure` : contenu projeté par l'application ; elle y pose `lcTruncate` si besoin.
- Coupure sur plusieurs lignes (`line-clamp`) : aucun besoin exprimé.
- Les défauts « Aucun filtre » de `lc-data-table` sans filtre et l'en-tête de page qui passe à la ligne sur téléphone : spec séparée (constatés dans la maquette Syndeo, sans lien avec la coupure).

## 4. Utilisateurs et cas d'usage
- Personne au bureau, souris : survole un titre coupé, il défile ; quitte, il revient.
- Personne au clavier : tabule sur un lien ou un bouton qui contient un texte coupé ; le texte défile au focus.
- Personne sur téléphone : ouvre une fiche ; chaque texte coupé visible défile une fois, puis reste au début avec « … ».
- Personne avec « réduire les animations » : rien ne bouge ; une info-bulle système (`title`) donne le texte entier sur ordinateur ; le lecteur d'écran lit le texte entier.
- Développeur d'application : pose un `lc-description-list` avec un lien ou une pastille dans une valeur, par un modèle, sans recoder l'alignement.

## 5. Solution proposée
### 5.1 Vue d'ensemble
Un seul moteur, `lcTruncate`, posé **par les composants eux-mêmes** sur leurs textes d'étiquette (règle de l'utilisateur : « ce sont les composants qui doivent prendre en charge »). L'application n'ajoute rien. Les réglages restent dans le thème (jetons `truncate.*`), un thème peut couper le mouvement.

### 5.2 Nouveau déclencheur par défaut : `auto`
- `LcTextScrollTrigger` devient `'auto' | 'hover' | 'visible'` ; le jeton `truncate.trigger` passe à `auto`.
- `auto` : si `matchMedia('(hover: hover) and (pointer: fine)')` est vrai, comportement `hover` (survol et focus) ; sinon comportement `visible` en mode `once` (un passage, puis arrêt jusqu'à la prochaine apparition à l'écran). La requête est relue à chaque changement (`change` du `MediaQueryList`), pour les écrans hybrides.
- Focus : quand la directive est posée sur un texte **dans** un élément focalisable (lien de carte, bouton, ligne de tableau), le focus de cet élément déclenche aussi le défilement (aujourd'hui seul `focusin` sur l'élément lui-même compte). La directive écoute `focusin` / `focusout` de l'ancêtre focalisable le plus proche (`closest('a,button,[tabindex]')`), sinon d'elle-même.
- Le clic qui arrête la boucle (`toggle`) ne s'applique pas quand l'élément est dans un lien ou un bouton : le clic garde son action.
- Mouvement réduit : inchangé (aucun mouvement, `title` posé seulement si le texte déborde).

### 5.3 API (entrées publiques nouvelles ou changées)
- `LcTruncateSettings.trigger` : accepte `'auto'`.
- `lc-description-list` :
  - `LcDescriptionItem` gagne `id?: string` (clé du modèle) et `wrap?: boolean` (passe à la ligne au lieu de couper, pour une adresse ou une note).
  - Nouvelle directive `ng-template[lcDescriptionValue]` : `<ng-template lcDescriptionValue="adresse" let-item>…</ng-template>` remplace l'affichage de la valeur de l'élément d'`id` « adresse » ; sans valeur d'attribut, elle s'applique à tous les éléments sans modèle propre. Contexte : `$implicit` = l'élément.
- `LcDataColumn` (propre à `lc-data-table`, pas `LcColumnBase`) : `wrap?: boolean` (défaut faux : une ligne coupée ; vrai : passe à la ligne, comme aujourd'hui). Pas d'entrée de largeur nouvelle.
- `lc-card-header` : aucune entrée nouvelle ; titre et sous-titre coupés.
- Les autres composants : aucune entrée nouvelle, comportement changé.

### 5.4 Interface utilisateur, composant par composant
| Composant | Coupé sur une ligne | Reste à la ligne | Alignement |
|---|---|---|---|
| `lc-card-header` | titre, sous-titre (et libellé du bouton de repli de `collapsible`) | — | actions `flex: none`, centrées sur la ligne du titre |
| `lc-description-list` | terme, valeur (sauf `wrap`), contenu du modèle s'il est du texte | valeur `wrap: true` | pastille et action `flex: none` ; l'action est alignée sur la ligne de la valeur et ne change pas la hauteur de la rangée (cible tactile gardée par une zone qui déborde en marge, pas par la hauteur de ligne) ; `min-width: 0` sur la colonne de texte |
| `lc-kpi-card` | libellé, détail | valeur, si elle ne tient pas (cas rare) | la **valeur n'est jamais coupée ni réduite** (un chiffre coupé ment) : elle reste comme aujourd'hui |
| `lc-badge` | texte, dans tous les modes | — | largeur max réglée par jeton `--lc-badge-max-width` |
| `lc-segmented-control` | libellés | — | segments de largeur égale gardés |
| `lcNavItem`, `lcNavGroup` (libellé d'entrée) | libellé | — | pastille de compte `flex: none` |
| `lc-data-table` (bureau) | cellules texte (sauf colonne `wrap`) ; largeur par `width` et `minWidth` existants (`table-layout: fixed`) | colonne `wrap: true` | — |
| `lc-data-table` (cartes) | titre, valeurs | colonne `wrap: true` | — |
| `lc-table` (cartes) | titre (le résumé l'est déjà) | — | action `flex: none` |
| `lc-activity-feed` | titre | texte d'événement | heure `flex: none` |
| `lc-grid` + `lc-card` | — | — | une carte posée dans une cellule de grille remplit la hauteur de la cellule (rangée de même hauteur) |

Stories : chaque composant touché gagne une story « Textes longs » (données longues, 360 px et 1280 px).

## 6. Cas limites et gestion des erreurs
- Texte qui tient : rien ne bouge, pas de `title`.
- Texte qui change (signal) : la directive remesure (déjà le cas : `MutationObserver`).
- Modèle `lcDescriptionValue` qui contient un bloc (lien + pastille) : la coupure s'applique au premier texte ; la pastille reste entière à droite.
- `id` en double dans `lc-description-list` : avertissement console en développement (`isDevMode()`), le premier modèle gagne.
- `id` d'un modèle sans élément correspondant : avertissement console en développement.
- Liste de 200 lignes de tableau : un `IntersectionObserver` et un `ResizeObserver` par cellule coupée coûtent. Mesure en T6 ; si le coût dépasse le seuil de 9.3, la directive partage un seul observateur par composant (amélioration interne, sans changer l'API).
- Écran hybride (tablette avec souris) : `auto` suit la requête média au moment du changement.

## 7. Sécurité, performance, observabilité
- Sécurité : aucun `innerHTML` ; le modèle passe par `ngTemplateOutlet`. Le `title` est posé par `textContent` (déjà le cas).
- Performance : voir 6 (tableaux longs) ; aucune animation sans débordement ; défilement par `requestAnimationFrame` existant.
- Accessibilité : le texte entier reste dans le DOM (lu par le lecteur d'écran) ; pas d'`aria-label` qui doublerait le texte ; le mouvement respecte `prefers-reduced-motion`. WCAG 2.2.2 (mettre en pause ce qui bouge plus de 5 s) : sur tactile le défilement est un seul passage, sous 5 s pour un débordement normal ; sur ordinateur il ne bouge que sous le pointeur ou le focus.

## 8. Alternatives envisagées
- **Laisser l'application poser `lcTruncate`** : rejeté, contraire à la règle « ce sont les composants qui prennent en charge » ; chaque écran devrait y penser.
- **Passer à la ligne partout et aligner par grille** : rejeté par l'utilisateur (« il ne faut pas … wrappé »).
- **Coupure sur deux lignes** (`line-clamp`) : non demandé ; garde un décalage de hauteur entre tuiles.
- **Défilement en boucle sur tactile** : rejeté, mouvement permanent pénible et contraire à WCAG 2.2.2 ; un seul passage retenu (décision 3).

## 9. Plan de test
- 9.1 Unitaires (Vitest) : déclencheur `auto` selon la requête média simulée ; focus de l'ancêtre focalisable ; clic dans un lien sans arrêt ; modèle `lcDescriptionValue` par `id` et par défaut ; `wrap` ; avertissements en développement.
- 9.2 Navigateur réel (Playwright, Chromium et WebKit) : pour chaque composant de 5.4, avec données longues à 360 px et 1280 px : `scrollWidth > clientWidth` sur le texte, une seule ligne (`getClientRects().length === 1` ou hauteur égale à la ligne), pastille et action sur la même ligne que la valeur (écart vertical des centres < 2 px), cartes d'une rangée de grille de même hauteur.
- 9.3 Performance : `lc-data-table` de 200 lignes et 6 colonnes coupées ; temps de rendu initial comparé à la branche principale, écart accepté ≤ 15 %.
- 9.4 Captures des stories « Textes longs », regardées avant livraison.
- Suite rapide seulement en cours de lot (`npx ng test ui-angular --watch=false` des composants touchés) ; `npm run qa` complet à la fin du lot, avec la PR.

## 10. Critères d'acceptation
- [ ] CA-1 : avec le thème par défaut, sur un appareil à pointeur fin, un texte coupé défile au survol et au focus clavier, et revient au départ en sortie.
- [ ] CA-2 : sur un appareil tactile (sans survol), un texte coupé défile une fois quand il entre à l'écran, puis s'arrête au début avec « … » ; il redéfile à sa prochaine entrée à l'écran.
- [ ] CA-3 : avec `prefers-reduced-motion: reduce`, aucun texte ne bouge et chaque texte coupé porte `title` égal à son texte entier ; un texte qui tient n'a pas de `title`.
- [ ] CA-4 : un texte coupé placé dans un lien ou un bouton défile quand ce lien ou ce bouton reçoit le focus clavier, et un clic sur lui déclenche l'action du lien ou du bouton.
- [ ] CA-5 : dans `lc-card-header`, un titre et un sous-titre longs tiennent chacun sur une ligne, coupés ; les actions restent sur la ligne du titre.
- [ ] CA-6 : dans `lc-description-list`, terme et valeur longs tiennent sur une ligne, coupés ; une pastille et une action restent sur la ligne de la valeur ; une rangée avec action a la même hauteur qu'une rangée sans action.
- [ ] CA-7 : `lc-description-list` affiche le modèle `lcDescriptionValue` de l'élément de même `id`, sinon le modèle par défaut, sinon la valeur ; un élément `wrap: true` passe à la ligne.
- [ ] CA-8 : dans `lc-kpi-card`, un libellé long est coupé sur une ligne ; la valeur garde tous ses caractères, à sa taille de police.
- [ ] CA-9 : `lc-badge` coupe un texte long dans tous ses modes, sans déborder de son conteneur.
- [ ] CA-10 : `lc-segmented-control`, `lcNavItem` et `lcNavGroup` coupent un libellé long sur une ligne ; la pastille de compte reste entière.
- [ ] CA-11 : `lc-data-table` coupe les cellules texte sur une ligne, au bureau et en cartes, sauf une colonne `wrap: true` ; `lc-tree-table` garde chaque cellule sur une ligne.
- [ ] CA-12 : le titre des cartes de `lc-table` et le titre de `lc-activity-feed` sont coupés sur une ligne.
- [ ] CA-13 : deux `lc-card` dans une même rangée de `lc-grid`, de contenus de longueurs différentes, ont la même hauteur.
- [ ] CA-14 (vérifié à chaque tâche, pour ses composants) : chaque composant de 5.4 a une story « Textes longs » ; les contrôles Storybook passent (`node tools/qa/storybook-controls.mjs`) et le catalogue est à jour (`npm run catalogue:check`).
- [ ] CA-15 : le texte entier de chaque texte coupé reste dans l'arbre d'accessibilité (lu en entier par le lecteur d'écran).
- [ ] CA-16 : un `lc-data-table` de 200 lignes reste dans l'écart de 9.3.

## 11. Découpage en tâches
- T1 : `lcTruncate` : déclencheur `auto`, focus de l'ancêtre, clic dans un lien ; jeton `truncate.trigger` à `auto` ; tests. (CA-1 à CA-4, CA-15)
- T2 : `lc-card-header`, `lc-grid` + `lc-card` (hauteur de rangée) ; stories. (CA-5, CA-13)
- T3 : `lc-description-list` : `id`, `wrap`, `lcDescriptionValue`, alignement des pastilles et de l'action ; stories. (CA-6, CA-7)
- T4 : `lc-kpi-card`, `lc-badge`, `lc-segmented-control` ; stories. (CA-8, CA-9, CA-10 en partie)
- T5 : `lcNavItem`, `lcNavGroup` ; stories. (CA-10)
- T6 : `lc-data-table` (cellules, cartes, `wrap`), `lc-table` (cartes), `lc-tree-table` (une ligne), `lc-activity-feed` ; mesure de performance ; stories. (CA-11, CA-12, CA-16)
- T7 : consommateurs, **après fusion du kit sur sa branche principale** (accord de l'utilisateur et `npm run qa` complet) : copro-ticket (colonnes `wrap` là où un texte long est voulu ; `theme:build` et `theme:verify`, le jeton `truncate.trigger` change) et maquette Syndeo (`KIT-COMMIT`, retrait du contournement de l'action dans la fiche du lot).

## 12. Risques et questions ouvertes
- **Question 1, tranchée le 2026-12-11 (couper par défaut, décision 4)** : `lc-data-table` sur ordinateur : couper toutes les cellules texte par défaut (proposé ici, avec `wrap` par colonne) ou laisser passer à la ligne par défaut et couper sur demande ? Recommandation : couper par défaut, pour des lignes de même hauteur, comme demandé. Pratique du marché : Kendo Grid et AG Grid coupent sur une ligne par défaut (de mémoire, non revérifié).
- **Question 2, tranchée le 2026-12-11 (laisser à la ligne, décision 5)** : menus déroulants (`lc-menu-item`) : couper ou laisser à la ligne ? Recommandation : laisser à la ligne, un menu se lit et ne s'aligne pas en tuiles ; Apple HIG conseille des libellés de menu courts plutôt qu'une coupure (non revérifié pour ce point précis).
- Risque : un écran de copro-ticket qui affiche un texte long dans une cellule devient coupé. Parade : T7 recense ces colonnes et pose `wrap`.
- Risque : sur tactile, plusieurs textes qui défilent ensemble à l'ouverture d'une fiche donnent une impression d'agitation. Parade : regarder les captures de la maquette en T7 ; si c'est gênant, un jeton `truncate.stagger` (décalage) pourra être ajouté, sans changer l'API.
- Vérifié le 2026-12-11 (Chromium de Playwright) : avec `hasTouch`, `(hover: hover) and (pointer: fine)` est faux et `(pointer: coarse)` vrai ; sans `hasTouch`, l'inverse. Les captures « téléphone » avec `hasTouch` passent donc bien par la branche tactile.
- Non vérifié : WebKit (non installé dans ce conteneur), Safari réel, lecteur d'écran réel (VoiceOver), thèmes sombre et verre.
