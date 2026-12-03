# Spec : cartes repliables dans `lc-table` (lignes de saisie sur conteneur étroit)

- **Statut** : brouillon v1 (2026-12-03), à relire par `cadreur`, `architect`, `qa-engineer` et `ui-ux-designer`, puis à valider par l'utilisateur. Aucun code.
- **Auteur** : session principale
- **Date** : 2026-12-03
- **ADR liés** : 0001 (jetons), 0009 (cible navigateurs), 0010 (options groupées), 0011 (mouvement), 0013 (entrée sans objet dans un mode : ignorée, avertissement en développement). Aucun ADR nouveau.
- **Remplace** : la spec `2026-12-lignes-de-saisie-repliables.md` (branche `feat/disclosure-colonnes`, non fusionnée), dont l'utilisateur a refusé la base. Sa matière utile est reprise ici : dessin T4c, alignements, contour d'erreur, mention « à corriger », façon de mesurer.
- **Dessins** : branche `docs/dessins-saisie-en-tableau`, `docs/design/explorations/2026-12-saisie-en-tableau/` : `T4c-chevron-a-gauche-equilibre.html`, `commun.css`, `T4c-*.png`, `T-large-1280.png`.
- **Fiche de cadrage du lot** : même branche, `docs/specs/2026-12-lot-saisie-en-tableau-cadrage.md` (sujet 1).

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** (2026-12-03) :
  - Sur les dessins : « ça sera un mélange entre T2 et T3. Globalement, c'est reprendre T2, mais pouvoir replier, déplier, avec généralement une propriété open qui peut être pilotée, et comme ça, on pourra par défaut tout déplier et les personnes pourront replier si jamais sur téléphone pour avoir un seul formulaire à la fois. »
  - Sur le rangement des champs : « ça doit être des flexbox, je suppose, wrapper. Est-ce qu'ils peuvent faire ça automatiquement en fonction de la place disponible »
  - Sur le chevron : « Ben la t4c mais il faudrait aussi que le chevron soit aligné »
  - Sur l'erreur : « Je ne mettrai pas de pastille, car le contour rouge suffit et l'erreur du formulaire avec la raison sur la case en question est suffisante »
  - Sur le composant de base, à la question « on part du panneau repliable plutôt que du tableau du kit ? » : « Ben il faudrait le tableau du kit et evoluer pour que les cartes aient l'animation »
  - Sur l'essai des cartes (page d'essai hors dépôt, une zone de repli par champ) : « Voila l'animation un peu bugger », puis « Non lais t'empete pas on verra avec le vrai composant ».
  - Sur la suite : « On va donc d'abord faire les evolution de ui kit dans un premeir temps en le faisant relire poar l'equipe d'agent ».
