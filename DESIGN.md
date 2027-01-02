---
name: ui-kit
description: Socle visuel et vocabulaire d'actions commun aux applications finance-credit, finance-rent-vs-buy, finance-hub et qa-platform : neutres chauds, un seul bleu d'action, statuts toujours en mot, avec une icône ou un point.
colors:
  # Valeurs résolues du thème `default` (clair), moins ce que les choix du 2026-12-20 ont changé (cartes de la couleur du fond, un seul gris de texte, bouton secondaire gris : le code en est en partie en retard, voir « Décisions du 2026-12-20 »). Source : packages/tokens/src/ref et sys/default.tokens.json. Le thème `dark` est réglé à part (voir Colors).
  primary: "#1c5cab"
  on-primary: "#ffffff"
  primary-container: "#cde2fb"
  on-primary-container: "#0d366b"
  secondary: "#383835"
  success: "#006300"
  success-container: "#dcf3dc"
  warning: "#fab219"
  warning-container: "#fdf0d0"
  on-warning-container: "#5c3c00"
  error: "#a82c2c"
  error-container: "#fbe1e1"
  on-error-container: "#a82c2c"
  info: "#256abf"
  highlight: "#6250d6"
  highlight-container: "#e9e6fa"
  on-highlight-container: "#4a3aa8"
  neutral: "#52514e"
  background: "#f9f9f7"
  surface: "#fcfcfb"
  surface-raised: "#ffffff"
  surface-sunken: "#f0efec"
  on-surface: "#0b0b0b"
  on-surface-subtle: "#6b6a66"
  border: "#e1e0d9"
  border-strong: "#898781"
  focus-ring: "#2a78d6"
typography:
  display:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.25
  headline:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
  title:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.5
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: "4px"
  md: "8px"
  lg: "12px"
  full: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
  "16": "64px"
components:
  button-solid-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 16px"
  button-outline-neutral:
    backgroundColor: "transparent"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 16px"
  button-flat-neutral:
    backgroundColor: "transparent"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 16px"
  button-solid-error:
    backgroundColor: "{colors.error}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 16px"
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.6}"
  input:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    height: "44px"
  dialog:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.6}"
---

# Design System: ui-kit

> Ce fichier est la **source commune** des applications. Les `DESIGN.md` des applications ne gardent que leurs spécificités (graphiques, signature, thème produit) et renvoient ici pour le reste. Jamais de valeur en dur : seules les variables `--lc-sys-*` et `--lc-<composant>-*` sont consommées. Les noms descriptifs (Creative North Star, noms de couleurs) sont des noms de lecture : seuls les tokens font contrat.

## Overview

**Creative North Star : « L'outil posé »**

Un outil de travail calme : papier chaud et neutre (direction par défaut ; le verre est une variante de thème), encre presque noire, un seul bleu pour ce qui est actionnable, des filets fins plutôt que des ombres. L'écran aide à décider ou à surveiller ; il ne cherche pas à alarmer, et son mouvement, soigné et expressif, rend chaque geste agréable sans jamais porter l'information. La couleur saturée est réservée au sens (statut, série, élément actif).

Surface **Operate** : l'utilisateur règle, lit, compare. L'ambition se mesure en cohérence : une même action a toujours la même icône, le même style et le même nom, d'une application à l'autre.

**Key Characteristics:**
- Neutres chauds, un seul accent bleu ; thèmes `default` (clair) et `dark` réglés séparément.
- Profondeur tonale d'abord ; ombres réservées aux couches (menus, tiroirs, dialogues).
- Aucune information portée par la couleur seule : le mot toujours, avec une icône ou un point d'état (n° 50).
- Cibles tactiles de 44 px, focus visible partout (2 px, décalage 2 px ; collé au bord, décalage 0, sur les champs de saisie, et à l'intérieur sur les éléments de liste, de menu et d'onglet : choix de l'utilisateur du 2026-12-20, le code le fait déjà).
- **Le contour de focus ne s'affiche qu'au clavier**, jamais après un clic ou un appui du doigt, même quand le code remet le focus (fermeture d'une feuille, d'un menu, d'une fenêtre : le focus revient au déclencheur, sans contour) ; il suit la forme de l'élément (bouton rond, contour rond). `provideLcUiKit()` pose `data-lc-modality` sur `<html>` (`keyboard`, `mouse`, `touch`) et la feuille globale retire les contours sauf au clavier ; un champ de texte (cadres de champ, boîte de saisie de message compris) garde le sien à la souris, pour voir quel champ est actif, mais n'en a pas au doigt : le curseur et le clavier du téléphone suffisent (Messages d'iOS), y compris pendant la frappe, car le clavier à l'écran ne repasse pas en « clavier » (seuls Tab et Échap le font). L'état invalide (bordure) reste visible. Sans l'attribut, `:focus-visible` du navigateur décide seul. Jamais de contour sur `:focus` seul.
- Un seul jeu d'icônes (Lucide, registre `lc-icon`) ; un seul vocabulaire d'actions (voir « Actions et icônes »).

## Colors

Palette de rôles du ui-kit, à trois couches (`--lc-ref-*` réservées aux thèmes, `--lc-sys-*` pour les rôles, `--lc-<composant>-*` pour les composants). Valeurs de la palette : `packages/tokens/src/ref/color.tokens.json` ; rôles du thème clair : `packages/tokens/src/sys/default.tokens.json`.

### Primary
- **Bleu de confiance** (`--lc-sys-color-primary` = `#1c5cab` ; sombre `#6da7ec`) : action principale, onglet et entrée de navigation actifs, curseur. Texte dessus : `--lc-sys-color-on-primary` (`#ffffff`).
- **Bleu pâle** (`--lc-sys-color-primary-container` = `#cde2fb`) : sélection, alerte d'information.

### Secondary
- **Graphite** (`--lc-sys-color-secondary` = `#383835` ; rôle `neutral`, `--lc-sys-color-neutral` = `#52514e`) : actions secondaires (contour gris, D736 q7) et plates en `themeColor="neutral"`.

### Status
- **Vert posé** (`--lc-sys-color-success` = `#006300`), **ambre** (`--lc-sys-color-warning` = `#fab219` ; texte `--lc-sys-color-on-warning-container` = `#5c3c00` sur `--lc-sys-color-warning-container` = `#fdf0d0`), **rouge** (`--lc-sys-color-error` = `#a82c2c`, 4,5:1 même sur la surface enfoncée), **bleu info** (`--lc-sys-color-info` = `#256abf`), **violet** (`--lc-sys-color-highlight` = `#6250d6`, pour l'instable ou la mise en relief) : alertes, pastilles, erreurs de champ. Pas de vert pour un état ni pour une réussite (D581, D736 q12) : la coche `circle-check` est grise ; le violet ne sert pas non plus à un état. Icônes fixes dans `LC_STATUS_ICONS` : `info`, `circle-check`, `triangle-alert`, `circle-x`, `activity`, `minus` (neutre).

### Neutral
- **Papier** (`--lc-sys-color-background` = `#f9f9f7`, fond de page), **surface** (`--lc-sys-color-surface` = `#fcfcfb`), **surface relevée** (`--lc-sys-color-surface-raised` = `#ffffff`, champs ; les cartes prennent la couleur du fond, n° 21), **surface enfoncée** (`--lc-sys-color-surface-sunken` = `#f0efec`, en-têtes de tableau).
- **Encre** (`--lc-sys-color-on-surface` = `#0b0b0b`) et un seul gris de texte secondaire, **encre discrète** (`--lc-sys-color-on-surface-subtle` = `#6b6a66`, 4,7:1) ; `--lc-sys-color-on-surface-muted` (`#52514e`) est retiré (n° 21, D737 C) mais **encore dans le thème et lu par le code : jeton à retirer du thème**.
- **Filet** (`--lc-sys-color-border` = `#e1e0d9`) et **filet fort** (`--lc-sys-color-border-strong` = `#898781`, bordures de contrôles, ≥ 3:1).
- **Anneau de focus** (`--lc-sys-color-focus-ring` = `#2a78d6` ; sombre `#6da7ec`).
- Thème `dark`, mêmes jetons : `background` `#0d0d0d`, `surface` `#1a1a19`, `surface-raised` `#232322`, `on-surface` `#f0efec`, `error` `#e66767`.

### Named Rules
**La règle du seul accent.** Le bleu d'action couvre moins de 10 % de l'écran ; une couleur de statut ne sert jamais de couleur de série de graphique.
**La règle du rouge.** Le rouge (`error`) signale un échec ou le bouton de confirmation d'une action destructive à fort impact (D738 q16 ; le n° 97 vise l'élément d'un menu), jamais une simple option ni un bouton déclencheur. Autre exception : « Réessayer » d'une bulle de message en échec (ECR-62, D738 q21). Seule exception, l'élément `destructive` d'un menu (« Supprimer ») s'écrit en rouge, pour qu'on le repère avant de cliquer (choix de l'utilisateur du 2026-12-20, le code le fait déjà : `menu-item.component.css:34-36`). Un déclencheur à appui maintenu (n° 69) reste neutre : seul son anneau est rouge, pendant l'appui.

## Typography

**Police :** pile système (`--lc-sys-font-family-base`), sans police externe (usage hors ligne) ; **monospace** `--lc-sys-font-family-mono` pour SHA, chemins, journaux.

### Hierarchy
- **Display** (600, 1,875 rem, interligne 1,15 depuis D738 q42 ; 1,25 dans le code) : valeur de KPI (`lc-kpi-card`), chiffres tabulaires (D735 q20).
- **Headline** (600, 1,5 rem, interligne 1,15 depuis D738 q42 ; 1,25 dans le code) : `<h1>` de `lc-page`, un par écran ; titre de carte (`lc-card-header`) et titre de barre de page (n° 17 et 18, D735 q13).
- **Title** (600, 1,125 rem, interligne 1,15 depuis D738 q42 ; 1,25 dans le code) : aucun emploi décidé ; le titre de section est un Label de 14 px (D736 q2), le titre de carte un Headline.
- Le titre de la barre de page (`lcPageHeader`) fait 24 px, comme un titre de carte (n° 18) ; il n'est jamais plus petit qu'un titre de carte. Le code est encore à 18 px.
- **Body** (400, 1 rem, 1,5) : texte courant et champs ; mesure ≤ 75 ch.
- **Label** (500, 0,875 rem, 1,5) : libellés de champs, aides, légendes ; `--lc-sys-font-size-xs` (0,75 rem) pour badges et axes, jamais en dessous.
- Chiffres **tabulaires** (`--lc-sys-font-numeric-tabular`) dans tableaux, axes, champs numériques et KPI ; proportionnels seulement dans les phrases (D735 q20).

### Named Rules
**La règle du plancher.** Aucun texte sous 12 px ; aucun texte d'information sous 14 px hors axes et légendes.

## Layout

**Grille d'espacement** (spec `docs/specs/2026-12-grille-d-espacement.md`, décision de l'utilisateur du 2026-12-09) : une seule échelle, 0, 4, 8, 16, 24, 32, 48, 64 px (`space-0`, `-1`, `-2`, `-4`, `-6`, `-8`, `-12`, `-16`), et rien d'autre : ni 12, ni 20, ni 40, ni une valeur en dur. Trois rôles d'abord : `space-tight` (8) entre éléments d'un même groupe, `space-default` (16) entre groupes et à l'intérieur d'un contrôle (l'intérieur d'une carte prend 24, `space-6` : défaut de `lc-card`, n° 15 et 87 des décisions du 2026-12-20), `space-section` (32) entre sections ; le reste de l'échelle seulement quand aucun rôle ne convient (4 pour un écart minime, 24 pour une grande carte, 48 et 64 pour les marges de page). Une taille (largeur, hauteur, diamètre) n'est pas un écart : elle garde sa valeur et n'emprunte pas un jeton d'espacement. Contrôle : `npx lc-tokens spacing <dossier>` échoue sur tout écart hors échelle et propose le cran (12 → 8 ou 16, 20 → 16 ou 24, 40 → 32 ou 48) ; dans le kit, `tools/qa/espacements.static.test.mjs`. Gouttière 16 px. Cibles ≥ 44 px (`control-height-md` ; `small` 36 px garde une zone cliquable de 44 px par pseudo-élément ; plus de `large`, D736 q7). Grille `lc-grid` (colonnes par point de rupture), `lc-stack` pour les rangées d'actions (`gap` `space-tight`). Coque `lc-app-shell` : navigation 16 rem (4,5 rem repliée) à partir de 1 024 px ; de 768 à 1 023 px, barre d'icônes toujours visible, sans tiroir (n° 63) ; sous 768 px, barre du bas et tiroir (n° 93). Largeur maximale du contenu : 1 280 px pour une page, 40 rem pour un formulaire seul (D736 q3). Une seule hauteur de ligne de tableau, 48 px (D736 q4). Vérifier à 360, 768 et 1 280 px (1 024 px : à confirmer), sans défilement horizontal de page.

**Formulaire.** Entre deux champs, 24 px (`space-6`), partout le même écart, donné par la classe globale `lc-field-stack` (sur le `<form>` ou le groupe de champs) : un écran ne pose pas son propre `gap`. Ne pas la remplacer par `<lc-stack gap="6">` : chaque écran choisirait encore sa valeur.

**Volet de page** (`lcPageAside`, à partir de 1 024 px) : par défaut il prend sa colonne ; avec `mode="overlay"`, il flotte par-dessus la page au bord de fin sans la rétrécir (détail d'un élément choisi dans un calendrier ou une liste), non modal, ombre et fond des couches.

## Elevation & Depth

Hybride, **tonal d'abord** : `background` < `surface` < `surface-raised` + filet `border` 1 px. Pas d'ombre au repos sur les cartes (n° 2).

### Shadow Vocabulary
- **Relevé** (`--lc-sys-shadow-1`) : bande collante et en-tête. Les cartes sont à plat, sans ombre au repos (n° 2) ; le code garde encore `elevation` 1 par défaut.
- **Menu** (`shadow-3`) : menus, combobox, info-bulles, tiroir.
- **Dialogue** (`shadow-4`).

### Named Rules
**La règle du plat au repos.** Une ombre signale une couche, jamais une décoration ; aucune ombre colorée. Le kit est plat par défaut : aucun flou d'arrière-plan, aucun dégradé. Un thème peut déclarer une matière (verre) pour le cadre, les contenus ou les couches, à condition de passer le contrôle de contraste ; champs, pastilles, filets, anneau de focus et en-têtes collants restent pleins, et tout redevient plein sur demande de la personne.
**Sous un thème en relief** : sort ce qui se clique ou contient ; en creux ce qui se remplit, ce qui est choisi, et les pistes ; à plat le texte, les lignes d'une liste (celles des fichiers comprises : `file-slot.row-shadow` et `file-upload.row-shadow`, repli `none`, qu'un thème peut régler pour les sortir), les en-têtes et boutons de filtre d'un tableau (D1032). Jamais un relief dans un relief du même niveau : les petites pièces prennent `control-*`. Chaque partie passe par une variable de thème (`--lc-<composant>-<partie>-shadow` ou `-face`, avec repli) ; aucune valeur en dur, et rien ne change sans thème en relief.

## Shapes

`md` (8 px) boutons et champs ; `lg` (12 px) cartes, KPI ; `sm` (4 px aujourd'hui dans les jetons du kit ; 6 px dans l'échelle choisie) pour les petits éléments ; échelle 6 / 8 / 12 / 24 px (D738 q37 : `md` 8 px champs et boutons, `lg` 12 px cartes, cartes de chiffre, menus, tableaux, cartes de choix et bulles, 24 px dialogues ; valeurs à régler dans le thème : `docs/fiches/regles-hors-fiche.md`) ; `full` pastilles (toutes rondes : D736 q5, le code l'est déjà) et poignées. Les coins de 12 px des cartes sont la valeur de `lg` ; le thème dit sa valeur (n° 86). Bordure 1 px (`border-width-thin`), 2 px pour l'anneau de focus et la sélection (`thick`). Icônes Lucide 24 × 24, trait 2 aujourd'hui (décision n° 9 du 2026-12-20 : trait selon la graisse du texte), `currentColor`, tailles 16 / 20 / 24 px (`--lc-sys-icon-size-sm|md|lg`).

### Named Rules
**La règle des coins concentriques.** Une boîte dans une autre a pour rayon celui de la boîte qui la contient moins l'écart qui les sépare (cadre plus marge), jamais négatif : pastille de la barre d'onglets, boîte de saisie dans son pied flottant, anneau de focus, bouton rond dans le coin d'une boîte. Un élément qui grandit (zone de saisie sur plusieurs lignes) borne son rayon à la moitié de sa hauteur sur une ligne : pilule sur une ligne, coins constants ensuite, boutons du bas dans le coin. Un thème qui demande un rayon « plein » (`9999px`) reçoit cette borne. Un élément qui touche le bord de l'écran compte la zone sûre une seule fois ; l'écart au-dessus d'elle se règle par un jeton (`message-thread.foot-offset`, `tabbar.offset`), et la part de la zone sûre qu'il peut recouvrir par un seul jeton système, `sys.safe-area.overlap` (défaut 0). Les rayons intérieurs (éléments de menu, pastille de la barre d'onglets) se calculent, sans jeton : on règle le rayon du contenant (`menu.radius`, `tabbar.radius`).

## Components

Tous les composants viennent du ui-kit ; une application ne redéfinit ni un token ni un composant du kit : elle l'étend dans le kit.

### Boutons (`button[lcButton]`, `a[lcButton]`)
- **Remplissage (`fillMode`) :** `solid` = action principale (une par zone) ; `outline` = actions secondaires visibles, toujours en `neutral` (contour gris, D736 q7) ; `flat` = actions de ligne, d'en-tête de carte, tertiaires.
- **Couleur (`themeColor`) :** `primary` seulement pour l'action principale (`solid`) ; `neutral` pour tout `outline` et `flat` (écrire `neutral` : le défaut du composant est `primary`) ; plus de `warning` (D736 q7) ; `error` **uniquement** pour le bouton de confirmation d'une action destructive (D738 q16), pour l'élément `destructive` d'un menu (n° 97) et pour « Réessayer » d'une bulle de message en échec (ECR-62, D738 q21).
- **États :** survol et appui par mélange de `--_fg` (8 % et 12 %) ; désactivé 38 % ; `loading` = `aria-busy`, clics ignorés, largeur conservée.
- **Bouton icône seule :** `iconOnly` + `aria-label` obligatoire (avertissement en dev) ; `lcTooltip` du même texte quand l'icône n'est pas évidente. Dans une tête de page, l'icône porte le mot dessous, sans cadre : **manque au kit** (D737 E) ; dans une ligne de tableau, icône seule avec info-bulle.
- **Taille :** `medium` (44 px) par défaut ; `small` pour les actions de ligne, d'en-tête de carte et de barre d'outils dense ; plus de `large` (D736 q7).
- **Icône + texte :** icône à gauche pour une action (`plus`, `download`, `save`…), à droite pour une direction (`arrow-right`, `chevron-right`, `chevron-down` d'un menu).

### Cartes et en-têtes
`lc-card` (couleur du fond, cadre fin, sans ombre, 12 px, marge 24 px, titre 24 px) ; `lc-card-header` avec `[lcCardActions]` pour les actions de l'objet ; `lc-page` avec `[lcPageActions]` pour les actions de page et `[lcPageToolbar]` pour la barre d'outils.

### Champs
`lc-form-field` (libellé au-dessus, aide et erreur dessous avec icône) ; contrôles de `forms`. Bordure `border-strong`, hauteur 44 px. Dans l'en-tête de `lc-app-shell` en couleurs locales, le texte grisé d'un `lcInput` prend le texte discret de l'en-tête (`header-color-muted` : valeur calculée par `lc-tokens check` à partir de `shell.header-color`, pas un jeton du thème ; `shell.header-color` n'est pas dans `shell.tokens.json` non plus : **jeton à ajouter au thème**), pas le texte très discret de la page.

### Dialogues et menus
`lc-dialog` (via `LcDialogService.open`) : titre, contenu, pied d'actions (`[lcDialogActions]`, action principale à droite). `LcDialogService.confirm({ destructive: true })` (actions à fort impact seulement) : `role="alertdialog"`, deux verbes en miroir (« Garder la clé » / « Retirer la clé » : `cancelLabel` et `confirmLabel`, D735 q14), le bouton qui garde (outline neutral) à gauche reçoit le focus initial (à coder : aujourd'hui le focus va à la fenêtre, décision n° 80 du 2026-12-20), bouton de confirmation (`error` si destructif) à droite, pas de croix. « Annuler » reste le mot d'un dialogue de saisie. `lc-menu` + `button[lcMenuItem]` (`icon`, `destructive`, `lc-divider`).

### Retours d'état
`lc-alert`, `lc-toast-outlet`, `lc-error-state` (icône `circle-alert`, bouton « Réessayer »), `lc-empty-state`, `lc-skeleton`, `lc-spinner`, `lc-badge` avec `status`.

## Do's and Don'ts

### Do:
- **Do** lire la fiche de l'élément (`docs/fiches/`, voir « Fiches d'éléments ») avant d'en poser un ; une fiche ne change que par un choix de l'utilisateur sur rendus A et B (D734).
- **Do** prendre l'icône, le style et le nom d'une action dans le tableau « Actions et icônes ».
- **Do** donner à chaque état un mot et une icône (ou le point d'état, quand il existera : n° 50) ; formater en français (`85,41 %`, signe moins U+2212, dates locales).
- **Do** confirmer selon l'impact (voir « Confirmation selon l'impact ») : sans fenêtre pour une ligne de saisie, par `lc-dialog` pour le reste.
- **Do** laisser le focus à un endroit logique après une suppression ou une fermeture (ligne voisine, titre de la liste, déclencheur).

