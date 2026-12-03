# Spec : cartes repliables dans `lc-table` (lignes de saisie sur conteneur étroit)

- **Statut** : brouillon v3 (2026-12-03) : v2 plus les trois réponses de l'utilisateur (tri et cases gardés en tableau, « Tout replier / Tout déplier » dans le kit, les autres cartes ne bougent pas), dont les conséquences n'ont pas encore été relues. La v1 a été relue par `cadreur`, `architect`, `qa-engineer` et `ui-ux-designer` (section 13) : quatre avis « avec corrections », portées ici. Les trois parties ajoutées par la v2 (action rendue dans la tête, résumé animé, critères du mouvement) ont reçu un contrôle ciblé de `architect`, `ui-ux-designer` et `qa-engineer` : « tient », avec des précisions portées ici. La v2 n'a pas été relue en entier. À valider par l'utilisateur. Aucun code.
- **Auteur** : session principale
- **Date** : 2026-12-03
- **ADR liés** : 0001 (jetons), 0009 (cible navigateurs), 0010 (options groupées), 0011 (mouvement), 0013 (entrée sans objet dans un mode : ignorée, avertissement en développement). Aucun ADR nouveau.
- **Remplace** : la spec `2026-12-lignes-de-saisie-repliables.md` (branche `feat/disclosure-colonnes`, non fusionnée), fondée sur `lc-disclosure`, voie que l'utilisateur a écartée. Sa matière utile est reprise ici.
- **Dessins** : branche `docs/dessins-saisie-en-tableau`, `docs/design/explorations/2026-12-saisie-en-tableau/` : `T4c-chevron-a-gauche-equilibre.html`, `commun.css`, `brief.md`, `T4c-*.png`, `T-large-1280.png`.
- **Fiche de cadrage du lot** : même branche, `docs/specs/2026-12-lot-saisie-en-tableau-cadrage.md` (sujet 1).

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** (2026-12-03 ; toutes sont dans la fiche du lot) :
  - Sur les dessins : « ça sera un mélange entre T2 et T3. Globalement, c'est reprendre T2, mais pouvoir replier, déplier, avec généralement une propriété open qui peut être pilotée, et comme ça, on pourra par défaut tout déplier et les personnes pourront replier si jamais sur téléphone pour avoir un seul formulaire à la fois. »
  - Sur le rangement des champs : « ça doit être des flexbox, je suppose, wrapper. Est-ce qu'ils peuvent faire ça automatiquement en fonction de la place disponible »
  - Sur le chevron : « Ben la t4c mais il faudrait aussi que le chevron soit aligné »
  - Sur l'erreur : « Je ne mettrai pas de pastille, car le contour rouge suffit et l'erreur du formulaire avec la raison sur la case en question est suffisante »
  - Sur le composant de base, à la question « on part du panneau repliable (sans tri ni cases à cocher) plutôt que du tableau du kit ? » : « Ben il faudrait le tableau du kit et evoluer pour que les cartes aient l'animation »
  - Sur l'essai des cartes (page hors dépôt, une zone de repli par champ) : « Voila l'animation un peu bugger », puis « Non lais t'empete pas on verra avec le vrai composant » ; et : « Il y a une animation aur la carte normalement quand on deplie ».
  - Sur la suite : « On va donc d'abord faire les evolution de ui kit dans un premeir temps en le faisant relire poar l'equipe d'agent ».
