# Spec : simplifications du kit, sans effet visible (J1g)

- **Statut** : Validée (2026-12-02)
- **Auteur** : session principale
- **Date** : 2026-12-02
- **ADR liés** : 0002 (CDK), 0008 (champ de date), 0011 (mouvement), 0013 (fusion par mode).
- **Source** :
  - audit du 2026-12-01, §5 et §8 (`rapport-audit.md`, recopié dans `copro-ticket/docs/audits/2026-12-01-audit-ui-kit-copro-ticket/` sur la branche de session) ;
  - audit de simplification de J1f-1 (spec `2026-12-kit-restructure-j1f1.md`, §13) ;
  - restes de J1e (spec `2026-12-corrections-audit-j1e.md`).
- **Spec sœur** : `copro-ticket/docs/specs/2026-12-simplifications-j1g.md` (front et back de l'application).

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** :
  - 2026-12-01 : « ensuite j'aimerai faire toute les correction proprement et pose des question si tu as des doutes »
  - 2026-12-02 : « Attend mais je pensais qu'on avait fait toute l'es simplfication », puis « Vas y » (J1g avant J1f-2).
- **Besoin en trois phrases** :
  - L'audit et la livraison de J1f-1 ont relevé du code recopié, du code mort et de la documentation fausse dans le kit.
  - J1g retire ce qui vaut la peine de l'être, sans changer ni le rendu ni le comportement.
  - Chaque retrait est protégé par un test qui existe déjà, ou qu'on écrit avant de toucher au code.
- **Décisions prises pendant le cadrage** :
  - 2026-12-02, utilisateur : périmètre « ciblé ». On prend ce qu'au moins un vérificateur de l'audit juge utile, les bugs latents et le code mort, et les restes de J1e et de J1f-1. Le reste se fait en passant, quand on touche le fichier.
  - 2026-12-02, utilisateur : J1g passe avant J1f-2.
  - 2026-12-02, session principale, sur relevé du code actuel : les points de la section « Écartés » (§3) ne sont pas faits, avec leur raison.
- **Taille** : Tâche (plusieurs petits changements indépendants).
- **Jalon** : J1g (kit). L'application suit dans la spec sœur.
- **Angles ouverts** :
  - [x] Architecture : deux exports publics retirés (ruptures franches, sans alias, décision du 2026-11-21), un contrôleur interne partagé entre les deux champs de date.
  - [ ] Écran : fermé. Aucun rendu ne change.
  - [ ] Sécurité et données : fermé.

## 1. Contexte et problème
- `lc-date-input` et `lc-date-range-input` recopient l'ouverture, la fermeture et le cycle de vie de leur panneau (UK-ARCH-3).
- Deux bases abstraites n'ont plus qu'une seule sous-classe depuis J1f-1 : `LcNumericInputBase` et `LcCodeSelectBase`. Elles restent exportées sans consommateur.
- `lcAnimationsEnd` garde une option `subtree` qu'aucun appelant ne passe (UK-ANIM-6).
- `lc-dialog` répète les mêmes déclarations CSS pour le titre et les actions de ses deux mises en page.
- Les stories QA de la famille date répètent 15 fois le même décorateur `LC_DATE_PICKER` (UK-ARCH-12 ; relevé du code actuel, l'audit en comptait environ 24).
- Plusieurs textes sont faux :
  - l'en-tête de `ui-angular.css` ;
  - la règle d'import `data` → `overlay` de CLAUDE.md (UK-ARCH-13) ;
  - quatre specs.

## 2. Objectifs
- **O1** : un contrôleur de panneau interne dans `calendar-overlay.ts`, partagé par les deux champs de date.
- **O2** : `LcNumericInputBase` est versée dans `LcNumberInputComponent`, et son export disparaît.
- **O3** : `LcCodeSelectBase` est versée dans `LcCodeSelectComponent`, et les exports `LcCodeSelectBase` et `LcCodedItem` disparaissent.
- **O4** : `lcAnimationsEnd` perd son option `subtree`, qu'aucun appelant ne passe. Son export ne change pas.
- **O5** : `dialog.component.css` regroupe les règles communes au titre, aux actions et à `:empty`.
- **O6** : un assistant de story `withDatePicker(mode)` remplace les décorateurs `LC_DATE_PICKER` recopiés.
- **O7** : documentation corrigée :
  - en-tête de `ui-angular.css` ;
  - CLAUDE.md (`data` → `overlay` : info-bulle des entonnoirs et feuille des filtres de `lc-data-table`) ;
  - `2026-11-mouvement-ios.md` (une ligne d'écart sur `subtree`) ;
  - `2026-11-composants-import-progressif.md:71` ;
  - `2026-12-reflet-rechargement.md:22` ;
  - CA-34b dans `2026-12-mouvement-v2.md` (lignes 3, 358 et 563 alignées sur la ligne 405) ;
  - une ligne d'écart dans la v2 pour la hauteur de la feuille à 92dvh (audit, §8 : « marge haute de la feuille passée en 92dvh sans écart noté »).

## 3. Hors périmètre (non-objectifs)
- **Écartés après relevé du code** (2026-12-02) :
  - renommer ou fusionner les fichiers QA de la famille date : les ids de stories changeraient, pour un gain de lisibilité seulement ;
  - retirer les imports CSS de ces stories : sous Vitest lancé seul, ce sont eux qui donnent leur CSS aux tests `play` ;
  - fusionner `lcAnimationsSettled` et `lcAnimationsEnd` : leurs filtres diffèrent ;
  - retirer `lcAnimationCount` : la règle statique `motion-reveal.static.test.mjs:93-102` interdit `getAnimations` dans `layout` ;
  - classe commune des panneaux CDK (`:is(.lc-menu-overlay, …)` recopié 7 fois) : 5 endroits dans 4 points d'entrée, une classe publique de plus, et un oubli ferait perdre l'animation sans bruit. À reprendre si un sixième panneau arrive ;
  - un seul gabarit pour les deux mises en page de `lc-dialog` : les branches diffèrent sur quatre points, et la fusion coûterait en lisibilité pour environ 6 lignes.
- **Déjà fait en J1f-1** : UK-ARCH-7 (rupture de 768 px écrite de six manières), UK-ARCH-9 (dialogue et tiroir).
- **Jugés « non » par les deux vérificateurs de l'audit** : UK-ARCH-4, 6, 8, 10, 11 et 14, UK-TAB-12, UK-ANIM-7 et 8.
- **« À discuter » sans bug ni code mort** : UK-ARCH-1 (effet de `lc-data-table`), UK-ARCH-5 (état de `lc-table` et `lc-tree-table`), UK-ARCH-15 (`run()` des transitions de page), UK-ARCH-16 (composants sans usage visible). On les fera en passant.
- J1f-2 : écrans, ajouts au kit qui suppriment les contournements de copro-ticket.

## 4. Utilisateurs et cas d'usage
- Développeurs du kit et de ses consommateurs : moins de code à lire et à garder en phase.
- copro-ticket n'utilise aucun des exports retirés (relevé du 2026-12-02) : aucune correction côté application, mais son contrôle complet tourne avec le kit simplifié.

## 5. Solution proposée
### 5.1 Vue d'ensemble
- **O1** :
  - `calendar-overlay.ts` gagne un contrôleur non exporté par `public-api`. Il porte `overlayRef`, le panneau, `isOpen`, `open()`, `toggle()`, `close(restore)`, la libération à la destruction, et l'effet qui ferme le panneau quand le champ devient inactif.
  - `open()` reste appelé par le gabarit (`aria-expanded`) et par la saisie au clavier.
  - Chaque composant lui passe un seul objet d'options :
    - l'origine du panneau, sous forme de fonction (`this.host` d'un côté, `this.group().nativeElement` de l'autre) ;
    - le bouton ;
    - `configure(panel, first)`, qui pose le mode et les abonnements la première fois, puis synchronise ;
    - le signal « inerte ».
  - `choose` reste dans chaque composant. `createCalendarOverlay` devient privée au fichier : le contrôleur est son seul appelant.
  - Le contrôleur est créé dans les deux modes. `Overlay` n'est injecté qu'à la première ouverture, comme aujourd'hui, donc rien de plus en mode natif. Le retour anticipé de `date-input.component.ts:178` disparaît.
- **O2** :
  - les membres abstraits deviennent les `computed` actuels ; le gabarit et l'hôte passent en ligne ;
  - `numeric-input-base.ts` est supprimé ;
  - `inputId` garde son défaut `lcUniqueId('number')`.
- **O3** :
  - `code-select-base.ts` est versé dans `LcCodeSelectComponent`, typé `LcRegion | LcDepartment` ;
  - le `queueMicrotask` du chargement reste, car `level` n'est pas encore posé dans le constructeur ;
  - `LcGeoFieldBase` reste : commune et adresse en héritent.
- **O4** : `lcAnimationsEnd` appelle `getAnimations({ subtree: true })`, sans paramètre `options`. La valeur par défaut était déjà `true` : le comportement ne change pas.
- **O5** : sélecteurs groupés (`.lc-dialog__title, .lc-drawer__title`, etc.). Le panneau latéral garde à part ce qui lui est propre : `position: sticky`, `inset-block-end`, `flex: none` et le filet. Les classes ne changent pas.
- **O6** : `withDatePicker(mode)` dans `.storybook/story-helpers.ts`. Les titres, exports et ids de stories ne changent pas.
- **O7** : textes seulement.

### 5.2 Modèle de données
Aucun.

### 5.3 API / interfaces
Ruptures, signalées par `BREAKING CHANGE` dans les commits :
- `LcNumericInputBase` n'est plus exporté par `@lionelcointot/ui-angular/forms` ;
- `LcCodeSelectBase` et le type `LcCodedItem` ne sont plus exportés par `@lionelcointot/ui-angular/geo` ;
- `lcAnimationsEnd` (marqué `@internal`) n'accepte plus de paramètre `options`.

Aucun sélecteur, aucune entrée, aucune sortie, aucune classe CSS, aucun jeton ni aucun id de story ne change.

### 5.4 Interface utilisateur
Pas d'impact UI.

## 6. Cas limites et gestion des erreurs
- **O1** :
  - un champ qui devient `disabled` ou `readonly` pendant que le panneau est ouvert le ferme sans voler le focus, pour les deux champs ;
  - une réouverture pendant le fondu de fermeture reprend le même panneau ;
  - en mode natif, aucune surcouche n'est créée.
- **O3** : le chargement part toujours après la pose des entrées, comme aujourd'hui.

## 7. Sécurité, performance, observabilité
Sans objet. Le poids des points d'entrée `forms` et `geo` baisse un peu, sans exigence chiffrée.

## 8. Alternatives envisagées
- **O1, une classe de base commune aux deux champs** : rejetée. Les champs n'ont ni la même valeur ni la même origine de panneau, et l'ADR 0013 garde ces deux composants séparés.
- **O2 et O3, garder les bases « pour un futur format »** : rejeté. Une nouvelle famille de valeurs donne un nouveau composant, pas une sous-classe (ADR 0013).

## 9. Plan de test
Plan de `qa-engineer`, 2026-12-02.
- **Principe** : tous les tests ajoutés en T0 sont verts sur main et le restent (caractérisation). Aucun rouge attendu dans le kit.
- **O1**, tests côté période, calqués sur ceux du champ simple (`date-input-panel.spec.ts:116,203,236,250`) :
  - un second clic sur le bouton referme le panneau ;
  - une réouverture pendant le fondu reprend le panneau ;
  - le panneau ouvert se ferme quand le champ passe à `disabled` ou `readonly`, sans voler le focus ;
  - détruire le champ panneau ouvert détruit le panneau ;
  - un champ `disabled` dès la création ne s'ouvre pas ;
  - un champ simple puis un champ période ouverts l'un après l'autre : le comportement de main est relevé en T0 et gardé.

  Ils s'ajoutent aux tests existants : `date-input-panel.spec.ts`, `date-range-input.component.spec.ts`, `date-range-input.acceptance.spec.ts` (CA-29, CA-39), la caractérisation du mode natif de `date-input.component.spec.ts`, et la suite navigateur motion (date et période).
- **O2, O3** : `number-input.component.spec.ts`, `number-input.acceptance.spec.ts`, `code-select.spec.ts`, `code-select-level.acceptance.spec.ts`, `signal-forms.spec.ts`, le catalogue (`generate-catalogue.acceptance.test.mjs`, CA-6).
- **O4** : l'espion de `getAnimations` vérifie l'argument `{ subtree: true }` exactement (les animations des descendants sont attendues).
- **Tests statiques** (`tools/qa/`, écrits en T0) :
  - `LcNumericInputBase`, `LcCodeSelectBase` et `LcCodedItem` absents des `public-api` et des `.d.ts` du build ;
  - `date-input.component.ts` et `date-range-input.component.ts` ne déclarent ni `toggle`, ni `close`, ni `overlayRef` ;
  - `dialog.component.css` : chaque déclaration commune (titre, actions, `:empty`) dans un seul bloc ;
  - aucun `provide: LC_DATE_PICKER` dans les `*.stories.ts`, hors `.storybook/story-helpers.ts`.
- **O5, rendu** : un script Chromium lit les styles calculés du titre, des actions et du pied vide, pour le dialogue centré et le panneau latéral, avant et après ; les valeurs sont égales. `overlays-motion` sous Chromium garde les mêmes critères.
- **Sans effet visible, à coût mesuré** : `npm run qa --only` sur `motion` et `overlays-motion`, sous Chromium et WebKit, comparé à la liste des rouges de main enregistrée en T0. Un rouge nouveau ne se tranche pas par relance : il se compare à main.
- **Sans affaiblissement** : en T0 puis en fin de lot, listes triées des titres Vitest (`--reporter=json`, champ `fullName`), des ids de stories (`dist/storybook/index.json`) et des étiquettes de `criteres.json`, rangées dans le dossier de session ; le `diff` n'a aucune ligne en moins. Aucun `skip` ni `only`.

## 10. Critères d'acceptation
- [x] **CA-1 (O1)** : les tests de panneau des deux champs passent, y compris les nouveaux côté période. Le test statique prouve que `toggle`, `close` et `overlayRef` ne sont plus déclarés dans les deux composants. `calendar-overlay` n'exporte toujours rien par `public-api` (CA-39). En mode natif, aucune surcouche n'est créée (caractérisation de `date-input.component.spec.ts`).
- [x] **CA-2 (O2, O3)** : `numeric-input-base.ts` et `code-select-base.ts` n'existent plus ; le test statique des exports passe. Les tests de `lc-number-input` et `lc-code-select` passent sans changement de titre. Le catalogue est à jour.
- [x] **CA-3 (O4)** : le test de l'argument `{ subtree: true }` passe ; `lcAnimationsEnd` n'a plus de paramètre `options` ; les cas de `detach-animated.spec.ts` relevés en T0 passent tous.
- [x] **CA-4 (O5)** : le test statique du CSS du dialogue passe. Les styles calculés du titre, des actions et du pied vide sont égaux avant et après, dans les deux mises en page. Les tests du dialogue passent, et `overlays-motion` sous Chromium garde les mêmes critères, tous verts.
- [x] **CA-5 (O6)** : le test statique ne trouve aucun `provide: LC_DATE_PICKER` hors de `withDatePicker`. La liste des ids de stories est identique avant et après.
- [x] **CA-6 (O7)** : les textes listés en O7 sont corrigés ; `entrypoint-imports.test.mjs` (CA-P7) passe.
- [x] **CA-7 (non-régression)** : `npx ng test ui-angular --watch=false`, `npm run build`, `catalogue:check`, `node --test tools/qa/*.test.mjs` et `build-storybook` sont verts. `npm run qa --only` motion et overlays-motion, sous Chromium et WebKit : aucun rouge en plus de la référence de main.
- [ ] **CA-8 (consommateur)** : `scripts/check.sh` de copro-ticket est vert avec ce kit.
- [x] **CA-9** : les listes de titres de tests, d'ids de stories et d'étiquettes de `criteres.json` n'ont aucune ligne en moins ; aucun `skip` ni `only` n'est ajouté.

## 11. Découpage en tâches
Branche `chore/kit-simplifications-j1g`, une PR, fusionnée avant celle de copro-ticket.
- [x] **T0** (`qa-engineer`) : références de main (titres de tests, ids de stories, `criteres.json`, styles calculés du dialogue, rouges de `motion` et `overlays-motion` sous Chromium et WebKit) ; tests de panneau côté période ; test `subtree` ; tests statiques du §9.
- [x] **T1** : O1, contrôleur de panneau (M, CA-1).
- [x] **T2** : O2 et O3, bases à une sous-classe (S, CA-2).
- [x] **T3** : O4 et O5 (S, CA-3, CA-4).
- [x] **T4** : O6 et O7 (S, CA-5, CA-6).

## 12. Risques et questions ouvertes
- **Risques** :
  - O1 touche l'ordre d'initialisation des deux champs de date ; les tests de panneau et la suite motion le couvrent ;
  - les consommateurs absents de cette machine (finance-*, simulateur) ne sont pas vérifiables ici : s'ils utilisent une des bases retirées, ils casseront à leur mise à jour. C'est voulu et signalé par les `BREAKING CHANGE`.
- **Questions ouvertes** : aucune.

## 13. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|
| 2026-12-02 | `cadreur` | cadrage et spec | ÉCARTS | Retenus : retrait de l'export de `lcAnimationsEnd` abandonné (non demandé) ; source de la ligne 92dvh citée ; chiffre du décorateur précisé ; UK-ARCH-7 noté fait en J1f-1 ; ordre des PR écrit. |
| 2026-12-02 | `qa-engineer` | plan de test | FAIT | Plan intégré au §9 ; trois tests de panneau de plus côté période ; tests statiques et styles calculés pour les CA « une seule fois » ; listes avant et après. |
| 2026-12-02 | `architect` | conception | À REVOIR | Retenus : le test `subtree` est une caractérisation (la valeur par défaut était déjà `true`) ; contrôleur créé dans les deux modes, `Overlay` toujours paresseux, un seul objet d'options, `createCalendarOverlay` privée ; consommateurs absents de la machine écrits comme non vérifiables. |
| 2026-12-02 | `code-reviewer` | code livré | APPROUVÉ AVEC RÉSERVES | Retenus (361941f) : champ `panel` renommé `calendar` ; commentaire du retour du mode natif ; « Comportement commun » corrigé ; en-tête de `ui-angular.css` vers une section de spec ; pied `BREAKING CHANGE` de `lcAnimationsEnd`. |
| 2026-12-02 | `qa-engineer` | vérification | GO | Toutes les suites vertes, 0 titre, id ou étiquette en moins ; `check.sh` de copro-ticket vert ; réserve WebKit (écarts 5 et 6). |
| 2026-12-02 | `cadreur` | livraison | ALIGNÉ | Aucun oubli ni ajout hors périmètre ; écarts ci-dessous. |
| 2026-12-02 | `code-reviewer` | audit de simplification | FAIT | Retenus (40c413e) : marqueurs « rouge sur main » retirés des tests de T0, cast inutile de `lc-code-select`. Reportés : tests du contrôleur de panneau paramétrés sur les deux champs ; `export` de `CalendarPanelOptions` (interne, sans effet). |

**Écarts constatés à l'implémentation** :
1. `date-input.component.ts` garde `if (!this.isCalendar) return;`, contrairement au §5.1 : il protège `afterRenderEffect(selectActive)` (le masque et `entry` n'existent qu'en mode calendrier) et les avertissements du mode calendrier. Le contrôleur de panneau n'est plus derrière ce retour, et CA-1 n'en dépend pas.
2. CA-5 : 24 occurrences de `provide` migrées, pour les 15 décorateurs comptés au §1.
3. O7 : la ligne 323 de `mouvement-v2.md` est aussi alignée (oubli de listage).
4. Le pied `BREAKING CHANGE` du retrait de l'option de `lcAnimationsEnd` est dans le commit de retouche 361941f, pas dans b3d5eca qui porte le changement ; release-please le lit quand même.
5. CA-7 sous WebKit : `motion` est instable sur main (référence 33 rouges, main rejoué 32, tête 36 puis 35, famille « CA-7/20 entrée pop » variable). La comparaison s'est faite par familles de rouges, pas par listes ; aucune famille nouvelle. Reporté en J2 avec les autres tests instables.
6. « CA-8a fermeture pendant l'entrée » (date et période, zone d'O1) est rouge sur la tête (passe 2) et sur main rejoué, absent de la référence T0 : instable des deux côtés, à suivre en J2.
7. Le §9 annonçait « aucun rouge attendu » : les tests statiques de CA-1, CA-2, CA-4 et CA-5 étaient rouges sur main par construction (critères de structure), verts après T1 à T4.
8. Le rouge Chromium « CA-2 reduced `lc-table` » de la première passe est absent de la seconde et rouge sur main sous WebKit ; le lot ne touche pas `lc-table`.
9. Les specs historiques citent encore les bases retirées (`2026-11-geographie-curseur-combobox.md:354`, `2026-11-catalogue-composants.md:187`, `2026-11-catalogue-pour-agents.md:83`) : états passés, laissés tels quels.
10. Les consommateurs absents de la machine (finance-*, simulateur) ne sont pas vérifiés (§12).
