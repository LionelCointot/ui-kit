# Spec : thème « relief » (surfaces sorties et enfoncées)

- **Statut** : Brouillon, à valider avant de coder
- **Auteur** : `frontend-developer` (conception seule)
- **Date** : 2026-12-24
- **ADR liés** : 0015 (effets et décor) ; 0017 à écrire (jetons `sys.relief.*`)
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
| `sys.relief.groove` | color | lèvre claire du sillon, sous un filet de ligne (`inset 0 1px 0`) | `transparent` |

La valeur `none` est refusée pour ces cinq jetons : dans une liste d'ombres elle invaliderait toute la déclaration.

### 2.2 Nouveaux : composant

| Jeton | Défaut | Rôle |
|---|---|---|
| `data-table.card-gap` | `0px` | écart et retrait des lignes en cartes (sous 768 px) |
| `data-table.card-radius` | `0px` | coins de ces cartes |
| `combobox.option-active-ring` | `transparent` | anneau de 2 px de l'option active |

### 2.3 Existants, à rendre réglables par un thème

Les ajouter à `THEME_COMPONENT_TOKENS` : `table.shadow`, `table.line-color`, `table.header-background`, `segmented-control.pill-shadow`, `segmented-control.pill-bg`, `segmented-control.pill-fg`, `nav-item.indicator-shadow`, `calendar.shadow`.

Suffisent déjà : `sys.shadow.1` et `.2` (cartes, tuiles, cartes de `lc-table` sur téléphone), `sys.shadow.3` (menus), `sys.material.action.fill-image` (face du bouton principal plein), `message-composer.shadow`, les couleurs `sys.color.*`, les rayons.

## 3. Chaque règle de l'essai

Numéros : ordre des blocs relief dans la feuille de l'essai.

