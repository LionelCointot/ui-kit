# Spec : lignes de saisie, cartes repliables sur conteneur étroit, colonnes sur conteneur large (`lcDisclosureGroup`)

- **Statut** : brouillon v1 (2026-12-03), **non validé par l'utilisateur, aucun code**. Relectures à faire : `architect`, `qa-engineer`, `cadreur`, `ui-ux-designer` (section 13).
- **Auteur** : session principale
- **Date** : 2026-12-03
- **ADR liés** : 0009 (cible navigateurs), 0010 (options groupées), 0011 (mouvement), 0013 (fusion de composants par mode). Aucun ADR nouveau proposé ; point 0013 à trancher par `architect` (section 12).
- **Dessins** : branche `docs/dessins-saisie-en-tableau`, `docs/design/explorations/2026-12-saisie-en-tableau/` : `T4c-chevron-a-gauche-equilibre.html`, `T4c-*.png`, `brief.md` (lignes 80 à 112).
- **Fiche de cadrage du lot** : même branche, `docs/specs/2026-12-lot-saisie-en-tableau-cadrage.md` (sujet 1).

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** :
  - 2026-12-03, sur les dessins : « ça sera un mélange entre T2 et T3. Globalement, c'est reprendre T2, mais pouvoir replier, déplier, avec généralement une propriété open qui peut être pilotée, et comme ça, on pourra par défaut tout déplier et les personnes pourront replier si jamais sur téléphone pour avoir un seul formulaire à la fois. »
  - 2026-12-03, sur le rangement des champs : « ça doit être des flexbox, je suppose, wrapper. Est-ce qu'ils peuvent faire ça automatiquement en fonction de la place disponible »
  - 2026-12-03, sur le chevron : « Ben la t4c mais il faudrait aussi que le chevron soit aligné »
  - 2026-12-03, sur l'erreur : « Je ne mettrai pas de pastille, car le contour rouge suffit et l'erreur du formulaire avec la raison sur la case en question est suffisante »
  - 2026-12-03, sur le rôle du kit : « pour moi c'est les composants de ui [kit] qui devraient gérer ça nativement lorsque c'est pertinent […] la carte ne met pas de texte mais un champ oui »
  - 2026-12-03, sur la validation : « Lorsqu'on valide uniquement, pas lorsqu'on quitte un champ » (la secousse) ; « Oui on scroll à la première erreur et on déplie ».
- **Besoin en trois phrases** : une application saisit plusieurs lignes de même forme (quelques champs par ligne, une action de retrait). Sur un conteneur large, les lignes se lisent en colonnes alignées, comme un tableau ; sur un conteneur étroit, chaque ligne devient une carte que l'on replie et déplie, pour n'avoir qu'un formulaire sous les yeux. Une carte qui contient un champ en erreur se signale seule, par son contour.
- **D'où vient le besoin (consommateur identifié)** : une application consommatrice du kit a un écran de saisie en tableau qu'elle rend aujourd'hui sans le kit (fiche de cadrage du lot, section 0).
- **Décisions de l'utilisateur** (toutes du 2026-12-03) : direction T4c (chevron à gauche du titre, corbeille à droite) ; état ouvert piloté par l'application ; tout déplié par défaut ; possibilité « une seule ouverte à la fois » ; pas de pastille d'erreur, un contour rouge plus épais sur la carte et la raison sous le champ ; à la validation, les cartes en erreur se déplient, la page défile jusqu'à la première erreur et le champ fautif se secoue ; la secousse ne se joue qu'à la validation.
- **Décisions de la session, à confirmer par l'utilisateur** (aucune n'a été demandée telle quelle) :
  - **D1. Les cartes ne vivent pas dans `lc-table`.** On réutilise la ligne dépliable du kit, `lc-disclosure`, et son groupe `lcDisclosureGroup`, sans composant nouveau. Raison : dans `lc-table` le repli ne peut pas être animé (les champs sont des cellules sœurs, et `collapse.css` demande une enveloppe unique, lignes 6 à 26), alors que tous les replis du kit le sont (`card.component.ts` lignes 15 à 23, `disclosure.component.ts` lignes 70 à 73, lignes de groupe de `lc-table` : `table-shared.ts` lignes 68 à 72). La phrase de la fiche du lot « `lc-table` avec `lcCell` et son pied suffit » est retirée pour ce sujet.
  - **D2. Sur conteneur large, ce n'est pas un vrai tableau pour un lecteur d'écran** : c'est une suite de lignes nommées, chaque champ gardant son propre libellé. Les titres de colonnes sont un repère visuel.
  - **D3. Le passage en colonnes dépend de la largeur du groupe, pas de celle de la fenêtre** ; valeur proposée par le dessin : 800 px (50rem dans `T4c-chevron-a-gauche-equilibre.html` lignes 19 et 26). L'application donne la valeur.
  - **D4. Le contour d'erreur ne se pose que sur la carte.** En colonnes, la ligne n'a pas de contour : ses champs sont tous visibles et portent le leur.
  - **D5. Chaque contrôle d'une ligne est posé dans un `lc-form-field`**, dans les deux présentations. C'est une règle d'usage, écrite dans la documentation et montrée par les stories.
  - **D6. En colonnes, la corbeille est atteinte au clavier avant les champs de sa ligne**, alors qu'elle est à droite à l'écran (section 12).
  - **D7. Restent à l'application**, parce qu'elle pilote l'état ouvert : le bouton « Tout replier / Tout déplier » (proposition du designer, non demandée), le résumé d'une carte et le fait de le masquer quand elle est ouverte, l'état d'une ligne ajoutée, l'ouverture des cartes en erreur à la validation (voir la spec « erreur de formulaire », à écrire).
  - **D8. Pas de pied ni de total dans le kit** : la ligne de verdict est un élément de l'application, placé après le groupe (avis de l'architecte, fiche du lot, section 3, sujet 4).
