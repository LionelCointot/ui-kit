---
name: ui-kit
description: Socle visuel et vocabulaire d'actions commun aux applications finance-credit, finance-rent-vs-buy, finance-hub et qa-platform : neutres chauds, un seul bleu d'action, statuts toujours en icône et en mot.
colors:
  # Valeurs résolues du thème `default` (clair). Source : packages/tokens/src/ref et sys/default.tokens.json. Le thème `dark` est réglé à part (voir Colors).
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
  error: "#d03b3b"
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
  on-surface-muted: "#52514e"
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
  button-outline-primary:
    backgroundColor: "transparent"
    textColor: "{colors.on-primary-container}"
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
    backgroundColor: "{colors.surface-raised}"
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
- Aucune information portée par la couleur seule : icône et mot toujours.
- Cibles tactiles de 44 px, focus visible partout (2 px, décalage 2 px ; collé au bord, décalage 0, sur les champs de saisie, et à l'intérieur sur les éléments de liste, de menu et d'onglet : choix de l'utilisateur du 2026-12-20, le code le fait déjà).
- **Le contour de focus ne s'affiche qu'au clavier**, jamais après un clic ou un appui du doigt, même quand le code remet le focus (fermeture d'une feuille, d'un menu, d'une fenêtre : le focus revient au déclencheur, sans contour) ; il suit la forme de l'élément (bouton rond, contour rond). `provideLcUiKit()` pose `data-lc-modality` sur `<html>` (`keyboard`, `mouse`, `touch`) et la feuille globale retire les contours sauf au clavier ; un champ de texte (cadres de champ, boîte de saisie de message compris) garde le sien à la souris, pour voir quel champ est actif, mais n'en a pas au doigt : le curseur et le clavier du téléphone suffisent (Messages d'iOS), y compris pendant la frappe, car le clavier à l'écran ne repasse pas en « clavier » (seuls Tab et Échap le font). L'état invalide (bordure) reste visible. Sans l'attribut, `:focus-visible` du navigateur décide seul. Jamais de contour sur `:focus` seul.
- Un seul jeu d'icônes (Lucide, registre `lc-icon`) ; un seul vocabulaire d'actions (voir « Actions et icônes »).

## Colors

Palette de rôles du ui-kit, à trois couches (`--lc-ref-*` réservées aux thèmes, `--lc-sys-*` pour les rôles, `--lc-<composant>-*` pour les composants).

### Primary
- **Bleu de confiance** (`#1c5cab`, `--lc-sys-color-primary` ; sombre `#6da7ec`) : action principale, onglet et entrée de navigation actifs, curseur. Texte `#ffffff` dessus.
- **Bleu pâle** (`#cde2fb`, `--lc-sys-color-primary-container`) : sélection, alerte d'information.

### Secondary
- **Graphite** (`#383835`, `--lc-sys-color-secondary` ; rôle `neutral` `#52514e`) : actions secondaires et plates en `themeColor="neutral"`.

### Status
- **Vert posé** (`#006300`), **ambre** (`#fab219`, texte `#5c3c00` sur `#fdf0d0`), **rouge** (`#d03b3b`), **bleu info** (`#256abf`), **violet** (`highlight`, `#6250d6`, pour l'instable ou la mise en relief) : alertes, badges, erreurs de champ. Icônes fixes dans `LC_STATUS_ICONS` : `info`, `circle-check`, `triangle-alert`, `circle-x`, `activity`, `minus` (neutre).

### Neutral
- **Papier** (`#f9f9f7`, fond de page), **surface** (`#fcfcfb`), **surface relevée** (`#ffffff`, cartes et champs), **surface enfoncée** (`#f0efec`, en-têtes de tableau).
- **Encre** (`#0b0b0b`), **encre atténuée** (`#52514e`), **encre discrète** (`#6b6a66`).
- **Filet** (`#e1e0d9`) et **filet fort** (`#898781`, bordures de contrôles, ≥ 3:1).
- **Anneau de focus** (`#2a78d6` ; sombre `#6da7ec`).
- Thème `dark` : fond `#0d0d0d`, surface `#1a1a19`, relevée `#232322`, encre `#f0efec`, erreur `#e66767`.

### Named Rules
**La règle du seul accent.** Le bleu d'action couvre moins de 10 % de l'écran ; une couleur de statut ne sert jamais de couleur de série de graphique.
**La règle du rouge.** Le rouge (`error`) signale un échec ou le bouton de confirmation d'une action destructive à fort impact, jamais une simple option ni un bouton déclencheur. Seule exception, l'élément `destructive` d'un menu (« Supprimer ») s'écrit en rouge, pour qu'on le repère avant de cliquer (choix de l'utilisateur du 2026-12-20, le code le fait déjà : `menu-item.component.css:34-36`).

## Typography

**Police :** pile système (`--lc-sys-font-family-base`), sans police externe (usage hors ligne) ; **monospace** `--lc-sys-font-family-mono` pour SHA, chemins, journaux.

### Hierarchy
- **Display** (600, 1,875 rem, 1,25) : valeur de KPI (`lc-kpi-card`), chiffres proportionnels.
- **Headline** (600, 1,5 rem, 1,25) : `<h1>` de `lc-page`, un par écran.
- **Title** (600, 1,125 rem, 1,25) : titres de carte (`lc-card-header`) et de section.
- Le titre du `lcPageHeader` en en-tête compact prend le rôle Title (1,125 rem, `sys.font.size.lg`), celui des titres de carte : il n'est jamais plus petit qu'un titre de carte, sans jeton à régler.
- **Body** (400, 1 rem, 1,5) : texte courant et champs ; mesure ≤ 75 ch.
- **Label** (500, 0,875 rem, 1,5) : libellés de champs, aides, légendes ; `xs` (0,75 rem) pour badges et axes, jamais en dessous.
- Chiffres **tabulaires** (`font-numeric-tabular`) dans tableaux, axes et champs numériques ; proportionnels dans les phrases et les KPI.

### Named Rules
**La règle du plancher.** Aucun texte sous 12 px ; aucun texte d'information sous 14 px hors axes et légendes.

## Layout

**Grille d'espacement** (spec `docs/specs/2026-12-grille-d-espacement.md`, décision de l'utilisateur du 2026-12-09) : une seule échelle, 0, 4, 8, 16, 24, 32, 48, 64 px (`space-0`, `-1`, `-2`, `-4`, `-6`, `-8`, `-12`, `-16`), et rien d'autre : ni 12, ni 20, ni 40, ni une valeur en dur. Trois rôles d'abord : `space-tight` (8) entre éléments d'un même groupe, `space-default` (16) entre groupes et à l'intérieur d'un contrôle (l'intérieur d'une carte prend 24, `space-6` : défaut de `lc-card`, n° 15 et 87 des décisions du 2026-12-20), `space-section` (32) entre sections ; le reste de l'échelle seulement quand aucun rôle ne convient (4 pour un écart minime, 24 pour une grande carte, 48 et 64 pour les marges de page). Une taille (largeur, hauteur, diamètre) n'est pas un écart : elle garde sa valeur et n'emprunte pas un jeton d'espacement. Contrôle : `npx lc-tokens spacing <dossier>` échoue sur tout écart hors échelle et propose le cran (12 → 8 ou 16, 20 → 16 ou 24, 40 → 32 ou 48) ; dans le kit, `tools/qa/espacements.static.test.mjs`. Gouttière 16 px. Cibles ≥ 44 px (`control-height-md` ; `small` 36 px garde une zone cliquable de 44 px par pseudo-élément, `large` 52 px). Grille `lc-grid` (colonnes par point de rupture), `lc-stack` pour les rangées d'actions (`gap` `space-tight`). Coque `lc-app-shell` : navigation 16 rem (4,5 rem repliée), tiroir sous 1024 px. Vérifier à 360, 768 et 1280 px, sans défilement horizontal de page.

