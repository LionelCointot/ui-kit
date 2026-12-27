# @lionelcointot/ui-tokens

Design tokens du ui-kit (format DTCG), CSS des thèmes `default` et `dark`, et CLI `lc-tokens` pour les thèmes produit. Contrat des tokens : ADR-0001 ; thèmes à l'exécution : ADR-0006.

## Effets et décor des thèmes (ADR-0015)

Un thème peut donner une matière (verre) aux surfaces et un décor à l'application. Tout est désactivé par défaut : un thème qui ne règle rien n'émet aucune variable de matière ni de décor, et rien ne change à l'écran. Spec : `docs/specs/2026-12-effets-et-decor.md`.

### Tokens

Émis seulement si le thème les règle (marqueur `$extensions.lc.emitWhenSet`). Trois familles de surfaces : `chrome` (cadre), `content` (cartes, tableaux, fil), `layer` (menus, dialogues, tiroirs).

| Token | Type | Défaut | Bornes |
|---|---|---|---|
| `sys.material.chrome.header-fill` | color | `surface-raised` | alpha ≥ 0,15 |
| `sys.material.chrome.bar-fill` | color | `surface` | alpha ≥ 0,15 |
| `sys.material.content.fill` | color | `surface-raised` | alpha ≥ 0,15 |
| `sys.material.layer.fill` | color | `surface-raised` | alpha ≥ 0,15 |
| `sys.material.<famille>.backdrop` | backdrop | `none` | `blur(1 à 40px)`, puis `saturate(1 à 2)`, puis `brightness(0.9 à 1.1)`, dans cet ordre |
| `sys.material.<famille>.fill-image` | gradient | `none` | voir ci-dessous |
| `sys.material.<famille>.edge` | color | `transparent` | reflet de 1 px en haut |
| `sys.material.layer.edge-border` | color | `transparent` | contour entier des couches (dialogue, feuille, menus, calendrier, bulle d'aide, toast) ; émis seulement s'il est réglé, sinon le filet ordinaire |
| `sys.material.action.fill-image` | gradient | `none` | dégradé du bouton principal plein |
| `sys.decor.background-image` | gradient | `none` | fond de l'application, au-dessus de `sys.color.background` |

- `backdrop` : motif fermé, espaces simples. `gradient` : `none` ou 1 à 6 `linear-gradient(...)` / `radial-gradient(...)` séparés par `, `, 2 à 8 arrêts chacun, couleurs hexadécimales ou `rgb()`/`rgba()` ; ni `url(`, ni `var(`, ni `conic-`, ni `repeating-`. Longueur maximale 1 200 caractères. Un thème ne peut pas écrire `transparent` pour `edge` (utiliser `rgba(0, 0, 0, 0)`).
- Les bornes sont des métadonnées `min` / `max` du schéma, appliquées au build comme à l'exécution.
- Les tokens de composant (`card.background`, `shell.header-background`…) gardent leur nom ; un thème qui règle la teinte d'une famille la reporte sur eux. Un jeton posé par une application sur un tel token de composant garde la priorité, sauf l'en-tête collant de `lc-table` (voir les limites).
- `--lc-surface-background` (variable posée par les composants, pas un token de thème) : le fond opaque de la surface qui porte le contenu, posé par `lc-card` (survol compris), `lc-dialog`, le panneau latéral et `lc-sheet`. Ce qui colle au défilement (en-têtes de `lc-event-calendar`) la lit, avec `sys.color.background` en repli ; une application qui fait sa propre surface la pose de même.
- Le fond de la zone de contenu de `lc-app-shell` reste `surface-sunken`. Pour laisser voir le décor, l'application pose `--lc-shell-content-background: transparent` dans sa feuille (ce n'est pas un token de thème).

### Variables dérivées

Calculées par le cœur de thème (`packages/tokens/theme`), au build et à l'exécution, par la même fonction :