- **Besoin en trois phrases** : une application saisit plusieurs lignes de même forme (quelques champs par ligne, une action de retrait). Sur un conteneur large, c'est un tableau ; sur un conteneur étroit, chaque ligne du même tableau devient une carte que l'on replie et déplie, avec le mouvement des cartes du kit. Une carte qui contient un champ en erreur se signale seule, par son contour.
- **D'où vient le besoin (consommateur identifié)** : une application consommatrice du kit a un écran de saisie en tableau qu'elle rend aujourd'hui sans le kit (fiche de cadrage du lot, section 0).
- **Décisions de l'utilisateur** : les cartes vivent dans `lc-table`, que le kit fait évoluer pour que leur repli soit animé ; direction T4c (chevron à gauche du titre, aligné, corbeille à droite) ; état ouvert pilotable ; tout déplié par défaut ; pas de pastille d'erreur, un contour rouge sur la carte et la raison sous le champ ; l'ouverture des cartes en erreur à la validation est livrée en deux étapes (« Oui, en deux étapes ») : elle vient avec la spec « erreur de formulaire » ; le mouvement se juge sur le vrai composant.
- **Décisions de la session** (aucune n'a été demandée telle quelle). **À confirmer par l'utilisateur : D3, D6, D8. Tranchées par la session : les autres.**
  - **D1. Un mode, pas un composant.** `lc-table` reçoit une entrée `cards`. Sans elle, rien ne change, ni à l'écran ni dans le DOM.
  - **D2. Le passage en cartes dépend de la largeur du tableau, pas de celle de la fenêtre, à un seuil fixe de 50rem** (celui du dessin : `T4c-chevron-a-gauche-equilibre.html` lignes 19 et 26). Il n'est pas réglable : une requête de conteneur ne lit pas de variable, et aucun consommateur ne demande un autre seuil.
  - **D3. Avec `cards`, le tableau n'a ni tri, ni groupes, ni cases à cocher, ni pied, ni en-tête ou colonne collants**, dans les deux présentations. En cartes, la rangée de titres de colonnes n'est pas affichée : le tri n'aurait pas de bouton, et une case ou un sous-total n'ont pas de place dessinée dans T4c. Ces entrées sont ignorées, avec un avertissement en développement (ADR 0013, point 2).
  - **D4. La carte se dévoile d'un seul bloc, de haut en bas**, comme `lc-card` repliable, avec les mêmes jetons (`disclosure.*`). C'est la leçon de l'essai refusé par l'utilisateur, où chaque rangée de champs s'ouvrait de son côté. Le moyen proposé (5.5) n'est pas prouvé : **la première tâche le prouve dans le vrai composant et l'utilisateur le juge sur son téléphone avant le reste** (T1).
  - **D5. Le contour d'erreur et la mention « à corriger » ne valent qu'en cartes.** En tableau, tous les champs sont visibles et portent leur propre signal.
  - **D6. En cartes, l'action (la corbeille) est atteinte au clavier après les champs de sa carte**, alors qu'elle est dessinée en haut à droite. C'est l'ordre des colonnes du tableau, gardé tel quel.
  - **D7. Chaque contrôle d'une cellule est posé dans un `lc-form-field`.** Règle d'usage, écrite dans la documentation et montrée par les stories : c'est lui qui retarde `aria-invalid` jusqu'à ce que le champ soit touché, et qui fournit le libellé.
  - **D8. Restent à l'application** : le bouton « Tout replier / Tout déplier » (elle écrit `collapsedRows`), l'ajout et le retrait de lignes, le texte du titre et du résumé d'une carte.
  - **D9. Ouverture des cartes en erreur à la validation, défilement, focus, secousse** : spec « erreur de formulaire », qui retirera des clés de `collapsedRows`. Livré ici : une carte repliée qui contient une erreur garde son contour et reste fermée.
  - **D10. Au survol, le bouton de repli prend le fond léger des boutons du tableau** (`table.component.css` lignes 221 à 226) ; le dessin soulignait le titre. Seul écart visible avec T4c, à signaler à l'utilisateur.
- **Taille** : Fonctionnalité.
- **Jalon** : lot « saisie en tableau », sujet 1. **Laissé à d'autres specs** : « erreur de formulaire » (D9) ; `lc-file-slot` (sujet 2) ; la carte cliquable (sujet 3) ; le total visible (sujet 4) ; un mode cartes pour `lc-data-table` et `lc-tree-table`.
- **Angles ouverts** :
  - [x] Architecture : entrées publiques nouvelles sur un composant existant, DOM modifié quand le mode est actif.
  - [x] Écran : dessin choisi par l'utilisateur (T4c).
  - [ ] Sécurité et données : fermé. Aucune donnée lue, écrite ni envoyée ; le contenu des cellules est celui de l'application.

## 1. Contexte et problème
- `lc-table` est un `<table>` natif (`packages/angular/data/src/table/table.component.ts` ligne 27 et suivantes) : une ligne par donnée (ligne 85), une cellule par colonne, remplie par un gabarit `ng-template[lcCell]` quand l'application en donne un (lignes 96 à 98, `cell.directive.ts` ligne 13). Il sait trier, grouper, cocher, totaliser (entrées lignes 173 à 187).
- Il n'a aucun mode cartes : `table.component.css` ne contient aucune règle `@container` ; sous 600 px de fenêtre, il défile horizontalement, calé par colonne (lignes 117 à 130). Des champs de saisie y sont inutilisables sur téléphone.
- Les replis du kit sont animés par `collapse.css` (`packages/angular/layout/src/disclosure/collapse.css`), qui demande une enveloppe unique autour du contenu. Les cellules d'une ligne de tableau sont des sœurs : il n'y a pas d'enveloppe unique possible sans casser le tableau.
- Essai du 2026-12-03 (page hors dépôt, Chromium puis iPhone de l'utilisateur) : un vrai `<table>` dont les lignes passent en `display: flex` sous un seuil de conteneur donne bien des cartes, y compris sous Safari sur iPhone (vidéo de l'utilisateur). Avec une enveloppe de repli par cellule, le repli est animé mais chaque rangée de champs s'ouvre de son côté : refusé (« un peu bugger »).

## 2. Objectifs
- **O1** : un seul arbre d'éléments, donc des champs créés une seule fois : tableau quand le conteneur est large, cartes repliables quand il est étroit, sans rien recréer au passage.
- **O2** : le repli d'une carte a le mouvement des cartes du kit : un seul bloc qui se dévoile de haut en bas, mêmes durées, même courbe.
- **O3** : l'état replié est piloté par l'application ; tout est déplié par défaut ; un changement de présentation ne le modifie pas.
- **O4** : une carte qui contient un champ en erreur le signale seule, sans entrée de l'application, sans pastille.
- **O5** : rien ne change, ni à l'écran ni dans le DOM, pour un `lc-table` sans `cards`.
- **O6** : en cartes, les alignements de T4c demandés par l'utilisateur sont tenus et mesurés.
- **O7** : utilisable au clavier et au lecteur d'écran dans les deux présentations, dans les limites écrites en D6 et en section 12.

## 3. Hors périmètre (non-objectifs)
- `lc-data-table` et `lc-tree-table` : aucune modification, y compris des aides partagées (`table-shared.ts` : aucune signature ne change).
- Tri, groupes, sélection, pied, en-tête et colonnes collants dans un tableau qui a `cards` (D3).
- Le déclencheur « validation refusée » : ouverture des cartes en erreur, défilement, focus, secousse (D9).
- Le bouton « Tout replier / Tout déplier », l'ajout et le retrait de lignes, « une seule carte ouverte à la fois » en entrée du kit (l'application peut le faire en écrivant `collapsedRows`).
- Un seuil réglable (D2).
- Des rôles ARIA de tableau forcés en cartes (section 12).
- Tout vocabulaire de métier.

## 4. Utilisateurs et cas d'usage
**Utilisateur principal** : la personne qui saisit plusieurs lignes dans une application consommatrice, sur ordinateur ou sur téléphone. **Non confirmé par l'utilisateur du projet** pour ce kit générique : c'est l'application qui connaît son public.

| Acteur | Cas d'usage | Résultat attendu |
|---|---|---|
| Personne qui saisit, grand écran | Remplir plusieurs lignes à la suite | Un tableau : colonnes alignées sous leurs titres, rien à déplier |
| Personne qui saisit, téléphone | Remplir une ligne à la fois | Une carte par ligne, qu'elle replie et déplie d'un geste ; les champs se rangent seuls selon la place |
| Personne qui saisit | Corriger après une validation refusée | La carte fautive a un contour rouge épais, ouverte comme repliée ; la raison est écrite sous le champ |
| Développeur d'application | Monter l'écran | Il garde son `lc-table`, ses colonnes et ses gabarits `lcCell`, ajoute `cards` et un gabarit de titre |

