# Spec : Textes longs et alignement (texte coupé par défaut, modèles de contenu, lignes alignées)

- **Statut** : Validée par l'utilisateur le 2026-12-11 ; reprise après relecture de l'architecte et du QA (même jour), questions 3 et 4 tranchées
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
  7. Sur un appareil sans survol avec « réduire les animations » : **les textes passent à la ligne** au lieu d'être coupés, pour ces personnes seulement ; la lecture passe avant l'alignement (question 3 de la section 12, après relecture de l'architecte).
  8. Carte cliquable : **survoler toute la carte** (ou y arriver au clavier) fait défiler son titre (question 4).
  9. Carte à plusieurs actions sur un écran étroit (2026-12-12) : quand la place manque, **les actions passent sur la ligne sous le titre**, qui garde au moins 8rem ; une seule action reste sur la ligne du titre (écart proposé par le développeur à la relecture, accepté par l'utilisateur). La même décision 8 s'applique à `lc-kpi-card` en forme lien.
  10. Vitesse des grands tableaux (2026-12-12) : une directive `lcTruncate` par cellule rend `lc-data-table` de 2000 lignes 2,3 à 2,8 fois plus lent (même inerte : 1,3 à 1,5) ; **un seul mécanisme par tableau** (choix de l'utilisateur, recommandé) : voir 5.5.
  11. Seuil de vitesse des tableaux (2026-12-12) : même la classe `lc-truncate` seule, sans directive, rend le banc 1,26 à 1,55 fois plus lent (coût du navigateur pour couper avec « … ») ; **seuil relevé à 1,6** au plafond de 2000 lignes (ADR-0004), coupe gardée partout ; pas de virtualisation dans ce lot, elle viendra avec `lc-data-grid` si une liste dépasse 2000 lignes (choix de l'utilisateur, recommandé).
  12. Défilement tactile des grands tableaux (2026-12-12) : mesure de décomposition, 6 lancements entrelacés par variante (banc seul sans observation : rapport de défilement 1,05 à 1,51 ; observation à vide : 1,03 à 1,54 ; version livrée : médiane 1,41, deux lancements à 1,63 et 1,89 ; sans attente de l'arrêt du défilement : médiane 1,72) ; le critère « défilement en cartes tactiles ≤ 1,6 » se juge sur **la médiane de 3 lancements** (choix de l'utilisateur, recommandé). Le surcoût absolu est d'environ 8 ms par écran défilé, à 2000 lignes, sur tactile seulement.
  13. Pire passe des grands tableaux (2026-12-12) : le contrôle « pire passe coupée < 1000 ms » de CA-16 dépend de la charge de la machine (0,64 à 0,85 s en début de session, 1,22 à 1,65 s plus tard, médianes inchangées) ; il se juge lui aussi sur **la médiane de 3 lancements** (choix de l'utilisateur, recommandé).
  14. Rendu en cartes tactiles (2026-12-12) : le contrôle « cartes tactiles : médiane coupée / référence ≤ 1,6 » a donné 1,62 sur un lancement (une passe isolée à 1420 ms ; 1,20 à 1,45 les fois précédentes) ; **ce contrôle seulement** se juge sur la médiane de 3 lancements, les autres rapports restent sur un lancement (choix de l'utilisateur, contre la règle générale recommandée).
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
- La directive va **toujours sur un `span` intérieur qui ne contient que le texte** (`.lc-truncate` impose `display: block`, `ui-angular.css:1253`), jamais sur un `td`, un `dt` flex ou un hôte. Ces `span` existent déjà pour le badge (`.lc-badge__label`) et le menu (`.lc-nav-item__label`) ; les autres composants en gagnent un.
- **Exception, contenu d'un modèle de l'application** (`lcCell`, `lcCardTitle`, `lcDescriptionValue`) : le composant ne l'enveloppe pas dans `lcTruncate` (une directive autour d'un modèle couperait tout, pastille comprise). Il fournit un conteneur flex avec `min-width: 0` ; l'application pose `lcTruncate` sur son texte, et la pastille garde `flex: none`.

### 5.2 Nouveau déclencheur par défaut : `auto`
- `LcTextScrollTrigger` devient `'auto' | 'hover' | 'visible'` ; le jeton `truncate.trigger` passe à `auto` (contrôle des valeurs du thème mis à jour).
- `auto` : au moment de décider (survol, focus, entrée à l'écran), la directive lit `matchMedia('(hover: hover) and (pointer: fine)').matches`, comme le kit le fait déjà pour le mouvement réduit (`reduced-motion.ts:7`). Vrai : comportement `hover` (survol et focus). Faux : comportement `visible` en **un seul passage**. Pas d'écouteur `change` par instance.
- **Un seul passage sur tactile** : après le passage, le texte reste au début avec « … ». Un rappel du `ResizeObserver` ou du `MutationObserver` (barre d'adresse, texte qui change) ne le rejoue pas. L'état « joué » n'est remis à zéro que quand le texte sort de l'écran. `once` est imposé sur tactile, quel que soit le jeton `truncate.mode` du thème ; seul un `mode` posé explicitement sur l'élément l'emporte.
- **Zone de déclenchement** : le survol et le focus d'une zone plus large que le texte déclenchent le défilement. La zone est l'ancêtre le plus proche portant l'attribut `data-lc-truncate-zone`, sinon le texte lui-même. Chaque composant de 5.4 pose l'attribut sur sa zone : hôte d'une carte cliquable (`lc-card--linked`, dont le lien couvre le titre), bouton de repli, `a[lcNavItem]`, bouton de carte de `lc-table`, ligne de `lc-tree-table`. Pas de recherche de `a, button, [tabindex]` : elle attraperait des conteneurs focalisables (`.lc-table__scroll`, menus) et ferait défiler tous les textes à la fois.
- La zone est cherchée après le premier rendu (`afterNextRender`), car les vues créées détachées (`@for`, `ngTemplateOutlet`) n'ont pas encore d'ancêtre au constructeur. Ses écouteurs sont retirés à la destruction de la directive (`DestroyRef`) : la zone survit aux lignes recréées à chaque filtre.
- Le clic qui arrête la boucle (`toggle`) est ignoré quand la zone est un lien ou un bouton : le clic garde son action, sans `preventDefault`.
- L'`IntersectionObserver` n'est créé que si le déclencheur peut devenir `visible` (`auto` ou `visible`).
- Mouvement réduit : sur un appareil à survol, inchangé (aucun mouvement, `title` posé seulement si le texte déborde, sans toucher au `title` du consommateur). Sur un appareil sans survol (`hover: none`), le `title` ne s'ouvre pas au doigt : le texte n'est plus coupé, il passe à la ligne (règle CSS de `.lc-truncate` sous `(prefers-reduced-motion: reduce) and (hover: none)`, décision 7).
- La documentation de la directive (« le défilement ne se déclenche pas au toucher ») est réécrite.

### 5.3 API (entrées publiques nouvelles ou changées)
- `LcTruncateSettings.trigger` : accepte `'auto'`.
- Classe `lc-truncate` : contrat public (texte coupé par le style ; dans un `lcTruncateGroup`, il défile aussi). Attribut `data-lc-truncate-own` : posé par la directive `lcTruncate`, interne.
- Attribut `data-lc-truncate-zone` : public, pour qu'une application l'applique aussi à ses propres zones.
- `lc-description-list` :
  - `LcDescriptionItem` gagne `id?: string` (clé du modèle) et `wrap?: boolean` (passe à la ligne au lieu de couper, pour une adresse ou une note). Réglages à plat, conformes à ADR-0010.
  - Nouvelle directive `ng-template[lcDescriptionValue]`, alignée sur `lcCell` : valeur obligatoire (`<ng-template lcDescriptionValue="adresse" let-item>…</ng-template>`), le dernier modèle de même valeur gagne, aucun avertissement (un `id` sans élément est normal pendant un chargement). Contexte : `$implicit` = l'élément. Pas de modèle par défaut sans valeur.
- `LcDataColumn` (propre à `lc-data-table`, pas `LcColumnBase`) : `wrap?: boolean` (défaut faux : une ligne coupée ; vrai : passe à la ligne, comme aujourd'hui). Pas d'entrée de largeur nouvelle ; une colonne sans `width` ni `minWidth` compte dans la largeur minimale du tableau pour un nouveau jeton `--lc-data-table-column-min-width` (aujourd'hui elle compte 0, `data-table.component.ts:146`, et tomberait à quelques pixels).
- `lc-badge` : jeton `--lc-badge-max-width`, appliqué en `max-inline-size: min(var(--lc-badge-max-width), 100%)` (le badge ne dépasse jamais son conteneur).
- `lc-card-header` et les autres composants : aucune entrée nouvelle, comportement changé.

### 5.4 Interface utilisateur, composant par composant
| Composant | Coupé sur une ligne | Reste à la ligne | Alignement |
|---|---|---|---|
| `lc-card-header` | titre, sous-titre (et libellé du bouton de repli de `collapsible`) | — | actions `flex: none`, centrées sur la ligne du titre ; zone : la carte cliquable ou le bouton de repli |
| `lc-description-list` | terme, valeur (sauf `wrap`), `detail` | valeur `wrap: true` | le terme garde au plus 40 % de la ligne et rétrécit après la valeur ; pastille et action `flex: none` ; l'action est alignée sur la ligne de la valeur et ne change pas la hauteur de la rangée (cible tactile gardée par une zone qui déborde en marge, pas par la hauteur de ligne) ; `min-width: 0` sur la colonne de texte ; contenu d'un modèle : voir 5.1 |
| `lc-kpi-card` | libellé, détail | valeur, si elle ne tient pas (cas rare) | la **valeur n'est jamais coupée ni réduite** (un chiffre coupé ment) : elle passe à la ligne entre deux mots, comme aujourd'hui |
| `lc-badge` | texte, dans tous les modes | — | largeur max : voir 5.3 |
| `lc-segmented-control` | libellés | — | segments de largeur égale gardés, à la largeur du plus long, coche comprise ; seul dans son conteneur, un libellé n'est coupé que si la place manque ; à côté d'un texte long, le contrôle peut descendre à la somme des libellés (correctif du 2026-12-24) |
| `lcNavItem`, `lcNavGroup` (libellé d'entrée) | libellé | — | pastille de compte `flex: none` ; zone : le lien de l'entrée |
| `lc-data-table` (bureau) | cellules texte (sauf colonne `wrap`) ; largeur par `width`, `minWidth` et le jeton de 5.3 (`table-layout: fixed`) | colonne `wrap: true` ; en-têtes de colonne | — |
| `lc-data-table` (cartes) | titre, valeurs | colonne `wrap: true` | — |
| `lc-table` (cartes) | titre (le résumé l'est déjà) | — | action `flex: none` ; zone : le bouton de la carte |
| `lc-tree-table` | — (une ligne, défilement de côté, comme `lc-table`) | — | — |
| `lc-activity-feed` | titre | texte d'événement | heure `flex: none` |
| `lc-grid` + `lc-card` | — | — | les cartes d'une rangée ont la même hauteur (test d'abord, code seulement s'il échoue : les cartes sont déjà enfants directs de la grille, `grid.component.ts:12`) |

Stories : chaque composant touché gagne une story « Textes longs » (données longues, 360 px et 1280 px).

### 5.5 Groupe de textes coupés : `lcTruncateGroup` (décision 10)
- Mesures (2026-12-12, Chromium, banc de 9.3, 2000 lignes × 6 colonnes) : référence 365 à 460 ms ; une `lcTruncate` par cellule 859 à 1167 ms ; directive vide 523 ms (1,3 à 1,5) ; observateurs partagés : aucun gain (le coût est par cible observée). Une directive par cellule ne peut pas tenir 1,14. **Préalable au code** : mesurer la variante `span.lc-truncate` sans directive ; au-dessus de 1,14, la question revient à l'utilisateur. Mesuré (commit f6fa60f, 2 lancements, médiane sur 5 passes) : classe seule / référence 1,26 et 1,44 au bureau, 1,42 et 1,55 en cartes à 360 px ; mêmes modèles `lcCell` sans classe 1,1 à 1,25 ; défilement en cartes 1,0 à 1,3. Décision 11 : seuil 1,6.
- Directive `[lcTruncateGroup]`, exportée `@internal` (comme `LcTextScroller`) : seul consommateur, `lc-data-table`. Aucune entrée : réglages par le thème seulement (ADR-0010). Ses descendants portent seulement la classe `lc-truncate` (contrat public, voir 5.3), sans directive ni observateur par texte.
- La directive `lcTruncate` pose en plus un attribut fixe `data-lc-truncate-own` sur son hôte ; le groupe ignore ces textes (un seul propriétaire du `text-indent`, ADR-0011 §3).
- Ordinateur : un seul écouteur délégué par groupe (`mouseover`, `mouseout`, `focusin`, `focusout`), qui vérifie `relatedTarget` (passer d'un enfant à l'autre de la zone ne relance rien) ; un événement hors zone et hors `.lc-truncate` ne fait rien. La zone est le `[data-lc-truncate-zone]` le plus proche **contenu dans le groupe**, sinon le texte (un tableau dans une carte cliquable ne fait pas défiler toutes ses cellules). Au survol ou au focus, le groupe mesure à ce moment le débordement des `.lc-truncate` de la zone et les fait défiler avec `LcTextScroller` et les jetons de `lcTruncate` ; à la sortie, il les arrête. Pas de clic de pause dans un groupe. Mouvement réduit : `title` posé au survol si le texte déborde, retiré à la sortie, sans toucher au `title` de l'application.
- Tactile : un seul `IntersectionObserver` et un seul `MutationObserver` (`childList`, `subtree`) par groupe, créés au premier rendu seulement si l'appareil n'a pas de survol et que le déclencheur n'est pas `hover` (commentaire `shortcut:`, comme la directive). Le `MutationObserver` fait observer les `.lc-truncate` des nœuds ajoutés (lignes recréées par un tri, un filtre, un chargement) et retire ceux des nœuds enlevés. Un texte qui entre à l'écran et déborde fait un seul passage, rejoué seulement après une sortie de l'écran (5.2). Avec mouvement réduit, la règle CSS de la décision 7 suffit. Déclencheur et requête média relus à chaque événement. Écart du 2026-12-12 (mesuré) : observer 12 000 textes rendait le défilement en cartes tactiles 2,0 à 2,2 fois plus lent ; le composant hôte marque ses éléments répétés par l'attribut fixe `data-lc-truncate-item` (`lc-data-table` : chaque `<tr>` de données, qui est aussi la carte), le groupe observe l'élément marqué le plus proche contenu dans le groupe, sinon le texte ; « joué » est remis à zéro quand l'élément sort de l'écran. 2000 cibles au lieu de 12 000 : défilement 1,35 à 1,53 (commit 45594b9). Second écart (commit d4b50bb, mesuré) : sur tactile, une entrée à l'écran pendant un défilement est notée, et son passage part quand le défilement s'est arrêté pendant `--lc-sys-duration-fast` (un écouteur `scroll` passif en capture par groupe ; jeton absent ou nul : départ immédiat) ; médiane de défilement 1,41 contre 1,72 sans lui.
- État par texte dans un `WeakSet` (passage joué) et un `WeakMap` (`title` posé) ; scroller créé à la demande. Fonctions partagées avec `lcTruncate` rangées dans `motion/runtime/text-scroll.ts` : pointeur fin, mesure à l'arrêt, propriété du `title`, `once` imposé.
- À la destruction : défilements arrêtés, écouteurs et observateurs retirés.
- `lc-data-table` pose `lcTruncateGroup` sur son tableau (vue en cartes comprise, c'est le même `<table>`) ; ses cellules utilisent `span.lc-truncate` sans directive ; la doc de `lcCell` dit « posez la classe `lc-truncate` sur votre texte ». `lc-table`, `lc-tree-table` : seulement après une mesure qui le justifie. `lc-activity-feed`, `lcNavList` et les autres gardent `lcTruncate` (listes courtes).
- Les lignes de `lc-data-table` ne prennent pas le focus (comme aujourd'hui) : la partie « focus clavier » de CA-1 ne s'applique pas à ses cellules ; le texte entier reste lu par le lecteur d'écran (CA-15).
- Critères : CA-16 (rapport ≤ 1,6 depuis la décision 11, pire passe < 1000 ms), avec une passe « cartes tactiles » (`hasTouch`, défilement) et au plus 2 observateurs par tableau ; CA-1, CA-2 (y compris après un tri), CA-4 et CA-19 valent pour un texte dans un groupe ; CA-3 : un texte d'un groupe porte `title` tant que sa zone est survolée ; un `lcTruncate` dans un groupe ne lance qu'une animation ; un test statique vérifie qu'aucune directive `lcTruncate` n'est dans le gabarit de `lc-data-table`.

## 6. Cas limites et gestion des erreurs
- Texte qui tient : rien ne bouge, pas de `title`.
- Texte qui change (signal) : la directive remesure (`MutationObserver`) ; sur tactile, sans rejouer le passage déjà fait.
- Écran hybride (tablette avec souris) : la requête média est relue à chaque décision.
- Zone désactivée ou texte sans zone : le texte lui-même sert de zone.
- Texte très long sans espace, émoji : coupé comme les autres. Texte de droite à gauche : le défilement (`text-indent`) part du début logique ; à vérifier en T1, sinon écrit en limite.
- Cellule de `lc-data-table` en édition (champ de saisie) : le champ n'est pas coupé.
- `lc-badge` vide ou avec icône seule : inchangé.
- Plusieurs textes qui défilent ensemble à l'ouverture d'une fiche sur téléphone : voir section 12.

## 7. Sécurité, performance, observabilité
- Sécurité : aucun `innerHTML` ; les modèles passent par `ngTemplateOutlet`. Le `title` est posé par `textContent` (déjà le cas).
- Performance : `lc-data-table` accepte jusqu'à 2000 lignes (`data-table.component.ts:66`) ; 2000 × 6 textes coupés font 12 000 observateurs de chaque sorte. Pas de partage d'observateurs en T1 (interne, sans effet sur l'API) ; le banc de 9.3 (T6a) décide s'il faut le faire.
- Accessibilité : le texte entier reste dans le DOM (lu par le lecteur d'écran) ; pas d'`aria-label` qui doublerait le texte ; le mouvement respecte `prefers-reduced-motion`. WCAG 2.2.2 (mettre en pause ce qui bouge plus de 5 s) : sur tactile le défilement est un seul passage ; sur ordinateur il ne bouge que sous le pointeur ou le focus.

## 8. Alternatives envisagées
- **Laisser l'application poser `lcTruncate`** : rejeté, contraire à la règle « ce sont les composants qui prennent en charge » ; chaque écran devrait y penser. Exception admise pour les modèles de l'application (5.1).
- **Passer à la ligne partout et aligner par grille** : rejeté par l'utilisateur (« il ne faut pas … wrappé »).
- **Coupure sur deux lignes** (`line-clamp`) : non demandé ; garde un décalage de hauteur entre tuiles.
- **Défilement en boucle sur tactile** : rejeté, mouvement permanent pénible et contraire à WCAG 2.2.2 ; un seul passage retenu (décision 3).
- **Zone trouvée par `closest('a,button,[tabindex]')`** : rejeté sur relecture de l'architecte (le lien d'une carte est un frère du titre, pas un ancêtre ; des conteneurs ont `tabindex`).

## 9. Plan de test
- 9.1 Unitaires (Vitest, jsdom, `matchMedia` et largeurs simulés comme dans `truncate.acceptance.spec.ts:22-32`) : déclencheur `auto` selon la requête média ; zone par `data-lc-truncate-zone` ; écouteurs de la zone retirés à la destruction ; un seul passage malgré les rappels des observateurs ; `once` imposé sur tactile malgré `mode: loop` du thème ; clic dans un lien sans arrêt ni `preventDefault` ; `lcDescriptionValue` ; `wrap`.
- 9.2 Navigateur réel (scripts `tools/qa/*-browser.mjs` sur le Storybook statique, Playwright, **Chromium prouvé, WebKit non prouvé** : WebKit n'est pas installé dans ce conteneur, `launch.mjs` répond « NON LANCÉ ») : `text-scroll-browser.mjs` étendu pour `auto` (contexte fin et contexte `hasTouch`) ; un script `tools/qa/textes-longs-browser.mjs` pour chaque rangée de 5.4, à 360 et 1280 px. Une ligne se mesure par un `Range` sur le texte (hauteur ≤ 1,2 × hauteur de ligne), pas par `getClientRects()`.
- 9.3 Performance (suite `perf`, même méthode que `storybook-browser.mjs:98-102`) : dans une même page, `lc-data-table` de 2000 lignes × 6 colonnes, toutes en `wrap: true` (référence) contre toutes coupées ; médiane sur 5 passes ; seuil : rapport coupé / référence ≤ 1,6 (décision 11 ; 1,14 au départ) et pire passe < 1000 ms. Même mesure en cartes à 360 px, en faisant défiler. Plus un comptage des observateurs créés (stable, contrairement au temps). On ne compare pas à la branche principale : le bruit d'une machine à l'autre dépasse 25 %.
- 9.4 Un test statique (`*.static.test.mjs`, modèle `tools/qa/page-header.static.test.mjs`) échoue si un composant de 5.4 n'a pas de story « Textes longs » ; critères enregistrés par `node tools/qa/criteres.mjs`.
- 9.5 Captures des stories « Textes longs », regardées avant livraison (thèmes clair et sombre).
- Suite rapide seulement en cours de lot (`npx ng test ui-angular --watch=false` des composants touchés) ; `npm run qa` complet à la fin du lot, avec la PR.

## 10. Critères d'acceptation
- [x] CA-1 : sur un appareil à pointeur fin, un texte coupé défile au survol de sa zone et au focus clavier de sa zone, et son `text-indent` revient à 0 après la sortie.
- [x] CA-2 : avec `hasTouch` (sans survol), un texte qui déborde fait une seule passe de `text-indent` de 0 jusqu'au débordement dans les 1,5 s qui suivent son entrée à l'écran ; ensuite `getAnimations().length === 0` et `text-indent` vaut 0 ; un redimensionnement ou un changement de texte ne relance rien ; sorti puis ramené à l'écran, il refait une passe. Vrai aussi quand le thème règle `truncate.mode` à `loop`.
- [x] CA-3 : avec `prefers-reduced-motion: reduce`, aucun texte ne bouge et chaque texte coupé porte `title` égal à son texte entier ; un texte qui tient n'a pas de `title` ; un `title` posé par l'application n'est jamais modifié.
- [x] CA-4 : dans une carte cliquable, une entrée de menu, une carte de `lc-table` et une carte repliable, le survol et le focus clavier de la zone font défiler le titre ; un clic réel sur la zone suit le lien ou déclenche le bouton. Réserve (écart a) : pour `lc-table` en cartes et `lc-tree-table`, la preuve est la présence de la zone ; le titre ne défile que si l'application pose `lcTruncate` dans son modèle (exception de 5.1).
- [x] CA-5 : dans `lc-card-header`, un titre et un sous-titre longs tiennent chacun sur une ligne, coupés ; une action reste sur la ligne du titre ; plusieurs actions qui ne tiennent pas passent sous le titre, qui garde au moins 8rem (décision 9).
- [x] CA-6 : dans `lc-description-list`, terme et valeur longs tiennent chacun sur une ligne, coupés ; l'écart vertical entre le centre d'une pastille ou d'une action et le centre du texte de la valeur est inférieur à 2 px ; une rangée avec action a la même hauteur qu'une rangée sans action, à 1 px près.
- [x] CA-7 : `lc-description-list` affiche le modèle `lcDescriptionValue` de même `id` que l'élément (le dernier s'il y en a deux), sinon la valeur ; un élément `wrap: true` passe à la ligne.
- [x] CA-8 : dans `lc-kpi-card`, un libellé long est coupé sur une ligne ; la valeur garde tous ses caractères visibles, à sa taille de police.
- [x] CA-9 : `lc-badge` coupe un texte long dans chacun de ses modes ; son bord droit ne dépasse jamais celui de son conteneur, même dans une cellule plus étroite que le jeton.
- [x] CA-10 : `lc-segmented-control`, `lcNavItem` et `lcNavGroup` coupent un libellé long sur une ligne ; la pastille de compte garde la même largeur qu'avec un libellé court.
- [x] CA-11 : `lc-data-table` coupe les cellules texte sur une ligne, au bureau et en cartes, sauf une colonne `wrap: true` ; une colonne sans `width` ni `minWidth` ne descend pas sous le jeton `--lc-data-table-column-min-width` ; `lc-tree-table` garde chaque cellule sur une ligne.
- [x] CA-12 : le titre des cartes de `lc-table` et le titre de `lc-activity-feed` sont coupés sur une ligne.
- [x] CA-13 : deux `lc-card` consécutives d'une même rangée de `lc-grid`, avec 1 et 6 lignes de contenu, ont la même hauteur à 1 px près, à 360 et 1280 px (quand la rangée en compte deux).
- [x] CA-14 (vérifié à chaque tâche, pour ses composants) : chaque composant de 5.4 a une story « Textes longs » (test statique de 9.4) ; les contrôles Storybook passent (`node tools/qa/storybook-controls.mjs`) et le catalogue est à jour (`npm run catalogue:check`).
- [x] CA-15 : le texte entier de chaque texte coupé reste dans `textContent` (lu en entier par le lecteur d'écran).
- [x] CA-16 : le banc de 9.3 tient ses seuils. Seuils après les décisions 11 à 14 : rapport ≤ 1,6 ; pire passe < 1000 ms en médiane de 3 lancements ; défilement et rendu en cartes tactiles en médiane de 3 lancements.
- [x] CA-17 : une directive détruite ne réagit plus au survol ni au focus de sa zone (écouteurs retirés).
- [x] CA-19 : avec `hasTouch` et `prefers-reduced-motion: reduce`, un texte d'étiquette long passe à la ligne et se lit en entier ; rien ne bouge.
- [x] CA-18 : `tools/qa/entrypoint-imports.test.mjs` reste vert (aucun nouvel import entre points d'entrée secondaires).
- Preuves (Chromium seulement, 2026-12-12) : `ng test` 3403 passés, 0 échec ; `npm run qa` complet puis relances ciblées : `statique`, `outils`, `snippets`, `textes-longs` (125 OK), `perf` (16 OK) et les suites des tableaux, cartes, menu et défilement au vert. Quatre suites échouent aussi sur la branche principale, sans lien avec ce lot : `axe` (story `qa-motion-text-scroll-acceptance--scroll`), `motion` CA-7b (retournement des panneaux), `list-editor-tile` CA-6b, `fidelite` CA-20 d54.

## 11. Découpage en tâches
- **Regroupement décidé par l'utilisateur le 2026-12-11** (« 2 passes ») : T2 à T5 forment la **passe 1** (un jeu de tests, un développeur, une relecture) ; T6a et T6b forment la **passe 2** (tableaux, avec la mesure de vitesse). T1 reste à part (fait), T8 et T7 inchangées.
- T1 (fait) : `lcTruncate` : `auto`, zone, un seul passage, observateurs, documentation ; fichiers : `src/lib/motion/runtime/text-scroll.ts`, `truncate.directive.ts`, ses tests et sa story, `packages/tokens/src/components/motion.tokens.json`, `packages/tokens/theme/values.js` et son test `text-scroll.test.mjs`, commentaire de `ui-angular.css:1250`, puis `tokens:build` et `catalogue:build` ; extension de `text-scroll-browser.mjs`. Le banc de performance de 9.3 est fait en T6a, sur le vrai tableau. (CA-1 à CA-4 pour la directive, CA-15 à CA-17, CA-19)
- T2 (fait) : `lc-card-header` (zone de la carte cliquable et du bouton de repli) ; `lc-grid` + `lc-card` (test CA-13 d'abord) ; stories ; test statique de 9.4. (CA-4, CA-5, CA-13)
- T3 (fait) : `lc-badge`, `lc-kpi-card`, `lc-segmented-control` ; stories. (CA-8, CA-9, CA-10 en partie)
- T4 (fait) : `lc-description-list` : `id`, `wrap`, `lcDescriptionValue`, alignement des pastilles et de l'action ; stories. (CA-6, CA-7)
- T5 (fait) : `lcNavItem`, `lcNavGroup` ; stories. (CA-4, CA-10)
- T6a (fait) : `lc-data-table` (cellules, cartes, `wrap`, jeton de largeur minimale) ; mesure de 9.3 sur le vrai composant. (CA-11, CA-16)
- T6b (fait) : `lc-table` (cartes), `lc-tree-table` (une ligne), `lc-activity-feed` ; stories. (CA-4, CA-11, CA-12)
- T8 (fait) : ADR-0016 court (étiquettes coupées par défaut dans les composants, paragraphes à la ligne, modèles laissés à l'application, zone de déclenchement) et une ligne dans les conventions de `CLAUDE.md` du kit.
- T7 : consommateurs, **après fusion du kit sur sa branche principale** (accord de l'utilisateur et `npm run qa` complet) : copro-ticket (colonnes `wrap` là où un texte long est voulu ; `theme:build` et `theme:verify`, le jeton `truncate.trigger` change), maquette Syndeo (`KIT-COMMIT`, retrait du contournement de l'action dans la fiche du lot) et les applications finance-* citées dans `CLAUDE.md` (à recenser). Elle commence par ce recensement.
- Chaque tâche vérifie CA-14 et CA-18 pour ses composants.

## 12. Risques et questions ouvertes
- **Question 1, tranchée le 2026-12-11 (couper par défaut, décision 4)** : `lc-data-table` sur ordinateur. Pratique du marché : Kendo Grid et AG Grid coupent sur une ligne par défaut (de mémoire, non revérifié).
- **Question 2, tranchée le 2026-12-11 (laisser à la ligne, décision 5)** : menus déroulants. Apple HIG conseille des libellés de menu courts plutôt qu'une coupure (non revérifié pour ce point précis).
- **Question 3, tranchée le 2026-12-11 (passer à la ligne, décision 7)** : sur téléphone avec « réduire les animations », rien ne défile et `title` ne s'affiche pas au doigt. Comment lire le texte entier ?
- **Question 4, tranchée le 2026-12-11 (toute la carte, décision 8)** : survoler toute une carte cliquable fait-il défiler son titre (conséquence de la zone de 5.2) ?
- Risque : un écran de copro-ticket qui affiche un texte long dans une cellule devient coupé. Parade : T7 recense ces colonnes et pose `wrap`.
- Risque : sur tactile, plusieurs textes qui défilent ensemble à l'ouverture d'une fiche donnent une impression d'agitation. Parade : regarder les captures de la maquette en T7 ; si c'est gênant, un jeton `truncate.stagger` (décalage) pourra être ajouté, sans changer l'API.
- Vérifié le 2026-12-11 (Chromium de Playwright) : avec `hasTouch`, `(hover: hover) and (pointer: fine)` est faux et `(pointer: coarse)` vrai ; sans `hasTouch`, l'inverse. Les captures « téléphone » avec `hasTouch` passent donc bien par la branche tactile.
- Points ouverts du kit relevés pendant ce lot, laissés en l'état (décision de l'utilisateur du 2026-12-12 pour le premier) : (1) en cartes, une valeur `wrap` sur plusieurs lignes est alignée à droite comme les autres valeurs, d'où un bord gauche en escalier ; (2) en cartes, un en-tête de colonne très long occupe toute la ligne et écrase la valeur (cellule de 1667 px dans la story « Textes longs ») : existe sur la branche principale ; (3) la légende visible du tableau passe à un mot par ligne en cartes (`fit-content` dans un tableau en `display: block`) : existe sur la branche principale ; (4) au survol d'une ligne, `lc-badge` neutre a la même teinte que le fond de la ligne (`rgb(240, 239, 236)`) : CSS et jetons inchangés par ce lot, non vérifié à l'écran sur la branche principale.
- Écarts constatés à la livraison (cadreur, 2026-12-12) : (a) `lc-table` en cartes et `lc-tree-table` coupent leur titre par CSS et posent seulement la zone ; le défilement dépend du modèle de l'application (voir CA-4) ; (b) toutes les preuves sont sous Chromium seulement ; (c) `DESIGN.md` reçoit une ligne sur la règle des textes longs, non prévue par T8 ; un script navigateur de plus, `tools/qa/card-header-actions-browser.mjs`, prouve la décision 9.
- Non vérifié : WebKit (non installé dans ce conteneur), Safari réel, lecteur d'écran réel (VoiceOver), thème verre ; le recouvrement du titre par le lien d'une carte cliquable est déduit du CSS par l'architecte, pas vu à l'écran (T2 le vérifie).
