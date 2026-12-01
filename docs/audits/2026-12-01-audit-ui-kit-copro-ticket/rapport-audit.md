# Audit ui-kit et copro-ticket : architecture, tableaux, animations

Date : 1er décembre 2026. Audit en lecture seule : aucun fichier des dépôts n'a été modifié (`git status` vide dans les deux dépôts à la fin).

## Méthode

- **Audit principal** : 6 dimensions.
  - ui-kit : architecture et doublons ; tableaux comparés à Kendo ; animations.
  - copro-ticket : front ; back ; animations et navigation.
  - Un agent chercheur par dimension. Chaque constat est ensuite contre-vérifié par deux agents qui n'ont vu que l'affirmation : un « réfutateur » chargé de la démolir et un vérificateur indépendant. Cela fait 18 agents et 84 constats.
- **Passe WebKit** (moteur de Safari) : iPhone 15, iPhone SE et iPad Pro 11, sur le Storybook du kit et sur copro-ticket. Deux chercheurs et deux réfutateurs, 15 constats.
- **Mesures dans le navigateur** : Playwright sous Chromium (Pixel 7, ordinateur 1440×900) et sous WebKit, image par image avec `getAnimations()`. Les relevés comptent les animations annulées et le décalage de mise en page (CLS), comparent le mouvement normal au mouvement réduit, et sont accompagnés de vidéos.
- **Outils** :
  - `jscpd` pour les doublons ;
  - `grep` pour les surcharges du kit dans copro-ticket ;
  - `graphify` avant toute lecture de code.

**Bilan des vérifications**

| Passe | Confirmés | Partiels | Réfutés | Non vérifiable |
|---|---|---|---|---|
| Audit principal | 38 | 46 | 0 | 0 |
| WebKit | 3 | 8 | 3 | 1 |

« Partiel » veut dire que le fait tient, mais qu'un chiffre, une cause ou une portée a été corrigé par les vérificateurs. Ce rapport donne toujours la version corrigée.

---

## Réponses courtes à vos questions

**Code spaghetti, doublons ?**
- Peu de doublons bruts. `jscpd` en trouve 0,6 % dans ui-kit et 1,6 % dans copro-ticket, en comptant des fichiers générés.
- Il n'y a pas de spaghetti généralisé, mais trois nœuds denses :
  - l'effet unique de `lc-data-table` (filtre, cascade, masquage du corps, défilement) ;
  - la directive des transitions de page : 444 lignes, 8 champs d'état mutables, et un défaut qui vient de là (§1.1) ;
  - `ConfigurationDesk.SaveAsync` côté back.
- La duplication réelle est conceptuelle plus que textuelle :
  - deux contrats de colonnes dans le kit ;
  - le passage du tableau aux cartes réécrit 4 fois dans copro-ticket ;
  - deux pages de détail de demande ;
  - trois familles « résultat + erreur » dans le back.

**Le front tord-il le ui-kit ?**
Oui, modérément, et surtout dans la coque (app-shell). On compte 11 `::ng-deep`, 26 surcharges de variables `--lc-*`, 12 sélecteurs sur des classes internes `.lc-*` et 1 `ViewEncapsulation.None`. Il n'y a aucun `!important` ni aucun `--lc-ref-*` hors du thème.
- La coque force le kit pour deux besoins qu'il n'offre pas :
  - une barre latérale collante sous l'en-tête ;
  - une page à hauteur fixe.
- Elle recalcule aussi la hauteur de l'en-tête avec la formule interne du kit (CT-FRONT-5).
- Ce contournement cause un vrai bug : le saut de défilement au retour sur une liste (§1.2).
- Le reste se règle par de petits ajouts au kit (§4).

**Animations tronquées, bloquantes, boguées ?**
- Aucun clic n'est bloqué pendant les navigations.
- Seule exception : la bascule de thème, qui avale les clics pendant environ 550 ms.
- Il y a de vrais défauts quand on **interrompt** une animation :
  - revenir en arrière pendant une transition fait apparaître une page fantôme (deux copies superposées) ;
  - une navigation enchaînée fait sauter la page ;
  - fermer un dialogue pendant son entrée le fait sauter.
- Hors interruption, une pile de toasts saute quand on ferme un toast autre que le plus ancien.
- Hors interruption, tout ce qui a été mesuré est conforme, mouvement réduit compris (détail au §6).

**Kendo et les tableaux ?**
- Le modèle de filtre du kit est du même ordre que celui de Kendo : menu par colonne, cases avec leur nombre, feuille en bas d'écran sur téléphone.
- Les écarts utiles sont au §3 : une seule API de colonne, des cartes possibles sur tous les tableaux, des colonnes masquées selon la largeur, la pagination ou la virtualisation.
- La page de démos Kendo n'a pas pu être lue (page vide de 806 octets). La documentation de la grille, elle, a été lue (une vingtaine de pages).

**Tableau d'ordinateur qui devient une liste de cartes sur téléphone ?**
- C'est conservé, et vérifié aussi sous WebKit sur iPhone 15 et SE : aucun défilement horizontal de 320 à 767 px, et les rôles d'accessibilité sont gardés.
- Deux défauts : les boutons de l'en-tête masqué restent atteignables au clavier (§1.3), et les cartes de la file du personnel sont trois fois plus hautes que celles du copropriétaire (§2).

---

## 1. À corriger en priorité : bugs visibles des utilisateurs de copro-ticket

### 1.1 Transition interrompue : page fantôme et page qui saute (kit, `page-transitions`)

Constats CT-ANIM-1, UK-ANIM-2 et UK-ANIM-8, tous confirmés par les deux vérificateurs.

**Ce qu'on voit**
- Ouvrir une demande puis revenir en moins de 500 ms superpose deux copies de la même page pendant 330 à 400 ms, sur téléphone comme sur ordinateur.
- Une deuxième navigation pendant l'entrée de la première fait sauter la page qui entrait de 171 à 818 px en une seule image. La spec mouvement-v2 §5.4.4 promet pourtant « repart de la valeur visible, sans saut ».
- Avec le mouvement réduit, rien de tout cela ne se produit.

**Cause** (`page-transitions.directive.ts`)
- La copie de la page précédente n'est retirée qu'à la fin de sa propre sortie, alors qu'une nouvelle copie s'ajoute à chaque navigation.
- La capture se fait à la position finale de la page, pas à sa position affichée.

**Correction proposée**
- Au début de `run()`, retirer les copies et les voiles restants (une ligne).
- Dans `capture()`, relever le `translate` et l'opacité calculés, et en faire le point de départ de la copie.
- Ajouter le cas « aller puis retour à 150 ms » aux mesures du kit.
- Extraire le geste de retour de la directive seulement après ces corrections.

**Preuves**
- `preuves/02-copro-fantome-retour-rapide-telephone.webm`
- `preuves/02-copro-fantome-bande-images.jpg` : images 7 à 10 de la ligne du haut, texte doublé.
- `preuves/01-kit-navigation-enchainee-saut.webm`

