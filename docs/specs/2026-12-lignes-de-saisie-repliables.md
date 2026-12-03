# Spec : lignes de saisie, cartes repliables sur conteneur étroit, colonnes sur conteneur large (`lcDisclosureGroup`)

- **Statut** : brouillon v3 (2026-12-03), **base refusée par l'utilisateur (voir la ligne suivante), à réécrire, aucun code**. v1 et v2 relues par `architect`, `qa-engineer`, `cadreur` et `ui-ux-designer` (section 13). La v2 a reçu quatre avis sans bloquant (« tient », « testable » ou « conforme », avec corrections) ; ces corrections sont portées ici. Les quatre ajouts de la v3 ont été relus par `architect` ; la v3 n'a pas été relue en entier.
- **Décision de l'utilisateur (2026-12-03), qui remet la base de cette spec en cause.** Question posée (D1) : « on part du "panneau repliable" du kit (se replie en douceur, colonnes alignées sur grand écran, mais sans tri ni cases à cocher) plutôt que du "tableau" du kit ? » Réponse, mot pour mot : « Ben il faudrait le tableau du kit et evoluer pour que les cartes aient l'animation ». **D1 est refusée : les cartes vivent dans `lc-table`, que le kit fait évoluer pour que leur repli soit animé.** La spec est à réécrire sur cette base ; tout ce qui suit décrit la voie refusée et ne vaut plus que comme matière (dessin, alignements, contour d'erreur, mention « à corriger », critères de mesure). Autres réponses du même jour : D2 « Oui, acceptable » (sans objet si le grand écran reste un vrai tableau) ; D9 « Oui, en deux étapes » ; D6 « Oui, acceptable ». D7 (bouton « Tout replier / Tout déplier ») : pas encore posée.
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
  - Sur la secousse : « Lorsqu'on valide uniquement, pas lorsqu'on quitte un champ ».
  - Sur la carte repliée en erreur. Question posée par la session : « à la validation, que doit faire une carte repliée qui contient une erreur ? Je recommande qu'elle s'ouvre toute seule, puis que le champ en erreur se secoue (pas la carte entière). » Réponse : « Oui on scroll à la première erreur et on déplie ».
- **Besoin en trois phrases** : une application saisit plusieurs lignes de même forme (quelques champs par ligne, une action de retrait). Sur un conteneur large, les lignes se lisent en colonnes alignées ; sur un conteneur étroit, chaque ligne devient une carte que l'on replie et déplie, pour n'avoir qu'un formulaire sous les yeux. Une carte qui contient un champ en erreur se signale seule, par son contour.
- **D'où vient le besoin (consommateur identifié)** : une application consommatrice du kit a un écran de saisie en tableau qu'elle rend aujourd'hui sans le kit (fiche de cadrage du lot, section 0).
- **Décisions de l'utilisateur** : direction T4c (chevron à gauche du titre, aligné, corbeille à droite) ; état ouvert pilotable (« une propriété open qui peut être pilotée ») ; tout déplié par défaut ; pouvoir n'avoir qu'un formulaire ouvert à la fois sur téléphone ; pas de pastille d'erreur, un contour rouge sur la carte et la raison sous le champ ; à la validation, les cartes en erreur se déplient, la page défile jusqu'à la première erreur et le champ fautif se secoue (réponse « Oui » à la question citée ci-dessus) ; la secousse ne se joue qu'à la validation ; le kit gère l'erreur lui-même quand c'est pertinent.
- **Décisions de la session** (aucune n'a été demandée telle quelle). **À confirmer par l'utilisateur : D1, D2, D6, D7, D9. À lui signaler : D11, D12. Tranchées par la session : les autres.**
  - **D1. Changement de périmètre : les cartes ne vivent pas dans `lc-table`.** Le lot s'appelle « saisie en tableau » et la fiche disait « `lc-table` suffit » : cette phrase est retirée pour ce sujet. On réutilise la ligne dépliable du kit, `lc-disclosure`, et son groupe `lcDisclosureGroup`, sans composant nouveau (le seul composant nouveau du lot reste `lc-file-slot`). Raison : dans `lc-table` le repli ne peut pas être animé (les champs sont des cellules sœurs, et `collapse.css` demande une enveloppe unique, lignes 6 à 26), alors que tous les replis du kit le sont (`card.component.ts` lignes 15 à 23, `disclosure.component.ts` lignes 70 à 73, lignes de groupe de `lc-table` : `table-shared.ts` lignes 68 à 72). Conséquence : le kit porte une seconde présentation « en colonnes », sans tri ni sélection.
  - **D2. Sur conteneur large, ce n'est pas un vrai tableau pour un lecteur d'écran** : c'est une suite de lignes nommées, chaque champ gardant son propre libellé. Les titres de colonnes sont un repère visuel.
  - **D3. Le passage en colonnes dépend de la largeur du groupe, pas de celle de la fenêtre.** L'application donne le seuil, en pixels (800 sur le dessin : 50rem, `T4c-chevron-a-gauche-equilibre.html` lignes 19 et 26).
  - **D4. Le contour d'erreur et la mention « à corriger » ne valent que pour la carte.** En colonnes, la ligne n'a ni l'un ni l'autre : ses champs sont tous visibles et portent leur propre signal.
  - **D5. Chaque contrôle d'une ligne est posé dans un `lc-form-field`**, enfant direct de `lc-disclosure`, dans les deux présentations. Règle d'usage, écrite dans la documentation et montrée par les stories.
  - **D6. En colonnes, la corbeille est atteinte au clavier (touche Tab) avant les champs de sa ligne**, alors qu'elle est à droite à l'écran (section 12).
  - **D7. Restent à l'application**, parce qu'elle pilote l'état ouvert : poser `expanded` à vrai pour « tout déplié par défaut » (le défaut de `lc-disclosure` est replié, `disclosure.component.ts` ligne 102), le bouton « Tout replier / Tout déplier » (proposition du designer, non demandée), le titre et le résumé d'une carte, le fait de masquer le résumé quand elle est ouverte, l'état d'une ligne ajoutée.
  - **D8. Pas de pied ni de total dans le kit** : sujet 4 de la fiche du lot, hors de cette spec.
  - **D9. Ouverture des cartes en erreur à la validation : par le kit, mais dans la spec « erreur de formulaire »**, qui définira une seule fois le déclencheur « validation refusée » (ouvrir, défiler, donner le focus, secouer). **Livré par cette spec seule** : une carte repliée qui contient une erreur garde son contour et reste fermée ; l'application peut l'ouvrir elle-même par `expanded`. Ordre de livraison : cette spec, puis « erreur de formulaire », les deux avant que l'application consommatrice s'en serve. À reprendre dans cette autre spec : toutes les cartes en erreur s'ouvrent ; avec « une seule ouverte à la fois », seule celle de la première erreur s'ouvre.
  - **D10. Le contour d'erreur est plus épais que le filet d'une carte** (proposition du dessin : le contour ne doit pas se distinguer par la seule couleur). « Une seule ouverte à la fois » est obtenu par `exclusive`, qui existe déjà.
  - **D11. Au survol, le bouton de repli prend le fond léger du composant existant** (`disclosure.component.css` lignes 43 à 47), comme ailleurs dans le kit ; le dessin soulignait le titre (`T4c-chevron-a-gauche-equilibre.html` ligne 37). Aucune image du dessin ne montre le survol. Le fond garde sa marge autour du chevron et du titre (5.4). C'est le seul écart visible avec le dessin choisi : à signaler à l'utilisateur en présentant la spec.
  - **D12. La corbeille s'aligne par la boîte de son icône, pas par son tracé.** Le kit ne connaît pas l'icône que l'application projette ; il connaît en revanche ses propres boutons à icône seule (classe `lc-button--icon-only`, `packages/angular/src/lib/button/button.component.ts` ligne 32 ; zone tactile `--lc-button-hit-size` et taille d'icône `--lc-sys-icon-size-md`, `button.component.css` lignes 12 et 181). En cartes, une règle du kit fait dépasser un tel bouton vers la marge droite de la moitié de l'écart entre les deux : la boîte de l'icône tombe sur le bord droit des champs. Le dessin alignait le tracé : écart de moins de 2 px pour la corbeille (un douzième d'une icône de 20 px). Aucune variable publique. À signaler à l'utilisateur.
  - **D13. En colonnes, le cadre, la rangée de titres et les filets sont dessinés par le kit** : ils forment un seul objet avec la grille. La spec du dépôt de fichier (sujet 2, à reprendre) laisse son cadre à l'application : les deux seront accordées quand elle sera réécrite.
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
- **O4** : rien ne change, ni à l'écran ni dans le DOM, pour un `lc-disclosure` ou un `lcDisclosureGroup` qui n'active pas la nouvelle entrée.
- **O5** : accessible au clavier et au lecteur d'écran dans les deux présentations, dans la limite écrite en D2 et D6.
- **O6** : en cartes, l'alignement demandé par l'utilisateur sur T4c est tenu et mesuré.

## 3. Hors périmètre (non-objectifs)
- Toute modification de `lc-table`, `lc-data-table` ou `lc-tree-table`.
- Le tri, la sélection, les groupes, la pagination : ce sont des lignes de saisie, pas un tableau de données.
- Les rôles ARIA de tableau en présentation large (D2).
- Le déclencheur « validation refusée », l'ouverture des cartes en erreur, le défilement, le focus sur le premier champ en erreur, la secousse : spec « erreur de formulaire » (D9).
- Le pied, le total, le verdict (D8) ; le bouton « Tout replier / Tout déplier », l'ajout et le retrait de lignes, le contenu et la typographie du titre et du résumé, l'alignement du texte dans une colonne (D7).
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
- `lcDisclosureGroup` reçoit une entrée, `columnsFrom`. Quand elle est donnée, le groupe mesure la largeur de sa boîte de contenu et se met dans l'une de deux présentations :
  - **empilée** (largeur inférieure au seuil) : chaque `lc-disclosure` est une carte repliable ;
  - **en colonnes** (largeur égale ou supérieure) : chaque `lc-disclosure` est une rangée de grille, sans repli.
- Le groupe expose sa présentation par un signal interne (`@internal`, comme `register` et `opened`, `disclosure.component.ts` lignes 28 et 34). Chaque `lc-disclosure` le lit : il injecte déjà son groupe (ligne 96), le groupe ne dépend pas de ses membres, il n'y a pas de cycle. En colonnes : la région de la ligne est ouverte (`lc-collapse--open`) et non inerte quel que soit `expanded`, le bouton de repli et son enveloppe de titre sont retirés de l'affichage (les actions restent), le contenu `lazy` est rendu. `expanded` n'est ni lu ni écrit.
- Hors groupe, ou dans un groupe sans `columnsFrom`, rien ne change, y compris dans le DOM (O4).
- Les colonnes s'alignent par une grille portée par le groupe et héritée par chaque ligne (`subgrid`, Baseline depuis 2023-09-15 : `.claude/skills/modern-web-guidance/guides/css/css-layout.md` ligne 90). Le signal d'erreur vient de `:has([aria-invalid='true'])` (Baseline depuis 2023-12-19 : `guides/css/child-state-based-styling.md` ligne 69 ; précédent dans le kit : `packages/angular/forms/src/choice-card/choice-card.component.css` ligne 61).
- **Où vivent les styles** (convention du dépôt : une directive n'a pas de feuille, elle est stylée par la feuille globale) :
  - `packages/angular/styles/ui-angular.css` : la grille du groupe, la rangée de titres `[lcDisclosureGroupHeader]`, les règles des champs projetés (largeur de départ, alignement), le masquage du libellé de `lc-form-field` en colonnes, **et tout ce qui dépend de `:has()`** (contour d'erreur, affichage de la mention « à corriger »). Raison : la réécriture par Angular d'un `:has()` qui vise un élément projeté n'est pas vérifiée dans une feuille de composant ; dans la feuille globale, la question ne se pose pas.
  - `disclosure.component.css` : l'hôte de la ligne sans `:has()` (surface de carte, grille héritée, alignements de l'en-tête), derrière `:host-context(…)` (précédent avec une classe posée sur un ancêtre : `choice-card.component.css` ligne 9).
  - Sélecteurs imposés pour l'emporter sur les feuilles de composant : `.lc-disclosure-group--columns lc-form-field .lc-form-field__label` pour le libellé (face à `form-field.component.css` ligne 8), avec les déclarations de `lc-visually-hidden` recopiées, `position: absolute !important` compris (`packages/tokens/src/base.css` lignes 31 à 42) ; `.lc-disclosure-group--stacked lc-disclosure:has([aria-invalid='true'])` pour l'erreur.
- **ADR 0013** : il n'y a pas de fusion de composants. La même instance change de présentation au redimensionnement, ce qui interdit de la séparer en deux composants. En colonnes, `expanded`, `headingLevel`, `disabled` et `lazy` sont sans objet et reprennent leur sens au retour en empilé ; `bordered` est sans effet dans un groupe qui a `columnsFrom`. Aucun avertissement.
- **Essais de faisabilité** (session, 2026-12-03, pages d'essai hors dépôt, Chromium seulement) :
  - DOM de `lc-disclosure` et `collapse.css` repris tels quels : en large, les bords gauches des cinq champs et des cinq titres de colonnes sont identiques sur les trois lignes, l'action est en dernière colonne, une ligne repliée auparavant est visible et non inerte ; en étroit, l'ouverture est progressive, le contour suit le champ en erreur, aucun débordement horizontal à 390 px.
  - Mention « à corriger » : un texte en `display: none`, rendu « masqué à l'œil » par une règle `:has([aria-invalid='true'])`, entre dans le nom accessible du bouton (« Ligne 2 , à corriger ») et en sort quand l'attribut disparaît. En revanche, quand le bouton lui-même est retiré de l'affichage, comme en colonnes, le groupe qu'il nomme reprend tout son texte, mention comprise, erreur ou non : l'élément ne doit donc pas exister en colonnes.
  - Contour d'erreur par `outline` à décalage négatif : il suit le rayon de la carte, la hauteur ne change pas, et en contrastes forcés il reste dessiné (2 px contre un bord de 1 px pour la carte sans erreur).
  - **Ils ne prouvent pas** : le vrai composant Angular (projection, encapsulation des styles), de vrais `lc-form-field`, la rangée de titres par directive, la bascule avec focus, le premier affichage, WebKit, Firefox, le lecteur d'écran, le thème sombre, les contrastes forcés.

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
| `LC_LABELS.disclosureNeedsFix` | libellé, « à corriger » (anglais fourni) | Ajouté au nom du bouton de repli d'une carte qui contient une erreur. Aucune entrée de ce nom n'existe aujourd'hui. |

- Les deux variables sont des variables d'interface, pas des jetons : elles ne sont pas déclarées dans `packages/tokens` (ADR 0001 ; précédent : `--lc-table-cell-padding-inline`, décrite dans le commentaire de `table.component.ts` ligne 21). Elles sont décrites dans le commentaire de la directive.
- Une seule entrée nouvelle : pas d'objet de réglages (ADR 0010).
- Les classes de présentation posées sur le groupe sont **internes**, non garanties à l'application.
- **Inchangé** : `lc-disclosure` (sélecteur, `expanded`, `headingLevel`, `disabled`, `lazy`, `bordered`, `toggle()`, `focusSummary()`), `lcDisclosureSummary`, `lcDisclosureActions`, `lcDisclosureContent`, `exclusive`, les jetons `disclosure.*`.
- **Contrat de structure pour les tests** (non public) :
  - groupe en cartes : classe `lc-disclosure-group--stacked` ; en colonnes : `lc-disclosure-group--columns` (à créer) ;
  - les titres de colonnes sont les enfants directs de `[lcDisclosureGroupHeader]` ;
  - existants (`disclosure.component.ts` lignes 53 à 73) : en-tête `.lc-disclosure__header`, enveloppe de titre `.lc-disclosure__heading`, bouton de repli `.lc-disclosure__summary`, chevron `.lc-disclosure__chevron`, contenu du bouton `.lc-disclosure__summary-content`, actions `.lc-disclosure__actions`, région `.lc-disclosure__region`, corps `.lc-disclosure__region-body` ;
  - le champ de rang k d'une ligne est le k-ième enfant direct de `.lc-disclosure__region-body`, ce qui suppose que l'application pose ses champs en enfants directs de `lc-disclosure` (D5) ;
  - le libellé d'un champ est `.lc-form-field__label` ;
  - la mention « à corriger » est un élément `.lc-disclosure__needs-fix` (à créer), placé dans le bouton de repli après le contenu projeté ; il n'est présent dans le DOM que si la ligne est dans un groupe en présentation empilée (ni hors groupe, ni sans `columnsFrom`, ni en colonnes) ;
  - le contour d'erreur est porté par l'hôte `lc-disclosure`, par la propriété `outline`.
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
Direction choisie par l'utilisateur : **T4c**. Relue deux fois par `ui-ux-designer` (instance qui n'a pas dessiné T4c). Les distances ci-dessous sont celles du dessin ; aucune couleur, taille ni durée n'est en dur dans le code, tout passe par les jetons.

**Présentation empilée (cartes)**
- **Surface** : chaque ligne est une carte aux jetons de `lc-card` en élévation 1, avec leurs replis (`--lc-card-radius`, `--lc-card-background`, `--lc-card-line-color`, `--lc-sys-shadow-1` : `packages/angular/layout/src/card/card.component.css` lignes 1 à 22), pour qu'un thème de carte vaille ici aussi ; en contrastes forcés, un vrai bord (même fichier, lignes 42 à 47). Cartes séparées par `space-3` (dessin : `commun.css` ligne 75).
- **Marges** (dessin : `T4c-chevron-a-gauche-equilibre.html` lignes 28 et 29) : `space-4` à gauche et à droite ; carte repliée, `space-2` au-dessus et au-dessous de l'en-tête ; carte ouverte, `space-3` entre l'en-tête et le premier champ, `space-4` sous les champs.
- **En-tête** : le bouton de repli de `lc-disclosure` (chevron à gauche, puis ce que l'application projette : titre, et résumé si elle en met un), puis les actions à droite.
- **Alignement demandé par l'utilisateur** (dessin : lignes 35 à 40, et 59 à 60 pour la corbeille). Aujourd'hui le composant met `space-2` de chaque côté du bouton et du contenu (`disclosure.component.css` lignes 32 et 86), ce qui décale le chevron par rapport aux champs et donne des espaces inégaux autour de lui (28 px puis 12 px sur le dessin de départ, au lieu de 16 et 16). En cartes :
  - le **tracé** du chevron (le dessin de l'icône avec son trait, pas sa boîte) est sur la même verticale que le bord gauche des champs. La marge propre du tracé du chevron vaut 5/24 de la taille de l'icône (tracé `m6 9 6 6 6-6` dans une boîte de 24, trait de 2 à bouts ronds : `packages/angular/src/lib/icon/default-icons.ts` ligne 28) ; la boîte du chevron recule d'autant ;
  - l'espace entre le bord de la carte et le bord gauche du tracé est égal à l'espace entre le bord droit du tracé et le début du titre ;
  - la boîte des actions s'arrête au bord droit des champs ; un bouton à icône seule du kit, placé en dernier dans les actions, dépasse vers la marge droite de la carte pour que la boîte de son icône tombe sur ce bord (D12 ; dessin : lignes 59 à 60, qui alignait le tracé, à moins de 2 px de là) ;
  - le chevron et les actions sont centrés en hauteur sur le bouton de repli, replié comme déplié.
- **Survol et focus du bouton de repli** : le bouton garde ses marges internes (`space-2`), compensées par une marge négative égale. Le fond de survol (D11) et l'anneau de focus dépassent donc du chevron et du titre de `space-2` de chaque côté, au lieu de les coller.
- **Sens du chevron** : celui du composant et du dessin, vers le bas replié, vers le haut déplié (`disclosure.component.css` lignes 69 à 71).
- **Champs** : rangés seuls (`flex-wrap`), chacun avec sa largeur de départ, étirés pour remplir leur rangée, séparés par `space-3` (dessin : lignes 28 et 53). Libellé du champ visible au-dessus du contrôle.
- **Repli** : animation existante de `collapse.css` (jetons `disclosure.*`), coupée sous mouvement réduit (lignes 40 à 49).
- **Carte en erreur** : le filet fin de la carte disparaît et un contour intérieur le remplace, d'épaisseur `border-width-thick` et de couleur `color-error` ; l'ombre de relief reste ; la hauteur de la carte ne change pas (dessin : ligne 30). Carte ouverte comme repliée. **Propriété fixée : `outline` avec un décalage négatif égal à son épaisseur, sur l'hôte, qui porte aussi le rayon ; la même règle redéclare l'ombre sans le filet fin.** L'hôte n'a aujourd'hui aucun `outline` (`disclosure.component.css` lignes 1 à 4 ; le seul est l'anneau de focus du bouton, lignes 50 et 51). Raison : un `outline` ne change pas la mise en page et reste dessiné en contrastes forcés, où une ombre interne est supprimée ; la couleur d'erreur y est remplacée par celle du système, seule l'épaisseur distingue alors la carte. Pas de pastille.
- **Mention « à corriger »** : l'élément `.lc-disclosure__needs-fix` n'existe qu'en cartes (en colonnes, il entrerait dans le nom de chaque ligne : essai en 5.1) ; il est en `display: none` ; quand la carte contient `[aria-invalid='true']`, la feuille globale le rend masqué à l'œil et lu par un lecteur d'écran : « Ligne 3, à corriger ». La région de la carte, nommée par le bouton (`disclosure.component.ts` ligne 71), prend la même mention : accepté.
- **Titre et résumé** : contenu de l'application (D7). La story de démonstration reprend le dessin (lignes 44, 45 et 49) : titre en `font-size-lg` et `semibold`, résumé en `font-size-sm` atténué, masqué quand la carte est ouverte.

**Présentation en colonnes** (dessin : `T-large-1280.png`, `commun.css` lignes 55 à 64)
- Le groupe est un cadre : fond `surface-raised`, bord fin, rayon ; un filet fin entre les rangées (D13).
- Une rangée de titres de colonnes : texte de taille normale, `semibold`, sur fond `surface-sunken`.
- Une rangée par ligne : `space-3` au-dessus et au-dessous des contrôles ; champs et actions alignés en haut de la rangée ; actions dans la dernière piste.
- Pas de bouton de repli ni d'enveloppe de titre, pas de carte par ligne, pas de contour d'erreur ni de mention « à corriger » sur la ligne (D4).
- Le libellé de chaque champ est masqué à l'œil et reste son nom accessible.
- La raison d'une erreur s'écrit sous le champ ; la rangée grandit, les colonnes restent alignées.
- L'alignement du texte dans une colonne (par exemple un nombre à droite, `commun.css` ligne 61) est à l'application.

**États** : chargement et vide, N/A (le groupe n'a pas de données ; l'application rend ses lignes). Désactivé : `disabled` existant de `lc-disclosure`, sans changement.

### 5.5 Comportement
- **Mesure** : largeur de la boîte de contenu de l'élément qui porte `lcDisclosureGroup`.
- **Première mesure** : faite après le premier rendu et avant le premier affichage (`afterNextRender`, précédent : `packages/angular/layout/src/card-stack/card-stack.component.ts` lignes 104 et 110). **Avant elle, le groupe ne porte aucune classe de présentation** ; la classe est posée une seule fois d'après la mesure, jamais par défaut puis corrigée. Le critère CA-4 le prouve. Si le développeur ne peut pas tenir CA-4 ainsi, repli écrit : le contenu du groupe reste invisible (`visibility`) jusqu'à la première mesure, et l'écart est noté dans la spec.
- **Mesures suivantes** : `ResizeObserver` sur le groupe, à chaque changement de largeur.
- **Sans `ResizeObserver`** (tests sans navigateur) : la classe empilée est posée à la construction, sans mesure. La règle « aucune classe avant la première mesure » vaut dans un navigateur. Rendu côté serveur et hydratation : non couverts, rien dans le kit ne les prévoit pour ce composant.
- **Passage d'une présentation à l'autre** : instantané, sans animation. `expanded` de chaque ligne est conservé et aucun `expandedChange` n'est émis.
- **Focus au passage** : le groupe retient l'élément qui a le focus et sa ligne avant de changer de classe, puis le rétablit après le rendu.
  - S'il est encore affiché et atteignable, il garde le focus.
  - Vers les colonnes, s'il était sur le bouton de repli d'une ligne : le focus va sur l'action de cette ligne, ou sur son premier champ si elle n'a pas d'action.
  - Vers les cartes, s'il était dans une ligne qui redevient repliée : le focus va sur le bouton de repli de cette ligne (`focusSummary()`, `disclosure.component.ts` ligne 131).
  - Le groupe ne connaît aujourd'hui que ses membres (lignes 28 à 31) : un accès interne (`@internal`) à l'élément hôte de chaque ligne est à ajouter.
- **`exclusive`** : sans effet visible en colonnes ; l'état reprend tel quel au retour en cartes ; en cartes, il agit comme aujourd'hui.
- **Ordre de tabulation** : en cartes, bouton de repli, actions, puis champs (rien si la carte est repliée) ; en colonnes, actions, puis champs (D6).

## 6. Cas limites et gestion des erreurs
- **Largeur exactement au seuil** : colonnes.
- **Groupe masqué (`display: none`) ou de largeur nulle** : présentation empilée, corrigée à la première mesure non nulle.
- **Ligne sans action** : la dernière piste est vide ; l'alignement tient.
- **Pas de `[lcDisclosureGroupHeader]`** : colonnes sans titres ; les champs gardent leur nom accessible.
- **Plus de champs que de pistes** : les champs en trop passent à la rangée suivante de la ligne. Le kit ne le contrôle pas (le nombre de pistes est dans une chaîne CSS de l'application).
- **Champs enveloppés dans un élément intermédiaire** : l'alignement en colonnes et le rangement en cartes ne tiennent pas ; D5 demande des enfants directs.
- **Contrôle posé hors de `lc-form-field`** : il est rouge dès qu'il est invalide, sans attendre d'être touché (`packages/angular/forms/src/shared/native-control.ts` ligne 20) ; une ligne vide tout juste ajoutée aurait donc un contour d'erreur aussitôt. D'où D5. Le kit ne peut pas l'empêcher ; la documentation et les stories le disent.
- **Contrôles qui ne posent pas `aria-invalid`** : `lc-file-upload` (classe d'hôte seulement, `file-upload.component.ts` ligne 167) ne déclenche pas le signal de la carte. Les contrôles vérifiés le posent : `lcInput`, `lcSelect`, `lcCheckbox`, combobox, numérique, mot de passe, date, curseur. Les autres sont listés en section 12.
- **Ligne `lazy` jamais ouverte** : en cartes, son contenu n'est pas rendu (`disclosure.component.ts` lignes 74 à 80) ; elle ne peut donc pas montrer de contour d'erreur. Ne pas combiner `lazy` et saisie ; écrit dans la documentation. En colonnes, son contenu est rendu.
- **Ligne avec `headingLevel`** : en colonnes, l'enveloppe de titre est retirée de l'affichage avec le bouton, pour ne pas laisser un titre vide.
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
| Seuil en rem, comme le dessin | Suit la taille du texte choisie par la personne | Une lecture de la taille du texte de la page à chaque mesure (coût non mesuré), et une entrée dont l'unité surprend ; le zoom de page, lui, est déjà suivi par les pixels CSS | Non, limite écrite en section 12 |
| Entrée publique `collapsible` sur `lc-disclosure` (comme `lc-card`) | Utilisable hors groupe | Une entrée publique de plus, sans demande ; `architect` confirme que la lecture du groupe suffit | Non |
| `labelHidden` de `lc-form-field` (`form-field.component.ts` lignes 18 et 64-65) pour masquer le libellé en colonnes | Existe déjà | C'est une entrée : l'application devrait observer la largeur elle-même | Non |
| Rôles `table`, `row`, `cell` en colonnes | Navigation par colonne au lecteur d'écran | La région `role="group"` s'intercale entre ligne et cellules ; rôles à poser par l'application sur chaque champ ; non vérifiable ici | Non (D2) |
| État Signal Forms de la ligne pour le contour | Pas de CSS `:has()` | `touched` et `status` d'un parent agrègent les enfants (Angular 22.2.5, `_validation_errors-chunk.mjs` lignes 1660 à 1662 et 756 à 768) : carte rouge dès qu'un champ est quitté et qu'un autre, intact, est invalide | Non |
| Mention « à corriger » écrite par l'application dans son résumé | Rien dans le kit | L'application n'a pas d'état fiable pour cela (ligne précédente) ; l'utilisateur veut que le kit le gère | Non |
| Contour d'erreur par ombre interne, comme le dessin | Identique au filet de `lc-card` | Supprimée en contrastes forcés : il faudrait un second mécanisme, qui change la hauteur | Non (`outline`) |
| Tracé de l'icône d'action aligné par une variable publique réglée par l'application (v3 de cette spec) | Au pixel du dessin, pour toute icône | Un nom public de plus, et l'application doit régler quelque chose pour un écart de moins de 2 px ; `architect` : pas le plus petit contrat | Non (D12) |
| Marge de l'icône d'action posée par l'application sur son bouton | Aucune variable | Elle vaudrait aussi en colonnes, où elle sortirait l'icône de sa piste ; l'application ne connaît pas la présentation (classes internes) | Non (D12) |

## 9. Plan de test
- **Unitaires** (`senior-developer`, Vitest, `disclosure.component.spec.ts`, fichier existant qu'il complète sans toucher aux tests présents) : signal de présentation, `lazy` en colonnes, accès interne à l'hôte d'une ligne.
- **Acceptation unitaire** (`qa-engineer`, `packages/angular/layout/src/disclosure/disclosure.acceptance.spec.ts`, précédent `card-stack.acceptance.spec.ts`) : faux `ResizeObserver` qui compte ses constructions et ses `disconnect`, entrée pilotée par `setInput('columnsFrom', …)` pour que T0 compile avant le code. Le banc ne contient que le groupe, des lignes et des `lc-form-field` (d'autres composants du kit créent leur propre `ResizeObserver`, par exemple `segmented-control.component.ts` ligne 151).
- **Acceptation en navigateur** (`qa-engineer`) :
  - story-harnais `packages/angular/layout/src/stories/disclosure-columns.acceptance.qa.stories.ts` : au moins cinq lignes (une au contenu long, une en erreur, une ligne vide ajoutée, une sans action, une avec `headingLevel`), `lc-form-field` et Signal Forms, un `lc-card` en élévation 1 posé à côté, `exclusive` réglable, la typographie du dessin pour le titre et le résumé, des témoins de jetons ;
  - le harnais expose `window.__qa` : la liste des `expandedChange` reçus (`events`), le réglage de la largeur du conteneur, l'action « marquer tous les champs comme touchés » ;
  - `tools/qa/disclosure-columns-browser.mjs`, inscrit dans `tools/qa/run.mjs`, `tools/qa/criteres.json` régénéré (Chromium) ; fenêtre de 1 280 px et conteneur de 390, 799, 800 et 1 280 px (largeurs entières) ; un mode `axe` propre à cette suite ; contrastes forcés par `forcedColors: 'active'` (précédent : `tools/qa/message-composer-browser.mjs` ligne 40).
- **Statique** : `tools/qa/disclosure-columns.static.test.mjs` (pas de couleur, taille ni durée en dur dans les lignes ajoutées ; classe `lc-form-field__label` toujours définie) ; `tools/qa/entrypoint-imports.test.mjs` vert.
- **Vérifications de livraison, hors critères** : `disclosure.component.spec.ts`, `disclosure.stories.ts` et `disclosure.acceptance.qa.stories.ts` n'ont aucune ligne supprimée par rapport à `main` ; suite `npx ng test ui-angular --watch=false` entière verte ; suite de mouvement existante verte ; `npm run catalogue:check` vert ; story de démonstration contrôlée par `ui-ux-designer` contre le dessin (typographie du titre et du résumé comprise) ; application consommatrice connue de `lc-disclosure` vérifiée sur un clone neuf avant toute fusion.

## 10. Critères d'acceptation
Cochés à la livraison, avec le test qui les prouve. « Carte » : ligne en présentation empilée. « Témoin » : élément de test stylé avec le jeton cité, dont on lit la valeur calculée. « Tracé » d'une icône : la boîte de sa géométrie (`getBBox()` du `svg`, ramenée à la taille rendue) agrandie d'un demi-trait ; le test le calcule, il ne suppose aucune fraction. « À 1 px près » partout où une position est comparée.

*Présentation et mesure*
- [ ] **CA-1** (O4, unitaire, faux observateur) : sans `columnsFrom`, aucun `ResizeObserver` n'est construit et le groupe ne porte aucune classe de présentation.
- [ ] **CA-2** (O1) : `columnsFrom` à 800, hôte du groupe sans bordure ni marge intérieure : boîte de contenu de 799 px, classe `lc-disclosure-group--stacked` ; 800 px, `lc-disclosure-group--columns`.
- [ ] **CA-3** (O1) : fenêtre de 1 280 px, groupe dans un conteneur de 600 px : empilé.
- [ ] **CA-4** (O1) : pour un groupe monté dans un conteneur de 1 280 px, un `MutationObserver` installé sur le document avant le chargement de la story n'enregistre à aucun moment la classe `--stacked` sur le groupe ; à la première image après le montage, le groupe porte `--columns`.
- [ ] **CA-5** (O1) : un groupe en `display: none` est empilé ; rendu visible à 1 280 px, il passe en colonnes.
- [ ] **CA-6** (O4, unitaire, faux observateur) : `columnsFrom` remis à `null` : plus de classe de présentation, `disconnect` appelé.

*Colonnes*
- [ ] **CA-7** (O1) : en colonnes, pour chacune des lignes du harnais, le bord gauche du champ de rang k est égal à celui du titre de rang k ; les actions des lignes qui en ont une ont toutes le même bord gauche, dans la dernière piste.
- [ ] **CA-8** (O1, O2) : en colonnes, une ligne dont `expanded` est faux a une région de hauteur non nulle, `visibility` calculée `visible`, sans attribut `inert`.
- [ ] **CA-9** (O5) : en colonnes, le bouton de repli a un rectangle vide et n'apparaît pas dans la séquence de Tab ; l'enveloppe `.lc-disclosure__heading` a un `display` calculé `none`, y compris pour la ligne qui a `headingLevel`.
- [ ] **CA-10** (O5, D6) : en colonnes, la séquence de Tab d'une ligne est : son action, puis ses champs dans l'ordre des colonnes ; l'action a un nom accessible qui désigne sa ligne (story : « Retirer la ligne N »).
- [ ] **CA-11** (O5) : en colonnes, `[lcDisclosureGroupHeader]` est visible et porte `aria-hidden="true"` ; en cartes, son `display` calculé est `none`.
- [ ] **CA-12** (O5) : en colonnes, `.lc-form-field__label` de chaque champ a une boîte d'au plus 1 px sur 1 px sans être en `display: none`, et le contrôle est trouvé par son rôle et ce libellé comme nom accessible ; sans `[lcDisclosureGroupHeader]`, même résultat.
- [ ] **CA-13** (O5) : en colonnes, la raison d'un champ en erreur (trouvée par l'`aria-describedby` du contrôle) a son bord haut sous le bord bas du contrôle ; les hôtes `lc-form-field` et le bouton d'action de la rangée ont le même bord haut ; CA-7 reste vrai.
- [ ] **CA-14** (D4) : en colonnes, la ligne qui contient `[aria-invalid="true"]` a les mêmes `outline` et `box-shadow` calculés qu'une ligne sans erreur, et le nom accessible de sa région ne contient pas « à corriger ».
- [ ] **CA-15** (O1) : en colonnes, une ligne `lazy` jamais ouverte a son contenu dans le DOM.

*État et focus*
- [ ] **CA-16** (O2) : passer de cartes à colonnes puis revenir n'ajoute rien à `window.__qa.events` (aucun `expandedChange`).
- [ ] **CA-17** (O2) : après cet aller-retour, une ligne repliée avant est repliée, inerte et `aria-expanded="false"` ; une ligne ouverte avant est ouverte.
- [ ] **CA-18** (O2) : avec `exclusive`, A ouverte et B fermée le restent après l'aller-retour ; puis, en cartes, ouvrir B referme A.
- [ ] **CA-19** (O5) : focus sur un champ d'une carte ouverte, passage en colonnes : `document.activeElement` est le même champ. Focus sur le bouton de repli d'une ligne, passage en colonnes : il est sur l'action de cette ligne, ou sur son premier champ pour la ligne sans action.
- [ ] **CA-20** (O5) : en colonnes, focus sur un champ d'une ligne dont `expanded` est faux, passage en cartes : le focus arrive sur le bouton de repli de cette ligne (attendu par `waitForFunction`, pas lu aussitôt).

*Cartes*
- [ ] **CA-21** (O1) : en cartes, après un clic sur le bouton de repli d'une carte fermée, `region.getAnimations()` filtré sur `transitionProperty === 'grid-template-rows'` contient une transition (attendue par `waitForFunction`) ; mise en pause à la moitié de sa durée, la hauteur de la région est strictement entre 0 et sa hauteur après `finish()`. Sous mouvement réduit, ce filtre est vide et la hauteur finale est atteinte à l'image suivante.
- [ ] **CA-22** (O1) : conteneur de 390 px : chaque champ a une largeur au moins égale à celle d'un témoin de sa largeur de départ, ou occupe toute la rangée.
- [ ] **CA-23** (O1) : en cartes, conteneur de 390 px, 200 caractères sans espace saisis dans un champ texte : la page n'a aucun débordement horizontal.
- [ ] **CA-24** (O1) : même saisie en colonnes, conteneur de 1 280 px : aucun débordement horizontal de la page.
- [ ] **CA-25** (O5) : séquence de Tab en cartes : bouton de repli, action, champs de la carte ouverte ; aucun champ d'une carte repliée.
- [ ] **CA-26** (O6) : en cartes, pour chaque carte, le bord gauche du tracé du chevron est égal au bord gauche des champs.
- [ ] **CA-27** (O6) : la distance entre le bord gauche de la carte et le bord gauche du tracé du chevron est égale à la distance entre le bord droit de ce tracé et le bord gauche de l'élément `[lcDisclosureSummary]`.
- [ ] **CA-28** (O6, D12) : en cartes, pour une action qui est un bouton à icône seule du kit (story : icône de 20 px, zone de 44 px), le bord droit de la boîte de l'icône est égal au bord droit des champs ; pour une action avec texte, c'est le bord droit de `.lc-disclosure__actions` qui l'est ; en colonnes, aucun dépassement (CA-7 reste vrai).
- [ ] **CA-29** (O6) : carte repliée avec titre et résumé, puis carte ouverte : le centre vertical du chevron et celui de l'action diffèrent d'au plus 1 px du centre du bouton de repli.
- [ ] **CA-30** (O6) : la transformation calculée du chevron d'une carte repliée est `none` ; celle d'une carte ouverte, une fois la transition finie, est un demi-tour (`matrix(-1, 0, 0, -1, 0, 0)`).
- [ ] **CA-31** (O6) : carte ouverte sans erreur : l'écart entre le bas de `.lc-disclosure__header` et le haut du premier champ est celui d'un témoin `space-3` ; l'écart entre le bas des champs et le bord intérieur de la carte, celui d'un témoin `space-4` ; les marges gauche et droite des champs, celles d'un témoin `space-4`.
- [ ] **CA-32** (O6) : carte repliée sans erreur : l'écart entre le bord intérieur de la carte et `.lc-disclosure__header`, au-dessus comme au-dessous, est celui d'un témoin `space-2`.
- [ ] **CA-33** (O1) : en cartes, deux lignes voisines sont séparées par l'écart d'un témoin `space-3` ; le rayon et la couleur de fond calculés de la carte sont ceux du `lc-card` en élévation 1 du harnais.
- [ ] **CA-34** (D11) : pointeur sur le bouton de repli d'une carte : sa couleur de fond calculée n'est plus transparente, et sa boîte dépasse la boîte du chevron, à gauche, de la largeur d'un témoin `space-2`.

*Erreur*
- [ ] **CA-35** (O3) : en cartes, une carte qui contient `[aria-invalid="true"]` a, sur l'hôte `lc-disclosure`, un `outline` dont l'épaisseur est celle d'un témoin `border-width-thick` et la couleur celle d'un témoin `color-error`, ouverte comme repliée ; sa hauteur est la même que sans erreur ; l'`outline` disparaît quand l'attribut disparaît ; aucune entrée de l'application n'intervient.
- [ ] **CA-36** (O3) : en cartes, le bouton de repli d'une carte qui contient `[aria-invalid="true"]` est trouvé par son rôle avec un nom accessible qui se termine par « à corriger » ; sans erreur, son nom ne le contient pas ; `.lc-disclosure__needs-fix` a une boîte d'au plus 1 px sur 1 px ou n'est pas affiché.
- [ ] **CA-37** (O4, D4) : une ligne hors groupe, dans un groupe sans `columnsFrom`, ou dans un groupe en colonnes, n'a aucun élément `.lc-disclosure__needs-fix` dans le DOM.
- [ ] **CA-38** (O3, D5) : dans le harnais, une ligne ajoutée dont un champ requis est vide et jamais touché, posé dans `lc-form-field`, n'a aucun `[aria-invalid="true"]` ; sa carte a les mêmes `outline` et `box-shadow` calculés qu'une carte sans erreur. Après l'action « marquer tous les champs comme touchés » du harnais, elle porte l'attribut et le contour de CA-35.
- [ ] **CA-39** (O3) : contrastes forcés actifs (vérifié par `matchMedia`) : la carte en erreur, ouverte comme repliée, a un `outline` de style différent de `none` et d'épaisseur strictement supérieure à l'épaisseur de bord d'une carte sans erreur.

*Qualité*
- [ ] **CA-40** (O5) : aucune violation axe, thèmes clair et sombre, dans cinq états : carte ouverte, carte repliée, carte en erreur (390 px), colonnes, colonnes avec un champ en erreur (1 280 px).
- [ ] **CA-41** : aucune couleur, taille ni durée en dur dans les lignes ajoutées aux feuilles de style (test statique) ; la classe `lc-form-field__label` est définie dans `form-field.component.css` (test statique).
- [ ] **CA-42** : aucun import nouveau entre points d'entrée (`entrypoint-imports.test.mjs`).

## 11. Découpage en tâches
Une tâche = un appel, une branche, puis vérification.
- [ ] **T0** : `qa-engineer` écrit le story-harnais et les tests d'acceptation de CA-1 à CA-42 (M). Faisable avant le code : le contrat de structure est en 5.3.
- [ ] **T1** : `senior-developer`, `columnsFrom`, première mesure et mesures suivantes, signal de présentation lu par la ligne, `lazy`, focus au passage (M ; CA-1 à CA-6, CA-8, CA-9, CA-15 à CA-20).
- [ ] **T2** : `senior-developer`, styles des deux présentations dans `ui-angular.css` et `disclosure.component.css`, directive d'en-tête, contour d'erreur, élément et libellé « à corriger », libellé masqué en colonnes, dépassement du bouton à icône seule (M ; CA-7, CA-10 à CA-14, CA-21 à CA-42).
- [ ] **T3** : `senior-developer`, story de démonstration (toutes les cartes ouvertes au montage, titre et résumé du dessin, corbeille en bouton à icône seule, règle D5 montrée), catalogue (`npm run catalogue:build`) (S).
- [ ] **T4** : vérifications de livraison de la section 9 ; demande de fusion, sans fusion sans accord de l'utilisateur.

## 12. Risques et questions ouvertes
- **Ordre de tabulation en colonnes (D6)** : la corbeille est avant les champs alors qu'elle est à droite à l'écran. Écart assumé au critère 2.4.3 des WCAG ; le corriger demanderait de changer l'ordre des éléments, donc l'ordre en cartes que l'utilisateur a validé.
- **Bascule en boucle** : si le groupe prend la largeur de la page et que les cartes repliées sont moins hautes que les colonnes, l'apparition d'une barre de défilement peut faire repasser la largeur sous le seuil, et inversement. Non prouvé ; à essayer dans le harnais de T0 ; s'il existe, ajouter une marge autour du seuil.
- **Premier affichage** : il n'est pas prouvé qu'une mesure faite après le premier rendu aboutisse avant le premier affichage dans tous les cas (5.5, CA-4, repli écrit).
- **Seuil en pixels** : il suit le zoom de la page, pas une taille de texte réglée seule (le dessin l'exprimait en rem). Avec un texte agrandi, les colonnes arrivent au même seuil avec des champs plus serrés.
- **Sens du chevron et `DESIGN.md`** : `DESIGN.md` ligne 272 range `lc-disclosure` parmi les lignes dont le chevron va de droite vers le bas, alors que le composant va de bas en haut (`disclosure.component.css` lignes 69 à 71), comme les cartes (ligne 271) et comme le dessin. Écart existant entre le document et le code, hors de cette spec ; à corriger à part.
- **Styles** : à confirmer au premier test que `:host-context(…)` vise bien la classe du groupe dans le vrai composant, et que les règles de la feuille globale l'emportent sur `form-field.component.css`.
- **Coins du contour** : un `outline` suit le rayon de la carte sous Chromium (essai en 5.1, affichage normal et contrastes forcés) ; non vérifié sous WebKit et Firefox.
- **Nom accessible** : en colonnes, la région d'une ligne est nommée par un bouton retiré de l'affichage ; en cartes, la mention « à corriger » dépend d'un changement de `display` par CSS. Prouvé sous Chromium seulement, non vérifié au lecteur d'écran ni sous WebKit.
- **Mesure du tracé d'une icône** : `getBBox()` sur le `svg` d'un `lc-icon` reste à essayer ; à défaut, le rectangle du `path`.
- **Non prouvé à prévoir** : WebKit et Firefox pour la grille héritée combinée à `collapse.css` ; lecteur d'écran réel ; vrai tactile.
- **Contrôles dont `aria-invalid` n'est pas vérifié** : interrupteur, contrôle segmenté, sélecteur d'icône, champs géographiques, plage de dates, éditeur de liste dans une ligne.
- **Règle D5 non contrôlée par le kit** : une application qui pose un contrôle nu, ou enveloppe ses champs, verra des cartes rouges trop tôt ou un alignement faux.
- **Dépendance (D9)** : tant que la spec « erreur de formulaire » n'est pas livrée, la demande « on déplie et on défile à la première erreur » n'est pas tenue par le kit.
- **Anneau de focus et contour d'erreur** : le bouton de repli déborde vers le bord de la carte (5.4) ; son anneau de focus et le contour d'erreur peuvent se toucher. À regarder dans le harnais.
- **Tests des applications** : en cartes, le texte « à corriger » est dans le DOM même sans erreur (masqué par `display: none`) ; un test d'application qui lit le texte brut du bouton le verra. Non vérifié chez l'application consommatrice connue, où `lc-disclosure` est hors groupe et n'a donc pas l'élément.
- **Cadre (D13)** : à accorder avec la spec du dépôt de fichier quand elle sera reprise.
- **Questions pour l'utilisateur, une à la fois, en mots simples, dans cet ordre** :
  1. (D1) Pour ces lignes à saisir, deux voies. Le « tableau » du kit, qui sait trier et sélectionner mais ne peut pas se replier en douceur. Ou le « panneau repliable » du kit, qui se replie avec l'animation habituelle et s'aligne en colonnes sur grand écran, sans tri ni sélection. Je recommande le panneau repliable. D'accord ?
  2. (D2, seulement si la réponse 1 est oui) Sur grand écran, une personne aveugle ou malvoyante qui utilise un lecteur d'écran entendra une suite de lignes, pas un tableau. Acceptable ?
  3. (D9) Cette première livraison n'ouvre pas encore toute seule une carte fermée qui contient une erreur ; cela viendra avec la spec suivante, avant que l'écran soit utilisé. D'accord pour cet ordre ?
  4. (D6) Au clavier, avec la touche Tab, sur grand écran, on arrive sur le bouton « Retirer » avant les champs de sa ligne. Acceptable ?
  5. (D7) Le bouton « Tout replier / Tout déplier » du dessin : on le garde ? Il serait écrit par l'application.
- **À signaler en présentant la spec** : (D11) au survol de la souris, le bouton de repli prend un fond léger, comme ailleurs dans le kit, au lieu du titre souligné du dessin ; (D12) la corbeille s'aligne par la boîte de son icône, à moins de 2 px de la position du dessin.

## 13. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|
| 2026-12-03 | `architect` | avant rédaction | avis rendu | Cartes hors de `lc-table` puisque le repli est animé ; réutiliser `lc-disclosure` ; contour par `:has([aria-invalid])` ; pas de pied. |
| 2026-12-03 | `architect` | conception, v1 | tient avec corrections | Retenu : lieu des styles (feuille globale et feuille du composant), défaut de largeur en jetons, focus dans les deux sens, boîte de contenu, « le bouton est retiré, les actions restent », classes internes, variables d'interface hors `packages/tokens`, test statique du couplage, avertissement titres/pistes supprimé, ADR 0013 reformulé, pas de `collapsible` public confirmé. |
| 2026-12-03 | `qa-engineer` | plan de test, v1 | testable avec corrections | Retenu : contrat de structure, critères scindés et reformulés, critères ajoutés (focus, premier affichage, largeur nulle, `columnsFrom` à chaud, `exclusive`), fichiers de test, vérifications de livraison sorties des critères. Écarté : espion d'avertissement (avertissement supprimé). |
| 2026-12-03 | `cadreur` | conception, v1 | non conforme en l'état | Retenu : D1 annoncé comme changement de périmètre et posé en première question ; D9 séparé avec sa question et l'ordre de livraison ; « tout déplié » porté (D7, T3) ; critères d'alignement du chevron ; mention « à corriger » rétablie ; attributions corrigées (D10) ; classes internes ; avertissements et motif `DESIGN.md` retirés ; exemple aux noms neutres ; questions D3, D4, D8 retirées. Écarté : seuil en rem (section 8) ; retrait du critère de la ligne vide (gardé : il garde le contour contre une règle trop large). |
| 2026-12-03 | `ui-ux-designer` | section 5.4, v1 | conforme avec corrections | Retenu : alignements mesurés, marges du dessin, écart entre cartes `space-3`, contour qui remplace le filet, contrastes forcés, colonnes reprises de `T-large-1280.png`, ligne `lazy`, survol du composant gardé (D11). Écarté : hauteur de carte au demi-pixel (remplacée par des écarts mesurés contre des témoins) ; typographie du titre en critère (contenu de l'application, fixé dans la story). |
| 2026-12-03 | `cadreur` | conception, v2 | conforme avec corrections | Bloquants de la v1 levés ; les deux points écartés sont admis. Retenu : « pilotable », question de la secousse citée, intitulé des décisions de session (à confirmer, à signaler, tranchées), D11 à signaler, critère `exclusive` en cartes (CA-18), cadre en colonnes justifié (D13), questions 1 à 4 reformulées. |
| 2026-12-03 | `architect` | conception, v2 | tient avec corrections | Retenu : mécanisme de la mention « à corriger » écrit, élément rendu seulement sous `columnsFrom` (O4, CA-37), région qui prend la même mention ; règles `:has()` dans la feuille globale ; sélecteurs imposés et `position: absolute !important` ; mécanisme du focus et accès interne à l'hôte ; première mesure en `afterNextRender`, aucune classe avant, repli écrit ; champs en enfants directs. |
| 2026-12-03 | `qa-engineer` | plan de test, v2 | testable avec corrections | Retenu : contrat de structure complété, crochets `window.__qa`, CA-1 et CA-6 en unitaire, critères scindés (CA-16 à CA-18, CA-23 et CA-24), focus défini sans ambiguïté, animation filtrée et attendue, tracé calculé et non « un cinquième » (faux pour la corbeille), propriété du contour fixée (`outline`), nom accessible lu par le rôle, `headingLevel` en colonnes (CA-9), mode `axe` propre. Écarté : mesure synchrone à la création du groupe (jugée peu fiable par `architect` ; même exigence tenue par CA-4). |
| 2026-12-03 | `ui-ux-designer` | section 5.4, v2 | conforme avec corrections | Retenu : numéros de ligne du dessin et de la feuille corrigés (revérifiés par la session), critère de la carte repliée (CA-32), sens du chevron (CA-30), fond de survol qui garde sa marge (5.4, CA-34). Écarté : typographie de la story en critère (contrôle du designer à la livraison, section 9). |
| 2026-12-03 | `architect` | v3, relecture ciblée de quatre ajouts | tient avec une correction et une reformulation | Retenu : variable publique d'alignement des actions supprimée, remplacée par une règle du kit pour ses boutons à icône seule (D12, CA-28) ; `outline` confirmé, ombre redéclarée sans le filet ; rendu côté serveur déclaré non couvert ; mention « à corriger » limitée aux cartes jugée suffisante. Écarté : en faire une question à l'utilisateur (écart de moins de 2 px, signalé avec D11). |
| | `cadreur`, `qa-engineer`, `ui-ux-designer` | v3 | non relue par eux | Les corrections de la v3 sont celles qu'ils ont demandées sur la v2, plus les quatre ajouts relus par `architect`. |