## Elevation & Depth

Hybride, **tonal d'abord** : `background` < `surface` < `surface-raised` + filet `border` 1 px. Pas d'ombre au repos sur les cartes imbriquées.

### Shadow Vocabulary
- **Relevé** (`--lc-sys-shadow-1`) : bande collante, et cartes aujourd'hui (décision n° 2 du 2026-12-20 : cartes à plat, sans ombre au repos).
- **Menu** (`shadow-3`) : menus, combobox, info-bulles, tiroir.
- **Dialogue** (`shadow-4`).

### Named Rules
**La règle du plat au repos.** Une ombre signale une couche, jamais une décoration ; aucune ombre colorée. Le kit est plat par défaut : aucun flou d'arrière-plan, aucun dégradé. Un thème peut déclarer une matière (verre) pour le cadre, les contenus ou les couches, à condition de passer le contrôle de contraste ; champs, pastilles, filets, anneau de focus et en-têtes collants restent pleins, et tout redevient plein sur demande de la personne.

## Shapes

`md` (8 px) boutons et champs ; `lg` (12 px) cartes, KPI, dialogues ; `sm` (4 px) badges et marques ; `full` pastilles et poignées. Bordure 1 px (`border-width-thin`), 2 px pour l'anneau de focus et la sélection (`thick`). Icônes Lucide 24 × 24, trait 2 aujourd'hui (décision n° 9 du 2026-12-20 : trait selon la graisse du texte), `currentColor`, tailles 16 / 20 / 24 px (`--lc-sys-icon-size-sm|md|lg`).

### Named Rules
**La règle des coins concentriques.** Une boîte dans une autre a pour rayon celui de la boîte qui la contient moins l'écart qui les sépare (cadre plus marge), jamais négatif : pastille de la barre d'onglets, boîte de saisie dans son pied flottant, anneau de focus, bouton rond dans le coin d'une boîte. Un élément qui grandit (zone de saisie sur plusieurs lignes) borne son rayon à la moitié de sa hauteur sur une ligne : pilule sur une ligne, coins constants ensuite, boutons du bas dans le coin. Un thème qui demande un rayon « plein » (`9999px`) reçoit cette borne. Un élément qui touche le bord de l'écran compte la zone sûre une seule fois ; l'écart au-dessus d'elle se règle par un jeton (`message-thread.foot-offset`, `tabbar.offset`), et la part de la zone sûre qu'il peut recouvrir par un seul jeton système, `sys.safe-area.overlap` (défaut 0). Les rayons intérieurs (éléments de menu, pastille de la barre d'onglets) se calculent, sans jeton : on règle le rayon du contenant (`menu.radius`, `tabbar.radius`).

## Components

Tous les composants viennent du ui-kit ; une application ne redéfinit ni un token ni un composant du kit : elle l'étend dans le kit.

