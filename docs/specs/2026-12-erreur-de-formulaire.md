# Spec : erreur de formulaire à la validation (ouvrir, défiler, secouer)

- **Statut** : v2 (2026-12-03), corrections de `architect` portées, lot 3 de `2026-12-reste-a-faire-du-kit.md`. Décisions de l'utilisateur toutes recueillies (section 0) ; à relire par `architect` et `qa-engineer` avant le code. **Livré le 2026-12-04** (branche `feat/reste-a-faire-du-kit`) : voir la fin de la dernière section.
- **Auteur** : session principale
- **ADR liés** : 0009 (cible navigateurs), 0011 (mouvement, mouvement réduit).
- **Specs liées** : `2026-12-cartes-repliables-dans-le-tableau.md` (D5, D7, D9 : contour d'erreur des cartes déjà livré ; D9 renvoie ici), `2026-12-lot-saisie-en-tableau-cadrage.md` (lignes 37-47 et 62 : recherche et contrat d'erreur de l'architecte).

## 0. Fiche de cadrage
- **Demande, mot pour mot** (2026-12-03) : « pour moi c'est les composants de ui [kit] qui devraient gérer ça nativement lorsque c'est pertinent, c'est quand c'est des formulaires, qu'ils gèrent les form angular et qui s'occupent de mettre les contours adéquats, le libellé d'erreur (ça dépend du composant, par exemple la carte ne met pas de texte mais un champ oui), un peu à la manière de kendo ui […] ; ainsi ui kit pourrait rajouter l'animation "d'erreur" (mouvement de gauche à droite) de manière totalement générique ».
- **Décisions de l'utilisateur** :
  - Moment de la secousse : « Lorsqu'on valide uniquement, pas lorsqu'on quitte un champ ».
  - Carte repliée qui contient une erreur : « Oui on scroll à la première erreur et on déplie ».
  - Partage des rôles : « Le kit tout seul mais les validator c'est l'application qui les donne non? ». Le kit montre seul le contour, le message, la secousse, ouvre ce qui est replié et défile jusqu'à la première erreur ; l'application ne donne que ses règles de validation.
  - Pas de pastille sur une carte en erreur : « le contour rouge suffit » (déjà livré).
- **Déjà dans le kit** (rien à refaire) : contour et `aria-invalid` posés par les contrôles ; message sous le champ par `lc-form-field` quand le champ est touché et invalide ; contour des cartes de `lc-table` qui contiennent `[aria-invalid='true']`.
- **Manque** : (1) une secousse commune (elle n'existe que dans `lc-message-composer`, en privé) ; (2) quelqu'un qui, à la validation refusée, ouvre ce qui est replié, défile jusqu'à la première erreur, y met le focus et la secoue.
- **Taille** : fonctionnalité (petite). **Angles** : architecture (directive nouvelle, contrat entre conteneurs repliables), écran (mouvement). Sécurité : sans objet.

## 1. Solution proposée
### 1.1 Secousse commune
- Classe `lc-shake` dans `packages/angular/styles/motion.css`, jetons du groupe `shake` dans `motion.tokens.json` (`--lc-shake-duration`, `--lc-shake-distance`, valeurs actuelles de `lc-message-composer` : `sys.duration-normal`, `sys.space-1`), `transform: translateX` seulement ; **aucune animation sous `prefers-reduced-motion: reduce`**.
- Fonction `lcShake(element)` dans le point d'entrée principal, à côté de `runtime/animate` : retire puis remet la classe (reflow entre les deux) pour rejouer ; retire la classe sur `animationend` **et** `animationcancel`, et tout de suite si aucune animation ne démarre (mouvement réduit : `animation-name: none`).
- `lc-message-composer` utilise cette secousse ; sa copie privée (`message-composer.component.css` lignes 361-383, son `void offsetWidth` dans le `.ts`, son jeton `message-composer.shake-*`) disparaît.
- Sous mouvement réduit, sans secousse, l'erreur reste signalée par le focus sur le champ et le message de `lc-form-field` relié par `aria-describedby`.

### 1.2 Révéler la première erreur
- **Directive** `LcFormErrorsDirective`, point d'entrée `forms`, sélecteur **`form[formRoot]`** (décision de l'architecte : le kit n'a que des contrôles Signal Forms ; elle cohabite avec `FormRoot` d'Angular, qui pose `novalidate`, empêche l'envoi natif et appelle `submit()` ; elle injecte `FormRoot`, dont `fieldTree` est public).
- **Moment** : sur l'événement `submit` du formulaire, attendre que l'état racine (`formRoot.fieldTree()()`) soit stable, `submitting()` et `pending()` faux (validateurs asynchrones et erreurs du serveur posées après l'action compris), puis un rendu ; ensuite seulement lire le DOM. L'état ne sert que de porte ; la vérité reste `aria-invalid` dans le DOM.
- **Fonction** `lcRevealFirstError(root: Element, options: { injector: Injector }): Promise<boolean>` dans le point d'entrée principal (DOM seul), appelée par la directive et utilisable sans `<form>` ; vrai si une erreur a été révélée ; sans effet côté serveur (`document` absent).
- **Contrat avec les conteneurs : un événement DOM du kit**, `lc-reveal-error` (`CustomEvent`, `bubbles: true`, non annulable), dont le nom, le type et le détail `{ primary: boolean; opened: boolean }` sont exportés par le point d'entrée principal ; `layout` et `data` les importent de là, aucun import entre points d'entrée secondaires. Chaque conteneur écoute sur son hôte et **n'arrête jamais la propagation** (les conteneurs imbriqués s'ouvrent tous). Un conteneur qui change d'état met `opened = true`.
  - `lc-card` : si `collapsible()`, `expanded.set(true)`.
  - `lc-disclosure` : s'ouvre ; dans un `lcDisclosureGroup` `exclusive`, seulement si `primary` (sinon le dernier ouvert fermerait celui de la première erreur).
  - `lc-table` : seulement en présentation cartes ; retrouve la ligne par `closest('tr.lc-table__row')`, retire sa clé de `collapsedRows` (nouveau `Set`). En tableau large, rien.
- **Ordre** :
  1. envoyer `lc-reveal-error` depuis chaque `[aria-invalid='true']` de la racine, dans l'ordre du document, `primary` vrai pour le premier ;
  2. si un conteneur a mis `opened`, attendre le rendu ;
  3. attendre la fin des animations d'ouverture (`Promise.allSettled(root.getAnimations({ subtree: true }).map((a) => a.finished))`, répété tant que de nouvelles apparaissent), sans quoi la position mesurée est fausse ;
  4. élire le premier champ en erreur **visible** (`checkVisibility()`) et non désactivé ; s'il n'y en a pas, s'arrêter ;
  5. `focus({ preventScroll: true })` (après l'attente : prouvé en navigateur à T2, un champ tout juste ouvert refuse le focus tant que `visibility` suit la transition de ses parents, même sous mouvement réduit) ;
  6. `scrollIntoView({ block: 'center', behavior: 'instant' })` : défilement **toujours instantané** (`scrollend`, qui dirait quand un défilement doux finit, n'est pas dans Baseline 2024) ;
  7. `lcShake` sur `closest('lc-form-field')` s'il existe, sinon sur le champ.
- Deux envois de suite : une révélation en cours n'en lance pas une seconde.
- Aucun libellé ajouté ; rien quand le formulaire est valide ; rien à la sortie d'un champ.
- **Décision structurante** : un événement DOM du kit comme contrat entre points d'entrée ; il servira aussi aux onglets et aux feuilles. Écrite ici ; un ADR court suivra si un deuxième usage apparaît.

### 1.3 Hors périmètre
- Le texte des erreurs (déjà fait par `lc-form-field`) et les règles de validation (application).
- Un contenu `lazy` de `lc-disclosure` jamais ouvert, un onglet masqué, ou tout conteneur que le kit n'ouvre pas : ses champs ne sont pas élus.
- Un contrôle qui ne pose pas `aria-invalid` (`lc-file-upload`) : ni ouvert, ni défilé, ni secoué.

## 2. Critères d'acceptation
- [x] **CA-1** : `lc-shake` déplace l'élément en `translateX` le temps de `--lc-shake-duration`, puis la classe est retirée ; sous `prefers-reduced-motion: reduce`, `animation-name` vaut `none` et la classe est retirée aussitôt.
- [x] **CA-2** : `lcShake` appelé deux fois de suite rejoue l'animation (deux `animationstart`).
- [x] **CA-3** : `lc-message-composer` refuse un envoi comme avant (critères existants de sa spec verts), avec `lc-shake` ; plus aucune règle ni jeton de secousse propre au composant.
- [x] **CA-4** : formulaire valide envoyé : aucune ouverture, aucun défilement, aucune secousse, le focus ne bouge pas.
- [x] **CA-5** : formulaire avec deux champs en erreur, le premier dans une `lc-card` repliée et le second dans une carte repliée de `lc-table` : à l'envoi, les deux s'ouvrent (`expanded` et `collapsedRows` à jour côté application), `document.activeElement` est le premier champ en erreur, seul son `lc-form-field` porte `lc-shake`.
- [x] **CA-6** : `lcDisclosureGroup` `exclusive`, une erreur dans la première ligne et une dans la deuxième : seule la première est ouverte à la fin.
- [x] **CA-7** (navigateur) : le premier champ en erreur, hors de la vue avant l'envoi, est dans la vue après ; le défilement a lieu après la fin de l'animation d'ouverture (position finale correcte, champ centré à ± 4 px).
- [x] **CA-8** : quitter un champ invalide (`blur`) ne secoue rien et n'ouvre rien.
- [x] **CA-9** : `lcRevealFirstError(élément, { injector })` fait la même chose sans `<form>` et rend vrai ; rend faux sans erreur.
- [x] **CA-10** : validateur asynchrone en attente à l'envoi, résolu invalide ensuite : la révélation a lieu après la résolution.
- [x] **CA-11** : erreur du serveur posée après l'action : la révélation a lieu.
- [x] **CA-12** : carte imbriquée dans une carte, champ en erreur dans la carte intérieure : les deux s'ouvrent.
- [x] **CA-13** : un champ en erreur désactivé, ou dans un conteneur que le kit n'ouvre pas, n'est pas élu ; le suivant l'est.
- [x] **CA-14** : deux envois d'affilée : un seul défilement, une seule secousse par envoi terminé.
- [x] **CA-15** (architecture) : `forms` n'importe ni `layout` ni `data` ; le code de révélation de `layout` et `data` n'importe pas `forms` (l'exception `data` → `forms` du filtre de période, inscrite dans `CLAUDE.md`, reste) ; le contrat (`lc-reveal-error`) vient du point d'entrée principal ; aucune durée ni distance en dur ; `npm run catalogue:check` et `npm run tokens:build` passent ; aucun test existant affaibli.
- [x] **CA-16** (story) : une story `name: 'On submit'` (« à la validation » ; nom anglais, convention de `docs/storybook/CONVENTIONS.md`, corrigé après la relecture du code) montre un formulaire avec une `lc-card` repliable, un `lc-table` en cartes et un bouton « Valider ».

## 3. Tâches
- [x] **T0** (`qa-engineer`) : tests d'acceptation CA-1 à CA-16.
- [x] **T1** (`senior-developer`) : secousse commune et reprise dans `lc-message-composer`.
- [x] **T2** (`senior-developer`) : directive, fonction, écoute dans les conteneurs, story, catalogue.

## 4. Relectures et écarts
- **v1, 2026-12-03, `architect`** : « tient avec corrections » ; portées en v2 : sélecteur `form[formRoot]`, contrat par événement DOM `lc-reveal-error`, attente de l'état stable du `FormRoot` (validateurs asynchrones, erreurs du serveur), focus avant défilement, attente des animations d'ouverture, défilement toujours instantané, champ visible seulement, critères CA-10 à CA-15. Vérifié par la session : `FormRoot.fieldTree` est public, `pending` et `submitting` existent sur l'état d'un champ (`node_modules/@angular/forms/types/signals.d.ts` ligne 823, `_structure-chunk.d.ts` lignes 1333 et 1337) ; `lc-form-field` est en `display: flex`.
- **Livraison, 2026-12-04** : T0 à T2 faits, les critères ouverts sont prouvés. Contrôle de livraison (`cadreur`, puis session) : chaque case cochée a une preuve, retrouvée dans les journaux des deux passes complètes de `npm run qa` toutes vertes à `91550db` (bancs navigateur, tests statiques, outils) ou dans un test Vitest lu (suite `unit` verte à ces deux passes). Une troisième passe à la même version a deux échecs : voir `2026-12-reste-a-faire-du-kit.md`, « Validation de fin de lot ».
  - CA-15 : `npm run tokens:build` passe (dans `npm run build`) et `scripts/check-tests-not-weakened.sh origin/main` est vert.
  - Force des preuves : CA-6, CA-10, CA-11, CA-12 et CA-13 sont prouvés par des tests Vitest (événements envoyés aux conteneurs), pas par la directive dans un navigateur ; CA-16 en statique seulement.
  - Ajouts après la spec : `a949f58` (`lcRevealFirstError` n'attend plus les animations en pause : l'étape 3 de la solution se lit ainsi) et `22fe798` (rien n'est lancé si le formulaire est détruit pendant l'attente).
