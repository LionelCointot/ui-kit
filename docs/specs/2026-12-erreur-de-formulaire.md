# Spec : erreur de formulaire à la validation (ouvrir, défiler, secouer)

- **Statut** : brouillon v1 (2026-12-03), lot 3 de `2026-12-reste-a-faire-du-kit.md`. Décisions de l'utilisateur toutes recueillies (section 0) ; à relire par `architect` et `qa-engineer` avant le code.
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
- Classe `lc-shake` dans `packages/angular/styles/motion.css`, jetons `shake.duration` et `shake.distance` dans `motion.tokens.json` (valeurs actuelles de `lc-message-composer` : `sys.duration-normal`, `sys.space-1`), `transform: translateX` seulement ; **aucune animation sous `prefers-reduced-motion: reduce`**.
- Fonction `lcShake(element)` (point d'entrée principal, à côté du mouvement existant) : retire puis remet la classe pour rejouer, la retire à `animationend`.
- `lc-message-composer` utilise cette secousse commune ; sa copie privée (`message-composer.component.css` lignes 361-383, jetons `message-composer.shake-*`) disparaît.

### 1.2 Révéler la première erreur
- Directive `LcFormErrorsDirective` du point d'entrée `forms`. **À trancher par `architect`** : sélecteur `form[formRoot]` (se pose seule dès que l'application importe la directive, au plus près du mot « nativement » de l'utilisateur ; recommandé) ou `form[lcFormErrors]` (explicite).
- Au `submit` du formulaire, après le rendu suivant (les champs fautifs ont alors `aria-invalid="true"`, Signal Forms les marquant touchés à la validation), si le formulaire contient au moins un `[aria-invalid='true']` :
  1. **Ouvrir** : chaque conteneur repliable du kit qui contient un champ en erreur s'ouvre (`lc-table` en cartes : clé retirée de `collapsedRows` ; `lc-card` repliable : `expanded` vrai ; `lc-disclosure` : `expanded` vrai). Toutes les cartes en erreur s'ouvrent ; dans un `lcDisclosureGroup` `exclusive`, seule celle de la première erreur. Les changements passent par les `model()` existants, donc l'application liée en double sens est à jour.
  2. **Défiler** jusqu'au premier champ en erreur, dans l'ordre du document, centré dans la vue (`scrollIntoView({ block: 'center' })`, sans glissement sous mouvement réduit).
  3. **Focus** sur ce champ (`preventScroll: true`, pour ne pas défiler deux fois).
  4. **Secouer** ce champ seul (son `lc-form-field` s'il y en a un, sinon le contrôle), une fois.
- Contrat entre la directive et les conteneurs, **à trancher par `architect`** : un événement DOM du kit qui remonte depuis chaque champ en erreur et que les conteneurs écoutent (aucun lien d'import entre `forms`, `layout` et `data`, ce que demande `CLAUDE.md`), ou un jeton d'injection.
- Fonction publique `lcRevealFirstError(root: Element)` qui fait les étapes 1 à 4, pour une application qui valide sans `<form>` (bouton qui appelle `submit()`). La directive l'appelle.
- Aucun libellé ajouté ; rien ne se passe quand le formulaire est valide ; rien à la sortie d'un champ.

### 1.3 Hors périmètre
- Le texte des erreurs (déjà fait par `lc-form-field`) et les règles de validation (application).
- Un contenu `lazy` de `lc-disclosure` jamais ouvert : ses champs n'existent pas, ils ne peuvent pas être trouvés.
- Un contrôle qui ne pose pas `aria-invalid` (`lc-file-upload`) : il n'est ni trouvé ni secoué.

## 2. Critères d'acceptation
- [ ] **CA-1** : `lc-shake` déplace l'élément en `translateX` le temps de `--lc-shake-duration`, puis la classe est retirée ; sous `prefers-reduced-motion: reduce`, `animation-name` vaut `none`.
- [ ] **CA-2** : `lcShake` appelé deux fois de suite rejoue l'animation (deux `animationstart`).
- [ ] **CA-3** : `lc-message-composer` refuse un envoi comme avant (CA existants de sa spec verts), avec la classe `lc-shake` ; plus aucune règle `lc-message-composer-shake` dans sa feuille.
- [ ] **CA-4** : formulaire valide envoyé : aucune ouverture, aucun défilement, aucune secousse, le focus ne bouge pas.
- [ ] **CA-5** : formulaire avec deux champs en erreur, le second dans une carte repliée de `lc-table` et le premier dans une `lc-card` repliée : à l'envoi, les deux s'ouvrent (`collapsedRows` et `expanded` mis à jour côté application), `document.activeElement` est le premier champ en erreur, seul son champ porte `lc-shake`.
- [ ] **CA-6** : dans un `lcDisclosureGroup` `exclusive`, deux lignes contenant chacune une erreur : seule la première s'ouvre.
- [ ] **CA-7** (navigateur) : le premier champ en erreur, hors de la vue avant l'envoi, est dans la vue après ; sous mouvement réduit, le défilement est immédiat (`behavior` non `smooth`).
- [ ] **CA-8** : quitter un champ invalide (`blur`) ne secoue rien et n'ouvre rien.
- [ ] **CA-9** : `lcRevealFirstError(élément)` fait la même chose sans `<form>`.
- [ ] **CA-10** (contraintes) : aucun import entre points d'entrée hors des exceptions de `CLAUDE.md` ; aucune durée ni distance en dur ; `npm run catalogue:check` et `npm run tokens:build` passent ; aucun test existant affaibli.
- [ ] **CA-11** (story) : une story « Erreur à la validation » montre un formulaire avec une `lc-card` repliable, un `lc-table` en cartes et un bouton « Valider ».

## 3. Tâches
- [ ] **T0** (`qa-engineer`) : tests d'acceptation CA-1 à CA-11.
- [ ] **T1** (`senior-developer`) : secousse commune et reprise dans `lc-message-composer`.
- [ ] **T2** (`senior-developer`) : directive, fonction, écoute dans les conteneurs, story, catalogue.

## 4. Relectures et écarts
- (à remplir)