| N° | Règle (composant) | Décision |
|---|---|---|
| 1, 5 | valeurs de jetons clair et sombre | thème : deux fichiers `.tokens.json`, avec les seuls écarts au thème de base |
| 2 à 4, 6 à 8 | replis du flou du fil | abandonnées : le thème relief n'a aucun flou |
| 9, 10, 27, 28 | variables privées `--r-*` | remplacées par les jetons du § 2 ; `--r-up-strong`, `--r-in-strong`, `--r-chip`, `--r-well`, `--r-key`, `--r-edge`, `--r-tint` abandonnées (un seul couple sorti / enfoncé) |
| 9 | `nav-item.indicator-shadow`, `table.shadow` | existants (§ 2.3) |
| 11 | transition d'ombre des boutons | abandonnée : repeint à chaque image ; l'appui a déjà teinte et échelle |
| 12 | bouton contour : face et sortie | `face` + `raised` ; la face est reposée au survol (le raccourci `background` l'efface) |
| 13 | bouton plein : face et sortie | `raised` ; face du principal par `material.action.fill-image` ; autres couleurs sans face (abandonnée : un jeton de plus pour un détail) |
| 14, 15 | bouton appuyé ou bascule enfoncée | `pressed`, ajouté APRÈS l'anneau de 2 px de la bascule (l'essai le supprimait) |
| 16 | `lcInput`, cadres de champ | `pressed` au repos ; l'anneau d'erreur garde la priorité |
| 17 | piste d'interrupteur, barre segmentée | `pressed` |
| 18 | interrupteur coché | `pressed` (le pouce déplacé porte l'état) |
| 19 | pouce d'interrupteur | `raised` |
| 20 | pastille segmentée | existant `segmented-control.pill-shadow` (une seule ombre : c'est un `drop-shadow`) |
| 21, 25 | transitions des cartes et mouvement réduit | abandonnées (plus de transition) |
| 22 | carte lien au repos | existant `sys.shadow.1`, filet gardé |
| 23 | carte lien à l'appui | `pressed` + `pressed-tint`, filet gardé ; même règle pour `lc-kpi-card` avec lien |
| 24 | tuile de marque de l'application | abandonnée : classe de l'application, pas du kit |
| 26 | repli contraste, couleurs forcées, impression | repli émis par le kit (§ 6) |
| 29 | `lcSelect` | `raised` ; bord `border-strong` inchangé (`--r-edge` est sous 3:1) |
| 30 | `lcSelect` à l'appui | `pressed` |
| 31 | `lcSelect:open` | abandonnée : `:open` est hors de la cible Baseline 2024 |
| 32 | cadre de `lc-combobox` | `pressed` |
| 33 | panneaux et calendrier | existants `sys.shadow.3` et `calendar.shadow` ; bord abandonné (décoratif) |
| 34 | marge du panneau de combobox | abandonnée : mise en page |
| 35 | option active | `combobox.option-active-ring` |
| 36 | en-têtes de `lc-data-table` | existant `table.header-background`, opaque (pas `transparent`) |
| 37, 39, 40 | filets remplacés par un dégradé sur `tr` | filet existant `table.line-color` + `groove` sur les cellules (un dégradé sur `tr` se rend mal d'un navigateur à l'autre) ; dans `lc-table` aussi, après la bande de sélection |
| 38 | filet sous les pastilles | abandonnée : on garde le filet |
| 41, 46 | survol des lignes | abandonnées : la teinte de survol du kit suffit |
| 42, 43 | cadre du tableau effacé sur téléphone | abandonnées : les cartes restent dans le cadre, qui a la couleur du fond |
| 44 | ligne en carte | `raised` + `data-table.card-gap` et `card-radius` |
| 45 | ligne appuyée | `pressed` + `pressed-tint` (`tr:has(a:active, button:active)`) |
| 47 | pastille de filtre | `raised` ; bord et fond inchangés |
| 48 | entonnoir | `raised` |
| 49 | entonnoir ouvert | `pressed`, anneau gardé (l'essai le supprimait : état lisible à l'ombre seule) |
| 50 | entonnoir actif | `pressed` ; fond primaire et icône pleine inchangés |
| 51 | section du tableau | `groove` sous le filet existant |
| 52 à 55 | onglets refaits en piste et touche | abandonnées : mise en page, et le trait souligné, marque non colorée du choix, disparaissait |
| 56 à 62, 69 | case et radio redessinées | abandonnées : le contrôle natif (`accent-color`) garde couleurs forcées, état mixte et clavier |
| 63 | pastilles `lc-badge` | abandonnée : une pastille ne s'appuie pas, le relief la ferait passer pour un bouton (question 1) |
| 64 | pastilles neutres, compteur du menu | abandonnée, même raison |
| 65 | bulle de message | abandonnée, même raison |
| 66 | boîte de saisie | existant `message-composer.shadow` |
| 67 | pastille de la barre d'onglets | `pressed` (fond primaire inchangé) |
| 68 | mouvement réduit | abandonnée (plus de transition) |

## 4. États

| État | Signes, en plus de l'ombre |
|---|---|
| Repos | contour ou fond du kit ; face sur le bouton contour |
| Survol | teinte du kit (boutons, lignes, options, onglets), bord plus sombre (champs) |
| Appui | bouton : teinte 12 % et échelle 0,97 ; carte lien et ligne : `pressed-tint` |
| Choisi | bascule : anneau 2 px ; entonnoir et filtre actif : icône pleine et fond ou bord primaire ; segment : pastille pleine primaire ; onglet : trait ; rubrique : barre primaire de 3 px (`nav-item.indicator-shadow`) ; interrupteur : position |
| Désactivé | opacité 38 %, ni `raised` ni `face` (rien ne doit sembler appuyable) |
| Focus visible | anneau du kit, inchangé, dessiné hors des ombres |

## 5. Lisibilité

Calculé avec `contrastRatio` du kit sur les couleurs de l'essai (fond clair `#eae8e3`, enfoncé `#e2dfd9` ; fond sombre `#23282e`, enfoncé `#1e2328`), alpha composé. Rien n'est mesuré à l'écran.

| Paire (minimum) | Clair | Sombre |
|---|---|---|
| texte / fond (4,5) | 16,07 | 12,91 |
| texte discret / fond, enfoncé (4,5) | 5,47 ; 5,03 | 6,58 ; 7,02 |
| texte discret sur teinte de survol 9 % (4,5) | 4,52 | 5,09 |
| bord de champ `border-strong` / fond, enfoncé (3) | 3,56 ; 3,28 | 4,62 ; 4,93 |
| `border-strong` sur la face la plus sombre ou claire (3) | 3,24 | 3,97 |
| texte sur bouton principal, pire face (4,5) | 5,46 | 6,04 |
| pastilles de statut (4,5) | 5,54 au pire | 9,03 au pire |

À corriger dans le thème :

| Défaut de l'essai | Ratio | Correction | Ratio obtenu |
|---|---|---|---|
| bord de `lcSelect` et de pastille de filtre (`border-strong` à 75 %), clair | 2,45 | `border-strong` | 3,56 |
| bord de la boîte de saisie (blanc 20 %), sombre | 1,92 | `border-strong` (ne pas régler le jeton) | 4,62 |
| `color.error` `#d03b3b` en texte, clair, fond et enfoncé | 3,92 ; 3,61 | `#a82c2c` | 5,60 ; 5,16 (blanc dessus 6,86) |
| anneau de focus `#2a78d6` sur une surface teintée, clair | 2,98 | `#256abf` | 3,64 (4,41 sur le fond) |
| segment choisi : pastille / piste | 1,09 ; 1,07 (sombre) | `pill-bg` primaire, `pill-fg` « on-primary » | 6,31 ; 7,78 |
| rubrique choisie : fond teinté / fond | 1,06 ; 1,25 (sombre) | barre primaire de 3 px | 6,86 ; 7,30 |

Les ombres valent au plus 1,55 (clair) et 1,24 (sombre) contre le fond : elles ne délimitent jamais un contrôle à elles seules.

### Replis

Émis par le kit dans le CSS d'un thème qui règle un `sys.relief.*`, sans règle écrite par le thème :

- `prefers-contrast: more`, `forced-colors: active`, `print` : les cinq variables valent `initial`, donc chaque lecteur reprend son repli (rendu plat du kit) ; `--lc-sys-color-line` prend `border-strong` (sinon le bord d'une carte ne tient qu'à l'ombre claire).
- Couleurs forcées : le navigateur retire déjà les `box-shadow` ; le repli sert surtout à retirer les dégradés.
- Moins de mouvement : rien à faire, le relief n'ajoute aucune transition.

## 6. Performance

- Aucune transition ni animation d'ombre, pas de `filter` ni de `will-change` sur les lignes.
- Ordinateur : une ligne de tableau n'a qu'une ombre interne de 1 px sans flou (`groove`).
- Téléphone : au plus 2 ombres floues externes par carte, flou de 18 px au plus.
- Non mesuré : à vérifier avec 200 lignes (CA-8). Si le critère échoue, `data-table` reçoit une ombre de carte à une seule couche.

## 7. Composition

- **`lc-data-table`** : entonnoirs, pastilles, sillons et lignes en cartes selon le § 3 ; le titre collant reste plein.
- **`lc-filter-bar`** (absente de l'essai) : c'est un `lc-data-table` ; ses champs sont des `lcButton` contour, sortis et bombés sans rien ajouter. Champ actif (`.lc-data-table__field--on`) : anneau primaire puis `pressed`, icône pleine. Pastilles et bouton « Filtres (N) » du téléphone : comme le tableau. Sa feuille globale pose déjà une ombre sur le champ actif : la composer, ne pas l'écraser.
- **Barre segmentée** : piste `pressed`, pastille avec `pill-shadow` ; en couleurs forcées, le contour `Highlight` actuel reste.

## 8. Valeurs du thème

| Jeton | Clair | Sombre |
|---|---|---|
| `relief.raised` | `4px 4px 9px rgba(92, 84, 68, 0.3), -3px -3px 8px rgba(255, 255, 255, 0.85)` | `4px 4px 9px rgba(0, 0, 0, 0.5), -3px -3px 8px rgba(255, 255, 255, 0.055)` |
| `relief.pressed` | `inset 3px 3px 7px rgba(92, 84, 68, 0.3), inset -3px -3px 6px rgba(255, 255, 255, 0.85)` | `inset 3px 3px 7px rgba(0, 0, 0, 0.5), inset -3px -3px 6px rgba(255, 255, 255, 0.055)` |
| `relief.face` | `linear-gradient(145deg, rgba(255, 255, 255, 0.4), rgba(92, 84, 68, 0.07))` | `linear-gradient(145deg, rgba(255, 255, 255, 0.05), rgba(0, 0, 0, 0.12))` |
| `relief.pressed-tint` | noir 8 % uniforme | blanc 8 % uniforme |
| `relief.groove` | `rgba(255, 255, 255, 0.9)` | `rgba(255, 255, 255, 0.07)` |
| `table.line-color` | `rgba(92, 84, 68, 0.26)` | `rgba(0, 0, 0, 0.5)` |

Les autres valeurs (couleurs, `shadow.1` et `.2`, rayons, hauteurs) sont celles de l'essai, avec les corrections du § 5.

### Ce que l'essai fait mal

- Sa police diffère entre clair et sombre : une règle de l'application (`html[data-theme]`) pose Montserrat ; le bloc clair, plus loin et de même spécificité, la garde, le bloc sombre, plus spécifique, remet la pile système. Les deux fichiers du thème doivent avoir les mêmes jetons hors couleurs et ombres.
- Il remplace des ombres porteuses de sens (anneau de bascule, filet de carte, anneau d'entonnoir).
- Ses replis ne couvrent qu'une partie des éléments (ni menus, ni pastilles, ni lignes, ni entonnoirs).
- Il copie tout le thème de base dans chaque bloc au lieu des seuls écarts.

## 9. Fichiers à modifier

- `packages/tokens/src/sys/default.tokens.json`, `dark.tokens.json` : les cinq jetons `emitWhenSet`.
- `packages/tokens/src/components/data-table.tokens.json`, et le jeton `combobox` (nouveau fichier `combobox.tokens.json`).
- `packages/tokens/lib/theme-data.mjs` (groupe `relief`, § 2.3), `theme/data.generated.js` (généré), `theme/validate.js` ou `values.js` (refus de `none`), `theme/material.js` (replis).
- `packages/angular/src/lib/button/button.component.css` ; `forms/src/shared/field-frame.css`, `combobox/combobox.component.css`, `switch/switch.component.css`, `segmented-control/segmented-control.component.css` ; `layout/src/card/card.component.css`, `app-shell/app-tabbar.component.css` ; `data/src/kpi-card/kpi-card.component.css`, `data-table/data-table.component.css`, `table/table.component.css` ; `styles/ui-angular.css` (`lcInput`, `lcSelect`, option active).
- `packages/tokens/test-fixtures/relief-clair.tokens.json`, `relief-sombre.tokens.json`, et leur `README.md` ; `packages/tokens/README.md` ; `packages/angular/CATALOGUE.md` (généré) ; `docs/adr/0017-jetons-de-relief.md`.

Le sélecteur de thème et la copie du thème dans l'application sont à faire côté application.

## 10. Critères d'acceptation

- [ ] CA-1 : les thèmes existants (`default`, `dark`, verre clair et sombre) sont identiques au pixel avant et après (captures des stories, ordinateur et téléphone, zéro pixel d'écart) et ne déclarent aucune variable `--lc-sys-relief-*`.
- [ ] CA-2 : les fichiers du thème relief passent `lc-tokens check` ; aucune règle CSS n'est écrite dans le thème.
- [ ] CA-3 : `lc-tokens check` refuse `none` pour un `sys.relief.*`.
- [ ] CA-4 : sous relief, au navigateur, chaque élément du § 3 a l'ombre attendue au repos, à l'appui et choisi ; anneaux de bascule, d'entonnoir, d'erreur, filet de carte et bande de sélection présents.
- [ ] CA-5 : chaque état du § 4 reste reconnaissable sans `box-shadow` (vérifié en couleurs forcées).
- [ ] CA-6 : les ratios du § 5, corrections comprises, sont prouvés par un test de jetons en clair et en sombre ; `axe` vert.
- [ ] CA-7 : sous contraste élevé, couleurs forcées et impression, aucun dégradé ni ombre de relief.
- [ ] CA-8 : 200 lignes sur téléphone, défilement sous Chromium avec processeur ralenti 4 fois : temps d'image au 95e centile au plus 1,2 fois celui du thème par défaut.
- [ ] CA-9 : bouton désactivé sans `raised` ni `face`.

## 11. Questions ouvertes

1. Pastilles et bulles sans relief (recommandé : oui, le relief signifie « s'appuie »).
2. Segment choisi rempli en couleur primaire au lieu de la touche pâle de l'essai (recommandé : oui, sinon le choix ne se voit qu'à l'ombre).