### Don't:
- **Don't** utiliser deux icônes pour la même action, ni la même icône pour deux actions sans texte visible.
- **Don't** utiliser `themeColor="error"` ailleurs que sur le bouton de confirmation d'une action à fort impact (D738 q16), ni un second accent, un dégradé, une ombre décorative (hors thème qui déclare une matière).
- **Don't** laisser un bouton icône sans nom accessible ; un bouton désactivé sans raison lisible.
- **Don't** écrire de couleur, taille ou durée en dur ; ne pas utiliser `innerHTML` pour des contenus non fiables.
- **Don't** écrire de durée ni de courbe de mouvement en dur : elles viennent des rôles `--lc-sys-duration-*` et `--lc-sys-easing-*`. Le mouvement n'ajoute jamais d'information, il montre d'où vient et où va un élément ; avec `prefers-reduced-motion`, ce qui entre ou sort le fait en fondu de 200 ms, sur place et sans cascade ; le reste change d'un coup (n° 43).
- **Texte coupé qui défile** (`lcTruncate`, titre de `lcPageHeader`) : vitesse constante, jamais de retour instantané. Trois modes : `once` (aller puis retour sans pause au bout), `back-and-forth` (pause au bout ; défaut du titre), `loop` (continu, un clic ou un toucher l'arrête et le relance ; défaut de `lcTruncate`). Réglage par le thème (`sys.text-scroll.*`, `page-header.title-scroll-*`, `truncate.*` : mode, vitesse en px/s, pause ; défauts 40 px/s et 1,5 s) ou par l'élément (`[lcTruncate]="{ mode: 'once' }"`). Déclencheur de `lcTruncate` (`truncate.trigger`, ou `{ trigger }`) : `hover` (survol et focus) `visible` (défile tant que le texte est visible à l'écran, sans pointeur) ou `auto` (défaut : survol et focus de la zone avec un pointeur fin, sinon un seul passage à l'apparition sur téléphone). Mouvement réduit : rien ne bouge.
- **Don't** animer `lc-badge [status]`, `lc-tooltip` ou le survol d'une ligne : ils changent d'un coup, exprès, pour ne pas distraire d'une information importante. La sélection d'une date, elle, apparaît en fondu (`--lc-calendar-duration`), sans mouvement (choix de l'utilisateur du 2026-12-20, le code le fait déjà : `ui-angular.css:792,879,1020`).
- **Exception** : le point « live » (`.lc-pulse`) boucle sans fin : il est décoratif, jamais seul porteur d'information, et le mouvement réduit l'arrête (WCAG 2.2.2).

## Actions et icônes

Source unique du vocabulaire d'actions. Icônes du registre `packages/angular/src/lib/icon/default-icons.ts` (`<lc-icon name="…" />`) ; une icône absente du registre s'ajoute au registre du kit (`tools/generate-icons.mjs`), jamais dans une application.

### Tableau de référence

« Icône seule » = `iconOnly` + `aria-label` ; « Icône + texte » = icône puis libellé visible. `<objet>` = nom de l'objet tel qu'affiché (ex. « Prêt 2 : Principal ») ; le nom accessible le répète.