### Boutons (`button[lcButton]`, `a[lcButton]`)
- **Remplissage (`fillMode`) :** `solid` = action principale (une par zone) ; `outline` = actions secondaires visibles ; `flat` = actions de ligne, d'en-tête de carte, tertiaires.
- **Couleur (`themeColor`) :** `primary` par défaut ; `neutral` pour les actions de ligne et de barre ; `error` **uniquement** pour le bouton de confirmation d'une action destructive.
- **États :** survol et appui par mélange de `--_fg` (8 % et 12 %) ; désactivé 38 % ; `loading` = `aria-busy`, clics ignorés, largeur conservée.
- **Bouton icône seule :** `iconOnly` + `aria-label` obligatoire (avertissement en dev) ; `lcTooltip` du même texte quand l'icône n'est pas évidente.
- **Taille :** `medium` (44 px) par défaut ; `small` pour les actions de ligne, d'en-tête de carte et de barre d'outils dense.
- **Icône + texte :** icône à gauche pour une action (`plus`, `download`, `save`…), à droite pour une direction (`arrow-right`, `chevron-right`, `chevron-down` d'un menu).

### Cartes et en-têtes
`lc-card` (surface relevée, filet, 12 px) ; `lc-card-header` avec `[lcCardActions]` pour les actions de l'objet ; `lc-page` avec `[lcPageActions]` pour les actions de page et `[lcPageToolbar]` pour la barre d'outils.

### Champs
`lc-form-field` (libellé au-dessus, aide et erreur dessous avec icône) ; contrôles de `forms`. Bordure `border-strong`, hauteur 44 px. Dans l'en-tête de `lc-app-shell` en couleurs locales, le texte grisé d'un `lcInput` prend le texte discret de l'en-tête (`header-color-muted`, déjà contrôlé à 4,5 par `lc-tokens check`), pas le texte très discret de la page.

### Dialogues et menus
`lc-dialog` (via `LcDialogService.open`) : titre, contenu, pied d'actions (`[lcDialogActions]`, action principale à droite). `LcDialogService.confirm({ destructive: true })` (actions à fort impact seulement) : `role="alertdialog"`, bouton **Annuler** (outline neutre) à gauche et reçoit le focus initial (à coder : aujourd'hui le focus va à la fenêtre, décision n° 80 du 2026-12-20), bouton de confirmation (`error` si destructif) à droite, pas de croix. `lc-menu` + `button[lcMenuItem]` (`icon`, `destructive`, `lc-divider`).

### Retours d'état
`lc-alert`, `lc-toast-outlet`, `lc-error-state` (icône `circle-alert`, bouton « Réessayer »), `lc-empty-state`, `lc-skeleton`, `lc-spinner`, `lc-badge` avec `status`.

## Do's and Don'ts

### Do:
- **Do** prendre l'icône, le style et le nom d'une action dans le tableau « Actions et icônes ».
- **Do** donner à chaque état un texte et une icône ; formater en français (`85,41 %`, signe moins U+2212, dates locales).
- **Do** confirmer selon l'impact (voir « Confirmation selon l'impact ») : sans fenêtre pour une ligne de saisie, par `lc-dialog` pour le reste.
- **Do** laisser le focus à un endroit logique après une suppression ou une fermeture (ligne voisine, titre de la liste, déclencheur).

### Don't:
- **Don't** utiliser deux icônes pour la même action, ni la même icône pour deux actions sans texte visible.
- **Don't** utiliser `themeColor="error"` ailleurs que sur le bouton de confirmation d'une action à fort impact, ni un second accent, un dégradé, une ombre décorative (hors thème qui déclare une matière).
- **Don't** laisser un bouton icône sans nom accessible ; un bouton désactivé sans raison lisible.
- **Don't** écrire de couleur, taille ou durée en dur ; ne pas utiliser `innerHTML` pour des contenus non fiables.
- **Don't** écrire de durée ni de courbe de mouvement en dur : elles viennent des rôles `--lc-sys-duration-*` et `--lc-sys-easing-*`. Le mouvement n'ajoute jamais d'information, il montre d'où vient et où va un élément ; avec `prefers-reduced-motion`, aucune animation aujourd'hui (décision n° 43 du 2026-12-20 : un fondu de 200 ms, sans glissement).
- **Texte coupé qui défile** (`lcTruncate`, titre de `lcPageHeader`) : vitesse constante, jamais de retour instantané. Trois modes : `once` (aller puis retour sans pause au bout), `back-and-forth` (pause au bout ; défaut du titre), `loop` (continu, un clic ou un toucher l'arrête et le relance ; défaut de `lcTruncate`). Réglage par le thème (`sys.text-scroll.*`, `page-header.title-scroll-*`, `truncate.*` : mode, vitesse en px/s, pause ; défauts 40 px/s et 1,5 s) ou par l'élément (`[lcTruncate]="{ mode: 'once' }"`). Déclencheur de `lcTruncate` (`truncate.trigger`, ou `{ trigger }`) : `hover` (survol et focus) `visible` (défile tant que le texte est visible à l'écran, sans pointeur) ou `auto` (défaut : survol et focus de la zone avec un pointeur fin, sinon un seul passage à l'apparition sur téléphone). Mouvement réduit : rien ne bouge.
- **Don't** animer `lc-badge [status]`, `lc-tooltip` ou le survol d'une ligne : ils changent d'un coup, exprès, pour ne pas distraire d'une information importante. La sélection d'une date, elle, apparaît en fondu (`--lc-calendar-duration`), sans mouvement (choix de l'utilisateur du 2026-12-20, le code le fait déjà : `ui-angular.css:792,879,1020`).
- **Exception** : le point « live » (`.lc-pulse`) boucle sans fin : il est décoratif, jamais seul porteur d'information, et le mouvement réduit l'arrête (WCAG 2.2.2).

## Actions et icônes

Source unique du vocabulaire d'actions. Icônes du registre `packages/angular/src/lib/icon/default-icons.ts` (`<lc-icon name="…" />`) ; une icône absente du registre s'ajoute au registre du kit (`tools/generate-icons.mjs`), jamais dans une application.

### Tableau de référence

« Icône seule » = `iconOnly` + `aria-label` ; « Icône + texte » = icône puis libellé visible. `<objet>` = nom de l'objet tel qu'affiché (ex. « Prêt 2 : Principal ») ; le nom accessible le répète.