## 5. Solution proposée
### 5.1 Vue d'ensemble
- Point d'entrée `data`, composant `lc-table`. Aucun import nouveau entre points d'entrée : la feuille `collapse.css` de `layout` n'est pas reprise ; seuls ses jetons le sont (`--lc-disclosure-*`, des variables globales).
- Avec `cards`, chaque ligne de données reçoit en tête une cellule de plus, la **tête de carte** (un bouton de repli : chevron, puis le gabarit de titre) ; la rangée de titres reçoit une cellule vide en regard.
- **Présentation en tableau** (conteneur de 50rem ou plus) : la tête de carte n'est pas affichée (`display: none`, cellule d'en-tête comprise) ; le tableau est le tableau natif d'aujourd'hui ; l'état replié n'a aucun effet.
- **Présentation en cartes** (conteneur de moins de 50rem) : par une requête de conteneur, le tableau et son corps passent en blocs, la rangée de titres est masquée à l'œil, chaque ligne devient une boîte flexible qui passe à la ligne (`display: flex; flex-wrap: wrap`). La tête de carte prend la première rangée ; la cellule de la colonne d'action remonte à sa droite (`order`) ; les autres cellules sont les champs, rangés seuls. Une carte repliée n'affiche que sa première rangée.
- Aucune enveloppe n'est ajoutée dans les cellules : les gabarits `lcCell` sont rendus au même endroit, une seule fois (O1).
- Le seuil est une requête de conteneur : précédent `packages/angular/forms/src/file-upload/file-upload.component.css` ligne 182. Le conteneur interrogé est l'hôte (aujourd'hui c'est `.lc-table__scroll` qui porte `container-type`, `table.component.css` ligne 9 ; un élément ne peut pas se styler d'après sa propre largeur, et le cadre de `.lc-table__scroll` doit changer en cartes).
- **Où vivent les styles** : `table.component.css` pour tout ce qui vise les éléments du gabarit du tableau ; `packages/angular/styles/ui-angular.css` pour ce qui vise le contenu des gabarits `lcCell` (il porte la portée de style de l'application) : masquage du libellé de `lc-form-field` en tableau, et les règles `:has([aria-invalid='true'])` (contour, mention).
- **ADR 0013** : pas de fusion de composants ; une entrée qui active un mode. Les entrées sans objet dans ce mode sont ignorées avec un avertissement en développement (D3).
- **Ce qui est prouvé** (essais hors dépôt, Chromium, plus l'iPhone de l'utilisateur pour le premier point) : lignes de `<table>` en cartes par requête de conteneur ; contour d'erreur par `outline` à décalage négatif (suit le rayon, ne change pas la hauteur, reste dessiné en contrastes forcés) ; un texte en `display: none`, rendu « masqué à l'œil » par `:has([aria-invalid='true'])`, entre dans le nom accessible du bouton et en sort. **Ce qui ne l'est pas** : le mouvement de 5.5 ; le vrai composant Angular ; `lcReveal`, `lcFlip` et la sortie `.lc-leave` sur une ligne en boîte flexible ; WebKit et Firefox pour tout sauf le premier point ; le lecteur d'écran.

### 5.2 Modèle de données
N/A : aucune donnée. Un état nouveau, `collapsedRows`, tenu par l'application.

### 5.3 API / interfaces
**Ajouts au contrat public**

| Élément | Forme | Rôle |
|---|---|---|
| `lc-table` : `cards` | `input(false, { transform: booleanAttribute })` | Active le mode : cartes repliables quand le tableau fait moins de 50rem de large, tableau sinon. |
| `lc-table` : `collapsedRows` | `model<ReadonlySet<unknown>>(new Set())` | Clés `trackBy` des lignes repliées (nouveau `Set` à chaque changement, comme `selection`, `table.component.ts` ligne 187). Vide : tout est déplié. Sans effet à l'écran en tableau. |
| `ng-template[lcCardHeader]` | directive, contexte `{ $implicit: row, expanded: boolean }` | Contenu du bouton de repli d'une carte : titre, et résumé si l'application en met un. Absent : le texte de la première colonne qui n'est pas l'action. |
| `LcTableColumn.cardAction` | `boolean`, défaut `false` | En cartes, la cellule de cette colonne est placée dans la première rangée, à droite du bouton de repli, sans libellé. Une seule colonne peut le porter. |
| `LC_LABELS.tableCardNeedsFix` | « à corriger » (anglais fourni) | Ajouté au nom du bouton de repli d'une carte qui contient une erreur. |

- Entrées plates : deux entrées et un champ de colonne, pas d'objet de réglages (ADR 0010 : à partir de trois entrées d'une même fonction).
- **Réemplois, sans ajout** : la largeur de départ d'un champ en cartes est `width` de sa colonne (`table-model.ts` ligne 18), avec un défaut exprimé en jetons d'espacement (équivalent de 160 px) ; le champ s'étire pour remplir sa rangée. Le libellé d'un champ en cartes est celui de son `lc-form-field` ; pour une cellule sans `lc-form-field`, le kit affiche le titre de la colonne au-dessus de la valeur.
- **Ignorées avec `cards`, avertissement en développement** (une fois par cause) : `groupBy`, `footer`, `selectable`, `stickyHeader`, `sortable` et `sticky` d'une colonne, une seconde colonne `cardAction`. `sort` et `selection` ne sont alors jamais écrits.
- **Inchangé** : tout le reste (`data`, `columns`, `trackBy`, `caption`, `captionHidden`, `loading`, `stale`, `emptyMessage`, `rowClass`, `density`, `lcCell`).
- **Contrat de structure pour les tests** (non public) :
  - hôte : classe `lc-table--cards` quand le mode est actif ;
  - tête de carte : `td.lc-table__card-header`, premier enfant de chaque ligne de données ; son bouton `button.lc-table__card-toggle` porte `aria-expanded` ; chevron `.lc-table__card-chevron` ; mention `.lc-table__card-needs-fix`, dans le bouton, après le contenu du gabarit ;
  - cellule d'action : `td.lc-table__cell--card-action` ;
  - ligne repliée : classe `lc-table__row--collapsed` ; ligne dont le repli est en cours d'animation : attribut `data-lc-toggling` ;
  - la présentation se lit par le `display` calculé d'une ligne de données : `table-row` en tableau, `flex` en cartes ;
  - le contour d'erreur est porté par la ligne (`tr`), par la propriété `outline`.
