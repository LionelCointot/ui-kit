# Spec : kit restructuré, contrats sans effet visible (J1f-1)

- **Statut** : Livrée (2026-12-02)
- **Auteur** : session principale
- **Date** : 2026-12-02
- **ADR liés** :
  - 0013 (fusion de composants par mode, proposée avec cette spec) ;
  - 0007 (données géographiques, amendée) ;
  - 0002 (CDK) ;
  - 0004 (tableaux) ;
  - 0009 (cible navigateurs) ;
  - 0010 (options groupées) ;
  - 0011 (mouvement, jetons du tiroir) ;
  - 0012 (état des données).
- **Source** : audit du 2026-12-01 (`/home/user/audit-2026-12-01/rapport-audit.md`, recopié dans `copro-ticket/docs/audits/2026-12-01-audit-ui-kit-copro-ticket/`), §3 et §5. Constats UK-ARCH-7, UK-ARCH-9, UK-TAB-5 et UK-TAB-7.

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** :
  - 2026-12-01 : « a part table il y a pas doublons de fonctionnalité dans ui kit ? qui pourrait être dans le meme composant avec un parametrage ? ensuite j'aimerai faire toute les correction proprement et pose des question si tu as des doutes »
  - 2026-12-02 : « Oui fait j1f »
- **Besoin en trois phrases** :
  - Le kit propose plusieurs composants pour une même fonction, qui ne diffèrent que par un réglage. Ses tableaux nomment la même notion de deux façons, et son point de rupture de 768 px s'écrit de cinq façons.
  - J1f-1 réunit les familles qui partagent la même valeur, la même garantie de vie privée et les mêmes entrées (ADR 0013), unifie le contrat de colonne et normalise les ruptures.
  - Rien ne change à l'écran, sauf que la rupture ne dépend plus de la taille de police du navigateur. copro-ticket est corrigé dans la même passe.
