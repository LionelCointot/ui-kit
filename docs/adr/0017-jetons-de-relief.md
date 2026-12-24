# ADR-0017 : jetons de relief réglables par un thème

- **Statut** : Proposée
- **Date** : 2026-12-24

## Contexte
Un troisième thème veut des surfaces sorties qui s'enfoncent à l'appui. Comme pour la matière (ADR 0015), il ne doit écrire aucune règle sur les classes du kit, et les thèmes existants doivent rester identiques au pixel. Spec : `docs/specs/2026-12-theme-relief-surfaces.md`.

## Options considérées
1. **Feuille de règles dans le thème ou l'application** : rien à changer dans le kit, mais elle vise des classes internes, casse à chaque évolution et remplace des ombres porteuses de sens (anneau, filet).
2. **Jetons par composant seulement** : précis, mais des dizaines de jetons pour le même couple sorti / enfoncé.
3. **Quelques jetons système et quelques jetons de composant** : les composants les composent avec leurs propres ombres.

## Décision
Option 3.

- `sys.relief.raised`, `pressed` (shadow), `face`, `pressed-tint` (gradient), `groove`, `raised-edge`, `pressed-edge` (color), tous `emitWhenSet`.
- Surfaces pleines de couleur : `sys.relief.solid-face`, `solid-raised`, `solid-pressed`, `solid-pressed-face` (mêmes règles), et `kpi-card.solid-shadow`. Les faces sont des voiles (alpha 0,5 au plus) : une valeur pour les sept couleurs. `material.action.fill-image` ne convient pas : bouton principal seulement, opaque.
- Jetons de composant réglables : `badge.shadow`, `table.shadow`, `table.line-color`, `table.header-background`, `nav-item.indicator-shadow`, `segmented-control.pill-shadow`, `pill-bg`, `pill-fg`, `selected-outline`, `data-table.funnel-shadow`, `card-shadow`, `card-gap`, `card-radius`, `card-line-color`, `card-background`, `card-frame-shadow`, `card-frame-background`, `card-frame-line-color`, `combobox.option-active-ring`, `shell.header-relief-pressed`, `shell.header-relief-raised`, `shell.header-relief-face`, `shell.header-field-background`, `shell.header-field-border`, `tabbar.indicator-shadow`, `nav-item.indicator-bar`, `select.shadow`, `data-table.chip-background`, `toggletip.shadow`, `sheet.shadow`, et ceux du cadre flottant (`shell.gap`, `shell.plate-*`, `shell.header-plate-shadow`, `shell.header-fill-image` ; spec, § 7 bis).
- **Bords par rôle** : `border-strong` servait à la fois à ce qui sort et à ce qui est creux. `raised-edge` et `pressed-edge` les séparent ; ce qui flotte prend `material.layer.edge-border` et une ombre à lui. Le rôle est reporté par `lc-tokens` sur les jetons de bord que le kit déclare toujours à la racine, et lu directement par les autres composants.
- **Ombre et contour d'un contrôle** : par défaut, une ombre ne délimite jamais seule un contrôle. Un thème en relief peut y déroger par `pressed-edge`, en connaissance de l'écart au 3:1 (spec § 5) ; les traits reviennent en contraste élevé, couleurs forcées et impression.
- **Petits contrôles** : `sys.relief.control-pressed`, `control-raised`, `control-solid-pressed`, `control-edge`, partagés par la case, la radio, le curseur, l'interrupteur, la progression et les étapes ; les ombres des grandes surfaces y seraient trop larges. Case et radio sont dessinées par le kit seulement si le thème en règle un. Deux variables vides calculées par `lc-tokens` (`--lc-control-drawn`, `--lc-control-hollow`) servent d'interrupteur ; `@container style()` ferait mieux, mais il est hors de la cible Baseline 2024 (ADR 0009). Cela remplace le refus initial de redessiner le contrôle natif : il revient en contraste élevé, couleurs forcées et impression.
- **Replis côté lecteur** : chaque lecteur retombe sur sa valeur actuelle (`none`, ou `0 0 transparent` dans une liste d'ombres).
- **`none` refusé** pour `relief.raised`, `pressed`, `face`, `pressed-tint`, `solid-*` et les ombres `control-*` : dans une liste, il invaliderait toute la déclaration. Pour ne pas avoir de relief, on ne règle pas le jeton.
- **`segmented-control.pill-shadow`** est lu par un `drop-shadow` : une seule ombre externe, sans `inset`, étalement ni liste ; le contrôle le refuse.
- **Contraste renforcé, couleurs forcées, impression** : pour un thème qui règle un `sys.relief.*`, le kit émet un bloc qui remet à `initial` le relief et les ombres de composant du thème, neutralise `shadow.1` et `.2` et donne aux filets `border-strong`.
- **En-tête de `lc-app-shell` coloré** (`shell.header-color`) : `relief.raised`, `pressed` et `face` y sont à plat, ou valent `shell.header-relief-*`. Même déclencheur que la portée de couleurs (ADR 0014) : sans lui, rien ne change.
- **Cadre des tableaux en cartes** : un thème qui règle un `data-table.card-frame-*` reçoit aussi `--lc-data-table-card-frame-overflow: visible`, calculé par `lc-tokens` : `overflow` n'est pas une valeur de jeton, et lever le rognage pour tous changerait les autres thèmes.
- **Appui** : sorti et creux sont deux couches (pseudo-éléments) qui se croisent en opacité, réglées par `press.in-duration`, `press.out-duration` et `press.easing` ; `button.press-scale` règle l'échelle et `sys.material.press.glow` la lumière d'un thème sans relief. Écarté : animer `box-shadow` (repeinte à chaque image). Les couches n'existent que si le thème règle un relief ou la lumière. Un appui plus court que l'enfoncement est prolongé par un petit écouteur (`provideLcBriefPress`) : une transition CSS repart de la valeur atteinte, et le creux pouvait ne pas être peint. Les rebonds sont communs à tous les thèmes : aucun thème d'exemple n'y touche (spec § 15).
- **Étiquettes creusées, avatar de l'en-tête sorti** (choix de l'utilisateur du 2026-12-24, à la place des étiquettes à plat) : `badge.shadow` suffit ; `lc-tokens` en déduit `--lc-badge-background-clip` et `--lc-badge-solid-shadow`. L'avatar reprend `shell.header-relief-*` s'il est dans un bouton ou un lien (spec § 16) : aucun jeton de plus.
- **En-tête sans plaque** (`shell.header-fade`, spec § 17) : une longueur sert d'interrupteur, comme `shell.gap`, et `lc-tokens` en tire une variable vide. Écarté : une classe posée par le composant, qui devrait suivre les changements de thème. La largeur de la loupe s'anime, seul cas : un rognage couperait son ombre.
- **Relief d'une pastille qui glisse** : dessiné en trois morceaux pendant le trajet, dont la fin suit le bord avant par `translate`. Écarté : animer `right` ou la largeur (motion CA-5), étirer le relief par `scale` (coins et ombres déformés).
- Les bascules enfoncées et l'entonnoir ouvert reçoivent un `outline` en couleurs forcées, où les anneaux en ombre disparaissent.

## Conséquences
- Positives : un thème relief n'est qu'un fichier de jetons (`packages/tokens/test-fixtures/relief-*.tokens.json`) ; variantes (étiquettes à plat, segment rempli ou pâle) par les seuls jetons.
- Négatives / dette : contrat public élargi ; les composants nouveaux doivent penser à composer le relief sans remplacer leurs anneaux ; en couleurs forcées, le thème par défaut gagne aussi le contour des bascules et de l'entonnoir ouvert.
- À surveiller : coût de défilement des cartes à ombres sur un téléphone réel.