- **Taille** : Fonctionnalité (petite : une entrée, une directive d'en-tête, des styles).
- **Jalon** : lot « saisie en tableau », sujet 1. **Laissé à d'autres specs** : le déclencheur « validation échouée » (défiler, donner le focus, secouer) et la secousse commune, dans la spec « erreur de formulaire » ; `lc-file-slot` (sujet 2) ; la carte cliquable (sujet 3) ; les cartes de `lc-data-table` par largeur de conteneur (fiche du lot, section 5).
- **Angles ouverts** :
  - [x] Architecture : entrée publique nouvelle sur une directive existante, comportement d'un composant existant modifié, ADR 0013.
  - [x] Écran : dessin choisi par l'utilisateur (T4c).
  - [ ] Sécurité et données : fermé. Aucune donnée lue, écrite ni envoyée ; le contenu des lignes est celui de l'application.

## 1. Contexte et problème
- `lc-table` est un tableau de données : `<table>` natif, tri, groupes, sélection, 2 000 lignes au plus, un seul gabarit `lcCell`, un pied en texte (`packages/angular/data/src/table/table.component.ts` lignes 19, 25 à 140, 163 à 193). Il n'a aucun mode cartes (`table.component.css` : `container-type` ligne 9, aucune règle `@container`, seul seuil `@media (max-width: 599.98px)` ligne 117).
- Le kit a déjà la ligne dépliable : `lc-disclosure` (`packages/angular/layout/src/disclosure/disclosure.component.ts`). Elle porte presque toute la carte de T4c : bouton d'en-tête avec le chevron à gauche et un contenu projeté par `[lcDisclosureSummary]` (lignes 52 à 58), actions hors du bouton par `[lcDisclosureActions]` (ligne 68), région `role="group"` rognée par `collapse.css` et inerte quand elle est repliée (lignes 70 à 73), `expanded = model(false)` (ligne 102), et le groupe `lcDisclosureGroup` avec `exclusive`, « une seule ouverte à la fois » (lignes 19 à 44).
- Il manque : (1) la présentation en colonnes alignées sur conteneur large, où rien ne se replie ; (2) la surface de carte et le rangement automatique des champs sur conteneur étroit ; (3) le contour d'erreur de la carte.
- La bascule entre les deux présentations ne peut pas être du CSS seul : `inert` est posé par le gabarit (`disclosure.component.ts` ligne 71). Une ligne repliée sur étroit resterait inerte et vide en large. Le composant doit donc savoir dans quelle présentation il est.

## 2. Objectifs
- **O1** : un seul arbre d'éléments par ligne, donc des champs créés une seule fois ; carte repliable animée quand le groupe est étroit, rangée de colonnes alignées quand il est large.
- **O2** : l'état ouvert reste piloté par l'application et n'est jamais modifié par un changement de présentation.
- **O3** : une carte qui contient un champ en erreur prend seule un contour d'erreur plus épais, sans entrée ni état passé par l'application, sans pastille.
- **O4** : rien ne change pour un `lc-disclosure` ou un `lcDisclosureGroup` qui n'active pas la nouvelle entrée.
- **O5** : accessible au clavier et au lecteur d'écran dans les deux présentations, dans la limite écrite en D2 et D6.

## 3. Hors périmètre (non-objectifs)
- Toute modification de `lc-table`, `lc-data-table` ou `lc-tree-table`.
- Le tri, la sélection, les groupes, la pagination : ce sont des lignes de saisie, pas un tableau de données.
- Les rôles ARIA de tableau en présentation large (D2).
- Le déclencheur « validation échouée », le défilement, le focus sur le premier champ en erreur, la secousse : spec « erreur de formulaire ». Cette spec-ci ne les définit pas.
- Le pied, le total, le verdict (D8) ; le bouton « Tout replier / Tout déplier », l'ajout et le retrait de lignes, le contenu du résumé (D7).
- Un contour d'erreur sur `lc-card` ou sur d'autres conteneurs : à voir dans la spec « erreur de formulaire ».
- Tout vocabulaire de métier : titres de colonnes, titres de lignes et libellés viennent de l'application.

## 4. Utilisateurs et cas d'usage
**Utilisateur principal** : la personne qui saisit plusieurs lignes dans une application consommatrice, sur ordinateur ou sur téléphone. **Non confirmé par l'utilisateur du projet** pour ce kit générique : c'est l'application qui connaît son public.

| Acteur | Cas d'usage | Résultat attendu |
|---|---|---|
| Personne qui saisit, grand écran | Remplir plusieurs lignes à la suite | Colonnes alignées sous leurs titres, toutes les lignes visibles, rien à déplier |
| Personne qui saisit, téléphone | Remplir une ligne à la fois | Une carte par ligne, qu'elle replie et déplie ; les champs se rangent seuls selon la place |
| Personne qui saisit | Corriger après une validation refusée | La carte fautive a un contour rouge épais ; la raison est écrite sous le champ |
| Développeur d'application | Monter l'écran | Il écrit ses lignes avec `lc-disclosure`, ses champs avec `lc-form-field`, et donne les colonnes et le seuil au groupe |

## 5. Solution proposée
### 5.1 Vue d'ensemble de l'architecture
- Point d'entrée `layout`, où vivent déjà `lc-disclosure` et `lcDisclosureGroup` (`packages/angular/layout/src/public-api.ts`). Aucun import nouveau entre points d'entrée.
- `lcDisclosureGroup` reçoit une entrée, `columnsFrom`. Quand elle est donnée, le groupe mesure sa propre largeur (`ResizeObserver`, précédents dans `layout` : `card-stack`, `app-shell`) et se met dans l'une de deux présentations :
  - **empilée** (largeur inférieure au seuil) : classe `lc-disclosure-group--stacked` ; chaque `lc-disclosure` est une carte repliable.
  - **en colonnes** (largeur égale ou supérieure) : classe `lc-disclosure-group--columns` ; chaque `lc-disclosure` est une rangée de grille, sans repli.
- Chaque `lc-disclosure` lit la présentation de son groupe (il l'injecte déjà, `disclosure.component.ts` ligne 96). En colonnes : sa région est ouverte et non inerte quel que soit `expanded`, son en-tête est retiré de l'affichage, son contenu `lazy` est rendu. `expanded` n'est ni lu ni écrit.
- Les colonnes s'alignent par une grille portée par le groupe et héritée par chaque ligne (`subgrid`, Baseline depuis 2023-09-15 : `.claude/skills/modern-web-guidance/guides/css/css-layout.md` ligne 90). Le contour d'erreur vient de `:has([aria-invalid='true'])` (Baseline depuis 2023-12-19 : `guides/css/child-state-based-styling.md` ligne 69 ; précédent dans le kit : `packages/angular/forms/src/choice-card/choice-card.component.css` ligne 61).
- **Essai de faisabilité** (session, 2026-12-03, page d'essai hors dépôt reprenant le DOM de `lc-disclosure` et `collapse.css` tel quel, Chromium seulement) : en large, les bords gauches des cinq champs et des cinq titres de colonnes sont identiques sur les trois lignes, l'action est en dernière colonne, une ligne repliée auparavant est visible et non inerte ; en étroit, l'ouverture est progressive (130 px à 120 ms, 195 px à la fin), le contour suit le champ en erreur, aucun débordement horizontal à 390 px. Non essayé : WebKit, Firefox, lecteur d'écran.

### 5.2 Modèle de données
N/A : aucune donnée. L'état est celui qui existe (`expanded` par ligne, à l'application).

### 5.3 API / interfaces
**Ajouts au contrat public**

| Élément | Forme | Rôle |
|---|---|---|
| `lcDisclosureGroup` : `columnsFrom` | `input<number \| null>(null)` | Largeur du groupe, en pixels CSS, à partir de laquelle les lignes passent en colonnes. `null` (défaut) : rien ne change, aucune mesure. |
| `[lcDisclosureGroupHeader]` | directive d'attribut, sans entrée | Posée par l'application sur un élément enfant direct du groupe, dont chaque enfant est un titre de colonne. Affichée seulement en colonnes ; porte `aria-hidden="true"`. |
| `--lc-disclosure-group-columns` | variable CSS, posée par l'application sur le groupe | Pistes de la grille pour les champs (valeur de `grid-template-columns`). Le kit ajoute une dernière piste pour les actions. |
| `--lc-disclosure-group-field-basis` | variable CSS, posée par l'application sur un champ (défaut : 10rem) | Largeur de départ du champ en présentation empilée ; le champ s'étire pour remplir sa rangée. |
| Classes d'hôte du groupe | `lc-disclosure-group--stacked`, `lc-disclosure-group--columns` | Présentation en cours. Publiques : l'application peut s'y accrocher. |

- Une seule entrée nouvelle : pas d'objet de réglages (ADR 0010).
- **Inchangé** : `lc-disclosure` (sélecteur, `expanded`, `headingLevel`, `disabled`, `lazy`, `bordered`, `toggle()`, `focusSummary()`), `lcDisclosureSummary`, `lcDisclosureActions`, `lcDisclosureContent`, `exclusive`, les jetons `disclosure.*`.
- **Entrées sans objet** (ADR 0013, règle 2) : dans un groupe qui a `columnsFrom`, `bordered` sur une ligne n'a pas d'effet (la carte a sa propre surface) ; un avertissement en développement le dit (`isDevMode()`), jamais une exception.
- **Exemple d'usage** (noms d'exemple) :
```html
<div lcDisclosureGroup [columnsFrom]="800" style="--lc-disclosure-group-columns: 6rem 10rem minmax(0, 1fr) 8rem">
  <div lcDisclosureGroupHeader><span>N°</span><span>Type</span><span>Désignation</span><span>Quantité</span></div>
  @for (row of rows(); track row.id) {
    <lc-disclosure [(expanded)]="row.expanded">
      <span lcDisclosureSummary>Ligne {{ $index + 1 }}</span>
      <button lcDisclosureActions lcButton …>Retirer</button>
      <lc-form-field label="N°"><input lcInput [formField]="…" /></lc-form-field>
      …
    </lc-disclosure>
  }
</div>
```

### 5.4 Interface utilisateur
Direction choisie par l'utilisateur : **T4c** (`T4c-chevron-a-gauche-equilibre.html`, images `T4c-*.png`, brief lignes 105 à 112). **À relire par `ui-ux-designer`** (instance qui n'a pas dessiné T4c) : écarts entre le dessin et l'apparence actuelle de `lc-disclosure`.