| Action | Icône | Style de bouton | Libellé visible · nom accessible | Confirmation | Forme et lieu |
|---|---|---|---|---|---|
| Supprimer une ligne de saisie (**faible impact**) | `trash-2` | `flat` `neutral` `small` | « Supprimer le/la <objet> » | **Non** : immédiat, annonce « <Objet> supprimé » et focus sur la ligne voisine | Icône seule quand c'est la seule action de la ligne ou de l'en-tête de carte (`lcCardActions`) ; s'il y a plusieurs actions, dernier item du menu « Autres actions » |
| Supprimer, retirer, réinitialiser (**fort impact**) | `trash-2` (réinitialiser : voir « Rétablir ») | `flat` `neutral` `small` ; confirmation en `solid` `error` | « Supprimer le/la <objet> » (confirmation : titre « Supprimer <objet> », bouton « Supprimer ») | **Oui**, `lc-dialog` (`confirm`, `destructive`) | Icône seule quand c'est la seule action ; s'il y a plusieurs actions, dernier item du menu « Autres actions » ; même place que la suppression à faible impact |
| Retirer (d'une sélection, d'un filtre, d'une liste sans détruire la source) | `x` | `flat` `neutral` `small` | « Retirer <objet> » | Non (réversible : on peut le ré-ajouter) | Icône seule, dans la puce ou la ligne concernée |
| Ajouter | `plus` | `outline` `primary` ; `solid` seulement si c'est l'action principale de l'écran vide | « Ajouter un/une <objet> » | Non | Icône + texte, **sous** la liste, à gauche ; dans `lcEmptyActions` si la liste est vide. Menu de choix : `chevron-down` après le texte |
| Modifier | `pencil` | `flat` `neutral` `small` (ligne) ; `outline` (page) | « Modifier <objet> » | Non | Icône seule en ligne ou en en-tête de carte ; icône + texte en action de page |
| Dupliquer | `copy` | `flat` `neutral` `small` | « Dupliquer <objet> » | Non | Icône seule en ligne ; `lcMenuItem icon="copy"` « Dupliquer » si la ligne a ≥ 2 actions non destructives |
| Annuler (abandonner une saisie ou un dialogue) | aucune | `outline` `neutral` | « Annuler » | Non | Texte seul, à gauche de l'action principale, pied de dialogue ou de formulaire |
| Fermer | `x` | `flat` `neutral` `small` | « Fermer » (`LC_LABELS.close`) | Non | Icône seule en haut à droite (dialogue, alerte, toast : déjà fournie par le kit). Seul bouton d'un pied de dialogue : texte « Fermer » en `solid` |
| Enregistrer | `save` | `solid` `primary` ; « Enregistrer sous » : `outline` | « Enregistrer » · « Enregistrer sous » | Non | Icône + texte, action principale d'un formulaire ou d'une barre d'actions |
| Exporter | `download` | `outline` `primary` | « Exporter en <format> » (ex. « Exporter en CSV ») | Non | Icône + texte, en-tête du tableau ou de la section exportée (barre d'actions) |
| Importer | `upload` | `outline` `primary` | « Importer » (« Importer un fichier ») | **Oui si** l'import remplace la saisie en cours (bouton « Remplacer ») | Icône + texte, barre d'actions |
| Copier | `copy` → `check` pendant 2 s | `flat` `neutral` `small` | « Copier <objet> » · retour « Copié » (statut lu) | Non | Icône seule contre la valeur (SHA) ; icône + texte dans une barre (« Copier le journal ») |
| Réessayer | `rotate-ccw` | `outline` `neutral` | « Réessayer » | Non | Icône + texte, dans `lc-error-state` (sortie `retry`), jamais un bouton isolé |
| Rétablir (valeurs par défaut, exemple) | `rotate-ccw` | `flat` `neutral` | « Rétablir <ce qui> » (ex. « Rétablir l'exemple ») | **Oui** (fort impact : efface plusieurs réglages), bouton « Rétablir » | Icône + texte, en-tête de page ou de section |
| Ouvrir le détail (panneau, dialogue, tiroir) | aucune | `flat` `primary` ou `outline` `small` | « Voir le détail » · « Voir le détail de <objet> » | Non | Texte seul, en fin de ligne |
| Aller vers (autre écran) | `arrow-right` après le texte | `<a lcButton>` : `solid` si CTA de la carte, sinon `flat` `primary` | « Ouvrir <objet> », « Voir <destination> » | Non | Icône + texte, fin de carte ou de ligne |
| Lien externe | `external-link` après le texte | `<a lcButton>` `flat` `neutral`, `target="_blank"` | « <Destination> » (le kit ajoute `rel`) | Non | Icône + texte, en-tête de carte |
| Retour · Précédent · Suivant | `chevron-left` avant · `chevron-left` avant · `chevron-right` après | `outline` (retour) ; `flat` `neutral` (précédent, suivant) | « Retour » · « <Objet> précédent » · « <Objet> suivant » | Non | Icône + texte ; retour à gauche du pied de formulaire, précédent et suivant en en-tête de page |
| Déplier / replier (carte, section, panneau) | `chevron-down` replié → `chevron-up` déplié | l'en-tête entier est le bouton (`aria-expanded`, `aria-controls`) | titre de la carte | Non | Icône à gauche du titre (`lc-card collapsible` ; cartes de `lc-table` en mode `cards`) |
| Déplier / replier (ligne, groupe, arbre, volet) | `chevron-right` replié → `chevron-down` déplié | idem | « Déplier le groupe <nom> » / « Replier le groupe <nom> » | Non | Icône à gauche (lignes de groupe de `lc-table`, `lc-tree-table`, `lc-nav-group`, `lc-disclosure`) |
| Autres actions (menu) | `ellipsis-vertical` | `flat` `neutral` `small`, `lcMenuTriggerFor` | « Autres actions pour <objet> » | Non | Icône seule. **Une seule action : on affiche l'action ; plusieurs : on affiche seulement ce menu, jamais le menu et une action côte à côte** (décision de l'utilisateur du 2026-12-03). Le menu contient alors toutes les actions (items avec icône), Supprimer en dernier, en item `destructive` |
| Lancer | `play` | `solid` `primary` | « Lancer <objet> » (« Lancer les tests ») | Non | Icône + texte, en-tête de page ou barre d'actions |
| Arrêter | `square` | `outline` `neutral` ; confirmation en `solid` `error` | « Arrêter <objet> » | **Oui** si l'arrêt perd du travail en cours (bouton « Arrêter ») | Icône + texte, **à la place de** « Lancer » pendant l'exécution (même position) |
| Rafraîchir | `refresh-cw` | `outline` `neutral` | « Actualiser » · « Actualiser <les données> » | Non | Icône + texte ; icône seule + `lcTooltip` sous 768 px |
| Aide | `info` en attendant `circle-help` (**à ajouter au registre** ; bascule dès qu'il est livré) | `flat` `neutral` `small` | « Aide : <sujet> » | Non | Icône seule à côté du libellé du champ ou du titre ; ouvre une info-bulle (courte) ou un dialogue (longue) |
| Continuer (étape suivante d'un parcours) | `chevron-right` après | `solid` `primary` (la seule par écran) | « Continuer » | Non | Icône + texte, pied du parcours, à droite de « Retour » |
| Aller à une section (même page) | `arrow-down` après | carte-lien ou `outline` `primary` | « Aller à <section> » (ex. « Aller au rapport détaillé ») | Non | Icône + texte ; défile puis place le focus sur le titre de la section |
| Gérer <objets> (ouvre la liste de ses objets enregistrés) | `settings` avant | `flat` `neutral` | « Gérer <objets> » (ex. « Gérer mes modèles ») | Non (la suppression, dans le dialogue, suit « Supprimer ») | Icône + texte, sous la liste concernée |
| Essayer (calculer avec une autre valeur, sans rien changer d'autre) | `calculator` avant | `outline` `primary` | « Essayer <valeur> » (ex. « Essayer avec 20 ans ») | Non | Icône + texte, dans le message qui propose la valeur. `calculator` car l'action recalcule ; `play` reste réservé à « Lancer » |
| Revenir à <valeur> (annuler un essai ou un import, une seule valeur) | `rotate-ccw` avant | `flat` `neutral` | « Revenir à <valeur> » (ex. « Revenir à 25 ans ») | Non (réversible, une seule valeur) | Icône + texte, à côté de la valeur. Même icône que « Rétablir » mais sans confirmation : « Rétablir » touche plusieurs réglages |

Libellés : verbe à l'infinitif, pas de point, **un seul verbe par action** (« Réessayer », jamais « Relancer » pour la même chose ; « Supprimer », jamais « Effacer » ou « Retirer » pour une donnée détruite). Les libellés internes des composants viennent de `LC_LABELS` ; une application ne les réécrit pas.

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

En cas de doute, confirmer. Une action à faible impact reste annoncée (règle 7) et jamais en `error`.

### Règles de placement des actions destructives

1. **Fort impact : jamais seule sans confirmation.** Supprimer un enregistrement, rétablir plusieurs réglages, importer en remplaçant, arrêter une tâche qui perd du travail passent par `LcDialogService.confirm({ destructive: true })`. Faible impact : aucune fenêtre (voir ci-dessus).
2. **Jamais l'action principale.** Le déclencheur est `flat` ou `outline` en `neutral`, jamais `solid`, jamais `error`. Le rouge n'apparaît que sur le bouton de confirmation et sur l'élément `destructive` d'un menu (voir « La règle du rouge »).
3. **Dernière position, séparée.** Dans une ligne ou un en-tête de carte : actions non destructives d'abord (`⋮` ou icône), Supprimer à l'extrémité. Dans un pied de dialogue : Annuler à gauche, confirmation à droite. Dans un menu : `lcMenuItem destructive` en dernier, après un `lc-divider`.
4. **Focus initial sur l'option sûre.** Le dialogue de confirmation s'ouvre avec le focus sur « Annuler » (à coder : décision n° 80 du 2026-12-20) (ordre des boutons, croix masquée) ; un dialogue personnalisé reproduit cet ordre. Échap annule.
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

Choix de l'utilisateur sur des rendus comparés au code du kit (règles tirées de vidéos de design d'interface, des règles d'Apple et des textes du kit et de Syndeo). Trace complète, avec la preuve de chaque rendu : dépôt syndeo, `docs/documentation/notes/regles-ui-designmotionhq-2026-12-19/choix-2026-12-20.md` (« n° » ci-dessous = numéro du choix). **Rien de cette section n'est encore dans le code, sauf la partie « Gardé tel quel »** : tant qu'une décision n'est pas codée, le code fait foi et un écran ne la suppose pas faite. Chaque décision passe par le workflow du kit (spec, puis code) ; un composant reste générique (durées, seuils et libellés sont des réglages). État du code relevé sur `main` b45db2d. Les renvois à `theme-default.css`, `theme-dark.css` et `lc-tokens.css` visent les feuilles générées par `packages/tokens` (absentes du dépôt) : leurs sources sont dans `packages/tokens/src` (`sys/*.tokens.json`, `components/*.tokens.json`).

Les règles d'écran qui ne dépendent pas d'un composant (composition, textes, ordre des actions) sont dans le skill commun `common-ui-rules` (dépôt project-template). Le reste de cette section dit seulement ce que les composants et les thèmes du kit doivent faire.

**À confirmer avant de coder** (touchent l'identité du kit et toutes les applications) : n° 22 (gris teintés de l'accent au lieu des neutres chauds), n° 4 (ombres teintées), n° 17 à 19 (tailles de titre ; 24 ou 25 px à trancher), n° 12 et 14 (marges de 48 px).

### Thèmes (`default`, `dark`)
- **n° 2 Cartes à plat.** `lc-card` : cadre fin, pas d'ombre au repos ; l'ombre reste aux couches (menus, dialogues). Aujourd'hui : `elevation` 1 par défaut (`card.component.ts:48`), filet intérieur et ombre (`card.component.css:15-17`) ; `elevation` 0 sait déjà le faire.
- **n° 4 Couleur des ombres.** Teinte du fond de page, environ 8 %. Aujourd'hui : noir neutre `rgba(11,11,11,…)` (`theme-default.css:17-20`).
- **n° 8 Filets en sombre.** Tous les traits en blanc à 8 %. Aujourd'hui : cartes en blanc 8 %, tableaux en gris plein `#2c2c2a` (`theme-dark.css:10` et `:84`).
- **n° 20 Graisse en sombre.** Texte courant 400 en clair, 300 en sombre. Aujourd'hui : 400 dans les deux (`sys/dark.tokens.json:232-247`). La pile système n'a pas toujours de 300 : le thème qui veut ce rendu charge une police qui l'a.
- **n° 21 Gris voisins.** Carte de la couleur du fond, un seul gris de texte secondaire (deux gris : identiques ou au moins 15 points de clarté d'écart). Aujourd'hui : fond et carte à 2 points, deux gris de texte à 10 points (`theme-default.css:77-84`).
- **n° 22 Gris teintés de l'accent** (environ 4 % de sa teinte) au lieu de gris chauds. Aujourd'hui : neutres de teinte 45 à 60° (`lc-tokens.css:6-21`).
- **n° 24 Contraste renforcé.** Clair et sombre ont chacun une variante à contraste renforcé (`prefers-contrast: more`). Aujourd'hui : aucune ; `more` ne fait que retirer le flou et la transparence.
- **n° 86 Rayon des cartes : 12 px** (`lg`), comme le dit « Shapes ». Aujourd'hui : 16 px (`card.component.css:6` lit `radius-xl` ; `card.tokens.json:3-5`).
- **n° 95 Libellé de la barre d'onglets : 12 px au moins**, le plancher du kit. Aujourd'hui : 11 px (`--lc-tabbar-label-size`, source `tokens/src/components/motion.tokens.json:54`).

### Texte
- **n° 19 Échelle unique de rapport 1,25** au-dessus de 16 px (20, 25, 31, 39). Aujourd'hui : sept tailles, rapports de 1,11 à 1,25 (`lc-tokens.css:105-111`).
- **n° 17 et 18 Titres de carte et de barre de page à 24 px** sur un texte de 16 (rôle Title). Aujourd'hui : 18 px (`card-header.component.css:15-20`, `ui-angular.css:378-387`). Avec l'échelle du n° 19, le cran voisin est 25 : à trancher.

### Mise en page
- **n° 12 Marges de page : 48 px tout autour** sur grand écran (`lc-page`, coque). Aujourd'hui : 24 px en haut et en bas, 16 sur les côtés (`page.component.css:6-8`). La largeur maximale du contenu reste à décider.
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
- **n° 73 Zone de dépôt pendant le survol** : bordure, halo, « Relâcher pour envoyer », nom et taille du fichier. Aujourd'hui : bordure et fond seulement (`file-upload.component.css:47-58`).
- **n° 99 Cibles de 44 px partout**, croix des alertes et des toasts et jours du calendrier compris. Aujourd'hui : croix à 36 px (`alert.component.css:66-67`, `toast-outlet.component.css:73,92`), jour à 40 px (`--lc-calendar-cell-size`).
- **n° 96 Ctrl K (⌘ K) ouvre la recherche et la palette de commandes.** Aujourd'hui : ni palette ni raccourci dans le kit.
- **n° 69 Appui maintenu** : composant générique (durée, icône, libellé réglables), anneau qui se remplit, relâcher avant annule ; 300 ms pour retirer un élément qu'on retire souvent. Aujourd'hui : absent.
- **n° 78 Glisser une ligne sur téléphone révèle ses boutons** (glissement long : seuil d'action). Aujourd'hui : absent.

### Navigation, listes et tableaux
- **n° 82 Compteur d'une entrée de menu (`lcNavItem`) en texte muet**, sans pastille ; menu replié : un point. Le rouge seulement pour ce qui demande une décision, un point pour « ça a changé » (règle n° 47 de `common-ui-rules`). Aujourd'hui : pastille grise, rien quand replié (`nav-item.component.css:62-79`).
- **n° 42 et 98 Une seule flèche qui tourne d'un quart de tour** : `chevron-right` replié, vers le bas déplié, pour l'arbre, les groupes de tableau, le volet et la carte repliable ; jamais d'icône remplacée. Aujourd'hui : icône remplacée (`tree-table.component.ts:64`, `table.component.ts:98`), demi-tour (`disclosure.component.css:64-71`, et le tableau « Actions et icônes » dit `chevron-down` → `chevron-up`) ; seul `nav-group` fait le quart de tour. Ce tableau change avec le code.
- **n° 5 Tableau : pas de trait sous la dernière ligne** (le cadre suffit). Aujourd'hui : `table.component.css:59` ; `lc-data-table` le fait déjà.
- **n° 6 Liste de définitions : pas de trait après la dernière ligne.** Aujourd'hui : `description-list.component.css:20`.
- **n° 52 Trois densités de tableau : lignes de 56, 48 et 40 px**, la taille du texte suivant la ligne. Aujourd'hui : deux, seule la marge change (`table.component.ts:242`) ; `lc-data-table` n'en a pas.
- **n° 53 Flèche de tri seulement sur la colonne triée.** Aujourd'hui : double flèche estompée sur chaque colonne triable (`table-shared.ts:17-19`).
- **n° 50 État dans une liste : petit point coloré et mot**, sans fond ; `lc-badge` reste pour ce qui doit ressortir. Aujourd'hui : pas de point d'état dans le kit, seulement la pastille.
- **n° 65 Une feuille ouverte depuis une feuille remplace son contenu**, avec une flèche de retour ; jamais deux feuilles ou deux dialogues empilés. Aujourd'hui : empilées (`dialog.service.ts:44-49`).
- **n° 80 Confirmation : le focus clavier démarre sur « Annuler »** (l'option qui ne détruit rien), (ou le bouton qui garde, quand les boutons sont en miroir : « Garder la clé »), comme le disent « Dialogues et menus » et la règle de placement. Aujourd'hui : sur la fenêtre (`dialog.service.ts:107-109` ; pas de `lcDialogInitialFocus` dans `confirm-dialog.component.ts:15-16`).

### Messages et retours
- **n° 51 Durée d'un toast selon le texte** : 4 s plus 1 s par 10 mots, 7 s pour un avertissement, l'erreur reste. Aujourd'hui : 5 s pour tous (`toast.service.ts:19`).
- **n° 66 Toasts en pile, le plus récent devant**, trois au plus. Aujourd'hui : colonne, le plus récent en bas (`toast-outlet.component.css:8-10`).
- **n° 60 Fil de messages** : un groupe par expéditeur tant que moins de 2 min séparent ses messages, 4 px entre bulles, 16 px entre groupes. Aujourd'hui : 5 min (`message-thread-grouping.ts:6`), 8 px entre bulles.
- **n° 61 Présence en ligne : un anneau vert autour de l'avatar**, doublé d'un libellé accessible ; tailles 24, 32 et 40 px. Aujourd'hui : rien ; avatars de 32, 40 et 48 px.

### Mouvement
- **n° 40 Menu latéral (tiroir) : 280 ms à l'ouverture, 200 ms à la fermeture.** Aujourd'hui : 500 et 250 ms (`app-shell.component.css:143-160`).
- **n° 41 Secousse d'un champ en erreur : 650 ms qui s'amortit.** Aujourd'hui : 250 ms sèche, ±4 px (`motion.css:480-495`).
- **n° 43 Mouvement réduit : fondu de 200 ms, sans glissement**, au lieu de tout couper. Aujourd'hui : toute animation à 0,01 ms (`tokens/src/base.css`). Le point « live » s'arrête toujours.
- **n° 44 Squelette : un reflet le traverse**, au lieu de pulser. Aujourd'hui : pulsation de 1,5 s (`skeleton.component.css:10-14`).
- **n° 45 Rien avant 300 ms, puis le squelette.** Aujourd'hui : squelette tout de suite (`core/data-state.ts:8-12`).

### Gardé tel quel (le code a été préféré à la règle)
n° 11 carte à lien qui monte de 4 px (450 ms) ; n° 25 interrupteur dont le bouton rebondit ; n° 27 ouverture d'un menu (fondu et saut à rebond) ; n° 38 onglets (le trait glisse, le contenu change d'un coup) ; n° 39 dialogue (500 ms à l'ouverture avec rebond, 200 ms à la fermeture) ; n° 55 texte long coupé qui défile. Textes corrigés le même jour pour suivre le code : marge de carte 24 px (n° 87), « Supprimer » en rouge dans un menu (n° 97), anneau de focus collé aux champs (n° 100), sélection d'une date en fondu (n° 101).

## Vérifier la cohérence

La revue de conformité d'une application (`/impeccable critique`, `audit`) contrôle, écran rendu à 360 et 1280 px, par rapport à ce fichier :

1. **Icône** : chaque action du tableau utilise l'icône du registre indiquée, jamais un SVG ou une icône d'un autre jeu ; une même icône ne désigne pas deux actions sans texte.
2. **Style et taille** : `fillMode`, `themeColor` et `size` conformes ; une seule action `solid` par zone ; `error` seulement sur la confirmation d'une action à fort impact.
3. **Destructif, selon l'impact** : chaque action à fort impact (voir les deux listes) ouvre le dialogue de confirmation (règles 1 à 7) ; test au clavier : le focus initial est sur « Annuler ». Une suppression de ligne de saisie à faible impact s'exécute **sans** fenêtre, est annoncée et rend le focus à la ligne voisine : une confirmation y est un écart, comme son absence sur une action à fort impact.
4. **Nom accessible** : tout `iconOnly` a un `aria-label` verbe + objet ; le nom contient le texte visible ; aucun avertissement `[lcButton]` ni `[lc-icon]` en console.
5. **Libellés** : un verbe par action (voir le tableau), tous en français courant ; pas de libellé réécrit pour un texte du kit.
6. **Placement** : actions de ligne dans `lcCardActions`, actions de page dans `lcPageActions`, Annuler à gauche, Supprimer en dernier ; réessayer via `lc-error-state`.
7. **Pas de doublon** : aucun composant d'application qui refait un composant du kit (dépliant, état d'erreur, confirmation) ; les écarts répétés ≥ 3 fois se proposent au kit.
8. **Tokens** : aucune couleur, taille ou durée en dur ; contrastes AA dans les deux thèmes.

## Écarts constatés au 2026-11-14 (annexe temporaire)

Relevé en lecture seule (aucune application modifiée). À supprimer de ce fichier une fois corrigé. Gravité : **B** bloquant (action à fort impact sans confirmation), **R** recommandé. Reclassé le 2026-11-14 d'après la décision « confirmation selon l'impact » : supprimer un placement ou un prêt sans confirmation n'est plus un écart ; « Rétablir l'exemple » est supprimé d'Acheter ou louer (spec) mais reste un écart pour Crédit.

**finance-rent-vs-buy** (`frontend/projects/finance-rent-vs-buy-ui/src/lib/…`)
1. B · `ui/presets-dialog.component.ts:35-43` : suppression d'un modèle (enregistré dans le profil, hors du formulaire en cours : fort impact) sans confirmation, en icône + texte `flat error` (les autres lignes : icône seule neutre) → icône seule `neutral` + confirmation.
2. R · `ui/placement-list.component.ts:60-82` : boutons icône en `size` par défaut (credit : `small`) → `small` avec zone de 44 px.
3. R · `ui/housing-question.component.ts:76` : « Réessayer » en bouton `small` sans icône dans un `lc-alert` → icône `rotate-ccw`, style de `lc-error-state`.
4. R · `ui/question-shell.component.ts:41`, `pages/full-page.component.ts:19`, `pages/result-page.component.html:10` : « Retour », « Revenir… », « Modifier mes réponses » sans `chevron-left` ni `pencil`.
5. À prévoir (spec parcours Simple / Avancé) : « Revenir en Simple » avec réglages avancés modifiés = confirmation (fort impact).

**finance-credit** (`frontend/projects/finance-credit-ui/src/lib/…`)
1. B · `pages/credit-page.component.html:15-23` : « Rétablir l'exemple » (efface toute la saisie : fort impact) sans confirmation.
2. R · `ui/loan-list.component.ts:44` : Supprimer désactivé sans raison lisible → `aria-describedby` + note (modèle : `placement-list.component.ts:68`, « Il faut au moins un placement »).
3. R · `ui/loan-list.component.ts:36,48` : nom accessible « Dupliquer/Supprimer le prêt <nom> » sans le numéro du titre visible « Prêt n : <nom> » → reprendre le titre.

**qa-platform** (`dashboard/src/app/…`)
1. R · `shell/qa-shell.ts:134,146` : « Actualiser » en `rotate-ccw` → `refresh-cw` (`rotate-ccw` = réessayer, rétablir).
2. R · `shared/qa-server-stopped.ts:47-59` : état d'erreur fait avec `lc-empty-state` et un « Réessayer » `solid` sans icône → `lc-error-state` (sortie `retry`) ; `:42` « Recharger la page » sans `refresh-cw`.
3. R · `shell/qa-shell.ts:130` : `aria-label="Actualiser"` sans objet → « Actualiser les données ».
4. R · `pages/repo/repo-page.ts:127-133`, `pages/repo/overview-tab.ts:66`, `pages/not-found/not-found-page.ts:20` : liens « Ouvrir la dernière exécution », « Voir l'exécution », « Retour à la vue globale » sans `arrow-right` / `chevron-left` ; `repo-page.ts:124` : `external-link` avant le texte (après).
5. À prévoir : le pilotage (Lancer / Arrêter) n'a pas encore de bouton ; appliquer `play` / `square` et la confirmation d'arrêt.

**finance-hub** (`frontend/src/app/…`)
1. R · `shell/shell-layout.component.ts:60` : « Relancer » (solid `small`, sans icône) pour la même action que « Réessayer » (`pages/startup/startup-gate.component.ts:48-54`) → « Réessayer » + `rotate-ccw`.
2. R · `pages/home/home-page.component.ts:52-58` : « Ouvrir » sans `arrow-right`.
3. R · `pages/not-found/not-found-page.component.ts:12` : « Retour à l'accueil » sans `chevron-left`.

**finance-sdk, `scenario-bar` (affiché dans rent-vs-buy et credit, hors des quatre applications)**
1. R · `scenarios/scenario-bar/scenario-bar.component.html:10-95` : six actions (Enregistrer, Enregistrer sous, Ouvrir, Exporter, Importer, Supprimer) en texte seul, sans `save`, `folder-open`, `download`, `upload`, `trash-2` ; la confirmation de suppression (`scenario-bar.component.ts:212`) est conforme et sert de modèle.

### Motifs à proposer au ui-kit

1. **Action à fort impact avec confirmation** (6 usages : modèle, scénario, rétablir (Crédit), retirer un dépôt (qa-platform), bientôt arrêter, revenir en Simple) : directive `[lcConfirm]` ou bouton `lc-delete-button` dans `overlay` (icône `trash-2`, `aria-label` construit depuis l'objet, `confirm` destructif, sortie `confirmed`, `disabledReason` relié par `aria-describedby`). La suppression à faible impact (placement, prêt) reste un bouton `trash-2` ordinaire, sans fenêtre.
2. **Libellés d'action** (tous les consommateurs) : groupe `LC_LABELS.actions` (`delete(objet)`, `edit`, `duplicate`, `add`, `export`, `import`, `refresh`, `back`, `previous`, `next`, `help`, `moreActions(objet)`) pour que les noms accessibles ne soient plus écrits à la main.
3. **Icône `circle-help`** à ajouter au registre, pour « Aide » (`info` en attendant).
4. **À surveiller (2 usages)** : barre « titre + Exporter en CSV » (tableau annuel, tableau d'amortissement) ; « Actualiser » qui passe en icône seule sous 768 px ; page « introuvable » (qa-platform, finance-hub) ; `rvb-disclosure` (rent-vs-buy) à comparer à `lc-disclosure`.
