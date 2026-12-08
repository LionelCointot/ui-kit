# Spec : Effets et décor des thèmes (matière des surfaces, fond, textures, dégradés, reflets)

- **Statut** : Brouillon
- **Auteur** : session principale, avec l'utilisateur
- **Date** : 2026-12-08
- **ADR liés** : ADR-0015 (effets et décor des thèmes, proposée), ADR-0001 (tokens), ADR-0006 (thèmes à l'exécution), ADR-0009 (cible Baseline 2024)

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** : « Il faudrait alors faire evoluer le theme de ui lit pour supporter le niveau 2 ( effet et decor) de maniere generique pour que les theme ( comme syndeo) le  customise pour notre theme en verre »
- **Besoin en trois phrases** : Aujourd'hui un thème du kit ne règle que des valeurs (couleurs, polices, arrondis, ombres, mouvement) ; il ne peut ni flouter une surface, ni poser un fond, une texture ou un dégradé. L'utilisateur veut que le kit sache le faire de façon générique, tout désactivé par défaut, pour qu'un thème consommateur (Syndeo) l'active et en fasse un thème « verre ». La lisibilité doit être garantie : retour automatique au plein quand la personne ou le navigateur l'exige, et contrôle de contraste des couleurs transparentes.
- **Décisions prises pendant le cadrage** (2026-12-08, l'utilisateur, sur captures des vraies vues de la maquette Syndeo en trois rendus) :
  1. Contenu : tout le niveau 2 (matière des surfaces, fond de l'application, textures, dégradés, reflets de bord).
  2. Surfaces : trois familles réglées chacune à part, opaques par défaut : **cadre** (en-tête, menu, barres), **contenus** (cartes, tableaux, fil), **couches** (menus déroulants, fenêtres, tiroirs).
  3. Lisibilité : retour automatique au plein (demande de moins de transparence, contraste élevé, navigateur sans flou), et contrôle de contraste des couleurs transparentes posées sur le fond du thème.
  4. Règle de `DESIGN.md` « aucun flou d'arrière-plan » : plat par défaut, flou permis à un thème qui le déclare et passe le contrôle de contraste.
  5. Dégradés : fond, surfaces des trois familles et bouton d'action principale ; pastilles et badges restent pleins.
  6. Textures : image fournie par le thème ; le kit n'en livre aucune.
  7. Syndeo : la maquette aura les deux thèmes (plat et verre) ; le choix pour le produit se fera après comparaison (hors de cette spec).
- **Taille** : Fonctionnalité
- **Jalon** : thèmes du kit, contrat public des tokens. **Laissé à un autre jalon** : le thème verre de Syndeo et ses captures (dépôt syndeo, après fusion de cette spec) ; la réfraction façon « liquid glass » (déformation par filtre SVG), hors cible navigateurs (§ 3).
- **Angles ouverts** :
  - [x] Architecture : nouveau groupe de tokens (contrat public), nouveaux types de valeur, émission CSS au build et à l'exécution, contrôle de contraste.
  - [x] Écran : tous les composants à surface lisent les nouveaux tokens ; aucun changement visible avec les thèmes actuels.
  - [x] Sécurité et données : les textures et images de fond introduisent des adresses d'image dans une feuille de style, ce que la validation des thèmes à l'exécution interdit aujourd'hui (`url(` refusé, `packages/tokens/theme/values.js`).

## 1. Contexte et problème
Vérifié dans le code (2026-12-08, `main` à `4362f6f`) :
- Les tokens `sys` couvrent couleur, état, police, espace, arrondi, contrôle, ombre, durée, courbe, plan, taille d'icône, anneau de focus, graphique, bordure, mouvement (`packages/tokens/src/sys/default.tokens.json`). Aucun ne porte de flou, de dégradé ni d'image.
- Aucun composant n'emploie `backdrop-filter`.
- `DESIGN.md` : « aucune ombre colorée, aucun flou d'arrière-plan ».
- Le contrôle de contraste ignore toute paire dont une couleur est transparente (`theme/contrast.js`, `parseColor` renvoie `null` si alpha < 1 ; `theme/check-contrast.js` saute la paire).
- La validation des valeurs d'un thème refuse `url(` et toute fonction hors liste (`theme/values.js`).
- Les composants lisent leur fond d'un token de composant ou d'un `sys.color.surface*` (carte : `card.background` ; cadre : `shell.header-background`, `shell.nav-background`, `shell.content-background`) ; les champs de saisie lisent `--lc-input-background` puis `surface-raised`.

Un essai sur captures (feuille ajoutée à la capture seulement, rien de changé dans le kit) a montré que rendre `surface*` transparent suffit visuellement, mais rend aussi transparents les champs de saisie, les pastilles et les panneaux, ce qui n'est pas voulu : il faut une matière par famille de surfaces, pas des couleurs `sys` transparentes.

État des navigateurs (vérifié dans `web-features` 3.49.0, 2026-12-08) : `backdrop-filter` Baseline 2024 (16 sept. 2024 ; Chrome 76, Firefox 103, Safari 18) ; syntaxe de couleur relative Baseline 2024 (même date) ; `color-mix()` Baseline 2023 ; `forced-colors` Baseline (2022) ; `prefers-reduced-transparency` **hors Baseline** (Chrome et Edge 118 seulement).

## 2. Objectifs
- O1 : un thème peut donner à chacune des trois familles (cadre, contenus, couches) une matière : couleur transparente, flou, saturation, dégradé, texture, reflet de bord.
- O2 : un thème peut poser un décor de fond de l'application : couleur, dégradé, image, texture.
- O3 : un thème peut mettre un dégradé sur le bouton d'action principale.
- O4 : sans réglage, tout reste exactement comme aujourd'hui (thèmes du kit, de copro-ticket et de Syndeo).
- O5 : la lisibilité est garantie : retour automatique au plein dans les cas décidés, contrôle de contraste des couleurs transparentes et des dégradés.
- O6 : aucune adresse d'image libre dans un thème ; seules des images déclarées par le code de l'application sont admises.

## 3. Hors périmètre (non-objectifs)
- Réfraction façon « liquid glass » (déformation du fond par filtre SVG dans `backdrop-filter: url()`) : marche sous Chromium seulement, hors Baseline ; aucune exigence.
- Formes irrégulières, découpes, bordures en image (niveau 3 : redessin des composants).
- Textures ou dégradés sur les pastilles, badges, interrupteurs, champs de saisie et boutons autres que l'action principale.
- Images livrées par le kit (aucun motif, aucune photo).
- Animation du décor (fond qui bouge).
- Édition des nouveaux tokens dans le Theme builder : il les affiche en lecture seule dans cette version (§ 5.4) `[proposition]`.
- Le thème verre de Syndeo (dépôt syndeo, après cette spec).

## 4. Utilisateurs et cas d'usage
**Utilisateur principal** : le développeur d'une application consommatrice qui écrit son thème (fichier `*.tokens.json` compilé par `lc-tokens`, ou thème enregistré à l'exécution). Il connaît les tokens `sys` et les couleurs ; il ne connaît pas forcément les règles de contraste des couleurs transparentes. L'utilisateur final (gestionnaire, copropriétaire) voit le résultat sans rien régler.

| Acteur | Cas d'usage | Résultat attendu |
|---|---|---|
| Développeur d'application | Écrit un thème verre : fond en taches floues, cadre et couches transparents et floutés, contenus un peu plus opaques | Compilation réussie si le contraste passe ; refus nommant chaque paire en échec sinon |
| Développeur d'application | Ajoute une texture de grain fournie par l'application | L'image est déclarée dans le code de l'application, le thème la nomme ; une adresse écrite dans le thème est refusée |
| Personne qui a demandé moins de transparence à son système (Chrome, Edge) | Ouvre l'application | Toutes les surfaces sont pleines, sans flou |
| Personne en contraste élevé (Windows) | Ouvre l'application | Surfaces pleines, couleurs du système, aucun décor |
| Personne sur un navigateur sans flou | Ouvre l'application | Surfaces pleines (couleur de repli), décor de fond gardé |
| Application existante (copro-ticket, Syndeo plat) | Met à jour le kit | Aucun changement visible |

## 5. Solution proposée
### 5.1 Vue d'ensemble de l'architecture
Trois couches, comme aujourd'hui, plus deux groupes `sys` nouveaux :

1. **Tokens** (`packages/tokens`) : groupes `sys.material.<famille>` et `sys.decor`, token de composant `button.primary-fill-image`. Valeurs par défaut neutres (aucun effet). Deux nouveaux types de valeur : `gradient` et `image` (§ 5.2).
2. **Cœur de thème** (`packages/tokens/theme`, sans Angular, partagé par `lc-tokens` et le navigateur) : validation des nouveaux types, résolution, **couleurs de repli opaques calculées** (une couleur transparente d'une surface est composée sur le fond du thème), émission des blocs de repli (§ 5.3), contrôle de contraste avec composition de l'alpha.
3. **Composants** (`packages/angular`) : chaque surface d'une famille applique la matière de sa famille par une même règle partagée de la feuille globale (`styles/ui-angular.css`), attribut d'hôte `data-lc-material="chrome|content|layer"` ; `lc-app-shell` porte le décor. Le reste (champs, pastilles…) n'est pas touché.

Sens des dépendances inchangé : composants → variables CSS → tokens. Pour remplacer le mécanisme (par exemple passer au filtre SVG plus tard), seule la règle partagée change ; les composants ne portent que l'attribut.

Familles et composants (inventaire tiré des feuilles qui lisent `surface*`, à confirmer à l'implémentation, écart noté en § 13) :

| Famille | Composants |
|---|---|
| Cadre (`chrome`) | `lc-app-shell` : en-tête, menu latéral, barre de page, barre du bas (`app-tabbar`) |
| Contenus (`content`) | `lc-card`, `lc-kpi-card`, `lc-table` et `lc-data-table` (conteneur, cartes du mode téléphone), `lc-message-thread` (zone), `lc-chart` (cadre), `lc-activity-feed`, `lc-choice-card`, `lc-timeline-bar` |
| Couches (`layer`) | `lc-dialog`, `lc-sheet`, tiroir (`drawer`), `lc-menu`, panneau de `lc-combobox`, calendrier de `lc-date-input`, `lc-toggletip`, `lc-toast`, panneau de filtre de colonne |

### 5.2 Modèle de données (tokens)
Nouveaux tokens `sys` (noms `[proposition : noms]`, contrat public une fois validés) :

| Token | Type | Défaut (thème clair) | Bornes | Rôle |
|---|---|---|---|---|
| `sys.material.<f>.fill` | color | couleur actuelle de la famille (cadre : `surface-raised` pour l'en-tête, `surface` pour le menu, via les tokens `shell.*` existants ; contenus et couches : `surface-raised`) | alpha 0,1 à 1 | teinte de la matière |
| `sys.material.<f>.fill-image` | gradient | `none` | § types | dégradé posé sur la teinte |
| `sys.material.<f>.blur` | dimension (px) | `0` | 0 à 40 px | flou de ce qui est derrière |
| `sys.material.<f>.saturate` | number | `1` | 1 à 2 | saturation de ce qui est derrière |
| `sys.material.<f>.edge` | shadow (couches `inset` seulement) | `none` | 1 à 3 couches | reflet de bord |
| `sys.material.<f>.texture` | image | `none` | nom déclaré | motif répété sur la surface |
| `sys.material.<f>.texture-opacity` | number | `0` | 0 à 0,2 `[proposition : plafond]` | intensité du motif |
| `sys.material.<f>.texture-size` | dimension | `256px` | 16 à 1024 px | taille d'un carreau du motif |
| `sys.decor.background-image` | gradient ou image | `none` | § types | fond de l'application, sous `sys.color.background` |
| `sys.decor.texture`, `texture-opacity`, `texture-size` | comme ci-dessus | `none`, `0`, `256px` | idem | motif sur le fond |
| `sys.decor.contrast-sample-1` à `-4` | color (opaque) | `{sys.color.background}` | opaques | couleurs les plus claires et les plus sombres du fond, déclarées par le thème, pour le contrôle de contraste |
| `button.primary-fill-image` | gradient | `none` | § types | dégradé du bouton d'action principale (remplissage plein) |

`<f>` ∈ `chrome`, `content`, `layer`. Les tokens `shell.header-background`, `shell.nav-background`, `card.background` et les autres fonds de composants d'une famille **gardent leur nom** et prennent par défaut la valeur `fill` de leur famille quand ils n'ont pas de valeur propre : les thèmes existants qui les règlent ne changent pas.

**Types nouveaux** (listes blanches, mêmes garde-fous que `values.js` : longueur bornée, aucun `;{}<>\`, aucun commentaire, aucun `@import`) :
- `gradient` : `none`, ou `linear-gradient(` angle en `deg` facultatif, puis 2 à 8 arrêts `couleur [position en %]` `)`, ou `radial-gradient(` `circle|ellipse` facultatif `at X% Y%` facultatif, 2 à 8 arrêts `)`. Couleurs : la grammaire `COLOR` existante. Rien d'autre (pas de `var()`, pas de `url(`, pas de `conic-gradient`, pas de répétition) `[proposition : grammaire]`.
- `image` : `none`, ou `asset(<nom>)` où `<nom>` respecte `^[a-z][a-z0-9-]{0,39}$` et désigne une image **déclarée par le code de l'application** (§ 5.3). Jamais une adresse.

**Couleurs de repli** : pour chaque `fill` d'alpha < 1, le cœur calcule une couleur opaque = `fill` composée sur `sys.color.background` (formule de composition « source sur fond », canaux sRGB). Émise en variable `--lc-sys-material-<f>-fill-solid`. Même calcul pour les fonds de composants d'une famille qui sont transparents.

### 5.3 API / interfaces
**Variables CSS** (préfixe `--lc-sys-`) : une par token, plus `-fill-solid` par famille. Règle partagée (feuille globale) :

```css
[data-lc-material] {
  background-color: var(--_lc-fill);
  background-image: var(--_lc-texture-layer, none), var(--_lc-fill-image, none);
  backdrop-filter: blur(var(--_lc-blur)) saturate(var(--_lc-saturate));
  box-shadow: var(--_lc-edge, none), var(--_lc-own-shadow, none);
}
@supports not (backdrop-filter: blur(1px)) { /* fill → fill-solid, pas de flou */ }
@media (prefers-reduced-transparency: reduce), print { /* fill → fill-solid, pas de flou, pas de texture */ }
@media (forced-colors: active) { /* aucune matière, aucun décor : couleurs du système */ }
```
`[proposition : forme exacte]` ; le principe est fixé : une seule règle, trois cas de repli, et chaque composant ne fait que porter `data-lc-material` et lire sa propre couleur de fond (`--_lc-fill` = son token de fond, qui vaut par défaut le `fill` de sa famille). Quand `blur` vaut `0` et `fill-image`, `texture` et `edge` valent `none`, la règle n'émet aucun `backdrop-filter` (`none`) : rendu identique à aujourd'hui.

**Repli quand il n'y a pas de flou mais une couleur transparente** : si un thème met un `fill` transparent avec `blur: 0`, la surface reste transparente (choix du thème). Le contrôle de contraste la teste quand même sur les échantillons de fond.

**Images déclarées** (`@lionelcointot/ui-angular`) :
```ts
provideLcThemeAssets({ grain: '/assets/theme/grain.png', 'fond-taches': '/assets/theme/fond.webp' })
```
Adresse admise : chemin relatif à l'application (`/` ou `./`, sans `..`, sans `//`), ou `data:image/(png|webp|avif|svg+xml);base64,…` ; toute autre (http, https, autre origine) est refusée en développement (avertissement `isDevMode()`) et ignorée (le token vaut alors `none`). Côté `lc-tokens build`, un thème fichier peut déclarer ses images dans une clé `$assets` (`{ "grain": "./grain.png" }`, chemin relatif au fichier du thème, même règle) ; la compilation les écrit dans la feuille comme adresse relative ou `data:` `[proposition : copie ou intégration]`. Un thème enregistré à l'exécution (`registerThemes`, Theme builder) ne peut **que** nommer une image déjà déclarée : sa validation refuse tout `url(` comme aujourd'hui.

**Contrôle de contraste** (`checkContrast`, CLI `lc-tokens check`) :
- une couleur transparente est composée sur chacun des 4 échantillons de fond (`contrast-sample-*`) ; chaque paire est testée sur chaque échantillon, le pire ratio compte ;
- un dégradé (`fill-image`, `background-image`, `button.primary-fill-image`) : chaque arrêt est composé de la même façon et testé ;
- nouvelles paires contrôlées : `on-surface`, `on-surface-muted` sur le `fill` de chaque famille ; `on-primary` sur chaque arrêt de `button.primary-fill-image` ; seuils inchangés (4,5:1 texte) ;
- la couleur de repli opaque est aussi testée ;
- une texture n'est pas analysable : son intensité est plafonnée (§ 5.2) `[proposition]`.
- Code d'issue nouveau : `contrast-translucent` (paire, échantillon, ratio). Un thème en échec est refusé par `lc-tokens build` et signalé par `registerThemes` (même comportement qu'aujourd'hui pour les paires opaques).

### 5.4 Interface utilisateur
**Pas d'impact visible avec les thèmes existants** (O4, prouvé par CA-1). Avec un thème qui l'active :
- Direction : choisie par l'utilisateur le 2026-12-08 sur captures (canvas « Essais de verre », https://claude.ai/artifact/5VHduZqNgaCZ9Hc3ZQ5Qce) : verre dépoli sur fond doux (taches pâles et floues).
- Storybook : un thème de démonstration « Verre » (fond doux généré en dégradés, pas d'image) dans le sélecteur de thème de Storybook, et une page « Thèmes / Effets et décor » qui montre les trois familles et le bouton principal, en clair et en sombre.
- Theme builder : les nouveaux tokens apparaissent en lecture seule dans un groupe « Effets et décor » `[proposition]` ; l'édition viendra si un consommateur la demande.
- Accessibilité : le décor et la texture sont posés par CSS (pas d'élément lu par le lecteur d'écran) et ne captent pas le pointeur ; l'anneau de focus et les filets restent opaques.
- Brief `ui-ux-designer` : à faire en relecture (§ 13).

## 6. Cas limites et gestion des erreurs
- Surface d'une famille posée dans une autre surface floutée (carte dans un tiroir) : le navigateur ne floute que le contenu de la surface parente (« backdrop root ») ; rendu correct mais plus faible ; documenté, pas corrigé.
- Thème qui met une couleur transparente sur un fond de composant hors famille (champ de saisie) : rien ne l'empêche (contrat actuel), mais le contrôle de contraste la compose aussi sur les échantillons.
- `prefers-reduced-transparency` absent (Firefox, Safari) : la personne ne peut pas demander le plein par ce moyen ; repli écrit (ADR-0009) : rien de cassé, le verre reste, la lisibilité est garantie par le contrôle de contraste.
- Image déclarée introuvable (404) : la surface garde sa couleur ; aucune erreur visible.
- Nom d'image inconnu dans un thème : refus à la validation (`unknown-asset`), avertissement en développement à l'exécution.
- Thème sombre : mêmes tokens dans `dark.tokens.json`, mêmes contrôles.
- Impression : aucune matière, aucun décor.

## 7. Sécurité, performance, observabilité
- **Sécurité et données** (à compléter par `security-reviewer`) :
  - Aucune donnée personnelle.
  - Injection CSS : valeurs nouvelles en listes blanches fermées (§ 5.2) ; `url(` toujours refusé dans un thème ; les adresses d'image viennent seulement du code de l'application ou du fichier de thème compilé.
  - Fuite ou pistage par image distante : adresses d'une autre origine refusées.
  - Politique de sécurité du contenu (CSP) : `img-src 'self' data:` suffit ; documenté dans le `README` des tokens.
  - Cas d'abus retenus : thème à l'exécution qui glisse `url(https://…)` (CA-11) ; nom d'image forgé (CA-11) ; dégradé qui embarque `var(` ou `url(` (CA-10).
- **Performance** : le flou coûte du calcul à chaque défilement. Bornes : flou plafonné à 40 px, un seul niveau de flou par surface. Mesure sur téléphone réel non automatisable : risque noté en § 12.
- **Logs** : avertissements console en développement seulement (règle du kit).

## 8. Alternatives envisagées
| Option | Avantages | Inconvénients | Retenue ? |
|---|---|---|---|
| A. Couleurs `sys.color.surface*` transparentes, flou posé à la main par l'application | Rien à changer dans le kit | Champs, pastilles et panneaux deviennent transparents (vu sur captures) ; flou non générique ; aucun repli | Non |
| B. Matière par famille, règle partagée, repli calculé (cette spec) | Générique, neutre par défaut, un seul endroit à changer | Nouveau contrat de tokens ; contrôle de contraste plus complexe | **Oui** |
| C. Un token de matière par composant | Réglage très fin | Des dizaines de tokens, thèmes difficiles à écrire, cohérence non garantie | Non |
| D. Feuille de style libre fournie par le thème (niveau 3) | Liberté totale | Pas de contrôle de contraste, risque d'injection, chaque thème reteste tout | Non |

## 9. Plan de test
- Unitaires (`senior-developer`) : grammaire `gradient` et `image` (acceptés, refusés) ; composition alpha ; calcul des couleurs de repli ; émission CSS (build et exécution, parité) ; registre d'images.
- Acceptation (`qa-engineer`, à partir des `CA-n`) : tests du cœur de thème (Node) ; tests en navigateur réel, Chromium et WebKit (Playwright, ADR-0009), sur une page Storybook avec le thème « Verre » : styles calculés, émulation `prefers-reduced-transparency` et `forced-colors` (Chromium).
- Bout en bout : N/A (bibliothèque sans parcours) ; la maquette Syndeo servira de consommateur réel après fusion.
- Architecture : test qui vérifie que tout composant de l'inventaire (§ 5.1) porte `data-lc-material` et qu'aucun composant n'écrit `backdrop-filter` en dehors de la règle partagée.

## 10. Critères d'acceptation
- [ ] CA-1 : avec les thèmes `default`, `dark` et les thèmes compilés de copro-ticket et de Syndeo, les variables CSS existantes ont les mêmes valeurs qu'avant, et sur la page de référence Storybook aucun élément n'a de `backdrop-filter` différent de `none` ni de `background-image` nouveau (Chromium et WebKit).
- [ ] CA-2 : avec un thème qui règle `sys.material.content.blur` à `18px` et `saturate` à `1.5`, chaque composant de la famille « contenus » a `backdrop-filter: blur(18px) saturate(1.5)` calculé ; les composants des familles cadre et couches gardent `none`.
- [ ] CA-3 : même preuve pour les familles cadre et couches, chacune isolée des deux autres.
- [ ] CA-4 : avec les trois familles transparentes, les champs de saisie, pastilles, badges, interrupteurs et boutons autres que l'action principale gardent un fond opaque.
- [ ] CA-5 : sous `prefers-reduced-transparency: reduce` (émulé, Chromium) et à l'impression, toute surface d'une famille a `backdrop-filter: none`, un fond égal à sa couleur de repli, et aucune texture.
- [ ] CA-6 : sous `forced-colors: active` (émulé, Chromium), aucune surface n'a de flou, de dégradé ni de texture, et le fond de l'application n'a pas d'image.
- [ ] CA-7 : la feuille globale contient le bloc `@supports not (backdrop-filter: …)` qui remplace chaque `fill` par sa couleur de repli (test statique de la feuille compilée).
- [ ] CA-8 : la couleur de repli de `rgba(255,255,255,0.6)` sur `#eef1f4` vaut la composition attendue (valeur calculée par le test, à 1 unité près par canal) ; même calcul au build et à l'exécution.
- [ ] CA-9 : `lc-tokens check` refuse un thème dont `on-surface-muted` sur le `fill` d'une famille composé sur un échantillon sombre passe sous 4,5:1, en nommant la paire, l'échantillon et le ratio (`contrast-translucent`) ; il accepte le thème de démonstration « Verre ».
- [ ] CA-10 : la validation accepte les dégradés de la liste de référence du test et refuse : `url(`, `var(`, `conic-gradient`, plus de 8 arrêts, une couleur hors grammaire, un `;`.
- [ ] CA-11 : un thème enregistré à l'exécution avec `asset(nom-inconnu)` ou une valeur contenant `url(` est refusé (`unknown-asset`, `invalid-value`) ; `provideLcThemeAssets` ignore une adresse `https://…` ou une autre origine et prévient en développement.
- [ ] CA-12 : avec `sys.decor.background-image` réglé, l'élément racine de `lc-app-shell` a ce fond calculé, et la texture du décor est posée sans élément du DOM lu par le lecteur d'écran et sans capter le pointeur.
- [ ] CA-13 : avec `button.primary-fill-image` réglé, `button[lcButton]` d'action principale en remplissage plein a ce `background-image` ; les autres boutons n'en ont pas ; `on-primary` est contrôlé sur chaque arrêt.
- [ ] CA-14 : `renderThemeCss` (exécution) et `lc-tokens build` émettent les mêmes variables et valeurs pour les nouveaux tokens (test de parité existant étendu).
- [ ] CA-15 : test d'architecture : chaque composant de l'inventaire porte `data-lc-material` de la bonne famille, et `backdrop-filter` n'apparaît dans aucune feuille de composant.

## 11. Découpage en tâches
- [ ] T1 : tokens et cœur de thème : groupes `sys.material` et `sys.decor`, `button.primary-fill-image`, types `gradient` et `image`, validation, couleurs de repli, émission build et exécution (M, CA-8, CA-10, CA-14)
- [ ] T2 : contrôle de contraste avec alpha et dégradés, nouvelles paires, code `contrast-translucent` (M, CA-9)
- [ ] T3 : registre d'images `provideLcThemeAssets` et `$assets` au build (S, CA-11)
- [ ] T4 : règle partagée et replis dans la feuille globale ; cadre et décor de `lc-app-shell` (M, CA-5, CA-6, CA-7, CA-12)
- [ ] T5 : familles contenus et couches, bouton principal (M, CA-2, CA-3, CA-4, CA-13, CA-15)
- [ ] T6 : thème de démonstration « Verre » et page Storybook, Theme builder en lecture seule (S, CA-1, CA-9)
- [ ] T7 : `DESIGN.md` (règle du flou réécrite), `README` des tokens (CSP, images), catalogue, ADR-0015 acceptée (S)

## 12. Risques et questions ouvertes
- **Choix par défaut à confirmer** (marqués `[proposition]`) : noms des tokens ; plafond de la texture à 0,2 ; grammaire des dégradés ; copie ou intégration des images au build ; Theme builder en lecture seule.
- **Dettes** : `prefers-reduced-transparency` hors Baseline (Firefox, Safari : pas de demande possible par ce moyen) ; contraste d'une texture non mesuré (seulement plafonné) ; flou affaibli dans une surface déjà floutée.
- **Risque** : coût du flou sur un téléphone ancien, non mesurable automatiquement ; à observer sur la maquette Syndeo.
- **Questions ouvertes** : aucune bloquante à ce stade ; les relectures peuvent en ajouter.

## 13. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|
| | `cadreur` | cadrage et spec | | |
| | `architect` | conception | | |
| | `security-reviewer` | conception | | |
| | `qa-engineer` | plan de test | | |
| | `ui-ux-designer` | écran | | |

**Écarts constatés à l'implémentation** : aucun pour l'instant.
