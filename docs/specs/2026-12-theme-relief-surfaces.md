# Spec : thème « relief » (surfaces sorties et enfoncées)

- **Statut** : Réalisée sur `feat/theme-relief`, corrigée après relecture ; aspect choisi sur images (§ 11, § 16) ; contrôle au pixel des thèmes existants (CA-1, CA-20) à faire après la réunion des branches
- **Auteur** : `frontend-developer`
- **Date** : 2026-12-24
- **ADR liés** : 0015 (effets et décor) ; 0017 (jetons de relief)
- Sans rapport avec `2026-12-relief.md` (ombres du thème par défaut).

## 0. Fiche de cadrage

- **Demande** : ajouter, en troisième thème au choix, le « relief » vu dans une page d'essai (boutons, cartes et lignes qui sortent du fond puis s'enfoncent à l'appui). Le thème actuel et le thème verre ne changent pas.
- **Contrainte** : comme le verre, aucune règle de thème ne vise une classe interne du kit ; tout passe par des jetons.
- **Constat** : l'essai compte 69 blocs (8 de valeurs de jetons, 61 de règles), la plupart sur des classes internes.

## 1. Principe

Un jeton absent ne change rien : les jetons nouveaux sont `emitWhenSet`, et chaque lecteur a pour repli la valeur actuelle. Le relief s'ajoute aux ombres existantes (anneau, filet, bande de sélection), il ne les remplace jamais.

## 2. Jetons

### 2.1 Nouveaux : système (partagés)

| Jeton | Type | Rôle | Repli sans thème |
|---|---|---|---|
| `sys.relief.raised` | shadow | surface sortie (ce qui s'appuie) | `none`, ou `0 0 transparent` dans une liste |
| `sys.relief.pressed` | shadow | surface enfoncée (champs, pistes, appui, choisi) | idem, ou l'ombre de repos (cartes) |
| `sys.relief.face` | gradient | face bombée d'un bouton non plein | `none` |
| `sys.relief.pressed-tint` | gradient | teinte uniforme pendant l'appui d'une carte ou d'une ligne | image actuelle (`material.content.layers` ou `none`) |
| `sys.relief.groove` | color | lèvre claire du sillon, sous un filet de ligne (`inset 0 1px 0`) | aucun : déclaration invalide, donc aucune ombre ; `transparent` dans une liste (bande de sélection) |
| `sys.relief.raised-edge` | color | bord de ce qui sort (bouton à contour, pastille de filtre, carte de choix, tableau, titre et bouton du calendrier) | trait actuel du composant |
| `sys.relief.pressed-edge` | color | bord au repos de ce qui est creux (champs, listes, combobox, interrupteur, boîte de message, zone de dépôt) | trait actuel du composant |

La valeur `none` est refusée pour les quatre premiers : dans une liste d'ombres elle invaliderait toute la déclaration (`groove` et les deux bords sont des couleurs ; pour n'avoir aucun trait, écrire `rgba(0, 0, 0, 0)`).

Petits contrôles (§ 14), partagés eux aussi, jamais un par composant ; `none` refusé pour les trois ombres :

| Jeton | Type | Rôle | Repli sans thème |
|---|---|---|---|
| `sys.relief.control-pressed` | shadow | creux : case et radio vides, piste du curseur, de l'interrupteur et des barres de progression, étape à venir | `relief.pressed` (interrupteur), sinon rien |
| `sys.relief.control-raised` | shadow | ce qui bouge sort : pastille cochée, poignée, pouce, remplissage, étape faite ou en cours | `relief.raised` (interrupteur), `shadow.1` (curseur), sinon rien |
| `sys.relief.control-solid-pressed` | shadow | creux d'une couleur : pastille ou poignée pendant l'appui, piste de l'interrupteur allumé | idem |
| `sys.relief.control-edge` | color | trait fin du creux | trait actuel du composant |

Surfaces pleines de couleur (§ 13), `none` refusé aussi :

| Jeton | Type | Rôle | Repli sans thème |
|---|---|---|---|
| `sys.relief.solid-face` | gradient | voile posé sur la couleur, au repos et au survol ; arrêts d'alpha 0,5 au plus | aucune image |
| `sys.relief.solid-raised` | shadow | arête claire et ombre intérieures, puis ombre et lumière sur la page | `relief.raised`, sinon l'ombre actuelle |
| `sys.relief.solid-pressed` | shadow | creux pendant l'appui | `relief.pressed`, sinon l'ombre actuelle |
| `sys.relief.solid-pressed-face` | gradient | voile pendant l'appui, lumière inversée ; même borne | aucune image (carte : `relief.pressed-tint`) |

### 2.2 Nouveaux : composant

| Jeton | Défaut | Rôle |
|---|---|---|
| `badge.shadow` | `none` | relief des étiquettes et compteurs (§ 16) ; ne pas le régler les laisse à plat |
| `segmented-control.selected-outline` | `transparent` | contour de 1 px du segment choisi |
| `shell.header-relief-pressed` | voir § 7 | enfoncement des champs d'un en-tête coloré |
| `data-table.funnel-shadow` | `sys.relief.raised` | entonnoir au repos ; `none` le laisse à plat |
| `kpi-card.solid-shadow` | `sys.relief.solid-raised` | ombre d'une carte de chiffres clés pleine, plus ample que celle d'un bouton |
| `data-table.card-shadow` | `none` | ombre des lignes en cartes |
| `data-table.card-line-color` | `color.border` | filet entre cartes (transparent sous relief) |
| `data-table.card-gap` | `0px` | écart et retrait des lignes en cartes (sous 768 px) |
| `data-table.card-radius` | `0px` | coins de ces cartes |
| `data-table.card-background` | `transparent` | fond de ces cartes, à régler quand le cadre n'a plus le sien |
| `data-table.card-frame-shadow`, `card-frame-background`, `card-frame-line-color` | ceux du tableau (`table.*`) | cadre autour de ces cartes, `lc-filter-bar` comprise, sous 768 px seulement |
| `combobox.option-active-ring` | `transparent` | anneau de 2 px de l'option active |
| `input.shadow` | `sys.relief.pressed` | creux propre aux champs : `lcInput`, zone de texte, `lcSelect`, cadres de champ, combobox ; l'en-tête coloré garde `shell.header-relief-pressed`, dans le tiroir, les champs restent à plat (`none` refusé) |
| `input.background` ; `message-composer.background` | `color.surface-raised` | fond des champs, de la boîte de message |
| `select.shadow` | `input.shadow`, sinon `sys.relief.pressed` | ombre de `lcSelect` au repos : creuse par défaut ; un thème qui la veut sortie y écrit la valeur de `relief.raised` (`none` refusé) |
| `data-table.chip-background` | `color.secondary-container` | fond de la pastille de filtre |
| `toggletip.shadow` | `sys.shadow.2` | ombre de la bulle d'aide, qui partageait le niveau des cartes d'élévation 2 |
| `sheet.shadow` | `sys.shadow.3` | ombre de la fenêtre centrée de `lc-sheet` (dès 768 px), posée sur un fond assombri comme un dialogue |

Les jetons de bord que le kit déclare toujours à la racine (`input.border`, `message-composer.border-color`, `calendar.title-border`, `table.line-color`) ne laisseraient jamais jouer un repli écrit dans une feuille : `lc-tokens` y reporte le rôle quand le thème le règle. Un jeton posé par le thème garde la priorité.

### 2.2.1 Quatre rôles, une règle de bord chacun

| Rôle | Ombre | Bord au repos | Qui |
|---|---|---|---|
| Sort | `relief.raised` | `relief.raised-edge`, jamais de trait gris | bouton à contour, pastille de filtre, carte de choix, tableau, bouton de période, titre et raccourcis du calendrier |
| Petit contrôle | `relief.control-pressed` pour le chemin, `control-raised` pour ce qui bouge | `relief.control-edge` | case, radio, curseur, interrupteur, progression, étapes (§ 14) |
| Creux | `relief.pressed` ; pour les champs, `input.shadow` s'il est réglé | `relief.pressed-edge` | `lcInput`, `lcSelect`, cadres de champ, combobox, boîte de message, zone de dépôt |
| Flotte au-dessus de la page | `sys.shadow.3`, `.4`, `toggletip.shadow`, `sheet.shadow` : une seule ombre sombre, sans lumière claire | `sys.material.layer.edge-border`, trait fin | menus, options du combobox, panneau de filtre, calendrier, bulle d'aide, dialogues, panneaux latéraux, feuille, toasts |
| À plat | aucune | un filet, ou rien | bouton désactivé, entonnoir au repos, vignette, étiquette à contour |

Un trait de couleur ne dit qu'un état : choisi, erreur, focus. Un thème qui ne règle ni bord ni `edge-border` garde chaque trait actuel.

Cadre flottant et en-tête (§ 7 bis) ; sans réglage, le rendu d'avant :

| Jeton | Défaut | Rôle |
|---|---|---|
| `shell.gap` | `0` | écart du cadre ; au-dessus de 0, le cadre est en plaques |
| `shell.plate-radius` | `radius.md` + `space.tight` | coins des plaques, concentriques avec les boutons |
| `shell.plate-shadow` ; `shell.header-plate-shadow` | aucune ; `shell.plate-shadow` | ombre des plaques, arête claire comprise |
| `shell.header-fill-image` | aucun | dégradé de la plaque de l'en-tête |
| `shell.nav-width` ; `shell.nav-collapsed-width` | 16rem ; 4,5rem | largeurs du menu (variables CSS existantes, désormais réglables par un thème) |
| `shell.header-relief-raised` ; `shell.header-relief-face` | à plat | sortie des boutons de l'en-tête ; la première fait aussi sortir ses boutons plats |
| `shell.header-field-background` ; `shell.header-field-border` | fond de l'en-tête ; mélange fort du fond et du texte | champ creusé de l'en-tête, contour effaçable |
| `nav-item.badge-background` | `sys.color.secondary-container` | fond du compteur d'une rubrique (§ 16) |
| `nav-item.indicator-bar` | `transparent` | barre d'accent droite de la rubrique et de l'onglet choisis |
| `tabbar.active-background` ; `tabbar.active-color` ; `tabbar.indicator-shadow` | accent plein ; aucune | onglet choisi |

