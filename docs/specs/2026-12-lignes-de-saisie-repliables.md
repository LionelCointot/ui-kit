# Spec : lignes de saisie, cartes repliables sur conteneur étroit, colonnes sur conteneur large (`lcDisclosureGroup`)

- **Statut** : brouillon v2 (2026-12-03), **non validé par l'utilisateur, aucun code**. v1 relue par `architect`, `qa-engineer`, `cadreur` et `ui-ux-designer` (section 13) ; leurs corrections sont portées ici, la v2 n'est pas encore relue.
- **Auteur** : session principale
- **Date** : 2026-12-03
- **ADR liés** : 0001 (jetons), 0009 (cible navigateurs), 0010 (options groupées), 0011 (mouvement), 0013 (fusion de composants par mode). Aucun ADR nouveau.
- **Dessins** : branche `docs/dessins-saisie-en-tableau`, `docs/design/explorations/2026-12-saisie-en-tableau/` : `T4c-chevron-a-gauche-equilibre.html`, `commun.css`, `T4c-*.png`, `T-large-1280.png`, `brief.md` (lignes 80 à 112).
- **Fiche de cadrage du lot** : même branche, `docs/specs/2026-12-lot-saisie-en-tableau-cadrage.md` (sujet 1).

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** (2026-12-03) :
  - Sur les dessins : « ça sera un mélange entre T2 et T3. Globalement, c'est reprendre T2, mais pouvoir replier, déplier, avec généralement une propriété open qui peut être pilotée, et comme ça, on pourra par défaut tout déplier et les personnes pourront replier si jamais sur téléphone pour avoir un seul formulaire à la fois. »
  - Sur le rangement des champs : « ça doit être des flexbox, je suppose, wrapper. Est-ce qu'ils peuvent faire ça automatiquement en fonction de la place disponible »
  - Sur le chevron : « le chevron devrait être un peu plus centré parce que la distance entre le chevron et le texte et le chevron avec la bordure de la carte n'est pas équidistante. » ; « Ben la t4c mais il faudrait aussi que le chevron soit aligné » ; « Mais pourquoi en version repliée c'est pas bien mis ? »
  - Sur l'erreur : « Je ne mettrai pas de pastille, car le contour rouge suffit et l'erreur du formulaire avec la raison sur la case en question est suffisante »
  - Sur le rôle du kit : « pour moi c'est les composants de ui [kit] qui devraient gérer ça nativement lorsque c'est pertinent […] la carte ne met pas de texte mais un champ oui »
  - Sur la validation : « Lorsqu'on valide uniquement, pas lorsqu'on quitte un champ » (la secousse) ; « Oui on scroll à la première erreur et on déplie ».
- **Besoin en trois phrases** : une application saisit plusieurs lignes de même forme (quelques champs par ligne, une action de retrait). Sur un conteneur large, les lignes se lisent en colonnes alignées ; sur un conteneur étroit, chaque ligne devient une carte que l'on replie et déplie, pour n'avoir qu'un formulaire sous les yeux. Une carte qui contient un champ en erreur se signale seule, par son contour.
- **D'où vient le besoin (consommateur identifié)** : une application consommatrice du kit a un écran de saisie en tableau qu'elle rend aujourd'hui sans le kit (fiche de cadrage du lot, section 0).
- **Décisions de l'utilisateur** : direction T4c (chevron à gauche du titre, aligné, corbeille à droite) ; état ouvert piloté par l'application ; tout déplié par défaut ; pouvoir n'avoir qu'un formulaire ouvert à la fois sur téléphone ; pas de pastille d'erreur, un contour rouge sur la carte et la raison sous le champ ; à la validation, les cartes en erreur se déplient, la page défile jusqu'à la première erreur et le champ fautif se secoue ; la secousse ne se joue qu'à la validation ; le kit gère l'erreur lui-même quand c'est pertinent.
- **Décisions de la session, à confirmer par l'utilisateur** (aucune n'a été demandée telle quelle) :
  - **D1. Changement de périmètre : les cartes ne vivent pas dans `lc-table`.** Le lot s'appelle « saisie en tableau » et la fiche disait « `lc-table` suffit » : cette phrase est retirée pour ce sujet. On réutilise la ligne dépliable du kit, `lc-disclosure`, et son groupe `lcDisclosureGroup`, sans composant nouveau (le seul composant nouveau du lot reste `lc-file-slot`). Raison : dans `lc-table` le repli ne peut pas être animé (les champs sont des cellules sœurs, et `collapse.css` demande une enveloppe unique, lignes 6 à 26), alors que tous les replis du kit le sont (`card.component.ts` lignes 15 à 23, `disclosure.component.ts` lignes 70 à 73, lignes de groupe de `lc-table` : `table-shared.ts` lignes 68 à 72). Conséquence : le kit porte une seconde présentation « en colonnes », sans tri ni sélection.
  - **D2. Sur conteneur large, ce n'est pas un vrai tableau pour un lecteur d'écran** : c'est une suite de lignes nommées, chaque champ gardant son propre libellé. Les titres de colonnes sont un repère visuel.
  - **D3. Le passage en colonnes dépend de la largeur du groupe, pas de celle de la fenêtre.** L'application donne le seuil, en pixels (800 sur le dessin : 50rem, `T4c-chevron-a-gauche-equilibre.html` lignes 19 et 26). Tranché par la session : ce n'est pas une question pour l'utilisateur.
  - **D4. Le contour d'erreur ne se pose que sur la carte.** En colonnes, la ligne n'a pas de contour d'erreur : ses champs sont tous visibles et portent le leur. Tranché par la session.
  - **D5. Chaque contrôle d'une ligne est posé dans un `lc-form-field`**, dans les deux présentations. Règle d'usage, écrite dans la documentation et montrée par les stories.
  - **D6. En colonnes, la corbeille est atteinte au clavier avant les champs de sa ligne**, alors qu'elle est à droite à l'écran (section 12).
  - **D7. Restent à l'application**, parce qu'elle pilote l'état ouvert : poser `expanded` à vrai pour « tout déplié par défaut » (le défaut de `lc-disclosure` est replié, `disclosure.component.ts` ligne 102), le bouton « Tout replier / Tout déplier » (proposition du designer, non demandée), le titre et le résumé d'une carte, le fait de masquer le résumé quand elle est ouverte, l'état d'une ligne ajoutée.
  - **D8. Pas de pied ni de total dans le kit** : sujet 4 de la fiche du lot, hors de cette spec.
  - **D9. Ouverture des cartes en erreur à la validation : par le kit, mais dans la spec « erreur de formulaire »**, qui définira une seule fois le déclencheur « validation refusée » (ouvrir, défiler, donner le focus, secouer). **Livré par cette spec seule** : une carte repliée qui contient une erreur garde son contour et reste fermée ; l'application peut l'ouvrir elle-même par `expanded`. Ordre de livraison : cette spec, puis « erreur de formulaire », les deux avant que l'application consommatrice s'en serve. À reprendre dans cette autre spec : toutes les cartes en erreur s'ouvrent ; avec « une seule ouverte à la fois », seule celle de la première erreur s'ouvre.
  - **D10. Le contour d'erreur est plus épais que le filet d'une carte** (proposition du dessin : le contour ne doit pas se distinguer par la seule couleur). « Une seule ouverte à la fois » est obtenu par `exclusive`, qui existe déjà.
  - **D11. Au survol, le bouton de repli garde le fond du composant existant** (`disclosure.component.css` lignes 44 à 48) ; le dessin soulignait le titre (`T4c-chevron-a-gauche-equilibre.html` ligne 39). Cohérence avec le reste du kit, aucun code en plus.