### 1.2 Retour sur une liste : la page s'affiche en haut, puis saute à la bonne position (copro-ticket)

Constat CT-ANIM-2. La cause donnée par le chercheur a été corrigée par les vérificateurs.

**Ce qu'on voit**
- Sur la file défilée à 600 px, la page reste en haut pendant toute la transition (environ 560 ms), puis saute à 600 px.
- Cela arrive aussi sur ordinateur, dès que la file défile.

**Cause, mesurée**
- La copie figée du détail garde l'attribut `data-fixed-height`.
- La règle de la coque `.lc-app-shell:has([data-fixed-height]) { block-size: 100dvh }` (`workspace-shell.component.css:25-27`) continue donc de s'appliquer, et `body` reste à 839 px.
- Le `ResizeObserver` de `scroll-restore.ts` ne se déclenche qu'au retrait de la copie.
- En levant cette règle par injection dans la page, la position est retrouvée à 61 ms au lieu de 560 ms.

C'est la conséquence directe du contournement de la coque (§4).

**Correction proposée**
- Dans copro-ticket, restreindre la règle `:has([data-fixed-height])` de `workspace-shell.component.css` pour qu'elle ignore la copie figée (`[data-lc-page-copy]`). C'est ce qu'un vérificateur a essayé par injection : 61 ms au lieu de 560 ms. Ce ne doit pas être le kit qui retire un attribut propre à l'application.
- À terme, une hauteur fixe prise en charge par le kit (§4), qui supprime la règle.

**Preuve** : `preuves/03-copro-retour-file-saut-defilement.jpg`

### 1.3 File du personnel sur téléphone : boutons invisibles atteignables au clavier (kit, `lc-data-table`)

Constat UK-TAB-3, confirmé ; sévérité bloquante pour l'accessibilité.

**Ce qu'on voit**
- Sous 768 px, l'en-tête du tableau est masqué visuellement (1×1 px), mais ses 9 boutons (entonnoirs et tri) restent dans l'ordre de tabulation.
- Entrée sur l'un d'eux ouvre le menu de filtre d'ordinateur par-dessus les cartes.

**Correction proposée**
- Passer les entonnoirs en `display: none` sous `narrow()`.
- Mettre `tabindex=-1` sur les boutons de tri. Ne pas les masquer, car ils portent le nom de la colonne.

**Preuve** : `preuves/09-kit-data-table-menu-bureau-sur-cartes.png`

### 1.4 Cloche de notification : info-bulle figée sur l'ancien texte (copro-ticket et kit)

CT-FRONT-8 est confirmé. Le bug visible a été trouvé par les deux vérificateurs, chacun de son côté.
- `lcTooltip` fige son texte à l'ouverture.
- copro-ticket simule `mouseleave` puis `mouseenter` pour la rouvrir, mais le délai de grâce du kit annule cette réouverture.
- Résultat : après un clic, la bulle affiche encore l'ancien état pendant au moins 1,85 s.

**Correction proposée** : côté kit, faire suivre `lcTooltip()` à l'info-bulle ouverte, puis supprimer le contournement de l'application.

**Preuve** : `preuves/11-copro-cloche-infobulle-perimee.png`

### 1.5 Bloquant dans le kit : `lc-table` et `lc-tree-table` sous 600 px cachent la 2e colonne

Constats UK-TAB-1 et UK-TAB-2, confirmés par les deux vérificateurs, qui jugent tous deux la correction utile.

**Ce qu'on voit**
- Le calage horizontal obligatoire cache la 2e colonne sous la colonne collante dès l'ouverture, et `scrollTo(0)` y revient aussitôt.
- Dans la story du kit, « Commandes » est invisible et « Effectif » apparaît coupé en « ctif ».
- Le test actuel ne lit que le texte du CSS, donc il ne pouvait pas le voir.

**Effet sur copro-ticket** : il l'évite, car ses `lc-table` passent en cartes faites main sur téléphone. Seul `condo-detail` entre 480 et 600 px reste à constater.

**Correction proposée**
- `scroll-snap-type: x proximity` et `scroll-snap-align: start` sur la 1re colonne.
- Mesurer la largeur de cette colonne par `ResizeObserver`.
- Remplacer le test par un test en navigateur réel.

**Preuves** : `preuves/07-kit-lc-table-colonne-cachee-telephone.png`, `preuves/08-kit-tree-table-effectif-coupe.png`

### 1.6 Autres défauts d'animation du kit, corrections de quelques lignes

| Constat | Défaut | Correction | Preuve |
|---|---|---|---|
| UK-ANIM-1 (confirmé) | Échap ou clic sur le fond pendant l'entrée d'un dialogue ou d'un tiroir (ordinateur) : le panneau et le voile sautent à l'état final avant de sortir. | Retirer l'image clé de départ des trois sorties (`overlay-motion.ts:31, 68, 72`). Essayé dans la page sur le tiroir, ce qui supprime le saut. | `preuves/04-kit-*.webm` |
| UK-ANIM-3 (confirmé) | Un toast qui sort reste cliquable pendant 250 ms, car la règle du composant est plus spécifique que celle de `motion.css`. | `.lc-toast.lc-toast-leave { pointer-events: none }` | relevés dans le dossier brut |
| UK-ANIM-4 (confirmé) | Fermer un toast autre que le plus ancien fait sauter les autres de 82 px. | `lcFlip` sur la région, en tenant compte de `.lc-toast-leave` | `preuves/05-kit-pile-toasts-saut.webm` |
| UK-ANIM-5 (partiel) | Téléphone : fermer un dialogue dans la tâche même de son ouverture laisse une feuille orpheline et une promesse `closed` jamais résolue (`confirm()` attend sans fin). Cas rare. | Dans `leave()`, émettre `closed` tout de suite si le `<dialog>` n'est pas ouvert. | dossier brut |
| wkui-scrolllock-01 (partiel) | Sous 768 px, la feuille (et donc le dialogue et le tiroir sur téléphone) ne bloque pas le défilement de la page derrière, sous WebKit comme sous Chromium. Au-delà de 768 px, la variante carte ne le bloque pas non plus, contrairement au dialogue CDK. | Bloquer le défilement du document à l'ouverture de `lc-sheet`, puis confirmer sur un iPhone réel. | dossier brut |

---

## 2. À corriger ensuite : gêne réelle, sans blocage