### 2.3 Existants, à rendre réglables par un thème

Ajoutés à `THEME_COMPONENT_TOKENS` avec ceux du § 2.2 : `table.shadow`, `table.line-color`, `table.header-background`, `segmented-control.pill-shadow`, `segmented-control.pill-bg`, `segmented-control.pill-fg`, `nav-item.indicator-shadow`.

`pill-shadow` est lu par un `drop-shadow` : une seule ombre externe, `inset`, étalement et liste refusés. `pill-fg` colore le texte sur la pastille seulement ; le survol d'un segment non choisi lit `color.on-surface`.

Les filets de ligne des tableaux lisent `color.border` : le thème le règle. `table.line-color` ne colore que le cadre : réglé à la couleur du tableau (et non à transparent, qui laisserait voir 1 px de la page autour de `lc-table`), il aligne le tableau sur les cartes, une ombre sans contour.

Suffisent déjà : `sys.shadow.1` et `.2`, `sys.shadow.3` (menus, calendriers), `sys.material.action.fill-image` (face du bouton principal plein), `message-composer.shadow`, les couleurs `sys.color.*`, les rayons.

## 3. Chaque règle de l'essai

Numéros : ordre des blocs relief dans la feuille de l'essai.

| N° | Règle (composant) | Décision |
|---|---|---|
| 1, 5 | valeurs de jetons clair et sombre | thème : deux fichiers `.tokens.json`, avec les seuls écarts au thème de base |
| 2 à 4, 6 à 8 | replis du flou du fil | abandonnées : le thème relief n'a aucun flou |
| 9, 10, 27, 28 | variables privées `--r-*` | remplacées par les jetons du § 2 ; `--r-up-strong`, `--r-in-strong`, `--r-chip`, `--r-well`, `--r-key`, `--r-edge`, `--r-tint` abandonnées (un seul couple sorti / enfoncé) |
| 9 | `nav-item.indicator-shadow`, `table.shadow` | existants (§ 2.3) |
| 11 | transition d'ombre des boutons | abandonnée : repeint à chaque image ; l'appui a déjà teinte et échelle |
| 12 | bouton contour : face et sortie | `face` + `raised` + `raised-edge` (sauf désactivé et bascule enfoncée, qui gardent leur trait) ; la face est reposée au survol (le raccourci `background` l'efface) ; rien sur un bouton plat ou désactivé |
| 13 | bouton plein : face et sortie | remplacée par le § 13 : `solid-face` et `solid-raised`, pour les sept couleurs |
| 14, 15 | bouton appuyé ou bascule enfoncée | `pressed`, ajouté APRÈS l'anneau de 2 px de la bascule (l'essai le supprimait) |
| 16 | `lcInput`, cadres de champ | `pressed` au repos ; en erreur, l'anneau d'abord, `pressed` derrière lui |
| 17 | piste d'interrupteur, barre segmentée | `pressed` ; interrupteur : `control-pressed` (§ 14) |
| 18 | interrupteur coché | `control-solid-pressed`, sinon `pressed` (le pouce déplacé porte l'état) |
| 19 | pouce d'interrupteur | `control-raised`, sinon `raised` |
| 20 | pastille segmentée | existant `segmented-control.pill-shadow` |
| 21, 25 | transitions des cartes et mouvement réduit | abandonnées (plus de transition) |
| 22 | carte lien au repos | existant `sys.shadow.1`, filet gardé |
| 23 | carte lien à l'appui | `pressed` + `pressed-tint`, filet gardé ; même règle pour `lc-kpi-card` avec lien |
| 24 | tuile de marque de l'application | abandonnée : classe de l'application, pas du kit |
| 26 | repli contraste, couleurs forcées, impression | repli émis par le kit (§ 6) |
| 29 | `lcSelect` | creux comme les autres champs (`pressed`, derrière l'anneau en erreur), par `select.shadow` ; bord par `relief.pressed-edge` |
| 30 | `lcSelect` à l'appui, désactivé | `pressed` |
| 31 | `lcSelect:open` | abandonnée : `:open` est hors de la cible Baseline 2024 |
| 32 | cadre de `lc-combobox` | `pressed` |
| 33 | panneaux et calendrier | existant `sys.shadow.3` ; bord par `material.layer.edge-border` (§ 2.2.1) |
| 34 | marge du panneau de combobox | abandonnée : mise en page |
| 35 | option active | `combobox.option-active-ring` |
| 36 | en-têtes de `lc-data-table` | existant `table.header-background`, opaque |
| 37, 39, 40 | filets remplacés par un dégradé sur `tr` | filet existant (`color.border`) + `groove` sur les cellules, à partir de 768 px de fenêtre, dans les deux tableaux (après la bande de sélection) ; les cartes de `lc-table`, qui suivent le conteneur (moins de 50rem), le retirent |
| 38 | filet sous les pastilles | abandonnée : on garde le filet |
| 41, 46 | survol des lignes | abandonnées : la teinte de survol du kit suffit |
| 42, 43 | cadre du tableau effacé sur téléphone | `data-table.card-frame-*` (§ 7) : un cadre sorti autour de cartes sorties faisait un relief dans un relief |
| 44 | ligne en carte | `data-table.card-shadow` (valeur de `shadow.1`, comme l'essai), `card-gap` 16 px (retrait égal, l'ombre n'est pas rognée de façon visible), `card-radius` 16 px (valeur de l'essai), `card-line-color` transparent |
| 45 | ligne appuyée | `pressed` + `pressed-tint` (`tr:has(a:active, button:active)`) |
| 47 | pastille de filtre | `raised`, `face` et `raised-edge` ; fond par `data-table.chip-background` |
| 48 | entonnoir | `data-table.funnel-shadow`, sinon `raised` ; à plat dans les fichiers d'exemple (une rangée d'entonnoirs sortis charge l'en-tête) ; `pressed` à l'appui |
| 49 | entonnoir ouvert | `pressed`, anneau gardé (l'essai le supprimait : état lisible à l'ombre seule) |
| 50 | entonnoir actif | `pressed` ; fond primaire et icône pleine inchangés |
| 51 | section du tableau | `groove` sous le filet existant |
| 52 à 55 | onglets refaits en piste et touche | abandonnées : mise en page, et le trait souligné, marque non colorée du choix, disparaissait |
| 56 à 62, 69 | case et radio redessinées | reprises (choix de l'utilisateur du 2026-12-24, § 14) : l'`input` natif, dessiné seulement si le thème règle un `relief.control-*` ; en couleurs forcées, contraste élevé et impression, le contrôle du navigateur revient |
| 63 | pastilles `lc-badge` | `badge.shadow` ; un peu creusées dans les thèmes d'exemple (choix de l'utilisateur, § 16) ; à plat si le thème ne le règle pas |
| 64 | pastilles neutres, compteur du menu | les deux suivent `badge.shadow` (§ 16) |
| 65 | bulle de message | abandonnée, même raison |
| 66 | boîte de saisie | existant `message-composer.shadow` |
| 67 | pastille de la barre d'onglets | `tabbar.indicator-shadow`, `tabbar.active-background`, `tabbar.active-color` (§ 7 bis) |
| 68 | mouvement réduit | abandonnée (plus de transition) |

## 4. États

| État | Signes, en plus de l'ombre |
|---|---|
| Repos | contour ou fond du kit ; face sur le bouton contour |
| Survol | teinte du kit (boutons, lignes, options, onglets), bord plus sombre (champs) |
| Appui | bouton : teinte 12 % et échelle 0,97 (plein en relief : échelle et face inversée, sans teinte) ; carte lien et ligne : `pressed-tint` ; carte pleine : face inversée |
| Choisi | bascule : anneau 2 px ; entonnoir et filtre actif : icône pleine et fond ou bord primaire ; segment : pastille levée, avec contour `border-strong` (pâle) ou pastille primaire (rempli) (coche retirée le 2026-12-24) ; onglet : trait ; rubrique et onglet du téléphone : fond teinté et barre primaire droite de 3 px (`nav-item.indicator-bar`) ; interrupteur : position |
| Désactivé | opacité 38 %, ni `raised` ni `face` (rien ne doit sembler appuyable) |
| Focus visible | anneau du kit, inchangé, dessiné hors des ombres |

## 5. Lisibilité

Calculé avec `contrastRatio` du kit sur les couleurs de l'essai (fond clair `#eae8e3`, enfoncé `#e2dfd9` ; fond sombre `#23282e`, enfoncé `#1e2328`), alpha composé. Rien n'est mesuré à l'écran.

| Paire (minimum) | Clair | Sombre |
|---|---|---|
| texte / fond (4,5) | 16,07 | 12,91 |
| texte discret / fond, enfoncé (4,5) | 5,47 ; 5,03 | 6,58 ; 7,02 |
| texte, texte atténué, texte indicatif / fond des champs `#171b1f` (4,5) | — | 15,06 ; 9,66 ; 7,67 |
| texte discret sur teinte de survol 9 % (4,5) | 4,52 | 5,09 |
| bord de champ `border-strong` / fond, enfoncé (3) | 3,56 ; 3,28 | 4,62 ; 4,93 |
| trait fin de ce qui flotte / surface (3) | 3,40 | 3,42 |
| trait fin d'un petit contrôle / fond, creux (3) | 3,40 ; 3,13 | 3,42 ; 3,65 |
| pastille cochée / creux (3) | 6,31 | 7,78 |
| **bord d'un champ vide au repos** dans les thèmes d'exemple (3) | **1,37** | **1,33** |
| `border-strong` sur la face la plus sombre ou claire (3) | 3,24 | 3,97 |
| texte sur bouton principal, pire face (4,5) | 5,46 | 6,04 |
| pastilles de statut (4,5) | 5,54 au pire | 9,03 au pire |

À corriger dans le thème :

| Défaut de l'essai | Ratio | Correction | Ratio obtenu |
|---|---|---|---|
| bord de `lcSelect` et de pastille de filtre (`border-strong` à 75 %), clair | 2,45 | `border-strong`, puis bords par rôle (§ 2.2.1) | 3,56 |
| bord de la boîte de saisie (blanc 20 %), sombre | 1,92 | `border-strong` (ne pas régler le jeton) | 4,62 |
| `color.error` `#d03b3b` en texte, clair, fond et enfoncé | 3,92 ; 3,61 | `#a82c2c` | 5,60 ; 5,16 (blanc dessus 6,86) |
| anneau de focus `#2a78d6` sur une surface teintée, clair | 2,98 | `#256abf` | 3,64 (4,41 sur le fond) |
| segment choisi pâle : pastille / piste | 1,09 ; 1,07 (sombre) | `selected-outline` = `border-strong` (ou variante remplie : `pill-bg` primaire, `pill-fg` « on-primary ») | au moins 3 |
| rubrique choisie : fond teinté / fond | 1,06 ; 1,25 (sombre) | barre primaire de 3 px | 6,86 ; 7,30 |

Les ombres valent au plus 1,55 (clair) et 1,24 (sombre) contre le fond, l'arête du thème sombre (§ 8) 1,56. Règle par défaut du kit et des autres thèmes : elles ne délimitent jamais un contrôle à elles seules. Un thème en relief peut y déroger par `relief.pressed-edge`.

**Écart connu des thèmes d'exemple.** Leur `pressed-edge` est transparent : au repos, un champ ou une liste n'est délimité que par son creux, à 1,37 en clair et 1,33 en sombre (1,19 avant `input.shadow`), sous le minimum de 3:1 du critère WCAG 1.4.11. C'est un choix de l'utilisateur, fait en connaissance de ces mesures (2026-12-24). Pour le lever, régler `pressed-edge` à la valeur de `border-strong`. Restent visibles sans l'ombre : le trait au survol, l'anneau de focus, le trait d'erreur, le libellé et le chevron. Le trait `border-strong` revient en contraste élevé, en couleurs forcées et à l'impression.

### Replis

Émis par le kit dans le CSS d'un thème qui règle un `sys.relief.*`, sans règle écrite par le thème :

- `prefers-contrast: more`, `forced-colors: active`, `print` : les variables `sys.relief.*` et les ombres de composant réglées par le thème (`badge`, `select`, `table`, `data-table`, `message-composer`, `kpi-card.solid-shadow`, pastille segmentée) valent `initial` ; `--lc-sys-shadow-1` et `-2` valent `0 0 transparent` ; `--lc-sys-color-line` prend `border-strong`, ainsi que `--lc-table-line-color` et `--lc-sys-material-layer-edge-border` si le thème les règle. Les bords par rôle valant `initial`, chaque composant retrouve son trait.
- Couleurs forcées : bascule enfoncée et entonnoir ouvert reçoivent un `outline` `Highlight` (leurs anneaux en ombre disparaissent).
- Moins de mouvement : rien à faire, le relief n'ajoute aucune transition.

## 6. Performance

- Aucune transition ni animation d'ombre, pas de `filter` ni de `will-change` sur les lignes.
- L'arête du thème sombre est une ombre d'un pixel sans flou, en plus des deux floues.
- Ordinateur : une ligne de tableau n'a qu'une ombre interne de 1 px sans flou (`groove`).
- Téléphone : au plus 2 ombres floues externes par carte, flou de 18 px au plus.
- Mesure manuelle du 2026-12-24 (CA-8), Chromium sans écran à 390 px, processeur ralenti 4 fois, 200 lignes, défilement de 240 images, 3 passes, 95e centile : défaut 16,8 / 16,8 / 33,3 ms, relief 16,8 / 16,8 / 16,8 ms. Sans processeur graphique ni appareil réel.

## 7. Composition

- **`lc-data-table`** : entonnoirs, pastilles, sillons et lignes en cartes selon le § 3 ; le titre collant reste plein.
- **`lc-filter-bar`** (absente de l'essai) : c'est un `lc-data-table` ; ses champs sont des `lcButton` contour, sortis et bombés sans rien ajouter. Champ actif (`.lc-data-table__field--on`) : anneau primaire puis `pressed`, icône pleine. Pastilles et bouton « Filtres (N) » du téléphone : comme le tableau. L'anneau du champ actif reste plus spécifique que la sortie du bouton, et se compose avec `pressed`.
- **Cadre des cartes sur téléphone** : effacé par `card-frame-shadow: none`, `card-frame-background` et `card-frame-line-color` transparents ; les marges intérieures (outils, filtres, cartes) restent. Régler un de ces jetons fait écrire par `lc-tokens` `--lc-data-table-card-frame-overflow: visible` (une variable calculée, pas un jeton) : le rognage de l'hôte (`overflow: clip`) couperait sinon l'ombre des cartes ; les autres thèmes gardent `clip`. Sans cadre, les cartes ont besoin de leur fond (`card-background`), sinon elles prennent celui de la page et les pastilles neutres s'y perdent. `lc-filter-bar` perd son cadre avec les mêmes jetons. En contraste élevé, couleurs forcées et impression, le cadre revient avec son contour.
- **Barre segmentée** : piste `pressed`, pastille avec `pill-shadow` ; en couleurs forcées, le contour `Highlight` actuel reste.

- **En-tête de `lc-app-shell` coloré** (`shell.header-color`) : l'enfoncement de la page y ferait un halo clair ; les champs sont à plat, ou prennent `shell.header-relief-pressed` (sans lumière claire ; `none` refusé). L'en-tête et la barre qui le remplace au téléphone seulement : barre de page d'ordinateur, menus et panneaux gardent le relief de la page. `raised` et `face` suivent la même règle : à plat, ou `shell.header-relief-raised` et `-face`. Un bouton plein posé dans l'en-tête n'a donc plus le halo de la page. `solid-raised` y prend aussi la valeur de `shell.header-relief-raised`, sans jeton de plus ; `solid-face` et `solid-pressed`, dessinés dans le bouton, restent ceux de la page.

## 7 bis. Cadre flottant

Rendu choisi par l'utilisateur : l'en-tête et le menu sont des plaques détachées des bords, la même grille vaut au téléphone.

- **Interrupteur** : `shell.gap` seul, par des longueurs (`min(x, écart * 9999)`), sans script ni classe. À 0, bandes et plaques ont une taille nulle.
- **Ordinateur** : l'écart sépare les bords, l'en-tête, le menu, le contenu et le volet. Filets retirés, volet et menu arrondis, menu en place haut comme la fenêtre moins l'en-tête et l'écart.
- **Téléphone** : l'écart sur les côtés ; en haut et en bas, `min(shell.gap, tabbar.offset)`. En-tête, barre d'onglets et tiroir sont alignés.
- **Défilement** : l'élément d'en-tête garde toute la largeur et le fond du contenu (`shell.content-background`) ; la plaque est dessinée dedans. Une bande fait de même sous la barre d'onglets. Un menu trop haut défile dans sa plaque ; l'ombre, à l'extérieur de la boîte, n'est pas rognée.
- **Menu replié** : l'icône est centrée dans un carré de la hauteur de la ligne, dépliée comme repliée ; à 60 px (44 px et deux marges de 8 px), elle est sous le bouton du menu et ne bouge pas.
- **Rubrique et onglet choisis** : fond teinté, creux et barre d'accent droite. Creux et barre sont dessinés dans la zone visible du fond glissant, dont la boîte est plus haute (le bas du creux était rogné).
- **Au-dessus de la page** (tiroir, panneau des sous-rubriques, menus) : une couche, pas une plaque. Une seule ombre portée, un trait fin (`material.layer.edge-border`, sinon le filet ordinaire), contenu à plat ; la barre d'accent reste. Seule exception, dans le tiroir : la rubrique et la sous-rubrique choisies y sont creusées comme dans la colonne (§ 16).
- **Traits** : aucun au repos. Le champ de l'en-tête n'a que son creux ; son contour revient sous contraste élevé, couleurs forcées et impression, où les plaques reçoivent aussi un bord de 1 px.
- **Focus et ancres** : `scroll-padding` de la hauteur des plaques sur `:root`, seulement avec un écart.
- **Recherche au téléphone** : elle lit les marges du contenu de l'en-tête (`--lc-shell-header-inset-block` et `-inline`, internes) au lieu de 8 et 16 px.

## 8. Valeurs du thème

| Jeton | Clair | Sombre |
|---|---|---|
| `relief.raised` | `4px 4px 9px rgba(92, 84, 68, 0.3), -3px -3px 8px rgba(255, 255, 255, 0.4)` | `4px 4px 9px rgba(0, 0, 0, 0.5), -3px -3px 8px rgba(255, 255, 255, 0.055)` |
| `relief.pressed` | `inset 3px 3px 7px rgba(92, 84, 68, 0.3), inset -3px -3px 6px rgba(255, 255, 255, 0.65)` | `inset 3px 3px 7px rgba(0, 0, 0, 0.5), inset -3px -3px 6px rgba(255, 255, 255, 0.055)` |
| `input.shadow`, `message-composer.shadow` | non réglé ; la valeur de `relief.pressed` | `inset 5px 5px 10px rgba(0, 0, 0, 0.8), inset -2px -2px 5px rgba(255, 255, 255, 0.14)` |
| `input.background`, `message-composer.background` | non réglés | `#171b1f` |
| `relief.face` | `linear-gradient(145deg, rgba(255, 255, 255, 0.4), rgba(92, 84, 68, 0.07))` | `linear-gradient(145deg, rgba(255, 255, 255, 0.05), rgba(0, 0, 0, 0.12))` |
| `relief.pressed-tint` | noir 8 % uniforme | blanc 8 % uniforme |
| arête, en tête de `shadow.1`, `shadow.2`, `table.shadow` et `data-table.card-shadow` | aucune | `-1px -1px 0 rgba(255, 255, 255, 0.14)` |
| `data-table.funnel-shadow`, `data-table.card-frame-shadow` | `none` | `none` |
| `data-table.card-frame-background`, `card-frame-line-color` | transparent | transparent |
| `data-table.card-background`, `data-table.chip-background` | `#eae8e3` | `#23282e` |
| `relief.raised-edge` (le filet des cartes, `color.line`) | `rgba(255, 255, 255, 0.35)` | `rgba(255, 255, 255, 0.04)` |
| `relief.pressed-edge` | `rgba(0, 0, 0, 0)` | `rgba(0, 0, 0, 0)` |
| `material.layer.edge-border` | `#7e7c78` | `#747a81` |
| `toggletip.shadow` | `4px 5px 14px rgba(60, 54, 42, 0.32)` | `4px 5px 14px rgba(0, 0, 0, 0.6)` |
| `shadow.3` | `6px 7px 18px rgba(60, 54, 42, 0.36)` | `6px 7px 18px rgba(0, 0, 0, 0.65)` |
| `shadow.4`, `sheet.shadow` | `9px 10px 28px rgba(11, 11, 11, 0.45)` | `9px 10px 28px rgba(0, 0, 0, 0.75)` |
| `relief.groove` | `rgba(255, 255, 255, 0.9)` | `rgba(255, 255, 255, 0.07)` |
| `color.border` | `#c5c2ba` | `#16191d` |

Surfaces pleines : valeurs au § 13.

**Lumière du thème clair.** Choix de l'utilisateur (2026-12-24), qui la trouvait trop blanche : le blanc des ombres descend à 0,4 dehors (il était entre 0,8 et 0,9) et à 0,65 dans les creux (0,85 et 0,9). Les ombres sombres, `relief.groove`, les arêtes et les couleurs ne changent pas.

Toutes les valeurs : `packages/tokens/test-fixtures/relief-clair.tokens.json` et `relief-sombre.tokens.json` (couleurs, `shadow.1` et `.2`, rayons de l'essai, corrections du § 5). Les hauteurs de contrôle restent celles du kit. Variantes : `test-fixtures/README.md`.

**Arête du thème sombre.** Une ombre se voit mal sur un fond sombre : cartes et page se confondaient. `color.line` ne colore que le filet de `lc-card`, `lc-kpi-card` et des cartes de `lc-table` (et, dans un en-tête coloré, sa propre valeur) ; le monter de 0,04 à 0,09 n'aurait atteint ni les tableaux ni les lignes en cartes, et aurait éclairé aussi le bas et la droite, à l'ombre. L'arête, externe et sans flou, suit la lumière du thème et atteint toutes ces surfaces : 1,56 contre le fond (1,13 pour le filet à 0,04, 1,32 à 0,09). Elle disparaît avec les ombres dans les replis, où le filet passe à `border-strong`.

### Ce que l'essai fait mal

- Sa police diffère entre clair et sombre. Les deux fichiers d'un thème doivent avoir les mêmes jetons hors couleurs et ombres.
- Il remplace des ombres porteuses de sens (anneau de bascule, filet de carte, anneau d'entonnoir).
- Ses replis ne couvrent qu'une partie des éléments (ni menus, ni pastilles, ni lignes, ni entonnoirs).
- Il copie tout le thème de base dans chaque bloc au lieu des seuls écarts.

## 9. Fichiers modifiés

- `packages/tokens` : `src/sys/default.tokens.json` et `dark.tokens.json`, `lib/theme-data.mjs`, `theme/values.js` (refus de `none` et de `drop-shadow` invalide), `theme/material.js` (replis), `theme/data.generated.js` (généré), `theme/relief-surfaces.test.mjs`, `test-fixtures/relief-*.tokens.json`.
- `packages/angular` : `button.component.css`, `field-frame.css`, `combobox.component.css`, `switch.component.css`, `segmented-control.component.css`, `badge.component.css`, `table.component.css`, `data-table.component.css`, `styles/ui-angular.css` (`lcInput`, `lcSelect`, cartes liées, option active). `table/table-cards.css` retire le sillon des cellules de carte (conteneur étroit dans une fenêtre large) ; `nav-item.component.css` et `nav-list.component.css` composent le trait de la rubrique choisie avec `relief.pressed`.
- `tools/qa/themes-pixels.mjs`, `packages/angular/CATALOGUE.md`, `docs/adr/0017-jetons-de-relief.md`.

Le sélecteur de thème et la copie du thème dans l'application sont à faire côté application.

## 10. Critères d'acceptation

- [ ] CA-1 : les thèmes existants (`default`, `dark`, verre clair et sombre) sont identiques au pixel avant et après (captures des stories à 1440 et 390 px par `tools/qa/themes-pixels.mjs`, `shoot` avant et après puis `compare`, zéro pixel d'écart hors bruit entre deux passes identiques) et ne déclarent aucune variable `--lc-sys-relief-*`. Écarts annoncés : liste sous les critères.
- [ ] CA-2 : les fichiers du thème relief passent `lc-tokens check` ; aucune règle CSS n'est écrite dans le thème.
- [ ] CA-3 : `lc-tokens check` refuse `none` pour les quatre jetons du § 2.1, et `inset`, étalement ou liste pour `pill-shadow`.
- [ ] CA-4 : sous relief, au navigateur, chaque élément du § 3 a l'ombre attendue au repos, à l'appui et choisi ; anneaux de bascule, d'entonnoir, d'erreur, filet de carte et bande de sélection présents.
- [ ] CA-5 : chaque état du § 4 reste reconnaissable sans `box-shadow` (vérifié en couleurs forcées).
- [ ] CA-6 : les ratios du § 5, corrections comprises, sont prouvés par un test de jetons en clair et en sombre ; `axe` vert.
- [ ] CA-7 : sous contraste élevé, couleurs forcées et impression, aucun dégradé ni ombre de relief.
- [ ] CA-8 : mesure manuelle consignée au § 6 (200 lignes sur téléphone, processeur ralenti), sans seuil en CI.
- [ ] CA-9 : bouton désactivé sans `raised` ni `face` ; liste déroulante désactivée jamais sortie.
- [x] CA-10 : sous relief, les boutons pleins des sept couleurs et les cartes de chiffres clés pleines ont la face et l'ombre `solid-*` ; sans thème en relief, ni face ni ombre. Un arrêt de face d'alpha supérieur à 0,5 est refusé.
- [x] CA-11 : le relief du segment choisi couvre la seule zone visible, à chaque position.
- [x] CA-12 : l'arête claire est au bord du bouton plein ; les tailles sont les mêmes avec et sans relief.
- [x] CA-13 : la teinte de survol d'une carte pleine passe au-dessus de la face ; à l'appui, creux et face inversée.
- [x] CA-14 : texte à 4,5:1 au moins, mesuré au pixel derrière le texte, au repos, au survol et à l'appui ; `lc-tokens check` refuse un voile qui passe dessous, sur les sept couleurs.
- [x] CA-15 : désactivé sans relief, chargement et focus avec ; à plat sous contraste élevé, couleurs forcées et impression, bordure du bouton rendue.
- [x] CA-16 : sous les thèmes d'exemple, aucun élément portant `relief.raised` ne garde un trait gris.
- [x] CA-17 : champs, listes, combobox, boîte de message et zone de dépôt sont creux, sans trait au repos ; le trait revient, sans creux, en contraste élevé, en couleurs forcées et à l'impression.
- [x] CA-18 : erreur, focus et choix gardent leur trait de couleur ; bouton à contour désactivé à plat avec son filet ; champ désactivé pâle.
- [x] CA-19 : ce qui flotte a le trait fin de la couche et une seule ombre sombre ; trait franc en contraste élevé.
- [ ] CA-20 : sans `shell.gap` ni les jetons du § 7 bis, le cadre, le menu et la barre d'onglets sont identiques au pixel (`themes-pixels.mjs`).
- [ ] CA-21 : avec un écart de 16 px et `tabbar.offset` à 8 px, plaques à 16 px des bords et entre elles, 8 px en haut et en bas au téléphone, sans filet ; le contenu qui défile n'apparaît jamais derrière une plaque ni dans son écart.
- [ ] CA-22 : menu à 60 px, icônes sous le bouton du menu, sans déplacement pendant le repli.
- [ ] CA-23 : rubrique et onglet choisis reconnaissables sans ombre (barre d'accent à 3 au moins contre le fond de l'onglet).
- [ ] CA-24 : boutons de l'en-tête au relief tiré de sa couleur, plats comme pleins ; champ creusé sans contour ; à plat et bordé sous contraste élevé, couleurs forcées et impression.
- [ ] CA-25 : aucun élément qui prend le focus au clavier, ni aucune ancre, ne s'arrête sous une plaque, à 1440 × 420 et 390 × 600 ; tiroir et menu en miroir de droite à gauche.
- [x] CA-26 : case et radio, un creux vide au trait fin ; cochée ou mixte, une pastille de couleur en sort ; Espace, clic, focus et état mixte sont ceux de l'`input` ; même place et même taille que le contrôle du navigateur, à 390 px au doigt aussi.
- [x] CA-27 : contraste élevé, couleurs forcées et impression rendent le contrôle du navigateur et le curseur à plat ; sans jeton `relief.control-*`, rien n'est dessiné.
- [x] CA-28 : interrupteur, curseur, progression (seule, message, fichier), étapes : chemin creux, partie qui bouge sortie ; choix d'icône et ligne de liste modifiable comme une carte de choix ; axe sans défaut, clair et sombre.
- [x] CA-29 : case et radio en erreur ont un anneau rouge dans tous les thèmes ; au focus, l'anneau du focus s'y ajoute.
- [x] CA-30 : l'interrupteur garde 465 ms et son rebond dans tous les thèmes ; la pastille monte avec le même rebond et repart sans (Relief), en fondu (Verre) ; mouvement réduit respecté.
- [x] CA-31 : dans un libellé en ligne, tous thèmes, case et radio sont centrées à 1 px près sur la première ligne du texte (14, 16 et 32 px, une ou deux lignes), sans agrandir la ligne ; rien ne bouge dans un flex ou une grille.
- [x] CA-32 : sous le thème sombre, chaque champ a le creux et le fond `input.*`, sans trait au repos ni fond sous le bord : au repos, au survol, au focus, en erreur (derrière l'anneau), désactivé, en lecture seule et rempli par le navigateur ; le même dans une carte, une fenêtre, une feuille, un tableau et une barre de filtres. À plat, il retrouve le fond et le trait du kit. Le thème clair ne change pas.
- [x] CA-33 : le champ de l'en-tête coloré garde son creux et son fond ; les autres creux gardent `relief.pressed`.
- [ ] CA-34 (rouvert : le tout premier appui de 40 ms après l'ouverture de la page était trop faible, 1 fois sur 80 par thème ; cause trouvée et corrigée, § 15 ; la mesure sur 80 pages neuves est à refaire avant de cocher) : sous relief, une surface qui s'enfonce croise deux couches en opacité, 100 ms à l'appui et 250 ms à la remontée ; ni ombre, ni taille, ni position animée ; tout appui plus court que l'enfoncement, à la souris comme au doigt et quel que soit l'instant du relâchement, passe la moitié du creux et reste visible plus de 60 ms, sans retarder le clic ni allonger un appui de 100 ms ou plus ; un état choisi reste creusé ; aucune couche en contraste élevé, couleurs forcées ou impression ; aucune transition en mouvement réduit.
- [x] CA-35 : sous verre, un bouton s'éclaire en 100 ms et s'éteint en 220 ms, sans flou ni ombre animés ; un appui bref se voit comme sous relief (CA-34) ; cartes inchangées.
- [x] CA-36 : thèmes par défaut et sombre : aucune couche, aucun contexte d'empilement, rétrécissement à 0,97.
- [x] CA-37 : pendant le trajet du segment, chaque morceau de libellé garde 3:1 au moins contre ce qui est peint derrière lui.
- [x] CA-38 : la couleur du texte suit les deux bords de la pastille, dont les durées et courbes ne changent pas ; rien de plus sans `segmented-control.pill-fg`, en mouvement réduit ou en couleurs forcées.
- [x] CA-39 : sous relief, toute étiquette et tout compteur (`lc-badge` de tous tons, tailles et variantes, compteur du menu, étiquettes d'un indicateur, d'un fichier et d'une liste à éditer) sont creusés, dans un tableau, une ligne choisie et l'en-tête coloré compris ; texte à 4,5:1 au moins ; la pastille de filtre reste sortie ; à plat en contraste élevé, couleurs forcées et impression.
- [x] CA-40 : sous relief, l'avatar d'un bouton ou d'un lien de l'en-tête sort et s'enfonce comme les boutons voisins (100 et 250 ms), avec sa couleur, une photo, au téléphone et avec un en-tête sans couleur ; l'anneau de focus passe devant son ombre.
- [x] CA-41 : un avatar sur lequel on n'appuie pas, ou dont le bouton est désactivé, reste plat ; les autres thèmes ne changent pas. Depuis le 2026-12-28, voulu par l'utilisateur : « plat » vise ses couches d'appui ; l'avatar suit maintenant `avatar-shadow` (repli `sys.relief.control-raised`).
- [x] CA-42 : sous relief, la pastille du segment et le fond actif du menu gardent une seule forme pendant le trajet : aucune arête au milieu, chaque bout avec son relief du repos ; courbes, durées et rendu au repos inchangés.
- [x] CA-43 : sous relief, le compteur d'une rubrique a le fond et le creux de l'étiquette neutre, colonne et tiroir ; chiffre à 4,5:1 au moins, ligne choisie comprise ; les autres thèmes ne changent pas.
- [x] CA-44 : sous relief, la rubrique et la sous-rubrique choisies sont creusées dans le tiroir comme dans la colonne ; le reste du tiroir et le panneau des sous-rubriques de l'ordinateur restent à plat ; à plat en contraste élevé, couleurs forcées et impression.
- [x] CA-45 : `icon.light`, `icon.shade`, `icon.solid-light`, `icon.solid-shade` et `icon.stroke-width` sont facultatifs ; sans eux (Actuel, sombre, Verre), aucun filtre et le trait écrit dans l'icône.
- [x] CA-46 : sous relief, reflet en haut à gauche et ombre en bas à droite, en pixels entiers ; trait de 2,2 à 16 px, 2,35 à 20 px et 2,5 à 24 px ; reflet plus doux sous 20 px.
- [x] CA-47 : sur un fond plein ou teinté (bouton plein, segment choisi, avatar, étiquette, en-tête coloré), reflet et ombre translucides, donc de la couleur du fond.
- [x] CA-48 : icône à plat quand son contrôle est désactivé, en contraste élevé, en couleurs forcées et à l'impression ; aucun texte sous un filtre.
- [x] CA-49 : une icône qui pivote garde son ombre à la même place pendant tout le mouvement.
- [x] CA-50 : `shell.header-fade` au-dessus de 0 est le seul interrupteur de l'en-tête sans plaque ; absent ou à 0, aucun thème ne change.
- [x] CA-51 : ni plaque, ni ombre, ni fond d'en-tête ; le contenu s'efface dans un voile du fond de page. Les boutons plats sont des pastilles sorties, enfoncées à l'appui, avec un bord visible en contraste élevé, couleurs forcées et impression.
- [x] CA-52 : sous 768 px, la loupe de 44 px s'élargit jusqu'au début de la barre et se creuse ; l'avatar reste, les autres éléments s'effacent, une croix nommée « Annuler » ferme, vide et rend le focus. De droite à gauche aussi. Texte et texte grisé à 4,5:1 au moins.
- [x] CA-53 : dans tous les thèmes, le champ reçoit le focus pendant l'appui sur la loupe, mouvement réduit compris ; refermé, il est hors du clavier.
- [x] CA-54 : dès 768 px, le champ est toujours ouvert, creusé, en pastille.
- [x] CA-55 : au téléphone, page défilée, le titre vient au début et se tronque au besoin ; les boutons d'icône de l'application, la loupe et l'avatar ne bougent pas, et la recherche s'ouvre par-dessus le titre et ces boutons, puis se referme sans faire défiler la page. Rien ne sort de l'écran avec le bouton de menu et deux boutons d'icône à 320 px, trois à 390 px.
- [x] CA-56 : la barre haute de page suit la même règle, titre au centre.

Écarts annoncés des thèmes existants (CA-1), à retrouver, et eux seuls, au contrôle au pixel. Liste tirée de la lecture du code et de l'historique, pas encore d'une comparaison d'images :

- Segment choisi : la coche est retirée, la pastille le marque seule ; en contraste élevé et en couleurs forcées, un contour s'y ajoute. Largeur du contrôle : celle de son contenu.
- Segment non choisi, au survol : le texte prend `color.on-surface`.
- `material.layer.edge-border`, quand le thème le règle : trait du calendrier, de la bulle d'aide et des toasts aussi. Aucun des quatre thèmes du contrôle ne le règle : rien à y voir.
- Verres d'essai : case et radio dessinées par le kit (ils règlent `relief.control-edge`, donc déclarent cette variable `--lc-sys-relief-*`), lumière au bord des boutons à l'appui (`material.press.glow`). `default` et `dark` ne les ont pas.
- Pastille de filtre : teintée d'un seul tenant au survol de son texte ; la croix garde sa teinte.
- Appui bref : l'état appuyé tient jusqu'à la fin de l'enfoncement, seulement dans un thème à couches d'appui (verres d'essai).
- Case et radio, tous thèmes : anneau rouge en erreur (CA-29), centrage sur la première ligne d'un libellé en ligne (CA-31).
- Barre de page au téléphone : hauteur de l'en-tête, titre au milieu ; tiroir de droite à gauche, rangé à droite (§ 12).
- `lc-stepper` à 360 px : il tient dans l'écran.
- Couleurs forcées : contour des bascules enfoncées et de l'entonnoir ouvert (ADR 0017).
- Chevrons tournés par `rotate` (§ 17) : 4 à 6 pixels de lissage.
- Recherche de l'en-tête (`lc-shell-search`), tous thèmes : la croix d'effacement est dessinée par le kit, dans la couleur du texte du champ. Celle du navigateur suivait `color-scheme` : 1,7:1 sur un en-tête coloré.
- Volet ouvert (`lc-disclosure`, et `lc-card` repliable ou non), tous thèmes : le contenu n'est plus coupé au bord (§ 19). Son ombre est entière, ce qui est trop large dépasse. Dans les stories du contrôle, rien ne passe ce bord : rien à y voir.
- Texte trop long qui défile (`lcTruncate`, `lcTruncateGroup`), tous thèmes : les lettres s'estompent aux deux bords, sur 4 px (§ 19). À l'arrêt, rien ne change. Le contrôle, en mouvement réduit, ne fait rien défiler : rien à y voir.

CA-10 à CA-15 : `tools/qa/solid-relief-browser.mjs` (story `QA/Solid relief`), `theme/relief-surfaces.test.mjs` et `relief-surfaces.static.test.mjs`.

CA-16 à CA-19 : `tools/qa/relief-edges-browser.mjs`, sous Chromium.

CA-26 à CA-31 : `tools/qa/relief-controls-browser.mjs`, sous Chromium.

CA-32 et CA-33 : `tools/qa/relief-fields-browser.mjs`, sous Chromium.

CA-39 à CA-41 et CA-43 à CA-49 : `tools/qa/relief-badges-browser.mjs` (stories `QA/Badges relief`, `QA/Icons relief` et cadre flottant), sous Chromium, et `theme/relief-surfaces.test.mjs`.

CA-50 : `theme/relief-surfaces.test.mjs`. CA-51 à CA-56 : `tools/qa/shell-search-browser.mjs`, sous Chromium. Les suites qui contrôlent un en-tête coloré en posent un (`tools/qa/coloured-header.mjs`) : les thèmes d'exemple n'en ont plus.

CA-34 à CA-38 et CA-42 : `tools/qa/press-browser.mjs` (story `QA/Press`), sous Chromium, et `theme/press.test.mjs`. Avec un dossier en argument, il enregistre les étapes.

Contrôle de CA-21 à CA-25 : `node tools/qa/shell-gap-browser.mjs` (`SANS=<propriété>` retire un réglage du thème pour voir tomber la partie qui en dépend).

## 11. Choix faits sur images

Segment choisi rempli en couleur primaire : c'est l'état des deux fichiers d'exemple. Les étiquettes, d'abord à plat, y sont un peu creusées depuis le choix de l'utilisateur du 2026-12-24 (§ 16). Les variantes restent possibles par les seuls jetons (`badge.shadow` ; `selected-outline` sans `pill-bg` ni `pill-fg`), voir `test-fixtures/README.md`. Sans ombre d'entonnoir, le tableau d'ordinateur est presque plat, exprès : seul son cadre sort.

Champs du thème sombre (2026-12-24), choix sur une image à trois degrés : « Nettement plus creusé pour les champs ». Le clair ne change pas ; aucun trait au repos.

## 12. Écarts constatés à l'implémentation

Finitions après critique de l'écran (2026-12-24) : creux gardé en erreur (§ 3, n° 16 et 29), cadre des cartes effaçable (§ 7), entonnoirs à plat et tableau sans contour (§ 2.3 et n° 48), arête du thème sombre (§ 8).

Bords par rôle (2026-12-24) : § 2.2.1, § 5 et § 8.

- Restent à plat, sans changement : étiquette à contour, vignette de `lc-message-thread`, entonnoir ouvert (son anneau dit l'état), `lcTooltip` (boîte sombre pleine, sans ombre). Le fond des cases et radios suit `material.content.fill`, sinon `surface-sunken`, quand le thème les dessine (§ 14).
- Champ désactivé : creux pâle (opacité 38 %), sans filet, comme au repos.
- En-tête de `lc-app-shell` coloré : la portée redéfinit `--lc-input-border`, ses champs gardent donc leur trait, sauf si le thème règle `shell.header-field-border` (les thèmes d'exemple l'effacent).
- Un thème qui réglait déjà `material.layer.edge-border` voit aussi le calendrier, la bulle d'aide et les toasts le prendre.
- `sys.shadow.3` est aussi lue par la barre du bas du téléphone et par la tuile saisie de `lc-list-editor`.
- Coins des cartes du téléphone : 16 px, la valeur de l'essai (24 px y est le rayon des dialogues).
- Rubrique choisie : `indicator-shadow` ne porte que le trait ; l'enfoncement vient de `relief.pressed`, mis à plat en contraste élevé et à l'impression.
- Le survol d'un segment non choisi lit `color.on-surface` et ne suit plus `--lc-segmented-control-pill-fg` surchargé par une application.
- Pour la description de la PR : le « ! » du commit `f8ca26e` est inexact, il n'y a aucune rupture.
- Surfaces pleines : quatre jetons `sys` au lieu de trois, car la face s'inverse à l'appui ; ombre propre à la carte, deux fois plus ample que celle d'un bouton.
- CA-6 : test de jetons en clair et en sombre ; `axe` non passé sur les thèmes relief.
- Les hauteurs de contrôle de l'essai ne sont pas reprises.
- Barre de page au téléphone (corrigé, tous les thèmes) : elle a la hauteur de l'en-tête (61 px, 76 px dans une plaque ; elle en faisait jusqu'à 81), son titre seul est au milieu ; avec un sous-titre, les deux lignes sont serrées. Elle ne grandit que de ce que demande son texte (titre sur deux lignes, texte agrandi).
- `scroll-padding` compte un en-tête sur une ligne : s'il passe à deux lignes, une ancre peut s'arrêter dessous.
- Tiroir de droite à gauche : il était rangé vers la gauche, donc en travers de l'écran ; il sort désormais par la droite.
- Champ posé dans la barre de page d'ordinateur (corrigé) : il suit `relief.pressed-edge`, donc creux seul en relief ; sans ce jeton ou à plat, le trait fort de la barre.
- Fond des champs : dès que le thème règle `input.shadow` ou `input.background`, `lc-tokens` émet `--lc-input-background-clip: padding-box` (variable calculée, pas un jeton). Sans elle, le fond dépasse de 1 px sous le bord transparent et dessine un trait. La boîte de message la lit aussi, ainsi que le champ de l'en-tête, qui perd ce liseré.
- Champ de la barre de page d'ordinateur : le creux des champs, sur le fond de la barre (sa portée de couleurs redéfinit `--lc-input-background`).
- Remplissage automatique : la teinte du navigateur couvre le cadre des champs composites ; le champ interne redessine le creux (`:autofill`).
- Zone de dépôt de fichier : un creux, pas un champ ; elle garde `relief.pressed`.

## 13. Surfaces pleines de couleur

Rendu choisi par l'utilisateur sur images (« lumière et ombre », sans grain). Source d'inspiration : les principes de « neu » (https://neu.beyondtheinnovation.com, licence MIT), sans reprise de son code : ombre, lumière et face tirées de la couleur de la surface, lumière en haut à gauche, arête claire d'un pixel, appui en creux.

### Pourquoi des jetons de plus

- `relief.face` a un blanc à 40 %, fait pour les surfaces claires : sur une couleur, il la délave et fait tomber le contraste.
- `material.action.fill-image` ne peut pas fournir la face : il ne vise que le bouton principal plein, il est opaque dans les thèmes qui le règlent, et l'étendre aux cartes changerait le thème verre. S'il est réglé, il garde la priorité sur ce bouton.
- La face est un voile translucide : la même valeur va aux sept couleurs, et la teinte de survol reste visible dessous. D'où la borne d'alpha.

### Valeurs

Calculées d'avance pour le bleu principal (écart au rendu choisi : quelques niveaux sur 255), en hexadécimal ou `rgba()`.

| Jeton | Clair (`#34506a`) | Sombre (`#9db9d4`) |
|---|---|---|
| `relief.solid-face` | `linear-gradient(135deg, rgba(190, 235, 255, 0.05), rgba(0, 25, 45, 0.15))` | `linear-gradient(135deg, rgba(225, 245, 255, 0.1), rgba(0, 25, 45, 0.06))` |
| `relief.solid-raised` | `inset 1px 1px 0 rgba(216, 249, 255, 0.16), inset -3px -3px 8px -3px rgba(0, 25, 50, 0.32), 4px 4px 9px rgba(26, 53, 78, 0.5), -4px -4px 9px rgba(255, 255, 255, 0.4)` | `inset 1px 1px 0 rgba(220, 249, 255, 0.35), inset -3px -3px 8px -3px rgba(0, 25, 50, 0.11), 4px 4px 9px rgba(0, 3, 18, 0.55), -4px -4px 9px rgba(255, 255, 255, 0.045)` |
| `relief.solid-pressed` | `inset 5px 5px 12px rgba(0, 25, 50, 0.32), inset -5px -5px 12px rgba(190, 235, 255, 0.14), inset -1px -1px 0 rgba(216, 249, 255, 0.16)` | `inset 5px 5px 12px rgba(0, 25, 50, 0.11), inset -5px -5px 12px rgba(220, 249, 255, 0.24), inset -1px -1px 0 rgba(220, 249, 255, 0.35)` |
| `relief.solid-pressed-face` | arrêts de `solid-face` échangés | arrêts de `solid-face` échangés |
| `kpi-card.solid-shadow` | `solid-raised`, ombres externes `8px 8px 18px` et `-8px -8px 18px` | idem |

### Qui suit, qui reste plat

| Surface | Décision |
|---|---|
| bouton plein, sept couleurs dont danger | suit : c'est une touche, et une action de danger à plat à côté d'un bouton principal sorti se lirait comme désactivée. Son ombre sur la page garde la teinte bleutée du thème |
| `lc-kpi-card` pleine, sept couleurs, avec ou sans lien | suit ; l'arête claire remplace le filet |
| segment choisi | suit : face et arêtes ; son ombre externe reste `pill-shadow` |
| bascule pleine enfoncée | creux seulement, sous son anneau ; ni face ni sortie, elle garde sa bordure |
| jour choisi du calendrier et bornes de période | plats : disque de 32 px dans une grille serrée, relié à la bande de période que l'ombre couperait |
| onglet courant de la barre du téléphone | plat ici : décidé avec la barre elle-même |
| entonnoir actif, étiquettes, avatar, bulles, alertes, traits | plats : ils se lisent, ils ne se manient pas |
| étapes, interrupteur, curseur, progression, case, radio | relief à leur taille : § 14 |

`lc-card` n'a pas de forme pleine.

### Fonctionnement

- **Bordure** : une ombre intérieure part du bord intérieur de la bordure. Un thème qui règle `solid-raised` reçoit `--lc-sys-relief-solid-border-width: 0px`, et le bouton rend ce pixel en marge intérieure : même taille, arête au bord. En couleurs forcées, la bordure revient.
- **Appui** : un thème qui règle `solid-pressed` reçoit `--lc-sys-relief-solid-pressed-opacity: 0` ; la teinte dans la couleur du texte éclaircirait une surface qui s'enfonce, et coûterait du contraste.
- **Segment** : la boîte de la pastille va jusqu'au dernier segment et sa fin est rognée ; `lcPlaceIndicator` donne la longueur visible (`--_extent`). Le relief a cette taille, accroché au bord de départ : il glisse avec la boîte sans animer de position ; pendant le trajet, la partie étirée est plate. De même pour la rubrique choisie du menu.
- **Variante à segment pâle** (sans `pill-bg`) : le voile et les arêtes s'y posent aussi, plus discrets.
- **En-tête de `lc-app-shell` coloré** : la sortie des boutons pleins y prend `shell.header-relief-raised`, sinon elle est à plat (§ 7) : pas de halo clair de la page.

## 14. Petits contrôles

Choix de l'utilisateur sur une page d'essai (2026-12-24) : un creux vide, puis une pastille de couleur qui en sort. Règle commune : ce qui bouge sort, son chemin est creux. Onglets, alertes et bulles restent plats ; étiquettes et avatar de l'en-tête : § 16.

| Jeton | Clair | Sombre |
|---|---|---|
| `relief.control-pressed` | `inset 2px 2px 4px rgba(92, 84, 68, 0.42), inset -1px -1px 3px rgba(255, 255, 255, 0.65)` | `inset 2px 2px 4px rgba(0, 0, 0, 0.65), inset -1px -1px 3px rgba(255, 255, 255, 0.09)` |
| `relief.control-raised` | `inset 1px 1px 0 rgba(216, 249, 255, 0.3), inset -1px -1px 3px rgba(0, 25, 50, 0.35), 2px 2px 4px rgba(26, 53, 78, 0.5), -1px -1px 3px rgba(255, 255, 255, 0.4)` | `inset 1px 1px 0 rgba(235, 250, 255, 0.5), inset -1px -1px 3px rgba(0, 25, 50, 0.3), 2px 2px 4px rgba(0, 3, 18, 0.7), -1px -1px 3px rgba(255, 255, 255, 0.08)` |
| `relief.control-solid-pressed` | `inset 2px 2px 4px rgba(0, 12, 28, 0.6), inset -1px -1px 2px rgba(190, 235, 255, 0.28)` | `inset 2px 2px 4px rgba(0, 20, 40, 0.5), inset -1px -1px 2px rgba(235, 250, 255, 0.5)` |
| `relief.control-edge` | `#7e7c78` | `#747a81` |

- **Bascule** : le CSS ne sait pas tester si un jeton existe. `lc-tokens` déclare donc `--lc-control-drawn` (dès qu'un `relief.control-*` est réglé) et `--lc-control-hollow` (avec `control-pressed`), toutes deux vides. Une variable privée écrite `var(--lc-control-drawn) valeur` vaut `valeur` sous le thème et n'existe pas ailleurs : le repli, natif, joue. Elles valent `initial` en contraste élevé, couleurs forcées et impression.
- **Case et radio** : l'`input` reste là, seul son aspect change (`appearance: none`). Pastille et signe sont ses deux pseudo-éléments ; la coche est tracée par deux bords, sans image. Désactivée : à plat, 38 %, trait franc.
- **Erreur** : elle ne se voyait dans aucun thème. Anneau rouge de 2 px, natif ou dessiné ; sous Chromium il est carré autour d'une case native, comme l'anneau du focus (le navigateur y ignore le rayon).
- **Thème plat** : `relief.control-edge` seul dessine la case à plat, sans creux ni autre relief. Les thèmes « Verre » d'exemple s'en servent, avec `checkbox.enter-scale` à 1 : la pastille y vient en fondu. Leurs cases ne sont donc plus celles du navigateur.
- **Mouvement** : `checkbox.enter-duration` (280 ms), `enter-easing` (`sys.easing.pop`, la courbe de l'interrupteur), `enter-scale` (0,5), `fade-duration` (`sys.duration.fast`, aussi le retour, sans rebond). Interrupteur et étapes ne changent pas.
- **Étapes** : à venir, creux au trait fin ; faite ou en cours, pastille sans bord ; en erreur, bord rouge de 2 px. Le halo de l'étape en cours garde sa taille.

## 15. Mouvement par thème

Demande : « animation propre à chaque thème », en gardant les rebonds d'aujourd'hui. Seule la matière de l'appui change ; interrupteur, menus, dialogues, bulles, feuille, étapes, tiroir et glissement du segment gardent leurs ressorts dans tous les thèmes.

| | Défaut et sombre | Relief | Verre |
|---|---|---|---|
| Appui d'un bouton | teinte, échelle 0,97 | s'enfonce, échelle 1 | teinte, échelle 0,97, lumière au bord |
| `press.in-duration` | sans effet | 100 ms | 100 ms |
| `press.out-duration` | sans effet | 250 ms | 220 ms |
| `press.easing` | sans effet | `cubic-bezier(0.215, 0.61, 0.355, 1)` | `cubic-bezier(0.2, 0, 0, 1)` |
| `button.press-scale` | 0,97 | 1 | 0,97 |
| `sys.material.press.glow` | absent | absent | clair : `inset 0 1px 0 rgba(255, 255, 255, 0.6), inset 0 0 12px rgba(255, 255, 255, 0.7)` ; sombre : 0,5 et 0,45 |

### Couches d'appui

- Deux pseudo-éléments superposés, sorti et creux, dont seule l'opacité s'anime : une ombre animée serait repeinte à chaque image.
- `::before` et `::after` d'un bouton sont pris (zone de frappe, anneau de chargement) : son gabarit et celui de la carte de choix finissent par un `<span class="lc-press-layers">` vide, en `display: contents`, donc sans boîte. Cartes à lien et pastille de filtre portent les couches elles-mêmes.
- `lc-tokens` émet les variables qui les font exister (`--lc-sys-relief-layer`, `-isolation`, `-host-shadow`, `-chosen-press`) seulement si le thème règle un `relief.*` autre que `control-*` (§ 14), et `--lc-sys-material-press-layer` s'il règle la lumière.
- Suivent : bouton plein et à contour, boutons de l'en-tête, `lc-card` et `lc-kpi-card` à lien, carte de choix, pastille de filtre (tout entière, texte ou croix).
- **Appui bref** : au relâchement, la transition repart de la valeur atteinte. Un appui de 40 ms montait à 0,72 du creux, mais à 0,44 pour une seule image, ou rien, selon l'instant du relâchement : 80 appuis sur 320 à la souris, et le premier appui au doigt, où le navigateur tarde à dire `:active`. `provideLcBriefPress`, inclus dans `provideLcUiKit`, garde l'état appuyé (`data-lc-brief-press`) le temps qui manque aux 100 ms, compté depuis la première image de l'appui. Le clic part au relâchement, comme avant ; un appui de 100 ms ou plus n'est pas touché ; teinte et échelle suivent toujours `:active` seul. Le style du thème est lu à l'appui, jamais au relâchement : Chromium y a déjà levé `:active`, et une lecture sans l'attribut coupait la transition. Elle repartait de 0,44 et n'arrivait pas au bout quand le navigateur tardait à la démarrer, surtout au premier appui d'une page (mesuré le 2026-12-24, un cas à 0,44 sur une quarantaine de pages neuves).
- Le CSS seul n'y suffit pas : un délai avant la remontée fige la valeur atteinte (essai à 60 ms : 58 appuis trop faibles sur 160), et une animation de remontée jouerait aussi à l'affichage de la page.
- Verre : la lumière est au bord, pas sous le texte. Un voile blanc uniforme à 22 % ferait tomber le texte d'un bouton de danger à 3,46:1.

### Segment

Avec une pastille foncée, l'ancien libellé et ceux qu'elle traverse se lisaient dans la couleur de la piste, et le nouveau dans celle de la pastille avant son arrivée : de 1,00 à 1,33 de contraste, mesuré. Une copie des libellés dans la couleur de la pastille, cachée aux lecteurs d'écran, est rognée à ses deux bords pendant le trajet avec les mêmes durées et courbes. Elle vaut aussi quand la pastille suit le doigt. Les thèmes sans `pill-fg` restaient au-dessus de 6:1 et ne changent pas.

Le relief de la pastille avait la largeur du segment : pendant le trajet, son bord droit se voyait au milieu de la partie étirée. Il est maintenant dessiné en trois morceaux tant que la pastille glisse (`data-stretched`) : le début suit le bord gauche, la fin suit le bord droit par `translate`, avec la durée et la courbe du rognage, et le milieu étire la colonne centrale du dégradé. Même défaut et même remède pour le creux du menu. Le trait des onglets n'a pas de relief, et la pastille de la barre d'onglets a pour boîte sa zone visible : rien à corriger.

### Écarts

- Bascule choisie : son creux, prévu au § 13, était perdu par une règle plus spécifique ; il s'affiche maintenant.
- Restent sans fondu, l'ombre change d'un coup : titre et raccourcis du calendrier, bouton de période, entonnoir, `lcSelect`, lignes d'un tableau en cartes.
- Lumière du verre : boutons seulement.
- Case et radio dessinées (§ 14) : la pastille se creuse à l'appui comme un bouton, sans changer de taille, mais d'un coup, sans fondu.
- Un thème changé en route puis un choix fait par le code, sans pointeur ni focus sur le contrôle : l'encre du segment n'arrive qu'au trajet suivant.
- Non vérifié : WebKit, Firefox, téléphone réel (fluidité et consommation), droite à gauche.

## 16. Étiquettes et avatar de l'en-tête

Demande : « Ouai la A et aussi en haut a droite le bade de profile, il faut aussi un effet de relief ». La version A creuse un peu les étiquettes ; elle remplace le choix précédent (à plat).

| `badge.shadow` | Valeur |
|---|---|
| Clair | `inset 1px 1px 3px rgba(60, 50, 24, 0.34), inset -1px -1px 2px rgba(255, 255, 255, 0.75)` |
| Sombre | `inset 1px 1px 3px rgba(0, 0, 0, 0.6), inset -1px -1px 2px rgba(255, 255, 255, 0.1)` |

- **Étiquettes** : une ombre `inset` dans `badge.shadow` fait écrire par `lc-tokens` `--lc-badge-background-clip: padding-box` ; sinon le fond dessine un liseré sous le bord. Une étiquette pleine, ou posée sur l'en-tête coloré, prend `relief.control-solid-pressed` : l'arête blanche à 75 % y ferait un halo.
- Suivent aussi : compteur du menu, variation d'un indicateur, statut d'un fichier, étiquette d'une liste à éditer. Restent plats : point du fil d'activité, jour du fil de messages, nombres du filtre de colonne.
- **Menu** : demande du 2026-12-24, « Ca devrai egalement avoir le meme rendu de relier pour le selectionner et avoir le meme rendu du badge comme on a fait pour les cartes ». Le tiroir met le relief à plat ; il transmet le creux de la page à la seule navigation. Le compteur prend le fond de l'étiquette neutre par `nav-item.badge-background` (clair `#e2dfd9`, sombre `#1e2328`).
- **Filtre et étiquette** : la pastille de filtre, sur laquelle on appuie, sort ; l'étiquette est creusée.
- **Avatar** : dans l'en-tête ou la barre haute de page, un `lc-avatar` placé dans un bouton actif ou un lien porte les deux couches du § 15, avec `shell.header-relief-raised`, `-pressed` et `-face`. L'application n'a rien à changer. Sa boîte ne rogne plus son contenu (`--lc-sys-relief-layer-overflow`), pour laisser passer l'ombre ; la photo garde son arrondi.
- Contraste mesuré du texte, sous Chromium, au pire des 47 cas : 5,08 en clair (« Urgente », petite ; 5,54 à plat) et 5,12 en sombre (pleine, ton `highlight`).
- Non vérifié : WebKit, Firefox, téléphone réel.

## 17. Icônes en relief

Demande : « Est ce uqe les icones peuvent etre en fonction du theme? Avoir le meme effet sur les icones? ». Choix sur quatre rendus : C, en relief.

| Jeton | Clair | Sombre |
|---|---|---|
| `icon.light` | `rgba(255, 255, 255, 0.3)` | `rgba(255, 255, 255, 0.03)` |
| `icon.shade` | `rgba(60, 50, 24, 0.07)` | `rgba(0, 0, 0, 0.25)` |
| `icon.solid-light` | `rgba(255, 255, 255, 0.05)` | `rgba(255, 255, 255, 0.04)` |
| `icon.solid-shade` | `rgba(0, 0, 0, 0.05)` | `rgba(0, 0, 0, 0.14)` |
| `icon.stroke-width` | `2.5px` | `2.5px` |

- Valeurs très atténuées, choix de l'utilisateur sur trois rendus : sur certains téléphones l'ombre portée des icônes perd son flou, donc une ombre franche doit rester presque invisible. Vu sur un iPhone, où les premières valeurs (reflet sombre à 0,2) dessinaient une seconde icône ; le même rendu s'obtient en Chromium avec un flou nul. Cause dans WebKit non établie.
- Le thème règle les couleurs et le trait ; `lc-icon` calcule le décalage et le flou d'après la taille. Toutes les icônes du kit passent par `lc-icon`.
- Décalage en pixels entiers : Chromium ramène celui de `drop-shadow` au pixel inférieur, à toute densité d'écran (mesuré : −0,4 devient −1, 0,8 devient 0). Une valeur proportionnelle dessinait un second trait à 1 px des petites icônes.
- Icône qui pivote : l'attribut `data-lc-turn` et la variable `--_turn` font tourner le dessin, et l'élément porte l'ombre. Six chevrons du kit suivent ; l'icône d'attente du filtre de colonne reste à plat.
- Une application qui fait tourner elle-même un `lc-icon` fait aussi tourner son ombre.
- Non mesuré : coût du filtre au défilement d'un long tableau. Non vérifié : WebKit, Firefox, téléphone réel.

## 18. En-tête sans plaque

Demande : « En fait, je me damnde s'il faudrait un comme safary , il n'y a pas ee bandeau, une icone loupe qui lorsque que l'in clique dessus il y a une animation pour mintrer l'input », puis « Loupe sur téléphone, champ toujours ouvert sur ordinateur ». Thème Relief seulement ; il remplace la plaque bleue du § 7.

| Jeton | Clair | Sombre |
|---|---|---|
| `shell.header-fade` (nouveau, l'interrupteur) | `16px` | `16px` |
| `shell.header-accent`, `shell.header-on-accent` (avatar) | `#34506a`, `#ffffff` | `#9db9d4`, `#10202e` |

Retirés des deux thèmes : `shell.header-background`, `-color`, `-plate-shadow`, `-fill-image`, `-relief-*`, `-field-*`. Un thème qui hérite d'un en-tête coloré doit redéclarer ces couleurs : les retirer fait revenir celles dont il hérite.

- **Interrupteur** : `lc-tokens` déclare `--lc-shell-header-floating`, vide, dès que `header-fade` dépasse 0 (même procédé qu'au § 14). Le cadre en tire ses variables `--_float-*`, invalides dans les autres thèmes, où chaque règle retombe sur sa valeur d'avant.
- **Voile** : le fond du contenu, plein jusqu'au bas des boutons, puis éteint par un dégradé qui dépasse l'en-tête de `header-fade`. Pas de `mask` : il couperait le flou d'un thème verre.
- **Recherche** : la loupe est la forme elle-même. Sa largeur s'anime (`shell-search.open-duration`, 420 ms, et `open-easing`, dépassement de 2 % environ), ses couches d'appui (§ 15) la font passer de sortie à creusée, et le champ transparent grandit au même pas. Animer une largeur est un écart assumé à la règle « `transform` et `opacity` » : une seule forme, sans voisin à repousser, et un rognage couperait son ombre. Avec `collapse="always"`, le même mouvement vaut à partir de 768 px, sur la place vide avant la loupe (tous thèmes).
- **Clavier d'iOS** : le focus était donné une image après l'appui, sur un champ encore en `visibility: hidden`. Safari n'ouvre le clavier que pendant l'événement. Corrigé pour tous les thèmes. Le focus rendu à la loupe ne fait plus défiler la page (`preventScroll`) : elle remontait en haut à la fermeture.
- **Titre au défilement** : le contenu de l'en-tête n'est plus rendu `inert`, `display: none` suffisait ; sans plaque, la recherche et l'avatar restent. Les boutons d'icône projetés dans `[lcShellHeader]` (`lcButton` avec `iconOnly`, une cloche par exemple) restent aussi : ce sont des actions. Ce qui porte du texte cède au titre. Ni emplacement ni attribut de plus : les poser avant la recherche, avec une marge automatique au début (`margin-inline-start: auto`) ; la loupe se range contre eux.

### Écarts et limites

- Un bouton de l'application qui porte `flex-grow` dans l'en-tête partage la largeur avec la recherche au téléphone : lui donner `flex: 0 1 auto`.
- Bouton de menu et deux boutons d'icône à 320 px : le titre n'a plus de place et disparaît. Au-delà (trois à 320 px), l'en-tête déborde : l'application en garde moins.
- La distance d'ouverture est mesurée à l'appui : une rotation pendant que la recherche est ouverte ne la recalcule pas.
- `shell.header-color` avec `header-fade` : `lc-tokens check` compare ce texte à la zone de contenu et à la surface des boutons, plus à `header-background`, qui n'est plus peint.
- Non vérifié : WebKit, ouverture réelle du clavier sur iPhone, Firefox, téléphone réel.

## 19. Bords coupés vus sur un téléphone

Deux défauts relevés sur un iPhone, en Relief sombre agrandi au doigt. Ils existent dans tous les thèmes et sous tous les navigateurs ; le Relief les rend visibles.

- **Ombre tranchée** : `.lc-collapse__clip` (`lc-disclosure` et `lc-card` repliable) gardait `overflow: hidden` une fois ouvert. Le rognage ne dure plus que le temps du mouvement. Un contenu plus large que son volet n'est donc plus coupé : à lui de défiler ou de rétrécir. Un navigateur sans `transition` de `overflow` montre le contenu dès le début de l'ouverture.
- **Première lettre entamée** (« La semaine » lu « _a semaine ») : ce n'est pas un défaut de rendu, mais le passage automatique d'un texte trop long (`lcTruncate`, déclencheur `auto` sans survol), saisi en route. Les lettres s'estompent désormais aux deux bords sur `space.1`, pris dans la marge : à l'arrêt, le texte ne bouge pas. Vaut aussi pour `lcTruncateGroup`.
- Nos captures ne les ont pas montrés : elles visaient des composants posés dans une page, jamais dans un volet ouvert, sans agrandissement en sombre, et toujours textes à l'arrêt.
- Contrôle : `tools/qa/clipped-edges-browser.mjs`. Non vérifié : WebKit, Firefox, téléphone réel.