- **Taille** : Fonctionnalité (petite : une entrée, une directive d'en-tête, un libellé, des styles).
- **Jalon** : lot « saisie en tableau », sujet 1. **Laissé à d'autres specs** : le déclencheur « validation refusée » et la secousse commune (spec « erreur de formulaire », D9) ; `lc-file-slot` (sujet 2) ; la carte cliquable (sujet 3) ; le total visible (sujet 4) ; les cartes de `lc-data-table` par largeur de conteneur (fiche du lot, section 5).
- **Angles ouverts** :
  - [x] Architecture : entrée publique nouvelle sur une directive existante, comportement d'un composant existant modifié.
  - [x] Écran : dessin choisi par l'utilisateur (T4c).
  - [ ] Sécurité et données : fermé. Aucune donnée lue, écrite ni envoyée ; le contenu des lignes est celui de l'application.

## 1. Contexte et problème
- `lc-table` est un tableau de données : `<table>` natif, tri, groupes, sélection, 2 000 lignes au plus, un seul gabarit `lcCell`, un pied en texte (`packages/angular/data/src/table/table.component.ts` lignes 19, 25 à 140, 163 à 193). Il n'a aucun mode cartes (`table.component.css` : `container-type` ligne 9, aucune règle `@container`, seul seuil `@media (max-width: 599.98px)` ligne 117).
- Le kit a déjà la ligne dépliable : `lc-disclosure` (`packages/angular/layout/src/disclosure/disclosure.component.ts`). Elle porte presque toute la carte de T4c : bouton d'en-tête avec le chevron à gauche et un contenu projeté par `[lcDisclosureSummary]` (lignes 52 à 58), actions hors du bouton par `[lcDisclosureActions]` (ligne 68), région `role="group"` rognée par `collapse.css` et inerte quand elle est repliée (lignes 70 à 73), `expanded = model(false)` (ligne 102), et le groupe `lcDisclosureGroup` avec `exclusive`, « une seule ouverte à la fois » (lignes 19 à 44).
- Il manque : (1) la présentation en colonnes alignées sur conteneur large, où rien ne se replie ; (2) la surface de carte, les alignements de T4c et le rangement automatique des champs sur conteneur étroit ; (3) le contour d'erreur de la carte et son équivalent pour un lecteur d'écran.
- La bascule entre les deux présentations ne peut pas être du CSS seul : `inert` est posé par le gabarit (`disclosure.component.ts` ligne 71). Une ligne repliée sur étroit resterait inerte et vide en large. Le composant doit donc savoir dans quelle présentation il est.

## 2. Objectifs
- **O1** : un seul arbre d'éléments par ligne, donc des champs créés une seule fois ; carte repliable animée quand le groupe est étroit, rangée de colonnes alignées quand il est large.
- **O2** : l'état ouvert reste piloté par l'application et n'est jamais modifié par un changement de présentation.
- **O3** : une carte qui contient un champ en erreur le signale seule, sans entrée ni état passé par l'application, sans pastille : contour plus épais à l'œil, mention dans le nom du bouton de repli pour un lecteur d'écran.
- **O4** : rien ne change pour un `lc-disclosure` ou un `lcDisclosureGroup` qui n'active pas la nouvelle entrée.
- **O5** : accessible au clavier et au lecteur d'écran dans les deux présentations, dans la limite écrite en D2 et D6.
- **O6** : en cartes, l'alignement demandé par l'utilisateur sur T4c est tenu et mesuré.

## 3. Hors périmètre (non-objectifs)
- Toute modification de `lc-table`, `lc-data-table` ou `lc-tree-table`.
- Le tri, la sélection, les groupes, la pagination : ce sont des lignes de saisie, pas un tableau de données.
- Les rôles ARIA de tableau en présentation large (D2).
- Le déclencheur « validation refusée », l'ouverture des cartes en erreur, le défilement, le focus sur le premier champ en erreur, la secousse : spec « erreur de formulaire » (D9).
- Le pied, le total, le verdict (D8) ; le bouton « Tout replier / Tout déplier », l'ajout et le retrait de lignes, le contenu et la typographie du titre et du résumé (D7).
- Un contour d'erreur sur `lc-card` ou sur d'autres conteneurs : spec « erreur de formulaire ».
- Une ligne « toujours ouverte » hors d'un groupe : pas d'entrée publique `collapsible` sur `lc-disclosure`, aucun consommateur ne la demande.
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
- `lcDisclosureGroup` reçoit une entrée, `columnsFrom`. Quand elle est donnée, le groupe mesure la largeur de sa boîte de contenu (`ResizeObserver`, précédent : `packages/angular/layout/src/card-stack/card-stack.component.ts` ligne 104) et se met dans l'une de deux présentations :
  - **empilée** (largeur inférieure au seuil) : chaque `lc-disclosure` est une carte repliable ;
  - **en colonnes** (largeur égale ou supérieure) : chaque `lc-disclosure` est une rangée de grille, sans repli.
- Le groupe expose sa présentation par un signal interne (`@internal`, comme `register` et `opened`, `disclosure.component.ts` lignes 28 et 34). Chaque `lc-disclosure` le lit : il injecte déjà son groupe (ligne 96), le groupe ne dépend pas de ses membres, il n'y a pas de cycle. En colonnes : la région de la ligne est ouverte (`lc-collapse--open`) et non inerte quel que soit `expanded`, le bouton de repli est retiré de l'affichage (les actions restent), le contenu `lazy` est rendu. `expanded` n'est ni lu ni écrit.
- Hors groupe, ou dans un groupe sans `columnsFrom`, rien ne change.
- Les colonnes s'alignent par une grille portée par le groupe et héritée par chaque ligne (`subgrid`, Baseline depuis 2023-09-15 : `.claude/skills/modern-web-guidance/guides/css/css-layout.md` ligne 90). Le signal d'erreur vient de `:has([aria-invalid='true'])` (Baseline depuis 2023-12-19 : `guides/css/child-state-based-styling.md` ligne 69 ; précédent dans le kit : `packages/angular/forms/src/choice-card/choice-card.component.css` ligne 61).
- **Où vivent les styles** (convention du dépôt : une directive n'a pas de feuille, elle est stylée par la feuille globale) :
  - `packages/angular/styles/ui-angular.css` : la grille du groupe, la rangée de titres `[lcDisclosureGroupHeader]`, les règles des champs projetés (largeur de départ, alignement), le masquage du libellé de `lc-form-field` en colonnes ;
  - `disclosure.component.css` : l'hôte de la ligne (surface de carte, grille héritée, contour d'erreur, alignements de l'en-tête), derrière `:host-context(…)` (précédent : `choice-card.component.css` ligne 9).
- **ADR 0013** : il n'y a pas de fusion de composants. La même instance change de présentation au redimensionnement, ce qui interdit de la séparer en deux composants. En colonnes, `expanded`, `headingLevel`, `disabled` et `lazy` sont sans objet et reprennent leur sens au retour en empilé ; `bordered` est sans effet dans un groupe qui a `columnsFrom`. Aucun avertissement.
- **Essai de faisabilité** (session, 2026-12-03, page d'essai hors dépôt reprenant le DOM de `lc-disclosure` et `collapse.css` tel quel, Chromium seulement) : en large, les bords gauches des cinq champs et des cinq titres de colonnes sont identiques sur les trois lignes, l'action est en dernière colonne, une ligne repliée auparavant est visible et non inerte ; en étroit, l'ouverture est progressive, le contour suit le champ en erreur, aucun débordement horizontal à 390 px. **Il ne prouve pas** : le vrai composant Angular (projection, encapsulation des styles sur les enfants projetés), de vrais `lc-form-field`, la rangée de titres par directive, la bascule avec focus, le premier affichage, WebKit, Firefox, le lecteur d'écran, le thème sombre, les contrastes forcés.

### 5.2 Modèle de données
N/A : aucune donnée. L'état est celui qui existe (`expanded` par ligne, à l'application).

### 5.3 API / interfaces
**Ajouts au contrat public**

| Élément | Forme | Rôle |
|---|---|---|
| `lcDisclosureGroup` : `columnsFrom` | `input<number \| null>(null)` | Largeur de la boîte de contenu du groupe, en pixels CSS, à partir de laquelle les lignes passent en colonnes. `null` (défaut) : rien ne change, aucune mesure. Peut changer en cours de vie ; repasser à `null` arrête la mesure et retire la présentation. |
| `[lcDisclosureGroupHeader]` | directive d'attribut, sans entrée | Posée par l'application sur un enfant direct du groupe, dont chaque enfant direct est un titre de colonne. Affichée seulement en colonnes ; porte `aria-hidden="true"`. Autant de titres que de pistes. |
| `--lc-disclosure-group-columns` | variable d'interface, posée par l'application sur le groupe | Pistes de la grille pour les champs (valeur de `grid-template-columns`). Le kit ajoute une dernière piste `auto` pour les actions. |
| `--lc-disclosure-group-field-basis` | variable d'interface, posée par l'application sur un champ | Largeur de départ du champ en cartes ; le champ s'étire pour remplir sa rangée. Défaut exprimé en jetons d'espacement (équivalent de 160 px). Le dessin en utilise trois : court, moyen, long. |
| `LC_LABELS.disclosureNeedsFix` | libellé, « à corriger » (anglais fourni) | Ajouté au nom du bouton de repli d'une carte qui contient une erreur. |

- Les deux variables sont des variables d'interface, pas des jetons : elles ne sont pas déclarées dans `packages/tokens` (ADR 0001 ; précédent : `--lc-table-cell-padding-inline`, décrite dans le commentaire de `table.component.ts` ligne 21). Elles sont décrites dans le commentaire de la directive.
- Une seule entrée nouvelle : pas d'objet de réglages (ADR 0010).
- Les classes de présentation posées sur le groupe sont **internes**, non garanties à l'application.
- **Inchangé** : `lc-disclosure` (sélecteur, `expanded`, `headingLevel`, `disabled`, `lazy`, `bordered`, `toggle()`, `focusSummary()`), `lcDisclosureSummary`, `lcDisclosureActions`, `lcDisclosureContent`, `exclusive`, les jetons `disclosure.*`.
- **Contrat de structure pour les tests** (non public) : groupe en cartes `lc-disclosure-group--stacked`, en colonnes `lc-disclosure-group--columns` ; les titres de colonnes sont les enfants directs de `[lcDisclosureGroupHeader]` ; le champ de rang k d'une ligne est le k-ième enfant direct de `.lc-disclosure__region-body` ; la région est `.lc-disclosure__region` ; les actions sont dans `.lc-disclosure__actions` ; le bouton de repli est `.lc-disclosure__summary` ; le contour d'erreur est porté par l'hôte `lc-disclosure`.
- **Exemple d'usage** (noms d'exemple) :
```html
<div lcDisclosureGroup [columnsFrom]="800" style="--lc-disclosure-group-columns: 6rem minmax(0, 1fr) 8rem">
  <div lcDisclosureGroupHeader><span>Code</span><span>Libellé</span><span>Valeur</span></div>
  @for (row of rows(); track row.id) {
    <lc-disclosure [(expanded)]="row.expanded"> <!-- l'application pose `expanded` à vrai pour tout déplier -->
      <span lcDisclosureSummary>Ligne {{ $index + 1 }}</span>
      <button lcDisclosureActions lcButton … [attr.aria-label]="'Retirer la ligne ' + ($index + 1)">…</button>
      <lc-form-field label="Code"><input lcInput [formField]="…" /></lc-form-field>
      …
    </lc-disclosure>
  }
</div>
```

### 5.4 Interface utilisateur
Direction choisie par l'utilisateur : **T4c**. Relue par `ui-ux-designer` (instance qui n'a pas dessiné T4c) sur la v1 : ses mesures sont portées ici. Les distances ci-dessous sont celles du dessin ; aucune valeur n'est en dur dans le code, tout passe par les jetons.