| Constat | Ce qu'on voit | Piste |
|---|---|---|
| CT-FRONT-3 (partiel) | File du personnel : défilement horizontal de 768 à 897 px et de 1024 à 1153 px (jusqu'à 1280 px pour le responsable). Les colonnes font 54 rem, plus la barre latérale de 16 rem. | Replier la navigation entre 1024 et 1280 px. Côté kit, des colonnes à priorité masquées selon la largeur (comme le `media` de Kendo, UK-TAB-12). |
| CT-FRONT-4 (partiel) | Une carte de la file mesure 256 à 263 px (gestionnaire) ou 285 à 313 px (responsable), contre 91 px pour la liste du copropriétaire, soit 3,3 demandes par écran contre 8. Ce format libellé / valeur est le critère CA-14 du kit. | Côté kit, une colonne masquée en carte, ou un gabarit de carte sur deux lignes. |
| CT-ANIM-6 (partiel) | « 0 demande » s'affiche pendant environ 50 ms (3 images) avant « 8 demandes », visible sur téléphone. | Côté kit, cacher le compteur pendant l'état squelette (ADR 0012). |
| CT-ANIM-4 (partiel, cause disputée) | Chargement à froid sur ordinateur : CLS de 0,18 sur l'annuaire et de 0,09 à 0,10 sur le tableau de bord. Le chercheur accusait un squelette trop petit. Le réfutateur dit l'inverse : le squelette réserve bien 478 px, et le bloc de chargement (`lc-card` avec `lcReveal`) garde son animation de sortie et coexiste environ 220 ms avec le contenu inséré dessous. Le vérificateur indépendant garde la lecture du chercheur. | À trancher avant de corriger : soit retirer l'animation de sortie des blocs de chargement, soit donner une hauteur minimale au squelette. |
| CT-ANIM-5 (confirmé) | Dépôt d'une demande sur téléphone : l'encart « Si c'est urgent » occupe tout le premier écran, et le premier choix est sous la ligne de flottaison (y = 864 pour un écran de 839). | Sur téléphone, replier l'encart en une ligne avec les numéros et le détail dans un `lc-disclosure`. Preuve : `preuves/14-copro-depot-premier-choix-hors-ecran.png`. |
| CT-ANIM-9 (confirmé) | Après « Retour », le focus va au titre de la liste et non à la demande qu'on venait d'ouvrir : on perd sa place au clavier ou au lecteur d'écran. | Au retour, rendre le focus au lien d'origine s'il existe encore. |
| CT-ANIM-8, UK-ANIM-7, wk-copro-1 | Bascule de thème : le cycle système, clair, sombre fait que le premier clic ne change rien quand le système est en clair. Les clics sont avalés pendant la révélation (environ 550 ms). Sous WebKit Linux, la page se fige de 285 à 524 ms, sans cercle (hypothèse à vérifier sur iPhone). | Cycle clair, sombre, système. Documenter le blocage des clics, ou abandonner View Transitions si cela gêne à l'usage. |

Constat mineur, confirmé mais sans correction requise : sur téléphone, l'en-tête de la coque disparaît d'un coup à l'ouverture d'un détail (CT-ANIM-3). C'est la décision D-8 ; seule l'absence d'animation n'est pas écrite, et le CLS de 0,073 annoncé est faux avec un vrai toucher. La traîne d'animation après une navigation (CT-ANIM-7) dure 1,0 à 1,6 s de mouvement visible, et non 1,4 à 1,9 s. C'est déjà documenté : la spec dit de raccourcir les durées du thème si les gestionnaires trouvent l'application lente.

---

## 3. Tableaux : comparaison avec Kendo

| Sujet | Kendo Grid | ui-kit | Avis |
|---|---|---|---|
| Cartes sur téléphone | `dataLayoutMode: 'stacked'`, possible sur toute grille | `lc-data-table` seulement. `lc-table` et `lc-tree-table` défilent à l'horizontale. | **Décision à prendre** (§7, question 1) |
| Contrat de colonne | `field` et `title`, identiques dans tous les modes | `LcTableColumn {id, header, value}` et `LcDataColumn {key, label, value?}` (UK-TAB-7, confirmé) | Unifier : `id` et `header` partout, `value` facultatif, et corriger `staff-queue-page` dans la même passe |
| Filtres | Menu par colonne, cases multiples, feuille en bas d'écran en mode adaptatif | Même modèle, avec puces et « Afficher N » | Équivalent |
| Colonnes masquées selon la largeur | `media` par colonne | Absent (UK-TAB-12) | Utile pour la file de 768 à 1153 px |
| Volume | Pagination, pagination adaptée au téléphone, défilement virtuel | Rien : jusqu'à 2 000 lignes ou cartes rendues (UK-TAB-13, déjà documenté) | À prévoir quand un cabinet aura plus de quelques centaines de demandes ouvertes |
| Densité, en-tête collant | Tailles, en-têtes collants | `lc-table` oui, `lc-data-table` non (UK-TAB-11) | Mineur |
| Rechargement visible | Gabarit de chargement | `lc-table` a `stale`, pas `lc-data-table` (UK-TAB-9) | Mineur |
| État vide | Gabarit unique | Trois présentations différentes (UK-TAB-10) | Mineur |
| Apparence | Sans objet (non comparé) | `lc-data-table` : 14 px, couleur atténuée, survol gris. `lc-table` : 16 px, gras 600, survol teinté (UK-TAB-6) | L'allure de `lc-data-table` vient d'une maquette que vous avez validée. Choisir lequel s'aligne sur l'autre. |
| Seuils | Sans objet (non comparé) | 600 px pour `lc-table`, 768 px pour `lc-data-table` (UK-TAB-5). 768 px est écrit de 5 façons, dont des `em` qui basculent ailleurs si la police du navigateur n'est pas à 16 px (UK-ARCH-7, mesuré : à 800 px avec une police de 20 px, cartes et feuilles s'affichent dans une coque d'ordinateur). | Normaliser en px (`767.98px`). |

Sources Kendo lues : la documentation Kendo UI for Angular de la grille (https://www.telerik.com/kendo-angular-ui/components/grid/). Pages consultées :
- aperçu, `responsive` ;
- `styling-and-appearance` : `stacked-layout-mode`, `adaptiveness`, `responsive-design`, `grid-sizing` ;
- `accessories` : `column-menu`, `no-records-template`, `loading-template` ;
- `filtering` : `basics`, `filter-menu`, `multi-checkbox-filter` ;
- `paging` : `basics`, `responsive-pager` ;
- `sorting/basics`, `selection/row-selection` ;
- `columns` : `sticky`, `hidden` ;
- `toolbar`, `grouping/sticky-headers-and-footers`, `searching`, `persist-state`, `accessibility` ;
- l'API : `GridComponent`, `ColumnComponent`, `AdaptiveMode`, `DataLayoutMode` ;
- le résumé de la page Grid du Telerik Design System.

Seule la grille a été étudiée, pas les autres composants Kendo.

Écarts Kendo non retenus, faute de consommateur : choix des colonnes, export, regroupement par glisser, tri multiple, recherche transversale, sélection dans `lc-data-table`, menu de colonne.

---

## 4. Où copro-ticket force le kit, et ce qu'il faudrait ajouter au kit

| Contournement dans copro-ticket | Ajout au kit qui le supprime |
|---|---|
| Coque : 4 `::ng-deep` sur `.lc-shell__nav`, `.lc-app-shell` et `.lc-shell__main`, et hauteur d'en-tête recalculée à la main (CT-FRONT-5) | `lc-app-shell [stickyNav]` qui expose `--lc-shell-header-height`, et une page à hauteur fixe gérée par le kit (attribut ou donnée de route). Corrige aussi le §1.2. |
| `lc-sheet ::ng-deep .lc-sheet__content` dans les deux pages de détail | `lc-sheet` en pleine hauteur |
| Tableau changé en cartes à la main, 4 fois : trois composants par `@if (narrow())`, `condo-detail` en CSS sur les classes internes (CT-FRONT-2) | Mode cartes sur `lc-table` (question 1) |
| `condo-detail` en `ViewEncapsulation.None` (CT-FRONT-6, partiel) | Les vérificateurs ont précisé que le fond de ligne par `rowClass` est le contrat écrit du kit, et que `None` en découle. Ce qui force vraiment le kit : le liseré, la case à cocher redessinée et la grille sous 480 px. Ajouts : un `rowTone` avec liseré, et un jeton de bordure de case à cocher. |
| Cloche : événements souris simulés (CT-FRONT-8) | Texte d'info-bulle tenu à jour pendant qu'elle est ouverte (§1.4) |
| `requalify-card` : `flex: 1 1 0` sur le contrôle segmenté (CT-FRONT-7) | `fullWidth` qui répartit vraiment la largeur |
| `settings-page` : `::ng-deep .lc-tabs__panel` (CT-FRONT-7) | Rien : la règle est redondante, à supprimer |
| Dialogue `small` élargi à 480 px dans `harmonie-marque.css` | Bug du kit : la feuille du CDK passe après `ui-angular.css`, donc le dialogue small prend toute la largeur. Augmenter la spécificité de `lc-dialog-panel--small`. Piste vérifiée par un seul agent. |
| Fil de messages : lecture du DOM interne et écoute du défilement en capture (CT-FRONT-9, déjà documenté) | À reprendre avec la spec du fil |
| Cinq `computed` d'entrée active (CT-FRONT-14) | Rien : `lcNavItem` le fait déjà. Supprimer ces cinq `computed` (garder `queueActive`, `area` et `onDetailPage`). |

---

## 5. Simplifications, sans effet visible

Chaque vérificateur a dit si le changement valait la peine (colonne « Vaut la peine » de l'annexe).
- **Jugés « non » par les deux** : UK-ARCH-4, 6, 8, 10, 11 et 14, UK-TAB-12, UK-ANIM-7 et 8, CT-FRONT-13, CT-BACK-7, 8, 14, 16 et 17. Ce sont des constats exacts, mais le gain ne couvre pas le risque. À ne faire qu'en passant, au moment de toucher le fichier.
- **Parmi les simplifications, jugés « oui » par les deux** : UK-ARCH-7 et 13, CT-FRONT-1, 7, 10 et 14, CT-BACK-2, 3 et 15.

### ui-kit

- **UK-ARCH-3** (confirmé) : `lc-date-input` et `lc-date-range-input` recopient `toggle`, `openPanel` et `close`. À factoriser dans `calendar-overlay.ts`.
- **UK-ARCH-9** (confirmé) : les services, les composants et les références de dialogue et de tiroir ont le même squelette.
- **UK-ARCH-1** (partiel) : l'effet de 25 lignes de `lc-data-table` répartit son état entre 4 champs. À rassembler en un seul signal d'état (`idle`, `cascade`, `refill`, `holding`).
- **UK-ARCH-14** (confirmé) : `theme-dark.css` redéclare 113 valeurs identiques à celles du thème clair.
- **UK-ARCH-4, 5, 6, 10, 11** : positions CDK écrites 4 fois, état et tri recopiés entre `lc-table` et `lc-tree-table`, environ 19 déclarations CSS recopiées, entrées des graphiques déclarées 3 fois, entrées Signal Forms recopiées dans chaque champ.
- **UK-ANIM-6** : l'option `subtree` de `lcAnimationsEnd` n'a aucun appelant (code mort).
- **Hors liste** : le sélecteur `:is(.lc-menu-overlay, …)` est recopié 7 fois dans `ui-angular.css`. Une classe de panneau commune suffirait.
- **UK-ARCH-2** (décision écrite) : le CSS du calendrier, environ 536 lignes, vit dans la feuille globale. Seul l'en-tête de `ui-angular.css` est périmé.
- **UK-ARCH-13** : `data` importe `LcSheetComponent` depuis `overlay`. La règle d'import de CLAUDE.md n'a pas été mise à jour après la décision 20.

### copro-ticket, front

- **CT-FRONT-1** (confirmé) : les deux pages de détail de demande. `jscpd` mesure environ 100 lignes de HTML et de CSS en double, plus un moteur TypeScript commun. Proposition : un CSS partagé et une fonction `ticketPageState()`.
- **CT-FRONT-10** (confirmé, code mort) : la branche « personnel » de `app-request-list` n'est plus utilisée, la file passe par `lc-data-table`.
- **CT-FRONT-11, 12, 13, 15** :
  - avancement d'une demande rendu de deux façons ;
  - texte d'erreur et statut répétés dans 6 stores ;
  - surcharges de ton dupliquées ;
  - points de rupture et formats de date redéclarés.
- Les deux thèmes partagent un bloc de 57 lignes (`jscpd`).

### copro-ticket, back

- **CT-BACK-1** (confirmé) : quatre types « résultat + erreur » quasi identiques, trois traducteurs HTTP, et le 409 écrit trois fois. Proposition : des aides dans `Problems.cs` (moins 30 lignes, aucun changement de contrat).
- **CT-BACK-2** (confirmé) : le filtre d'origine anti-CSRF existe en deux versions, API et administration. À rassembler dans `CoproTicket.Web`.
- **CT-BACK-4** (partiel) : la fusion des secrets est copiée entre `SaveAsync` et `TestAsync`. Les copies ont déjà divergé : la garde `section.Nested` est absente de `TestAsync`, sans effet aujourd'hui. Extraire `MergeProvided`.
- **CT-BACK-13** (confirmé) : les deux purges EF ont la même boucle et ont divergé. La purge du journal d'audit lance le nettoyage final sans protection, celle des tickets non. Un échec de point de contrôle fait donc échouer une purge du journal qui a pourtant tout effacé. Piste lue dans le code, non rejouée.
- **CT-BACK-18** (confirmé) : le réglage des notifications est lu par trois voies. Injecter `IOptionsMonitor` et supprimer la lecture brute de la configuration dans Syndic.
- **CT-BACK-9** (confirmé, déjà documenté) : `SettingsDelays.Reminder` est écrit, stocké et testé, mais jamais lu.
- **CT-BACK-3** (partiel) : « une dizaine d'endroits » était exagéré. Les vérificateurs trouvent 2 prédicats à remplacer par `Covers` et la garde « responsable » écrite 3 fois, pas mot pour mot.
- **CT-BACK-12, 20, 21, 8, 10, 11, 14 à 17, 19** :
  - motif de mise à jour versionnée copié 3 fois ;
  - une vingtaine de décorateurs de test recopiés ;
  - liste des copropriétés relue 6 fois ;
  - façade de pure délégation ;
  - points d'observation de test dans le code de production ;
  - minuteries réécrites à la main ;
  - petits DTO, enums et constantes recopiés ;
  - méthodes longues ;
  - tests qui figent l'implémentation.

### Décisions écrites, ce ne sont pas des défauts

À rouvrir seulement si vous le souhaitez :
- **CT-BACK-5** : machinerie préparée pour un second moteur de base et une seconde source. Elle vient de l'ADR-0005 et de votre demande : « on prépare le futur ».
- **CT-BACK-6** : bail de purge (ADR-0009).
- **CT-BACK-7** : trace de configuration par fichier et sondage (ADR-0009).

---

## 6. Ce qui a été mesuré conforme

- **Feuille, dialogue et tiroir** : ouverture en 550 ms et fermeture en environ 300 ms, avec des courbes identiques sous WebKit et sous Chromium. Le focus revient bien au déclencheur.
- **Geste de fermeture de la feuille** : retour élastique, fermeture au-delà de 45 % ou par un geste rapide. Rafales d'ouverture et de fermeture sans erreur.
- **Toasts, accordéon, groupe de navigation, onglets glissants, FLIP (tri, filtre, ajout)** : états finaux justes, même en rafale. Trajectoires identiques dans les deux moteurs.
- **Mouvement réduit** : aucune animation, ouverture et fermeture immédiates, partout.
- **Balayage** : 38 stories d'animation sous WebKit et Chromium, sans erreur ni animation annulée.
- **Navigation** :
  - pages toujours cliquables ;
  - position de défilement retrouvée au repos (CA-9) ;
  - feuille « i » au téléphone saine (fermeture, Échap, retour du navigateur, rafales).
- **Champs et dates** : aucun champ saisissable sous 16 px, donc pas de zoom au focus sur iPhone. Champ de date natif sur iPhone et iPad, conforme à l'ADR 0008.
- **Cartes sur téléphone** : iPhone 15 et SE en cartes, iPad 834 px sans défilement horizontal. Le titre et la 1re colonne collants de `lc-table` sont désormais prouvés aussi sous WebKit, ce qui lève en partie la « limite connue » du CLAUDE.md du kit.

---

## 7. Questions pour vous

1. **Cartes sur `lc-table`**. Le chercheur des tableaux conseille de ne pas en ajouter : pas de consommateur, et groupes, totaux et hiérarchie n'ont pas d'équivalent en carte. Mais copro-ticket réécrit ce passage à la main 4 fois, avec 4 mécanismes différents. Faut-il un mode cartes simple dans `lc-table`, sans groupes ni hiérarchie, ou garder les cartes faites main ?
2. **Machinerie « second moteur » (CT-BACK-5 et 6)**. copro-ticket a une durée de vie limitée et Syndeo ne recopiera pas son adaptateur de stockage. Faut-il garder ces abstractions, conformément aux ADR, ou les retirer par un nouvel ADR ?
3. **Zones sûres de l'iPhone**. Le kit et l'application utilisent `env(safe-area-inset-*)`, mais `index.html` ne déclare pas `viewport-fit=cover`, donc ces valeurs sont inertes. De plus, la feuille, le dialogue et le tiroir n'en ont pas. Faut-il passer en `viewport-fit=cover` et compléter la feuille, ou retirer ces `env()` ?
4. **Essai sur un vrai iPhone**. Trois points ne se tranchent pas ici :
   - le geste de retour du kit face à celui de Safari : CA-34b est à la fois « retiré » et « ouvert » dans la spec v2 ;
   - le gel de la bascule de thème et les images longues des transitions sous WebKit ;
   - le clavier virtuel (Safari ignore `interactive-widget`, et seul le détail a un repli).

   Pouvez-vous faire un passage sur iPhone, ou faut-il préparer une liste de vérification ?

---

## 8. Pistes signalées par les vérificateurs, non contre-vérifiées

Relevées par les deux vérificateurs, chacun de son côté :
- l'info-bulle de la cloche (§1.4) ;
- la divergence entre les deux purges (§5, CT-BACK-13) ;
- la contradiction de `2026-12-reflet-rechargement.md` ;
- l'en-tête périmé de `ui-angular.css`.

Relevées par un seul vérificateur :

- Si la 2e navigation vise une route sans transition, la copie et le voile restent au-dessus de la nouvelle page jusqu'à 500 ms (story du kit seulement).
- Sur téléphone, la barre de page du détail passe de 69 à 84 px une ou deux images après son apparition et pousse la page de 15 px.
- Au chargement de `/staff/home`, le groupe du menu latéral descend de 48 px.
- `QueueFacets.cs:53` relit `FindStaffAsync`, qui vient d'être lu.
- **Documentation périmée ou contradictoire** :
  - en-tête de `ui-angular.css` ;
  - règle d'import `data` vers `overlay` dans le CLAUDE.md du kit ;
  - `2026-12-reflet-rechargement.md:22` (« lc-data-table passe par lc-table », faux) ;
  - `2026-11-mouvement-ios.md:89,172` (`subtree`) ;
  - CA-34b dans `2026-12-mouvement-v2.md` (lignes 3, 405 et 563) ;
  - marge haute de la feuille passée en 92dvh sans écart noté ;
  - commentaires de `OriginFilter`, `RetentionRegistration` et `CopiedDirectory` ;
  - `architecture.md:421`.

## 9. Constats WebKit réfutés ou à requalifier

- **Réfutés** :
  - `user-select` sans préfixe : la construction Angular ajoute `-webkit-` ;
  - `100vh` du toggletip : ce n'est pas lui qui borne le panneau ;
  - saut de défilement dans l'assistant de dépôt : artefact du clic Playwright.
- **À requalifier** : le gel du thème, le dépliage saccadé (3 hauteurs rendues sur iPhone 15 et 7 à une densité de pixels de 1, contre 19 sous Chromium) et les images longues des transitions ont probablement une même cause. Le WebKit Linux de Playwright paie un coût de rendu qui croît avec la densité de pixels : il apparaît même sans transition, et Chromium au même réglage n'en a pas. Ce sont des **hypothèses à vérifier sur iPhone**, pas des défauts établis.
- **Propre à WebKit et réel ici** : un anneau de focus s'affiche sur la croix de la feuille à chaque ouverture, au toucher, à la souris ou au clavier. Chromium ne l'affiche qu'au clavier. À confirmer sur iPhone. Preuve : `preuves/13-webkit-feuille-anneau-focus.png`.
- **Choix voulu** : le geste de retour est désactivé en mouvement réduit (wk-copro-4). C'est voulu et testé, mais pas documenté.

## Limites

- Aucun appareil iOS réel n'a été utilisé. C'est le WebKit de Playwright sous Linux : pas de rebond, de barre d'outils dynamique, de clavier virtuel, de geste depuis le bord, de zone sûre réelle ni d'appui long.
- Les dimensions architecture (kit, back) sont en lecture statique : ni build, ni tests lancés.
- Aucun lecteur d'écran réel n'a été utilisé ; l'arbre d'accessibilité a été lu par CDP.
- Pas de thème sombre mesuré pour les tableaux.
- La page de démos Kendo était vide. Seule la grille Kendo a été étudiée.

## Preuves

- `preuves/` contient la sélection : 16 fichiers, vidéos `.webm` et images.
- Le dossier brut est dans le scratchpad de la session (`audit/`, 186 Mo, 73 vidéos et tous les scripts reproductibles). Il est éphémère et disparaîtra avec le conteneur.
- Les résultats complets des agents sont dans `resultat-principal.json` et `resultat-webkit.json`, recopiés à côté de ce rapport.

## Annexe : tous les constats

« Vaut la peine » donne l'avis du réfutateur, puis celui du vérificateur indépendant.

| Id | Gravité | Vérification | Doc | Vaut la peine | Titre |
|---|---|---|---|---|---|
| UK-ARCH-1 | important | partiel | nouveau | a_discuter/non | Un seul effet de lc-data-table porte filtre, cascade, masquage du corps et défilement |
| UK-ARCH-2 | important | partiel | décision à revoir | a_discuter/a_discuter | Le CSS du panneau de calendrier (566 lignes) vit dans la feuille globale alors que c'est un composant à gabarit |
| UK-ARCH-3 | important | confirmé | nouveau | oui/non | lc-date-input et lc-date-range-input recopient toggle / openPanel / close |
| UK-ARCH-4 | mineur | partiel | nouveau | non/non | La liste des positions CDK « sous / au-dessus, début / fin » est écrite à la main quatre fois |
| UK-ARCH-5 | mineur | partiel | décision à revoir | a_discuter/non | lc-table et lc-tree-table recopient l'état de données, le tri et la cascade d'entrée |
| UK-ARCH-6 | mineur | partiel | nouveau | non/non | data-table.component.css recopie environ 19 déclarations de table.component.css alors que tree-table réutilise la feuille |
| UK-ARCH-7 | important | partiel | nouveau | oui/oui | La rupture de 768 px est écrite de six manières, dont deux qui ne se recouvrent pas |
| UK-ARCH-8 | mineur | partiel | décision à revoir | non/non | Les libellés de data-table, theme-builder et graphiques vivent dans le cœur (labels.ts, 1073 lignes) |
| UK-ARCH-9 | mineur | confirmé | nouveau | a_discuter/non | LcDialogService et LcDrawerService, lc-dialog et lc-drawer ont le même squelette |
| UK-ARCH-10 | mineur | partiel | déjà documenté | non/non | Les neuf entrées communes des graphiques sont déclarées trois fois (plus une dans le cadre) |
| UK-ARCH-11 | mineur | partiel | décision à revoir | non/non | frameClasses, resolvedSize et les six entrées Signal Forms sont recopiés dans les champs |
| UK-ARCH-12 | mineur | partiel | déjà documenté | a_discuter/oui | Stories QA de la famille date : 2482 lignes en 11 fichiers aux noms d'historique, imports CSS redondants et décorateur copié 24 fois |
| UK-ARCH-13 | mineur | partiel | contraire à un ADR | oui/oui | data importe LcSheetComponent depuis overlay, hors de l'exception écrite dans CLAUDE.md |
| UK-ARCH-14 | mineur | confirmé | décision à revoir | non/non | theme-dark.css redéclare 113 des 191 valeurs de theme-default.css, identiques |
| UK-ARCH-15 | mineur | partiel | nouveau | a_discuter/a_discuter | LcPageTransitionsDirective.run() fait 93 lignes et mêle capture, styles en ligne, animation et nettoyage |
| UK-ARCH-16 | mineur | partiel | déjà documenté | non/a_discuter | Plusieurs composants n'ont aucun usage visible dans copro-ticket (vérification impossible sur disque pour finance-*) |
| UK-TAB-1 | bloquant | confirmé | nouveau | oui/oui | lc-table et lc-tree-table sous 600 px : le snap obligatoire cache la 2e colonne dès l'ouverture, et elle reste inaccessible |
| UK-TAB-2 | important | confirmé | nouveau | oui/oui | `--lc-table-sticky-start-size` est à poser à la main et reste faux : « Effectif » coupé en « ctif » dans la story du kit |
| UK-TAB-3 | bloquant | confirmé | nouveau | oui/oui | Téléphone : les boutons de l'en-tête masqué de lc-data-table restent dans l'ordre de tabulation, et Entrée ouvre le menu de bureau par-dessus les cartes |
| UK-TAB-4 | important | confirmé | déjà documenté | a_discuter/a_discuter | Un seul des trois tableaux passe en cartes sur téléphone ; lc-table et lc-tree-table défilent à l'horizontale |
| UK-TAB-5 | mineur | confirmé | nouveau | a_discuter/non | Deux seuils responsive différents : 600 px pour lc-table, 768 px pour lc-data-table |
| UK-TAB-6 | important | partiel | décision à revoir | a_discuter/a_discuter | Typographie, densité et survol différents entre lc-table / lc-tree-table et lc-data-table sur ordinateur |
| UK-TAB-7 | important | confirmé | nouveau | a_discuter/a_discuter | Deux types de colonnes incompatibles pour le même concept : {id, header, value} et {key, label, value?} |
| UK-TAB-8 | mineur | partiel | nouveau | a_discuter/non | Gabarits, signaux et règles CSS recopiés entre les trois composants de table |
| UK-TAB-9 | mineur | partiel | décision à revoir | a_discuter/a_discuter | lc-data-table : aucun signe visible pendant un rechargement par la source (lc-table et lc-tree-table ont la barre `stale`) |
| UK-TAB-10 | mineur | partiel | nouveau | a_discuter/non | Trois présentations différentes de l'état vide |
| UK-TAB-11 | mineur | confirmé | décision à revoir | a_discuter/a_discuter | lc-data-table n'a ni densité ni en-tête collant, que lc-table et Kendo proposent |
| UK-TAB-12 | mineur | partiel | déjà documenté | non/non | Pas de colonne masquée par largeur (Kendo `media`) : entre 768 et ~980 px le tableau défile à l'horizontale |
| UK-TAB-13 | mineur | confirmé | déjà documenté | a_discuter/non | Pas de pagination ni de virtualisation : jusqu'à 2 000 cartes ou lignes rendues |
| UK-TAB-14 | mineur | partiel | nouveau | a_discuter/a_discuter | Pages Overview de Storybook : défilement horizontal de la page sur téléphone, causé par la ligne `Import:` du texte de documentation |
| UK-ANIM-1 | important | confirmé | nouveau | oui/oui | Dialogue et tiroir : fermer pendant l'entrée fait sauter le panneau et le voile à l'état final avant la sortie |
| UK-ANIM-2 | important | confirmé | nouveau | oui/a_discuter | Navigation enchaînée : la page en train d'entrer est remplacée par sa copie figée à sa place finale (saut de plusieurs centaines de pixels) |
| UK-ANIM-3 | mineur | confirmé | nouveau | oui/oui | Toast sortant : pointer-events:none du motion.css est battu par la règle scopée du composant, le toast reste cliquable pendant 250 ms |
| UK-ANIM-4 | mineur | confirmé | nouveau | a_discuter/a_discuter | Pile de toasts : fermer un toast qui n'est pas le plus ancien fait sauter les autres de 82 px à la fin de sa sortie |
| UK-ANIM-5 | mineur | partiel | nouveau | oui/oui | Téléphone : fermer un dialogue ou un tiroir dans la tâche même de son ouverture laisse une feuille orpheline et une promesse `closed` jamais résolue |
| UK-ANIM-6 | mineur | partiel | nouveau | a_discuter/oui | Code mort et quasi-doublon : option `subtree` de lcAnimationsEnd (sans appelant) et lcAnimationsSettled |
| UK-ANIM-7 | mineur | confirmé | décision à revoir | non/non | Bascule de thème : la page ne reçoit aucun clic pendant toute la révélation par View Transitions (environ 550 ms) |
| UK-ANIM-8 | mineur | partiel | nouveau | non/non | page-transitions.directive.ts : une classe de 444 lignes, neuf champs d'état mutables et un run() de plus de 100 lignes |
| CT-FRONT-1 | important | confirmé | déjà documenté | oui/oui | Deux pages de détail de demande quasi identiques (copropriétaire / personnel) |
| CT-FRONT-2 | important | confirmé | décision à revoir | a_discuter/a_discuter | Passage tableau vers cartes réécrit à la main quatre fois, par échange de DOM en JS |
| CT-FRONT-3 | important | partiel | nouveau | oui/oui | File du personnel : tableau en défilement horizontal de 768 à 1153 px (et jusqu'à 1280 px pour le responsable) |
| CT-FRONT-4 | important | partiel | déjà documenté | a_discuter/a_discuter | Cartes de la file du personnel sur téléphone : 285 à 313 px par demande contre 87 px pour la liste du copropriétaire |
| CT-FRONT-5 | important | confirmé | nouveau | oui/a_discuter | La coque force le kit : 4 règles ::ng-deep sur ses classes internes et une hauteur d'en-tête recopiée |
| CT-FRONT-6 | important | partiel | déjà documenté | a_discuter/a_discuter | condo-detail : ViewEncapsulation.None pour restyler le tableau du kit de l'intérieur |
| CT-FRONT-7 | mineur | confirmé | nouveau | oui/oui | Autres ::ng-deep et sélecteurs internes : un redondant, deux à pousser dans le kit, un bug du kit contourné |
| CT-FRONT-8 | mineur | confirmé | nouveau | oui/oui | Cloche de notification : événements souris simulés pour rouvrir l'info-bulle du kit |
| CT-FRONT-9 | mineur | confirmé | déjà documenté | a_discuter/non | Fil de messages : lecture du DOM interne du kit et écoute du défilement en phase de capture |
| CT-FRONT-10 | mineur | confirmé | nouveau | oui/oui | Code mort : branche 'personnel' complète de app-request-list |
| CT-FRONT-11 | mineur | partiel | nouveau | a_discuter/non | Avancement d'une demande rendu par deux implémentations (lc-stepper et barre faite main) |
| CT-FRONT-12 | mineur | partiel | nouveau | a_discuter/oui | Texte d'erreur et couple statut / échec répétés dans 6 stores et 6 pages |
| CT-FRONT-13 | mineur | partiel | nouveau | non/non | Mêmes surcharges de ton dupliquées : pastille 'accent' et note interne |
| CT-FRONT-14 | mineur | confirmé | nouveau | oui/oui | Coque : cinq computed d'entrée active qui doublent la détection par URL du kit |
| CT-FRONT-15 | mineur | confirmé | nouveau | a_discuter/non | Points de rupture et formats de date redéclarés localement |
| CT-BACK-1 | important | confirmé | nouveau | oui/a_discuter | Trois familles « résultat + erreur » parallèles, trois traducteurs HTTP et le même problème 409 réécrit à la main |
| CT-BACK-2 | important | confirmé | nouveau | oui/oui | Le filtre d'origine (anti-CSRF) existe en deux versions, API et administration, avec une doc périmée |
| CT-BACK-3 | important | partiel | nouveau | oui/oui | La règle « la responsable voit tout, un gestionnaire voit son portefeuille » est recopiée dans une dizaine d'endroits alors que StaffCoverage.Covers existe |
| CT-BACK-4 | important | partiel | nouveau | a_discuter/a_discuter | ConfigurationDesk : boucle de fusion des secrets copiée entre SaveAsync et TestAsync, SaveAsync de 95 lignes |
| CT-BACK-5 | important | partiel | décision à revoir | a_discuter/non | Machinerie « second moteur / second fournisseur » pour un seul moteur et une seule source |
| CT-BACK-6 | mineur | partiel | décision à revoir | a_discuter/a_discuter | Le bail de purge protège un second écrivain qui n'existe plus (et pas les deux autres tâches périodiques) |
| CT-BACK-7 | mineur | partiel | décision à revoir | non/non | Trace des changements de configuration : fichier JSON + sondage toutes les 2 s pour copier dans l'audit, avec cinq limites écrites |
| CT-BACK-8 | mineur | partiel | décision à revoir | non/non | CopiedDirectory est une façade de pure délégation, et ReferenceList / ReferenceListKind sont deux enums identiques avec un mapper |
| CT-BACK-9 | mineur | confirmé | déjà documenté | a_discuter/non | SettingsDelays.Reminder : un délai de relance écrit, stocké et testé, jamais lu |
| CT-BACK-10 | mineur | confirmé | nouveau | oui/a_discuter | Points d'observation de test et dépendances facultatives dans le code de production |
| CT-BACK-11 | mineur | partiel | nouveau | a_discuter/non | Boucles de minuterie réécrites à la main malgré PeriodicService (ConfigurationTrace, RetentionScheduler) |
| CT-BACK-12 | mineur | confirmé | nouveau | a_discuter/a_discuter | EfSettingsStore : le motif « UPDATE … WHERE version puis insert si version 0 » est copié trois fois |
| CT-BACK-13 | mineur | confirmé | nouveau | a_discuter/a_discuter | Les deux classes de purge EF ont la même boucle par lots, le même « nettoyage au mieux » et la même gestion d'interruption |
| CT-BACK-14 | mineur | partiel | nouveau | non/non | Recopies champ à champ de petits DTO entre Syndic et API (Reference, Settings) |
| CT-BACK-15 | mineur | partiel | nouveau | oui/oui | Constantes et enums recopiés : StatusTargets (API et cœur), ViewerRole (miroir d'ActorKind) |
| CT-BACK-16 | mineur | partiel | nouveau | non/non | Méthodes longues à branches multiples : QueueFacets.ComputeAsync, StaffDashboardCalculation.ComputeAsync, TicketEndpoints.ListAsync |
| CT-BACK-17 | mineur | partiel | décision à revoir | non/non | TicketSeeder recopie la validation des motifs et des codes du cœur, avec un enum miroir SeedStatus |
| CT-BACK-18 | mineur | confirmé | nouveau | a_discuter/a_discuter | Réglage des notifications lu par trois voies : IOptions validé mais jamais injecté, IConfiguration relu à chaque passage dans Syndic, constantes de clés en double |
| CT-BACK-19 | mineur | partiel | nouveau | non/a_discuter | Tests qui figent l'implémentation : conversions de lignes internes, regex sur le source d'un adaptateur, balayage du dépôt pour des noms supprimés |
| CT-BACK-20 | mineur | confirmé | nouveau | a_discuter/a_discuter | Une vingtaine de décorateurs de port recopiés à la main dans les tests, dont sept pour IDirectory |
| CT-BACK-21 | mineur | partiel | nouveau | a_discuter/non | La liste complète des copropriétés est relue puis indexée à six endroits, dont une fois par vue de ticket pour trouver un seul nom |
| CT-ANIM-1 | important | confirmé | nouveau | oui/oui | Fantôme : deux copies de la même page se superposent quand on revient en arrière pendant une transition |
| CT-ANIM-2 | important | partiel | nouveau | oui/oui | Au retour sur une liste, la page s'affiche en haut puis saute à la position retrouvée à la fin de la transition |
| CT-ANIM-3 | mineur | partiel | nouveau | a_discuter/non | Téléphone : l'en-tête de la coque disparaît d'un coup à l'ouverture d'un détail, et tout le contenu se décale de 61 px (CLS 0,073) |
| CT-ANIM-4 | mineur | partiel | nouveau | oui/a_discuter | Décalages de mise en page au chargement de l'annuaire (0,182) et du tableau de bord du personnel (0,05 à 0,08), sur ordinateur |
| CT-ANIM-5 | mineur | confirmé | nouveau | a_discuter/a_discuter | Téléphone : le premier choix du dépôt est sous la ligne de flottaison, l'encart d'urgence occupe tout l'écran |
| CT-ANIM-6 | mineur | partiel | nouveau | a_discuter/oui | « 0 demande » affiché pendant le chargement de la file (2 à 4 images) au retour sur la page |
| CT-ANIM-7 | mineur | partiel | décision à revoir | a_discuter/a_discuter | Chaque navigation anime 1,4 à 1,9 s au total (cascades après une transition de 0,5 s) |
| CT-ANIM-8 | mineur | confirmé | nouveau | a_discuter/non | Bascule de thème : le premier clic ne change rien à l'écran quand le système est en clair |
| CT-ANIM-9 | mineur | confirmé | décision à revoir | a_discuter/a_discuter | Après « Retour », le focus va au titre de la liste, pas à la demande qu'on venait d'ouvrir |
| CT-ANIM-10 | mineur | confirmé | nouveau | non/non | Téléphone : ouvrir le panneau « i » est une navigation (?vue=informations) et l'étiquette du bouton retour devient « Retour à Demande » |
| wkui-focus-01 | mineur | partiel (WebKit, propre à WebKit) | nouveau | a_discuter | Anneau de focus visible sur la croix de la feuille après ouverture au toucher (WebKit seulement) |
| wkui-scrolllock-01 | important | partiel (WebKit) | nouveau | oui | Le défilement du fond n'est pas bloqué sous la feuille, le dialogue et le tiroir |
| wkui-safearea-01 | mineur | confirmé (WebKit) | décision à revoir | a_discuter | Zones sûres : tabbar, toasts et composeur les gèrent, pas les pieds de feuille, dialogue et tiroir ; aucun consommateur ne pose viewport-fit=cover |
| wkui-vh-01 | mineur | réfuté (WebKit, propre à WebKit) | nouveau | non | Le toggletip dimensionne sa hauteur max avec 100vh (hauteur de grande fenêtre sur Safari iOS) |
| wkui-userselect-01 | mineur | réfuté (WebKit, propre à WebKit) | nouveau | non | user-select: none sans préfixe -webkit- (bouton, avatar, cadre de champ) |
| wkui-dblesc-01 | mineur | partiel (WebKit) | déjà documenté | non | Double Échap rapide : feuille fermée sans animation, avec data-closing, translate et une animation résiduels |
| wkui-backgesture-01 | important | partiel (WebKit, propre à WebKit) | déjà documenté | a_discuter | Bande du geste de retour du kit face au geste de retour natif de Safari iOS : jamais essayée |
| wkui-limits-01 | mineur | confirmé (WebKit) | déjà documenté | oui | Limite connue partiellement levée : titre et première colonne collants de lc-table prouvés sous WebKit |
| wk-copro-1 | important | partiel (WebKit, propre à WebKit) | nouveau | a_discuter | Bascule de thème sous WebKit : page figée environ 600 ms, puis changement d'un coup, sans cercle |
| wk-copro-2 | important | partiel (WebKit, propre à WebKit) | nouveau | non | Dépliage de lc-disclosure (grid-template-rows) saccadé sous WebKit : 2 à 5 hauteurs au lieu de 17 |
| wk-copro-3 | important | partiel (WebKit, propre à WebKit) | nouveau | non | Transitions de page : démarrage retardé et images longues sous WebKit, surtout sur les pages du personnel (confiance faible) |
| wk-copro-4 | mineur | confirmé (WebKit) | décision à revoir | a_discuter | Geste de retour par le bord désactivé sous mouvement réduit |
| wk-copro-5 | mineur | réfuté (WebKit) | nouveau | non | Assistant « Nouvelle demande » : défilement instantané de 580 px avec rattrapage vers le haut |
| wk-copro-6 | mineur | partiel (WebKit, propre à WebKit) | déjà documenté | non | Clavier virtuel : interactive-widget ignoré par Safari, repli visualViewport seulement sur la page de détail (non mesuré) |
| wk-copro-7 | mineur | non vérifiable (WebKit, propre à WebKit) | nouveau | a_discuter | env(safe-area-inset-bottom) utilisé partout sans viewport-fit=cover (application installable en standalone) |