- `--lc-sys-material-<famille>-<teinte>-solid` (par exemple `-content-fill-solid`) : la teinte composée sur `sys.color.background`, opaque si le fond l'est ; émise pour une teinte d'alpha < 1. Elle sert de couleur de repli et de fond aux éléments collants.
- Jetons de composant qu'un thème règle : tableau « Jetons de composant réglables par un thème » de `packages/angular/CATALOGUE.md` (composant, jeton, défaut, rôle ; généré par `npm run catalogue:build` depuis `THEME_COMPONENT_TOKENS` de `lib/theme-data.mjs`, la liste que `lc-tokens check` accepte). Se calculent, sans jeton : le rayon des éléments de menu et la pastille de la barre d'onglets (coins concentriques), la taille du titre compact de `lcPageHeader` (rôle Title, `sys.font.size.lg`), la zone sûre du bas (`sys.safe-area.overlap`, une seule valeur pour la barre d'onglets et le pied du fil, dérivée une fois en `--lc-sys-safe-bottom`). `sys.radius.2xl` (24 px) règle le haut des feuilles du bas.
- Défilement d'un texte coupé : `sys.text-scroll.mode|speed|pause` (défauts : `back-and-forth`, 40 px/s, `1500ms`), repris par `page-header.title-scroll-*` et `truncate.*` (le mode de `truncate` vaut `loop`) ; un thème règle chacun, un élément règle les siens par un objet `{ mode, speed, pause }`. `truncate.trigger` (`auto` par défaut, `hover` ou `visible`) règle ce qui démarre le défilement du texte coupé : `auto` = survol et focus avec un pointeur fin, sinon un seul passage à l'apparition ; `hover` = le survol et le focus ; `visible` = sa visibilité à l'écran sans pointeur ; autre valeur refusée par `lc-tokens check` ; un élément le règle par `{ trigger }`. Le jeton `--lc-truncate-speed` ne vaut plus 96 : il reprend `sys.text-scroll.speed`.
- `--lc-sys-material-<famille>-layers` : reflet puis dégradé, ou `none` ; émise si `edge` ou `fill-image` est réglé.

### Replis vers le plein

Émis dans le sélecteur du thème, pour les seules familles transparentes : teinte remplacée par `-solid`, `backdrop` et `layers` à `none`.

| Condition | Effet |
|---|---|
| `prefers-reduced-transparency: reduce` | surfaces pleines, décor gardé |
| `prefers-contrast: more` | idem |
| impression (`print`) | surfaces pleines ; le décor de `lc-app-shell` est retiré |
| `@supports not (backdrop-filter: blur(1px))` | surfaces pleines, décor gardé |
| `forced-colors: active` (Windows) | aucun flou, dégradé ni décor ; fonds `Canvas`, bordure de 1 px |
| `data-lc-surfaces="solid"` sur `<html>` | surfaces pleines, décor gardé |

L'attribut `data-lc-surfaces="solid"` est posé et retiré par l'application (le kit ne fournit ni bouton ni service) : Firefox et Safari n'ont pas `prefers-reduced-transparency`, c'est le moyen de proposer « surfaces pleines » à la personne.

Toujours pleins, quel que soit le thème : champs, pastilles, badges, interrupteur, pistes de progression, filets, anneau de focus, toast, infobulle, et les éléments collants sous lesquels du texte défile (ils prennent le `-solid` de leur famille). Dans un tableau sous matière, tout le corps (`lc-table`, `lc-data-table`) est plein ; le conteneur et la carte autour restent en verre.

### Contrôle de contraste

`lc-tokens build` et `lc-tokens check` composent l'alpha des teintes et des arrêts de dégradé sur des échantillons dérivés (`sys.color.background` et chaque arrêt de `decor.background-image`), prennent le pire ratio, et **échouent (code de sortie non nul)** pour toute paire en échec ; l'issue `contrast-translucent` nomme la paire, l'échantillon et le ratio. Seuils WCAG 2.2 inchangés.

Les couleurs de composant réglées par le thème sont contrôlées contre leur texte (`contrast-insufficient`, 4,5:1) : `input.background`, `message-composer.background`, `table.header-background`, `data-table.chip-background`, `nav-item.badge-background`, `segmented-control.pill-bg` et `pill-fg`, `tabbar.active-background` et `active-color`. Une couleur translucide est ignorée, comme dans les autres paires de base : elle n'est pas contrôlée.

À l'exécution, `registerThemes` fait le même contrôle, reste synchrone et renvoie `{ refused: [{ name, issues }] }` : un thème refusé n'est pas dans la feuille `#lc-runtime-themes` et `setCustomTheme(nom)` l'ignore. Les messages des issues sont du texte brut : ne jamais les insérer en HTML. Le contrôle ajoute environ 1,5 Ko compressé à toute application.

### Écrire et charger un thème

- Construire : `npx lc-tokens build --theme <fichier.tokens.json> --name <nom> --out <fichier.css> [--extends default|dark]` ; contrôler seulement : `npx lc-tokens check --theme <fichier> [--extends dark]`.
- **Ordre de chargement des feuilles** : la feuille du thème après `lc-tokens.css`. Le report de la teinte sur les tokens de composant est émis dans le sélecteur du thème, à spécificité égale avec `lc-tokens.css` : la dernière gagne.
- **CSP** : aucune adresse (`url(`) n'entre dans une feuille de thème dans ce lot (images et textures reportées). Un thème enregistré à l'exécution est injecté dans un `<style>` : il est bloqué sous `style-src 'self'` sans nonce ni `unsafe-inline`. Avec une telle politique, compiler le thème au build et charger sa feuille.
- **Thème « Verre »** de démonstration : `test-fixtures/verre-clair.tokens.json` (`--extends default`) et `test-fixtures/verre-sombre.tokens.json` (`--extends dark`), par exemple `npx lc-tokens build --theme packages/tokens/test-fixtures/verre-clair.tokens.json --name verre-clair --out verre-clair.css`. Témoin des tests et référence pour un thème consommateur ; détail : `test-fixtures/README.md`.

## Grille d'espacement

Une seule échelle (spec `docs/specs/2026-12-grille-d-espacement.md`) : `--lc-sys-space-0`, `-1`, `-2`, `-4`, `-6`, `-8`, `-12`, `-16` valent 0, 4, 8, 16, 24, 32, 48 et 64 px (le numéro est un nombre de 4 px). Trois rôles : `--lc-sys-space-tight` (8, dans un groupe), `-default` (16, entre groupes) et `-section` (32, entre sections) ; un thème peut les régler. Les crans 3, 5 et 10 (12, 20 et 40 px) n'existent plus.

- `lc-tokens check` refuse un thème dont un `space.*` n'est pas un multiple de 4 px (`px` ou `rem` à 16 px ; `em` refusé).
- **`npx lc-tokens spacing <dossier ou fichier>…`** : contrôle des écarts dans les `.css`, `.scss` et `.ts` (styles inline des composants Angular ; `node_modules`, `dist`, `.angular`, `*.spec.ts`, `*.test.ts` et `*.d.ts` ignorés). Elle sort en code 1 avec `fichier:ligne`, la cause et le cran conseillé, pour :
  - `var(--lc-sys-space-<n>)` avec `n` hors de 0, 1, 2, 4, 6, 8, 12, 16, `tight`, `default`, `section` ;
  - une longueur en dur dans `gap`, `row-gap`, `column-gap`, `padding*`, `margin*` ou `inset*`, sauf 0, 1 px, 0,5 px et les longueurs de l'échelle (`rem` compté à 16 px).
  `calc()` est admis si ses termes fixes sont sur l'échelle ; `env(safe-area-inset-*)` et les commentaires sont ignorés. Exemple : `src/card.css:12 : gap: 12px (12 px) hors échelle, cran conseillé : 8 px (--lc-sys-space-2 ou -tight) ou 16 px (--lc-sys-space-4 ou -default).` À lancer dans la CI ou le contrôle complet de l'application, par exemple `npx lc-tokens spacing src`.
- Limites : seuls les propriétés listées sont lues (pas `scroll-margin`, `grid-template-*`, ni les variables personnalisées) ; pas de moyen d'exempter une ligne.

### Limites

- **Fond de page transparent** (`color.background` d'alpha < 1) : permis, non bridé ; le contrôle de lisibilité des surfaces de verre ne s'applique pas (aucun échantillon de fond) et `-solid` peut ne pas être opaque. L'auteur du thème vérifie.
- **En-tête de `lc-app-shell`** : quand `shell.header-background` est posé, le dégradé de l'en-tête n'est pas contrôlé.
- **En-tête collant de `lc-table`** : sous matière, son fond lit `-solid` avant `--lc-table-header-background` ; un jeton posé par l'application est ignoré sous un thème à matière.
- **`preview()`** (`LcThemeService`, variables en ligne sur `<html>`) ne montre pas la matière : ni `-solid`, ni `layers`, ni replis, ni report sur les tokens de composant. Le Theme builder n'édite pas ces tokens.
- **Saisie givrée qui flotte sur le texte** (pied flottant du fil, boîte de saisie de la famille des contenus) : non contrôlée. Les fonds testés viennent du thème, la paire « surface qui flotte sur du texte » exclut `material.content.fill` et aucune paire ne porte le texte d'aide. Pire cas calculé (2026-12-11, non vu à l'écran) : thème sombre sur un texte blanc qui passe dessous, texte tapé 3,79:1, texte d'aide 2,43:1 ; thème clair sur fond noir, 7,36:1 et 3,68:1.
- **Feuille dans une feuille** : deux feuilles modales imbriquées gardent chacune leur flou.
- **Animation des couches** : pendant l'entrée, une couche animée en opacité ne floute pas encore ; non prouvé par un test automatique.
- **Pas de borne** au nombre de thèmes passés à `registerThemes` : ils viennent du code de l'application.
- **`prefers-reduced-transparency`** est absent de Firefox et de Safari : le verre y reste, le contrôle de contraste garantit la lecture, et `prefers-contrast: more` couvre macOS et iOS.
- **Surcharges locales** : une variable de composant ou de `sys` redéfinie par une application sous un parent n'est ni contrôlée ni repliée ; dans un thème qui règle une teinte, redéfinir les couleurs `sys` ne change plus les surfaces de cette famille.
- **Mouvement** : flou, teintes et décor ne sont jamais animés. Coût du flou sur téléphone ancien non mesuré. Langue : français seulement, l'écriture de droite à gauche n'est pas testée.

## Relief (ADR 0017)

Un thème peut faire sortir les surfaces et les enfoncer à l'appui par `sys.relief.raised`, `pressed`, `face`, `pressed-tint`, `groove`, régler le bord de ce qui sort et de ce qui est creux par `raised-edge` et `pressed-edge`, et quelques jetons de composant (`badge.shadow`, `data-table.funnel-shadow`, `data-table.card-*` et `card-frame-*`, `table.line-color`, `data-table.chip-background`, `segmented-control.*`, `combobox.option-active-ring`, `input.shadow` et `input.background` (champs plus creusés que le reste ; le fond s'arrête alors au bord intérieur), `message-composer.background`, `select.shadow`, `toggletip.shadow`, `sheet.shadow`). Surfaces pleines de couleur (bouton plein, carte de chiffres clés pleine, segment choisi) : `sys.relief.solid-face` et `solid-pressed-face` (voiles, alpha 0,5 au plus), `solid-raised`, `solid-pressed`, et `kpi-card.solid-shadow` ; `lc-tokens check` en contrôle le contraste sur les sept couleurs. Petits contrôles (case, radio, curseur, interrupteur, progression, étapes) : `sys.relief.control-pressed` (creux), `control-raised` (ce qui bouge), `control-solid-pressed` (appui et piste allumée), `control-edge` (trait fin). En régler un fait dessiner case et radio par le kit ; `control-edge` seul les dessine à plat, et `checkbox.enter-scale` à 1 fait venir la pastille en fondu. Absents, rien ne change ; `none` est refusé pour les `sys.relief.*`, `input.shadow` et `select.shadow`. Sans trait au repos (`pressed-edge` à `rgba(0, 0, 0, 0)`), le bord d'un champ passe sous 3:1 : à choisir en connaissance de cause (spec `2026-12-theme-relief-surfaces`, § 5) ; le trait revient en contraste élevé, couleurs forcées et impression. Exemples : `test-fixtures/relief-*.tokens.json`.