- **Exemple d'usage** (noms d'exemple) :
```html
<lc-table cards caption="Lignes" [data]="rows()" [columns]="columns" [trackBy]="rowId" [(collapsedRows)]="collapsed">
  <ng-template lcCardHeader let-row let-expanded="expanded">
    <span class="title">{{ row.title }}</span>
    @if (!expanded) { <span class="summary">{{ row.summary }}</span> }
  </ng-template>
  <ng-template lcCell="code" let-row>
    <lc-form-field label="Code"><input lcInput [formField]="row.form.code" /></lc-form-field>
  </ng-template>
  <ng-template lcCell="remove" let-row>
    <button lcButton … [attr.aria-label]="'Retirer ' + row.title" (click)="remove(row)">…</button>
  </ng-template>
</lc-table>
<!-- columns : [{ id: 'code', header: 'Code', width: '6rem', value: … }, …, { id: 'remove', header: '', cardAction: true, value: … }] -->
```

### 5.4 Interface utilisateur
Direction choisie par l'utilisateur : **T4c**. Aucune couleur, taille ni durée en dur : tout passe par les jetons.

**Présentation en cartes**
- **Cadre du tableau** : le cadre, le fond et le défilement de `.lc-table__scroll` disparaissent (les cartes ont leur ombre, qu'un défilement rognerait) ; le titre du tableau (`caption`) reste au-dessus, en bloc.
- **Surface** : chaque ligne est une carte aux jetons de `lc-card` en élévation 1, avec leurs replis (`--lc-card-radius`, `--lc-card-background`, `--lc-card-line-color`, `--lc-sys-shadow-1` : `packages/angular/layout/src/card/card.component.css` lignes 13 à 15) ; en contrastes forcés, un vrai bord (même fichier, lignes 42 à 47). Cartes séparées par `space-3`. Pas de fond de survol sur la carte.
- **Marges** (dessin : lignes 28 et 29) : `space-4` à gauche et à droite ; carte repliée, `space-2` au-dessus et au-dessous de la première rangée ; carte ouverte, `space-3` entre la première rangée et le premier champ, `space-4` sous les champs.
- **Première rangée** : le bouton de repli (chevron à gauche, puis le gabarit de titre), puis la cellule d'action à droite. Le bouton occupe toute la largeur restante ; cible tactile de 44 px au moins.
- **Alignement demandé par l'utilisateur** (dessin : lignes 35 à 40, 59 et 60) :
  - le **tracé** du chevron (le dessin de l'icône avec son trait, pas sa boîte) est sur la même verticale que le bord gauche des champs ; la marge propre du tracé vaut 5/24 de la taille de l'icône (`packages/angular/src/lib/icon/default-icons.ts` ligne 28 : `m6 9 6 6 6-6` dans une boîte de 24, trait de 2) ; la boîte du chevron recule d'autant ;
  - l'espace entre le bord de la carte et le bord gauche du tracé est égal à l'espace entre le bord droit du tracé et le début du titre ;
  - un bouton à icône seule du kit (`lc-button--icon-only`, `packages/angular/src/lib/button/button.component.ts` ligne 32) placé dans la cellule d'action dépasse vers la marge droite pour que la boîte de son icône tombe sur le bord droit des champs ;
  - le chevron et l'action sont centrés en hauteur sur le bouton de repli, replié comme déplié.
- **Survol et focus du bouton de repli** : fond léger au survol (D10) ; anneau de focus du kit ; le bouton garde `space-2` de marge interne, compensée par une marge négative égale, pour que le fond et l'anneau ne collent pas au chevron.
- **Sens du chevron** : celui de `lc-card` et du dessin, vers le bas replié, demi-tour déplié, en `--lc-disclosure-chevron-duration`.
- **Champs** : rangés seuls, chacun avec sa largeur de départ, étirés pour remplir leur rangée, séparés par `space-3`. Libellé visible au-dessus du contrôle. Le texte d'une cellule passe à la ligne (la règle `white-space: nowrap` du tableau, `table.component.css` ligne 59, est levée en cartes).
- **Carte en erreur** : le filet fin de la carte disparaît et un contour intérieur le remplace, d'épaisseur `border-width-thick` et de couleur `color-error` : `outline` à décalage négatif égal à son épaisseur, sur la ligne ; l'ombre de relief reste ; la hauteur ne change pas. Ouverte comme repliée. Pas de pastille.
- **Mention « à corriger »** : dans le bouton de repli, en `display: none` ; quand la carte contient `[aria-invalid='true']`, elle devient masquée à l'œil et lue : « Ligne 3, à corriger ».
- **Titre et résumé** : contenu de l'application. La story de démonstration reprend le dessin (lignes 44, 45 et 49) : titre en `font-size-lg` et `semibold`, résumé en `font-size-sm` atténué, absent quand la carte est ouverte.

**Présentation en tableau** : le tableau d'aujourd'hui (cadre, rangée de titres, filets). Le libellé de chaque `lc-form-field` posé dans une cellule est masqué à l'œil et reste le nom accessible du contrôle. La cellule d'action est à sa place de colonne. Ni tête de carte, ni contour d'erreur de ligne, ni mention.

**États** : chargement, trois lignes de squelette, en blocs en cartes ; vide, le message d'aujourd'hui, en bloc ; ni l'un ni l'autre n'a de tête de carte.

### 5.5 Comportement
- **Repli par l'utilisateur** : un clic sur le bouton de repli ajoute ou retire la clé de la ligne dans `collapsedRows` (nouveau `Set`). Rien d'autre n'écrit `collapsedRows` dans le kit.
- **Mouvement (D4, moyen proposé, à prouver en T1)** : en cartes, les cellules de champ d'une carte repliée ne sont pas affichées. Au changement d'état d'une ligne, le composant mesure sa hauteur avant, applique l'état, mesure sa hauteur après, puis anime la hauteur de la ligne de l'une à l'autre, la ligne rognant son contenu pendant ce temps (les champs restent affichés jusqu'à la fin d'un repli). Les champs s'estompent et glissent de `--lc-disclosure-offset`, comme le corps de `collapse.css`. Durées `--lc-disclosure-enter-duration` à l'ouverture, `--lc-disclosure-exit-duration` au repli, courbe `--lc-sys-easing-standard` : celles de `lc-card` (`motion.tokens.json` lignes 226 à 231). L'animation passe par l'aide du kit qui lit les jetons (`lcAnimate`, `packages/angular/src/lib/motion/runtime/animate.ts` ligne 21). Hors animation, la ligne n'a ni hauteur imposée ni rognage : un anneau de focus ou une raison d'erreur ne sont jamais coupés.
  - Un clic pendant une animation repart de la hauteur courante.
  - Sous mouvement réduit : aucun mouvement, l'état final à l'image suivante.
  - Un changement de `collapsedRows` par l'application anime de la même façon les lignes concernées, dans la limite de `LC_MOTION_MAX_ROWS` lignes par changement ; au-delà, sans mouvement.
  - En tableau : aucune mesure, aucune animation.
- **Passage d'une présentation à l'autre** : instantané, par CSS. `collapsedRows` n'est pas modifié et n'émet rien.
- **Focus au passage** : si le bouton de repli a le focus quand le tableau passe en présentation tableau, il cesse d'être affiché et le focus se perdrait (vérifié sur l'essai) : le composant le pose alors sur le premier élément atteignable de la même ligne. Si un champ a le focus dans une ligne qui redevient une carte repliée : le focus va sur le bouton de repli de cette ligne. Un seul `ResizeObserver`, sur l'hôte, et seulement avec `cards`.
- **Retrait d'une ligne qui a le focus** (la corbeille vient d'être activée) : le focus va sur le premier élément atteignable de la ligne suivante, à défaut de la précédente, à défaut sur la zone du tableau (`.lc-table__scroll`, déjà atteignable : `table.component.ts` ligne 27). Avec `cards` seulement, par la fonction que le tableau passe déjà à `guardLeavingRows` (ligne 238), sans changer sa signature.
- **Ordre de tabulation** : en cartes, bouton de repli, champs de la carte ouverte dans l'ordre des colonnes, action à sa place de colonne (D6) ; aucun champ d'une carte repliée. En tableau, l'ordre des colonnes.
- **Entrée, déplacement et sortie des lignes** : `lcReveal`, `lcFlip` et `.lc-leave` restent en place dans les deux présentations.

