# Spec : texte libre dans `lc-combobox` (option éteinte par défaut)

- **Statut** : v2 (2026-12-03), corrections de `architect` portées ; lot 3 de `2026-12-reste-a-faire-du-kit.md`. **Livré le 2026-12-04** (branche `feat/reste-a-faire-du-kit`) : voir la fin de la dernière section.
- **Auteur** : session principale
- **ADR liés** : 0010 (options groupées : une seule entrée ici, donc à plat ; pas d'amendement).
- **Specs liées** : `2026-11-geographie-curseur-combobox.md` (le composant), `2026-12-lot-saisie-en-tableau-cadrage.md` section 5 (besoin, proposition et alternative `<datalist>`).

## 0. Fiche de cadrage
- **Demande, mot pour mot** (2026-12-03), à la question « doit-on pouvoir taper une valeur qui n'est pas dans la liste ? » : « C'est en options à activer ou non ».
- **Besoin** : un champ qui propose des suggestions, où l'on peut aussi garder ce qu'on a tapé. Sans l'option, rien ne change.
- **Consommateur identifié** : la saisie en tableau (cadrage section 5), qui emploie aujourd'hui `input[lcInput]` avec un `<datalist>` natif.
- **Constat** : `value = model<T | null>` (`combobox.component.ts:196`) ; un texte hors liste n'a pas de `T`. Aujourd'hui, un texte sans proposition choisie laisse la valeur à `null` et affiche « Choisissez une proposition dans la liste » (`showHint`, ligne 324).
- **Taille** : tâche. **Angles** : architecture légère (contrat public du composant). Écran : rien de nouveau à dessiner. Sécurité : sans objet (le texte devient une valeur de l'application, qui la valide).

## 1. Solution
- **Entrée** `customValue = input<((text: string) => T) | null>(null)` : l'application dit comment fabriquer sa valeur à partir du texte tapé ; une seule entrée active l'option et fabrique la valeur. `null` (défaut) : comportement actuel inchangé. `customValue` n'est lue qu'au moment de l'événement, jamais dans un `computed` (une fonction écrite en ligne dans un gabarit ne pose donc pas de problème).
- **Une seule fonction de validation du texte** (`commitText`), appelée à la sortie du champ et à Entrée :
  1. texte coupé de ses espaces en tête et en fin ; vide : `null` (si la valeur n'est pas déjà `null`) ;
  2. égal (comparaison normalisée actuelle) à une seule proposition : cette proposition (règle actuelle `selectIfSingleMatch`, qu'elle remplace) ;
  3. sinon, option allumée : `customValue(texte)` ; option éteinte : rien (comportement actuel, aide affichée) ;
  4. annule la recherche en cours (`cancelPending()`) et ferme le panneau ;
  5. `selectionChange` n'est émis que si la clé `trackBy` change (pas de second émis pour blur puis Entrée sur le même texte).
- **Moments** :
  - sortie du champ (`blur`, Tab compris) : `commitText()` **puis** `touch.emit()` (Signal Forms valide au toucher et doit voir la nouvelle valeur) ;
  - Entrée **sans proposition active, panneau ouvert ou fermé** (option allumée) : `commitText()` dans le `keydown`, sans `preventDefault()`, l'envoi natif du formulaire suit.
- **Envoi du formulaire** : `model.set` est synchrone. Que l'événement `submit` voie déjà la valeur dans un `FormRoot` de Signal Forms est à **prouver en navigateur** (T0) ; si la propagation n'est pas synchrone, l'écart est écrit ici et la promesse retirée.
- **Proposition active** (option allumée) : aucune n'est active d'office (motif « sélection manuelle » de l'APG du W3C) : `initialActiveIndex` rend `-1` au lieu de `0` quand on a tapé (la branche « élément sélectionné » reste), et « Réessayer » n'est pas activé d'office après une erreur de recherche (ligne 584). Une proposition devient active par les flèches ou le survol ; Entrée la choisit alors. Conséquence voulue, écrite dans la JSDoc : Tab sans flèche garde le texte tapé, il ne prend plus la première proposition. Option éteinte : inchangé.
- **Panneau** (option allumée) : quand il n'y a rien à proposer, ni « Aucun résultat » affiché (`panelMessage` rend `null`) ni annoncé (`scheduleAnnouncement` se tait) ; aucune boîte vide n'est affichée et `aria-expanded` vaut `false`. Les messages « Recherche en cours », d'erreur et de longueur minimale restent.
- **Aide « Choisissez une proposition dans la liste »** : `showHint` exige `customValue() === null`. Un texte d'espaces seulement reste à l'écran avec une valeur `null`, sans aide (acceptable).
- **Mode asynchrone** : même règle. La correspondance exacte se fait sur les derniers résultats reçus, éventuellement périmés (comportement déjà présent, non corrigé ici).
- **Valeur posée par le code** absente de `options` (par exemple une valeur fabriquée relue) : le champ affiche `displayWith(valeur)` ; aucune proposition n'est marquée choisie.
- **Effacer** (bouton, Échap) : inchangé. `aria-autocomplete="list"` inchangé.
- **Contrat de l'application**, écrit dans la JSDoc : `displayWith(customValue(t))` doit rendre `t` (sinon le texte change sous les yeux), et `trackBy` doit donner une clé stable à une valeur fabriquée.
- **Limite connue** : poser un texte libre par Entrée n'est pas annoncé au lecteur d'écran (le champ garde le texte lu).
- Aucun libellé nouveau ; aucune couleur, taille ni durée.
- **Écarté** : `<datalist>` natif (rendu hors thème, pas de mode asynchrone) ; une ligne « Utiliser « … » » dans le panneau (non demandée).

## 2. Critères d'acceptation
- [x] **CA-1** : sans `customValue`, les tests existants de `lc-combobox` passent sans changement (aucun affaibli) ; en tapant, la première proposition est active d'office (vérifié à part).
- [x] **CA-2** : option allumée, taper « Autre » (hors liste) puis quitter le champ : `value` vaut `customValue('Autre')`, `selectionChange` émis une fois, le champ affiche `displayWith` de cette valeur, pas d'aide.
- [x] **CA-3** : option allumée, taper « Autre » puis Entrée, sans proposition active : même résultat que CA-2, que le panneau soit ouvert ou fermé (après Échap) ; l'événement n'est pas empêché (`defaultPrevented` faux).
- [x] **CA-4** : option allumée, taper le texte exact d'une proposition puis quitter le champ, et de même puis Entrée : la valeur est la proposition (même clé `trackBy`), pas une valeur fabriquée.
- [x] **CA-5** : option allumée, taper « Pa » : aucune proposition active (`aria-activedescendant` absent) ; flèche bas puis Entrée : la proposition active est choisie ; survol d'une proposition puis Entrée : celle-ci est choisie.
- [x] **CA-6** : option allumée, texte d'espaces seulement, quitter le champ : `value` vaut `null` ; « ␣Autre␣ » donne `customValue('Autre')`.
- [x] **CA-7** : option allumée, aucune proposition pour le texte : « Aucun résultat » ni affiché ni annoncé (minuteurs simulés au-delà de 500 ms), `aria-expanded` faux.
- [x] **CA-8** : option allumée en mode asynchrone, recherche en cours au moment de quitter le champ : la valeur fabriquée reste après la réponse tardive.
- [x] **CA-9** : option allumée en mode asynchrone, recherche en erreur : « Réessayer » n'est pas actif d'office ; Entrée pose le texte.
- [x] **CA-10** : option allumée, blur puis Entrée sur le même texte : un seul `selectionChange`.
- [x] **CA-11** : avec un vrai `[formField]` de Signal Forms, après la sortie du champ, le champ est touché et sa valeur est la valeur fabriquée.
- [x] **CA-12** (navigateur) : dans un `form[formRoot]`, taper « Autre » puis Entrée : le gestionnaire de `submit` lit la valeur fabriquée dans le modèle.
- [x] **CA-13** : valeur posée par le code, absente de `options` : le champ affiche `displayWith(valeur)`, aucune option `aria-selected="true"`.
- [x] **CA-14** : option éteinte, taper « Autre » puis quitter le champ : `value` reste `null` et l'aide s'affiche (comportement actuel).
- [x] **CA-15** : `npm run catalogue:check` passe ; story `name: 'Free text'` dans `Forms/Combobox`.

## 3. Tâches
- [x] **T0** (`qa-engineer`) : tests d'acceptation CA-1 à CA-15.
- [x] **T1** (`senior-developer`) : entrée, `commitText`, panneau, JSDoc, story, catalogue.

## 4. Relectures et écarts
- **v1, 2026-12-03, `architect`** : « tient avec corrections » ; portées en v2 : Entrée panneau fermé, une seule fonction de validation du texte, ordre valeur puis `touch`, envoi à prouver en navigateur, `initialActiveIndex` et « Réessayer » non actifs d'office, panneau vide et annonce tus, garde de `showHint`, consommateur nommé, lecture de `customValue` à l'événement, critères CA-9 à CA-13. Vérifié par la session : `aria-autocomplete="list"` (ligne 117), `setActiveItem(0)` après erreur (ligne 584).
- **Code, 2026-12-03, `code-reviewer`** : APPROUVÉ, deux remarques mineures ; la première (commentaire sur l'annulation de la recherche quand le panneau est déjà fermé) est portée, la seconde (forme du `if`) laissée. Vérifié par la session : 74 tests du composant, 989 tests de `forms` et `geo`, `catalogue:check`, suite navigateur `combobox-free-text` (CA-12 : le `submit` lit bien la valeur fabriquée). Non vérifié : WebKit, lecteur d'écran.
- **Livraison, 2026-12-04** : T0 et T1 faits, les critères ouverts sont prouvés. CA-12 : Chromium seulement. CA-15 : la story « Free text » existe, `catalogue:check` passe, axe vert en clair et en sombre par un lancement ciblé. Contrôle de livraison (`cadreur`, puis session) : chaque case cochée a une preuve, retrouvée dans les journaux des deux passes complètes de `npm run qa` toutes vertes à `91550db` (bancs navigateur, tests statiques, outils) ou dans un test Vitest lu (suite `unit` verte à ces deux passes). Une troisième passe à la même version a deux échecs : voir `2026-12-reste-a-faire-du-kit.md`, « Validation de fin de lot ».
  - Ajout hors spec, dans la même branche : `a99976c` puis `121db28`. La fermeture « au clic en dehors » juge maintenant l'endroit de l'appui (écouteur natif en capture) : depuis `b746513`, la liste se fermait au clic qui l'ouvrait quand le panneau recouvrait le champ. Trouvé par la suite `motion`, cinq tests unitaires ajoutés.
