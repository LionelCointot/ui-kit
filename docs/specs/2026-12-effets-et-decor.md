# Spec : Effets et décor des thèmes (matière des surfaces, fond, dégradés, reflets)

- **Statut** : En revue
- **Auteur** : session principale, avec l'utilisateur
- **Date** : 2026-12-08
- **ADR liés** : ADR-0015 (effets et décor des thèmes, proposée), ADR-0001 (tokens), ADR-0006 (thèmes à l'exécution), ADR-0009 (cible Baseline 2024)

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** : « Il faudrait alors faire evoluer le theme de ui lit pour supporter le niveau 2 ( effet et decor) de maniere generique pour que les theme ( comme syndeo) le  customise pour notre theme en verre »
- **Niveaux, tels qu'expliqués à l'utilisateur le 2026-12-08** : niveau 1 = le thème change des valeurs (couleurs, polices, arrondis, ombres) ; niveau 2 = le thème active des effets et du décor (flou, image de fond, dégradé, texture), que chaque composant sait lire ; niveau 3 = le thème redessine chaque composant.
- **Besoin en trois phrases** : Un thème du kit ne sait aujourd'hui ni flouter une surface, ni poser un fond décoré, un dégradé ou un reflet. L'utilisateur veut que le kit le permette de façon générique, désactivé par défaut, pour qu'un thème consommateur (Syndeo) en fasse un thème « verre ». La lisibilité doit être garantie : retour automatique au plein quand la personne ou le navigateur l'exige, et contrôle de contraste des couleurs transparentes, au build comme à l'exécution.
- **Décisions de l'utilisateur** (2026-12-08) :
  1. Contenu : le niveau 2 (matière des surfaces, fond, dégradés, reflets de bord). Images et textures : **reportées à un second lot** (décision 8).
  2. Surfaces : trois familles réglées chacune à part, opaques par défaut : **cadre** (en-tête, menu, barres), **contenus** (cartes, tableaux, fil), **couches** (menus déroulants, fenêtres, tiroirs).
  3. Lisibilité : retour automatique au plein (demande de moins de transparence, contraste élevé, navigateur sans flou), et contrôle de contraste des couleurs transparentes posées sur le fond du thème.
  4. `DESIGN.md` : plat par défaut ; flou permis à un thème qui le déclare et passe le contrôle de contraste.
  5. Dégradés : fond, surfaces des trois familles et bouton d'action principale ; pastilles et badges restent pleins.
  6. Textures fournies par le thème, aucune livrée par le kit : sans objet dans ce lot (décision 8).
  7. Syndeo : la maquette aura deux thèmes (plat et verre), le choix pour le produit se fera après comparaison (Syndeo, D441 ; hors de cette spec).
  8. Images et textures reportées à un second lot (sur proposition des relecteurs : aucun consommateur dans ce lot, et deux points de sécurité bloquants).
  9. Reflet de bord gardé, dessiné en fine couche de dégradé, désactivé par défaut.
  10. Retour au plein aussi sous « Augmenter le contraste » (`prefers-contrast: more`), le fond décoratif restant.
  11. Un thème chargé à l'exécution dont le contraste échoue est **refusé**, comme à la compilation (aujourd'hui il est seulement signalé). Vérifié : ni copro-ticket ni la maquette Syndeo ne chargent de thème à l'exécution.
  12. Opacité des teintes de famille : plancher bas, 15 % pour toutes les familles ; le contrôle de contraste décide du reste. Le verre dépoli et le verre liquide des essais restent possibles.
  13. Le léger éclaircissement de l'arrière-plan (`brightness`) du verre liquide est ajouté au flou.
  14. Le kit offre un réglage « surfaces pleines » : un attribut que l'application pose sur `<html>` ; le bouton qui le propose à la personne est à la charge de l'application (Syndeo). Raison : Safari et Firefox n'ont pas `prefers-reduced-transparency` (vérifié dans `web-features` 3.49.0).
  15. Le skill `glassmorphism` (pedronauck, MIT) est recopié dans le kit, sans ses scripts ; cette spec prime sur lui. Ses constats retenus ici : fonds pleins explicites en contraste élevé Windows, propriétés d'un parent qui coupent le flou.
  16. Fond de page transparent (`color.background` d'alpha < 1) : **permis**, même avec une matière ; le kit ne le bride pas, c'est à l'auteur du thème d'y veiller (« C'est generique, c'est a l'elaboration du theme de faire attention donc faut pas brider », 2026-12-08). Conséquence : `-solid` est alors la composition « source sur fond » avec alpha combiné, et peut ne pas être opaque.
  17. Contrôle à l'exécution chargé d'un coup, pas à la demande : `registerThemes` reste synchrone et renvoie `{ refused }` ; environ 1,5 Ko compressé de plus pour toute application, en échange de la suppression des courses entre appels, de la fenêtre de mutation et de l'échec de chargement, et d'aucune entrée publique de plus (« Tout charger d'un coup », 2026-12-08, sur proposition de l'architecte).
  18. Avec un fond de page transparent, le contrôle de lisibilité des surfaces de verre ne s'applique pas (aucun échantillon de fond) ; c'est une limite écrite dans la documentation du kit, l'auteur du thème vérifie (« Garder, écrire la limite », 2026-12-08).
  19. Ligne cochée d'un tableau : marquée dans **tous** les thèmes par une surcouche légère et un filet de 2 px du côté du début de ligne (elle ne l'était que par sa case). C'est un changement visible des thèmes existants, accepté (exception à O4) (« Garder partout », 2026-12-08, après le constat de T5 que la marque n'existait pas).
  20. En-tête et pied du tiroir et du dialogue : pas de fond plein ; ils prennent la teinte de la couche. Le contenu défile dans sa propre zone, entre eux : aucun texte ne passe dessous (vérifié dans `dialog.component.css`) (« Même teinte », 2026-12-08).
  21. Repère posé par une application sur la première cellule d'une ligne (copro-ticket, écran d'import de l'annuaire, liseré de 4 px par nature de ligne, `condo-detail.component.css`) que la marque de la ligne cochée (décision 19) recouvre : **copro-ticket s'adapte**, dans la même passe que le kit (« copro-ticket s'adapte », 2026-12-08, contre la recommandation de faire céder le kit).
  22. Titre d'un tableau (`lc-table`, `lc-data-table`) : **reste plein** sous un thème verre, bien qu'il ne colle qu'au défilement horizontal et qu'aucun texte ne passe dessous (« Garder plein », 2026-12-08, contre la recommandation de lui donner la teinte du tableau).
  23. Langue : **le français seulement pour l'instant** ; l'écriture de droite à gauche (arabe, hébreu) n'est pas testée (« on ne teste pas l'arabe ni l'hébreu », « Pour l'instant on fait que francais », 2026-12-08). Le filet de la ligne cochée suit déjà le sens d'écriture (`:host-context([dir='rtl'])`, T5, gardé) ; aucun test RTL de plus n'est ajouté.
  24. Tableaux sous un thème à matière : **tout le corps du tableau est plein** (toutes les cellules de `lc-table` et de `lc-data-table` prennent le repli opaque `-solid` de la famille des contenus) ; le conteneur et la carte autour restent en verre. Raison : la colonne collée (pleine, nécessaire au défilement de côté) et les autres colonnes translucides donnaient deux teintes par ligne, vues sur la capture du thème « Verre » (« Tableau plein », 2026-12-08). Sans matière, rien ne change.
  25. Précision de la décision 24 : sur téléphone, en **mode cartes** de `lc-data-table` (et de `lc-table`), il n'y a pas de colonne collée ; les cellules ne sont pas peintes en `-solid`, la carte prend le verre des contenus d'une seule teinte (« ça fait moche le blanc comme ça », capture de l'iPhone sur la maquette Syndeo, 2026-12-08).
  26. Règle de l'utilisateur : **les composants prennent en charge le rendu du thème** ; une application n'écrit que son thème, sans surcharge de composant (« Il faut au maximum que ce soit les composants qui doivent prendre en charge les variable/rendu du theme comme ca syndeo a juste a faire son theme comme il faut », 2026-12-08). Les coins de chaque composant à surface se règlent par le thème (« eviter d'avoir des angle droit, j'aime bien des angle arrondi c'est plus doux », « Je pensais surtout aux composants. Par exemple, l'endroit où on écrit le texte, il n'est pas arrondi, le contour », 2026-12-08).
- **Ce que l'utilisateur a vu** : captures des vraies vues de la maquette Syndeo en trois rendus (opaque, verre dépoli, verre liquide), puis sur un fond doux à sa demande (« il faudrait autre chose de moins agressif, doux ») : canvas « Essais de verre », https://claude.ai/artifact/5VHduZqNgaCZ9Hc3ZQ5Qce. Le choix pour le produit Syndeo n'est pas fait (décision 7).
- **Taille** : Fonctionnalité
- **Jalon** : thèmes du kit, contrat public des tokens. **Laissé à un autre jalon** : images et textures (second lot du kit) ; thème verre de Syndeo et ses captures (dépôt syndeo, après fusion) ; réfraction « liquid glass » par filtre SVG (hors cible navigateurs) ; édition de ces tokens dans le Theme builder.
- **Angles ouverts** :
  - [x] Architecture : nouveau groupe de tokens (contrat public), nouveaux types de valeur, émission CSS au build et à l'exécution, contrôle de contraste.
  - [x] Écran : les composants à surface lisent les nouveaux tokens ; aucun changement visible avec les thèmes actuels.
  - [x] Sécurité et données : nouvelles grammaires réinjectées dans une feuille de style ; thèmes enregistrés à l'exécution. Sans image dans ce lot : aucune adresse dans une feuille.

## 1. Contexte et problème
Vérifié dans le code (2026-12-08, `main` à `4362f6f`) :
- Les tokens `sys` couvrent couleur, état, police, espace, arrondi, contrôle, ombre, durée, courbe, plan, taille d'icône, anneau de focus, graphique, bordure, mouvement (`packages/tokens/src/sys/default.tokens.json`). Aucun ne porte de flou ni de dégradé ; aucun composant n'emploie `backdrop-filter`.
- `DESIGN.md` : « aucune ombre colorée, aucun flou d'arrière-plan ».
- Le contrôle de contraste ignore toute paire dont une couleur est transparente (`theme/contrast.js`, `theme/check-contrast.js`) ; à l'exécution, `registerThemes` ne fait aucun contrôle de contraste (`theme.service.ts`, relu par `architect`), il renvoie `void` et écarte en console un thème mal formé ; `checkContrast` n'est appelé que par `lib/check.mjs` et le Theme builder.
- La validation des valeurs n'a pas de bornes numériques (`theme/values.js` : `DIMENSION`, `NUMBER`) ; `isSafeCssValue` n'est appliqué qu'à l'exécution (`theme/resolve.js`).
- Le cadre n'a pas une seule couleur : en-tête `surface-raised` (`tokens/src/components/shell.tokens.json`), menu, volet et barre du bas `surface` (`app-shell.component.css`, `app-tabbar.component.css`) ; contenus et couches sont tous sur `surface-raised`.
- Les composants peignent leur fond par un raccourci `background:` sur l'hôte et leurs propres ombres (`card.component.css`, `dialog.component.css`, `.lc-menu-panel` de `ui-angular.css`) ; il n'y a pas de `@layer` dans le dépôt.
- La zone de contenu de `lc-app-shell` (`.lc-shell__main`) est peinte en `surface-sunken` opaque, par-dessus l'hôte.
- Émission : `resolveTheme` fusionne toutes les valeurs de la base et `renderThemeCss` les émet toutes (`theme/resolve.js`) ; au build, tout token `sys` est émis avec ses références (`lib/build-all.mjs`). Les tokens de composant sont résolus sur la racine du thème (`dist/css/lc-tokens.css`).

Un essai sur captures (feuille ajoutée à la capture seulement) a montré que rendre `surface*` transparent rend aussi transparents les champs, pastilles et panneaux : il faut une matière par famille, pas des couleurs `sys` transparentes.

Navigateurs (vérifié dans `web-features` 3.49.0, 2026-12-08) : `backdrop-filter` Baseline 2024 (16 sept. 2024 ; Chrome 76, Firefox 103, Safari 18) ; `color-mix()` Baseline 2023 ; `forced-colors` Baseline ; `prefers-reduced-transparency` hors Baseline (Chrome, Edge 118). Outillage vérifié : Playwright 1.65 émule `forcedColors`, `contrast`, `media: print` ; `prefers-reduced-transparency` s'émule sous Chromium par le protocole DevTools (`Emulation.setEmulatedMedia`, essai du 2026-12-08 : `matchMedia` vrai, règle appliquée). WebKit n'est pas installé sur le poste de la session : les preuves WebKit y seront « non lancées ».

## 2. Objectifs
- O1 : un thème peut donner à chacune des trois familles une matière : teinte (transparente ou non), flou et saturation de l'arrière-plan, dégradé, reflet de bord.
- O2 : un thème peut poser un décor de fond de l'application : couleur et dégradés.
- O3 : un thème peut mettre un dégradé sur le bouton d'action principale.
- O4 : sans réglage, rien ne change (thèmes du kit, de copro-ticket et de Syndeo), sauf la marque de la ligne cochée d'un tableau (décision 19).
- O5 : la lisibilité est garantie : retour automatique au plein dans les cas décidés ; contrôle de contraste des couleurs transparentes et des dégradés ; refus d'un thème illisible, au build comme à l'exécution.

## 3. Hors périmètre (non-objectifs)
- Images et textures (types `image`, registre d'images, fichiers au build) : second lot.
- Réfraction « liquid glass » (filtre SVG dans `backdrop-filter: url()`), Chromium seul.
- Formes irrégulières, découpes, bordures en image (niveau 3).
- Dégradés ou matière sur pastilles, badges, interrupteurs, champs, boutons autres que l'action principale, infobulles et toasts.
- Animation du décor ou du flou.
- Édition de ces tokens dans le Theme builder (il ne les affiche pas dans ce lot).
- Le thème verre de Syndeo (dépôt syndeo).

## 4. Utilisateurs et cas d'usage
**Utilisateur principal** : le développeur d'une application consommatrice qui écrit son thème (`*.tokens.json` compilé par `lc-tokens`, ou thème enregistré à l'exécution). Il connaît les tokens `sys` ; il ne connaît pas forcément le contraste des couleurs transparentes. L'utilisateur final voit le résultat sans rien régler.

| Acteur | Cas d'usage | Résultat attendu |
|---|---|---|
| Développeur d'application | Écrit un thème verre : fond en taches (dégradés radiaux), cadre et couches transparents et floutés, contenus plus opaques | Compilation réussie si le contraste passe ; refus nommant chaque paire, échantillon et ratio sinon |
| Application qui enregistre un thème à l'exécution | Thème illisible | Thème refusé, non appliqué, issues rendues |
| Personne qui demande moins de transparence (Chrome, Edge) ou « Augmenter le contraste » | Ouvre l'application | Surfaces pleines, sans flou ; décor gardé |
| Personne en contraste élevé (Windows) | Ouvre l'application | Aucun flou, aucun dégradé, aucun décor : couleurs du système |
| Personne sur un navigateur sans flou | Ouvre l'application | Surfaces pleines (couleur de repli), décor gardé |
| Impression | Imprime une page | Surfaces pleines, sans flou ni dégradé `[proposition]` |
| Application existante | Met à jour le kit | Aucun changement visible |

## 5. Solution proposée
### 5.1 Vue d'ensemble de l'architecture
1. **Tokens** (`packages/tokens`) : groupes `sys.material.<chrome|content|layer|action>` et `sys.decor` (§ 5.2). Les tokens `sys.material.*` et `sys.decor.*` portent un marqueur « émis seulement si le thème les règle » : `renderThemeCss`, le filtre du build et le calcul des valeurs de base les sautent quand le thème garde la valeur par défaut. Un thème qui ne règle pas de matière n'émet donc **aucune** variable de matière ni de décor (ni teinte, ni `-solid`, ni `-layers`, ni `-backdrop`) : les composants lisent `var(--lc-sys-material-<f>-fill, <couleur sys d'aujourd'hui>)`, donc une redéfinition locale des couleurs `sys` (Syndeo, sous l'en-tête) continue de changer les surfaces qui les lisent directement. Les tokens de composant gardent leur référence actuelle à `sys.color` ; un thème qui règle la teinte d'une famille la reporte, par le cœur, sur les tokens de composant de cette famille (liste unique dans le cœur, `theme/material.js` `[proposition : chemin]`, lue par le build, l'exécution et le test CA-18), émis dans le sélecteur du thème ; la feuille du thème doit donc être chargée après `lc-tokens.css` (à spécificité égale, la dernière gagne ; écrit dans le `README`). Les composants lisent aussi `-backdrop` et `-layers` avec repli `none`. `GROUP_BY_ROOT` de `lib/theme-data.mjs` reçoit `material` et `decor` (sinon le Theme builder lève une erreur), sans les rendre éditables. Vérifié : ces tokens sont déjà résolus à la racine du thème aujourd'hui (`dist/css/lc-tokens.css`, `--lc-card-background: var(--lc-sys-color-surface-raised)` déclaré sur la racine), le comportement ne change donc pas pour eux. Les surcharges des applications (variables de composant posées à une spécificité supérieure) continuent de gagner.
2. **Cœur de thème** (`packages/tokens/theme`, partagé par `lc-tokens` et le navigateur) : grammaires et bornes ; calcul des **couleurs de repli opaques** (`fillSolid`, une seule fonction appelée par le build et l'exécution) ; calcul des **couches** de chaque famille (reflet puis dégradé, ou `none`) ; émission, **dans le sélecteur du thème lui-même**, des blocs de repli pour les seules familles transparentes ; contrôle de contraste avec composition de l'alpha ; refus à l'exécution.
3. **Composants** (`packages/angular`) : une seule règle partagée dans `styles/ui-angular.css`. Les surfaces sont désignées par des listes `:is()` de classes d'hôte stables (`lc-card`, `lc-dialog`…) et, pour les éléments intérieurs, par l'attribut `data-lc-material` posé dans le gabarit. La règle ne pose que `backdrop-filter` et `background-image` (spécificité doublée), jamais `background-color` ni `box-shadow` : chaque composant garde sa teinte et ses ombres. `lc-app-shell` peint le décor.

Pour remplacer le mécanisme (filtre SVG plus tard) : la règle partagée de `ui-angular.css` et la grammaire de `backdrop` (`theme/values.js`). Pour ajouter un composant à une famille : sa classe d'hôte dans les trois listes de la famille (`ui-angular.css` : règle partagée, imbrication, contraste élevé), ou `data-lc-material="<famille>"` dans son gabarit ; son fond lit `var(--lc-<jeton>, var(--lc-sys-material-<f>-fill, <couleur sys>))`, ou `-solid` s'il est collant ; une ligne dans `HOSTS` ou `INNER` de `tools/qa/effets-decor.static.test.mjs` (CA-18) ; si le kit déclare ce jeton de fond, une ligne de `MATERIAL_REPORT` (`theme/material.js`) et de `REPORT` du test CA-18. Pour ajouter une famille : `theme/material.js` (`FAMILIES`, `MATERIAL_REPORT`), `theme/check-theme.js` (`FALLBACKS` si le défaut n'est pas `surface-raised`), `sys/default.tokens.json`, `sys/dark.tokens.json`, `data.generated.js` régénéré, `ui-angular.css` (trois listes et règle de la famille), `tools/qa/effets-decor.static.test.mjs` (D167, relecture `architect` de T5).

**Inventaire** (vérifié dans le CSS par `architect`, 2026-12-08) :

| Famille | Surfaces | Teinte par défaut |
|---|---|---|
| Cadre, en-tête (`chrome.header-fill`) | en-tête de `lc-app-shell` ; barre de page (`lcPageHeader`), qui lit `shell.header-background` | `surface-raised` |
| Cadre, barres (`chrome.bar-fill`) | menu latéral, volet (`aside`), barre du bas (`lc-app-tabbar`) | `surface` |
| Contenus (`content.fill`) | `lc-card`, `lc-kpi-card`, conteneur de `lc-data-table`, `.lc-table__scroll` (cellules pleines sous une matière, décision 24), `.lc-message-thread__log`, `lc-choice-card` | `surface-raised` |
| Couches (`layer.fill`) | `lc-dialog`, `lc-sheet`, tiroir, `.lc-menu-panel`, `.lc-combobox-panel`, `lc-calendar`, `lc-toggletip` (sa boîte `.lc-toggletip__box` ; la flèche, hors de la boîte, garde une teinte pleine, et l'enveloppe transparente n'est pas floutée : D167, contrôle écran de T4), panneau de filtre de colonne | `surface-raised` |
| Action (`action.fill-image`) | `button[lcButton]` `themeColor="primary"`, remplissage plein | dégradé `none` |

**Toujours pleins**, quel que soit le thème : champs et leur cadre, pastilles, `lc-badge`, interrupteur, contrôle segmenté, pistes de `progress-bar` et `skeleton`, filets, anneau de focus, entrée de navigation active, `lc-toast`, infobulle, et les **éléments collants** sous lesquels du texte défile (D167, décision 20 : ni l'en-tête et le pied du tiroir ou du dialogue, où rien ne défile dessous, ni une « barre collante du fil », qui n'existe pas ; en-tête, titre et cellules collantes du tableau ; titre de `lc-data-table`) qui prennent la couleur de repli opaque de leur famille.

**Zone de contenu** : `shell.content-background` garde `surface-sunken` par défaut ; un thème verre la met à `transparent` pour laisser voir le décor (documenté).

### 5.2 Modèle de données (tokens)
`[proposition : noms]` ; contrat public une fois validés. `<f>` ∈ `chrome`, `content`, `layer`.

| Token | Type | Défaut | Bornes | Rôle |
|---|---|---|---|---|
| `sys.material.chrome.header-fill` | color | `{sys.color.surface-raised}` | alpha ≥ 0,15 (décision 12) | teinte de l'en-tête et de la barre de page |
| `sys.material.chrome.bar-fill` | color | `{sys.color.surface}` | alpha ≥ 0,15 (décision 12) | teinte du menu, du volet, de la barre du bas |
| `sys.material.content.fill` | color | `{sys.color.surface-raised}` | alpha ≥ 0,15 (décision 12) | teinte des contenus |
| `sys.material.layer.fill` | color | `{sys.color.surface-raised}` | alpha ≥ 0,15 (décision 12) | teinte des couches |
| `sys.material.<f>.backdrop` | backdrop | `none` | `none`, ou `blur(Npx)` N entier de 1 à 40, suivi ou non de `saturate(S)` S de 1 à 2, puis ou non de `brightness(B)` B de 0,9 à 1,1 (décision 13) | flou, saturation et éclaircissement de l'arrière-plan |
| `sys.material.<f>.fill-image` | gradient | `none` | grammaire ci-dessous | dégradé posé sur la teinte |
| `sys.material.<f>.edge` | color | `transparent` | couleur | reflet de bord : ligne de 1 px en haut, dessinée en couche de dégradé |
| `sys.material.action.fill-image` | gradient | `none` | grammaire | dégradé du bouton d'action principale ; `button.tokens.json` le référence |
| `sys.decor.background-image` | gradient | `none` | grammaire | fond de l'application, au-dessus de `sys.color.background` |

Les tokens de composant (`shell.header-background`, `shell.nav-background`, `card.background`, etc.) gardent leur valeur par défaut et leur nom ; le report décrit au § 5.1 ne s'applique que si le thème règle la teinte de la famille. Teintes de famille : formes de couleur que `parseColor` sait lire (hexadécimal, `rgb()`/`rgba()`, `transparent`) `[proposition]`, pour pouvoir lire l'alpha et composer.

**Types nouveaux** (chaînes, comme `shadow` ; en DTCG, `gradient` désigne un tableau d'arrêts : écart écrit dans l'ADR) :
- `backdrop` : motif fermé ci-dessus, espaces simples uniquement.
- `gradient` : `none`, ou une liste de **1 à 6** dégradés séparés par `, ` ; chacun `linear-gradient(` angle facultatif (`-?\d{1,3}deg`) puis 2 à 8 arrêts `)`, ou `radial-gradient(` `circle|ellipse` facultatif, `at X% Y%` facultatif, 2 à 8 arrêts `)`. Arrêt : couleur de la grammaire `COLOR`, position facultative `\d{1,3}(\.\d{1,2})?%` (0 à 100). Espaces simples uniquement (pas `\s`). `FORBIDDEN` appliqué avant le motif. Rien d'autre : pas de `url(`, `var(`, `env(`, `attr(`, `conic-`, `repeating-`. Longueur maximale propre au type : 1 200 caractères `[proposition]`.
- Bornes numériques : métadonnées `min`/`max` dans le schéma généré, appliquées par `validate.js`, au build comme à l'exécution.

**Variables dérivées** émises par le cœur (build et exécution, même fonction) :
- `--lc-sys-material-<teinte>-solid` : émise seulement pour une teinte réglée d'alpha < 1 : la teinte composée sur `sys.color.background` (« source sur fond », canaux sRGB, arrondi à l'entier). Les éléments collants lisent `var(--lc-sys-material-<teinte>-solid, var(--lc-sys-material-<teinte>, <couleur sys d'aujourd'hui>))`.
- `--lc-sys-material-<f>-layers` : émise seulement si `edge` ou `fill-image` est réglé : `linear-gradient(<edge> 0 1px, transparent 1px)` si `edge` n'est pas `transparent`, puis `fill-image` si ce n'est pas `none`.

### 5.3 API / interfaces
**Règle partagée** (`styles/ui-angular.css`, forme `[proposition]`, principe fixé) :
```css
:is(.lc-card, .lc-kpi-card, …, [data-lc-material="content"]):is(.lc-card, .lc-kpi-card, …, [data-lc-material="content"]) {
  backdrop-filter: var(--lc-sys-material-content-backdrop);
  background-image: var(--lc-sys-material-content-layers);
}
/* idem chrome (en-tête, barres), layer */
:is(<toutes familles>) :is(<toutes familles>) { backdrop-filter: none; } /* imbriqué : pas de second flou */
@media (forced-colors: active) {
  :is(<toutes familles>, .lc-app-shell) { backdrop-filter: none; background-image: none; }
  :is(<toutes familles>) { background-color: Canvas; color: CanvasText; border: 1px solid CanvasText; } /* l'alpha d'un fond peut survivre à la substitution des couleurs */
}
```
Avec les défauts, `backdrop` et `layers` valent `none` : aucun contexte d'empilement, aucun bloc conteneur nouveau, rendu identique.

**Replis** : émis par le cœur, **dans le sélecteur du thème** (pas sur `:root`), **seulement pour les familles dont la teinte est transparente** :
```css
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more), print {
  <sélecteur du thème> { --lc-sys-material-content-fill: <solid>; --lc-sys-material-content-backdrop: none; --lc-sys-material-content-layers: none; }
}
@supports not (backdrop-filter: blur(1px)) { <sélecteur du thème> { …-fill: <solid>; …-layers: none; } }
```
**Surfaces pleines à la demande** (décision 14) : les mêmes déclarations que le bloc `@media` ci-dessus sont émises une seconde fois sous chaque sélecteur du thème suffixé par `[data-lc-surfaces="solid"]` (par exemple `:root[data-lc-surfaces="solid"], [data-theme="default"][data-lc-surfaces="solid"]`) ; l'application pose ou retire l'attribut sur `<html>`. Le décor reste, comme sous la demande de moins de transparence. Aucun écran ni service dans le kit.

`<sélecteur du thème>` reprend la liste complète du thème (pour `default` : `:root, [data-theme="default"]`). Au build, Style Dictionary ne sait pas émettre ces blocs ni les variables dérivées : le cœur les ajoute après le rendu de `buildCss`. Le décor reste sous ces replis (décision 10), sauf `forced-colors` et l'impression, où une règle `@media print` de `ui-angular.css` retire le décor de `lc-app-shell` `[proposition]`. Une teinte transparente posée volontairement par une application sur une variable de composant (Syndeo : barre de page `transparent`) n'est pas touchée.

**Décor** : `lc-app-shell` peint `background-color: var(--lc-sys-color-background)` et `background-image: var(--lc-sys-decor-background-image)` sur une couche fixe derrière son contenu (pseudo-élément `position: fixed; inset: 0; z-index: -1; pointer-events: none`, pas `background-attachment: fixed`) `[proposition : forme]`. Aucun élément ajouté au DOM.

**Contrôle de contraste** (`checkContrast`, CLI `lc-tokens check`, `registerThemes`) :
- **Échantillons de fond** dérivés, non déclarés : `sys.color.background`, et chaque arrêt de `decor.background-image` composé sur `sys.color.background`.
- Une teinte transparente est composée sur chaque échantillon ; le pire ratio compte. Un dégradé de surface : chaque arrêt composé sur la teinte composée.
- Paires nouvelles (seuils WCAG 2.2 inchangés) :
  - texte : `on-surface`, `on-surface-muted` sur `content.fill`, `layer.fill`, `chrome.bar-fill` ; pour l'en-tête, les paires de `shellHeaderPairs` (`shell.header-color`) sur `chrome.header-fill` ; `on-surface`, `on-surface-muted` directement sur chaque échantillon (titre et texte posés sur le décor) ; `on-primary` sur chaque arrêt de `action.fill-image` (4,5:1) ;
  - non textuel (3:1) : `border-strong` et `focus-ring` sur chaque teinte composée ;
  - pire cas des surfaces qui flottent sur du contenu : `chrome.bar-fill` et `layer.fill` composés sur `on-surface` (texte qui défile dessous), avec `on-surface` dessus ; `chrome.header-fill` composé sur `on-surface`, avec les textes de l'en-tête dessus (paires de `shellHeaderPairs`) (D167 : corrigé après la relecture de T3, un en-tête sombre à texte clair était refusé à tort) ;
  - empilement : `content.fill` composé sur `layer.fill` composé sur chaque échantillon ;
  - couleurs de repli `-solid` testées comme des teintes opaques.
- Issue nouvelle : `contrast-translucent` (paire, échantillon, ratio, seuil).
- **Refus** : `lc-tokens build` et `check` échouent (code de sortie non nul), pour toute paire en échec, transparente ou non (décision 11). À l'exécution, c'est un ajout : `registerThemes` appelle le contrôle et renvoie `{ refused: [{ name, issues }] }` au lieu de `void` (changement de contrat, permis en phase de développement) ; un thème refusé est absent de la feuille `#lc-runtime-themes` et `setCustomTheme(nom)` l'ignore. Le code du contrôle est importé normalement et `registerThemes` reste synchrone (décision 17). Taille mesurée en T3 : contrôle d'environ 4,3 Ko minifiés, 1,5 Ko compressés. À l'exécution, l'en-tête est contrôlé avec les mêmes paires qu'au build.
- **Prévisualisation** (`preview()`, variables en ligne sur `<html>`) : ne calcule ni `-solid`, ni `-layers`, ni replis, ni report ; limite écrite, le Theme builder étant hors périmètre.
- `isSafeCssValue` est appliqué aussi au build (parité).

**Mouvement** : `backdrop-filter`, les teintes et le décor ne sont jamais animés ; l'ouverture d'une couche reste en opacité et transformation. Pendant son animation d'entrée, une couche animée en opacité ne floute pas encore (limite du navigateur) : la matière est posée sur l'élément animé lui-même `[proposition]`, sinon la limite est documentée (§ 6).

### 5.4 Interface utilisateur
- **Aucun impact visible avec les thèmes existants** (O4, CA-1, CA-2).
- **Thème de démonstration « Verre »** (clair et sombre), fichier `packages/tokens/test-fixtures/verre.tokens.json` `[proposition : chemin]` : fond doux en dégradés radiaux, cadre et couches floutés, contenus plus opaques, reflet sur le cadre et les couches seulement. Il sert de témoin aux tests et de référence pour Syndeo.
- **Page Storybook de test** « Thèmes / Effets et décor » : témoin (thème par défaut) puis « Verre » clair et sombre ; les trois familles (en-tête et menu ; carte, KPI, tableau avec en-tête collant, ligne survolée et sélectionnée ; dialogue, menu, combobox) ; les éléments toujours pleins à côté (champs au repos, au focus, en erreur ; badges ; interrupteur ; bouton principal ; toast ; infobulle) ; une carte dans un dialogue ; un tableau qui défile sous son en-tête collant. Elle sert de page de référence aux tests en navigateur.
- **États** sur une surface transparente : survol et sélection en surcouche (`color-mix` sur `currentColor` ou `primary` à faible taux ; le survol l'était déjà pour `lc-table`, pas pour `lc-data-table` ni pour la sélection, D167), jamais par changement de teinte ; sélection marquée aussi par le filet de 2 px, dans tous les thèmes (décision 19).
- **Reflet** : une ligne de 1 px en haut ; le thème « Verre » ne le met pas sur les contenus.
- **Accessibilité** : décor posé par CSS, ne capte pas le pointeur, aucun élément lu ; anneau de focus et filets opaques et contrôlés à 3:1 sur la teinte composée.
- **`DESIGN.md`**, règle réécrite (proposition de `ui-ux-designer`) : « **La règle du plat au repos.** Une ombre signale une couche, jamais une décoration ; aucune ombre colorée. Le kit est plat par défaut : aucun flou d'arrière-plan, aucun dégradé. Un thème peut déclarer une matière (verre) pour le cadre, les contenus ou les couches, à condition de passer le contrôle de contraste ; champs, pastilles, filets, anneau de focus et en-têtes collants restent pleins, et tout redevient plein sur demande de la personne. » Lignes à aligner : « ni un dégradé, une ombre décorative » (ajouter « hors thème qui le déclare ») ; le « papier chaud » reste la direction par défaut, le verre est une variante de thème.

## 6. Cas limites et gestion des erreurs
- **Surface dans une surface** : la surface imbriquée garde sa teinte mais pas de flou (règle partagée) ; le contraste est contrôlé sur l'empilement.
- **Propriétés qui coupent le flou** : sur un ancêtre d'une surface floutée, `opacity` < 1, `filter`, `mask`, `clip-path`, `mix-blend-mode` ou un autre `backdrop-filter` forment une racine d'arrière-plan : le flou ne voit plus ce qui est derrière l'ancêtre (relevé par le skill `glassmorphism`, `references/evidence.md`, à vérifier contre la spécification Filter Effects 2). Les gabarits du kit n'en posent pas sur les ancêtres des surfaces de famille (CA-25) ; une couche animée en opacité est traitée au § 5.3.
- **Bloc conteneur** : une surface floutée devient le bloc conteneur de ses descendants `position: fixed` et crée un contexte d'empilement. Vérifié par `architect` : le voile du menu (`.lc-shell__backdrop`) est hors de l'en-tête, du menu et du volet ; le test CA-5 le contrôle.
- **Couche animée** : pas de flou pendant l'entrée si la matière est sous un parent animé en opacité (§ 5.3).
- **`surface-sunken`** (en-têtes de tableau, fil, KPI) : posé plein dans une carte de verre, il fait une plaque opaque ; c'est au thème de le rendre transparent s'il le veut ; non traité par le kit dans ce lot.
- **Surcharges locales** : une variable de composant redéfinie par l'application (Syndeo re-scope `on-surface` et `surface-*` sous l'en-tête, `coque.css`) n'est ni contrôlée ni couverte par les replis, comme aujourd'hui. Avec un thème sans matière, les surfaces qui lisent `sys` directement (dialogue, `.lc-menu-panel`) suivent la redéfinition comme aujourd'hui (CA-22) ; celles qui lisent un token de composant (carte, en-tête) ne la suivent déjà pas. Dans un thème qui règle une teinte, une redéfinition locale des couleurs `sys` ne change plus les surfaces de cette famille.
- **En-tête collant de `lc-table` sous une matière** (D167, relecture `architect` de T5) : son fond lit `-solid` avant `--lc-table-header-background`, que le kit déclare toujours ; une application qui pose ce jeton (copro-ticket) le voit ignoré sous un thème à matière, pas sans matière. Exception écrite à « les surcharges des applications continuent de gagner ».
- **Feuille modale dans une feuille modale** : chacune garde son flou (règle d'imbrication sans les `<dialog>` modaux, T5), donc deux flous empilés ; non traité, limite écrite.
- **Animation des couches** : la matière posée sur l'élément animé ne se prouve pas par un test automatique ; limite écrite.
- **`prefers-reduced-transparency` absent** (Firefox, Safari) : la demande n'existe pas par ce moyen ; repli écrit (ADR-0009) : le verre reste et le contrôle de contraste garantit la lecture ; « Augmenter le contraste » (`prefers-contrast: more`, Baseline) couvre macOS et iOS.
- **Thème sombre** : mêmes tokens dans `dark.tokens.json`, mêmes contrôles ; le thème « Verre » a ses taches sombres, donc ses propres échantillons.
- **Saturation** : `saturate` au-dessus de 1,5 peut faire virer un décor sombre ; borne 2, le thème « Verre » sombre reste à 1,5 au plus `[proposition]`.

## 7. Sécurité, performance, observabilité
- **Sécurité et données** (relu par `security-reviewer` le 2026-12-08) :
  - Aucune donnée personnelle.
  - Injection CSS : grammaires fermées (§ 5.2), espaces simples, `FORBIDDEN` avant motif, longueur bornée, bornes numériques ; `isSafeCssValue` au build et à l'exécution. Aucune adresse dans une feuille dans ce lot (images reportées).
  - Déni de service par thème partagé (flou 5000 px, teinte à alpha 0,01 rendant une confirmation illisible) : bornes refusées à la validation, contraste refusé à l'exécution.
  - CSP : un thème à l'exécution est injecté dans un `<style>` (`theme.service.ts`), bloqué sous `style-src 'self'` sans nonce ni `unsafe-inline` ; limite préexistante, documentée dans le `README` des tokens.
  - Cas d'abus retenus : dégradé avec `url(`, `URL(`, `u\72l(`, `var(`, `env(`, `attr(`, saut de ligne ou espace insécable (CA-13) ; bornes dépassées (CA-13) ; thème illisible à l'exécution (CA-12).
- **Performance** : le flou coûte à chaque défilement. Mesures : un seul flou par pile (pas de flou imbriqué), flou plafonné à 40 px, rien d'animé. Coût sur téléphone ancien non mesurable automatiquement : risque (§ 12).
- **Logs** : avertissements console en développement seulement.

## 8. Alternatives envisagées
| Option | Avantages | Inconvénients | Retenue ? |
|---|---|---|---|
| A. Couleurs `sys.color.surface*` transparentes, flou posé par l'application | Rien à changer dans le kit | Champs, pastilles, panneaux transparents (vu sur captures) ; aucun repli ni contrôle | Non |
| B. Matière par famille, règle partagée, repli calculé (cette spec) | Générique, neutre par défaut, un seul endroit à changer | Contrat de tokens élargi ; contrôle de contraste plus complexe | **Oui** |
| C. Un token de matière par composant | Très fin | Des dizaines de tokens, cohérence non garantie | Non |
| D. Feuille de style libre par thème (niveau 3) | Liberté totale | Ni contraste ni garde-fou d'injection | Non |
| E. Attribut `data-lc-material` sur chaque hôte | Uniforme | ~20 gabarits modifiés ; les listes de classes stables suffisent | Non (attribut seulement sur les éléments intérieurs) |
| F. Échantillons de fond déclarés par le thème | Simple | Contrôle sur parole, peut diverger du décor réel | Non (échantillons dérivés) |

## 9. Plan de test
- **Unitaires** (`senior-developer`) : grammaires et bornes ; `fillSolid` ; calcul de `layers` ; émission des replis ; contraste composé.
- **Acceptation** (`qa-engineer`) :
  - Node : `packages/tokens/theme/material.test.mjs` (CA-9, CA-13, CA-17), extension de `contrast.test.mjs` et `lib/theme-cli.test.mjs` (CA-10, CA-11), tests de l'exécution (CA-12).
  - Statique : `tools/qa/effets-decor.static.test.mjs` (blocs de repli et `forced-colors`, CA-7, CA-18, CA-21) ; taille du paquet (T3).
  - Navigateur : `tools/qa/effets-decor-browser.mjs` sur la page Storybook de test, Chromium et WebKit ; `prefers-reduced-transparency` par le protocole DevTools (Chromium) ; `contrast: 'more'`, `forcedColors: 'active'` et `media: 'print'` par Playwright. Sans WebKit sur le poste, ses preuves sont « non lancées », pas vertes. Suite ajoutée à `tools/qa/run.mjs`, `criteres.json` régénéré.
- **Instantanés de non-régression** : pris sur `main` à `4362f6f` avant tout changement (T0) : variables calculées sur `<html>` par thème, et rendu de la page de test construite dans une copie de travail temporaire de `4362f6f` (la page n'y existe pas encore, son balisage y est ajouté sans rien changer au kit) ; thèmes de copro-ticket (`harmonie-clair`, `harmonie-sombre`) et de Syndeo recopiés figés dans `packages/tokens/test-fixtures/`.
- **Bout en bout** : N/A (bibliothèque) ; la maquette Syndeo sera le consommateur réel.
- **Architecture** : CA-18.

## 10. Critères d'acceptation
Navigateurs : Chromium obligatoire ; WebKit lancé là où il est installé, sinon « non lancé ».
- [ ] CA-1 (O4) : pour `default`, `dark` et les copies figées de `harmonie-clair`, `harmonie-sombre` et du thème Syndeo, chaque variable `--lc-*` présente dans l'instantané de `4362f6f` a la même **valeur calculée** sur `<html>` (le texte déclaré peut changer) ; aucune variable `--lc-sys-material-*` ni `--lc-sys-decor-*` n'est émise.
- [ ] CA-2 (O4) : sur la page de test, thème par défaut, pour chaque élément : `backdrop-filter` (et `-webkit-backdrop-filter`) calculé vaut `none`, et `background-image` calculé est égal à celui de l'instantané de `4362f6f` (T0).
- [ ] CA-3 (O1) : trois thèmes de test, chacun réglant une seule famille (`content` : `blur(18px) saturate(1.5)` ; `chrome` : `blur(12px) saturate(1.2)` ; `layer` : `blur(24px)`) : chaque surface de l'inventaire de cette famille a ce `backdrop-filter` calculé, celles des autres familles `none`.
- [ ] CA-4 (O1, O5) : avec les trois familles à alpha 0,3 et floutées : les éléments « toujours pleins » (§ 5.1, sélecteurs listés dans le test) ont un fond d'alpha 1 et `backdrop-filter: none` ; les éléments collants ont le fond `-solid` de leur famille ; `outline-color` du focus et `border-color` des contrôles ont un alpha 1.
- [ ] CA-5 (O1) : thème « Verre » : une surface de famille posée dans une autre (carte dans un dialogue) a `backdrop-filter: none` ; menu ouvert sur téléphone, le voile `.lc-shell__backdrop` a la taille de la fenêtre (`getBoundingClientRect`), preuve qu'aucune surface floutée n'est son bloc conteneur.
- [ ] CA-6 (O5) : sous `prefers-reduced-transparency: reduce` (protocole DevTools, Chromium seulement), sous `contrast: 'more'` et sous `media: 'print'`, chaque surface d'une famille transparente a `backdrop-filter: none`, un fond égal à `--lc-sys-material-<teinte>-solid`, `background-image: none` ; la couche de décor de `lc-app-shell` garde son `background-image` sous les deux premiers et vaut `none` à l'impression ; une surface d'une famille opaque et la barre de page `transparent` de la copie Syndeo sont inchangées.
- [ ] CA-7 (O5) : sous `forcedColors: 'active'`, thème « Verre », aucune surface ni la couche de décor de `lc-app-shell` n'a de `backdrop-filter` ni de `background-image`, et chaque surface de famille a un fond d'alpha 1 et une bordure de 1 px ; et le test statique trouve le bloc `@media (forced-colors: active)` dans la feuille globale.
- [ ] CA-8 (O5) : repli sans flou : la feuille d'un thème transparent avec reflet et dégradé, rechargée dans le test avec la condition `@supports not (backdrop-filter: blur(1px))` inversée par substitution de texte, donne à chaque surface de famille transparente le fond `-solid` et `background-image: none`.
- [ ] CA-9 (O5) : composition : `rgba(255,255,255,0.6)` sur `#eef1f4` donne exactement `rgb(248, 249, 251)` ; `rgba(255,255,255,0.6)` sur `#1a1a2e` donne exactement `rgb(163, 163, 171)` ; alpha 0 donne le fond ; alpha 1 donne la source.
- [ ] CA-10 (O5) : `lc-tokens check` d'un thème où `content.fill` = `rgba(255,255,255,0.4)`, `decor.background-image` a un arrêt `#1a1a2e`, `on-surface-muted` = `#5b6670` échoue, code de sortie non nul, avec au moins l'issue `contrast-translucent` pour `on-surface-muted` sur `content.fill` composé sur l'échantillon `#1a1a2e`, ratio sous 2 (le ratio attendu est calculé dans le test par une formule WCAG indépendante) ; le même thème avec cet arrêt remplacé par `#eef1f4` passe ; les thèmes « Verre » clair et sombre passent.
- [ ] CA-11 (O5) : pour chaque paire ci-dessous, le test construit un thème juste sous le seuil (ratio dans [seuil − 0,3 ; seuil[) qui échoue et un jumeau juste au-dessus (ratio dans [seuil ; seuil + 0,3]) qui passe, les ratios étant calculés dans le test par une formule WCAG indépendante : `on-primary` sur un arrêt de `action.fill-image` (4,5) ; `focus-ring` sur une teinte composée (3) ; `border-strong` sur une teinte composée (3) ; `on-surface` directement sur un échantillon de décor (4,5) ; `on-surface-muted` directement sur un échantillon de décor (4,5) ; `layer.fill` composé sur `on-surface`, `on-surface` dessus (4,5) ; `chrome.bar-fill` composé sur `on-surface`, `on-surface` dessus (4,5) ; une paire de `shellHeaderPairs` sur `chrome.header-fill` composé (4,5) ; `content.fill` composé sur `layer.fill` composé sur un échantillon (4,5).
- [ ] CA-12 (O5) : `registerThemes` avec un thème lisible et le thème de CA-10 : le thème de CA-10 est absent de `#lc-runtime-themes`, `setCustomTheme` avec son nom ne change pas la valeur calculée de `--lc-sys-material-content-fill` sur `<html>`, et le retour contient `refused` avec son nom et ses issues ; le thème lisible est appliqué.
- [ ] CA-13 (O1, O5) : validation, table écrite dans le test : acceptés (`none` ; linéaire avec et sans angle ; radial `circle` et `ellipse` ; `at 30% 20%` ; positions `0%` et `100%` ; 2 et 8 arrêts ; liste de 6 dégradés ; `blur(1px)`, `blur(40px)`, `saturate(1)`, `saturate(2)`, `brightness(0.9)`, `brightness(1.1)`, `blur(5px) saturate(1.9) brightness(1.04)` ; teinte à alpha 0,15) ; refusés, un cas par entrée (`url(`, `URL(`, `u\72l(`, `var(`, `env(`, `attr(`, `@import`, `/*`, `conic-gradient`, `repeating-linear-gradient`, `;`, `{`, `}`, `<`, `>`, `\`, saut de ligne, U+00A0, U+2028, 1 arrêt, 9 arrêts, 7 dégradés, position `101%`, couleur `red`, `blur(0px)`, `blur(12.5px)`, `blur(41px)`, `saturate(0.99)`, `saturate(2.1)`, `brightness(0.89)`, `brightness(1.2)`, `brightness(1.04) saturate(1.9)` (ordre inversé), teinte à alpha 0,14, valeur au-delà de la longueur maximale) ; une entrée hostile de longueur maximale est validée en moins de 500 ms, et le temps pour 1 200 caractères est moins de 20 fois celui pour 120 ; mêmes résultats au build et à l'exécution ; le schéma généré porte les bornes `min`/`max`.
- [ ] CA-14 (O2) : avec `decor.background-image` réglé, la couche de décor de `lc-app-shell` (lue par le test sans figer son sélecteur) a ce `background-image` calculé (comparé à la valeur calculée par le navigateur pour la même chaîne), sur `sys.color.background` ; `pointer-events: none` ; le nombre de nœuds du DOM est le même avec et sans décor ; `document.elementFromPoint` sur une zone de fond ne renvoie jamais la couche de décor.
- [ ] CA-15 (O1) : avec `edge` et `fill-image` réglés pour une famille, ses surfaces ont `background-image` = ligne de reflet puis dégradé ; avec `edge: transparent` et `fill-image: none`, `none`.
- [ ] CA-16 (O3) : avec `action.fill-image` réglé, `button[lcButton]` `themeColor="primary"` plein a ce `background-image` ; en contour, en texte, et les autres couleurs n'en ont pas.
- [ ] CA-17 (O1, O2, O3) : pour un thème réglant tous les nouveaux tokens, `renderThemeCss` et `lc-tokens build` émettent les mêmes déclarations (variables, valeurs, `-solid`, `-layers`, report sur les tokens de composant, blocs de repli avec la liste complète du sélecteur) ; `isSafeCssValue` est appliqué par les deux ; un thème sans matière n'émet aucune variable `--lc-sys-material-*` ni `--lc-sys-decor-*` ; feuille du thème chargée après `lc-tokens.css`, le report gagne.
- [ ] CA-18 (O1) : test statique : dans les feuilles des composants et de `styles/`, `backdrop-filter` n'apparaît que dans `styles/ui-angular.css` (le code du cœur de thème et sa sortie générée sont hors du test) ; chaque classe des listes de familles, lues dans `ui-angular.css`, existe dans un composant ; chaque élément intérieur de l'inventaire porte `data-lc-material` de sa famille ; la liste de report du cœur correspond aux listes de `ui-angular.css`.
- [ ] CA-19 (O5) : CA-3 et CA-6 sont rejoués avec le thème « Verre » sombre ; CA-10 avec un thème sombre de test qui échoue et son jumeau qui passe.
- [ ] CA-20 (O4, O5) : la page de test se charge sans erreur console et sans violation `axe`, en témoin, « Verre » clair et « Verre » sombre ; les résultats « incomplete » de `color-contrast` sont tolérés (axe ne mesure pas un texte sur flou ou dégradé : ce contraste est prouvé par CA-10 et CA-11).
- [ ] CA-21 (O5) : test statique : aucune `transition` ni `animation` du kit ne porte sur `backdrop-filter` ni sur `background-image` d'une surface de famille.
- [ ] CA-22 (O4) : sur la page de test, thème par défaut, dans une zone qui pose `--lc-sys-color-surface-raised: rgb(10, 20, 30)` et `--lc-sys-color-surface: rgb(10, 20, 30)`, un `.lc-menu-panel` et un `lc-dialog` posés dans la zone ont `background-color: rgb(10, 20, 30)`, comme sur `4362f6f`.
- [ ] CA-23 (O2) : thème « Verre » avec `shell.content-background: transparent` : `.lc-shell__main` a un fond d'alpha 0 et la couche de décor a son `background-image` réglé.
- [ ] CA-24 (O1) : thème « Verre » : les cellules d'une ligne au repos ont un fond d'alpha 1 égal au `-solid` des contenus (décision 24) ; une ligne survolée et une ligne sélectionnée ont un fond différent du repos, obtenu par surcouche sur ce `-solid` (D167 : l'alpha < 1 ne tient plus, décision 24) ; la ligne sélectionnée garde son filet de 2 px.
- [ ] CA-25 (O1) : test statique et navigateur : sur la page de test, aucun ancêtre d'une surface de famille (jusqu'à `<html>`, hors la couche animée elle-même) n'a `opacity` < 1, ni `filter`, `mask`, `clip-path`, `mix-blend-mode` ou `backdrop-filter` différents de leur valeur initiale, thème « Verre », couches ouvertes et animations terminées.
- [ ] CA-26 (O5) : thème « Verre », `data-lc-surfaces="solid"` posé sur `<html>` : chaque surface d'une famille transparente a `backdrop-filter: none`, le fond `-solid` et `background-image: none`, le décor reste ; attribut retiré : le verre revient ; sans thème de matière, l'attribut ne change aucune valeur calculée.
- [ ] CA-27 (décision 26) : thème qui règle `sys.radius` (et un thème qui règle `message-thread.radius`, `message-composer.radius`) : le cadre du fil de messages, la boîte de saisie, le haut d'une feuille (`sys.radius.2xl`, nouveau jeton, 24 px par défaut) et la pastille active d'un menu (`sys.radius.xl`) ont un `border-radius` calculé égal à la valeur du thème ; thème par défaut : valeurs calculées inchangées sauf le cadre du fil (aujourd'hui 0, devient `sys.radius.lg` : changement visible accepté par la décision 26).
- [ ] CA-28 (décision 26) : thème « Verre » : le pied du fil (`[lcThreadComposer]`, dans le cadre) a `backdrop-filter` et la teinte de la famille des contenus ; la boîte de saisie, posée dans ce pied, suit la règle d'imbrication (pas de second flou, fond `-solid`) ; une boîte de saisie hors d'un fil a le flou et la teinte des contenus ; « surfaces pleines » : fond `-solid`, `backdrop-filter: none` ; pied projeté : il est à l'intérieur du cadre du fil, qui garde ses coins arrondis en bas (aucune bande pleine à angles droits sous le fil).
- [ ] CA-29 (décision 25) : thème « Verre », 390 px : les cellules et les lignes de `lc-data-table` en cartes ont un fond transparent, le verre est celui du conteneur (une seule teinte) ; à 1280 px, CA-24 reste vrai ; « surfaces pleines » : cartes pleines.
- [ ] CA-30 (décision 26) : un thème qui règle `edge-border`, `page-bar-*` et `header-*` obtient ces couleurs sur le contour des couches, la barre de page et l'en-tête, sans aucune règle hors du thème ; sans ces jetons, valeurs calculées inchangées.