**Partie par partie** : chaque objet visible lit une variable `<composant>.<partie>-shadow` (et `-face` là où une face bombée a du sens), avec repli sur `sys.relief.control-raised` (ce qui sort), `control-pressed` (creux : pistes, choix, appui) ou `none` ; la liste est dans `CATALOGUE.md`. Pastilles : fond, texte, bord, ombre et face par variante (`badge.<fond>-<couleur>-<partie>`, `badge.status-<rôle>-<partie>`). Le contraste de ces couleurs réglées par variante n'est pas contrôlé par `lc-tokens check`.

## Mouvement par thème

La matière d'un appui appartient au thème ; les rebonds sont ceux du kit, dans tous les thèmes (interrupteur, menus, dialogues, bulles, feuille, étapes, tiroir, glissement du segment). Leurs jetons restent réglables, mais les thèmes d'exemple n'y touchent pas.

| Jeton | Défaut | Rôle |
|---|---|---|
| `press.in-duration` | 100 ms | enfoncement, ou lumière qui s'allume |
| `press.out-duration` | 250 ms | remontée, ou lumière qui s'éteint |
| `press.easing` | `sys.easing.out` | courbe des deux |
| `button.press-scale` | 0,97 | échelle du bouton appuyé ; 1 : il ne rétrécit pas |
| `button.press-duration` | 100 ms | durée de ce rétrécissement |
| `sys.material.press.glow` | absent | ombres intérieures claires du bouton appuyé, pour un thème sans relief ; `none` refusé |

Une ombre `inset` dans `badge.shadow` fait aussi écrire `--lc-badge-background-clip: padding-box` et, si `relief.control-solid-pressed` est réglé, `--lc-badge-solid-shadow` (étiquettes pleines). Ces variables sont calculées : ne pas les régler à la main.

`press.*` n'a d'effet que si le thème règle un `sys.relief.*` autre que `control-*`, ou `sys.material.press.glow`. Les autres jetons de mouvement d'un thème sont ceux de `src/components/motion.tokens.json`, avec `sys.duration.*` et `sys.easing.*`. Garder la lumière au bord : le contrôle de contraste ne la compose pas avec le texte.