**Présentation empilée (cartes)**
- **Surface** : chaque ligne est une carte aux jetons de `lc-card` en élévation 1, avec leurs replis (`--lc-card-radius`, `--lc-card-background`, `--lc-card-line-color`, `--lc-sys-shadow-1` : `packages/angular/layout/src/card/card.component.css` lignes 1 à 22), pour qu'un thème de carte vaille ici aussi ; en contrastes forcés, un vrai bord (même fichier, lignes 42 à 47). Cartes séparées par `space-3` (dessin : `commun.css` ligne 75).
- **Marges** (dessin : `T4c-chevron-a-gauche-equilibre.html` lignes 25 et 26) : `space-4` à gauche et à droite ; carte repliée, `space-2` au-dessus et au-dessous de l'en-tête ; carte ouverte, `space-3` entre l'en-tête et le premier champ, `space-4` sous les champs.
- **En-tête** : le bouton de repli de `lc-disclosure` (chevron à gauche, puis ce que l'application projette : titre, et résumé si elle en met un), puis les actions à droite.
- **Alignement demandé par l'utilisateur** (dessin : lignes 35 à 46 et 57). Aujourd'hui le composant ajoute `space-2` de chaque côté du bouton et du contenu (`disclosure.component.css` lignes 32 et 86), ce qui décale le chevron de 4 px par rapport aux champs et donne 28 px puis 12 px autour de lui au lieu de 16 et 16. En cartes, ces marges internes sont annulées et :
  - le tracé du chevron (le dessin, pas sa boîte : l'icône laisse un cinquième de sa taille de chaque côté) est sur la même verticale que le bord gauche des champs ;
  - l'espace entre le bord de la carte et le tracé du chevron est égal à l'espace entre le tracé du chevron et le titre ;
  - le tracé de la corbeille est sur le bord droit des champs ;
  - le chevron et les actions sont centrés en hauteur sur le bouton de repli, replié comme déplié.
- **Sens du chevron** : celui du composant et du dessin, vers le bas replié, vers le haut déplié (`disclosure.component.css` lignes 73 à 75).
- **Survol** : fond du composant sur tout le bouton (D11).
- **Champs** : rangés seuls (`flex-wrap`), chacun avec sa largeur de départ, étirés pour remplir leur rangée, séparés par `space-3`. Libellé du champ visible au-dessus du contrôle.
- **Repli** : animation existante de `collapse.css` (jetons `disclosure.*`), coupée sous mouvement réduit (lignes 40 à 49).
- **Carte en erreur** : le filet fin de la carte est **remplacé** par un contour intérieur d'épaisseur `border-width-thick` et de couleur `color-error` ; l'ombre de relief reste ; la hauteur de la carte ne change pas. Carte ouverte comme repliée. En contrastes forcés, c'est un vrai bord, plus épais que celui d'une carte sans erreur (la couleur d'erreur y est remplacée par celle du système : seule l'épaisseur distingue la carte). Pas de pastille. Le bouton de repli reçoit en plus le texte « à corriger », masqué à l'œil et lu par un lecteur d'écran : « Ligne 3, à corriger ».
- **Titre et résumé** : contenu de l'application (D7). La story de démonstration reprend le dessin : titre en `font-size-lg` et `semibold`, résumé en `font-size-sm` atténué, masqué quand la carte est ouverte.

**Présentation en colonnes** (dessin : `T-large-1280.png`, `commun.css` lignes 55 à 64)
- Le groupe est un cadre : fond `surface-raised`, bord fin, rayon ; un filet fin entre les rangées.
- Une rangée de titres de colonnes : texte de taille normale, `semibold`, sur fond `surface-sunken`.
- Une rangée par ligne : `space-3` au-dessus et au-dessous des contrôles ; champs et actions alignés en haut de la rangée ; actions dans la dernière piste.
- Pas de bouton de repli, pas de carte par ligne, pas de contour d'erreur de ligne (D4).
- Le libellé de chaque champ est masqué à l'œil et reste son nom accessible.
- La raison d'une erreur s'écrit sous le champ ; la rangée grandit, les colonnes restent alignées.

**États** : chargement et vide, N/A (le groupe n'a pas de données ; l'application rend ses lignes). Désactivé : `disabled` existant de `lc-disclosure`, sans changement.

### 5.5 Comportement
- **Mesure** : largeur de la boîte de contenu de l'élément qui porte `lcDisclosureGroup`. Première mesure avant le premier affichage visible ; ensuite à chaque changement de largeur. Sans `ResizeObserver` (rendu côté serveur, tests sans navigateur) : présentation empilée.
- **Passage d'une présentation à l'autre** : instantané, sans animation. `expanded` de chaque ligne est conservé et aucun `expandedChange` n'est émis.
- **Focus au passage** : il reste sur l'élément qui l'avait s'il est encore affiché et atteignable. Vers les colonnes, s'il était sur le bouton de repli d'une ligne, il va sur le premier élément focalisable de cette ligne. Vers les cartes, s'il était dans une ligne qui redevient repliée, il va sur le bouton de repli de cette ligne (`focusSummary()`, `disclosure.component.ts` ligne 131).
- **`exclusive`** : sans effet visible en colonnes ; l'état reprend tel quel au retour en cartes.
- **Ordre de tabulation** : en cartes, bouton de repli, actions, puis champs (rien si la carte est repliée) ; en colonnes, actions, puis champs (D6).

## 6. Cas limites et gestion des erreurs
- **Largeur exactement au seuil** : colonnes.
- **Groupe masqué (`display: none`) ou de largeur nulle** : présentation empilée, corrigée à la première mesure non nulle.
- **Ligne sans action** : la dernière piste est vide ; l'alignement tient.
- **Pas de `[lcDisclosureGroupHeader]`** : colonnes sans titres ; les champs gardent leur nom accessible.
- **Plus de champs que de pistes** : les champs en trop passent à la rangée suivante de la ligne. Le kit ne le contrôle pas (le nombre de pistes est dans une chaîne CSS de l'application).
- **Contrôle posé hors de `lc-form-field`** : il est rouge dès qu'il est invalide, sans attendre d'être touché (`packages/angular/forms/src/shared/native-control.ts` ligne 20) ; une ligne vide tout juste ajoutée aurait donc un contour d'erreur aussitôt. D'où D5. Le kit ne peut pas l'empêcher ; la documentation et les stories le disent.
- **Contrôles qui ne posent pas `aria-invalid`** : `lc-file-upload` (classe d'hôte seulement, `file-upload.component.ts` ligne 167) ne déclenche pas le signal de la carte. Les contrôles vérifiés le posent : `lcInput`, `lcSelect`, `lcCheckbox`, combobox, numérique, mot de passe, date, curseur. Les autres sont listés en section 12.
- **Ligne `lazy` jamais ouverte** : en cartes, son contenu n'est pas rendu (`disclosure.component.ts` lignes 74 à 80) ; elle ne peut donc pas montrer de contour d'erreur. Ne pas combiner `lazy` et saisie ; écrit dans la documentation. En colonnes, son contenu est rendu.
- **Texte très long, zoom du texte** : les champs rétrécissent (`min-inline-size: 0`), aucun débordement horizontal de la page.

## 7. Sécurité, performance, observabilité
- **Sécurité et données** : N/A, aucune donnée, aucun appel réseau, pas de `innerHTML`.
- **Performance** : un `ResizeObserver` par groupe qui a `columnsFrom`, aucun sinon ; pas de mesure par ligne. Pensé pour quelques dizaines de lignes.
- **Accessibilité** : en cartes, c'est l'existant (`aria-expanded`, `aria-controls`, région nommée par le bouton, inerte repliée), plus la mention « à corriger » dans le nom du bouton d'une carte en erreur. En colonnes, chaque ligne reste un groupe nommé par son titre, les titres de colonnes sont cachés aux lecteurs d'écran, chaque champ a son libellé. Le contour d'erreur n'est jamais le seul signal : raison écrite sous le champ, `aria-invalid` sur le champ, contour plus épais et pas seulement d'une autre couleur. Cibles tactiles : 44 px, déjà tenues par le bouton de repli (`disclosure.component.css` ligne 29).
- **Couplage à surveiller** : le masquage du libellé en colonnes vise la classe `lc-form-field__label` de `forms` depuis la feuille globale, sans import. Un test statique échoue si cette classe disparaît de `form-field.component.css` (ligne 8).

## 8. Alternatives envisagées
| Option | Avantages | Inconvénients | Retenue ? |
|---|---|---|---|
| Mode cartes dans `lc-table` | Un seul composant « tableau » | Repli non animable sur des cellules sœurs ; rôles de tableau perdus quand `display` change ; tri, groupes, sélection, `lcFlip`, `lcReveal` à redéfinir en cartes ; risque sur un composant déjà utilisé | Non |
| CSS seul sur le DOM de `lc-table` | Aucun contrat | Mêmes limites, et l'application dépend de classes internes | Non |
| Deux arbres choisis par l'application (cartes ou tableau) | Rien dans le kit | Champs créés deux fois ou focus perdu à la bascule ; code répété dans chaque application | Non |
| Composant nouveau de lignes de saisie | Contrat taillé pour la saisie | Recopie ce que `lc-disclosure` fait déjà ; un composant de plus pour un seul consommateur | Non |
| `lc-disclosure` et son groupe, plus une présentation en colonnes | Pas de composant nouveau ; repli animé existant ; un seul arbre | Entrées de `lc-disclosure` sans objet en colonnes ; pas de rôles de tableau ; ordre de tabulation en colonnes | **Oui** |
| Seuil par requête de conteneur CSS | Pas de JavaScript | Ne peut pas lever `inert` ; une requête de conteneur ne lit pas de variable, le seuil ne serait pas réglable | Non |
| Seuil en rem, comme le dessin | Suit la taille du texte choisie par la personne | Une lecture de la taille du texte de la page à chaque mesure, et une entrée dont l'unité surprend ; le zoom de page, lui, est déjà suivi par les pixels CSS | Non, limite écrite en section 12 |
| Entrée publique `collapsible` sur `lc-disclosure` (comme `lc-card`) | Utilisable hors groupe | Une entrée publique de plus, sans demande ; `architect` confirme que la lecture du groupe suffit | Non |
| `labelHidden` de `lc-form-field` (`form-field.component.ts` lignes 18 et 64-65) pour masquer le libellé en colonnes | Existe déjà | C'est une entrée : l'application devrait observer la largeur elle-même | Non |
| Rôles `table`, `row`, `cell` en colonnes | Navigation par colonne au lecteur d'écran | La région `role="group"` s'intercale entre ligne et cellules ; rôles à poser par l'application sur chaque champ ; non vérifiable ici | Non (D2) |
| État Signal Forms de la ligne pour le contour | Pas de CSS `:has()` | `touched` et `status` d'un parent agrègent les enfants (Angular 22.2.5, `_validation_errors-chunk.mjs` lignes 1660 à 1662 et 756 à 768) : carte rouge dès qu'un champ est quitté et qu'un autre, intact, est invalide | Non |
| Mention « à corriger » écrite par l'application dans son résumé | Rien dans le kit | L'application n'a pas d'état fiable pour cela (ligne précédente) ; l'utilisateur veut que le kit le gère | Non |

## 9. Plan de test
- **Unitaires** (`senior-developer`, Vitest, `disclosure.component.spec.ts`, fichier existant qu'il complète sans toucher aux tests présents) : signal de présentation, `lazy` en colonnes, absence d'observateur sans `columnsFrom`, `columnsFrom` remis à `null`.
- **Acceptation unitaire** (`qa-engineer`, `packages/angular/layout/src/disclosure/disclosure.acceptance.spec.ts`, précédent `card-stack.acceptance.spec.ts`) : faux `ResizeObserver`, entrée pilotée par `setInput('columnsFrom', …)` pour que T0 compile avant le code.
- **Acceptation en navigateur** (`qa-engineer`) : story-harnais `packages/angular/layout/src/stories/disclosure-columns.acceptance.qa.stories.ts` (au moins trois lignes dont une au contenu long, une en erreur, une ligne vide ajoutée, une ligne sans action, `lc-form-field` et Signal Forms) ; `tools/qa/disclosure-columns-browser.mjs`, inscrit dans `tools/qa/run.mjs`, `tools/qa/criteres.json` régénéré (Chromium). Fenêtre de 1 280 px et conteneur de 390, 799, 800 et 1 280 px.
- **Statique** : `tools/qa/disclosure-columns.static.test.mjs` (pas de couleur, taille ni durée en dur dans les lignes ajoutées ; classe `lc-form-field__label` toujours définie) ; `tools/qa/entrypoint-imports.test.mjs` vert.
- **Vérifications de livraison, hors critères** : `disclosure.component.spec.ts`, `disclosure.stories.ts` et `disclosure.acceptance.qa.stories.ts` n'ont aucune ligne supprimée par rapport à `main` ; suite `npx ng test ui-angular --watch=false` entière verte ; suite de mouvement existante verte ; `npm run catalogue:check` vert ; application consommatrice connue de `lc-disclosure` vérifiée sur un clone neuf avant toute fusion.

## 10. Critères d'acceptation
Cochés à la livraison, avec le test qui les prouve. « Carte » : ligne en présentation empilée. « Témoin » : élément de test stylé avec le jeton cité, dont on lit la valeur calculée.

*Présentation et mesure*
- [ ] **CA-1** (O4) : sans `columnsFrom`, aucun `ResizeObserver` n'est créé (espion) et le groupe ne porte aucune classe de présentation.
- [ ] **CA-2** (O1) : `columnsFrom` à 800, hôte du groupe sans bordure ni marge intérieure : boîte de contenu de 799 px, classe `lc-disclosure-group--stacked` ; 800 px, `lc-disclosure-group--columns`.
- [ ] **CA-3** (O1) : fenêtre de 1 280 px, groupe dans un conteneur de 600 px : empilé.
- [ ] **CA-4** (O1) : un groupe monté dans un conteneur de 1 280 px ne porte à aucun moment la classe `--stacked` (un `MutationObserver` posé avant le montage n'en enregistre aucune).
- [ ] **CA-5** (O1) : un groupe en `display: none` est empilé ; rendu visible à 1 280 px, il passe en colonnes.
- [ ] **CA-6** (O4) : `columnsFrom` remis à `null` : plus de classe de présentation, observateur déconnecté.

*Colonnes*
- [ ] **CA-7** (O1) : en colonnes, pour chacune des lignes du harnais (dont celle au contenu long, celle en erreur et celle sans action), le bord gauche du champ de rang k est égal, à 1 px près, à celui du titre de rang k ; les actions ont toutes le même bord gauche, dans la dernière piste.
- [ ] **CA-8** (O1, O2) : en colonnes, une ligne dont `expanded` est faux a une région de hauteur non nulle, `visibility` calculée `visible`, sans attribut `inert`.
- [ ] **CA-9** (O5) : en colonnes, le bouton de repli a un rectangle vide et n'apparaît pas dans la séquence de Tab.
- [ ] **CA-10** (O5, D6) : en colonnes, la séquence de Tab d'une ligne est : son action, puis ses champs dans l'ordre des colonnes ; l'action a un nom accessible qui désigne sa ligne (story : « Retirer la ligne N »).
- [ ] **CA-11** (O5) : en colonnes, `[lcDisclosureGroupHeader]` est visible et porte `aria-hidden="true"` ; en cartes, son `display` calculé est `none`.
- [ ] **CA-12** (O5) : en colonnes, le libellé de chaque `lc-form-field` a une boîte d'au plus 1 px sur 1 px sans être en `display: none`, et le contrôle est trouvé par son rôle et ce libellé comme nom accessible ; sans `[lcDisclosureGroupHeader]`, même résultat.
- [ ] **CA-13** (O5) : en colonnes, la raison d'un champ en erreur a son bord haut sous le bord bas du contrôle ; le contrôle la référence par `aria-describedby` ; champs et action de la rangée ont le même bord haut ; CA-7 reste vrai.
- [ ] **CA-14** (D4) : en colonnes, la ligne qui contient `[aria-invalid="true"]` a les mêmes `outline`, `border` et `box-shadow` calculés qu'une ligne sans erreur.
- [ ] **CA-15** (O1) : en colonnes, une ligne `lazy` jamais ouverte a son contenu dans le DOM.

*État et focus*
- [ ] **CA-16** (O2) : passer de cartes à colonnes puis revenir n'émet aucun `expandedChange` (espion) ; une ligne repliée avant est repliée, inerte et `aria-expanded="false"` après ; avec `exclusive`, A ouverte et B fermée le restent.
- [ ] **CA-17** (O5) : focus sur un champ d'une carte ouverte, passage en colonnes : `document.activeElement` est le même champ. Focus sur le bouton de repli d'une ligne, passage en colonnes : il est sur le premier élément focalisable de cette ligne.
- [ ] **CA-18** (O5) : en colonnes, focus sur un champ d'une ligne dont `expanded` est faux, passage en cartes : le focus est sur le bouton de repli de cette ligne.

*Cartes*
- [ ] **CA-19** (O1) : en cartes, après un clic sur le bouton de repli d'une carte fermée, `region.getAnimations()` contient une transition de `grid-template-rows` ; mise en pause à mi-durée, la hauteur de la région est strictement entre 0 et sa hauteur finale. Sous mouvement réduit, `region.getAnimations()` est vide et la hauteur finale est atteinte à l'image suivante.
- [ ] **CA-20** (O1) : conteneur de 390 px : chaque champ a une largeur au moins égale à sa largeur de départ ou occupe toute la rangée.
- [ ] **CA-21** (O1) : conteneur de 390 px, un champ texte contenant 200 caractères sans espace : la page n'a aucun débordement horizontal, en cartes ; même contrôle à 1 280 px en colonnes.
- [ ] **CA-22** (O5) : séquence de Tab en cartes : bouton de repli, action, champs de la carte ouverte ; aucun champ d'une carte repliée.
- [ ] **CA-23** (O6) : en cartes, pour chaque carte, le bord gauche du tracé du chevron (boîte de l'icône rentrée d'un cinquième de sa largeur) est égal, à 1 px près, au bord gauche des champs.
- [ ] **CA-24** (O6) : la distance entre le bord gauche de la carte et le tracé du chevron est égale, à 1 px près, à la distance entre le tracé du chevron et le début du titre.
- [ ] **CA-25** (O6) : le bord droit du tracé de l'icône d'action (story : icône de 20 px dans un bouton de 44 px) est égal, à 1 px près, au bord droit des champs.
- [ ] **CA-26** (O6) : carte repliée avec titre et résumé, puis carte ouverte : le centre vertical du chevron et celui de l'action diffèrent d'au plus 1 px du centre du bouton de repli.
- [ ] **CA-27** (O6) : carte ouverte : l'écart entre le bas de l'en-tête et le haut du premier champ est celui d'un témoin `space-3` ; l'écart entre le bas des champs et le bord intérieur de la carte, celui d'un témoin `space-4` ; les marges gauche et droite, celles d'un témoin `space-4`.
- [ ] **CA-28** (O1) : en cartes, deux lignes voisines sont séparées par l'écart d'un témoin `space-3` ; le rayon et le fond calculés de la carte sont ceux d'un `lc-card` en élévation 1 posé à côté.

*Erreur*
- [ ] **CA-29** (O3) : en cartes, une carte qui contient `[aria-invalid="true"]` a, sur l'hôte `lc-disclosure`, un contour dont l'épaisseur est celle d'un témoin `border-width-thick` et la couleur celle d'un témoin `color-error`, ouverte comme repliée ; sa hauteur est la même que sans erreur ; le contour disparaît quand l'attribut disparaît ; aucune entrée de l'application n'intervient.
- [ ] **CA-30** (O3) : en cartes, le nom accessible du bouton de repli d'une carte qui contient `[aria-invalid="true"]` se termine par le libellé `disclosureNeedsFix` ; sans erreur, il ne le contient pas ; aucun texte visible n'est ajouté (boîte d'au plus 1 px sur 1 px).
- [ ] **CA-31** (O3, D5) : dans le harnais, une ligne ajoutée dont un champ requis est vide et jamais touché, posé dans `lc-form-field`, n'a aucun `[aria-invalid="true"]` ; sa carte a les mêmes `border` et `box-shadow` calculés qu'une carte sans erreur. Après que le harnais a marqué tous les champs comme touchés, elle porte l'attribut et le contour de CA-29.
- [ ] **CA-32** (O3) : contrastes forcés actifs (vérifié par `matchMedia`) : la carte en erreur, ouverte comme repliée, a une épaisseur de bord calculée strictement supérieure à celle d'une carte sans erreur, de style différent de `none`.

*Qualité*
- [ ] **CA-33** (O5) : aucune violation axe, thèmes clair et sombre, dans cinq états : carte ouverte, carte repliée, carte en erreur (390 px), colonnes, colonnes avec un champ en erreur (1 280 px).
- [ ] **CA-34** : aucune couleur, taille ni durée en dur dans les lignes ajoutées aux feuilles de style (test statique) ; la classe `lc-form-field__label` est définie dans `form-field.component.css` (test statique).
- [ ] **CA-35** : aucun import nouveau entre points d'entrée (`entrypoint-imports.test.mjs`).

## 11. Découpage en tâches
Une tâche = un appel, une branche, puis vérification.
- [ ] **T0** : `qa-engineer` écrit le story-harnais et les tests d'acceptation de CA-1 à CA-35 (M). Faisable avant le code : le contrat de structure est en 5.3.
- [ ] **T1** : `senior-developer`, `columnsFrom`, mesure, signal de présentation lu par la ligne, `lazy`, focus au passage (M ; CA-1 à CA-6, CA-8, CA-9, CA-15 à CA-18).
- [ ] **T2** : `senior-developer`, styles des deux présentations dans `ui-angular.css` et `disclosure.component.css`, directive d'en-tête, contour d'erreur, libellé `disclosureNeedsFix`, libellé masqué en colonnes (M ; CA-7, CA-10 à CA-14, CA-19 à CA-35).
- [ ] **T3** : `senior-developer`, story de démonstration (toutes les cartes ouvertes au montage, titre et résumé du dessin, règle D5 montrée), catalogue (`npm run catalogue:build`) (S).
- [ ] **T4** : vérifications de livraison de la section 9 ; demande de fusion, sans fusion sans accord de l'utilisateur.

## 12. Risques et questions ouvertes
- **Ordre de tabulation en colonnes (D6)** : la corbeille est avant les champs alors qu'elle est à droite à l'écran. Écart assumé au critère 2.4.3 des WCAG ; le corriger demanderait de changer l'ordre des éléments, donc l'ordre en cartes que l'utilisateur a validé.
- **Bascule en boucle** : si le groupe prend la largeur de la page et que les cartes repliées sont moins hautes que les colonnes, l'apparition d'une barre de défilement peut faire repasser la largeur sous le seuil, et inversement. Non prouvé ; à essayer dans le harnais de T0 ; s'il existe, ajouter une marge autour du seuil.
- **Premier affichage** : risque d'un instant en cartes avant la première mesure sur un conteneur large (CA-4 ; précédent de mesure : `tools/qa/card-stack-first-render-browser.mjs`).
- **Seuil en pixels** : il suit le zoom de la page, pas une taille de texte réglée seule (le dessin l'exprimait en rem).
- **Sens du chevron et `DESIGN.md`** : `DESIGN.md` ligne 272 range `lc-disclosure` parmi les lignes dont le chevron va de droite vers le bas, alors que le composant va de bas en haut (`disclosure.component.css` lignes 73 à 75), comme les cartes (ligne 271) et comme le dessin. Écart existant entre le document et le code, hors de cette spec ; à corriger à part.
- **Styles sur les enfants projetés** : à confirmer au premier test que les règles de la feuille globale atteignent bien les champs projetés et l'emportent sur `form-field.component.css` (spécificité).
- **Nom accessible en colonnes** : la région d'une ligne est nommée par un bouton masqué ; non vérifié au lecteur d'écran.
- **Non prouvé à prévoir** : WebKit et Firefox pour la grille héritée combinée à `collapse.css` ; lecteur d'écran réel ; vrai tactile.
- **Contrôles dont `aria-invalid` n'est pas vérifié** : interrupteur, contrôle segmenté, sélecteur d'icône, champs géographiques, plage de dates, éditeur de liste dans une ligne.
- **Règle D5 non contrôlée par le kit** : une application qui pose un contrôle nu verra des cartes rouges trop tôt.
- **Dépendance (D9)** : tant que la spec « erreur de formulaire » n'est pas livrée, la demande « on déplie et on défile à la première erreur » n'est pas tenue par le kit.
- **Questions pour l'utilisateur, une à la fois, en mots simples, dans cet ordre** :
  1. (D1) Pour ces lignes à saisir, deux voies. Le « tableau » du kit, qui ne peut pas se replier en douceur. Ou la « ligne dépliable » du kit, qui se replie avec l'animation habituelle et s'aligne en colonnes sur grand écran. Je recommande la ligne dépliable. D'accord ?
  2. (D2) Avec la ligne dépliable, sur grand écran, une personne qui utilise un lecteur d'écran entend une suite de lignes, pas un tableau. Acceptable ?
  3. (D9) Quand on valide et qu'un champ est faux dans une carte fermée : le kit ouvre la carte, défile jusqu'à l'erreur et secoue le champ tout seul, mais cela arrive avec la spec suivante, pas avec celle-ci. D'accord pour cet ordre ?
  4. (D6) Au clavier, sur grand écran, on arrive sur le bouton « Retirer » avant les champs de sa ligne. Acceptable ?
  5. (D7) Le bouton « Tout replier / Tout déplier » du dessin : on le garde ? Il serait écrit par l'application.

## 13. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|
| 2026-12-03 | `architect` | avant rédaction | avis rendu | Cartes hors de `lc-table` puisque le repli est animé ; réutiliser `lc-disclosure` ; contour par `:has([aria-invalid])` ; pas de pied. |
| 2026-12-03 | `architect` | conception, v1 | tient avec corrections | Retenu : lieu des styles (feuille globale et feuille du composant), défaut de largeur en jetons, focus dans les deux sens, boîte de contenu, « le bouton est retiré, les actions restent », classes internes, variables d'interface hors `packages/tokens`, test statique du couplage, avertissement titres/pistes supprimé, ADR 0013 reformulé, pas de `collapsible` public confirmé. |
| 2026-12-03 | `qa-engineer` | plan de test, v1 | testable avec corrections | Retenu : contrat de structure, critères scindés et reformulés (animation par `getAnimations()`, témoins de jetons, contrastes forcés comparés, libellé masqué), critères ajoutés (focus, premier affichage, largeur nulle, `columnsFrom` à chaud, `exclusive`), fichiers de test, vérifications de livraison sorties des critères. Écarté : espion d'avertissement (avertissement supprimé). |
| 2026-12-03 | `cadreur` | conception, v1 | non conforme en l'état | Retenu : D1 annoncé comme changement de périmètre et posé en première question ; D9 séparé avec sa question et l'ordre de livraison ; « tout déplié » porté (D7, T3) ; critères d'alignement du chevron ; mention « à corriger » rétablie ; attributions corrigées (D10) ; classes internes ; avertissements et motif `DESIGN.md` retirés ; exemple aux noms neutres ; questions D3, D4, D8 retirées. Écarté : seuil en rem (section 8) ; retrait du critère de la ligne vide (gardé, CA-31 : il garde le contour contre une règle trop large). |
| 2026-12-03 | `ui-ux-designer` | section 5.4, v1 | conforme avec corrections | Retenu : alignements mesurés (CA-23 à CA-27), marges du dessin, écart entre cartes `space-3`, contour qui remplace le filet, contrastes forcés, colonnes reprises de `T-large-1280.png` (titres, cadre, filets, densité, alignement en haut), ligne `lazy`, survol du composant gardé (D11). Écarté : hauteur de carte au demi-pixel (remplacée par des écarts mesurés contre des témoins) ; typographie du titre en critère (contenu de l'application, fixé dans la story). |
| | `cadreur`, `architect`, `qa-engineer`, `ui-ux-designer` | v2 | à faire | |