## 6. Cas limites et gestion des erreurs
- **Largeur exactement à 50rem** : tableau.
- **Aucune colonne `cardAction`** : la première rangée ne contient que le bouton de repli.
- **Pas de gabarit `lcCardHeader`** : le bouton contient le texte de la première colonne qui n'est pas l'action.
- **Clé de `collapsedRows` qui ne correspond à aucune ligne** : ignorée, sans avertissement (une ligne retirée laisse sa clé ; l'application nettoie si elle veut).
- **`trackBy` qui renvoie deux fois la même clé** : les deux lignes se replient ensemble ; avertissement en développement, comme pour la sélection (`table.component.ts` lignes 216 à 221).
- **Ligne ajoutée** : dépliée (sa clé n'est pas dans `collapsedRows`).
- **Contrôle posé hors de `lc-form-field`** : il porte `aria-invalid` dès qu'il est invalide, sans attendre d'être touché ; une ligne vide tout juste ajoutée aurait le contour d'erreur aussitôt. D'où D7 ; le kit ne peut pas l'empêcher.
- **Contrôle qui ne pose pas `aria-invalid`** (`lc-file-upload` : classe d'hôte seulement) : il ne déclenche pas le contour de la carte.
- **Carte repliée qui contient une erreur** : contour et mention présents, carte fermée (D9).
- **Panneau flottant ouvert depuis un champ (liste, calendrier)** : il vit hors du tableau (panneaux CDK), le rognage pendant l'animation ne le touche pas.
- **Texte très long, zoom du texte** : les champs rétrécissent (`min-inline-size: 0`), aucun débordement horizontal de la page en cartes.
- **Plus de 2 000 lignes** : limite existante du tableau, inchangée. Le mode est pensé pour quelques dizaines de lignes.

## 7. Sécurité, performance, observabilité
- **Sécurité et données** : N/A, aucune donnée, aucun appel réseau, pas de `innerHTML`.
- **Performance** : aucune mesure hors d'un changement d'état ; deux lectures de hauteur par ligne qui change ; un `ResizeObserver` par tableau qui a `cards`, aucun sinon ; l'observation de la première colonne collante (`trackStickyStartSize`, ligne 237) n'est pas lancée avec `cards`.
- **Accessibilité** : en tableau, un vrai tableau, chaque contrôle nommé par son libellé masqué à l'œil. En cartes, le bouton de repli porte `aria-expanded` et son nom vient du gabarit de titre ; pas d'`aria-controls` (les champs sont plusieurs cellules) ; les champs repliés ne sont ni atteignables ni lus. Le contour d'erreur n'est jamais le seul signal : raison sous le champ, `aria-invalid` sur le champ, contour plus épais et pas seulement d'une autre couleur, mention dans le nom du bouton.
- **Couplage à surveiller** : le masquage du libellé en tableau vise la classe `lc-form-field__label` de `forms` depuis la feuille globale, sans import (`form-field.component.ts` ligne 18). Un test statique échoue si cette classe disparaît.

## 8. Alternatives envisagées
| Option | Avantages | Inconvénients | Retenue ? |
|---|---|---|---|
| `lcDisclosureGroup` avec une présentation en colonnes (spec précédente) | Repli animé existant | Pas le tableau du kit ; refusée par l'utilisateur | Non |
| Une enveloppe `collapse.css` par cellule | CSS seul, prouvé sous Chromium | Chaque rangée de champs s'ouvre de son côté ; l'anneau de focus est rogné ; `data` devrait recopier une feuille de `layout` ; refusé par l'utilisateur sur l'essai | Non |
| Deux gabarits : en cartes, tous les champs dans une seule cellule avec une enveloppe unique | Mouvement identique à `lc-card`, CSS seul | Champs recréés au passage du seuil (saisie en cours et focus perdus) ; seuil à connaître en JavaScript | Non |
| Hauteur de la ligne animée par le composant, un seul rognage | Un seul bloc, de haut en bas ; aucune enveloppe ; gabarits rendus une fois | Un peu de JavaScript ; non prouvé avant T1 | **Oui** |
| Seuil réglable par une entrée | Souple | Une requête de conteneur ne lit pas de variable : il faudrait mesurer en JavaScript ; aucune demande | Non (D2) |
| Objet de réglages `cards: boolean \| LcTableCards` | Extensible | Un seul réglage aujourd'hui (la colonne d'action), mieux porté par la colonne | Non |
| Libellé de chaque champ affiché par le tableau (titre de colonne), `labelHidden` posé une fois pour toutes par l'application | Aucune règle de la feuille globale vers `forms` | Le libellé visible ne serait plus celui du champ (clic sur le libellé, marque « obligatoire ») | Non |
| Tri, sélection, groupes, pied gardés en cartes | Tableau complet | À dessiner et à décider ; hors du besoin de saisie | Non (D3) |
| État Signal Forms de la ligne pour le contour | Pas de `:has()` | `touched` et `status` d'un parent agrègent les enfants : carte rouge dès qu'un champ est quitté et qu'un autre, intact, est invalide (vérifié pour la spec précédente) | Non |

## 9. Plan de test
- **Unitaires** (`senior-developer`, Vitest, `table.component.spec.ts`, complété sans toucher aux tests présents) : `collapsedRows`, avertissements, cellule de tête rendue seulement avec `cards`.
- **Acceptation unitaire** (`qa-engineer`, `packages/angular/data/src/table/table-cards.acceptance.spec.ts`) : DOM sans `cards`, modèle `collapsedRows`, entrées ignorées.
- **Acceptation en navigateur** (`qa-engineer`) : story-harnais `packages/angular/data/src/stories/table-cards.acceptance.qa.stories.ts` (au moins cinq lignes : une au contenu long, une en erreur, une vide ajoutée, une repliée ; `lc-form-field` et Signal Forms ; une colonne d'action en bouton à icône seule ; un `lc-card` repliable en élévation 1 posé à côté ; des témoins de jetons ; `window.__qa` : changements de `collapsedRows` reçus, largeur du conteneur, « marquer tous les champs comme touchés », retirer une ligne) ; `tools/qa/table-cards-browser.mjs`, inscrit dans `tools/qa/run.mjs`, `tools/qa/criteres.json` régénéré ; Chromium ; conteneur de 390, 799, 800 et 1 280 px pour une taille de texte de 16 px ; contrastes forcés par `forcedColors: 'active'`.
- **Statique** : pas de couleur, taille ni durée en dur dans les lignes ajoutées ; classe `lc-form-field__label` toujours définie ; `tools/qa/entrypoint-imports.test.mjs` vert.
- **Vérifications de livraison, hors critères** : `table.component.spec.ts`, `table-motion.spec.ts`, `table-selection.acceptance.spec.ts` et les stories existantes du tableau n'ont aucune ligne supprimée par rapport à `main` ; `npx ng test ui-angular --watch=false` vert ; `npm run qa` vert ; `npm run catalogue:check` vert ; story de démonstration contrôlée par `ui-ux-designer` contre le dessin ; application consommatrice connue de `lc-table` vérifiée sur un clone neuf avant toute fusion ; mouvement jugé par l'utilisateur sur son téléphone (T1).

## 10. Critères d'acceptation
Cochés à la livraison, avec le test qui les prouve. « Carte » : ligne de données en présentation cartes. « Témoin » : élément de test stylé avec le jeton cité, dont on lit la valeur calculée. « Tracé » d'une icône : la boîte de sa géométrie (`getBBox()`, ramenée à la taille rendue) agrandie d'un demi-trait. « À 1 px près » partout où une position est comparée.

*Sans le mode*
- [ ] **CA-1** (O5) : sans `cards`, le DOM rendu ne contient aucun élément `.lc-table__card-header`, l'hôte ne porte pas `lc-table--cards`, aucun `ResizeObserver` de plus n'est construit qu'aujourd'hui ; conteneur de 390 px : le `display` calculé d'une ligne de données est `table-row`.

*Présentation*
- [ ] **CA-2** (O1) : avec `cards`, conteneur de 799 px : `display` calculé d'une ligne de données `flex` ; 800 px : `table-row`.
- [ ] **CA-3** (O1) : fenêtre de 1 280 px, tableau dans un conteneur de 600 px : cartes.
- [ ] **CA-4** (O1) : un champ dans lequel on a saisi du texte garde sa valeur, et c'est le même nœud du DOM, après un passage de cartes à tableau puis un retour.
- [ ] **CA-5** (O1) : en tableau, `.lc-table__card-header` a un `display` calculé `none` dans chaque ligne et dans la rangée de titres ; le bord gauche de la cellule de rang k de chaque ligne est égal à celui du titre de rang k.
- [ ] **CA-6** (O3) : en tableau, une ligne dont la clé est dans `collapsedRows` a tous ses champs visibles et atteignables par Tab.
- [ ] **CA-7** (O7) : en tableau, `.lc-form-field__label` de chaque champ a une boîte d'au plus 1 px sur 1 px sans être en `display: none`, et le contrôle est trouvé par son rôle et ce libellé comme nom accessible ; en cartes, ce libellé est visible, au-dessus du contrôle.
- [ ] **CA-8** (O1) : en cartes, conteneur de 390 px : chaque champ a une largeur au moins égale à la `width` de sa colonne, ou occupe toute la rangée ; la cellule d'action est sur la première rangée, à droite du bouton de repli ; une cellule sans `lc-form-field` affiche le titre de sa colonne au-dessus de sa valeur.
- [ ] **CA-9** (O1) : en cartes, conteneur de 390 px, 200 caractères sans espace saisis dans un champ texte : aucun débordement horizontal de la page.

*État et repli*
- [ ] **CA-10** (O3) : `collapsedRows` vide : en cartes, tous les champs de toutes les cartes sont visibles et chaque bouton de repli porte `aria-expanded="true"`.
- [ ] **CA-11** (O3) : un clic sur le bouton de repli d'une carte ouverte émet un nouveau `Set` qui contient la clé `trackBy` de sa ligne, et seulement elle en plus ; un second clic l'en retire.
- [ ] **CA-12** (O3) : `collapsedRows` posé par l'application avec la clé d'une ligne : sa carte est repliée (`aria-expanded="false"`, aucun champ de la carte dans la séquence de Tab ni dans l'arbre d'accessibilité).
- [ ] **CA-13** (O3) : un passage de cartes à tableau puis un retour n'ajoute rien aux changements de `collapsedRows` reçus par le harnais ; une carte repliée avant l'est après.
- [ ] **CA-14** (O2) : après un clic sur le bouton de repli d'une carte fermée, la ligne a une animation de `height` en cours (`getAnimations()`), de la durée d'un témoin `--lc-disclosure-enter-duration` ; mise en pause à la moitié, la hauteur de la ligne est strictement entre sa hauteur repliée et sa hauteur finale, et le bas du dernier champ est sous le bas de la ligne (il est rogné). Au repli : durée d'un témoin `--lc-disclosure-exit-duration`.
- [ ] **CA-15** (O2) : pendant cette ouverture, mise en pause à la moitié : le haut du premier champ de la première rangée de champs et le haut du premier champ de la dernière rangée sont à leur position finale à 1 px près, compte non tenu du glissement `--lc-disclosure-offset` (un seul bloc dévoilé de haut en bas, pas une ouverture rangée par rangée).
- [ ] **CA-16** (O2) : même ouverture, comparée au `lc-card` repliable du harnais au contenu de même hauteur : à 25 %, 50 % et 75 % de la durée, la hauteur visible ajoutée est la même fraction de la hauteur finale, à 2 points de pourcentage près.
- [ ] **CA-17** (O2) : une fois l'animation finie, la ligne n'a ni hauteur imposée (`style` sans `height`) ni rognage (`overflow` calculé `visible`) ; un champ qui a le focus a son anneau entièrement dans la boîte de la carte.
- [ ] **CA-18** (O2) : sous mouvement réduit, `getAnimations()` de la ligne est vide après le clic et l'état final est atteint à l'image suivante.
- [ ] **CA-19** (O2) : un second clic à la moitié de l'ouverture : la hauteur de la ligne à l'image suivante diffère d'au plus 2 px de celle d'avant le clic (pas de saut), puis elle décroît jusqu'à la hauteur repliée.
- [ ] **CA-20** (O6) : la transformation calculée du chevron d'une carte repliée est `none` ; celle d'une carte ouverte, transition finie, est un demi-tour.

*Focus et clavier*
- [ ] **CA-21** (O7, D6) : séquence de Tab en cartes : bouton de repli, champs de la carte ouverte dans l'ordre des colonnes, action ; pour une carte repliée : bouton de repli, action.
- [ ] **CA-22** (O7) : focus sur le bouton de repli d'une ligne, passage en tableau : `document.activeElement` est le premier élément atteignable de cette ligne. Focus sur un champ d'une ligne dont la clé est dans `collapsedRows`, passage en cartes : il est sur le bouton de repli de cette ligne (attendu par `waitForFunction`).
- [ ] **CA-23** (O7) : l'action d'une ligne a le focus, l'application retire cette ligne : le focus arrive sur le premier élément atteignable de la ligne suivante ; pour la dernière ligne, de la précédente ; pour la seule ligne, sur `.lc-table__scroll`.

*Dessin*
- [ ] **CA-24** (O6) : en cartes, pour chaque carte, le bord gauche du tracé du chevron est égal au bord gauche des champs.
- [ ] **CA-25** (O6) : la distance entre le bord gauche de la carte et le bord gauche du tracé du chevron est égale à la distance entre le bord droit de ce tracé et le bord gauche du contenu du gabarit de titre.
- [ ] **CA-26** (O6) : pour une action en bouton à icône seule du kit, le bord droit de la boîte de l'icône est égal au bord droit des champs ; en tableau, aucun dépassement hors de sa cellule.
- [ ] **CA-27** (O6) : carte repliée avec titre et résumé, puis carte ouverte : le centre vertical du chevron et celui de l'action diffèrent d'au plus 1 px du centre du bouton de repli.
- [ ] **CA-28** (O6) : carte ouverte sans erreur : écart entre le bas du bouton de repli et le haut du premier champ, celui d'un témoin `space-3` ; entre le bas des champs et le bord de la carte, `space-4` ; marges gauche et droite des champs, `space-4`. Carte repliée : écart entre le bord de la carte et le bouton de repli, au-dessus comme au-dessous, `space-2`.
- [ ] **CA-29** (O6) : deux cartes voisines sont séparées par l'écart d'un témoin `space-3` ; le rayon et la couleur de fond calculés d'une carte sont ceux du `lc-card` en élévation 1 du harnais ; en cartes, `.lc-table__scroll` n'a ni bord ni défilement (`overflow` calculé `visible`).
- [ ] **CA-30** (D10) : le bouton de repli fait au moins 44 px de haut ; pointeur dessus, sa couleur de fond calculée n'est plus transparente et sa boîte dépasse celle du chevron, à gauche, de la largeur d'un témoin `space-2`.

*Erreur*
- [ ] **CA-31** (O4) : en cartes, une ligne qui contient `[aria-invalid="true"]` a un `outline` dont l'épaisseur est celle d'un témoin `border-width-thick` et la couleur celle d'un témoin `color-error`, ouverte comme repliée ; sa hauteur est la même que sans erreur ; l'`outline` disparaît quand l'attribut disparaît ; aucune entrée de l'application n'intervient.
- [ ] **CA-32** (O4) : en cartes, le bouton de repli d'une telle carte est trouvé par son rôle avec un nom accessible qui se termine par « à corriger » ; sans erreur, son nom ne le contient pas.
- [ ] **CA-33** (D5) : en tableau, la ligne qui contient `[aria-invalid="true"]` a le même `outline` calculé qu'une ligne sans erreur.
- [ ] **CA-34** (O4, D7) : dans le harnais, une ligne ajoutée dont un champ requis est vide et jamais touché, posé dans `lc-form-field`, n'a aucun `[aria-invalid="true"]` et sa carte n'a pas le contour ; après « marquer tous les champs comme touchés », elle l'a.
- [ ] **CA-35** (O4) : contrastes forcés actifs (vérifié par `matchMedia`) : la carte en erreur a un `outline` de style différent de `none` et d'épaisseur strictement supérieure à l'épaisseur de bord d'une carte sans erreur.

*Entrées ignorées et qualité*
- [ ] **CA-36** (D3, unitaire) : avec `cards` et `groupBy`, `footer`, `selectable`, `stickyHeader`, une colonne `sortable`, une colonne `sticky` : le DOM ne contient ni ligne de groupe, ni `tfoot`, ni case à cocher, ni bouton de tri ; un avertissement par cause en développement ; `sort` et `selection` ne sont jamais écrits.
- [ ] **CA-37** (O7) : aucune violation axe, thèmes clair et sombre, dans cinq états : carte ouverte, carte repliée, carte en erreur (390 px), tableau, tableau avec un champ en erreur (1 280 px).
- [ ] **CA-38** : aucune couleur, taille ni durée en dur dans les lignes ajoutées aux feuilles de style (test statique) ; la classe `lc-form-field__label` est définie dans `form-field.component.css` (test statique) ; aucun import nouveau entre points d'entrée (`entrypoint-imports.test.mjs`).

## 11. Découpage en tâches
Une tâche = un appel, une branche, puis vérification.
- [ ] **T1** : `senior-developer`, preuve du mouvement dans le vrai composant : `cards`, tête de carte, présentation en cartes sans finition, `collapsedRows`, animation de 5.5, une story avec un `lc-card` repliable à côté (M ; vise CA-2, CA-11, CA-14 à CA-19). **Arrêt : l'utilisateur juge le mouvement sur son téléphone.** S'il ne convient pas, retour à la conception avant toute autre tâche.
- [ ] **T0** : `qa-engineer`, story-harnais et tests d'acceptation de CA-1 à CA-38 (M). Après T1, parce que le contrat de structure de 5.3 dépend du moyen prouvé.
- [ ] **T2** : `senior-developer`, entrées ignorées et avertissements, gabarit `lcCardHeader` et son défaut, `cardAction`, focus au passage et au retrait (M ; CA-1, CA-4 à CA-6, CA-10 à CA-13, CA-21 à CA-23, CA-36).
- [ ] **T3** : `senior-developer`, styles de T4c en cartes, libellés, contour d'erreur, mention et libellé « à corriger » (M ; CA-7 à CA-9, CA-20, CA-24 à CA-35, CA-37, CA-38).
- [ ] **T4** : `senior-developer`, story de démonstration, documentation du composant (règle D7), catalogue (`npm run catalogue:build`), ligne de cette spec dans `CLAUDE.md` (S).
- [ ] **T5** : vérifications de livraison de la section 9 ; demande de fusion, sans fusion sans accord de l'utilisateur.

## 12. Risques et questions ouvertes
- **Mouvement non prouvé (D4)** : la hauteur d'une ligne de tableau en boîte flexible animée par script, avec rognage, n'a été essayée dans aucun navigateur. C'est l'objet de T1. Safari sur iPhone ne peut pas être essayé ici : seul l'utilisateur le voit.
- **Montrer T1 à l'utilisateur** : le Storybook public n'est publié que depuis `main`. Le moyen de lui donner un lien avant fusion (page statique publiée à part) est à trouver en T1.
- **Lecteur d'écran en cartes** : quand `display` change, les navigateurs cessent en général d'annoncer un tableau ; la personne entend alors une suite de boutons et de champs nommés. Non vérifié au lecteur d'écran. Forcer des rôles de tableau en cartes n'est pas retenu.
- **Ordre de tabulation en cartes (D6)** : l'action est dessinée en haut à droite et atteinte après les champs. Écart assumé au critère 2.4.3 des WCAG ; le corriger demanderait de déplacer la cellule dans le DOM, donc dans le tableau.
- **`lcReveal`, `lcFlip`, `.lc-leave` sur une ligne en boîte flexible** : animations par images clés sur d'autres propriétés que la hauteur (`motion.css` lignes 10 et 54) ; à vérifier en T1 qu'elles ne se gênent pas avec l'animation de hauteur.
- **Première colonne collante** : la règle `tr > :first-child` (`table.component.css` ligne 94) viserait la tête de carte ; à neutraliser avec `cards`.
- **Styles** : à confirmer au premier test que les règles de la feuille globale l'emportent sur `form-field.component.css` pour masquer le libellé en tableau, et que la requête de conteneur sur l'hôte ne change pas `100cqw` du titre (`table.component.css` ligne 36).
- **Seuil en rem** : il suit la taille du texte de la page ; les tests fixent 16 px.
- **Coins du contour** : `outline` suit le rayon sous Chromium ; non vérifié sous WebKit et Firefox.
- **Sens du chevron et `DESIGN.md`** : `DESIGN.md` ligne 272 décrit un chevron de droite vers le bas pour les lignes dépliables, alors que `lc-disclosure` et `lc-card` font un demi-tour. Écart existant, hors de cette spec.
- **Règle D7 non contrôlée par le kit** : un contrôle nu dans une cellule donne une carte rouge trop tôt et un champ sans libellé en cartes.
- **Dépendance (D9)** : tant que la spec « erreur de formulaire » n'est pas livrée, « on déplie et on défile à la première erreur » n'est pas tenu par le kit.
- **Questions pour l'utilisateur, une à la fois, en mots simples** :
  1. (D3) Ce tableau de saisie n'aura ni tri, ni cases à cocher, ni groupes, ni ligne de total. D'accord ?
  2. (D6) Au clavier, sur téléphone ou fenêtre étroite, on arrive sur « Retirer » après les champs de la carte, alors qu'il est dessiné en haut à droite. Acceptable ?
  3. (D8) Le bouton « Tout replier / Tout déplier » : je le laisse à l'application. D'accord ?

## 13. Relectures
À remplir.