- **Besoin en trois phrases** : une application saisit plusieurs lignes de même forme (quelques champs par ligne, une action de retrait). Sur un conteneur large, c'est un tableau ; sur un conteneur étroit, chaque ligne du même tableau devient une carte que l'on replie et déplie, avec l'animation des cartes du kit. Une carte qui contient un champ en erreur se signale seule, par son contour.
- **D'où vient le besoin (consommateur identifié)** : une application consommatrice du kit a un écran de saisie en tableau qu'elle rend aujourd'hui sans le kit (fiche du lot, section 0).
- **Décisions de l'utilisateur** : les cartes vivent dans `lc-table`, que le kit fait évoluer pour que leur repli soit animé ; direction T4c (chevron à gauche du titre, aligné, corbeille à droite) ; état ouvert pilotable ; tout déplié par défaut ; pas de pastille d'erreur, un contour rouge sur la carte et la raison sous le champ ; à la validation, « on scroll à la première erreur et on déplie », livré en deux étapes (sa réponse : « Oui, en deux étapes ») ; le mouvement se juge sur le vrai composant.
- **Réponses de l'utilisateur aux trois questions de la session (2026-12-03)** : (1) « sur ce tableau de saisie, êtes-vous d'accord pour qu'il n'y ait ni tri des colonnes, ni cases à cocher, ni regroupement de lignes ? » : **« Garder tri et cases »**, option décrite ainsi : « Sur grand écran seulement. Sur téléphone, en cartes, il n'y a pas de place dessinée pour eux : le comportement changerait selon la largeur. » ; (2) « le bouton Tout replier / Tout déplier, qui doit le fournir ? » : **« Le kit »** ; (3) « quand on ouvre une carte, que font les autres cartes ? » : **« Elles ne bougent pas »**. Précision de l'utilisateur sur (2), même jour : « Pour la 2eme question ca reste parametrable ( le composant propose showcollapseButton par exemple ».
- **Décisions de la session** (aucune n'a été demandée telle quelle, sauf D3, D8 et D11, tranchées par l'utilisateur ci-dessus). **À lui montrer sur le vrai composant : D10, D13. Tranchées par la session : les autres.**
  - **D1. Un mode, pas un composant.** `lc-table` reçoit une entrée `cards`. Sans elle, rien ne change, ni à l'écran ni dans le DOM.
  - **D2. Le passage en cartes dépend de la largeur du tableau, pas de celle de la fenêtre, à un seuil fixe de 50rem**, celui du dessin choisi (`T4c-chevron-a-gauche-equilibre.html` lignes 19 et 26). Il n'est pas réglable : une requête de conteneur ne lit pas de variable, et aucun consommateur ne demande un autre seuil. Écart connu : `lc-data-table` passe en cartes sous 768 px de fenêtre (`data-table.component.css` ligne 386), le point de rupture « téléphone » du kit ; ici c'est la place réellement disponible qui compte, parce que les lignes portent des champs.
  - **D3. Avec `cards`, le tri et les cases à cocher restent, en tableau seulement** (choix de l'utilisateur). En cartes, ni la rangée de titres ni les cases ne sont affichées : l'ordre trié et les lignes cochées sont gardés, mais on ne peut pas les changer. Conséquences tirées par la session : en tableau, l'en-tête et les colonnes collants marchent comme aujourd'hui ; **les groupes (`groupBy`) et le pied (`footer`) sont ignorés, avec un avertissement en développement** (ADR 0013, point 2) : les groupes n'ont pas de dessin en cartes, et le pied attend la réponse sur le total (sujet 4 du lot : « total toujours visible, ou en bas de liste ? »). Les remettre plus tard serait un ajout, sans casse.
  - **D4. La carte se dévoile d'un seul bloc, de haut en bas**, comme `lc-card` repliable, avec les mêmes jetons (`disclosure.*`). Sur l'essai, chaque rangée de champs s'ouvrait de son côté (lecture image par image de la vidéo de l'utilisateur, par la session). Le moyen proposé (5.5) n'est pas prouvé : **la première tâche de code le prouve dans le vrai composant et l'utilisateur le juge sur son téléphone avant le reste** (T1).
  - **D5. Le contour d'erreur et la mention « à corriger » ne valent qu'en cartes.** En tableau, tous les champs sont visibles et portent leur propre signal.
  - **D6. L'action (la corbeille) est atteinte au clavier juste après le bouton de repli**, comme le dessin et la fiche du lot le demandent (`brief.md` ligne 99 ; fiche, ligne 72). Pour cela, en cartes, elle est rendue dans la tête de carte (5.1) ; en tableau, elle garde sa place de colonne.
  - **D7. Chaque contrôle d'une cellule est posé dans un `lc-form-field`.** Règle d'usage, écrite dans la documentation et montrée par les stories : c'est lui qui retarde `aria-invalid` jusqu'à ce que le champ soit touché, et qui fournit le libellé.
  - **D8. Le bouton « Tout replier / Tout déplier » est fourni par le tableau** (choix de l'utilisateur), en cartes seulement, au-dessus des cartes (dessin : `T4c-chevron-a-gauche-equilibre.html` lignes 27, 108 et 120 ; `brief.md` lignes 88 et 103). Le compteur de lignes et le total que le dessin montre à côté ne sont pas produits par le kit ici. **L'application peut le retirer** (précision de l'utilisateur) : entrée `showCollapseAll`, vraie par défaut, parce que le dessin choisi montre le bouton ; nom et valeur par défaut choisis par la session, sur le modèle de `showSize` (`packages/angular/forms/src/file-upload/file-upload.component.ts` ligne 187). Nom retenu plutôt que `showCollapseButton`, qui se confondrait avec le bouton de repli de chaque carte.
  - **D9. Ouverture des cartes en erreur à la validation, défilement, focus, secousse** : spec « erreur de formulaire », qui retirera des clés de `collapsedRows`. **Entre les deux livraisons, une carte repliée qui contient une erreur garde son contour et reste fermée.** Les deux specs sont livrées avant que l'application consommatrice s'en serve.
  - **D10. Au survol, le bouton de repli prend le fond léger de l'en-tête de `lc-card`** (`card-header.component.css` lignes 41 à 45) ; le dessin soulignait le titre (ligne 37). Écart visible avec T4c.
  - **D11. Ouvrir une carte ne referme pas les autres** (choix de l'utilisateur). Le kit n'a pas d'entrée « une seule carte ouverte » ; pour n'avoir qu'un formulaire sous les yeux, la personne replie les autres ou passe par « Tout replier ».
  - **D12. L'état est une liste de lignes repliées (`collapsedRows`)**, à la place de « une propriété open » par ligne : le tableau ne connaît pas d'objet « ligne » côté application, et une liste vide donne « tout déplié par défaut » sans rien écrire.
  - **D13. La mention « à corriger » dans le nom du bouton, et un contour plus épais que le filet d'une carte**, s'ajoutent au « contour rouge » demandé : un signal ne doit pas reposer sur la seule couleur. La corbeille s'aligne par la boîte de son icône, pas par son tracé (moins de 2 px d'écart avec le dessin, ligne 60) : le kit ne connaît pas l'icône que l'application y met.
- **Taille** : Fonctionnalité.
- **Jalon** : lot « saisie en tableau », sujet 1. **Laissé à d'autres specs** : « erreur de formulaire » (D9) ; `lc-file-slot` (sujet 2) ; la carte cliquable (sujet 3) ; le total (sujet 4) ; un mode cartes par largeur de conteneur pour `lc-data-table` et `lc-tree-table`.
- **Angles ouverts** :
  - [x] Architecture : entrées publiques nouvelles sur un composant existant, DOM modifié quand le mode est actif.
  - [x] Écran : dessin choisi par l'utilisateur (T4c).
  - [ ] Sécurité et données : fermé. Aucune donnée lue, écrite ni envoyée ; le contenu des cellules est celui de l'application.

## 1. Contexte et problème
- `lc-table` est un `<table>` natif (`packages/angular/data/src/table/table.component.ts` ligne 27 et suivantes) : une ligne par donnée (ligne 85), une cellule par colonne, remplie par un gabarit `ng-template[lcCell]` quand l'application en donne un (lignes 96 à 98, `cell.directive.ts` ligne 13). Il sait trier, grouper, cocher, totaliser (entrées lignes 173 à 187).
- Il n'a aucun mode cartes : `table.component.css` ne contient aucune règle `@container` ; sous 600 px de fenêtre, il défile horizontalement, calé par colonne (lignes 117 à 130). Des champs de saisie y sont inutilisables sur téléphone.
- Les replis du kit sont animés par `collapse.css` (`packages/angular/layout/src/disclosure/collapse.css`), qui demande une enveloppe unique autour du contenu. Les cellules d'une ligne de tableau sont des sœurs : pas d'enveloppe unique sans casser le tableau.
- Essai du 2026-12-03 (page hors dépôt) : un vrai `<table>` dont les lignes passent en `display: flex` sous un seuil de conteneur donne bien des cartes, sous Chromium et sous Safari sur l'iPhone de l'utilisateur (sa vidéo). Avec une enveloppe de repli par cellule, le repli est animé mais l'utilisateur l'a jugé « un peu bugger » ; l'essai n'a pas été corrigé, à sa demande.

## 2. Objectifs
- **O1** : un seul arbre d'éléments pour les champs, créés une seule fois : tableau quand le conteneur est large, cartes repliables quand il est étroit, sans rien recréer au passage.
- **O2** : le repli d'une carte a le mouvement des cartes du kit : un seul bloc qui se dévoile de haut en bas, mêmes durées, même courbe, sans saut au début, à la fin, ni dans la tête de carte.
- **O3** : l'état replié est piloté par l'application ; tout est déplié par défaut ; un changement de présentation ne le modifie pas.
- **O4** : une carte qui contient un champ en erreur le signale seule, sans entrée de l'application, sans pastille.
- **O5** : rien ne change, ni à l'écran ni dans le DOM, pour un `lc-table` sans `cards`, ni pour `lc-data-table` et `lc-tree-table`.
- **O6** : en cartes, les alignements de T4c demandés par l'utilisateur sont tenus et mesurés.
- **O7** : utilisable au clavier et au lecteur d'écran dans les deux présentations, dans les limites écrites en section 12.

## 3. Hors périmètre (non-objectifs)
- `lc-data-table` et `lc-tree-table` : aucune modification, y compris du type de colonne partagé (`LcTableColumn`, `tree-table.component.ts` ligne 128), de la directive `lcCell` (partagée par les trois tableaux) et des aides de `table-shared.ts` (aucune signature ne change).
- Groupes et pied dans un tableau qui a `cards` ; tri et cases à cocher en cartes (D3).
- Le déclencheur « validation refusée » (D9).
- Le compteur de lignes, le total, l'ajout et le retrait de lignes, « une seule carte ouverte » en entrée du kit (D8, D11).
- Un seuil réglable (D2) ; des rôles ARIA de tableau forcés en cartes (section 12).
- Tout vocabulaire de métier.

## 4. Utilisateurs et cas d'usage
| Acteur | Cas d'usage | Résultat attendu |
|---|---|---|
| Personne qui saisit, grand écran | Remplir plusieurs lignes à la suite | Un tableau : colonnes alignées sous leurs titres, rien à déplier |
| Personne qui saisit, téléphone | Remplir une ligne à la fois | Une carte par ligne, qu'elle replie et déplie d'un geste ; les champs se rangent seuls selon la place |
| Personne qui saisit | Corriger après une validation refusée | La carte fautive a un contour rouge épais, ouverte comme repliée ; la raison est écrite sous le champ |
| Développeur d'application | Monter l'écran | Il garde son `lc-table`, ses colonnes et ses gabarits `lcCell`, ajoute `cards` et un gabarit de titre |

## 5. Solution proposée
### 5.1 Vue d'ensemble
- Point d'entrée `data`, composant `lc-table`. Aucun import nouveau entre points d'entrée : la feuille `collapse.css` de `layout` n'est pas reprise, seuls ses jetons le sont (`--lc-disclosure-*`).
- Avec `cards`, chaque ligne de données reçoit en tête une cellule de plus, la **tête de carte** : un bouton de repli (chevron, titre, mention, résumé), puis l'action. La rangée de titres reçoit une cellule vide en regard. Les lignes de squelette et d'état vide n'en ont pas, et leur `colspan` ne la compte pas.
- **Présentation en tableau** (hôte de 50rem ou plus) : la tête de carte n'est pas affichée (`display: none`, cellule d'en-tête comprise) ; c'est le tableau natif, avec son tri, ses cases à cocher, son en-tête et ses colonnes collants ; l'état replié n'a aucun effet. Les règles de colonne collante, qui visent aujourd'hui le premier et le deuxième enfant de la ligne (`table.component.css` lignes 94 et 111), doivent viser les mêmes colonnes qu'avant malgré la cellule de tête.
- **Présentation en cartes** (hôte de moins de 50rem) : le tableau et son corps passent en blocs, la rangée de titres est masquée à l'œil, chaque ligne de données devient une boîte flexible qui passe à la ligne. La tête de carte prend toute la première rangée ; la cellule de la colonne d'action et celle de la case à cocher ne sont pas affichées (l'action est dans la tête) ; les autres cellules sont les champs, rangés seuls. Une carte repliée n'affiche que sa tête.
- **L'action est rendue deux fois** (le même gabarit, une fois dans la tête de carte, une fois dans sa colonne), une seule instance étant affichée selon la présentation. C'est ce qui donne l'ordre au clavier de D6 sans déplacer de cellule. Réservé à une action sans état propre (un bouton), sans `id` ni référence par identifiant dans son gabarit (ils seraient en double) : un champ de saisie n'y a pas sa place. Dans la tête, l'action est une sœur du bouton de repli, jamais placée dedans.
- Aucune enveloppe n'est ajoutée dans les cellules de champ : leurs gabarits `lcCell` sont rendus au même endroit, une seule fois (O1).
- **Seuil** : requête de conteneur nommée, `@container lc-table (width < 50rem)`. Le conteneur est l'hôte, et seulement avec `cards` : `:host(.lc-table--cards)` reçoit `container-type: inline-size`, `container-name`, `inline-size: 100%` et `min-inline-size: 0` (précédent : `packages/angular/forms/src/file-upload/file-upload.component.css` lignes 8 à 13 et 182). Raisons : `.lc-table__scroll`, qui porte `container-type` aujourd'hui (`table.component.css` ligne 9), a une bordure qui fausserait le seuil de deux pixels (ligne 10), et un élément ne peut pas se styler d'après sa propre largeur ; sans `cards`, l'hôte ne devient pas un conteneur (O5). `.lc-table__scroll` garde son `container-type` : le `100cqw` du titre (ligne 36) continue de le viser.
- **Où vivent les styles** : `table.component.css` pour les éléments du gabarit du tableau ; `packages/angular/styles/ui-angular.css` pour ce qui vise le contenu des gabarits de l'application : masquage du libellé de `lc-form-field` en tableau, et toutes les règles `:has([aria-invalid='true'])` (contour, mention). Dans les deux feuilles, la requête porte le nom du conteneur.
- **Règles existantes à lever** : en cartes, sur les cellules, `padding`, `border-block-end`, `background` et `white-space: nowrap` (`table.component.css` lignes 52 à 60), les colonnes et l'en-tête collants (lignes 94 à 115), le calage du défilement sous 600 px (lignes 117 à 130) ; dans les deux présentations avec `cards`, le fond de survol des lignes (lignes 156 à 160) et `nowrap`. Les règles de carte visent une classe nouvelle des lignes de données, pas `tr` (les lignes de squelette et d'état vide sont aussi des `tr`).
- **ADR 0013** : pas de fusion de composants ; une entrée qui active un mode et rend deux entrées sans objet (`groupBy`, `footer` : D3), ignorées avec un avertissement en développement.
- **Ce qui est prouvé** (essais hors dépôt, Chromium, plus l'iPhone de l'utilisateur pour le premier point) : lignes de `<table>` en cartes par requête de conteneur ; contour d'erreur par `outline` à décalage négatif (suit le rayon, ne change pas la hauteur, reste dessiné en contrastes forcés) ; un texte en `display: none`, rendu « masqué à l'œil » par `:has([aria-invalid='true'])`, entre dans le nom accessible du bouton et en sort. **Ce qui ne l'est pas** : le mouvement de 5.5 ; le vrai composant Angular ; `lcReveal`, `lcFlip` et la sortie `.lc-leave` sur une ligne en boîte flexible ; WebKit et Firefox pour tout sauf le premier point ; le lecteur d'écran.

### 5.2 Modèle de données
N/A : aucune donnée. Un état nouveau, `collapsedRows`, tenu par l'application.

### 5.3 API / interfaces
**Ajouts au contrat public**

| Élément | Forme | Rôle |
|---|---|---|
| `lc-table` : `cards` | `input(false, { transform: booleanAttribute })` | Active le mode : cartes repliables quand le tableau fait moins de 50rem de large, tableau sinon. |
| `lc-table` : `collapsedRows` | `model<ReadonlySet<unknown>>(new Set())` | Clés `trackBy` des lignes repliées (nouveau `Set` à chaque changement, comme `selection`, `table.component.ts` ligne 187). Vide : tout est déplié. Sans effet à l'écran en tableau. |
| `lc-table` : `showCollapseAll` | `input(true, { transform: booleanAttribute })` | Affiche le bouton « Tout replier / Tout déplier » au-dessus des cartes (D8). À `false`, le bouton n'est pas rendu ; l'application peut alors écrire `collapsedRows` elle-même. Sans effet sans `cards`, sans avertissement (c'est une valeur par défaut, pas un usage incorrect). |
| `ng-template[lcCardTitle]` | directive, contexte `{ $implicit: row }` | Titre de la carte, dans le bouton de repli. Attendu avec `cards` : sans lui, avertissement en développement et bouton sans nom. |
| `ng-template[lcCardSummary]` | directive, contexte `{ $implicit: row }`, facultative | Résumé de la carte, sous le titre, affiché seulement quand la carte est repliée ; le tableau anime son apparition et sa disparition. |
| `ng-template[lcCell][lcCardAction]` | directive sans entrée, posée sur le gabarit `lcCell` d'une colonne | Désigne la colonne d'action. Une seule ; une seconde est ignorée avec un avertissement. |
| `LC_LABELS.tableCardNeedsFix` | « , à corriger » (anglais fourni) | Ajouté après le titre dans le nom du bouton de repli d'une carte qui contient une erreur. |
| `LC_LABELS.tableCollapseAll`, `tableExpandAll` | « Tout replier », « Tout déplier » (anglais fourni) | Texte du bouton affiché au-dessus des cartes. |

- Entrées plates : deux entrées d'une même fonction, pas d'objet de réglages (ADR 0010). Le nom `lcCardHeader` est écarté : `lc-card-header` existe dans `layout` (`card-header.component.ts` ligne 7).
- `lcCardAction` est une directive à part, que seul `lc-table` lit : ni `LcCellDirective` ni `LcTableColumn` ne changent (O5). Elle lit l'identifiant de colonne du `lcCell` posé sur le même gabarit ; s'il y en a deux, la première dans l'ordre du DOM gagne. Elle est exportée par le point d'entrée et son import est montré dans la story et la documentation.
- **Réemplois, sans ajout** : la largeur de départ d'un champ en cartes est `width` de sa colonne (`table-model.ts` ligne 18), posée aussi sur la cellule (aujourd'hui seulement sur le titre de colonne, `table.component.ts` ligne 42), avec un défaut exprimé en jetons d'espacement (équivalent de 160 px) ; le champ s'étire pour remplir sa rangée. Le libellé d'un champ en cartes est celui de son `lc-form-field` ; pour une cellule sans `lc-form-field`, le tableau affiche le titre de la colonne au-dessus de la valeur. Le titre (`header`) de la colonne d'action est masqué à l'œil en tableau et reste lu.
- **Ignorées avec `cards`, un avertissement en développement par cause** : `groupBy`, `footer`, une seconde `lcCardAction`. Mise en œuvre attendue : des valeurs « effectives » calculées une fois (pas de tests semés dans le gabarit), un seul effet pour les avertissements.
- **Gardées avec `cards`** : `sort`, `sortMode`, `sortable`, `selectable`, `selection`, `stickyHeader`, `sticky` ; visibles et modifiables en tableau, gardées telles quelles en cartes.
- **Inchangé** : `data`, `columns`, `trackBy`, `caption`, `captionHidden`, `loading`, `stale`, `emptyMessage`, `rowClass`, `density` (sans effet en cartes), `lcCell`.
- **Contrat de structure pour les tests** (non public) :
  - hôte : classe `lc-table--cards` quand le mode est actif ; ligne de données : classe `lc-table__row` ;
  - tête de carte : `td.lc-table__card-header`, premier enfant de chaque ligne de données ; bouton `button.lc-table__card-toggle` (`aria-expanded`), qui contient dans l'ordre `.lc-table__card-chevron`, `.lc-table__card-title`, `.lc-table__card-needs-fix`, `.lc-table__card-summary` ; action `.lc-table__card-action`, après le bouton ;
  - cellule de la colonne d'action : `td.lc-table__cell--card-action` ; bouton « Tout replier / Tout déplier » : `button.lc-table__cards-toggle-all` ;
  - ligne repliée : classe `lc-table__row--collapsed` ; ligne dont le repli est en cours d'animation : attribut `data-lc-toggling` ;
  - la présentation se lit par le `display` calculé d'une ligne de données : `table-row` en tableau, `flex` en cartes ;
  - l'animation de la ligne est celle dont une image clé porte `height` ;
  - le contour d'erreur est porté par la ligne (`tr`), par la propriété `outline`.
- **Exemple d'usage** (noms d'exemple) :
```html
<lc-table cards caption="Lignes" [data]="rows()" [columns]="columns" [trackBy]="rowId" [(collapsedRows)]="collapsed">
  <ng-template lcCardTitle let-row>{{ row.title }}</ng-template>
  <ng-template lcCardSummary let-row>{{ row.summary }}</ng-template>
  <ng-template lcCell="code" let-row>
    <lc-form-field label="Code"><input lcInput [formField]="row.form.code" /></lc-form-field>
  </ng-template>
  <ng-template lcCell="remove" lcCardAction let-row>
    <button lcButton … [attr.aria-label]="'Retirer ' + row.title" (click)="remove(row)">…</button>
  </ng-template>
</lc-table>
<!-- columns : [{ id: 'code', header: 'Code', width: '6rem', value: … }, …, { id: 'remove', header: 'Retirer', value: … }] -->
```

### 5.4 Interface utilisateur
Direction choisie par l'utilisateur : **T4c**. Aucune couleur, taille ni durée en dur : tout passe par les jetons. Écarts avec le dessin : D10 (survol), D13 (corbeille alignée par sa boîte), et le libellé des champs, qui garde la couleur du kit (`packages/angular/forms/src/form-field/form-field.component.css` ligne 10) au lieu d'être atténué (`commun.css` ligne 74).

**Présentation en cartes**
- **Cadre du tableau** : le cadre, le fond et le défilement de `.lc-table__scroll` disparaissent (les cartes ont leur ombre, qu'un défilement rognerait) ; le titre du tableau (`caption`) reste au-dessus, en bloc, aligné sur le bord gauche des cartes.
- **Surface** : chaque ligne est une carte aux jetons de `lc-card` en élévation 1, avec leurs replis (`--lc-card-radius`, `--lc-card-background`, `--lc-card-line-color`, `--lc-sys-shadow-1` : `packages/angular/layout/src/card/card.component.css` lignes 13 à 15) ; en contrastes forcés, un vrai bord (lignes 42 à 47). Cartes séparées par `space-3`. Pas de fond de survol sur la carte.
- **Marges** (dessin : lignes 28 et 29) : `space-4` à gauche et à droite ; `space-2` au-dessus de la tête, repliée comme ouverte ; carte repliée, `space-2` au-dessous ; carte ouverte, `space-3` entre la tête et le premier champ, `space-4` sous les champs.
- **Tête de carte** : le bouton de repli, qui prend toute la largeur restante, puis l'action à droite, séparée par `space-3` (dessin : ligne 33). Bouton : 44 px de haut au moins.
- **Alignement demandé par l'utilisateur** (dessin : lignes 35 à 40) :
  - le **tracé** du chevron (le dessin de l'icône avec son trait, pas sa boîte) est sur la même verticale que le bord gauche des contrôles ; la marge propre du tracé vaut 5/24 de la taille de l'icône (`packages/angular/src/lib/icon/default-icons.ts` ligne 28) ; la boîte du chevron recule d'autant ;
  - l'espace entre le bord de la carte et le bord gauche du tracé est égal à l'espace entre le bord droit du tracé et le début du titre ;
  - un bouton à icône seule du kit (`lc-button--icon-only`, `packages/angular/src/lib/button/button.component.ts` ligne 32) posé comme action dépasse vers la marge droite pour que la boîte de son icône tombe sur le bord droit des contrôles (D13) ;
  - le chevron et l'action sont centrés en hauteur sur le bouton de repli, replié comme déplié.
- **États du bouton de repli** : survol, fond léger (D10) ; appui, fond `state-pressed-opacity` (comme `button.component.css` lignes 51 à 53), sans surbrillance du système au toucher ; focus visible, anneau du kit à décalage positif (comme `card-header.component.css` lignes 63 à 66). Le bouton a `space-2` de marge interne à gauche et à droite ; seule celle de gauche, côté chevron, est compensée par une marge négative égale : le fond et l'anneau ne collent pas au chevron, l'écart de `space-3` avec l'action se mesure à la boîte du bouton, et les `space-2` au-dessus et au-dessous restent ceux de la carte.
- **Chevron** : celui de `lc-card` et du dessin, vers le bas replié, demi-tour déplié, en `--lc-disclosure-chevron-duration` dans les deux sens ; sans transition sous mouvement réduit.
- **Titre et résumé** : contenu de l'application. La story de démonstration reprend le dessin (lignes 44 à 50) : titre en `font-size-lg` et `semibold` ; résumé en `font-size-sm` atténué, sur une ligne, coupé par des points de suspension. La couleur du résumé, y compris dans une carte en erreur, est celle que l'application lui donne.
- **Champs** : rangés seuls, chacun avec sa largeur de départ, étirés pour remplir leur rangée, séparés par `space-3`, alignés en haut. Libellé du kit, visible au-dessus du contrôle. Le texte passe à la ligne.
- **Carte en erreur** : le filet fin de la carte disparaît et un contour intérieur le remplace, d'épaisseur `border-width-thick` et de couleur `color-error` : `outline` à décalage négatif égal à son épaisseur, sur la ligne ; l'ombre de relief reste ; la hauteur ne change pas. Ouverte comme repliée. Pas de pastille.
- **Mention « à corriger »** : dans le bouton de repli, juste après le titre, en `display: none` ; quand la carte contient `[aria-invalid='true']`, elle devient masquée à l'œil et lue : « Ligne 3, à corriger ».
- **« Tout replier / Tout déplier »** (D8) : une rangée au-dessus des cartes, le titre du tableau à gauche s'il est affiché, le bouton à droite ; bouton plat du kit, texte « Tout replier » tant qu'une carte au moins est ouverte, « Tout déplier » sinon (dessin : lignes 27 et 120). Affiché en cartes seulement, dès deux lignes de données ; ni pendant le chargement ni dans l'état vide.

**Présentation en tableau** : le tableau d'aujourd'hui (cadre, rangée de titres, filets), avec trois réglages propres aux champs : cellules alignées en haut (une raison d'erreur agrandit la ligne sans déplacer les autres champs ni l'action) ; le texte passe à la ligne (une raison d'erreur n'élargit pas sa colonne) ; pas de fond de survol sur les lignes. Le libellé de chaque `lc-form-field` posé dans une cellule est masqué à l'œil et reste le nom accessible du contrôle ; la règle reprend les déclarations de `lc-visually-hidden` (`packages/tokens/src/base.css` ligne 31) avec un sélecteur plus fort que celui de `form-field.component.css` ligne 8. Ni tête de carte, ni contour d'erreur de ligne, ni mention.

**États** : chargement, trois lignes de squelette ; en cartes, chacune a la surface et la hauteur d'une carte repliée. Vide : le message d'aujourd'hui ; en cartes, en bloc, sans surface.

### 5.5 Comportement
- **Repli par l'utilisateur** : un clic sur le bouton de repli ajoute ou retire la clé de la ligne dans `collapsedRows` (nouveau `Set`). Un clic sur « Tout replier » y met les clés de toutes les lignes ; sur « Tout déplier », le vide. Rien d'autre n'écrit `collapsedRows` dans le kit ; le mouvement suit la règle commune ci-dessous, plafond compris.
- **Un seul chemin** pour le clic et pour une écriture de `collapsedRows` par l'application : le composant compare l'ancien et le nouvel ensemble et traite les lignes qui changent d'état et qui étaient déjà à l'écran. Une ligne qui arrive déjà repliée, ou le premier rendu, ne s'animent pas.
- **Mouvement (D4, moyen proposé, à prouver en T1)**, pour chaque ligne concernée en cartes :
  1. lire en un seul lot, avant d'arrêter quoi que ce soit, la hauteur courante de la ligne et de son résumé, et l'opacité et le glissement courants du résumé et des champs ; puis arrêter l'animation en cours s'il y en a une ;
  2. appliquer l'état (les champs d'une carte repliée et le résumé d'une carte ouverte ne sont pas affichés) et lire les hauteurs d'arrivée ;
  3. dans le même tour, avant que l'écran soit redessiné, poser `data-lc-toggling` : tant qu'il est là, champs et résumé restent affichés, et la ligne comme le résumé rognent ce qui dépasse en hauteur ;
  4. animer ensemble, avec la même durée et la même courbe : la hauteur de la ligne, de la valeur lue en 1 à celle lue en 2 ; la hauteur et l'opacité du résumé (il se replie quand la carte s'ouvre, et inversement), ce qui fait glisser le titre et le chevron au lieu de les faire sauter ; l'opacité et le glissement des champs (`--lc-disclosure-offset`) ;
  5. à la fin, retirer `data-lc-toggling`, sauf si une animation plus récente de la même ligne a pris le relais (une animation arrêtée ne le retire pas) : la ligne n'a plus ni hauteur imposée ni rognage.
  - Conséquence voulue : à l'ouverture, la tête de carte occupe toute la hauteur de départ, aucun champ ne dépasse à la première image ; les champs se dévoilent de haut en bas à mesure que la ligne grandit et que le résumé se replie.
  - Durées `--lc-disclosure-enter-duration` à l'ouverture, `--lc-disclosure-exit-duration` au repli, courbe `--lc-sys-easing-standard` : celles de `lc-card` (`packages/tokens/src/components/motion.tokens.json` lignes 226 à 231). L'animation passe par l'aide du kit qui lit les jetons (`lcAnimate`, `packages/angular/src/lib/motion/runtime/animate.ts` ligne 21) ; hauteur et rognage sont dans les images clés, pas dans le style de la ligne.
  - Un clic pendant une animation repart des valeurs courantes de hauteur, d'opacité et de glissement.
  - Sous mouvement réduit : aucun mouvement, l'état final à l'image suivante.
  - Plus de `LC_MOTION_MAX_ROWS` lignes (30) changées d'un coup par l'application : état final sans mouvement pour les suivantes.
  - En tableau : aucune lecture, aucune animation. La présentation se lit sur le `display` calculé de la ligne, jamais sur une largeur recopiée en JavaScript.
  - Précédent pour l'ordre « lire avant, écrire après le rendu » : `lcFlip` (`packages/angular/src/lib/motion/directives/flip.directive.ts`).
- **Passage d'une présentation à l'autre** : instantané, par CSS. `collapsedRows`, `sort` et `selection` ne sont pas modifiés et n'émettent rien.
- **Tri** : il réordonne les lignes comme aujourd'hui ; l'état replié suit chaque ligne par sa clé.
- **Focus au passage** : un `ResizeObserver` sur l'hôte, seulement avec `cards`, agit quand le `display` des lignes change. Si l'élément qui a le focus n'est plus affiché (bouton de repli ou action de la tête en passant au tableau ; action de colonne ou champ d'une carte repliée en passant aux cartes), le focus va : sur l'autre instance de l'action si c'était l'action ; sinon, vers le tableau, sur le premier élément atteignable de la ligne ; vers les cartes, sur le bouton de repli de la ligne.
- **Retrait d'une ligne qui a le focus** (la corbeille vient d'être activée), dans les deux présentations, avec `cards` : le focus va sur le premier élément atteignable de la ligne suivante qui ne sort pas elle-même, à défaut de la précédente, à défaut sur la zone du tableau (`.lc-table__scroll`, déjà atteignable : `table.component.ts` ligne 27). Par la fonction que le tableau passe déjà à `guardLeavingRows` (ligne 238), sans changer sa signature.
- **Ordre de tabulation** : en cartes, « Tout replier / Tout déplier », puis pour chaque carte bouton de repli, action, champs de la carte ouverte dans l'ordre des colonnes ; aucun champ d'une carte repliée. En tableau, l'ordre des colonnes, case à cocher en tête.
- **Entrée, déplacement et sortie des lignes** : `lcReveal`, `lcFlip` et `.lc-leave` restent en place dans les deux présentations.