**Présentation empilée (cartes)**
- Chaque ligne est une carte : fond, rayon et relief de `lc-card` en élévation 1 (`packages/angular/layout/src/card/card.component.css` lignes 1 à 15), marge intérieure `space-4`, cartes séparées par `space-2`. Aucune valeur en dur.
- En-tête : le bouton de repli de `lc-disclosure` (chevron à gauche, puis le contenu que l'application projette : titre, et résumé si elle en met un), puis les actions à droite. Chevron et actions centrés en hauteur sur le bloc du bouton.
- Alignement demandé par l'utilisateur : le tracé du chevron est sur la même verticale que le bord gauche des champs ; l'espace entre le bord de la carte et le chevron est égal à l'espace entre le chevron et le titre.
- Champs : rangés seuls (`flex-wrap`), chacun avec sa largeur de départ, étirés pour remplir leur rangée, séparés par `space-3`. Libellé du champ visible au-dessus du contrôle.
- Repli : animation existante de `collapse.css` (ouverture 300 ms, repli 100 ms, jetons `disclosure.*`), coupée sous mouvement réduit (lignes 40 à 49).
- Carte en erreur : contour intérieur d'épaisseur `border-width-thick` et de couleur `color-error`, que la carte soit ouverte ou repliée. Pas de pastille, pas de texte ajouté par le kit.

**Présentation en colonnes**
- Une rangée de titres de colonnes (texte atténué, taille `font-size-sm`), puis une rangée par ligne. Champs alignés sous leurs titres ; actions dans la dernière colonne.
- Pas de bouton de repli, pas de surface de carte, pas de contour de ligne (D4).
- Le libellé de chaque champ est masqué à l'œil et reste son nom accessible.
- La raison d'une erreur s'écrit sous le champ ; la rangée grandit, les colonnes restent alignées.

**États** : chargement et vide, N/A (le groupe n'a pas de données ; l'application rend ses lignes). Désactivé : `disabled` existant de `lc-disclosure`, sans changement. Thème sombre et contrastes forcés : section 7.

### 5.5 Comportement
- **Mesure** : la présentation est décidée par la largeur de l'élément qui porte `lcDisclosureGroup`. Première mesure avant le premier affichage visible ; ensuite à chaque changement de largeur. Sans `ResizeObserver` (rendu côté serveur, tests sans navigateur) : présentation empilée.
- **Passage d'une présentation à l'autre** : instantané, sans animation. `expanded` de chaque ligne est conservé et aucun `expandedChange` n'est émis. Le focus reste sur l'élément qui l'avait s'il est encore affiché ; si c'était le bouton de repli d'une ligne qui passe en colonnes, il va sur le premier élément focalisable de cette ligne.
- **`exclusive`** : sans effet visible en colonnes ; l'état reprend tel quel au retour en empilé.
- **Ordre de tabulation** : empilé, bouton de repli, actions, puis champs (rien si la carte est repliée) ; en colonnes, actions, puis champs (D6).

## 6. Cas limites et gestion des erreurs
- **Largeur exactement au seuil** : colonnes.
- **Groupe masqué (`display: none`) ou de largeur nulle** : présentation empilée, corrigée à la première mesure non nulle.
- **Ligne sans action** : la dernière piste est vide ; l'alignement tient.
- **Nombre de champs différent du nombre de pistes** : les champs en trop passent à la rangée suivante de la ligne ; avertissement en développement si le nombre de titres diffère du nombre de pistes. **À confirmer par `architect`** : le kit peut-il le savoir sans coût.
- **Pas de `[lcDisclosureGroupHeader]`** : colonnes sans titres ; les champs gardent leur nom accessible.
- **Contrôle posé hors de `lc-form-field`** : il est rouge dès qu'il est invalide, sans attendre d'être touché (`packages/angular/forms/src/shared/native-control.ts` ligne 20) ; une ligne vide tout juste ajoutée aurait donc un contour d'erreur aussitôt. D'où D5. Le kit ne peut pas l'empêcher ; la documentation et les stories le disent.
- **Contrôles qui ne posent pas `aria-invalid`** : `lc-file-upload` (classe d'hôte seulement, `file-upload.component.ts` ligne 167) ne déclenche pas le contour de la carte. Les autres contrôles vérifiés le posent (`lcInput`, `lcSelect`, `lcCheckbox`, combobox, numérique, mot de passe, date, curseur). Les contrôles non vérifiés sont listés en section 12.
- **`lazy`** : en colonnes, le contenu est rendu même si la ligne n'a jamais été ouverte.
- **Texte très long, 200 % de zoom du texte** : les champs rétrécissent jusqu'à leur largeur minimale (`min-inline-size: 0`), aucun débordement horizontal de la page.

## 7. Sécurité, performance, observabilité
- **Sécurité et données** : N/A, aucune donnée, aucun appel réseau, pas de `innerHTML`.
- **Performance** : un `ResizeObserver` par groupe qui a `columnsFrom`, aucun sinon ; pas de mesure par ligne. Pensé pour quelques dizaines de lignes.
- **Accessibilité** : empilé, c'est l'existant (`aria-expanded`, `aria-controls`, région nommée par le bouton, inerte repliée). En colonnes, chaque ligne reste un groupe nommé par son titre, les titres de colonnes sont cachés aux lecteurs d'écran, chaque champ a son libellé. Le contour d'erreur n'est jamais le seul signal : la raison est écrite sous le champ et le champ porte `aria-invalid` ; le contour est plus épais, pas seulement d'une autre couleur. Contrastes forcés : le contour d'erreur reste visible (pas seulement une ombre). Cibles tactiles : 44 px, déjà tenues par le bouton de repli (`disclosure.component.css` ligne 29).
- **Limite connue** : une carte repliée qui contient une erreur ne le dit pas à un lecteur d'écran, sauf si l'application l'écrit dans son résumé (section 12).

## 8. Alternatives envisagées
| Option | Avantages | Inconvénients | Retenue ? |
|---|---|---|---|
| Mode cartes dans `lc-table` | Un seul composant « tableau » | Repli non animable sur des cellules sœurs ; rôles de tableau perdus quand `display` change ; tri, groupes, sélection, `lcFlip`, `lcReveal` à redéfinir en cartes ; risque sur un composant déjà utilisé | Non |
| CSS seul sur le DOM de `lc-table` | Aucun contrat | Mêmes limites, et l'application dépend de classes internes | Non |
| Deux arbres choisis par l'application (cartes ou tableau) | Rien dans le kit | Champs créés deux fois ou focus perdu à la bascule ; code répété dans chaque application | Non |
| Composant nouveau de lignes de saisie | Contrat taillé pour la saisie | Recopie ce que `lc-disclosure` fait déjà ; un composant de plus pour un seul consommateur | Non |
| `lc-disclosure` et son groupe, plus une présentation en colonnes | Pas de composant nouveau ; repli animé existant ; un seul arbre | Entrées de `lc-disclosure` sans objet en colonnes (ADR 0013) ; pas de rôles de tableau ; ordre de tabulation en colonnes | **Oui** |
| Seuil par requête de conteneur CSS | Pas de JavaScript | Ne peut pas lever `inert` ; une requête de conteneur ne lit pas de variable, le seuil ne serait pas réglable | Non |
| Entrée publique `collapsible` sur `lc-disclosure` (proposée par `architect`, comme `lc-card`) | Utilisable hors groupe | Une entrée publique de plus, sans demande ; la ligne peut lire la présentation de son groupe | Non, **à confirmer par `architect`** |
| Rôles `table`, `row`, `cell` en colonnes | Navigation par colonne au lecteur d'écran | La région `role="group"` s'intercale entre ligne et cellules ; rôles à poser par l'application sur chaque champ ; non vérifiable ici | Non (D2) |
| État Signal Forms de la ligne pour le contour | Pas de CSS `:has()` | `touched` et `status` d'un parent agrègent les enfants (Angular 22.2.5, `_validation_errors-chunk.mjs` lignes 1660 à 1662 et 756 à 768) : carte rouge dès qu'un champ est quitté et qu'un autre, intact, est invalide | Non |

## 9. Plan de test
À préciser par `qa-engineer` (relecture de ce brouillon).
- **Unitaires** (`senior-developer`, Vitest, `disclosure.component.spec.ts`) : lecture de la présentation du groupe par la ligne, `lazy` en colonnes, avertissements de développement, absence d'observateur sans `columnsFrom`.
- **Acceptation** (`qa-engineer`) : story-harnais `disclosure-columns.acceptance.qa.stories.ts` (lignes avec `lc-form-field` et Signal Forms, une ligne en erreur, une ligne vide ajoutée) ; essais en navigateur `tools/qa/disclosure-columns-browser.mjs` inscrits dans `tools/qa/run.mjs` (Chromium) : positions mesurées, tabulation, redimensionnement du conteneur, animation, contour, axe, thèmes clair et sombre, mouvement réduit, contrastes forcés.
- **Statique** : pas de couleur, taille ni durée en dur dans les feuilles touchées ; `tools/qa/entrypoint-imports.test.mjs` inchangé et vert.
- **Non-régression** : tests existants de `lc-disclosure` sans modification ; stories existantes ; application consommatrice connue de `lc-disclosure`, vérifiée sur un clone neuf avant toute fusion.

## 10. Critères d'acceptation
Cochés à la livraison, avec le test qui les prouve.
- [ ] **CA-1** (O4) : sans `columnsFrom`, le groupe ne crée aucun `ResizeObserver`, ne pose aucune des deux classes de présentation, et les tests existants de `lc-disclosure` passent sans être modifiés.
- [ ] **CA-2** (O1) : avec `columnsFrom` à 800 et un groupe large de 799 px, l'hôte porte `lc-disclosure-group--stacked` ; à 800 px, `lc-disclosure-group--columns`.
- [ ] **CA-3** (O1) : la présentation suit la largeur du groupe et non celle de la fenêtre : un groupe dans un conteneur de 600 px, fenêtre de 1 280 px, est empilé.
- [ ] **CA-4** (O1) : en colonnes, pour chaque ligne, le bord gauche du champ de rang k est égal, à 1 px près, à celui du titre de colonne de rang k ; les actions de toutes les lignes ont le même bord gauche, dans la dernière piste.
- [ ] **CA-5** (O1, O2) : en colonnes, une ligne dont `expanded` est faux a une région de hauteur non nulle, sans attribut `inert`, et ses champs sont atteints par Tab ; le bouton de repli n'est ni visible ni atteint par Tab.
- [ ] **CA-6** (O2) : passer d'empilé à colonnes puis revenir n'émet aucun `expandedChange` ; une ligne repliée avant est repliée et inerte après.
- [ ] **CA-7** (O1) : en empilé, ouvrir une carte fait croître la hauteur de sa région progressivement (une mesure intermédiaire strictement entre 0 et la hauteur finale) ; sous mouvement réduit, la hauteur finale est atteinte sans transition.
- [ ] **CA-8** (O1) : en empilé, à 390 px, chaque champ occupe au moins sa largeur de départ ou toute la rangée, et la page n'a aucun débordement horizontal, y compris avec une valeur de 200 caractères.
- [ ] **CA-9** (O3) : en empilé, une carte qui contient un élément `[aria-invalid="true"]` a un contour de l'épaisseur du jeton `border-width-thick` et de la couleur du jeton `color-error`, ouverte comme repliée ; le contour disparaît quand l'attribut disparaît ; aucune entrée de l'application n'intervient.
- [ ] **CA-10** (O3, D4) : en colonnes, la ligne qui contient un champ en erreur n'a pas de contour ; le champ a le sien.
- [ ] **CA-11** (O3, D5) : une ligne ajoutée dont un champ requis est vide et jamais touché, posé dans `lc-form-field`, ne porte ni `aria-invalid` ni contour ; après une validation refusée du formulaire, elle porte les deux.
- [ ] **CA-12** (O5) : en empilé, le libellé de chaque `lc-form-field` est visible ; en colonnes, il occupe au plus 1 px sur 1 px et le nom accessible du contrôle est toujours ce libellé.
- [ ] **CA-13** (O5) : en colonnes, la raison d'une erreur est affichée sous le champ, reliée par `aria-describedby`, et CA-4 reste vrai pour toutes les lignes.
- [ ] **CA-14** (O5) : ordre de tabulation en empilé : bouton de repli, actions, champs de la carte ouverte ; les champs d'une carte repliée ne sont pas atteints.
- [ ] **CA-15** (O5, D6) : ordre de tabulation en colonnes : actions de la ligne, puis ses champs dans l'ordre des colonnes ; chaque action a un nom accessible qui désigne sa ligne (donné par l'application dans la story).
- [ ] **CA-16** (O5) : en colonnes, l'élément `[lcDisclosureGroupHeader]` est visible et porte `aria-hidden="true"` ; en empilé, il n'est pas affiché.
- [ ] **CA-17** (O1) : avec `exclusive` en empilé, ouvrir une carte referme les autres (existant) ; une ligne `lazy` jamais ouverte a son contenu rendu en colonnes.
- [ ] **CA-18** (O4) : `bordered` sur une ligne d'un groupe qui a `columnsFrom` écrit un avertissement en développement et n'ajoute aucun filet ; aucun avertissement hors développement.
- [ ] **CA-19** (O5) : aucune violation axe dans les deux présentations, thèmes clair et sombre ; en contrastes forcés, le contour d'erreur de CA-9 a une épaisseur calculée non nulle.
- [ ] **CA-20** : aucune couleur, taille ni durée en dur dans les feuilles de style touchées ; aucun import nouveau entre points d'entrée ; `npm run catalogue:check` vert.

## 11. Découpage en tâches
Une tâche = un appel, une branche, puis vérification.
- [ ] **T0** : `qa-engineer` écrit le story-harnais et les tests d'acceptation de CA-1 à CA-20 (M).
- [ ] **T1** : `senior-developer`, `columnsFrom`, mesure, classes, lecture par la ligne, `lazy`, focus au passage (M, CA-1 à CA-3, CA-5, CA-6, CA-17, CA-18).
- [ ] **T2** : `senior-developer`, styles des deux présentations, directive d'en-tête, contour d'erreur, libellé masqué en colonnes (M, CA-4, CA-7 à CA-16, CA-19, CA-20).
- [ ] **T3** : `senior-developer`, stories de démonstration, catalogue (`npm run catalogue:build`), motif de saisie dans `DESIGN.md` (S).
- [ ] **T4** : vérification de l'application consommatrice de `lc-disclosure` sur un clone neuf ; demande de fusion, sans fusion sans accord de l'utilisateur.

## 12. Risques et questions ouvertes
- **ADR 0013, à trancher par `architect`** : en colonnes, `expanded`, `headingLevel`, `disabled`, `lazy` et `bordered` n'ont plus d'objet sur la ligne. Position de cette spec : ce n'est pas un second composant, car la même instance change de présentation au redimensionnement ; seul `bordered` reçoit un avertissement, les autres gardent leur sens au retour en empilé.
- **Ordre de tabulation en colonnes (D6)** : la corbeille est avant les champs alors qu'elle est à droite à l'écran. Écart assumé au critère 2.4.3 des WCAG ; le corriger demanderait de changer l'ordre des éléments, donc l'ordre en cartes que l'utilisateur a validé.
- **Carte repliée en erreur et lecteur d'écran** : le kit ne dit rien ; l'application peut écrire « à corriger » dans son résumé, mais l'état Signal Forms de la ligne n'est pas fiable pour cela (section 8, dernière ligne). À reprendre dans la spec « erreur de formulaire ».
- **Premier affichage** : risque d'un instant en présentation empilée avant la première mesure sur un conteneur large. À mesurer en navigateur (précédent : `tools/qa/card-stack-first-render-browser.mjs`).
- **Seuil en pixels** : il ne suit pas la taille du texte choisie par la personne (le dessin l'exprimait en rem).
- **Non prouvé à prévoir** : WebKit et Firefox pour la grille héritée combinée à `collapse.css` ; lecteur d'écran réel (région nommée par un bouton masqué, absence de navigation par colonne) ; vrai tactile.
- **Contrôles dont `aria-invalid` n'est pas vérifié** : interrupteur, contrôle segmenté, sélecteur d'icône, champs géographiques, plage de dates, éditeur de liste dans une ligne.
- **Règle D5 non contrôlée par le kit** : une application qui pose un contrôle nu verra des cartes rouges trop tôt.
- **Dépendance** : l'ouverture des cartes en erreur à la validation reste à l'application tant que la spec « erreur de formulaire » n'a pas défini son déclencheur ; à faire vérifier par `cadreur` contre le mot « nativement » de l'utilisateur.
- **Questions pour l'utilisateur, une à la fois, en mots simples** :
  1. D1 et D2 : les cartes réutilisent la « ligne dépliable » du kit au lieu d'entrer dans le tableau ; en échange, sur grand écran, un lecteur d'écran lit une suite de lignes et non un tableau. D'accord ?
  2. D6 : sur grand écran, au clavier, la corbeille est atteinte avant les champs de sa ligne. Acceptable ?
  3. D3 : passage en colonnes à partir de 800 px de large pour le groupe, comme sur le dessin ?
  4. D4 : pas de contour rouge autour de la ligne sur grand écran, seulement sur le champ ?
  5. D7 : le bouton « Tout replier / Tout déplier » du dessin, on le garde (il serait écrit par l'application) ?
  6. D8 : le total doit-il rester visible pendant la saisie d'une longue liste ?

## 13. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|
| 2026-12-03 | `architect` | avant rédaction | avis rendu | Cartes hors de `lc-table` si le repli est animé ; réutiliser `lc-disclosure` ; contour par `:has([aria-invalid])` ; ouverture à la validation par l'application ; pas de pied. Écarté ici, à lui faire confirmer : l'entrée publique `collapsible` et le nom `tableFrom` (devenu `columnsFrom`, puisqu'il n'y a pas de rôles de tableau). |
| | `cadreur` | conception | à faire | |
| | `architect` | conception | à faire | |
| | `qa-engineer` | plan de test | à faire | |
| | `ui-ux-designer` | section 5.4 | à faire | |