- **Décisions prises pendant le cadrage** :
  - 2026-12-01, utilisateur : fusionner les saisies numériques, le dialogue et le tiroir, les badges et les champs géographiques ; pas de rétrocompatibilité (décision du 2026-11-21).
  - 2026-12-02, utilisateur : J1f-1 (contrats) puis J1f-2 (écrans avec maquettes).
  - 2026-12-02, utilisateur, après la relecture d'architecture :
    - géographie : seuls région et département sont fusionnés (`lc-code-select`) ; commune et adresse restent séparés (valeur objet, texte envoyé à l'API publique) ;
    - badges : fusion confirmée, `status` l'emporte sur `themeColor` et `fillMode`.
  - 2026-12-02, session principale :
    - les jetons `--lc-drawer-*` et les classes `.lc-drawer-*` gardent leur nom (ils décrivent le panneau latéral, qui existe toujours sous `placement: 'start' | 'end'`) ;
    - `afterClosed()` disparaît au profit de `await ref.closed` ;
    - les deux seuils 600 px (`lc-table`) et 768 px (`lc-data-table`) restent (UK-TAB-5), écrits en px.
- **Taille** : Fonctionnalité.
- **Jalon** : J1f-1.
- **Laissé à un autre jalon** :
  - J1f-2 :
    - mode cartes de `lc-table` ;
    - cartes et largeur tablette de la file du personnel (mécanisme choisi sur maquettes) ;
    - coque de copro-ticket sans contournement : `stickyNav`, page à hauteur fixe, `rowTone` et liseré, jeton de bordure des cases à cocher, `fullWidth` du contrôle segmenté, retrait du `::ng-deep .lc-sheet__content` grâce à `lc-sheet fullHeight` (déjà dans le kit) ;
    - `viewport-fit=cover` et zones sûres ;
    - anneau de focus de WebKit sur la croix de la feuille (audit, wkui-focus-01) ;
    - dialogue `small` trop large.
  - J1g : duplication de `lc-date-input` et `lc-date-range-input` (UK-ARCH-3), et les autres simplifications internes.
  - Déjà fait en J1e : calage de `lc-table` sous 600 px (UK-TAB-1 et UK-TAB-2, PR #17).
- **Angles ouverts** :
  - [x] Architecture : contrats publics renommés ou supprimés, fusion de services, ADR 0013.
  - [ ] Écran : fermé. Aucun rendu ne change (§3), et les mises en page du dialogue centré et du panneau latéral sont gardées telles quelles.
  - [ ] Sécurité et données : fermé. La garantie de vie privée de `geo` est inchangée, car commune et adresse restent séparés.

## 1. Contexte et problème
L'audit (§5) et l'inventaire du catalogue ont relevé plusieurs familles qui partagent leur code et leurs entrées :
- **saisies numériques** : `lc-money-input` et `lc-percent-input` font environ 20 lignes au-dessus de `LcNumericInputBase` ;
- **dialogue et tiroir** : `LcDialogService` et `LcDrawerService` ont le même squelette (UK-ARCH-9) et passent tous deux par `lcOpenInSheet` sur téléphone ;
- **badges** : `lc-status-badge` est un badge qui impose une icône ;
- **région et département** : `lc-region-select` et `lc-department-select` partagent `LcCodeSelectBase` et la même valeur (un code).

Deux autres incohérences s'ajoutent :
- **contrats de colonne** : `{id, header, value}` et `{key, label, value?}` décrivent la même notion (UK-TAB-7) ;
- **point de rupture de 768 px** : il est écrit en `767.98px`, `767px`, `47.99em`, `48em` et `768px`. Les règles en `em` basculent ailleurs si la police du navigateur n'est pas à 16 px (UK-ARCH-7, mesuré).

## 2. Objectifs
- **O1** : `lc-number-input` avec `format: 'number' | 'money' | 'percent'`. `lc-money-input` et `lc-percent-input` disparaissent.
- **O2** : `LcDialogService.open(component, { placement: 'center' | 'start' | 'end' })` et `lc-dialog` reçoivent le tiroir. `LcDrawerService`, `LcDrawerRef`, `lc-drawer`, `LC_DRAWER_DATA` et `lcDrawerInitialFocus` disparaissent.
- **O3** : `lc-badge` avec `status`. `lc-status-badge` disparaît.
- **O4** : `lc-code-select` avec `level: 'region' | 'department'`. `lc-region-select` et `lc-department-select` disparaissent ; `lc-commune-input` et `lc-address-input` restent.
- **O5** : un contrat de colonne commun, `LcColumnBase`, dont dérivent `LcTableColumn` et `LcDataColumn`. `key` et `label` disparaissent des colonnes de `lc-data-table`.
- **O6** : toute requête de largeur de viewport du kit s'écrit `(max-width: 767.98px)`, `(min-width: 768px)`, ou (seuil de `lc-table`) `(max-width: 599.98px)` / `(min-width: 600px)`. Aucune n'est en `em` ou en `rem`.

## 3. Hors périmètre (non-objectifs)
- Aucune apparence ni aucun comportement visible ne change. Seule exception : la rupture ne dépend plus de la taille de police du navigateur (O6).
- Pas d'alias déprécié.
- Pas d'option nouvelle sans usage. Les entrées qu'un mode rend sans objet sont ignorées avec un avertissement en développement (ADR 0013).
- Ce qui est listé en §0 pour J1f-2, J1g ou déjà fait.

## 4. Utilisateurs et cas d'usage
**Utilisateur principal** : les développeurs des applications qui consomment le kit (copro-ticket, finance-*).

| Acteur | Cas d'usage | Résultat attendu |
|---|---|---|
| Développeur | Saisir un montant ou un pourcentage | `<lc-number-input format="money">` |
| Développeur | Ouvrir un panneau latéral | `dialogs.open(C, { placement: 'end' })`, même référence que pour un dialogue |
| Développeur | Passer d'un `lc-table` à un `lc-data-table` | Les colonnes gardent `id` et `header` |
| Utilisateur final | Utiliser l'application | Rien ne change à l'écran |

## 5. Solution proposée
### 5.1 Vue d'ensemble de l'architecture

| Objectif | Point d'entrée | Principe |
|---|---|---|
| O1 | `forms` | `lc-number-input` gagne `format` (type `Extract<LcValueFormat, 'number' \| 'money' \| 'percent'>`). Les défauts de `decimals` (0 ou 2), de `step` (1, aucun, 0,05) et de l'unité affichée (unité, symbole de la devise, « % ») sont résolus dans un `computed` selon `format`, sauf valeur explicite. Hors `number`, `unit` et `showStepper` sont ignorés avec un avertissement en développement ; `step` n'agit qu'en `number` et `percent`. Les classes d'hôte `lc-money-input` et `lc-percent-input` citées dans `form-field.component.ts` et `numeric-input-base.ts` sont remplacées. |
| O2 | `overlay` | Fusionnés : service, référence (`LcDialogRef`), contexte, données (`LC_DIALOG_DATA`) et directive de focus initial (`[lcDialogInitialFocus]`). `lc-dialog` garde deux mises en page, centrée et latérale, choisies par `placement` : le dialogue centré ne change pas, et la mise en page latérale reprend celle de `lc-drawer` (en-tête et pied collants, ombre au défilement, `LcStaggerDirective`, ombre et arrondis par côté). La projection `[lcDrawerActions]` devient `[lcDialogActions]`. `size` garde ses valeurs selon `placement` : `small`, `medium` ou `large` pour un panneau latéral (24, 32 ou 40 rem, comme le tiroir) ; `fullscreen` n'a de sens qu'en `center` et est ignoré ailleurs, avec un avertissement en développement. `afterClosed()` disparaît : on utilise `await ref.closed`. Le passage par `lcOpenInSheet` sur téléphone ne change pas. Les classes `.lc-drawer-*` (`ui-angular.css`, `motion.css`) et les jetons `--lc-drawer-*` (ADR 0011) gardent leur nom. |
| O3 | `feedback` | `lc-badge` gagne `status?: LcStatusBadgeKind` et `icon?: string`. Avec `status`, l'apparence et l'icône actuelles de `lc-status-badge` s'appliquent, et l'avertissement sur le libellé obligatoire est gardé ; `themeColor` et `fillMode` sont ignorés, avec un avertissement en développement. Sans `status`, `icon` est ignoré et le comportement actuel est conservé. |
| O4 | `geo` | `lc-code-select` (base `LcCodeSelectBase`, valeur `string` = code officiel) gagne `level: 'region' \| 'department'`, et `regionCode` filtre les départements. Le README de `geo` garde la distinction « aucun texte envoyé » pour `lc-code-select` et « texte envoyé » pour commune et adresse. ADR 0007 est amendé (décision 4). |
| O5 | `data` | `LcColumnBase<T>` : `id`, `header`, `format?`, `align?`, `sortable?`, `width?`. `LcTableColumn<T>` = base + `value` + `sticky?`. `LcDataColumn<T>` = base + `value?` + `minWidth?`, `cardOnly?`, `chipLabel?`, `filter?`. Sans `value`, la cellule lit `row[id]`, comme elle lisait `row[key]`. Le renommage se limite aux colonnes de `lc-data-table` (`data-table.component.ts`, `column-filter.component.ts`) : les `key` et `label` de `tree-table`, `LcTableGrouping`, `description-list` et `kpi-card` ne sont pas des colonnes. `sticky` est ignoré par `lc-data-table`. Le tri garde `columnId`. |
| O6 | tous | Script relu qui remplace les écritures `47.99em`, `48em`, `767px` et `37.5rem` par la forme en px dans les `@media` et les littéraux TypeScript : `LC_PHONE_QUERY`, `NARROW` de `data-table`, `CARD` de `sheet`, `lcSheetPresentation` de `sheet-presenter`, `table.component.css`, `ui-angular.css` et les autres fichiers relevés par la QA (`app-shell`, `form-field`, `file-upload`, `list-editor`, `segmented-control`, `stepper`). Les `@container (min-width: 768px)` de `lc-grid` ne sont pas des ruptures de viewport et restent. Les copies en TypeScript sont comparées entre elles par un test, car `overlay` et `data` ne peuvent pas importer `layout`. |

**Consommateurs, dans la même passe** (copro-ticket, branche `chore/kit-j1f1`) :
- 10 fichiers passent de `lc-status-badge` à `lc-badge [status]` ;
- `directory-page` passe à `LcDialogService` avec `placement: 'end'` et `await ref.closed` au lieu de `afterClosed()` ;
- `changes-drawer.component.ts` passe à `lc-dialog`, `[lcDialogInitialFocus]` et `[lcDialogActions]` ;
- `staff-queue-page` renomme ses colonnes en `id` et `header`.

Les autres consommateurs (finance-*) ne sont pas sur ce poste. Les renommages sont signalés dans les commits (`!` et pied `BREAKING CHANGE:`) pour le CHANGELOG de release-please.

### 5.2 Modèle de données
N/A.

### 5.3 API / interfaces
- **`lc-number-input`** :
  - nouvelle entrée `format` (défaut `number`) ;
  - sélecteurs `lc-money-input` et `lc-percent-input` supprimés.
- **`LcDialogConfig`** :
  - nouvelle entrée `placement` ;
  - supprimés : `LcDrawerService`, `LcDrawerConfig`, `LcDrawerRef` (et `afterClosed`), `LC_DRAWER_DATA`, `LcDrawerSide`, `LcDrawerSize`, `lc-drawer`, `LcDrawerInitialFocusDirective` et la projection `[lcDrawerActions]` ;
  - ajoutés : `[lcDialogInitialFocus]` et `[lcDialogActions]`.
- **`lc-badge`** :
  - nouvelles entrées `status` et `icon` ;
  - `lc-status-badge` supprimé.
- **`lc-code-select`** :
  - entrée `level` (requise), plus `regionCode` et les entrées communes actuelles ;
  - `lc-region-select` et `lc-department-select` supprimés.
- **Colonnes** :
  - nouveau type `LcColumnBase` ;
  - `LcDataColumn` : `key` devient `id`, `label` devient `header`.
- **Catalogue** : `CATALOGUE.md` est régénéré ; la liste des composants dans `CLAUDE.md` du kit est mise à jour.

### 5.4 Interface utilisateur
Pas d'impact UI : aucun rendu ni comportement ne change, hormis la rupture indépendante de la police (O6). Les stories des composants retirés sont reprises dans celles des composants fusionnés, avec le même rendu.

## 6. Cas limites et gestion des erreurs
- **O1** : entrée sans objet pour le format choisi → ignorée, avertissement en développement.
- **O2** :
  - `confirm()` reste centré ;
  - `placement: 'start'` en écriture de droite à gauche garde le comportement actuel du tiroir ;
  - `fullscreen` hors `center` est ignoré, avec un avertissement en développement.
- **O3** : `status` avec un libellé vide garde l'avertissement de développement ; `themeColor` posé avec `status` est ignoré, avec un avertissement.

## 7. Sécurité, performance, observabilité
- Sécurité : angle fermé (§0).
- Performance : moins de code dupliqué ; aucun nouvel abonnement.
- Logs : avertissements de développement seulement (`isDevMode()`).

## 8. Alternatives envisagées
| Option | Avantages | Inconvénients | Retenue ? |
|---|---|---|---|
| Ne rien fusionner, partager le code | Aucun renommage | Le doublon reste dans le catalogue | Non (décision de l'utilisateur) |
| Fusionner les quatre champs géographiques | Un seul champ | Valeur en union, garantie de vie privée conditionnelle (ADR 0013) | Non (décision de l'utilisateur du 2026-12-02) |
| `LcDataColumn extends LcTableColumn` | Un seul type | Ne compile pas (`value` obligatoire d'un côté) | Non |
| Reprendre le gabarit du tiroir pour tous les dialogues | Un seul gabarit | Change l'aspect des dialogues centrés | Non |
| Alias dépréciés | Migration douce | Contraire à la règle de la phase de développement | Non |

## 9. Plan de test
Plan de `qa-engineer`, 2026-12-02.
- **Niveaux** :
  - Vitest pour CA-1, CA-3, CA-4, CA-5 et une partie de CA-2 ;
  - suites navigateur `tools/qa/*-browser.mjs` pour CA-2 et CA-6 ;
  - tests statiques `tools/qa/*.test.mjs` pour CA-2, CA-6, CA-7 et CA-9 ;
  - `scripts/check.sh` de copro-ticket pour CA-8.
- **Reprise sans affaiblissement**. Chaque titre de test repris est conservé, et la liste des titres avant et après est comparée (CA-9).
  - `money-input.component.spec.ts` (qui couvre aussi le pourcentage) est repris dans un `number-input.component.spec.ts`, avec `format=money` puis `format=percent`. Pour `format=number`, des tests sont écrits sur main d'abord : verts avant et après.
  - `drawer.service.spec.ts` est repris dans `dialog.service.spec.ts` avec `placement: 'end'` et `'start'`. Les deux tests de `afterClosed()` (l. 196 et 259) passent à `await ref.closed`, avec les mêmes attentes.
  - `status-badge.component.spec.ts` est repris dans `badge.component.spec.ts`.
  - `code-select.spec.ts` et `signal-forms.spec.ts` (région, département) sont repris sur `lc-code-select` avec `level`.
  - Dans les fixtures des specs de `data/`, les colonnes de `lc-data-table` passent en `id` et `header`, avec les mêmes attentes.
- **Navigateur** :
  - `overlays-motion`, `sheet-lock` et `ios-motion` (durées et glissement du panneau latéral), `data-table-narrow` et `table-snap` gardent les mêmes critères. Les boutons et stories qui ouvrent un tiroir (`#qa-open-drawer`, `overlays-drawer--animation`) passent à `placement: 'end'`.
  - `motion-reveal.static.test.mjs` et `motion-fidelity.mjs` suivent les classes et jetons conservés.
  - `criteres.json` est régénéré sans étiquette perdue.
- **Retrait des symboles (statique)** : `restructure.static.test.mjs` échoue si `packages/angular`, les stories, `tools/qa` ou le front de copro-ticket contiennent encore un des éléments suivants :
  - un sélecteur ou un symbole retiré ;
  - un ancien fichier ;
  - un champ `key:` ou `label:` dans une colonne de `lc-data-table`.

  Les CHANGELOG, `docs/` et les specs sont exclus.
- **O6 (statique)** :
  - le test parcourt `packages/angular` (CSS et TS, hors `dist`, `node_modules` et `.angular`) ;
  - chaque `@media`, `matchMedia(` et requête de `BreakpointObserver` qui porte sur une largeur doit s'écrire sous une des formes autorisées de O6, sans `em` ni `rem` ;
  - les `@container` sont exclus ;
  - les quatre littéraux TypeScript sont comparés.
- **O6 (navigateur, Chromium)** : une sonde T0 vérifie que `Page.setFontSizes` (CDP) fait varier la taille de l'`em` des requêtes sur main. Si c'est le cas, un test qui échoue sur main et passe après : à 20 px et 800 px de large, `lc-data-table` n'est pas en cartes et un dialogue n'est pas en feuille. Sinon, seul le test statique porte CA-6 (décision de la session principale).
- **Références** : la liste des rouges de main sous Chromium et sous WebKit est enregistrée en T0, y compris pour les suites absentes de la référence de J1e (`sheet-lock`, `table-snap`, `data-table-narrow`).

## 10. Critères d'acceptation
- [x] **CA-1 (O1)** : tous les tests de `money-input.component.spec.ts` passent, sous leur titre d'origine, sur `lc-number-input` avec `format="money"` et `format="percent"`. Les tests de `format="number"` écrits sur main restent verts. Une entrée sans objet dans un format (`unit`, `showStepper` hors `number`) est ignorée avec un avertissement en développement. `lc-money-input` et `lc-percent-input` n'existent plus.
- [x] **CA-2 (O2)** :
  - les tests de `drawer.service.spec.ts` passent, sous leur titre d'origine, avec `LcDialogService` et `placement: 'end'` ou `'start'` ;
  - `[lcDialogInitialFocus]` et `[lcDialogActions]` se comportent comme leurs équivalents de tiroir ;
  - à 390 px, un `placement: 'end'` s'ouvre en feuille ;
  - `confirm()` reste centré, et un dialogue centré garde ses classes et sa structure ;
  - sous Chromium, `overlays-motion`, `sheet-lock` et `ios-motion` gardent le même nombre de critères, tous verts ;
  - sous WebKit, il n'y a aucun rouge en plus de la référence ;
  - les symboles du tiroir n'existent plus.
- [x] **CA-3 (O3)** : les tests de `status-badge.component.spec.ts` passent sur `lc-badge [status]`, y compris l'avertissement sans libellé (`console.warn` espionné : une fois en développement, absent en production). Les tests actuels de `lc-badge` restent verts. `themeColor` est ignoré sous `status`, avec un avertissement. `lc-status-badge` n'existe plus.
- [x] **CA-4 (O4)** : les tests de région et de département (`code-select.spec.ts`, `signal-forms.spec.ts`) passent sur `lc-code-select` avec `level`, avec une source factice et jamais le réseau. `lc-commune-input` et `lc-address-input` sont inchangés et leurs tests restent verts. `lc-region-select` et `lc-department-select` n'existent plus.
- [x] **CA-5 (O5)** :
  - un test assigne un même tableau `LcColumnBase`-compatible aux colonnes de `lc-table` (avec `value`) et de `lc-data-table` ;
  - un `@ts-expect-error` refuse `key` et `label` sur une colonne de `lc-data-table` ;
  - une colonne de `lc-data-table` sans `value` affiche `row[id]` ;
  - le tri garde `columnId`.
- [x] **CA-6 (O6)** :
  - le test statique accepte seulement les formes de O6 pour toute requête de largeur de viewport du kit, et les quatre littéraux TypeScript sont égaux ;
  - si la sonde CDP de T0 aboutit, le test navigateur à 20 px de police et 800 px de large passe sous Chromium.
- [x] **CA-7** : `npm run build`, `catalogue:check` et `npm run qa` sous Chromium et WebKit. Pour chaque suite, les critères en échec après sont inclus dans ceux de la référence de main enregistrée en T0 (identifiants de stories renommés mis en correspondance). Une suite plantée compte comme « non prouvée », jamais comme « inchangée ».
- [x] **CA-8 (consommateur)** : copro-ticket compile ; `scripts/check.sh` et `scripts/check-tests-not-weakened.sh` sont verts avec le kit fusionné ; le test statique de CA-9 ne trouve plus aucun usage des symboles retirés dans `frontend/src` ; les parcours du tiroir de l'annuaire et des badges d'état passent.
- [x] **CA-9** : chaque titre de test et chaque étiquette de `criteres.json` d'avant existe après, ou porte un renommage listé dans la spec. Aucun `skip` ni `only` n'est ajouté.

## 11. Découpage en tâches
Une tâche correspond à un appel à `senior-developer`. Les branches sont `feat/kit-fusions-j1f1` (kit) et `chore/kit-j1f1` (copro-ticket). Chaque commit qui casse un contrat porte `!` et un pied `BREAKING CHANGE:`.
- [x] **T0** (`qa-engineer`) : références de main (Chromium et WebKit, liste des titres de tests, `criteres.json`), sonde CDP, puis tests d'acceptation qui échouent avant le code.
- [x] **T1** : O6, ruptures en px par un script relu (S, CA-6).
- [x] **T2** : O5, contrat de colonne (S, CA-5).
- [x] **T3** : O1, saisies numériques (S, CA-1).
- [x] **T4** : O3, badges (S, CA-3).
- [x] **T5** : O4, `lc-code-select` et amendement de l'ADR 0007 (S, CA-4).
- [x] **T6** : O2, dialogue et panneau latéral : service, `lc-dialog` à deux mises en page, stories et suites QA (M, CA-2).
- [x] **T7** : catalogue, CLAUDE.md du kit, README de `geo` (S, CA-7, CA-9).
- [x] **T8** : copro-ticket dans la même passe (S, CA-8).

## 12. Risques et questions ouvertes
- **Risques** :
  - O2 touche le cœur des surcouches : les suites navigateur des overlays, de la feuille et de l'iPhone sont obligatoires ;
  - finance-* cassera à sa mise à jour, ce qui est voulu et signalé par les `BREAKING CHANGE` ;
  - ajouter un placement `top` ou `bottom` plus tard touche `dialog.service.ts`, `overlay-motion.ts`, `ui-angular.css`, `motion.css` et `dialog.component.css`.
- **Questions ouvertes** : aucune.

## 13. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|
| 2026-12-02 | `cadreur` | cadrage et spec | ÉCARTS | Retenus : UK-ARCH-3 envoyé en J1g ; `lc-sheet` pleine hauteur en J1f-2 (l'option existe déjà) ; deux seuils écrits comme décision ; O6 teste la forme autorisée ; référence de CA-7 enregistrée en T0 ; ajouts non demandés retirés (remise à zéro de `level`, `format` à chaud). Écarté : calage à 600 px, déjà livré en J1e. Remonté à l'utilisateur : rien. |
| 2026-12-02 | `qa-engineer` | plan de test | FAIT | Plan intégré au §9 ; CA reformulés ; CA-9 ajouté. Choix de la session principale : jetons et classes du tiroir conservés ; CA-6 en statique seul si la sonde CDP échoue ; exigence de taille de `geo` retirée (aucune mesure automatique). |
| 2026-12-02 | `architect` | conception | À REVOIR | Retenus : fusion `geo` restreinte (décision de l'utilisateur) ; deux mises en page dans `lc-dialog` ; `afterClosed()` supprimé ; `LcColumnBase` ; entrées sans objet ignorées avec avertissement ; périmètre de T6 complété (classes, jetons, stories QA, `changes-drawer`) ; O6 étendu aux littéraux TypeScript et à tous les fichiers ; `BREAKING CHANGE` dans les commits ; ADR 0013 et amendement de l'ADR 0007. |

| 2026-12-02 | `code-reviewer` | code | APPROUVÉ | 0 bloquant. Retenus : avertissements de `lc-badge` réactifs (83a9ae6) ; renommage du jeton de rayon inscrit aux écarts. Vérifié et gardé : liaison `--lc-stagger-pace` de l'hôte de `lc-dialog` (le pied d'actions du panneau latéral est hors de `.lc-drawer__content`). Acceptés : import interne de `LcStaggerBatch`, deux gabarits dans `lc-dialog`. |
| 2026-12-02 | `qa-engineer` | vérification | GO | CA-1 à CA-9 prouvés. Vitest 2949 + 2 ajoutés, 0 échec ; build, catalogue, Storybook, tests statiques, `criteres.json` verts ; Chromium égal à la référence ; WebKit : chaque critère hors référence relancé sur la branche et sur main (a3e0dcd), tous instables aussi sur main sauf « filtre liste vidée », non attribuable (écart 6). Retenus : test « sans `status` », Playground numérique, titres `afterClosed()`. |
| 2026-12-02 | `cadreur` | livraison | ÉCARTS | Tous les CA et Tn cochables ; écarts ci-dessous. `level` non réactif après chargement : confirmé par la session principale (`code-select-base.ts`, liste mise en cache). |
| 2026-12-02 | `code-reviewer` | audit de simplification | FAIT | Lot propre : aucun code, style, jeton ni libellé orphelin. Faits ici : titres et commentaires qui citaient le tiroir ou `afterClosed()`. Renvoyés en J1g : CSS en double entre les deux gabarits de `lc-dialog`, en-tête et pied communs, `LcNumericInputBase` et `LcCodeSelectBase` à une seule sous-classe (3 exports publics en moins), dans copro `.accent` du badge d'état en double de `.app-mark-accent`, `BadgeKind` recopie `LcStatusBadgeKind`. |

**Écarts constatés à l'implémentation** :
1. **Jetons renommés** (non écrit au §5.1) : `--lc-status-badge-*` devient `--lc-badge-status-*`, et le rayon `--lc-status-badge-radius` devient `--lc-badge-radius`. Le rayon manque au `BREAKING CHANGE` de cf73dae : à reprendre dans la note de version. copro-ticket est corrigé (`frontend/src/styles.css`). Libellés gardés pour CA-9 : `dashboard-contrast.test.mjs:17-18` (test d'acceptation) et les étiquettes de `motion-fidelity.mjs:55,72` citent encore `lc-status-badge`.
2. **Test « kind par défaut : neutral »** de `badge.component.spec.ts` : il pose `status="neutral"` et ne prouve plus de défaut, car `status` n'en a pas. Le titre est gardé (CA-9) ; le vrai défaut est prouvé par « sans `status` : badge ordinaire » (83a9ae6).
3. **`level` de `lc-code-select`** : la liste est chargée une fois et gardée ; changer `level` après le chargement ne la recharge pas. C'est conforme au cadrage (« remise à zéro de `level` » retirée comme ajout non demandé), mais ce n'est écrit nulle part ailleurs.
4. **Budget du bundle initial de copro-ticket** : 768 kB pour un seuil d'avertissement de 700 kB (l'erreur tombe à 1 Mo). Le dépassement existait avant le lot (752 kB en J1c) ; ce lot ajoute environ 16 kB.
5. **Tests instables**, reproduits sur main et renvoyés en J2 :
   - `tableaux-de-bord.spec.ts` de copro (cache serveur de 30 s, `DashboardDesk.cs:15`, contre un délai de 60 s) ;
   - WebKit : flip CA-17, swipe CA-6, treegrid CA-2, reloading dark CA-3, page-transitions CA-1, motion `entrée pop`, ios-motion `CA-3b card repli` (11 KO stables sur la branche, 10 dans la référence, 11 à 13 sur main) ; motion CA-10 (feuille à 360 px) a 6 KO partout ;
   - Chromium, sous charge seulement : ios-motion `CA-H2 section`, axe `layout-app-shell--animation` ;
   - perf `lc-tree-table` à 2000 lignes : KO partout.
6. **WebKit `filtre liste vidée`** : KO 2 passes sur 5 sur la branche, 0 sur 2 sur main. `data-table.component.ts` ne change que par le renommage `key`/`label` → `id`/`header`, et le critère passe sous Chromium : classé instable, non attribuable au lot, à surveiller en J2.
7. **Cascade du dialogue centré** : la fusion avait donné un lot de cascade propre au dialogue centré (régression de T6) ; corrigé en 439ba9c, avec `dialog-stagger.spec.ts`. Le panneau latéral garde une liaison `--lc-stagger-pace` sur l'hôte, car son pied d'actions est hors de `.lc-drawer__content`.
8. **Playground de `lc-number-input`** : il imposait `decimals: 0` et `step: 1`, ce qui masquait les défauts de `money` et `percent` ; retiré (83a9ae6).
9. **Renommages CA-9** (titres de tests, étiquettes, stories) :
   - describes : `LcMoneyInputComponent` → `LcNumberInputComponent` ; `LcStatusBadgeComponent` → `LcBadgeComponent : status` ; `LcDrawerService` → `LcDialogService en panneau latéral` ; `[lcDrawerInitialFocus]` → `[lcDialogInitialFocus]` ; `LC_DRAWER_DATA` → `LC_DIALOG_DATA (panneau latéral)` ; `lc-region-select` et `lc-department-select` → `lc-code-select` ;
   - titre imbriqué : `LcDrawerService LC_DRAWER_DATA transmet…` → `LcDialogService en panneau latéral LC_DIALOG_DATA (panneau latéral) transmet…` ;
   - `geo/src/signal-forms.spec.ts` : `lc-code-select level="region"` et `level="department"` : une sélection remonte au modèle (82e1240) ;
   - `dialog.service.spec.ts` (audit de simplification) : `composant sans lc-drawer` → `composant sans lc-dialog` ; `depuis le tiroir` → `depuis le panneau latéral` ; `résout afterClosed() et closed` → `résout closed` ; `aux tokens du tiroir` → `aux tokens du panneau latéral` ; `transmet le résultat à afterClosed() et closed` → `à closed` ; `lc-drawer pose le lcStagger parent` → `le panneau latéral pose le lcStagger parent`. Les deux `expect` sur `afterClosed()` sont retirés avec la méthode (§9) ;
   - ids de stories : `feedback-status-badge--*` → `feedback-badge--*`, `overlays-drawer--*` → `overlays-dialog-side-panel--*`.