## 6. Cas limites et gestion des erreurs
- **Largeur exactement à 50rem** : tableau.
- **Aucune `lcCardAction`** : la tête de carte ne contient que le bouton de repli.
- **Aucun `lcCardSummary`** : la tête a la même hauteur repliée et dépliée.
- **Clé de `collapsedRows` qui ne correspond à aucune ligne** : ignorée, sans avertissement.
- **`trackBy` qui renvoie deux fois la même clé** : les deux lignes se replient ensemble ; l'avertissement existant (`table.component.ts` lignes 216 à 221, aujourd'hui limité à la sélection) vaut aussi avec `cards`.
- **Ligne ajoutée** : dépliée, sans animation de repli.
- **Ligne ajoutée ou retirée pendant une animation de repli** : `lcFlip` lit alors des positions en cours de route ; à vérifier en T1 (section 12).
- **Contrôle posé hors de `lc-form-field`** : il porte `aria-invalid` dès qu'il est invalide ; une ligne vide tout juste ajoutée aurait le contour d'erreur aussitôt, et pas de libellé en cartes. D'où D7 ; le kit ne peut pas l'empêcher.
- **Contrôle qui ne pose pas `aria-invalid`** (`lc-file-upload` : classe d'hôte seulement) : il ne déclenche pas le contour.
- **Aide sous un champ (`hint` de `lc-form-field`)** : elle reste visible en tableau et agrandit sa ligne ; à l'application de s'en passer dans un tableau.
- **Panneau flottant ouvert depuis un champ (liste, calendrier)** : il vit hors du tableau (panneaux CDK) ; le rognage pendant l'animation ne le touche pas.
- **Texte très long, texte agrandi** : les champs rétrécissent (`min-inline-size: 0`), aucun débordement horizontal de la page en cartes.
- **Plus de 2 000 lignes** : limite existante, inchangée. Le mode est pensé pour quelques dizaines de lignes.

## 7. Sécurité, performance, observabilité
- **Sécurité et données** : N/A, aucune donnée, aucun appel réseau, pas de `innerHTML`.
- **Performance** : aucune lecture hors d'un changement d'état ; par ligne qui change, quatre lectures de hauteur et une animation par cellule de champ ; un `ResizeObserver` de plus par tableau qui a `cards`, aucun sinon.
- **Accessibilité** : en tableau, un vrai tableau, chaque contrôle nommé par son libellé masqué à l'œil. En cartes, le bouton de repli porte `aria-expanded` et son nom vient du titre ; pas d'`aria-controls` (les champs sont plusieurs cellules) ; les champs repliés ne sont ni atteignables ni lus. Le contour d'erreur n'est jamais le seul signal : raison sous le champ, `aria-invalid` sur le champ, contour plus épais et pas seulement d'une autre couleur, mention dans le nom du bouton.
- **Couplage à surveiller** : le masquage du libellé en tableau vise la classe `lc-form-field__label` de `forms` depuis la feuille globale, sans import (`form-field.component.ts` ligne 18). Un test statique échoue si cette classe disparaît.

## 8. Alternatives envisagées
| Option | Avantages | Inconvénients | Retenue ? |
|---|---|---|---|
| `lcDisclosureGroup` avec une présentation en colonnes (spec précédente) | Repli animé existant | Pas le tableau du kit ; écartée par l'utilisateur | Non |
| Une enveloppe `collapse.css` par cellule | CSS seul, prouvé sous Chromium | Chaque rangée de champs s'ouvre de son côté ; l'anneau de focus est rogné ; `data` devrait recopier une feuille de `layout` ; jugé « un peu bugger » par l'utilisateur | Non |
| Deux gabarits : en cartes, tous les champs dans une seule cellule avec une enveloppe unique | Mouvement identique à `lc-card`, CSS seul | Champs recréés au passage du seuil (saisie en cours et focus perdus) ; seuil à connaître en JavaScript | Non |
| Hauteur de la ligne animée par le composant, un seul rognage | Un seul bloc, de haut en bas ; aucune enveloppe ; champs rendus une fois | Du JavaScript ; non prouvé avant T1 | **Oui** |
| Résumé laissé à l'application (`@if` dans son gabarit) | Un gabarit de moins | La tête change de hauteur d'un coup : titre, chevron et champs sautent (`ui-ux-designer`) | Non |
| Résumé affiché replié comme déplié | Rien ne saute, rien à animer | Écart avec le dessin (ligne 49) ; redit les champs visibles | Non, repli possible si T1 échoue |
| Action à sa place de colonne, atteinte après les champs en cartes | Un seul rendu | Contraire au dessin et à la fiche du lot (D6) | Non |
| Cellule d'action déplacée en deuxième position dans le DOM | Un seul rendu | En tableau, elle deviendrait la première colonne | Non |
| `cardAction` sur le type de colonne ou sur `lcCell` | Pas de directive nouvelle | Les deux sont partagés avec `lc-data-table` et `lc-tree-table`, où le champ serait sans effet | Non |
| Seuil réglable par une entrée | Souple | Mesure en JavaScript ; aucune demande | Non (D2) |
| Ni tri ni cases avec `cards` (v2 de cette spec) | Même comportement à toutes les largeurs | L'utilisateur veut les garder | Non (D3) |
| Tri et cases en tableau seulement | Le tableau reste complet sur grand écran | Comportement qui change avec la largeur ; en cartes, pas de moyen de trier ni de cocher | **Oui** (choix de l'utilisateur) |
| « Tout replier / Tout déplier » laissé à l'application | Rien dans le kit | Chaque application le refait ; l'utilisateur le veut dans le kit | Non (D8) |
| État Signal Forms de la ligne pour le contour | Pas de `:has()` | `touched` et `status` d'un parent agrègent les enfants : carte rouge dès qu'un champ est quitté et qu'un autre, intact, est invalide (vérifié pour la spec précédente) | Non |
| Corbeille alignée par son tracé, par une variable publique | Au pixel du dessin | Un nom public de plus pour moins de 2 px (`architect`, spec précédente) | Non (D13) |

## 9. Plan de test
- **Vitest** (jsdom ne mesure rien : DOM et émissions seulement) : unitaires de `senior-developer` dans `table.component.spec.ts`, complété sans toucher aux tests présents ; acceptation de `qa-engineer` dans `packages/angular/data/src/table/table-cards.acceptance.spec.ts` (CA-1, CA-11, CA-39, CA-40). En Vitest la requête de conteneur ne s'applique pas : les deux instances de l'action existent toujours, les tests comptent en conséquence.
- **Navigateur** (`qa-engineer`, tout le reste) : story-harnais `packages/angular/data/src/stories/table-cards.acceptance.qa.stories.ts` (précédent : `table-motion.acceptance.qa.stories.ts`) et `tools/qa/table-cards-browser.mjs`, inscrit dans `tools/qa/run.mjs`, `tools/qa/criteres.json` régénéré.
  - Harnais : au moins cinq lignes (une au contenu long, une en erreur, une vide ajoutée, une repliée), `lc-form-field` et Signal Forms, un `lc-combobox` dans une cellule, une action en bouton à icône seule, gabarits de titre (`.title`) et de résumé imposés, un `lc-card` repliable en élévation 1 sans résumé posé à côté, des témoins de jetons ; `window.__qa` : changements de `collapsedRows` reçus, largeur du conteneur, « marquer tous les champs comme touchés », ajouter et retirer une ligne, charger 35 lignes.
  - Contexte : bureau (fenêtre de 1 280 px, pointeur fin), le tableau dans un `div` dont le harnais fixe la largeur à 390, 799, 800 ou 1 280 px ; taille de texte de 16 px. Jamais par la largeur de la fenêtre.
  - Mouvement : le script enveloppe `Element.prototype.animate` avant le chargement (`addInitScript`) et met en pause, dès leur création, toutes les animations créées par un même clic (hauteur, opacité, glissement) et leur pose le même `currentTime` (précédent : `tools/qa/fill-draw-browser.mjs` lignes 37 à 44). Le `lc-card` de comparaison n'est pas animé par `animate` : sa transition de `grid-template-rows` est lue par `getAnimations()` sur `.lc-collapse`, mise en pause et placée de la même façon. Mouvement réduit par `reducedMotion: 'reduce'`, contrastes forcés par `forcedColors: 'active'` (précédent : `tools/qa/message-composer-browser.mjs`).
  - Chromium. Un passage WebKit de la suite du mouvement (`--browser webkit`) est souhaité, non bloquant : **l'environnement de la session n'a que Chromium** (vérifié le 2026-12-03, aucun WebKit installé et son installation n'y est pas permise) ; il se lance sur un poste qui l'a, et tant qu'il ne l'est pas la spec écrit « WebKit : non vérifié ».
- **Statique** : `table.component.css` et les règles ajoutées à `ui-angular.css` sans couleur, taille ni durée en dur, le seuil `50rem` de la requête étant le seul littéral admis ; classe `lc-form-field__label` toujours définie ; `tools/qa/entrypoint-imports.test.mjs` vert.
- **Vérifications de livraison, hors critères** : `table.component.spec.ts`, `table-motion.spec.ts`, `table-selection.acceptance.spec.ts` et les stories existantes du tableau n'ont aucune ligne supprimée par rapport à `main` ; `npx ng test ui-angular --watch=false` vert ; `npm run qa` vert ; `npm run catalogue:check` vert ; story de démonstration contrôlée par `ui-ux-designer` contre le dessin ; application consommatrice connue de `lc-table` vérifiée sur un clone neuf avant toute fusion ; mouvement jugé par l'utilisateur sur son téléphone (T1).

## 10. Critères d'acceptation
Cochés à la livraison, avec le test qui les prouve. « Carte » : ligne de données en présentation cartes. « Contrôle » : l'élément de saisie (`input`, `select`…), pas sa cellule. « Témoin » : élément de test stylé avec le jeton cité, dont on lit la valeur calculée. « Tracé » d'une icône : la boîte de sa géométrie (`getBBox()`, ramenée à la taille rendue) agrandie d'un demi-trait. « Animation de la ligne » : celle dont une image clé porte `height`. « À 1 px près » partout où une position est comparée. Conteneur de 390 px pour « en cartes », de 1 280 px pour « en tableau », sauf mention.

*Sans le mode*
- [ ] **CA-1** (O5, Vitest) : sans `cards`, le DOM rendu ne contient aucun élément `.lc-table__card-header` ni classe `lc-table__row`, et l'hôte ne porte pas `lc-table--cards`.
- [ ] **CA-2** (O5) : sans `cards`, conteneur de 390 px : le `display` calculé d'une ligne de données est `table-row`, le `container-type` calculé de l'hôte est `normal`, et un seul `ResizeObserver` est construit au montage (espion posé avant le chargement) ; avec `cards`, deux.

*Présentation*
- [ ] **CA-3** (O1) : avec `cards`, hôte sans marge ni bordure : conteneur de 799 px, `display` calculé d'une ligne de données `flex` ; 800 px, `table-row`.
- [ ] **CA-4** (O1) : fenêtre de 1 280 px, conteneur de 600 px : cartes.
- [ ] **CA-5** (O1) : un champ dans lequel on a saisi du texte, gardé en référence par le test, est le même nœud et a la même valeur après un passage de 390 à 800 px puis un retour.
- [ ] **CA-6** (O1) : en tableau, `.lc-table__card-header` a un `display` calculé `none` dans chaque ligne et dans la rangée de titres ; le bord gauche de la cellule de rang k de chaque ligne est égal à celui du titre de rang k ; l'action est dans sa colonne, sa boîte incluse dans celle de sa cellule ; le titre de la colonne d'action a une boîte d'au plus 1 px sur 1 px et un texte non vide.
- [ ] **CA-7** (O3) : en tableau, une ligne dont la clé est dans `collapsedRows` a tous ses champs visibles et atteignables par Tab.
- [ ] **CA-8** (O7) : en tableau, `.lc-form-field__label` de chaque champ a une boîte d'au plus 1 px sur 1 px sans être en `display: none`, et le contrôle est trouvé par son rôle et ce libellé comme nom accessible ; en cartes, ce libellé est visible, son bord bas au-dessus du bord haut du contrôle.
- [ ] **CA-9** (O1) : en tableau, la ligne en erreur : le bord haut du contrôle en erreur, celui des autres contrôles de la ligne et celui du bouton d'action sont égaux ; la largeur de la colonne en erreur est la même que sur une ligne sans erreur.
- [ ] **CA-10** (O1) : en cartes : (a) chaque cellule de champ a une largeur au moins égale à la `width` de sa colonne ; (b) l'action de la tête a le même centre vertical que le bouton de repli et son bord gauche est à droite du bord droit du bouton ; la cellule de la colonne d'action a un `display` calculé `none` ; (c) une cellule sans `lc-form-field` affiche le titre de sa colonne au-dessus de sa valeur.

*État*
- [ ] **CA-11** (O3, Vitest) : `collapsedRows` vide par défaut ; un clic sur le bouton de repli d'une ligne émet un nouveau `Set` qui contient sa clé `trackBy`, et seulement elle en plus ; un second clic l'en retire.
- [ ] **CA-12** (O3) : `collapsedRows` vide : en cartes, tous les champs de toutes les cartes sont visibles et chaque bouton de repli porte `aria-expanded="true"`.
- [ ] **CA-13** (O3) : `collapsedRows` posé par l'application avec la clé d'une ligne : une fois l'animation finie, sa carte porte `aria-expanded="false"`, aucun de ses champs n'est dans la séquence de Tab, et `getByRole` ne trouve aucun de ses contrôles.
- [ ] **CA-14** (O3) : un passage de 390 à 800 px puis un retour n'ajoute rien aux changements de `collapsedRows` reçus par le harnais ; une carte repliée avant l'est après.
- [ ] **CA-15** (O2) : au montage avec une clé déjà dans `collapsedRows`, et à l'ajout d'une ligne, aucune animation de la ligne n'est créée.

*Mouvement*
- [ ] **CA-16** (O2) : clic sur le bouton de repli d'une carte fermée : une animation de la ligne est créée, de durée (`effect.getTiming().duration`) égale à un témoin `--lc-disclosure-enter-duration` à 1 ms près ; au repli, à un témoin `--lc-disclosure-exit-duration`.
- [ ] **CA-17** (O2, raccords) : pour l'ouverture comme pour le repli : à `currentTime = 0`, la hauteur de la ligne est celle d'avant le clic ; à `currentTime = durée − 1 ms`, celle qu'elle a une fois l'animation finie.
- [ ] **CA-18** (O2) : à l'ouverture, à `currentTime = 0`, le haut du premier champ est au niveau ou au-dessous du bas de la ligne, à 1 px près (aucun champ ne dépasse sous la tête) ; à la moitié de la durée, la hauteur de la ligne est strictement entre ses hauteurs de départ et d'arrivée, et le bas du dernier champ est sous le bas de la ligne (il est rogné).
- [ ] **CA-19** (O2, un seul bloc) : à l'ouverture, à la moitié et à la fin, la distance verticale entre le haut du premier champ de la première rangée et le haut du premier champ de la dernière rangée est la même.
- [ ] **CA-20** (O2) : à l'ouverture, aux échantillons 0, 25, 50, 75 et 100 % de la durée, le haut du titre et le centre du chevron évoluent dans un seul sens (écarts successifs de même signe ou nuls, tolérance 1 px) ; à 0, ils sont à leur position d'avant le clic.
- [ ] **CA-21** (O2, comme `lc-card`) : (a) la durée et la courbe de l'animation de la ligne sont celles de la transition de hauteur du `lc-card` du harnais ; (b) carte sans résumé et `lc-card` aux mêmes champs : à 25 %, 50 % et 75 % de la durée, la part de hauteur déjà gagnée (hauteur courante moins hauteur repliée, sur hauteur finale moins hauteur repliée) est la même, à 2 points près.
- [ ] **CA-22** (O2) : une fois l'animation finie : plus d'attribut `data-lc-toggling`, plus d'animation de la ligne, `style` de la ligne sans `height`, `overflow` calculé `visible` ; pour un champ qui a le focus, son rectangle agrandi de l'épaisseur et du décalage calculés de son anneau est contenu dans celui de la carte.
- [ ] **CA-23** (O2) : sous mouvement réduit, aucune animation de la ligne n'est créée après le clic ; à l'image suivante, `aria-expanded` et la hauteur sont ceux de l'état final ; la `transition-duration` calculée du chevron est nulle.
- [ ] **CA-24** (O2) : ouverture en pause à la moitié, hauteur h ; second clic ; les nouvelles animations, en pause à `currentTime = 0`, donnent une hauteur de ligne égale à h et, pour le premier champ et pour le résumé, la même opacité qu'avant le clic à 0,02 près ; à `durée − 1 ms`, la hauteur repliée.
- [ ] **CA-25** (O2) : `collapsedRows` change pour 35 lignes d'un coup : exactement 30 animations de ligne sont créées, sur les 30 premières lignes du tableau, et les 35 lignes sont dans leur état final une fois celles-ci finies.
- [ ] **CA-26** (O6) : la transformation calculée du chevron d'une carte repliée est `none` ; celle d'une carte ouverte, transition finie, est une matrice dont les termes a et d valent −1 à 0,01 près.
- [ ] **CA-27** (O2) : une fois l'animation d'ouverture finie, ouvrir la liste du `lc-combobox` de la carte qui vient de s'ouvrir : son panneau n'est pas un descendant de la ligne, son rectangle est dans la fenêtre, `elementFromPoint` en son centre est dans le panneau, et son bord haut ou bas touche le contrôle à 2 px près.

*Focus et clavier*
- [ ] **CA-28** (O7, D6) : séquence de Tab en cartes : « Tout replier », puis pour chaque carte bouton de repli, action, champs de la carte ouverte dans l'ordre des colonnes ; pour une carte repliée : bouton de repli, action. En tableau : case à cocher, champs dans l'ordre des colonnes, l'action à sa place.
- [ ] **CA-29** (O7) : attendu par `waitForFunction` dans chaque cas. Focus sur le bouton de repli d'une ligne, passage en tableau : `document.activeElement` est le premier élément atteignable de cette ligne dans l'ordre du DOM. Focus sur l'action de la tête, passage en tableau : il est sur l'action de la colonne de cette ligne. Focus sur l'action de la colonne, passage en cartes : il est sur l'action de la tête. Focus sur un champ d'une ligne dont la clé est dans `collapsedRows`, passage en cartes : il est sur le bouton de repli de cette ligne.
- [ ] **CA-30** (O7) : en cartes comme en tableau, l'action d'une ligne a le focus, l'application retire cette ligne : une fois la sortie finie, le focus est sur le premier élément atteignable de la ligne suivante ; pour la dernière ligne, de la précédente ; pour la seule ligne, sur `.lc-table__scroll`.

*Dessin (en cartes)*
- [ ] **CA-31** (O6) : pour chaque carte, le bord gauche du tracé du chevron est égal au bord gauche du contrôle qui commence chaque rangée de champs.
- [ ] **CA-32** (O6) : la distance entre le bord gauche de la carte et le bord gauche du tracé du chevron est égale à la distance entre le bord droit de ce tracé et le bord gauche de `.title`.
- [ ] **CA-33** (O6, D13) : pour une action en bouton à icône seule du kit, le bord droit de la boîte de l'icône est égal au bord droit du contrôle qui termine une rangée de champs.
- [ ] **CA-34** (O6) : carte repliée avec titre et résumé, puis carte ouverte : le centre vertical du chevron et celui de l'action diffèrent d'au plus 1 px du centre du bouton de repli.
- [ ] **CA-35** (O6) : carte ouverte sans erreur : écart entre le bas de la boîte du bouton de repli et le haut de la première cellule de champ, celui d'un témoin `space-3` ; entre le bas des cellules de champ et le bord de la carte, `space-4` ; entre les bords gauche et droit de la carte et ceux des cellules de champ, `space-4`. Carte repliée : écart entre le bord de la carte et la boîte du bouton de repli, au-dessus comme au-dessous, `space-2`. Écart entre le bouton de repli et l'action : `space-3`.
- [ ] **CA-36** (O6) : deux cartes voisines sont séparées par l'écart d'un témoin `space-3` ; le rayon et la couleur de fond calculés d'une carte sont ceux du `lc-card` du harnais ; les cellules de champ ont un fond transparent et pas de bord ; `.lc-table__scroll` n'a ni bord ni défilement (`overflow` calculé `visible`) ; une ligne de squelette a la hauteur d'une carte repliée sans résumé.
- [ ] **CA-37** (D10) : le bouton de repli fait au moins 44 px de haut ; pointeur dessus, sa couleur de fond calculée n'est plus transparente et sa boîte dépasse celle du chevron, à gauche, de la largeur d'un témoin `space-2` ; pointeur sur une carte hors du bouton, puis sur une ligne en tableau : la couleur de fond des cellules ne change pas.
- [ ] **CA-38** (O1) : conteneur de 390 px, 200 caractères sans espace saisis dans un champ texte : aucun débordement horizontal de la page. Taille de texte de la page à 200 %, conteneur de 390 px : aucun débordement horizontal, bouton de repli d'au moins 44 px de haut.

*Entrées ignorées*
- [ ] **CA-39** (D3, Vitest) : avec `cards` et `groupBy`, `footer`, deux `lcCardAction` : le DOM ne contient ni ligne de groupe ni `tfoot`, et une seule action par ligne dans la tête ; un avertissement par cause en développement.
- [ ] **CA-40** (Vitest) : avec `cards`, sans gabarit `lcCardTitle` : un avertissement en développement ; avec deux lignes de même clé `trackBy` : l'avertissement existant.

*Erreur (en cartes, sauf mention)*
- [ ] **CA-41** (O4) : une ligne qui contient `[aria-invalid="true"]` a un `outline` dont l'épaisseur est celle d'un témoin `border-width-thick` et la couleur celle d'un témoin `color-error`, ouverte comme repliée ; sa hauteur est la même que sans erreur ; l'`outline` disparaît quand l'attribut disparaît ; aucune entrée de l'application n'intervient.
- [ ] **CA-42** (O4) : libellés français : le bouton de repli d'une telle carte est trouvé par son rôle avec le nom accessible « <titre>, à corriger » suivi du résumé s'il y en a un ; sans erreur, son nom ne contient pas « à corriger ».
- [ ] **CA-43** (D5) : en tableau, la ligne qui contient `[aria-invalid="true"]` a le même `outline` calculé qu'une ligne sans erreur.
- [ ] **CA-44** (O4, D7) : une ligne ajoutée dont un champ requis est vide et jamais touché, posé dans `lc-form-field`, n'a aucun `[aria-invalid="true"]` et sa carte n'a pas le contour ; après « marquer tous les champs comme touchés », elle l'a.
- [ ] **CA-45** (O4) : contrastes forcés actifs (vérifié par `matchMedia`) : la carte en erreur a un `outline` de style différent de `none` et d'épaisseur strictement supérieure à l'épaisseur de bord d'une carte sans erreur.

*Qualité*
- [ ] **CA-46** (O7) : aucune violation axe (`axe-core` embarqué par le script), thèmes clair et sombre, dans sept états : carte ouverte, carte repliée, carte en erreur, chargement, vide (390 px), tableau, tableau avec un champ en erreur (1 280 px).
- [ ] **CA-47** : tests statiques de la section 9 verts.
- [ ] **CA-48** (O5) : pour les stories existantes de `lc-table`, `lc-data-table` et `lc-tree-table`, le DOM rendu (`outerHTML` de l'hôte, identifiants générés neutralisés) et les styles calculés d'une cellule d'en-tête, d'une cellule de données et de `.lc-table__scroll` sont identiques sur `main` et sur la branche. Comparaison par un script versionné, `tools/qa/table-regression.mjs <Storybook de main> <Storybook de la branche>` : stories prises dans `index.json`, mouvement réduit, attente d'un état calme, attributs générés par Angular retirés (`_ngcontent-*`, `_nghost-*`, `ng-version`, `ng-reflect-*`, identifiants générés) ; sa sortie est jointe à la demande de fusion.
- [ ] **CA-49** (D3) : avec `cards`, `selectable` et une colonne `sortable`, en tableau : un clic sur le bouton de tri émet `sort` et réordonne les lignes ; un clic sur la case d'une ligne émet `selection` avec sa clé ; la case d'en-tête coche toutes les lignes ; la cellule de case et la première cellule de données d'une ligne ont un `position` calculé `sticky`, comme dans le même tableau sans `cards`.
- [ ] **CA-50** (D3) : même tableau, trié et avec une ligne cochée, passage en cartes : les cartes sont dans l'ordre trié ; aucune case à cocher ni bouton de tri n'est atteignable par Tab ni trouvé par `getByRole` ; retour en tableau : même tri, même ligne cochée, et rien n'a été émis sur `sort` ni `selection`. Une ligne repliée avant un tri l'est encore après.
- [ ] **CA-51** (D8) : en cartes, au moins deux lignes : un bouton nommé « Tout replier » est affiché au-dessus de la première carte, son bord droit égal à celui des cartes ; un clic émet `collapsedRows` avec les clés de toutes les lignes et son nom devient « Tout déplier » ; un second clic émet un ensemble vide. En tableau, pendant le chargement, dans l'état vide et avec une seule ligne : il n'est pas affiché ni atteignable par Tab.
- [ ] **CA-52** (D8, Vitest) : avec `cards` et `[showCollapseAll]="false"` : aucun `button.lc-table__cards-toggle-all` dans le DOM ; les boutons de repli des cartes sont présents et `collapsedRows`, écrit par l'application, replie les cartes. Sans `cards`, quelle que soit la valeur : aucun bouton, aucun avertissement.

## 11. Découpage en tâches
Une tâche = un appel, une branche, puis vérification.
- [ ] **T0a** : `qa-engineer`, harnais minimal et tests du mouvement (CA-3, CA-11, CA-15 à CA-25) (M). Écrit après le premier commit de T1 (squelette), relancé pour constater un rouge par assertion avant le code.
- [ ] **T1** : `senior-developer`, preuve du mouvement dans le vrai composant. Premier commit : squelette du contrat (entrées, directives vides), pour que le harnais de T0a compile. Puis : `cards`, tête de carte avec titre et résumé, chevron et sa transition, présentation en cartes sans finition, `collapsedRows`, animation de 5.5 ; fait passer T0a au vert sous Chromium (WebKit : non vérifié ici, section 9) (M). **Arrêt : l'utilisateur juge le mouvement sur son téléphone**, sur une page publiée pour lui, avec une vidéo enregistrée par le test (`recordVideo`) et une carte du kit à côté. S'il ne convient pas, retour à la conception avant toute autre tâche.
- [ ] **T0b** : `qa-engineer`, le reste du harnais et des tests, dont CA-4 (M).
- [ ] **T2** : `senior-developer`, entrées ignorées et avertissements, `lcCardAction` et son double rendu, focus au passage et au retrait et cases à cocher en tableau avec `cards`, bouton « Tout replier / Tout déplier » (M ; CA-1, CA-2, CA-5 à CA-7, CA-10, CA-12 à CA-14, CA-28 à CA-30, CA-39, CA-40, CA-49 à CA-52).
- [ ] **T3** : `senior-developer`, styles de T4c en cartes, réglages du tableau, libellés, contour d'erreur, mention et libellé « à corriger », squelette et vide (M ; CA-8, CA-9, CA-26, CA-27, CA-31 à CA-38, CA-41 à CA-47).
- [ ] **T4** : `senior-developer`, story de démonstration, documentation du composant (règle D7), catalogue (`npm run catalogue:build`), ligne de cette spec dans `CLAUDE.md` (S).
- [ ] **T5** : vérifications de livraison de la section 9, CA-48 ; demande de fusion, sans fusion sans accord de l'utilisateur ; elle écrit « WebKit : non vérifié » tant que la suite du mouvement n'a pas tourné sur un poste qui l'a (`node tools/qa/table-cards-browser.mjs --browser webkit`).

## 12. Risques et questions ouvertes
- **Mouvement non prouvé (D4)** : la hauteur d'une ligne de tableau en boîte flexible animée par script, avec rognage, et le résumé animé en même temps, n'ont été essayés dans aucun navigateur. C'est l'objet de T1. Repli si le résumé animé ne tient pas : résumé affiché replié comme déplié (section 8), à proposer à l'utilisateur. Ni Safari sur iPhone ni WebKit ne peuvent être essayés ici : seul l'utilisateur voit le résultat sur son téléphone.
- **Ordre « lire avant, écrire après le rendu »** : à confirmer en T1 qu'un effet du composant lit bien le DOM avant sa mise à jour dans la version d'Angular installée ; sinon lire dans le gestionnaire du clic et dans un effet sur `collapsedRows` qui précède le rendu.
- **Rognage pendant l'animation** : rogner en hauteur seulement, pour ne pas couper l'anneau de focus de l'action, qui dépasse vers la marge droite ; à vérifier que les coins arrondis restent propres.
- **Montrer T1 à l'utilisateur** : le Storybook public n'est publié que depuis `main`. Le moyen de lui donner un lien avant fusion (page statique publiée à part) est à trouver en T1.
- **`lcReveal`, `lcFlip`, `.lc-leave` sur une ligne en boîte flexible** : animations par images clés sur d'autres propriétés que la hauteur (`packages/angular/styles/motion.css` lignes 10 et 54) ; à vérifier en T1, y compris un ajout ou un retrait de ligne pendant un repli.
- **Double rendu de l'action** : deux instances du même gabarit par ligne ; un état propre à l'une (un menu ouvert) ne passe pas à l'autre au changement de présentation ; un `id` posé dans le gabarit serait en double. Si l'application oublie d'importer la directive `lcCardAction`, Angular ignore l'attribut sans erreur et la colonne reste une colonne ordinaire : pas d'avertissement possible sans gêner le cas, permis, d'un tableau sans action.
- **Coût du mouvement** : jusqu'à 30 lignes × (champs + 2) animations pour un changement fait par l'application ; à regarder sur téléphone en T1.
- **Lecteur d'écran en cartes** : quand `display` change, les navigateurs cessent en général d'annoncer un tableau ; la personne entend alors une suite de boutons et de champs nommés. Non vérifié au lecteur d'écran. Forcer des rôles de tableau en cartes n'est pas retenu.
- **Styles** : à confirmer au premier test que la règle globale l'emporte sur `form-field.component.css` pour masquer le libellé en tableau, et que l'encapsulation d'Angular ne gêne pas la requête de conteneur nommée dans `table.component.css`.
- **Seuil en rem** : il suit la taille du texte de la page ; les tests fixent 16 px, sauf CA-38.
- **`width` d'une colonne** sert à la fois à la colonne du tableau et à la largeur de départ du champ en cartes : une colonne souple en tableau (sans `width`) prend le défaut en cartes.
- **Coins du contour** : `outline` suit le rayon sous Chromium ; non vérifié sous WebKit et Firefox.
- **Sens du chevron et `DESIGN.md`** : `DESIGN.md` ligne 272 range `lc-table` parmi les chevrons de droite vers le bas (ses lignes de groupe) ; les cartes suivent la ligne 271 (`lc-card`). À préciser dans `DESIGN.md` à la livraison.
- **Règle D7 non contrôlée par le kit** : un contrôle nu dans une cellule donne une carte rouge trop tôt et un champ sans libellé en cartes.
- **Dépendance (D9)** : tant que la spec « erreur de formulaire » n'est pas livrée, « on déplie et on défile à la première erreur » n'est pas tenu par le kit.
- **Tri et cases en cartes (D3)** : sur téléphone, on ne peut ni trier ni cocher ; c'est le choix fait, à revoir si l'usage le demande. Trier pendant la saisie déplace une ligne quand sa valeur change, si l'application met `data` à jour à chaque frappe : à elle d'éviter le tri sur une colonne en cours de saisie.
- **Place de « Tout replier / Tout déplier »** : sur la rangée du titre du tableau, alors que le titre est dans le `<table>` et que le bouton ne peut pas y être un enfant direct ; à régler en T2, sans changer le rendu sans `cards`.
- **Questions pour l'utilisateur** : les trois questions de cette spec ont reçu leur réponse (section 0). Reste, pour le sujet 4 et pas pour cette spec : le total doit-il rester visible en permanence, ou suffit-il qu'il soit en bas de la liste ? À lui montrer sur le vrai composant, sans question préalable : le survol du bouton de repli (D10), la mention « à corriger », l'épaisseur du contour et la corbeille alignée par sa boîte (D13), le libellé des champs non atténué.

## 13. Relectures
- **v1, 2026-12-03, quatre relectures indépendantes, toutes « avec corrections », portées dans la v2.**
  - `cadreur` (conforme avec corrections) : l'ordre au clavier de la v1 (action après les champs) contredisait la fiche du lot et le dessin → D6 réécrite ; le pied retiré sans réponse sur le total → D3 précisée, question renvoyée au sujet 4 ; trois décisions de la session absentes de la liste → D11, D12, D13 ; « refusé par l'utilisateur » inexact pour l'essai → reformulé ; seuil à justifier face aux 768 px du kit → D2 ; état intermédiaire de D9 écrit.
  - `architect` (tient avec corrections) : seuil faux de deux pixels si la requête vise `.lc-table__scroll` → conteneur nommé sur l'hôte, conditionnel ; `cardAction` sur le type de colonne débordait sur les deux autres tableaux → directive `lcCardAction` à part ; `lcCardHeader` en collision avec `lc-card-header` → `lcCardTitle` ; ordre des opérations de l'animation, un seul chemin clic et application, attribut `data-lc-toggling`, règles de cellule à lever, sélecteur du libellé, avertissement des clés en double, valeurs « effectives » pour D3, `colspan` → 5.1, 5.3, 5.5, 6. Son avis sur D3 : juste, pas trop large.
  - `qa-engineer` (testable avec corrections) : mesure du mouvement par enveloppe de `animate` et filtre sur `height` ; raccords de début et de fin ; second clic mesuré en pause ; contexte bureau et largeur de conteneur ; critères scindés et précisés ; répartition Vitest / navigateur ; tests du mouvement écrits avant T1 (T0a) ; passage WebKit et vidéo pour l'arrêt de T1 ; trous comblés (premier rendu, plafond de 30 lignes, squelette et vide, panneau flottant, non-régression) → sections 9, 10, 11.
  - `ui-ux-designer` (fidèle avec corrections) : la tête de carte sautait à l'ouverture et au repli parce que le résumé changeait d'un coup → gabarit `lcCardSummary` animé par le tableau, CA-18 et CA-20 ; second clic : opacité et glissement repris aussi ; mention placée après le titre, avec sa virgule ; marge négative du bouton sur les côtés seulement, anneau à décalage positif, écart avec l'action ; appui et toucher ; tableau : alignement en haut, retour à la ligne, pas de survol ; titre de la colonne d'action ; squelette en cartes ; texte agrandi ; chevron sous mouvement réduit → 5.4, 5.5, 6, 10. Non repris : corbeille alignée par son tracé (D13, décision de l'architecte sur la spec précédente).
- **v2, 2026-12-03, contrôle ciblé des trois parties ajoutées après les relectures** (pas une relecture complète) : `architect`, « tient » pour le double rendu de l'action, la directive `lcCardAction` et le résumé animé, avec l'ordre des lectures et des écritures précisé (5.5) ; `ui-ux-designer`, « tient » pour les sauts de la tête et la place de l'action, trois précisions de 5.4 portées (marge haute d'une carte ouverte, marge négative du bouton côté chevron seulement, libellé des champs déclaré comme écart) ; `qa-engineer`, critères du mouvement reformulés (CA-17, CA-18, CA-20, CA-24, CA-25, CA-27, CA-29, CA-48), ordre T1 squelette puis T0a, formulation WebKit acceptée.

- **v3, 2026-12-03** : réponses de l'utilisateur portées (D3, D8, D11 ; CA-28, CA-39, CA-49 à CA-52), puis sa précision : le bouton « Tout replier / Tout déplier » se retire par `showCollapseAll`.