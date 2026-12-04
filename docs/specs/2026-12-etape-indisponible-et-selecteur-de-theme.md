# Spec : étape indisponible de `lc-stepper`, sélecteur de `lc-tokens build`

- **Statut** : v1 (2026-12-03) ; lot 3 de `2026-12-reste-a-faire-du-kit.md` (les deux petites évolutions « restent à programmer » de `2026-12-lot-saisie-en-tableau-cadrage.md` section 5). **Livré le 2026-12-04** (branche `feat/reste-a-faire-du-kit`) : voir la fin de la dernière section.
- **Auteur** : session principale
- **ADR liés** : 0010 (une entrée de plus, à plat).

## 0. Fiche de cadrage
- **Demande, mot pour mot** (2026-12-03) : « J'aimerais savoir qu'est-ce qui reste à faire… dans UIKit. J'aimerais qu'il n'y ait plus rien à faire sur ce système ».
- **Deux besoins, chacun avec un consommateur identifié** (une application qui porte aujourd'hui un contournement) :
  1. une étape d'un parcours que l'on ne peut pas encore ouvrir doit **dire pourquoi** (« Bientôt », « Après l'étape 2 ») : aujourd'hui `LcStep.disabled` grise l'étape sans un mot, ni à l'écran ni au lecteur d'écran (`stepper.component.ts` ligne 238 : le texte lu ne connaît que `invalid` et `optional`) ; l'application détourne le libellé « Facultative » ;
  2. une application construit son thème par `lc-tokens build`, puis **remplace à la main le sélecteur** dans le CSS produit (elle veut son thème sur `html`, quel que soit `data-theme`) : `bin/lc-tokens.mjs` ligne 44 fige `[data-theme="<nom>"]`.
- **Taille** : deux tâches. **Angles** : écran léger pour 1 (une ligne de texte, style de la mention « Facultative ») ; aucun pour 2. Sécurité : sans objet (outil de build sur le poste du développeur).
- **Troisième sujet de la même liste, non traité ici** : les cartes de `lc-data-table` par largeur de conteneur (section 4).

## 1. Solution
### 1.1 `LcStep.unavailable`
- Champ nouveau `readonly unavailable?: string` : le texte, donné par l'application, qui dit pourquoi l'étape n'est pas disponible. Chaîne vide ou absente : rien ne change.
- Une étape `unavailable` se comporte comme une étape `disabled` (jamais cliquable, `aria-disabled="true"`, même aspect), que `disabled` soit posé ou non.
- Le texte est **affiché** sous le nom, à la place et avec le style de la mention « Facultative » (une seule mention par étape : `unavailable` l'emporte sur `optional`), et **lu** : il s'ajoute au texte masqué de l'étape (`hiddenSuffix`), après « à corriger » et avant « facultative ». La mention visible est `aria-hidden`, comme « Facultative », pour ne pas être lue deux fois.
- Les deux formes (`default` et `rail`). Aucun libellé nouveau dans `LC_LABELS`, aucune couleur, taille ni durée.

### 1.2 `lc-tokens build --selector`
- Option nouvelle `--selector '<sélecteur CSS>'` : le bloc du thème est écrit sous ce sélecteur au lieu de `[data-theme="<nom>"]`.
- Avec `--selector`, `--name` devient facultatif (il ne sert plus qu'au message de fin). Sans `--selector`, rien ne change (`--name` obligatoire, mêmes règles).
- Sélecteur refusé, avec un message clair et un code de sortie 1, s'il est vide ou contient `{`, `}` ou `;`.
- L'aide (`USAGE`) et le commentaire de tête du fichier citent l'option. `check` n'est pas concerné.

## 2. Critères d'acceptation
- [x] **CA-1** : une étape avec `unavailable: 'Bientôt'` et sans `disabled` : pas de bouton, `aria-disabled="true"`, même classe d'état qu'une étape `disabled` ; un clic n'émet rien, en `linear` comme sans.
- [x] **CA-2** : le texte « Bientôt » est affiché sous le nom, dans l'élément de la mention (`.lc-stepper__optional`), `aria-hidden="true"` ; le texte masqué de l'étape contient « Bientôt ». Formes `default` et `rail`.
- [x] **CA-3** : `unavailable` avec `optional` : une seule mention visible, « Bientôt » ; le texte masqué contient « Bientôt » puis le libellé masqué de « facultative ». Avec `invalid` : « à corriger » d'abord.
- [x] **CA-4** : `unavailable: ''` ou absent : rendu et texte lu identiques à aujourd'hui (tests existants de `lc-stepper` verts, aucun affaibli).
- [x] **CA-5** : story `name: 'Unavailable step'` dans les stories de `lc-stepper` ; `npm run catalogue:check` passe (le champ apparaît dans le catalogue si les champs de `LcStep` y sont listés).
- [x] **CA-6** : `lc-tokens build --theme t.tokens.json --selector 'html[data-theme]' --out t.css` : le CSS produit commence son bloc par `html[data-theme] {` et ne contient pas `[data-theme="` ; code de sortie 0, sans `--name`.
- [x] **CA-7** : sans `--selector` : sortie identique à aujourd'hui pour un même thème (`[data-theme="<nom>"] {`), et `--name` reste exigé.
- [x] **CA-8** : `--selector ''`, `--selector 'a{'`, `--selector 'a;b'`, `--selector 'a}'` : code de sortie 1, message qui nomme l'option, aucun fichier écrit.
- [x] **CA-9** : l'aide affichée (commande sans argument valable) cite `--selector`.
- [x] **CA-10** : en navigateur, la mention « Bientôt » de l'étape indisponible est lisible : opacité effective 1 (produit des opacités jusqu'à l'hôte), couleur calculée égale à celle de « Facultative » d'une étape normale, cercle et nom restant estompés ; clair et sombre, forme `default` à 1 280 px (`tools/qa/stepper-unavailable-browser.mjs`, suite `stepper-unavailable` ; refait échouer l'ancien défaut : opacité 0,38).

## 3. Tâches
- [x] **T0** (`qa-engineer`) : CA-1 à CA-9 (Vitest pour le stepper ; test du paquet `tokens` pour la commande, thèmes en dossier temporaire, sur le modèle de `theme-cli.test.mjs`).
- [x] **T1** (`senior-developer`) : `LcStep.unavailable`, story, catalogue.
- [x] **T2** (`senior-developer`) : `--selector`.

## 4. Non traité : cartes de `lc-data-table` par largeur de conteneur
- Aujourd'hui `lc-data-table` passe en cartes sous 768 px **de fenêtre** (`data-table.component.ts` ligne 30, `data-table.component.css` ligne 386) ; `lc-table` le fait sur la largeur de **son conteneur** (`table-cards.css` ligne 82).
- Le changement n'est pas neutre pour une application en service : dans un cadre avec menu latéral, un tableau large de 600 px sur une fenêtre de 900 px passerait en cartes alors qu'il reste un tableau aujourd'hui. Le bouton « Filtres » et sa feuille plein écran dépendent du même seuil.
- **Question pour l'utilisateur** (à poser avec deux captures) : le tableau à filtres doit-il passer en cartes selon la place qu'il a vraiment (comme `lc-table`), ou seulement sur téléphone (comme aujourd'hui) ? Sans réponse : pas de changement.

## 5. Relectures et écarts
- **Limites de CA-10** : la story « Unavailable step » ne montre que la forme `default` (la forme `rail` n'a pas de story avec une étape indisponible ; mesuré à la main le 2026-12-04 sur la story `navigation-stepper--rail-desktop`, en posant les classes `--disabled` et `--unavailable` sur une étape : l'étape passe à l'opacité 1, son cercle, son nom, ses actions et le trait de liaison à 0,38, soit le même rendu qu'une étape désactivée ; aucun banc ne le rejoue). Sur téléphone (forme compacte) seule l'étape en cours est affichée : la raison d'une étape fermée n'y est donc pas visible ; elle reste lue par le lecteur d'écran (non vérifié).
- **Livraison, 2026-12-04** : T0 à T2 faits, CA-1 à CA-9 prouvés : CA-1 à CA-5 par `stepper-unavailable.spec.ts`, CA-6 à CA-9 par `selector-cli.test.mjs` (suite `outils`). Contrôle de livraison (`cadreur`, puis session) : chaque case cochée a une preuve, retrouvée dans les journaux des deux passes complètes de `npm run qa` toutes vertes à `91550db` (bancs navigateur, tests statiques, outils) ou dans un test Vitest lu (suite `unit` verte à ces deux passes). Une troisième passe à la même version a deux échecs : voir `2026-12-reste-a-faire-du-kit.md`, « Validation de fin de lot ».
  - CA-5 : le catalogue ne liste pas les champs de `LcStep`, sa clause sur le catalogue est sans objet.