| Action | Icône | Style de bouton | Libellé visible · nom accessible | Confirmation | Forme et lieu |
|---|---|---|---|---|---|
| Retirer une ligne de saisie (**faible impact**, réversible) | `trash-2` (icône de l'item) | item « Retirer » du menu ⋮ (`flat` `neutral` `small`, `iconOnly`) | « Retirer le/la <objet> » | **Non** : immédiat, toast « <Objet> retiré » avec « Annuler » 5 s, focus sur la ligne voisine (n° 68, 71 ; D735 q14) | Menu ⋮ sur la ligne quand il y a plusieurs actions (n° 71). **Une seule action « Retirer » sur une ligne** (D738 q19) : icône `trash-2` seule, visible au survol de la ligne et au focus clavier sur ordinateur ; petit bouton `trash-2` avec le mot sur téléphone ; info-bulle et nom accessible disent l'action et l'objet ; même icône que « Supprimer », le mot les distingue |
| Supprimer, réinitialiser (**fort impact**, détruit) | `trash-2` (réinitialiser : voir « Rétablir ») | item `destructive` du menu ⋮ ; confirmation en `solid` `error` (D738 q16) | « Supprimer le/la <objet> » (confirmation : titre « Supprimer <objet> », verbes en miroir) | **Oui**, `lc-dialog` (`confirm`, `destructive`). [proposé] bouton visible, rien à lire ni à saisir : appui maintenu, sans fenêtre. | Dernier item du menu ⋮, après un séparateur ; même place que « Retirer » ; en tête d'une page de détail aussi : dernier du menu « Plus », en rouge (D738 q18) |
| Retirer (d'une sélection, d'un filtre, d'une liste sans détruire la source) | `x` | `flat` `neutral` `small` | « Retirer <objet> » | Non (réversible : on peut le ré-ajouter) | Icône seule, dans la puce ou la ligne concernée |
| Ajouter | `plus` | action de page : `solid` `primary` (en bas, pleine largeur, sur téléphone) ; sous une liste de saisie : `outline` `neutral` ; liste vide : `solid` `primary` ; jamais deux boutons pleins pour la même chose (D736 q8) | « Ajouter un/une <objet> » | Non | Icône + texte ; dans `lcEmptyActions` si la liste est vide. Menu de choix : `chevron-down` après le texte |
| Modifier | `pencil` | `flat` `neutral` `small` | « Modifier <objet> » | Non | Ligne de tableau : icône seule avec info-bulle ; tête de page, grand écran et téléphone : icône avec le mot dessous, sans cadre (D737 E ; manque au kit) |
| Dupliquer | `copy` | `flat` `neutral` `small` | « Dupliquer <objet> » | Non | Icône seule en ligne ; `lcMenuItem icon="copy"` « Dupliquer » si la ligne a ≥ 2 actions non destructives |
| Annuler (abandonner une saisie ou un dialogue) | aucune | `outline` `neutral` | « Annuler » | Non | Texte seul, à gauche de l'action principale, pied de dialogue de saisie ou de formulaire ; une confirmation prend des verbes en miroir (D735 q14) |
| Fermer | `x` | `flat` `neutral` `small` | « Fermer » (`LC_LABELS.close`) | Non | Icône seule en haut à droite (dialogue, alerte, toast : déjà fournie par le kit). Seul bouton d'un pied de dialogue : texte « Fermer » en `solid` |
| Enregistrer | `save` | `solid` `primary` ; « Enregistrer sous » : `outline` | « Enregistrer » · « Enregistrer sous » | Non | Icône + texte, action principale d'un formulaire ou d'une barre d'actions |
| Exporter | `download` | `outline` `neutral` | « Exporter en <format> » (ex. « Exporter en CSV ») | Non | Icône + texte, en-tête du tableau ou de la section exportée (barre d'actions) |
| Importer | `upload` | `outline` `neutral` | « Importer » (« Importer un fichier ») | **Oui si** l'import remplace la saisie en cours (bouton « Remplacer ») | Icône + texte, barre d'actions |
| Copier | `copy` → `check` pendant 2 s | `flat` `neutral` `small` | « Copier <objet> » · retour « Copié » (statut lu) | Non | Icône seule contre la valeur (SHA) ; icône + texte dans une barre (« Copier le journal ») |
| Réessayer | `rotate-ccw` | `outline` `neutral` | « Réessayer » | Non | Icône + texte, dans `lc-error-state` (sortie `retry`), jamais un bouton isolé |
| Rétablir (valeurs par défaut, exemple) | `rotate-ccw` | `flat` `neutral` | « Rétablir <ce qui> » (ex. « Rétablir l'exemple ») | **Oui** (fort impact : efface plusieurs réglages), bouton « Rétablir » | Icône + texte, en-tête de page ou de section |
| Ouvrir le détail (panneau, dialogue, tiroir) | aucune | `flat` `primary` ; seulement sans titre cliquable : le titre de la ligne est le lien (D736 q9) | « Voir le détail » · « Voir le détail de <objet> » | Non | Texte seul, en fin de ligne |
| Aller vers (autre écran) | `arrow-right` après le texte | `<a lcButton>` : `solid` si CTA de la carte, sinon `flat` `primary` | « Ouvrir <objet> », « Voir <destination> » | Non | Icône + texte, fin de carte ou de ligne |
| Lien externe | `external-link` après le texte | `<a lcButton>` `flat` `neutral`, `target="_blank"` | « <Destination> » (le kit ajoute `rel`) | Non | Icône + texte, en-tête de carte |
| Retour (page) · Étape précédente · Précédent · Suivant | `chevron-left` seul · `chevron-left` avant · `chevron-left` avant · `chevron-right` après | `flat` `neutral` `iconOnly` (retour de page) ; `outline` `neutral` (étape précédente) ; `flat` `neutral` (précédent, suivant) | « Retour à <parent> » (nom accessible) · « Retour » · « <Objet> précédent » · « <Objet> suivant » | Non | Retour de page : chevron seul à gauche du titre, sans mot (D736 q17) ; étape précédente : à gauche du pied de formulaire ; précédent et suivant en en-tête de page |
| Déplier / replier (carte, section, panneau) | `chevron-right` replié, qui tourne d'un quart de tour vers le bas déplié (n° 42, 98) | l'en-tête entier est le bouton (`aria-expanded`, `aria-controls`) | titre de la section | Non | Flèche à droite du titre d'une section encadrée (D736 q10) : manque au kit sous cette forme (fiche K-08) |
| Déplier / replier (ligne, groupe, arbre, volet) | `chevron-right` replié, quart de tour vers le bas déplié (n° 42) | idem | « Déplier le groupe <nom> » / « Replier le groupe <nom> » | Non | Icône à gauche (lignes de groupe de `lc-table`, `lc-tree-table`, `lc-nav-group`, `lc-disclosure`) |
| Autres actions (menu) | `ellipsis-vertical` | `flat` `neutral` `small`, `lcMenuTriggerFor` | « Autres actions pour <objet> » | Non | Icône seule en ligne de tableau ; en tête de page, le mot « Plus » dessous (D737 E). **Une seule action : on affiche l'action ; plusieurs : on affiche seulement ce menu, jamais le menu et une action côte à côte** (décision de l'utilisateur du 2026-12-03). Le menu contient alors toutes les actions (items avec icône), Supprimer en dernier, en item `destructive` ; en tête d'une page de détail, « Supprimer » est aussi le dernier du menu « Plus », en rouge (D738 q18, qui revient sur D737 E pour cette place) : voir K-10 |
| Lancer | `play` | `solid` `primary` | « Lancer <objet> » (« Lancer les tests ») | Non | Icône + texte, en-tête de page ou barre d'actions |
| Arrêter | `square` | `outline` `neutral` ; confirmation en `solid` `error` (proposé, à confirmer) | « Arrêter <objet> » | **Oui** si l'arrêt perd du travail en cours (bouton « Arrêter ») | Icône + texte, **à la place de** « Lancer » pendant l'exécution (même position) |
| Rafraîchir | `refresh-cw` | `outline` `neutral` | « Actualiser » · « Actualiser <les données> » | Non | Icône + texte ; icône seule + `lcTooltip` sous 768 px |
| Aide | `info` en attendant `circle-help` (**à ajouter au registre** ; bascule dès qu'il est livré) | `flat` `neutral` `small` | « Aide : <sujet> » | Non | Icône seule à côté du libellé du champ ou du titre ; ouvre une info-bulle (courte) ou un dialogue (longue) |
| Continuer (étape suivante d'un parcours) | `chevron-right` après | `solid` `primary` (la seule par écran) | « Continuer » | Non | Icône + texte, pied du parcours, à droite de « Retour » |
| Aller à une section (même page) | `arrow-down` après | carte-lien ou `outline` `neutral` | « Aller à <section> » (ex. « Aller au rapport détaillé ») | Non | Icône + texte ; défile puis place le focus sur le titre de la section |
| Gérer <objets> (ouvre la liste de ses objets enregistrés) | `settings` avant | `flat` `neutral` | « Gérer <objets> » (ex. « Gérer mes modèles ») | Non (la suppression, dans le dialogue, suit « Supprimer ») | Icône + texte, sous la liste concernée |
| Essayer (calculer avec une autre valeur, sans rien changer d'autre) | `calculator` avant | `outline` `neutral` | « Essayer <valeur> » (ex. « Essayer avec 20 ans ») | Non | Icône + texte, dans le message qui propose la valeur. `calculator` car l'action recalcule ; `play` reste réservé à « Lancer » |
| Revenir à <valeur> (annuler un essai ou un import, une seule valeur) | `rotate-ccw` avant | `flat` `neutral` | « Revenir à <valeur> » (ex. « Revenir à 25 ans ») | Non (réversible, une seule valeur) | Icône + texte, à côté de la valeur. Même icône que « Rétablir » mais sans confirmation : « Rétablir » touche plusieurs réglages |

Libellés : verbe à l'infinitif, pas de point, **un seul verbe par action** (« Réessayer », jamais « Relancer » pour la même chose ; « Supprimer », jamais « Effacer » ou « Retirer » pour une donnée détruite ; « Retirer » ôte de la liste sans détruire ; « Détruire » ne sert que pour un document : D735 q14). Les libellés internes des composants viennent de `LC_LABELS` ; une application ne les réécrit pas.

### Confirmation selon l'impact

**Critère : une action destructive demande une confirmation si elle est irréversible ou si elle touche autre chose que le formulaire en cours ; sinon elle s'exécute immédiatement, sans fenêtre.**

Faible impact, **immédiat** (une ligne de saisie du formulaire en cours, que la personne peut recréer en quelques secondes) :
- supprimer un placement dans la liste des placements ;
- supprimer un prêt dans la liste des prêts d'un scénario en cours de saisie ;
- retirer une puce ou un filtre (déjà « Retirer », sans destruction).

Fort impact, **confirmé par `lc-dialog`** (irréversible, ou qui touche autre chose que le formulaire en cours : un autre enregistrement, plusieurs réglages, un historique) :
- retirer un dépôt suivi (qa-platform) ;
- supprimer un scénario enregistré, un modèle de placement enregistré, un historique d'exécutions ;
- réinitialiser plusieurs réglages (« Rétablir l'exemple », revenir en Simple alors que des réglages avancés ont été modifiés) ;
- importer en remplaçant la saisie, arrêter une tâche qui perd du travail.

[proposé] Quand l'action est un bouton visible et qu'il n'y a rien à lire ni à saisir avant, l'appui maintenu remplace la fenêtre de confirmation d'une suppression. La fenêtre reste pour un élément de menu, une conséquence à lire ou une saisie (un motif). Une action qu'on peut défaire reste immédiate, avec « Annuler » (n° 68).

En cas de doute, confirmer. Une action qu'on peut défaire s'exécute tout de suite, avec un toast « Annuler » de 5 s (n° 68, D735 q14) ; sinon une fenêtre à deux verbes en miroir, focus sur le bouton qui garde. Une action à faible impact reste annoncée (règle 7) et jamais en `error`.

### Règles de placement des actions destructives

1. **Fort impact : jamais seule sans confirmation.** Supprimer un enregistrement, rétablir plusieurs réglages, importer en remplaçant, arrêter une tâche qui perd du travail passent par `LcDialogService.confirm({ destructive: true })`, [proposé] ou par l'appui maintenu, dans le cas ci-dessus. Faible impact : aucune fenêtre (voir ci-dessus).
2. **Jamais l'action principale.** Le déclencheur est `flat` ou `outline` en `neutral`, jamais `solid`, jamais `error`. Le rouge n'apparaît que sur le bouton de confirmation (D738 q16) et sur l'élément `destructive` d'un menu (voir « La règle du rouge »).
3. **Dernière position, séparée.** Dans une ligne ou un en-tête de carte : une action seule s'affiche seule ; plusieurs, le menu ⋮ seulement, « Supprimer » en dernier (en tête d'une page de détail, « Supprimer » est le dernier du menu « Plus » : D738 q18, voir K-10). Dans un pied de dialogue : le bouton qui garde (« Annuler » pour une saisie) à gauche, confirmation à droite. Dans un menu : `lcMenuItem destructive` en dernier, après un `lc-divider`.
4. **Focus initial sur l'option sûre.** Le dialogue de confirmation s'ouvre avec le focus sur le bouton qui garde (« Annuler » quand les verbes ne sont pas en miroir ; à coder : décision n° 80 du 2026-12-20) (ordre des boutons, croix masquée) ; un dialogue personnalisé reproduit cet ordre. Échap annule.
5. **Message qui dit quoi.** Titre « Supprimer <objet> » ; texte « Supprimer « <nom> » ? Cette action est définitive. » (ou ce qui est récupérable, ou ce qui est perdu : « Revenir au mode simple remet 3 réglages avancés à leur valeur de départ. ») ; bouton = le verbe de l'action, jamais « OK », « Oui » ni « Confirmer ».
6. **Désactivé = expliqué.** Un Supprimer désactivé (ex. dernier élément) garde un `aria-describedby` vers une note visible (« Il faut au moins un placement »).
7. **Après coup.** Annonce vocale ou toast « <Objet> supprimé », focus sur la ligne voisine ou le titre de la liste (suppression immédiate comprise : c'est le seul retour de l'action).

### Noms accessibles

- Bouton icône seule : `aria-label` = verbe + objet + nom, identique au titre visible de la ligne (« Supprimer le placement 1 : Livret A »). Un mot générique (« Supprimer ») ne suffit pas quand plusieurs lignes coexistent.
- Bouton à texte visible : le nom accessible **contient** le texte visible (« Voir » → « Voir le détail de l'échec de test_x »).
- Icône décorative à côté d'un texte : `lc-icon` sans `label` (déjà `aria-hidden`).
- Bouton à bascule : `[pressed]` (`true` ou `false`) pose `aria-pressed` et, si `true`, l'anneau et le fond teinté ; le nom accessible **ne change pas** avec l'état (« Notifications », pas « Notifications activées »). Si l'icône change aussi (cloche, cloche barrée), elle reste décorative.
- Info-bulle : `lcTooltipPosition` donne la position souhaitée ; près d'un bord de la fenêtre, l'info-bulle se replie sur la première position qui tient (opposé, puis côtés). Elle ne porte jamais d'information indispensable.

## Décisions du 2026-12-20, à appliquer au code

Choix de l'utilisateur sur des rendus comparés au code du kit (règles tirées de vidéos de design d'interface, des règles d'Apple et des textes du kit et de l'application qui le consomme, projet Syndeo). Trace complète, avec la preuve de chaque rendu : dépôt syndeo, `../syndeo/docs/documentation/notes/regles-ui-designmotionhq-2026-12-19/choix-2026-12-20.md` (« n° » ci-dessous = numéro du choix). **Rien de cette section n'est encore dans le code, sauf la partie « Gardé tel quel »** : tant qu'une décision n'est pas codée, le code fait foi et un écran ne la suppose pas faite. Chaque décision passe par le workflow du kit (spec, puis code) ; un composant reste générique (durées, seuils et libellés sont des réglages). État du code relevé sur `main` b45db2d. Les renvois à `theme-default.css`, `theme-dark.css` et `lc-tokens.css` visent les feuilles générées par `packages/tokens` (absentes du dépôt) : leurs sources sont dans `packages/tokens/src` (`packages/tokens/src/sys/*.tokens.json`, `packages/tokens/src/components/*.tokens.json`).

Les règles d'écran qui ne dépendent pas d'un composant (composition, textes, ordre des actions) sont dans le skill commun `common-ui-rules` (dépôt project-template). Le reste de cette section dit seulement ce que les composants et les thèmes du kit doivent faire.

**À vérifier dans le code avant de coder** (choix de l'utilisateur, qui touchent l'identité du kit et toutes les applications : il reste à vérifier leur effet sur chaque application, pas à les rediscuter, D734) : n° 22 (gris teintés de l'accent au lieu des neutres chauds), n° 4 (ombres teintées), n° 19 (échelle ; le titre de carte à 24 px est tranché : D735 q13), n° 12 et 14 (marges de 48 px).

### Thèmes (`default`, `dark`)
- **n° 2 Cartes à plat.** `lc-card` : cadre fin, pas d'ombre au repos ; l'ombre reste aux couches (menus, dialogues). Aujourd'hui : `elevation` 1 par défaut (`card.component.ts:48`), filet intérieur et ombre (`card.component.css:15-17`) ; `elevation` 0 sait déjà le faire.
- **n° 4 Couleur des ombres.** Teinte du fond de page, environ 8 %. Aujourd'hui : noir neutre `rgba(11,11,11,…)` (`theme-default.css:17-20`).
- **n° 8 Filets en sombre.** Tous les traits en blanc à 8 %. Aujourd'hui : cartes en blanc 8 %, tableaux en gris plein `--lc-sys-color-border` = `#2c2c2a` en sombre (`theme-dark.css:10` et `:84`).
- **n° 20 Graisse en sombre.** Texte courant 400 en clair, 300 en sombre. Aujourd'hui : 400 dans les deux (`packages/tokens/src/sys/dark.tokens.json`:232-247). La pile système n'a pas toujours de 300 : le thème qui veut ce rendu charge une police qui l'a.
- **n° 21 Gris voisins.** Carte de la couleur du fond, un seul gris de texte secondaire (deux gris : identiques ou au moins 15 points de clarté d'écart). Aujourd'hui : fond et carte à 2 points, deux gris de texte à 10 points (`theme-default.css:77-84`). D737 C : le gris unique est `on-surface-subtle`, `on-surface-muted` est retiré.
- **n° 22 Gris teintés de l'accent** (environ 4 % de sa teinte) au lieu de gris chauds. Aujourd'hui : neutres de teinte 45 à 60° (`lc-tokens.css:6-21`).
- **n° 24 Contraste renforcé.** Clair et sombre ont chacun une variante à contraste renforcé (`prefers-contrast: more`). Aujourd'hui : aucune ; `more` ne fait que retirer le flou et la transparence.
- **n° 86 Rayon des cartes : 12 px** (`lg`), comme le dit « Shapes ». Aujourd'hui : 16 px (`card.component.css:6` lit `radius-xl` ; `card.tokens.json:3-5`).
- **n° 95 Libellé de la barre d'onglets : 12 px au moins**, le plancher du kit. Aujourd'hui : 11 px (`--lc-tabbar-label-size`, source `packages/tokens/src/components/motion.tokens.json`:54).

### Texte
- **n° 19 Échelle unique de rapport 1,25** au-dessus de 16 px (20, 25, 31, 39). Aujourd'hui : sept tailles, rapports de 1,11 à 1,25 (`lc-tokens.css:105-111`).
- **n° 17 et 18 Titres de carte et de barre de page à 24 px** sur un texte de 16 (rôle Title). Aujourd'hui : 18 px (`card-header.component.css:15-20`, `ui-angular.css:378-387`). Le cran voisin de l'échelle est 25, mais le titre de carte reste à 24 px (D735 q13).

### Mise en page
- **n° 12 Marges de page : 48 px tout autour** sur grand écran (`lc-page`, coque). Aujourd'hui : 24 px en haut et en bas, 16 sur les côtés (`page.component.css:6-8`). Largeur maximale du contenu : 1 280 px pour une page, 40 rem pour un formulaire seul (D736 q3).
- **n° 13 Titre de section : 32 px au-dessus, 16 en dessous** (`space-section`, `space-default`) ; le kit n'a pas encore de titre de section.
- **n° 14 Entre deux cartes : 48 px** sur grand écran (au moins deux fois l'espace intérieur), 24 dans la carte. Aujourd'hui : chaque écran pose 16 px.
- **n° 15 Marge intérieure d'une carte : 24 px partout** (le défaut actuel, `card.component.ts:49` ; ne pas le réduire à 16 sur les cartes de saisie).
- **n° 16 Formulaire : libellé à 8 px de son champ, 24 px entre deux champs.** Aujourd'hui : 4 px (`form-field.component.css:4`), 16 entre champs dans les écrans.
- **n° 63 Entre 768 et 1023 px : barre d'icônes du menu toujours visible**, pas de tiroir. Aujourd'hui : tiroir derrière ☰ sous 1024 px (`app-shell.component.ts:151-152`) ; la forme réduite (4,5 rem) existe déjà au-dessus de 1024.

### Contrôles et saisie
- **n° 9 Trait des icônes selon la graisse du texte voisin** (1,5 / 1,75 / 2). Aujourd'hui : `stroke-width="2"` partout (`default-icons.ts`).
- **n° 26 Info-bulle après 300 ms.** Aujourd'hui : 500 ms (`tooltip.directive.ts:7`).
- **n° 28 Pastilles de filtre sur téléphone : une seule rangée qui défile, bord estompé.** Aujourd'hui : elles passent à la ligne (`data-table.component.css:55-63`).
- **n° 31 Champ désactivé : fond gris et curseur interdit, sans opacité.** Aujourd'hui : opacité 0,38 (`ui-angular.css:55-58`, `field-frame.css:40-43`).
- **n° 32 Champ rempli par le navigateur : état dessiné, assorti au thème** (`:autofill`). Aujourd'hui : rien, la couleur du navigateur.
- **n° 33 Vérifier un champ à sa sortie, puis à chaque frappe.** Aujourd'hui : les erreurs passées par `[errors]` s'affichent toujours (`form-field.component.ts:83-92`).
- **n° 34 Place réservée sous un champ pour son erreur** : le bouton suivant ne bouge pas. Aujourd'hui : `.lc-form-field__messages:empty { display: none }` (`form-field.component.css:46-48`).
- **n° 35 Bouton d'envoi d'un message éteint tant qu'il n'y a rien à envoyer** (un message, pas une étape : « Continuer » reste actif, voir `common-ui-rules`). Aujourd'hui : toujours actif, erreur au clic (`message-composer.component.ts:152-157`, `:508-519`).
- **n° 36 Échap dans une recherche avec liste : efface d'abord, puis ferme.** Aujourd'hui : ferme, puis efface (`combobox.component.ts:499-508`).
- **n° 73 Zone de dépôt pendant le survol** : fond `primary-container`, bord `primary`, « Relâcher pour joindre ». Ni nom ni taille : le navigateur ne les donne qu'au dépôt. Dès 768 px, la zone est le bouton de choix lui-même. **Codé** (`lc-file-upload`, `docs/specs/2026-12-zone-de-fichier-cliquable.md`).
- **n° 99 Cibles de 44 px partout**, croix des alertes et des toasts et jours du calendrier compris. Aujourd'hui : croix à 36 px (`alert.component.css:66-67`, `toast-outlet.component.css:73,92`), jour à 40 px (`--lc-calendar-cell-size`).
- **n° 96 Ctrl K (⌘ K) ouvre la recherche et la palette de commandes.** Aujourd'hui : ni palette ni raccourci dans le kit.
- **n° 69 Appui maintenu** : composant générique (durée, icône, libellé réglables), anneau qui se remplit, relâcher avant annule ; 300 ms pour retirer un élément qu'on retire souvent. Composant : `[lcLongPress]`. L'appui maintenu remplace la fenêtre de confirmation d'une suppression (D1186), pour un bouton visible, quand il n'y a rien à lire ni à saisir avant [proposé] ; [proposé] 1000 ms par défaut dans ce cas. Aspect d'une suppression (choix de l'utilisateur du 2026-12-27, sur rendus A et B) : bouton neutre au repos, icône `trash-2` devant le mot, anneau rouge (`--lc-long-press-color` à `error`) pendant l'appui ; le rouge plein est réservé à une opération dangereuse.
- **n° 78 Glisser une ligne sur téléphone révèle ses boutons** (glissement long : seuil d'action). Aujourd'hui : absent.

### Navigation, listes et tableaux
- **n° 82 Compteur d'une entrée de menu (`lcNavItem`) en texte discret**, sans pastille ; menu replié : un point. Le rouge seulement pour ce qui demande une décision, un point pour « ça a changé » (règle n° 47 de `common-ui-rules` ; lecture combinée des n° 47 et 82 : retenue, D738 q30 ; point du menu replié rouge (`error`) si l'application dit que l'entrée a quelque chose « à décider », sinon `primary`, D739). Aujourd'hui : pastille grise, rien quand replié (`nav-item.component.css:62-79`).
- **n° 42 et 98 Une seule flèche qui tourne d'un quart de tour** : `chevron-right` replié, vers le bas déplié, pour l'arbre, les groupes de tableau, le volet et la carte repliable ; jamais d'icône remplacée. **Codé** pour l'arbre, les groupes de tableau, les étapes et `nav-group` (2026-12-31) ; la flèche de tri fait un demi-tour, montante puis descendante. Reste : demi-tour (`disclosure.component.css:64-71`) et carte repliable. Le tableau « Actions et icônes » est déjà corrigé. La section pliable encadrée (`lc-disclosure`) met la flèche à droite du titre (n° 98, D736 q10) : manque au kit.
- **n° 5 Tableau : pas de trait sous la dernière ligne** (le cadre suffit). Aujourd'hui : `table.component.css:59` ; `lc-data-table` le fait déjà.
- **n° 6 Liste de définitions : pas de trait après la dernière ligne.** **Codé** (`lc-description-list`).
- **n° 52 remplacé par D736 q4 : une seule hauteur de ligne de tableau, 48 px** (deux lignes de texte : plus haute ; en cartes sur téléphone, la hauteur ne s'applique pas). Aujourd'hui : deux densités, seule la marge change (`table.component.ts:242`) ; `lc-data-table` n'en a pas.
- **n° 53 Flèche de tri seulement sur la colonne triée.** Toutes les colonnes présentes se trient par défaut ; l'application règle celles qui restent triables (D735 q23). Aujourd'hui : double flèche estompée sur chaque colonne triable (`table-shared.ts:17-19`), et colonne triable seulement si `sortable` (`table-model.ts:16`).
- **n° 50 État dans une liste : petit point coloré et mot**, sans fond ; `lc-badge` (toute ronde, D736 q5) est réservé à l'échu et au retard (n° 88) ; « Expire bientôt » est un texte avec icône (D735 q6). Aujourd'hui : pas de point d'état dans le kit, seulement la pastille.
- **La feuille du téléphone est la grande feuille d'iOS** (**codé** le 2027-01-01, `lc-sheet`, et donc les dialogues et tiroirs présentés en feuille) : coins du haut arrondis (`--lc-sheet-top-radius`, jamais mis à zéro par une application) ; aucun trait en haut ni sur les côtés, seulement l'ombre et le voile (un bord seulement en contraste renforcé et couleurs forcées) ; hauteur du contenu (`fullHeight` : la plus grande), jamais plus que `--lc-sheet-max-height` ni que l'écran moins la zone sûre du haut et `--lc-sheet-top-gap` ; clavier à l'écran : la feuille passe au-dessus par un déplacement ; une seule marge sous le pied ou le corps pour la barre d'accueil ; zones sûres latérales comptées.
- **n° 65 Une feuille ouverte depuis une feuille remplace son contenu**, avec une flèche de retour ; jamais deux feuilles ou deux dialogues empilés. Aujourd'hui : empilées (`dialog.service.ts:44-49`).
- **n° 80 Confirmation : le focus clavier démarre sur « Annuler »** (l'option qui ne détruit rien), (ou le bouton qui garde, quand les boutons sont en miroir : « Garder la clé »), comme le disent « Dialogues et menus » et la règle de placement. Aujourd'hui : sur la fenêtre (`dialog.service.ts:107-109` ; pas de `lcDialogInitialFocus` dans `confirm-dialog.component.ts:15-16`).

### Messages et retours
- **n° 51 Durée d'un toast selon le texte** : 4 s plus 1 s par 10 mots, 7 s pour un avertissement, l'erreur reste. Codé (`toast.service.ts`, `defaultDurationMs`), 0,1 s par mot ; [proposé] avec une action : 5 s au moins, et le toast ne part pas tant que la personne est au clavier.
- **n° 66 Toasts en pile, le plus récent devant**, trois au plus. Aujourd'hui : colonne, le plus récent en bas (`toast-outlet.component.css:8-10`).
- **n° 60 Fil de messages** : un groupe par expéditeur tant que moins de 2 min séparent ses messages, 4 px entre bulles ; 16 px entre groupes (D738 q39 ; le n° 60 dit 2 min et 4 px). Aujourd'hui : 5 min (`message-thread-grouping.ts:6`), 8 px entre bulles.
- **n° 61 Présence en ligne : un anneau vert autour de l'avatar**, doublé d'un libellé accessible ; tailles 24, 32 et 40 px. Aujourd'hui : rien ; avatars de 32, 40 et 48 px.

### Mouvement
- **n° 40 Menu latéral (tiroir) : 280 ms à l'ouverture, 200 ms à la fermeture**, et le même réglage (`drawer.enter-duration`, `drawer.exit-duration`) pour le volet de page et le panneau latéral (choix de l'utilisateur du 2026-12-31, page d'essai). **Codé le 2026-12-31** ; le voile du menu apparaît et part en fondu. La feuille du téléphone (`sheet.*`) et la carte (`slide.*`) gardent leurs durées.
- **n° 41 Secousse d'un champ en erreur : 650 ms qui s'amortit.** Aujourd'hui : 250 ms sèche, ±4 px (`motion.css:480-495`).
- **n° 43 Mouvement réduit : fondu de 200 ms, sans glissement**, au lieu de tout couper. **Codé le 2026-12-31** : `lcAnimate` ne garde que l'opacité ; `base.css` coupe le reste (0,01 ms), les entrées et sorties du kit remettent leur fondu. Restent d'un coup, pour ne pas retarder ce qui suit : une ligne de tableau retirée ou repliée, une section qui se ferme, les messages d'un fil, le contenu d'un onglet (n° 38), un repère ou une ligne qui glisse. Le point « live » s'arrête toujours.
- **n° 44 Squelette : un reflet le traverse**, au lieu de pulser. Aujourd'hui : pulsation de 1,5 s (`skeleton.component.css:10-14`).
- **n° 45 Rien avant 300 ms, puis le squelette.** Aujourd'hui : squelette tout de suite (`packages/angular/src/lib/core/data-state.ts`:8-12).

**La règle de la réponse à l'appui** [proposé]. Tout ce qui se touche répond aussitôt, à sa forme : 100 ms à l'appui, 250 ms au relâchement, en opacité ; jamais le rectangle du navigateur. Une carte s'enfonce, une ligne dans une carte se teinte sans se creuser, désactivé ne répond pas ; en couleurs forcées et en contraste renforcé, un trait. Sur la carte ou la ligne d'une application : `[lcPress]`.

Glisser ou s'enfoncer [proposé] :

| Où | Geste | Mouvement |
|---|---|---|
| Menu latéral, barre d'onglets du bas | Naviguer | La pastille glisse |
| Onglets d'une page | Naviguer | Le trait glisse |
| Choix segmenté | Choisir une vue | La pastille glisse |
| Sommaire de réglages, cartes à choix | Choisir | Touche qui reste enfoncée |
| Bouton qui déplie une liste ou bascule un mode | Activer | Touche qui reste enfoncée |
| Filtre d'une colonne | Activer | Touche qui reste enfoncée tant que le filtre est là |
| Bouton « Filtres », pastille de filtre | Ouvrir ou retirer | Simple appui, sans rester enfoncé |
| Carte, tuile ou ligne qui ouvre une page | Ouvrir | Simple appui, elle remonte |

**La règle de la place qui s'ouvre** [proposé]. Ce qui apparaît et pousse la page ouvre sa place, la suite glisse : 150 ms pour un champ, une ligne ou un message, 250 ms pour une liste dépliée, 100 ms pour se refermer. Le contenu ne fond pas : il est lisible dès que sa place est là. Une seule façon de le faire : `[lcUnfold]`, déjà dans les erreurs de `lc-form-field` et les alertes `live`.

**La règle de la fluidité** (essai sur un vrai iPhone, 2027-01-01). Pendant un mouvement, seulement `transform` et `opacity` sur des calques déjà peints : ni mise en page, ni peinture à chaque image, ni ombre ni flou animés. Seule exception : une place qui s'ouvre, courte et rare.

À laisser immédiat [proposé] :

| Quoi | Pourquoi |
|---|---|
| Cocher une case, trier une colonne | Geste fréquent, réponse instantanée |
| Le contenu sous un onglet ou un choix segmenté | La pastille ou le trait glisse déjà |
| Une valeur qui change, la coche d'un menu | Le menu se ferme dessus |
| Les compteurs | Des chiffres qui défilent attirent l'œil pour rien |
| L'œil du mot de passe | Une icône remplace l'autre |
| Le survol à la souris, le contour d'un champ | Trop fréquents |
| La barre d'onglets du bas sous le doigt | La pastille qui glisse est la réponse, sans creux |

### Gardé tel quel (le code a été préféré à la règle)
n° 11 carte à lien qui monte de 4 px (450 ms) ; n° 25 interrupteur dont le bouton rebondit ; n° 27 ouverture d'un menu (fondu et saut à rebond) ; n° 38 onglets (le trait glisse, le contenu change d'un coup) ; n° 39 dialogue (500 ms à l'ouverture avec rebond, 200 ms à la fermeture) ; n° 55 texte long coupé qui défile. Textes corrigés le même jour pour suivre le code : marge de carte 24 px (n° 87), « Supprimer » en rouge dans un menu (n° 97), anneau de focus collé aux champs (n° 100), sélection d'une date en fondu (n° 101).

## Fiches d'éléments

Une fiche par élément, une seule façon par rôle, avec le tableau « Selon l'endroit » et les règles qu'elle porte. Elles sont dans `docs/fiches/` ; l'index ci-dessous est ce que lit l'outil Impeccable. Les règles d'écran qui ne dépendent pas d'un seul composant (mise en page, actions selon l'endroit, vocabulaire et confirmation, quel message pour quoi, formulaires, couleur d'état, listes, navigation) sont dans le skill commun `common-ui-rules`, dossier `.claude/skills/common-ui-rules/references/fiches/` (fiches C-01 à C-08). Une fiche ne change que par un choix de l'utilisateur sur rendus A et B (D734). Les règles du kit qui ne vont dans aucune fiche : `docs/fiches/regles-hors-fiche.md` ; contrôle : `python3 docs/fiches/couverture.py`.

- [Bouton](docs/fiches/K-01-bouton.md) : une action = un style : principale pleine, secondaire en contour gris, ligne plate grise, icône seule avec nom accessible.
- [État : point, pastille, icône et mot](docs/fiches/K-02-etat.md) : quatre teintes sans vert, point et mot ; pastille ronde seulement pour l'échu et le retard.
- [Champ](docs/fiches/K-03-champ.md) : libellé au-dessus, espace entre champs, erreur sous le champ, focus sur la première erreur.
- [Dialogue et feuille](docs/fiches/K-04-dialogue-et-feuille.md) : verbes en miroir pour confirmer, focus sur le bouton qui garde, jamais deux empilés.
- [Toast et bandeau](docs/fiches/K-05-toast-et-bandeau.md) : réussite en toast gris (durée : K-05), « Annuler » par action, info et erreur en bandeau.
- [Tableau et liste](docs/fiches/K-06-tableau-et-liste.md) : hauteur de ligne, toutes colonnes triables par défaut, cartes sur téléphone (seuil : K-18).
- [Carte de contenu](docs/fiches/K-07-carte-de-contenu.md) : cadre fin, sans ombre, couleur du fond, rayon du thème, marge intérieure, titre de section.
- [Section pliable](docs/fiches/K-08-section-pliable.md) : encadrée, flèche à droite qui tourne d'un quart de tour (manque au kit).
- [Onglets et contrôle segmenté](docs/fiches/K-09-onglets-et-controle-segmente.md) : onglet dans l'adresse, segmenté sur téléphone jusqu'à cinq.
- [Menu d'actions ⋮](docs/fiches/K-10-menu-d-actions.md) : une action seule, plusieurs : le menu seulement, « Supprimer » en dernier.
- [Carte de chiffre](docs/fiches/K-11-carte-de-chiffre.md) : neutre, chiffres tabulaires, au plus une carte pleine (généralisation de D582, à confirmer).
- [Tête de page](docs/fiches/K-12-tete-de-page.md) : retour en chevron seul, action principale en bas sur téléphone (manque au kit).
- [États de page](docs/fiches/K-13-etats-de-page.md) : vide avec une action, squelette après un délai, erreur avec « Réessayer ».
- [Lien](docs/fiches/K-14-lien.md) : titre de ligne = le lien, lien de phrase en `primary` souligné.
- [Icône](docs/fiches/K-15-icone.md) : taille selon l'endroit (en ligne, en bouton, en état vide), jamais seule sans nom.
- [Libellé et valeur](docs/fiches/K-16-libelle-et-valeur.md) : `lc-description-list`, en ligne sur grand écran, empilé sur téléphone.
- [Étiquette, marque et avatar](docs/fiches/K-17-etiquette-et-marque.md) : étiquette de catégorie grise, avatar photo puis initiales.
- [Coque d'application](docs/fiches/K-18-coque-d-application.md) : menu, en-tête, barre du bas ; barre d'icônes sur tablette.
- [Étapes d'un parcours](docs/fiches/K-19-etapes.md) : `lc-stepper` ; l'application tient l'étape, une seule forme de progression ; usage dans C-05.
- [Envoi de fichier](docs/fiches/K-20-envoi-de-fichier.md) : `lc-file-upload` ; progression honnête, « Réessayer » sur la ligne, un fichier par ligne.
- [Info-bulle](docs/fiches/K-21-info-bulle.md) : `lcTooltip` ; un indice d'une phrase, absent au toucher ; jeton de couleur à ajouter au thème.

## Règles d'interface détaillées (relevées le 2026-12-19, rangées le 2026-12-20)

Règles des vidéos de design d'interface qui portent sur un composant ou un jeton du kit et ne contredisent aucun choix écrit, relues une à une contre leur texte d'origine. Chaque ligne donne l'état du code du kit (`fait`, `en partie`, `à coder`, `sans objet` quand le composant n'existe pas encore et qu'aucun écran ne le demande) et sa preuve (chemins sous `packages/angular/` sauf mention). Chaque règle est portée par une fiche (`docs/fiches/`, section « Règles portées ») ou figure dans `docs/fiches/regles-hors-fiche.md`. Les règles d'écran communes sont dans le skill `common-ui-rules` (`.claude/skills/common-ui-rules/references/regles-detaillees.md`) ; la place des 468 règles est dans le dépôt syndeo, docs/documentation/notes/regles-ui-designmotionhq-2026-12-19/rangement-2026-12-20.md. « **À trancher** » : la règle contredit un texte ou le code du kit ; l'utilisateur choisit sur deux rendus avant tout changement. Les décisions écrites plus haut priment.

#### ESP — Espacement, proximité et grille

- **ESP-02** `lc-card` : Dans un conteneur, le contenu n'est jamais plus près du bord que de son voisin : marge intérieure de 24 px quand les écarts internes sont de 16 px au plus. Voir aussi : DESIGN.md kit, Layout (n° 15 et 87 : carte à 24 px) et « Décisions du 2026-12-20 », n° 14/15. *fait : layout/src/card/card.component.ts:49 (padding 24 px) contre écarts internes ≤ 16 px (grid.component.ts:32 gap '4' ; stack ;…*
- **ESP-03** `button[lcButton]` : Dans un bouton ou une pastille, la marge de côté vaut 1,5 à 2 fois la marge du haut (les lignes de texte portent déjà de l'air). *en partie : src/lib/button/button.component.css:22-23,31 + :222-231 ; hauteur 44 (theme-default.css:14), texte 16 px × 1,25 = 20 → vertical ≈ 12,…*
- **ESP-04** `lc-page` : Toutes les pages d'une même largeur d'écran commencent à la même marge : même marge de page en haut, sur les côtés et en bas, quelle que soit la page (liste ou fiche). Voir aussi : ../ui-kit/DESIGN.md, « Décisions du 2026-12-20 », n° 12 (marges de page 48 px). *en partie : layout/src/page/page.component.css:8 (padding 24 px haut/bas, 16 px côtés, identique à toute largeur) ; app-shell n'ajoute pas de marge…*
- **ESP-07** La marge suit la taille du texte : un libellé de 16 px a 8 à 16 px autour (la vidéo dit 8 à 12 px, ramené à l'échelle) ; un titre de 48 px a 32 px d'air au moins. *en partie : src/lib/button/button.component.css:221-232 : padding inline 8/16/24 et hauteur 36/44/52 suivent la taille du texte (14/16/18 px) ; en…*
- **ESP-10** `lc-description-list` : Sur une ligne large, un libellé et sa valeur restent à environ 600 px l'un de l'autre au plus : limiter la largeur de la liste de définitions ou serrer la valeur contre son libellé. *à coder*
- **ESP-11** `lc-dialog` : Le bouton d'un formulaire est à 16 ou 24 px sous le dernier champ, jamais rejeté dans un coin lointain. *en partie : overlay/src/dialog/dialog.component.css:47 (contenu padding-bottom 16 px) + :56 (actions padding-top 16 px) = 32 px entre la dernière…*
- **ESP-21** Tous les écarts et les bords tombent sur la grille de 4 px ; le pas courant est 8 (8, 16, 24, 32). Contrôle : superposer la grille, chaque bord tombe sur une ligne. Voir aussi : DESIGN.md kit, Layout (grille d'espacement 0/4/8/16/24/32/48/64 ; `npx lc-tokens spacing`). *fait : tokens/dist/css/lc-tokens.css:88-95 (--lc-ref-space-0…16 : 0, 4, 8, 16, 24, 32, 48, 64) ; tokens/dist/css/theme-default.css:103-111 et…*
- **ESP-25** `lc-grid` : À chaque point de rupture la grille se reconfigure (12, 6, 4, 1 colonnes) ; elle ne disparaît pas. Voir aussi : DESIGN.md kit, Layout (grille `lc-grid`, colonnes par point de rupture, vérifier à 360, 768 et 1 280 px (1 024 px : à confirmer)). *fait : layout/src/grid/grid.component.css:13-39 : requêtes de conteneur à 360/768/1024/1280 px, chaque propriété columns/span se reconfigure…*
- **ESP-26** `lc-grid` : La gouttière est un choix : 8 px serré et technique, 24 px équilibré, 32 ou 48 px aéré (la vidéo dit 40 px, ramené à l'échelle) ; 16 px par défaut. Voir aussi : DESIGN.md kit, Layout (« Gouttière 16 px ») ; n° 14 des décisions (48 px entre cartes). *fait : layout/src/grid/grid.component.ts:32 : gap = LcSpace (défaut '4' = 16 px, tout cran de l'échelle possible : 8, 24…) ; DESIGN.md kit…*
- **ESP-28** Deux choses différentes doivent l'être franchement : au moins 10 % d'écart entre deux crans voisins d'une échelle (espacements, rayons, tailles), sinon la différence a l'air d'une erreur. Voir aussi : DESIGN.md kit, Layout (échelle d'espacement) et Shapes (rayons). *fait : échelles du kit : espacements 4/8/16/24/32/48/64 (écart minimal 33 %) ; rayons 4/8/12/16/24 (lc-tokens.css:96-102) ; tailles de texte…*
- **ESP-29** Deux écarts d'un même écran sont égaux, ou l'un est le double de l'autre : jamais 12 à côté de 14. Exception écrite par le choix n° 16 : 8 px du libellé à son champ, 24 px entre deux champs. *en partie : rôles 8 / 16 / 32 (theme-default.css:199-201) : chaque rôle double le précédent ; l'échelle garde aussi 24 et 48 (rapport 1,5 avec 16 et 32)*
- **ESP-30** Trois ou quatre niveaux nets par propriété (petit, moyen, grand), rien entre deux : un rôle pour chaque usage plutôt qu'un cran de plus. Le kit y répond par trois rôles d'espacement (8, 16, 32) choisis avant les huit crans. *en partie : espacements : 3 rôles (tight/default/section) sur 8 crans ; rayons : 6 crans (sm, md, lg, xl, 2xl, full) plus une valeur hors échelle,…*

#### FRM — Formes : bordures, ombres, rayons, icônes et équilibre

- **FRM-03** Un filet qui doit rester : 6 à 8 % d'opacité (7,5 % en clair, 8 % en blanc en sombre). Voir aussi : DESIGN.md kit, « Décisions du 2026-12-20 », n° 8 (filets en sombre : blanc 8 %). *en partie : tokens/dist/css/theme-default.css:6 : --lc-sys-color-line = rgba(11,11,11,0.075) (7,5 %) ; theme-dark.css:10 : rgba(255,255,255,0.08) (8 %)*
- **FRM-04** `lc-description-list` : Un séparateur de ligne est en retrait, aligné sur le texte et non sur l'icône, quand la ligne porte une icône ou un avatar. *à coder*
- **FRM-09** Une seule source de lumière, d'en haut : décalage vertical positif, horizontal nul, pour toutes les ombres. Voir aussi : DESIGN.md kit, « Décisions du 2026-12-20 », n° 4 (couleur des ombres) ; Elevation & Depth. *fait : tokens/dist/css/theme-default.css:17-20 et theme-dark.css:21-24 : tous les décalages x = 0, y > 0 ; aucun composant n'écrit sa propre…*
- **FRM-10** L'élévation est une échelle de jetons d'au moins deux niveaux ; aucun composant n'a une ombre à lui. Seul le principe d'échelle de jetons est gardé : les cartes restent à plat (choix n° 2). Voir aussi : DESIGN.md kit, Elevation & Depth (Shadow Vocabulary : shadow-1, 3, 4). *en partie : échelle 4 crans : theme-default.css:17-20 (+ dark) ; tous les composants lisent var(--lc-sys-shadow-N) (grep box-shadow :…*
- **FRM-12** Un élément collé à un bord n'a pas de rayon de ce côté : feuille du bas, coins hauts arrondis, bas à zéro. Voir aussi : DESIGN.md kit, Shapes (règle des coins concentriques : un élément qui touche le bord de l'écran). *fait : overlay/src/sheet/sheet.component.css:22-24 (feuille du bas : coins hauts seulement, bas 0) ;…*
- **FRM-14** `lc-card` : Image bord à bord dans une carte arrondie : la carte la découpe (overflow caché) ; image en retrait : rayon de la carte moins la marge. Voir aussi : DESIGN.md kit, Shapes (règle des coins concentriques : rayon du contenant moins l'écart). *à coder*
- **FRM-21** `lc-icon` : Un seul jeu d'icônes par produit (Lucide) ; une icône absente s'ajoute au registre du kit. Voir aussi : DESIGN.md kit, Overview (« Un seul jeu d'icônes ») et Actions et icônes. *fait : src/lib/icon/default-icons.ts:3 (Lucide lucide-static 1.70) ; icon.component.css ; registre extensible par provideLcIcons (icons.ts:11),…*
- **FRM-23** `lc-icon` : Une icône dont la forme est lourde d'un côté se centre sur son centre de gravité visuel, pas sur sa boîte : le triangle « lecture » se décale un peu à droite. *en partie : pas de correction du kit : src/lib/icon/default-icons.ts:85 'play' est le tracé Lucide (boîte de x = 5 à 20, centre 12,5 : léger…*
- **FRM-24** `lc-checkbox / lc-radio` : À même surface perçue, un cercle est environ 13 % plus grand qu'un carré : case à cocher et bouton radio ne partagent pas la même taille. *à coder*
- **FRM-25** `button[lcButton]` : Le texte d'un bouton paraît bas : le centrer sur les capitales avec `text-box: trim-both cap alphabetic` là où c'est pris en charge, sinon le remonter d'environ 2 px. *à coder*

#### TYP — Typographie et texte

- **TYP-03** Texte courant à 16 px au moins ; plus petit seulement pour libellés, légendes et données de tableau (14 px), jamais sous 12 px. Voir aussi : DESIGN.md kit, Typography (Body 1 rem ; règle du plancher : aucun texte sous 12 px, aucun texte d'information sous 14 px). *en partie : tokens/dist/css/base.css:17-23 (body 16 px, interligne 1,5) ; mais angular/data/src/data-table/data-table.component.css:218-221…*
- **TYP-05** Deux graisses suffisent : normale pour le texte, demi-grasse (600) pour ce qui mène ; pas de graisse fine en légende. **Décidé (D738 q41)** : trois graisses, 400 (texte), 500 (libellés, onglets) et 600 (titres, boutons, chiffres, totaux) ; plus de 700 ; le choix n° 20 ajoute 300 en sombre. *en partie : usage compté dans angular/**/*.css : semibold 54 fois, medium 16, regular 3, bold 3 (+ tokens/dist/css/lc-tokens.css:288,327-328 :…*
- **TYP-06** Peu de couleurs de texte : le texte principal et un seul gris secondaire (choix n° 21 ; la vidéo en compte trois), et peu de tailles : la couleur classe dans une ligne, la taille entre les blocs. Voir aussi : DESIGN.md kit, Colors (Neutral : encre et encre discrète ; `on-surface-muted` retiré, D737 C). *en partie (le code garde trois rôles) : tokens/dist/css/theme-default.css:81-83 : on-surface (#0b0b0b), on-surface-muted (#52514e), on-surface-subtle (#6b6a66) ; trois rôles,…*
- **TYP-07** Au-dessus de 24 px, resserrer l'approche d'environ 2 % ; petits libellés en capitales : l'ouvrir d'environ 5 %. *en partie : angular/data/src/kpi-card/kpi-card.component.css:44 + tokens/dist/css/lc-tokens.css:165 : --lc-kpi-card-value-letter-spacing existe mais…*
- **TYP-08** L'interligne baisse quand la taille monte : environ 1,1 à 1,2 sur les titres, 1,5 sur le texte courant ; jamais la même valeur partout. **Décidé (D738 q42)** : 1,15 sur les titres (Display, Headline, Title), 1,5 sur le texte courant ; jeton d'interligne de titre à ajouter. *en partie : tokens/dist/css/lc-tokens.css:116-118 : tight 1,25 / normal 1,5 / relaxed 1,7 ; titres et valeur de KPI en tight (page.component.css:23,…*
- **TYP-09** Lignes plus longues, interligne plus grand : vers 75 caractères, passer de 1,4 à 1,6 ; le jeton « relaxed » (1,7) sert aux textes longs. *à coder*
- **TYP-10** Lignes de 45 à 75 caractères (environ 65) : limiter la largeur du texte (`max-width` en `ch`), pas celle de la page. Voir aussi : DESIGN.md kit, Typography (Body : mesure ≤ 75 ch). *en partie : angular/layout/src/page/page.component.css:51 (description 70ch) ; angular/feedback/src/empty-state/empty-state.component.css:25 et…*
- **TYP-14** `lc-table / lc-data-table` : Tableaux denses : chiffres tabulaires et police dont les lettres restent distinctes en petite taille (l/I, 0/O). Voir aussi : DESIGN.md kit, Typography (« Chiffres tabulaires dans tableaux, axes et champs numériques »). *en partie : tabulaires sur tout le tableau : angular/data/src/data-table/data-table.component.css:185 et…*
- **TYP-15** Chiffres tabulaires sur tout nombre en colonne ou mis à jour en direct, pour que la ligne ne bouge pas. Dans un tableau de bord, une petite courbe plutôt qu'un badge de variation. Voir aussi : DESIGN.md kit, Typography (tabulaires dans tableaux, axes, champs et KPI). Tranché : D735 q20 (le KPI est tabulaire aussi). *en partie : tabulaire : tokens/dist/css/base.css:43-45 (.lc-tabular-nums), data-table.component.css:185, table.component.css:28,…*
- **TYP-16** Police à chasse fixe seulement pour les chaînes qu'on copie (identifiant, référence) ; le reste en police normale. Voir aussi : DESIGN.md kit, Typography (monospace pour SHA, chemins, journaux). *fait : angular/feedback/src/error-state/error-state.component.css:47-50 (détails techniques d'une erreur) et…*

#### COU — Couleur, contraste, mode sombre et dégradés

- **COU-06** Une couleur se juge dans son contexte : vérifier chaque jeton de texte et de trait sur tous les fonds où il sera posé, dans chaque thème. Voir aussi : DESIGN.md kit, Vérifier la cohérence, point 8 (contrastes AA dans les deux thèmes). *fait : tokens/src/checks/contrast-pairs.json : 32 paires texte/fond et non-texte contrôlées (surface, surface-raised, conteneurs) ; contrôle…*
- **COU-09** Icônes et bordures de champ : contraste d'au moins 3:1 ; un champ garde sa bordure, car sans bord il ressemble à du texte. Voir aussi : DESIGN.md kit, Colors (Neutral : filet fort, bordures de contrôles, ≥ 3:1). *fait : bordure de champ = border-strong #898781 : 3,59:1 sur surface-raised, 3,41 sur background, 3,12 sur surface-sunken ; sombre 4,38:1…*
- **COU-10** `lc-form-field` : Le texte indicatif d'un champ est du texte : contraste de 4,5:1 au moins, en clair comme en sombre ; sur le verre sombre, `neutral-200` (6,5:1, D737 B). *en partie : placeholder : angular/styles/ui-angular.css:39-42 et forms/src/shared/field-frame.css:107-110 en on-surface-subtle ; clair #6b6a66 sur…*
- **COU-13** Texte sur image : voile sombre, contraste vérifié sur le point le plus clair de l'image. Exemptés : boutons désactivés et logos. *en partie : aucun composant image + texte (bannière) ; en revanche tokens/theme/check-theme.js:42,79,93-100 calcule le contraste du texte sur chaque…*
- **COU-14** Mode sombre : presque noir, jamais noir pur, pour laisser de la place aux couches en dessous. Voir aussi : DESIGN.md kit, Colors (Neutral : thème dark, fond `background` #0d0d0d, `surface` #1a1a19, relevée `surface-raised` #232322). *fait : tokens/dist/css/theme-dark.css:78-80 : background neutral-950 #0d0d0d (L* 3,6), surface neutral-900 #1a1a19, raised neutral-850 #232322…*
- **COU-15** Mode sombre : texte principal à environ 87 % de blanc, secondaire à 60 %, désactivé à 38 %. **Décidé (D738 q43)** : principal à 87 % de blanc, gris secondaire `on-surface-subtle` à 60 %, désactivé à 38 % ; remplace les gris pleins d'aujourd'hui : encre sombre `on-surface` #f0efec (≈ 94 %), `on-surface-subtle` #898781 (D737 C retire `on-surface-muted`). *en partie : texte sombre en gris pleins, pas en opacités : on-surface #f0efec (≈ 94 % de blanc, 16,9:1), atténué `on-surface-muted` #c3c2b7 (≈ 78 %), discret `on-surface-subtle` #898781…*
- **COU-16** Sur fond sombre, la couleur de marque est éclaircie et désaturée. Voir aussi : DESIGN.md kit, Colors (Primary : bleu de confiance `primary` #1c5cab ; sombre #6da7ec). *fait : primaire sombre blue-300 #6da7ec (OKLCH L 0,717, C 0,118) contre clair `primary` #1c5cab (L 0,48, C 0,142) : plus clair, moins chromatique ;…*
- **COU-21** Pas de dégradé décoratif (en-tête, bouton, remplissage de courbe) : un seul accent, en aplat. Voir aussi : DESIGN.md kit, Elevation & Depth (règle du plat au repos : aucun dégradé, sauf thème qui déclare une matière) et Do's and Don'ts. *en partie : plat par défaut : aucun dégradé dans theme-default/dark ; mais le kit prévoit des crochets*
- **COU-22** Dégradé entre deux teintes éloignées : le calculer en OKLCH (`linear-gradient(in oklch, …)`) avec un arrêt au milieu choisi à la main ; deux teintes voisines se mélangent bien seules. *à coder*
- **COU-23** Grain léger sur les grands dégradés sombres, pour cacher les bandes. *à coder*
- **COU-24** Derrière du texte, les arrêts d'un dégradé gardent une luminosité proche : chaque mot reste lisible, contrôlé sur chaque arrêt. Voir aussi : DESIGN.md kit, Elevation & Depth (matière « à condition de passer le contrôle de contraste »). *fait : tokens/theme/check-theme.js:98-100 : chaque arrêt du dégradé de bouton (material.action.fill-image) est composé et le texte on-primary…*
- **COU-25** `theme-builder` : Le sélecteur de couleur travaille en OKLCH (clarté, saturation, teinte) : changer un nombre donne une nuance prévisible. *à coder*
- **COU-27** `theme-builder` : Le contraste est mesuré au moment du choix de la couleur, avec un badge qui passe du rouge au vert (icône et mot, pas la couleur seule). *en partie : angular/theme-builder/src/contrast-report/theme-contrast-report.component.ts:25-52*

#### ACC — Accessibilité et focus

- **ACC-01** `jeton --lc-sys-color-focus-ring` : Au clavier, l'anneau de focus fait 2 px, décalé de 2 px, dans la couleur de focus du thème, avec 3:1 de contraste au moins sur tous les fonds (un halo bleu pâle échoue). Sur un champ de saisie il est collé au bord (décalage 0) et à l'intérieur sur un élément de liste, de menu ou d'onglet (n° 100) ; il ne fait pas bouger la bordure du champ. Ne jamais retirer l'anneau du navigateur sans le remplacer. À vérifier : la couleur de focus du kit doit atteindre 3:1. Voir aussi : DESIGN.md, Overview (cibles tactiles de 44 px, focus visible partout). *fait : tokens/dist/css/base.css:26-29 ; focus-ring #2a78d6 : 3,34 à 4,42:1 en clair, 4,75 à 7 en sombre*
- **ACC-02** `jeton --lc-sys-color-focus-ring` : L'anneau de focus n'apparaît qu'à la tabulation, jamais au clic de souris ni au toucher. *fait : angular/styles/ui-angular.css:1599-1676 (data-lc-modality) ; base.css:26*
- **ACC-04** `lc-dialog (LcDialogService)` : Dans un dialogue ouvert, le focus reste enfermé et boucle ; Échap le ferme et rend le focus au bouton qui l'a ouvert. Voir aussi : ui-kit/DESIGN.md, « Règles de placement des actions destructives » n° 4 (Échap annule ; focus initial sur l'option sûre) : le piège à focus et le retour du focus ne sont pas écrits. *fait : overlay/src/dialog/dialog.service.ts:99-108 ; dialog.service.spec.ts:291,300*
- **ACC-05** `lc-app-shell` : Le premier élément de la page est un lien « Aller au contenu », invisible tant qu'il n'a pas le focus. *fait : layout/src/app-shell/app-shell.component.ts:40 ; app-shell.component.css:24-43*
- **ACC-06** `lc-alert, lc-spinner, lc-toast-outlet` : Un message d'état (alerte, chargement, total, copie réussie) est dans un conteneur role="status" : le lecteur d'écran l'annonce sans prendre le focus. *fait : alert.component.ts:7 ; spinner.component.ts:6 ; maquette registry/creation/step-lots.component.html:116*
- **ACC-07** `bouton « Copier » (à créer)` : Un bouton Copier annonce « Copié » dans une zone aria-live (role="status") : un changement d'icône seul est muet pour un lecteur d'écran. Voir aussi : ui-kit/DESIGN.md, tableau « Actions et icônes », ligne Copier (retour « Copié » en statut lu). *en partie : theme-builder.component.ts:72,160-163 (seul cas) ; aucun composant réutilisable*

#### SYS — Système de design et jetons

- **SYS-05** Chaque composant est livré avec tous ses états : normal, survol, appui, focus, désactivé, pas seulement le cas heureux. Voir aussi : ui-kit/DESIGN.md, Don't (« un bouton désactivé sans raison lisible ») : le reste des états n'est pas écrit. *en partie : button.component.css:49-113 ; field-frame.css:22-48 ; maquette : .link-button, .subject, .link sans appui ni désactivé*

#### CTL — Boutons et contrôles

- **CTL-03** `lc-button` : Dès l'appui, le bouton passe en « en cours » (une intention, une requête ; garde aussi dans le code et clé d'idempotence côté serveur) : largeur gardée, indicateur à la place du libellé, second clic ignoré, focus conservé, aria-busy. « Désactivé » et « en cours » sont deux états distincts. Voir aussi : ui-kit/DESIGN.md, Components, Boutons (États : « loading = aria-busy, clics ignorés, largeur conservée »). *fait : ui-kit src/lib/button/button.component.ts:35,46-47,69-75 ; button.component.css:262-279*
- **CTL-04** `lc-button` : À la réussite, l'indicateur du bouton devient une coche un instant avant la suite ; à l'échec, le bouton revient à l'état initial et affiche la raison. Le bouton se réactive à la réponse réelle, jamais sur une minuterie. *à coder*
- **CTL-05** `lc-button` : Chaque bouton d'un dialogue, croix de fermeture comprise, répond au survol (8 %) et à l'appui (12 %). *fait : ui-kit overlay/src/dialog/dialog.component.ts:23-24,33-34 ; button.component.css:47-56*
- **CTL-09** `lc-checkbox` : Une case parente a trois états : cochée, vide, tiret pour un mélange ; cliquer sur le tiret coche tout. *en partie : ui-kit forms/src/checkbox/checkbox.directive.ts:16,26 ; data/src/table/table.component.ts:57,283*
- **CTL-10** `lc-checkbox, lc-radio` : Le libellé fait partie du contrôle : toute la ligne de la case ou du radio est cliquable, avec une hauteur de 44 px au moins au doigt. Suit le choix Apple n° 1 : 44 px au doigt, 28 px à la souris, jamais moins de 24. *en partie : ui-kit styles/ui-angular.css:152-160 (case de 20 px sans hauteur de ligne) ; maquette step-owners.component.css:162-167 (sans hauteur)*
- **CTL-13** `lc-switch` : Un interrupteur se bascule à la barre d'espace, montre un anneau de focus et annonce son état (role="switch", aria-checked). *fait : ui-kit forms/src/switch/switch.component.ts:20-31 ; switch.component.css:74-77*
- **CTL-14** `lc-slider` : La zone de prise d'un curseur est bien plus large que son rail de 4 px : toute la ligne réagit au glissement, avec 44 px de haut au doigt. *en partie : ui-kit forms/src/slider/slider.component.css:62 (zone de 24 px), :6 (rail 8 px)*
- **CTL-15** `lc-slider` : Le rail est rempli à gauche de la poignée : la valeur se lit avant le chiffre. *fait : ui-kit forms/src/slider/slider.component.css:91-101*
- **CTL-16** `lc-slider` : Pour des valeurs discrètes, le curseur a des crans : chaque arrêt est exact. *fait : ui-kit forms/src/slider/slider.component.ts:55,61-77 ; slider.component.css:160-192*
- **CTL-17** `lc-slider` : Pendant le geste, la valeur exacte s'affiche au-dessus de la poignée, puis s'efface. *à coder*
- **CTL-18** `lc-slider` : Une plage (minimum, maximum) se règle avec deux poignées dans un seul contrôle. *à coder*
- **CTL-19** `lc-slider` : Au clavier, les flèches avancent d'un cran, Début et Fin vont aux bords. *fait : ui-kit forms/src/slider/slider.component.ts:55 ; slider.component.spec.ts:68-72*
- **CTL-23** `lc-data-table (filtres)` : Une pastille de filtre a trois états bien distincts : inactif, actif, désactivé ; un actif qui ressemble à un inactif fait croire le filtre cassé. *à coder*
- **CTL-24** `lc-data-table (filtres)` : Dans un même groupe de filtres, « OU » (plus de résultats) ; entre les groupes, « ET » (moins de résultats). *fait : ui-kit data/src/data-table/data-table-model.ts:139-140,163*
- **CTL-25** `lc-data-table (filtres)` : Le bouton « Tout effacer » indique le nombre de filtres qu'il retire. *en partie : ui-kit data/src/data-table/data-table.component.html:50-52 ; src/lib/core/labels.ts:329-330*
- **CTL-27** `lc-data-table (filtres)` : Les filtres actifs restent épinglés en haut du tableau : on voit pourquoi la liste a rétréci. *fait : ui-kit data/src/data-table/data-table.component.html:33-54 ; data-table.component.css:55-63*
- **CTL-28** `lc-date-range-input` : Une sélection de période propose d'abord des raccourcis (aujourd'hui, hier, 7 derniers jours, 30 jours, dernier trimestre), puis la période libre ; une application peut y ajouter les siens. *en partie : ui-kit forms/src/date-input/date-presets.ts:6-12 ; date-range-input.component.ts:133,193*
- **CTL-29** `lc-date-range-input` : Choisir une période : un clic pour le début, un pour la fin, aperçu au survol, bords réglables en glissant. *en partie : ui-kit forms/src/date-input/calendar-panel.component.ts:93-100,416 ; glisser des bords : absent*
- **CTL-30** `lc-date-range-input` : Montrer deux mois côte à côte (trois sur grand écran), pour qu'une période traverse les mois. *en partie : ui-kit forms/src/date-input/date-range-input.component.ts:38-40*
- **CTL-31** `lc-date-input` : Saisie directe de la date au clavier ; flèches, Entrée, Échap ; Page préc. d'un mois, Maj + Page préc. d'une année. *fait : ui-kit forms/src/date-input/date-input.component.ts:51 ; calendar-panel.component.ts:507-546*
- **CTL-32** `lc-date-input, lc-date-range-input` : Sur téléphone, le choix d'une date ou d'une période ouvre une feuille plein écran, calendrier à défilement vertical, avec un grand bouton de confirmation en bas. *en partie : ui-kit forms/src/date-input/date-picker-mode.ts:12-17 (téléphone : sélecteur natif)*
- **CTL-33** `lc-menu, lcTooltip, lc-combobox` : Un menu, une liste déroulante ou une info-bulle se mesure avant de s'ouvrir : sans place dessous, il s'ouvre dessus ; sans place à droite, à gauche ; toujours dans la fenêtre, jamais coupé. Voir aussi : ../ui-kit/DESIGN.md, Noms accessibles (info-bulle : repli sur la première position qui tient) ; le menu et la liste ne sont pas écrits. *fait : ui-kit navigation/src/menu/menu-trigger.directive.ts:64-69 ; overlay/src/tooltip/tooltip-positions.ts:5-25*
- **CTL-34** `lc-menu` : Dans un menu d'actions, grouper par intention avec des séparateurs ; « Supprimer » seul en dernier, en rouge. Voir aussi : ui-kit/DESIGN.md, Règles de placement des actions destructives n° 3 (Dernière position, séparée) ; décision n° 97 (rouge dans un menu). *fait : ui-kit navigation/src/menu/menu-item.component.ts:23,33 ; styles/ui-angular.css:590*
- **CTL-35** `lc-menu` : Un sous-menu a une zone d'intention entre le curseur et lui : il ne se ferme pas quand la souris traverse. *en partie : ui-kit navigation/src/nav-list/nav-sub.ts:121-160 (menu latéral seulement) ; lc-menu : pas de sous-menu*
- **CTL-36** `lc-menu` : Au clavier : flèches pour parcourir, une lettre saute à l'action, Échap ferme un seul niveau. *fait : ui-kit navigation/src/menu/menu.component.ts:41,60-82 ; menu-trigger.directive.ts:34-44*
- **CTL-37** `lc-menu, lc-sheet` : Sur téléphone, un appui long sur une ligne ouvre les mêmes actions que son menu ⋮, dans une feuille du bas. *à coder*
- **CTL-38** `lcSelect` : Une liste déroulante montre son déclencheur : flèche, état au survol, 44 px de cible. *fait : ui-kit styles/ui-angular.css:90-122 ; combobox.component.css:27*
- **CTL-39** `lcSelect, lc-combobox` : Une liste déroulante se manœuvre au clavier : flèches, Entrée, Échap. *fait : ui-kit forms/src/combobox/combobox.component.ts:434-442 ; select natif*
- **CTL-40** `lc-combobox` : Une liste déroulante de plus de 10 éléments offre une recherche ; de plus de 100, elle est virtualisée. *en partie : ui-kit forms/src/combobox/combobox.component.ts:74-78 (recherche toujours, 50 propositions) ; aucune virtualisation*
- **CTL-43** `lcTooltip` : Une info-bulle est reliée à ce qu'elle explique par une flèche. *en partie : ui-kit overlay/src/toggletip/toggletip.component.css:8,33-49 (flèche) ; tooltip.directive.ts:12-31 (sans flèche)*

#### SAI — Formulaires et champs de saisie

- **SAI-02** `lcInput, lc-form-field` : Un champ fait 44 px de haut et son texte 16 px au moins : en dessous, Safari sur iPhone zoome la page au focus. Pas de taille small de champ sur téléphone. Voir aussi : ui-kit/DESIGN.md, Champs (hauteur 44 px) : seulement les 44 px. *en partie : ui-kit tokens/dist/css/lc-tokens.css:24,107 ; styles/ui-angular.css:22-37*
- **SAI-04** `lcInput, lc-form-field` : Un champ dessine six états : normal, focus, erreur, réussite, désactivé, chargement ; un état oublié se voit comme un bogue. *en partie : ui-kit styles/ui-angular.css:50-67 ; combobox.component.ts:123-125 (chargement) ; réussite absente*
- **SAI-06** `lcInput, lc-combobox` : Pendant une vérification à distance, une petite roue s'affiche dans le champ et la saisie est bloquée le temps de la réponse. Exception (choix n° 46) : une recherche qui charge garde la saisie libre et n'a pas de roue (fin trait sous le champ). *en partie : ui-kit forms/src/combobox/combobox.component.ts:117-125*
- **SAI-08** `lc-number-input, futur champ IBAN` : Grouper les chiffres pendant la frappe (quatre par quatre pour un IBAN ou une carte) : une suite de chiffres est illisible. **Décidé (D738 q27)** : groupement pendant la frappe ; le commentaire de classe de lc-number-input (number-input.component.ts:33-34) décide « au focus, valeur brute éditable » : l'inverse de la règle, écart de code à régler. *à coder*
- **SAI-10** `lc-date-input, lc-number-input, futur champ à masque` : Quand un caractère d'un masque est inséré pendant la frappe, le curseur reste là où était le doigt. *en partie : ui-kit forms/src/date-input/date-input.component.ts:365 ; numeric/number-input.component.ts:278-283*
- **SAI-11** `lc-number-input, lc-date-input` : Coller une valeur pleine de tirets ou d'espaces : la nettoyer et la reformater, ne jamais refuser ce qu'on peut nettoyer. *fait : ui-kit forms/src/numeric/number-input.component.ts:231-239 ; date-input.component.ts:300-311 ; maquette banque/accounts.rules.ts:18,30-34*
- **SAI-12** `lc-number-input, lc-date-input` : Le masque est pour l'œil, la valeur pour le code : afficher formaté, stocker brut. *fait : ui-kit forms/src/numeric/number-input.component.ts:80 ; maquette banque/accounts-section.component.ts:87 (normalizeIban) et html:29…*
- **SAI-14** `lc-form-field` : Styler l'erreur avec :user-invalid (après interaction seulement) et l'état d'une carte avec :has(:checked) : l'état vient du navigateur, pas d'un drapeau JavaScript. *en partie : ui-kit forms/src/form-field/form-field.component.ts:78-93 (touched()+invalid()) ; choice-card.component.css:51,59,116 (:has(:checked) fait)*
- **SAI-15** `lc-form-field` : Une erreur de champ tient en trois signes ensemble : couleur, icône, message dessous. Voir aussi : ui-kit/DESIGN.md, Champs (« aide et erreur dessous avec icône »). *fait : ui-kit forms/src/form-field/form-field.component.ts:34-38 ; form-field.component.css:51-65*
- **SAI-16** `lc-form-field` : Un champ juste le dit dans le champ (coche grise avec le texte, pas de vert : D581, D736 q12), pas par un toast. *à coder*
- **SAI-18** `lc-form-field, lcRevealFirstError` : À l'envoi d'un formulaire invalide, le focus va au premier champ en erreur, message sous le champ ; pas de résumé en haut (tranché : D735 q24, remplace la règle de la vidéo). *à coder*
- **SAI-21** `lc-password-input` : À la création d'un mot de passe, la liste des exigences est visible pendant la frappe, chacune cochée en direct ; jamais des règles révélées après l'envoi. *à coder*
- **SAI-22** `lc-password-input, lc-progress-bar` : La jauge de force d'un mot de passe encourage (« presque ») plutôt qu'une barre rouge « faible ». *à coder*
- **SAI-23** `lc-password-input` : Un bouton œil affiche le mot de passe ; le collage n'est jamais bloqué (gestionnaires de mots de passe). *fait : ui-kit forms/src/password-input/password-input.component.ts:52-56 ; spec :57,:78*
- **SAI-24** `lc-password-input` : À la création, autocomplete="new-password" laisse le navigateur proposer un mot de passe généré. *fait : ui-kit forms/src/password-input/password-input.component.ts:29-30,86*
- **SAI-25** `lc-code-input` : Coller un code à usage unique remplit toutes les cases (espaces retirés, un chiffre par case). *fait : ui-kit forms/src/code-input/code-input.component.ts*
- **SAI-26** `lc-code-input` : Un chiffre tapé passe à la case suivante ; retour arrière sur une case vide revient à la précédente. *fait : ui-kit forms/src/code-input/code-input.component.ts*
- **SAI-27** `lc-code-input` : Un code à cases est une seule valeur répartie sur ses cases, pas six champs à état séparé. *fait : ui-kit forms/src/code-input/code-input.component.ts*
- **SAI-28** `hors de lc-code-input, sans composant prévu` : « Renvoyer le code » reste inactif derrière un compte à rebours de 30 s. *à coder*
- **SAI-29** `hors de lc-code-input, sans composant prévu` : Code faux : secousse (650 ms, n° 41 ; avec mouvement réduit, fondu de 200 ms sans glissement, n° 43), cases vidées, focus sur la première ; code juste : cases verrouillées, coche grise (à confirmer : extension de D581 au composant de code). Jamais d'échec silencieux. *à coder*
- **SAI-36** `lc-message-composer` : La zone de message grandit vers le haut jusqu'à 5 lignes puis défile, barre d'outils en place ; Entrée envoie sur ordinateur (n° 76), Maj + Entrée va à la ligne ; les pièces jointes s'affichent en aperçu au-dessus du texte. Voir aussi : common-ui-rules/SKILL.md, Recherche et saisie (n° 76, ligne d'aide « Entrée pour envoyer », ordinateur seulement) ; DESIGN.md, Décisions du 2026-12-20, n° 35 (bouton d'envoi éteint tant qu'il n'y a rien à envoyer). *en partie : ui-kit forms/src/message-composer/message-composer.component.ts:205 (maxRows 7), :386-400, :430-434,503-507, :95-124*
- **SAI-37** `lc-message-composer` : Un fichier déposé dans la zone de message s'ajoute sur place, sans fenêtre. *fait : ui-kit forms/src/message-composer/message-composer.component.ts:86-92,162 ; preuve d'application : voir les inventaires du projet Syndeo*

#### MOB — Téléphone et toucher

- **MOB-01** `lc-button, lc-nav-item, lc-tabs` : Au doigt, la zone d'appui fait 44 px de haut au moins (bouton, ligne, déclencheur), même si l'élément paraît plus petit. À la souris, la mise en page dense reste. Tester le pointeur (hover: hover, pointer: coarse), pas la largeur de l'écran ni le type d'appareil : une tablette avec souris garde le survol. *en partie : button.component.css:208-217 (zone de 44 px par ::before) ; maquette ticket-list-page.component.css:14-26 (liens sans hauteur minimale)*
- **MOB-03** `lc-app-shell, lc-app-tabbar` : La barre fixe du bas est décalée de la zone sûre de l'écran (encoche, barre d'accueil) et laisse de la place sous le contenu pour la dernière ligne. La page déclare viewport-fit=cover, sinon la zone sûre reste à 0. *en partie : app-tabbar.component.css:13-23 ; ui-angular.css:15-19,330-334 ; maquette/src/index.html:7 (pas de viewport-fit=cover)*
- **MOB-07** `lc-data-table / liste (à créer)` : Tirer pour actualiser ne se déclenche qu'au-delà d'un seuil, avec une résistance ; un petit retour haptique au seuil est un plus (la vibration n'existe pas partout sur le web) ; la liste reste utilisable pendant le rechargement. *à coder*
- **MOB-08** `lc-data-table` : Sous le seuil téléphone du projet (la vidéo dit environ 640 px), chaque ligne de tableau devient une carte (ou seules les colonnes clés restent). Seuil unique du kit : voir K-18 (`LC_PHONE_QUERY`) ; exemple d'application : n° 94, décision consignée dans le projet Syndeo. *fait : data-table.component.css:395 (@media max-width 767.98px) ; maquette ticket-list-page.component.html:8*
- **MOB-09** `lc-data-table` : Ne pas rétrécir le tableau, le restructurer : garder les colonnes par usage (identité, valeur, état) ; l'identifiant passe en premier. *fait : data-table.component.html:145 (lc-data-table__title) ; maquette ticket-list-page.component.ts:108-125 (show: 'cards' / 'table')*
- **MOB-10** `lc-data-table` : En carte, deux lignes : le nom à gauche et la valeur ou le montant à droite ; l'état et l'échéance dessous. Pas de défilement horizontal. *en partie : data-table.component.css:426,455-470 (valeurs à droite, pas de défilement horizontal) ; maquette ticket-list-page.component.css:57-72…*
- **MOB-11** `lc-kpi-card, lc-data-table` : Un montant tient sur une ligne ; sur téléphone, les grands chiffres sont réduits pour que le signe ne passe jamais seul à la ligne (insécable entre signe et chiffres). *à coder*
- **MOB-12** `lc-data-table, lc-kpi-card` : Le montant est toujours au même endroit (en haut à droite de la carte) et en chiffres tabulaires : une liste de cartes reste une colonne de nombres. *en partie : data-table.component.css:185 et table-model.ts:79-80 (tabulaire, aligné à droite) ; kpi-card.component.css:46 (tabular-nums sur les KPI)*
- **MOB-13** `lc-data-table` : En carte, sans en-tête de colonne, libeller ce qui est ambigu (« Échéance 4 mars ») ; un montant n'a pas besoin de libellé. *en partie : data-table.component.css:466-470 (data-label sur toute colonne non titre, montant compris) ; maquette ticket-presentation.ts:35-41*
- **MOB-15** `lc-data-table, lc-table` : Le point de rupture appartient au tableau, pas à l'écran (requête de conteneur) : le même tableau dans un panneau latéral passe aussi en cartes. *en partie : table/table-cards.css:2-5,20,83 (lc-table : @container, 50 rem) ; data-table.component.css:395 (lc-data-table : @media fenêtre) ;…*
- **MOB-17** `lc-sheet` : Une feuille a trois positions (aperçu, moitié, plein) et revient à la plus proche quand on la lâche. *à coder*
- **MOB-18** `lc-sheet` : Fermer en glissant se juge à la vitesse : un geste vif ferme de partout, un glissement lent doit passer la moitié de la hauteur. *en partie : sheet-gesture.ts:8-27 (SHEET_FLICK_SPEED 0,6 px/ms ; SHEET_DISMISS_RATIO = 1/3)*
- **MOB-19** `lc-sheet, lc-dialog (placement latéral), lcPageAside` : Sur ordinateur, la feuille devient un tiroir latéral de 320 px au moins et de 40 % de l'écran au plus. *en partie : sheet.component.ts:5-6,45-47 (carte centrée au-dessus de 768 px) ; ui-angular.css:309-319 (tiroir) ; maquette…*

#### MVT — Mouvement et durées

- **MVT-01** Le retour d'une action (survol, appui, bascule) arrive en moins de 100 ms (survol vers 80 ms), les transitions d'état durent moins de 150 ms, sans rebond. Exceptions écrites par les choix n° 25 (interrupteur), 27 (menu) et 39 (dialogue), qui gardent un rebond. Voir aussi : DESIGN.md kit, Do's and Don'ts (survol d'une ligne : changement d'un coup). *en partie : angular/src/lib/button/button.component.css:39-44 ; survol et appui en teinte, 150 ms (sys-duration-fast, lc-tokens.css:119), courbe…*
- **MVT-05** `lcStagger` : Dans une liste, les éléments entrent en cascade, plafonnée au 8e rang : 40 ms de décalage par élément (cartes : 60 ms). La vidéo dit 50 ms ; le kit garde ses rythmes. *en partie : Rythmes de cascade : fine 12 ms, normal 40 ms (défaut de lcStagger et des lignes de tableau), cards 60 ms, plafond 8 rangs…*
- **MVT-07** `lc-app-shell` : Une carte qui devient une page se transforme au lieu d'apparaître de nulle part, et la page redevient sa carte au retour. L'application marque la carte (`data-lc-page-tile`) et son nom (`data-lc-page-name`), le kit fait le reste : le nom rejoint le titre si c'est le même texte. Sans les transitions de vue du navigateur : hors Baseline 2024, elles figent toute la page et déforment le texte agrandi. *fait : layout/src/page-transitions/page-tile.ts*
- **MVT-08** `lcFlip` : Quand une liste est réordonnée, chaque élément a une identité unique (clé de suivi) et glisse vers sa nouvelle place ; deux éléments d'identité égale font sauter la transition. *en partie : lcFlip fait glisser les éléments conservés d'une liste réordonnée par FLIP (transform, 420 ms, courbe draw : lc-tokens.css:201,365 ;…*
- **MVT-11** `lc-app-shell` : L'entrée d'une page (titre lettre par lettre, cascade, jauges) rejoue à chaque arrivée vers l'avant (après `page.cascade-delay`) et à chaque changement de rubrique (tout de suite) ; au retour, rien ne rejoue ; sur une page née d'une carte, le contenu est là et monte à sa place. La première cascade passée, ce qui arrive entre en fondu de 200 ms. *fait : page-entry.ts, motion.css*
- **MVT-09** `lc-dialog` : Un dialogue grandit depuis le bouton qui l'ouvre ; sur téléphone, il devient une feuille qui monte du bas. *fait : overlay/src/dialog/overlay-motion.ts:51-65 : l'origine de l'échelle est le centre du déclencheur (document.activeElement,…*

#### NAV — Navigation, recherche et pagination

- **NAV-07** `lc-app-shell / lc-page` : Sous un en-tête collant, décaler les cibles d'ancre de sa hauteur (scroll-margin-top ou scroll-padding-top) : le lien ou scrollIntoView ne doit jamais placer la cible sous l'en-tête. *à coder*
- **NAV-11** `lc-shell-search` : Le champ de recherche affiche son raccourci à droite (Ctrl K, ⌘K sur Mac, choix n° 96 ; ou /) et le raccourci marche depuis toute la page. Voir aussi : DESIGN.md, Décisions du 2026-12-20, Contrôles et saisie, n° 96 (le raccourci ouvre la recherche) ; l'affichage du raccourci dans le champ n'y est pas dit. *à coder*
- **NAV-12** `lc-combobox` : Une recherche répond pendant la frappe après 150 à 200 ms de silence, et met en évidence les lettres trouvées. *fait : kit forms/src/combobox/combobox.component.ts:88 (anti-rebond 200 ms) ; highlight.component.ts (lcHighlight)*
- **NAV-13** `lc-combobox` : Le bouton d'effacement d'un champ de recherche n'apparaît que quand le champ contient du texte. *fait : kit combobox.component.ts:217,332 (clearable, affiché si texte non vide)*
- **NAV-15** `lc-shell-search` : Sur téléphone, la recherche s'ouvre en feuille plein écran : une seule tâche à la fois (D738 q34). *en partie : kit shell-search.component.css:40-135 (la loupe ouvre le champ sur toute la barre du haut, pas une feuille) ; lc-sheet fullHeight existe…*
- **NAV-17** `lc-data-table` : Le nombre de résultats se lit près des filtres ou sur le bouton de validation et se met à jour à chaque critère : on sait ce qui reste avant de valider. *en partie : kit data/src/data-table/column-filter.component.ts:73,85,193,216 (nombre par valeur) ; data-table-model.ts:62-66 (« n sur total ») ;…*
- **NAV-18** `lc-shell-search` : Avant la frappe, la recherche propose les recherches récentes : la plupart des recherches commencent par un appui. *à coder*
- **NAV-23** `palette de commandes (à créer)` : Le bas de la palette de commandes nomme l'action principale et sa touche (Entrée, Ctrl K ou ⌘K sur Mac) : les raccourcis s'apprennent sans tutoriel. Voir aussi : DESIGN.md, Décisions du 2026-12-20, n° 96 (palette décidée, détail non écrit). *à coder*
- **NAV-24** `palette de commandes (à créer)` : Dans la palette, Ctrl K (⌘K sur Mac) ouvre les actions de la ligne choisie, chacune avec son raccourci. Voir aussi : DESIGN.md, Décisions du 2026-12-20, n° 96 (palette décidée, détail non écrit). *à coder*
- **NAV-25** `lc-combobox` : La recherche accepte les fautes de frappe et les lettres éloignées (« stg » trouve « Settings ») et surligne les lettres trouvées. *en partie : kit forms/src/combobox/search-text.ts:6-16,35-50 (correspondance contiguë, sans accents ni casse ; pas de sous-suite)*
- **NAV-26** `palette de commandes (à créer)` : Résultats de la palette groupés : récents d'abord, puis actions, puis pages ; ouverte sans texte, elle montre les commandes récentes. Voir aussi : DESIGN.md, Décisions du 2026-12-20, n° 96 (palette décidée, détail non écrit). *à coder*
- **NAV-27** `lc-combobox / palette` : Tout se fait au clavier : flèches pour choisir, Entrée pour valider, Échap pour fermer. *en partie : kit combobox.component.ts:431-448 (flèches, Entrée, Échap, Tab) ; la palette n'existe pas*
- **NAV-28** `palette de commandes (à créer)` : Une commande qui charge tourne sur sa ligne ; la palette reste ouverte et l'écran n'est jamais figé. *à coder*
- **NAV-29** `palette de commandes (à créer)` : Une commande peut ouvrir un sous-niveau ; Échap remonte d'un niveau, pas jusqu'à la sortie. *à coder*
- **NAV-30** `lc-data-table` : Pour une liste paginée côté serveur, paginer par curseur (« après cet identifiant ») plutôt que par décalage : une ligne ajoutée en tête ne fait pas voir deux fois le même élément. *à coder*
- **NAV-32** `lc-pagination (à créer)` : Pages abrégées : première page, « … », pages autour de la courante, « … », dernière ; la première et la dernière restent toujours atteignables. *à coder*
- **NAV-35** `lc-tabs` : Quand il y a trop d'onglets, sur ordinateur : une seule rangée qui défile de côté, bords estompés, flèches ; jamais une seconde ligne. Sur téléphone, le choix n° 64 prime : contrôle segmenté jusqu'à cinq onglets, au-delà une feuille du bas. *en partie : kit tabs.component.css:7-35 (une ligne, défilement, bords estompés de 32 px) ; pas de flèches sur ordinateur*
- **NAV-36** `lc-tabs` : Clavier des onglets : flèches entre onglets, Début et Fin aux extrémités, Tab vers le groupe suivant ; l'anneau de focus n'a pas la couleur du trait de l'onglet actif. *fait : kit tabs.component.ts:246-258 ; focus-ring distinct du primary (theme-syndeo.css:7,121)*
- **NAV-39** `lc-splitter (à créer)` : Un séparateur de panneaux est visible (trait de 1 px) et se saisit sur une zone large autour : 24 px au moins (la vidéo dit 12 px, sous la cible cliquable minimale de 24 px). Zone de prise de 24 px au moins (choix Apple n° 1), pas 12. *à coder*
- **NAV-40** `lc-splitter (à créer)` : La largeur d'un panneau redimensionnable est bornée (min, max) : il ne se réduit jamais au point de ne plus pouvoir être rouvert. *à coder*
- **NAV-41** `lc-splitter (à créer)` : Près du bord, un panneau redimensionnable se ferme complètement : ouvert ou fermé, jamais un filet à moitié. *à coder*
- **NAV-42** `lc-splitter (à créer)` : Pendant le glissement d'un séparateur, un calque invisible couvre la page (sinon un iframe vole la souris) et le curseur de redimensionnement vaut pour tout le document. *à coder*

#### ATT — Chargement, attente et interface optimiste

- **ATT-04** `lc-progress-bar` : Une barre de progression part vite et ralentit à la fin, seulement si elle suit l'avancement réel ; sans valeur connue, elle est indéterminée. Elle n'affiche jamais un faux pourcentage. *fait : kit feedback/src/progress-bar/progress-bar.component.ts:22,27 ; motion.css:264-271 (.lc-fill cubic-bezier(0.16,1,0.3,1), 950 ms) ;…*
- **ATT-06** `lc-list (état en attente, à créer)` : Un élément nouveau, pas encore confirmé par le serveur, s'affiche « en attente » à 60 % d'opacité, puis passe en plein à la confirmation. *à coder*

#### DON — Données : tableaux, graphiques, tableaux de bord, agenda, arborescence

- **DON-01** `lc-table, lc-data-table` : Tableau : filets horizontaux seulement, pas de filets verticaux ni de lignes zébrées ; la ligne survolée est éclairée. Zébrage seulement pour des lignes très larges. Voir aussi : syndeo/DESIGN.md, Components « Tableaux et listes » (filets très légers entre lignes ; tableau à plat dans une carte). *fait : table.component.css:59 ; data-table.component.css:218-219 (border-block seulement) ; aucun nth-child even/odd*
- **DON-04** `lc-table, lc-tree-table` : La densité (lignes serrées) vaut pour les tableaux et les listes, jamais pour les formulaires : aucun réglage de densité sur les champs. Voir aussi : ui-kit/DESIGN.md, n° 52 (remplacé par D736 q4 : une seule hauteur, 48 px) ; syndeo/DESIGN.md, Layout (listes de travail serrées). *en partie : CATALOGUE.md:52,54 (density sur les tableaux seulement) ; densité du constructeur de thème décale tout l'espacement*
- **DON-05** `lc-table (réglage de densité)` : Le choix de densité est gardé par utilisateur et par vue. **Sans objet** depuis D736 q4 (une seule hauteur de ligne). *à coder*
- **DON-06** `lc-table` : Densité par défaut selon le pointeur : confortable (56 px) au doigt, compacte à la souris. **Sans objet** : D736 q4 impose une seule hauteur, 48 px (n° 52 remplacé). *à coder*
- **DON-07** `lc-data-table, lc-table` : Au défilement, la première colonne et l'en-tête restent figés : on ne perd jamais le nom de la ligne. *en partie : table.component.css:81-107 (première colonne collante ; en-tête collant avec stickyHeader, défaut false) ; maquette : aucun stickyHeader*
- **DON-08** `FormatService (cellule de tableau)` : Une cellule vide affiche un tiret « — » : une valeur manquante, un zéro et un chargement ne se confondent pas. Zéro s'écrit « 0 » ; le chargement est un squelette. *fait : core/format.service.ts:6,25,36,74 (EMPTY_VALUE) ; core/data-state.ts:5-7*
- **DON-12** `lc-table` : Dans un tableau, les chiffres sont alignés à droite et le texte à gauche, dans toutes les colonnes, en-tête compris. Voir aussi : syndeo/DESIGN.md, Components « Tableaux et listes » (Montants alignés à droite). *fait : table-model.ts:79-82 (money, percent, number, integer : end) ; table.component.ts:62*
- **DON-13** `FormatService, lc-table` : Grands nombres compacts (1 000 → 1 k, 1 000 000 → 1 M) avec la valeur complète au survol, sauf pour les montants comptables qui restent entiers. *en partie : format.service.ts:24-29,46-50 (compactNumber) ; charts/src/builders/shared.ts:17-23 (axes seulement)*
- **DON-16** `lcTruncate, lc-card-header` : Dans un enfant flex, l'ellipse ne se déclenche que si l'enfant qui doit rétrécir porte min-width: 0 ; sinon un nom long pousse le bouton hors de la carte. *fait : ui-angular.css:1254-1259 (.lc-truncate) ; 94 déclarations min-width: 0 ; maquette ticket-list-page.component.css:65-70*
- **DON-17** `lcTruncate, lc-file-upload` : Tronquer au milieu les noms de fichier et les adresses : l'extension et le domaine sont l'information utile. **Décidé (D738 q14)** : couper au milieu ; le kit coupe aujourd'hui en fin de texte par « … » (n° 55), mode de plus à ajouter. *à coder*
- **DON-18** `lc-data-table, lc-alert, lc-file-upload` : Les URL et identifiants longs portent overflow-wrap: anywhere : sinon le conteneur s'étire et casse la mise en page. Le texte courant, lui, passe à la ligne par mots. Voir aussi : syndeo/DESIGN.md, Layout (« jamais lettre par lettre » pour le texte long). *fait : data-table.component.css:157,210,615 ; alert.component.css:58 ; 25 déclarations*
- **DON-19** `lc-bar-chart, lc-area-chart` : L'axe d'un graphique en barres part de zéro : les barres comparent des longueurs. *fait : charts/src/builders/bar.builder.ts:82 (fromZero) ; shared.ts:184-187 ; types.ts:83-89*
- **DON-26** `lc-line-chart, lc-bar-chart` : Pas de grille lourde, de barres en 3D ni d'ombres : chaque pixel est une donnée. *fait : charts/src/builders/shared.ts:201 ; theme-default.css:36 (--lc-sys-chart-gridline) ; theme-syndeo.css:46*
- **DON-33** `composant de tableau kanban (n'existe pas dans le kit)` : Dans l'en-tête d'une colonne de kanban, la limite d'en-cours s'écrit « En cours 4 sur 4 » ; limite atteinte, l'en-tête passe en orange (avec un mot, pas la couleur seule). *sans objet*
- **DON-34** `composant de tableau kanban (n'existe pas dans le kit)` : Une colonne repliée devient un libellé vertical avec son nombre (« Fait 42 ») ; défiler de côté, c'est avoir perdu le tableau. *sans objet*
- **DON-35** `composant de tableau kanban (n'existe pas dans le kit)` : Pour séparer par équipe ou par priorité, utiliser des couloirs dans le même tableau avant d'ouvrir un second tableau : deux tableaux, deux vérités. *sans objet*
- **DON-36** `composant d'agenda (n'existe pas dans le kit)` : Les heures s'écrivent sur la ligne de la grille, pas dans la case ; une ligne rouge marque maintenant, et la vue s'ouvre sur elle, pas sur minuit. *sans objet*
- **DON-37** `composant d'agenda (n'existe pas dans le kit)` : Chaque agenda a sa couleur : liseré de 3 px à gauche, fond à 10 %, et le titre reste lisible sur chaque couleur. Sans objet tant que le kit n'a pas de composant à plusieurs agendas ; la couleur ne viendra jamais seule (nom à côté). *sans objet*
- **DON-38** `composant d'agenda (n'existe pas dans le kit)` : Les événements simultanés se placent côte à côte (moitié, tiers), jamais empilés ni cachés derrière « +1 ». *sans objet*
- **DON-39** `composant d'agenda (n'existe pas dans le kit)` : La hauteur d'un événement est sa durée (1 h = 60 px) ; à 15 min le titre reste sur une ligne ; en dessous, une barre avec info-bulle. *sans objet*
- **DON-40** `composant d'agenda (n'existe pas dans le kit)` : Glisser dans le vide crée un événement calé sur 15 min ; déplacer par le corps, redimensionner par le bas seulement ; l'heure se met à jour pendant le geste. *sans objet*
- **DON-41** `composant d'agenda (n'existe pas dans le kit)` : Les événements « toute la journée » sont dans une rangée fixe au-dessus de la grille ; ils ne mangent jamais la matinée. *sans objet*
- **DON-42** `lc-tree-table` : Un cran de retrait par niveau et un fin trait vertical sous chaque dossier ouvert. *en partie : tree-table.component.css:4,12-18 (retrait 20 px) ; aucun trait vertical*
- **DON-44** `lc-tree-table` : Tout au clavier dans un arbre : droite ouvre, gauche ferme, haut et bas changent de ligne. *fait : tree-table.component.ts:277-314 ; aria-level, aria-expanded (l.55-57)*
- **DON-45** `lc-tree-table` : Un grand dossier charge ses enfants à l'ouverture, avec des lignes squelettes ; le reste de l'arbre reste utilisable. *à coder*
- **DON-46** `lc-tree-table` : Un fichier glissé sur un dossier fermé l'ouvre après une courte pause. *à coder*

#### MSG — Messages : toasts, erreurs, pastilles et mots de l'interface

- **MSG-06** `lc-toast-outlet` : Quand le même message arrive deux fois, mettre à jour le toast existant avec un compteur au lieu d'en empiler un second. *à coder*
- **MSG-07** `lc-toast-outlet` : Un toast est toujours refermable : bouton de fermeture, glissement sur téléphone, pause au survol ; sinon c'est un dialogue. *en partie : kit toast-outlet.component.ts:31-33 (bouton), :21-22 (pause survol et focus) ; aucun glissement*
- **MSG-08** `lc-toast-outlet` : Chaque type de toast a une icône et un liseré de couleur à gauche : une teinte de fond seule ne suffit pas. Réussite : coche grise, liseré neutre (D736 q12). *fait : kit toast-outlet.component.ts:21, status-icons.ts:7-14, toast-outlet.component.css:33,46-56 (liseré de 4 px)*
- **MSG-09** `lc-error-state` : Typer l'erreur (saisie, réseau, serveur, droits) : chaque type a sa forme et son texte ; pas un dialogue « 500 » pour une faute de frappe. *en partie : kit error-state.component.ts:11-40 (un seul état générique) ; form-field.component.ts:35-59 (saisie sous le champ) ; aucun type réseau,…*
- **MSG-13** `lc-nav-item / lc-app-tabbar` : Un compteur de pastille plafonne à « 99+ » : la forme reste stable. Sur une icône de la barre d'onglets, la pastille est fixée au coin et l'icône ne bouge pas. Vaut pour la barre d'onglets du téléphone ; le compteur du menu reste un texte discret (n° 47, 82). *à coder*

#### ACT — Actions : annuler, danger, sélection, édition et glissement

- **ACT-06** `lc-confirm-dialog` : Le bouton destructeur n'est jamais à la place du bouton de confirmation habituel : la mémoire du geste clique à l'aveugle. Voir aussi : DESIGN.md, Actions et icônes, règle 2 « Jamais l'action principale » (pour le déclencheur seulement). **Non retenue (D738 q17)** : « Annuler à gauche, confirmation (error si destructif) à droite » reste la place des boutons ; D735 q14 fixe les verbes en miroir et le focus sur le bouton qui garde, ce qui évite le clic à l'aveugle. *en partie : kit confirm-dialog.component.ts:15-16 (Annuler à gauche, confirmation destructive en error à droite, à la place du bouton principal) ;…*
- **ACT-07** `lc-button` : Le rouge est un budget : seulement pour la destruction ; un bouton « Se déconnecter » en rouge banalise « Supprimer ». Voir aussi : DESIGN.md, Colors, La règle du rouge (dont l'exception du menu, n° 97) ; Do's and Don'ts (« error uniquement sur le bouton de confirmation »). *en partie : kit confirm-dialog.component.ts:16, button.component.ts:42,61 (error accepté sur n'importe quel bouton, aucun garde-fou) ; maquette :…*
- **ACT-09** `lc-table` : « Tout sélectionner » prend les lignes visibles et dit leur nombre ; un second geste propose « Sélectionner les 247 » (nombre mis à jour avec le filtre). *en partie : kit data/src/table/table.component.ts:55-57,255,276-285 (case d'en-tête = toutes les lignes) ; :189-191 selectAllHint ; :193 annonce…*
- **ACT-10** `lc-table` : Maj + clic sélectionne une plage de lignes. *à coder*
- **ACT-11** `lc-data-table` : La sélection survit au changement de page : elle vit dans l'état de l'application, pas dans les lignes affichées. *en partie : kit table.component.ts:255 (selection: model tenu par le parent) ; lc-data-table paginé sans sélection*
- **ACT-12** `lc-list-editor` : Un texte modifiable sur place le signale discrètement : crayon au survol, fond légèrement teinté. *en partie : kit list-editor.component.ts:229-231 (crayon toujours visible, pas au survol)*
- **ACT-13** `lc-list-editor` : Le passage du texte au champ ne bouge aucun pixel : même police, même taille, même marge, bordure transparente. *à coder*
- **ACT-14** `lc-list-editor` : Dans une édition sur place, Entrée valide et Échap annule ; la perte du focus suit une seule règle (enregistrer ou abandonner), la même partout. *en partie : kit list-editor.component.ts:168 (Entrée et Échap faits) ; aucun (blur) : le champ reste ouvert*
- **ACT-21** `lc-list-editor` : À la saisie d'un élément qu'on déplace, trois signaux : le curseur change, l'élément se soulève (ombre, et inclinaison d'environ 3° pour une carte de kanban), sa place d'origine est atténuée. *en partie : kit list-editor.component.css:72-78,194-201 (curseur, ombre shadow-3, place atténuée) ; aucune inclinaison*
- **ACT-22** `lc-list-editor` : La zone de dépôt parle d'abord : ligne d'insertion entre deux éléments, zone surlignée au-dessus d'un conteneur ; l'emplacement a la taille exacte de l'élément, la colonne s'ouvre une fois et rien d'autre ne bouge (pas un trait fin qui fait sauter les cartes). *en partie : kit list-editor.component.css:199-217 (emplacement à la taille de la ligne, voisines qui glissent) ; aucune ligne d'insertion ni surlignage*
- **ACT-23** `lc-list-editor` : Une liste structurée est aimantée aux lignes ou colonnes ; un canevas est libre : le mauvais choix fait lutter contre l'interface. *en partie : kit list-editor.component.ts:154 (cdkDragLockAxis="y")*
- **ACT-25** `lc-table (glissement de ligne, à créer)` : Le sens du glissement d'une ligne est un langage : vers la droite les actions sûres (archiver, marquer lu), vers la gauche les destructrices ; ne jamais les inverser. Voir aussi : DESIGN.md, Décisions du 2026-12-20, n° 78 (glisser une ligne sur téléphone révèle ses boutons) : le sens n'y est pas dit. *à coder*
- **ACT-26** `lc-table (glissement de ligne, à créer)` : Les gestes de glissement sont invisibles : au premier lancement, la première ligne s'entrouvre puis se referme pour les montrer. Voir aussi : DESIGN.md, Décisions du 2026-12-20, n° 78 : le geste est décidé, pas sa démonstration. **Non retenue (D738 q22)** : pas de geste caché, le ⋮ de chaque carte couvre les mêmes actions ; si le glissement du n° 78 est un jour codé, la démonstration serait à reposer sur rendus A et B (proposé ; n° 43 : mouvement réduit). *à coder*

#### ECR — Écrans types

- **ECR-53** `lc-file-upload` : Un envoi de fichier montre une progression honnête : pourcentage et temps restant estimé, pas une roue qui tourne. *en partie : forms/src/file-upload/file-upload.component.ts:120-125,234 ; barre de progression (role progressbar) et texte « Envoi en cours… 45 % »…*
- **ECR-54** `lc-file-upload` : Si un envoi échoue en cours de route, « Réessayer » est sur la ligne du fichier, qui reste : jamais repartir de zéro. *fait : forms/src/file-upload/file-upload.component.ts:126-135 ; ligne en erreur : message role alert + bouton « Réessayer » sur la ligne ; la…*
- **ECR-55** `lc-file-upload` : Une ligne de fichier envoyé prouve que c'est le bon : miniature (ou icône), nom, type et taille. *en partie : forms/src/file-upload/file-upload.component.ts:95-100,245 ; vignette si previewUrl fournie (sinon icône), nom, taille ; l'état en texte…*
- **ECR-56** `lc-file-upload` : Pour plusieurs fichiers : une ligne, une progression et un « Réessayer » chacun ; un échec ne bloque pas les autres ; un compteur global (« 2 sur 5, 1 en échec »). *en partie : forms/src/file-upload/file-upload.component.ts:94-135 ; une ligne par fichier, progression et « Réessayer » par ligne, une erreur ne…*
- **ECR-57** `lc-button (action Copier)` : Le bouton « Copier » change son icône en coche à l'instant de la copie, pendant 2 s, puis la rend ; l'annonce vocale dit « Copié ». Voir aussi : ../ui-kit/DESIGN.md, tableau « Actions et icônes », ligne « Copier » (icône copy puis check pendant 2 s, retour « Copié ») : écrite, pas codée. *à coder*
- **ECR-58** `directive de copie à créer (lc-button)` : « Copier » écrit la valeur brute dans le presse-papiers, pas le texte mis en forme (retours à la ligne, caractères invisibles). *à coder*
- **ECR-59** `directive de copie à créer` : Si l'API du presse-papiers échoue (origine non sécurisée), prévois un repli (sélectionner le texte) et un message : un bouton silencieux ment. *en partie : theme-builder/src/builder/theme-builder.component.ts:158-165 ; try/catch autour de navigator.clipboard.writeText, échec = message…*
- **ECR-61** `lc-message-thread` : Dans un fil de messages, pas d'heure sur chaque bulle : un séparateur quand le jour change, l'heure exacte au survol. *en partie : feedback/src/message-thread/message-thread-grouping.ts:101,108 ; séparateur de jour quand la date change (Aujourd'hui, Hier, date) ;…*
- **ECR-62** `lc-message-thread` : Un message envoyé apparaît tout de suite, l'état « envoyé » en fondu. En cas d'échec : « Réessayer » sur la bulle, jamais une roue. **Décidé (D738 q21)** : « Réessayer » de la bulle en rouge (`error`) ; ailleurs, « Réessayer » est inchangé (contour neutre). *en partie : feedback/src/message-thread/message-thread.component.ts:304-320 ; une bulle nouvelle (id nouveau) s'insère tout de suite avec une entrée…*
- **ECR-63** `lc-message-thread` : Un nouveau message arrive pendant la lecture : la liste ne saute pas ; un petit bouton (pas la pastille d'état) compte les nouveaux et ramène en bas. Ancrage en bas seulement si on y est déjà. *en partie : feedback/src/message-thread/message-thread.component.ts:270-288 ; mesure avant rendu : collé en bas (marge 2 px) = le fil suit ; sinon…*
- **ECR-64** `lc-message-thread` : Un indicateur de frappe apparaît dans le fil, là où arrivera le message, seulement pendant une frappe réelle ; il disparaît sans rien déplacer si la personne s'arrête sans envoyer. *à coder*
- **ECR-68** `lc-avatar` : Un avatar montre la photo, sinon les initiales, sinon une icône générique : jamais un carré cassé. *fait : src/lib/avatar/avatar.component.ts:17-23,48-49 ; photo (src), si absente ou en erreur de chargement (événement error) les initiales, si…*
- **ECR-69** `lc-avatar` : La couleur d'un avatar vient du nom ou de l'identifiant : même personne, même couleur partout et à chaque session. *fait : src/lib/avatar/avatar-helpers.ts:27-35 et avatar.component.ts:51-53 ; teinte 1 à 8 par hachage FNV-1a du nom (ou colorSeed, par ex. un…*
- **ECR-70** `lc-avatar` : Un avatar porte deux initiales ; une seule seulement en très petite taille. *en partie : src/lib/avatar/avatar-helpers.ts:14-23 ; deux initiales (premier et dernier mot), une seule pour un nom d'un seul mot ; pas de règle…*
- **ECR-71** `lc-avatar-group (à créer)` : Un groupe d'avatars se superpose, plafonné à trois visages puis « +5 ». *à coder*

## Vérifier la cohérence

La revue de conformité d'une application (`/impeccable critique`, `audit`) contrôle, écran rendu à 360, 768 et 1 280 px (1 024 px : à confirmer), par rapport à ce fichier :

1. **Icône** : chaque action du tableau utilise l'icône du registre indiquée, jamais un SVG ou une icône d'un autre jeu ; une même icône ne désigne pas deux actions sans texte.
2. **Style et taille** : `fillMode`, `themeColor` et `size` conformes ; une seule action `solid` par zone ; `error` seulement sur la confirmation d'une action à fort impact (D738 q16) et sur l'élément `destructive` d'un menu.
3. **Destructif, selon l'impact** : chaque action à fort impact (voir les deux listes) ouvre le dialogue de confirmation (règles 1 à 7) ; test au clavier : le focus initial est sur le bouton qui garde (« Annuler » si les verbes ne sont pas en miroir). Une suppression de ligne de saisie à faible impact s'exécute **sans** fenêtre, est annoncée et rend le focus à la ligne voisine : une confirmation y est un écart, comme son absence sur une action à fort impact.
4. **Nom accessible** : tout `iconOnly` a un `aria-label` verbe + objet ; le nom contient le texte visible ; aucun avertissement `[lcButton]` ni `[lc-icon]` en console.
5. **Libellés** : un verbe par action (voir le tableau), tous en français courant ; pas de libellé réécrit pour un texte du kit.
6. **Placement** : actions de ligne dans `lcCardActions`, actions de page dans `lcPageActions`, Annuler à gauche, Supprimer en dernier (en tête d'une page de détail : dernier du menu « Plus », D738 q18, voir K-10) ; réessayer via `lc-error-state`.
7. **Pas de doublon** : aucun composant d'application qui refait un composant du kit (dépliant, état d'erreur, confirmation) ; les écarts répétés ≥ 3 fois se proposent au kit.
8. **Tokens** : aucune couleur, taille ou durée en dur ; contrastes AA dans les deux thèmes.
9. **Fiches** : chaque élément posé suit sa fiche (`docs/fiches/`).

## Écarts constatés au 2026-11-14 (annexe temporaire)

Relevé en lecture seule (aucune application modifiée). À supprimer de ce fichier une fois corrigé. Gravité : **B** bloquant (action à fort impact sans confirmation), **R** recommandé. Reclassé le 2026-11-14 d'après la décision « confirmation selon l'impact » : supprimer un placement ou un prêt sans confirmation n'est plus un écart ; « Rétablir l'exemple » est supprimé d'Acheter ou louer (spec) mais reste un écart pour Crédit.

**finance-rent-vs-buy** (`frontend/projects/finance-rent-vs-buy-ui/src/lib/…`)
1. B · ui/presets-dialog.component.ts:35-43 : suppression d'un modèle (enregistré dans le profil, hors du formulaire en cours : fort impact) sans confirmation, en icône + texte `flat error` (les autres lignes : icône seule neutre) → icône seule `neutral` + confirmation.
2. R · ui/placement-list.component.ts:60-82 : boutons icône en `size` par défaut (credit : `small`) → `small` avec zone de 44 px.
3. R · ui/housing-question.component.ts:76 : « Réessayer » en bouton `small` sans icône dans un `lc-alert` → icône `rotate-ccw`, style de `lc-error-state`.
4. R · ui/question-shell.component.ts:41, pages/full-page.component.ts:19, pages/result-page.component.html:10 : « Retour », « Revenir… », « Modifier mes réponses » sans `chevron-left` ni `pencil`.
5. À prévoir (spec parcours Simple / Avancé) : « Revenir en Simple » avec réglages avancés modifiés = confirmation (fort impact).

**finance-credit** (`frontend/projects/finance-credit-ui/src/lib/…`)
1. B · pages/credit-page.component.html:15-23 : « Rétablir l'exemple » (efface toute la saisie : fort impact) sans confirmation.
2. R · ui/loan-list.component.ts:44 : Supprimer désactivé sans raison lisible → `aria-describedby` + note (modèle : `placement-list.component.ts:68`, « Il faut au moins un placement »).
3. R · ui/loan-list.component.ts:36,48 : nom accessible « Dupliquer/Supprimer le prêt <nom> » sans le numéro du titre visible « Prêt n : <nom> » → reprendre le titre.

**qa-platform** (`dashboard/src/app/…`)
1. R · shell/qa-shell.ts:134,146 : « Actualiser » en `rotate-ccw` → `refresh-cw` (`rotate-ccw` = réessayer, rétablir).
2. R · shared/qa-server-stopped.ts:47-59 : état d'erreur fait avec `lc-empty-state` et un « Réessayer » `solid` sans icône → `lc-error-state` (sortie `retry`) ; `:42` « Recharger la page » sans `refresh-cw`.
3. R · shell/qa-shell.ts:130 : `aria-label="Actualiser"` sans objet → « Actualiser les données ».
4. R · pages/repo/repo-page.ts:127-133, pages/repo/overview-tab.ts:66, pages/not-found/not-found-page.ts:20 : liens « Ouvrir la dernière exécution », « Voir l'exécution », « Retour à la vue globale » sans `arrow-right` / `chevron-left` ; `repo-page.ts:124` : `external-link` avant le texte (après).
5. À prévoir : le pilotage (Lancer / Arrêter) n'a pas encore de bouton ; appliquer `play` / `square` et la confirmation d'arrêt.

**finance-hub** (`frontend/src/app/…`)
1. R · shell/shell-layout.component.ts:60 : « Relancer » (solid `small`, sans icône) pour la même action que « Réessayer » (pages/startup/startup-gate.component.ts:48-54) → « Réessayer » + `rotate-ccw`.
2. R · pages/home/home-page.component.ts:52-58 : « Ouvrir » sans `arrow-right`.
3. R · pages/not-found/not-found-page.component.ts:12 : « Retour à l'accueil » sans `chevron-left`.

**finance-sdk, `scenario-bar` (affiché dans rent-vs-buy et credit, hors des quatre applications)**
1. R · scenarios/scenario-bar/scenario-bar.component.html:10-95 : six actions (Enregistrer, Enregistrer sous, Ouvrir, Exporter, Importer, Supprimer) en texte seul, sans `save`, `folder-open`, `download`, `upload`, `trash-2` ; la confirmation de suppression (`scenario-bar.component.ts:212`) est conforme et sert de modèle.

### Motifs à proposer au ui-kit

1. **Action à fort impact avec confirmation** (6 usages : modèle, scénario, rétablir (Crédit), retirer un dépôt (qa-platform), bientôt arrêter, revenir en Simple) : directive `[lcConfirm]` ou bouton `lc-delete-button` dans `overlay` (icône `trash-2`, `aria-label` construit depuis l'objet, `confirm` destructif, sortie `confirmed`, `disabledReason` relié par `aria-describedby`). La suppression à faible impact (placement, prêt) reste un bouton `trash-2` ordinaire, sans fenêtre.
2. **Libellés d'action** (tous les consommateurs) : groupe `LC_LABELS.actions` (`delete(objet)`, `edit`, `duplicate`, `add`, `export`, `import`, `refresh`, `back`, `previous`, `next`, `help`, `moreActions(objet)`) pour que les noms accessibles ne soient plus écrits à la main.
3. **Icône `circle-help`** à ajouter au registre, pour « Aide » (`info` en attendant).
4. **À surveiller (2 usages)** : barre « titre + Exporter en CSV » (tableau annuel, tableau d'amortissement) ; « Actualiser » qui passe en icône seule sous 768 px ; page « introuvable » (qa-platform, finance-hub) ; `rvb-disclosure` (rent-vs-buy) à comparer à `lc-disclosure`.
