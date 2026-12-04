# Spec : corrections de l'audit du 2026-12-01, bugs visibles (J1e, partie kit)

- **Statut** : Implémentée (PR #17, puis compléments T9, T10, T11 : PR #18, #19, #20, fusionnées le 2026-12-02)
- **Auteur** : session principale
- **Date** : 2026-12-01
- **ADR liés** : 0011 (système de mouvement), 0012 (état des composants de données)
- **Spec sœur** : `copro-ticket/docs/specs/2026-12-corrections-audit-j1e.md` (partie application)
- **Source** : audit `docs/audits/2026-12-01-audit-ui-kit-copro-ticket/rapport-audit.md`. Les identifiants des constats sont entre parenthèses.

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** :
  - 2026-12-01 : « Sur les animation egalement, verifier qu'il n'y a pas de bug, des animation tronqué, bloquant la navigation. »
  - 2026-12-01 : « j'aimerai faire toute les correction proprement et pose des question si tu as des doutes ».
- **Besoin en trois phrases** :
  - L'audit a trouvé des défauts visibles quand on interrompt une animation du kit : page fantôme, page qui saute, dialogue qui saute, toasts qui sautent ou restent cliquables.
  - Il a aussi trouvé des défauts d'accessibilité et d'état : boutons invisibles atteignables au clavier dans `lc-data-table` sur téléphone, info-bulle figée, « 0 » affiché pendant le chargement, page qui défile sous une feuille, feuille orpheline, et 2e colonne de `lc-table` cachée sous 600 px.
  - Ce jalon les corrige dans le kit, chacun prouvé par un test automatique, sans changer l'API publique.
- **Décisions prises pendant le cadrage** :
  - 2026-12-01, utilisateur : trois jalons avant J2 (J1e bugs visibles, J1f kit restructuré, J1g simplifications).
  - 2026-12-01, utilisateur : les simplifications jugées « ne vaut pas la peine » ne sont pas faites.
  - 2026-12-01, utilisateur : le cycle et la révélation du bouton de thème restent tels quels (« 500ms ca va c'est court »).
  - 2026-12-01, utilisateur : une branche par lot.
  - 2026-12-01, session principale, d'après la relecture du `cadreur` : le calage horizontal de `lc-table` sous 600 px (UK-TAB-1, UK-TAB-2), classé « à corriger en priorité » par l'audit, entre en J1e.
- **Taille** : Fonctionnalité. Ce sont des correctifs groupés, qui passent par les phases 1 à 5.
- **Jalon** : J1e.
- **Laissé à un autre jalon** :
  - J1f : fusion du dialogue et du tiroir, dont le dialogue `small` trop large ; mode cartes de `lc-table` ; points de rupture ; zones sûres ; anneau de focus de WebKit sur la croix de la feuille (wkui-focus-01) ; ajouts au kit qui suppriment les contournements de copro-ticket.
  - J1g : simplifications, et documentation contradictoire relevée par l'audit (`2026-12-reflet-rechargement.md:22`, statut de CA-34b de `2026-12-mouvement-v2.md`).
  - J2 : suites WebKit du harnais qui échouent déjà sur main.
  - Tel quel : thème (UK-ANIM-7) ; en-tête de coque retiré d'un coup sur téléphone (décision D-8 de copro-ticket).
- **Angles ouverts** :
  - [ ] Architecture : fermé. Aucun nouveau module, aucune nouvelle dépendance ni entrée publique.
  - [x] Écran : ouvert. Ce que l'utilisateur voit à l'interruption, l'ordre de tabulation et le focus changent.
  - [ ] Sécurité et données : fermé. Aucune entrée utilisateur, aucune donnée ni aucun droit.

## 1. Contexte et problème
L'audit du 2026-12-01 a mesuré chaque défaut image par image, sous Chromium et WebKit, et chacun a été contre-vérifié par deux agents. Les défauts retenus ici sont visibles par un utilisateur ordinaire : retour rapide, double clic, Échap pendant une ouverture, tabulation sur téléphone, tableau ouvert sur téléphone. Les preuves (vidéos, captures) sont dans le dossier de l'audit.

## 2. Objectifs
- **O1** : une navigation interrompue par une autre ne montre jamais deux copies de page. La page qui entrait repart de là où elle était affichée (UK-ANIM-2, CT-ANIM-1).
- **O2** : fermer un dialogue ou un tiroir pendant son entrée ne le fait pas sauter (UK-ANIM-1).
- **O3** : un toast qui sort ne reçoit plus de clic, et les toasts restants glissent au lieu de sauter (UK-ANIM-3, UK-ANIM-4).
- **O4** : une feuille ouverte bloque le défilement de la page derrière elle. Une fermeture demandée avant l'affichage ne laisse ni feuille orpheline ni promesse en attente (wkui-scrolllock-01, UK-ANIM-5).
- **O5** : sur téléphone, `lc-data-table` ne laisse dans l'ordre de tabulation que des contrôles visibles (UK-TAB-3) et n'affiche pas de compteur pendant l'état squelette (CT-ANIM-6).
- **O6** : `lcTooltip` affiche toujours le texte courant, même ouverte (CT-FRONT-8).
- **O7** : au retour arrière, le focus revient sur le lien qui avait ouvert la page quittée, s'il est encore là (CT-ANIM-9).
- **O8** : sous 600 px, `lc-table` et `lc-tree-table` s'ouvrent sur leur 1re colonne, et aucune colonne n'est cachée sous la colonne collante. Plus aucun réglage manuel de largeur n'est demandé (UK-TAB-1, UK-TAB-2).

## 3. Hors périmètre (non-objectifs)
- Aucune durée, courbe ni apparence d'animation n'est changée.
- Le thème reste tel quel.
- Pas de refonte de `page-transitions.directive.ts` (UK-ANIM-8, J1g si retenu).
- Le dialogue et le tiroir ne sont pas fusionnés ici (J1f). O2 se corrige dans `overlay-motion.ts`, qu'ils partagent déjà.
- Pas de mode cartes pour `lc-table` (J1f).

## 4. Utilisateurs et cas d'usage
**Utilisateur principal** : les applications qui consomment le kit, et à travers elles leurs utilisateurs finaux. Pour copro-ticket, ce sont les copropriétaires et les gestionnaires de son `PRODUCT.md`.

| Acteur | Cas d'usage | Résultat attendu |
|---|---|---|
| Utilisateur pressé | Ouvre une page puis revient aussitôt | Une seule page visible, sans texte doublé ni saut |
| Utilisateur | Ouvre un dialogue puis appuie sur Échap tout de suite | Le dialogue repart de là où il était et sort |
| Utilisateur | Ferme un toast pendant qu'un autre sort | Aucun clic perdu sur le toast qui sort, les autres glissent |
| Utilisateur sur téléphone | Fait défiler pendant qu'une feuille est ouverte | La page derrière ne bouge pas |
| Utilisateur au clavier sur téléphone | Tabule dans une liste en cartes | Ne tombe que sur des contrôles visibles |
| Utilisateur au clavier ou au lecteur d'écran | Ouvre une ligne puis revient | Le focus revient sur la ligne ouverte |
| Utilisateur sur téléphone | Ouvre une page avec un tableau | Voit la 1re colonne puis la suivante, sans colonne cachée |

## 5. Solution proposée
### 5.1 Vue d'ensemble de l'architecture
Aucun changement de structure. Les corrections sont internes aux fichiers localisés par l'audit.

| Objectif | Fichier ou fichiers | Principe |
|---|---|---|
| O1 | `layout/src/page-transitions/page-transitions.directive.ts` (`capture`, `run`, `frozenCopy`) | Au début de `run()`, retirer les copies (`data-lc-page-copy`) et les voiles (`data-lc-page-veil`) encore présents. Dans `capture()`, si la page quittée est encore en train d'entrer, relever son `translate` et son opacité calculés et en faire le point de départ de sa copie. Une 2e navigation vers une route sans transition retire aussi les copies. |
| O2 | `overlay/src/dialog/overlay-motion.ts` (`lcOverlayLeave`, `fadeBackdrop`) | La sortie part de la valeur affichée : on relève l'état calculé et on annule l'entrée en cours, comme `lc-sheet` le fait déjà avec `current()`. |
| O3 | `styles/motion.css`, `feedback/src/toast/toast-outlet.component.*` | `pointer-events: none` sur le toast sortant, avec une spécificité suffisante. `lcFlip` sur la région, en ignorant les toasts sortants. |
| O4 | `overlay/src/sheet/sheet.component.ts`, `overlay/src/dialog/sheet-presenter.ts` | Bloquer les gestes de défilement du document (molette, toucher, touches) tant qu'une feuille est ouverte, en téléphone comme en carte, puis rétablir à la fermeture, y compris avec plusieurs feuilles empilées. Le défilement programmé (`scrollTo`) n'est pas visé. Si `leave()` est appelé avant l'ouverture du `<dialog>`, émettre `closed` tout de suite. |
| O5 | `data/src/data-table/data-table.component.*` | Sous `narrow()` : entonnoirs retirés de l'affichage et de la tabulation, boutons de tri en `tabindex=-1`. Le nom de colonne reste dans l'en-tête accessible. Le tri reste possible par la liste « Ordre » de la barre d'outils. Le compteur n'a pas de texte tant que l'état de données vaut squelette (`undefined`, ADR 0012), mais sa hauteur reste réservée pour éviter un décalage. |
| O6 | `overlay/src/tooltip/tooltip.directive.ts` | Un effet qui répercute `lcTooltip()` sur le panneau ouvert. |
| O7 | `layout/src/page-transitions/page-transitions.directive.ts` (focus, lignes 221 à 238) | Retenir le lien qui a déclenché une navigation vers l'avant. Au retour, par `popstate` ou par le bouton retour de la page, si ce lien existe encore dans la page revenue, lui rendre le focus (`preventScroll`). Sinon, focus sur le `h1` comme aujourd'hui. |
| O8 | `data/src/table/table.component.css` (bloc `max-width: 37.5rem`), `data/src/shared/table-shared.ts` | `scroll-snap-type: x proximity` et `scroll-snap-align: start` sur la 1re colonne. La largeur de la 1re colonne est mesurée par un `ResizeObserver` partagé par `lc-table` et `lc-tree-table` ; le jeton `--lc-table-sticky-start-size` ne sert plus que de repli. Les réglages manuels du jeton dans les stories sont retirés. Le test `table-snap.spec.ts`, qui lit le texte du CSS, est remplacé par un test en navigateur. |

### 5.2 Modèle de données
N/A : composants d'interface sans données persistées.

### 5.3 API / interfaces
Aucune entrée, sortie ni sélecteur public n'est modifié. Le jeton `--lc-table-sticky-start-size` reste, comme valeur de repli.

### 5.4 Interface utilisateur
Brief de `ui-ux-designer`, 2026-12-01. Aucune nouvelle apparence : l'aspect de repos de chaque composant est inchangé. Seuls changent les comportements suivants.

**O5 : `lc-data-table` sous 768 px (mode cartes)**
- L'en-tête de colonnes est masqué à l'écran. Ses contrôles (entonnoirs de filtre, boutons de tri) ne reçoivent plus le focus au clavier, et aucune touche ne les ouvre.
- Chaque colonne garde son nom accessible dans l'en-tête, pour le lecteur d'écran.
- Une fenêtre qui passe sous 768 px avec un menu de filtre ouvert ferme ce menu, comme aujourd'hui.
- Pendant l'état squelette, aucun compteur n'est affiché, ni « 0 » ni « 0 demande », et sa place est réservée. Le compteur apparaît avec les premières lignes. L'état vide (liste vide rendue) affiche toujours son compteur et son message.

**O7 : focus au retour**
- On ouvre une page par un lien d'une liste, puis on revient (navigateur ou bouton retour de la page) : le focus est sur ce lien, sans défilement (`preventScroll`).
- Si le lien a disparu, ou si la navigation n'est pas partie d'un lien, le focus va au `h1` de la page revenue.
- L'anneau de focus suit la règle `:focus-visible` du kit : il ne s'affiche qu'au clavier.
- Avec le mouvement réduit, le comportement est le même.

**O8 : tableaux sous 600 px**
- À l'ouverture, la 1re colonne et le début de la 2e sont visibles.
- Au défilement horizontal, chaque colonne se cale contre la colonne collante sans passer dessous.

## 6. Cas limites et gestion des erreurs
- **O1** :
  - trois navigations en rafale (couvert par CA-1) ;
  - route sans transition visée pendant un empilement (CA-3) ;
  - mouvement réduit : il n'y a déjà aucune copie.
- **O4** :
  - deux feuilles empilées (CA-8) ;
  - feuille fermée par le retour du navigateur (CA-8) ;
  - position de défilement conservée à la fermeture.
- **O5** : passage d'ordinateur à téléphone avec un menu ouvert ; la fermeture actuelle est conservée.
- **O7** :
  - lien d'origine disparu ;
  - navigation sans lien : focus au `h1` (CA-14).
- **O8** : 1re colonne plus large que son jeton, et 1re colonne plus étroite (filet de la colonne précédente relevé par l'audit, UK-TAB-2 inverse).

## 7. Sécurité, performance, observabilité
- Sécurité et données : angle fermé (§0).
- Performance :
  - O1 retire des nœuds et ajoute deux lectures de `getComputedStyle` à la capture ;
  - O3 ajoute `lcFlip` à la région des toasts, qui en compte au plus trois ;
  - O8 ajoute un `ResizeObserver` par tableau, actif seulement sous 600 px.
- Logs : aucun.

## 8. Alternatives envisagées
| Option | Avantages | Inconvénients | Retenue ? |
|---|---|---|---|
| O1 : interdire une 2e navigation pendant la transition | Simple | Bloque l'utilisateur, ce qui contredit la spec mouvement-v2 §5.4.4 | Non |
| O1 : terminer la 1re transition d'un coup | Simple | Saut visible, c'est le défaut actuel | Non |
| O4 : `overscroll-behavior` sur la racine | Une ligne | Ne bloque ni la molette ni le défilement au doigt hors des bords | Non |
| O7 : rendre le focus à la dernière ligne visible | Pas de mémoire du lien | Ce n'est pas la ligne ouverte | Non |
| O8 : retirer le calage horizontal | Plus simple | Perd le défilement colonne par colonne voulu sur téléphone | Non |

## 9. Plan de test
Plan de `qa-engineer`, 2026-12-01. Tout est joué par `npm run qa`, et chaque `CA-n` a un test dont l'étiquette `check(...)` ou le nom commence par son identifiant.

**Règles**
- Avant T1, lancer une fois `npm run qa -- --browser webkit` sur main et garder `.qa-last.json` comme référence. Un critère déjà rouge sur cette référence n'est pas une régression ; un nouveau rouge en est une.
- Ne rien ajouter aux suites déjà rouges sous WebKit : `ios-motion`, `thread`, `composer`, `reveal`, `reloading`, `card-stack-sortable`, `controls`, `geste`.
- Une nouvelle suite s'enregistre dans `tools/qa/run.mjs`, puis `node tools/qa/criteres.mjs` est relancé.
- Aucune attente par durée : on attend un événement (animation démarrée, `closed`, élément présent, `expect.poll`).
- Un état en cours d'animation se lit après une pause (`getAnimations()` puis `pause()`). « Jamais plus d'une copie » se compte par un `MutationObserver` posé avant l'action.
- Les nouvelles suites tournent sous Chromium, et sous WebKit quand elles sont vertes sur la référence. On ne garde pas de test rouge « pour plus tard ».

| CA | Niveau et fichier | Principe |
|---|---|---|
| 1, 2, 3 | Navigateur, `tools/qa/page-transitions-browser.mjs`, avec les routes A, B, C, une route sans transition et une liste à liens dans `tools/qa/page-transitions/src`. Unitaire : `page-transitions.spec.ts`. | `MutationObserver`. La 2e navigation part dès que l'animation d'entrée de B existe. |
| 4 | Navigateur, `overlays-motion-browser.mjs` et la story qa des overlays | L'entrée est mise en pause à mi-course, puis Échap, puis une lecture synchrone. |
| 5, 6 | Navigateur, nouvelle story qa des toasts : `overlays-motion-browser.mjs` (CA-5) et `flip-browser.mjs` (CA-6) | `elementFromPoint` au centre du toast sortant ; `Animation` de translation sur les toasts restants. |
| 7, 8, 9 | Navigateur, `overlays-motion-browser.mjs` ou une nouvelle suite `sheet-lock-browser.mjs`, à 600 et 900 px de large | Molette et touches, `scrollY`. `closed` est attendu par sa promesse. |
| 10, 11 | Navigateur, story qa de `data-table` étroit | Tab répété et relevé de `document.activeElement`. Si le Tab de WebKit sous Playwright n'atteint pas les boutons, ces critères restent sous Chromium seulement, et c'est écrit au §13. |
| 12, 13 | Vitest : `data-table.component.spec.ts`, `tooltip.directive.spec.ts` | Sans mise en page. |
| 14 | Navigateur, `page-transitions-browser.mjs` ; Vitest pour la mémoire du lien | `expect.poll` sur `document.activeElement`. |
| 15, 16 | Navigateur, nouvelle suite `table-snap-browser.mjs` (stories `data-table--groups-and-totals`, `data-tree-table--small-screen`, `data-table--external-sorting`) ; `table-snap.spec.ts` est retiré | `scrollLeft` et rectangles d'en-tête. |
| 17 | Chaque harnais relancé avec `reducedMotion: 'reduce'` | — |

Limite : le toucher réel d'iOS (défilement au doigt sous la feuille) n'est pas prouvable avec Playwright.

## 10. Critères d'acceptation
Cochés à la livraison, avec le test qui les prouve.
- [x] **CA-1 (O1)** : on navigue de A vers B, puis de B vers C dès que l'animation d'entrée de B a commencé, puis de C vers D de la même façon. Un `MutationObserver` posé avant la 1re navigation ne compte jamais plus d'une copie de page (`[data-lc-page-copy]`) ni plus d'un voile (`[data-lc-page-veil]`) à la fois. Preuve : `tools/qa/page-transitions-browser.mjs` (scénario interruption), Chromium et WebKit.
- [x] **CA-2 (O1)** : quand B entrait et que la 2e navigation part, la première valeur de `translate` et d'opacité de la copie de B est égale à celle de B lue juste avant, l'animation étant mise en pause. Si B était encore hors champ, sa copie n'est pas à sa place finale. Preuve : `page-transitions-browser.mjs` (hors champ, mi-course), Chromium et WebKit.
- [x] **CA-3 (O1)** : une 2e navigation vers une route sans transition ne laisse ni copie ni voile dans le document une fois la nouvelle page affichée. Preuve : `page-transitions-browser.mjs` (route `/ephemeral`), Chromium et WebKit.
- [x] **CA-4 (O2)** : l'entrée d'un dialogue est mise en pause à mi-course, puis on relève l'opacité o du panneau. Dans la même tâche qu'Échap, l'opacité calculée du panneau est inférieure ou égale à o. Pour le tiroir, même chose avec son décalage d : le décalage calculé reste supérieur ou égal à d, sans revenir à 0. Preuve : `tools/qa/overlays-motion-browser.mjs`, Chromium et WebKit.
- [x] **CA-5 (O3)** : pendant la sortie d'un toast, mise en pause, `elementFromPoint` au centre du toast sortant ne renvoie ni ce toast ni l'un de ses descendants. Preuve : `overlays-motion-browser.mjs`, story `qa-feedback-toast-leave--acceptance`, Chromium et WebKit.
- [x] **CA-6 (O3)** : dans une pile de trois toasts, on ferme le plus récent. Chacun des deux toasts restants porte une `Animation` en cours, d'une translation initiale non nulle vers 0. Preuve : `tools/qa/flip-browser.mjs`, Chromium et WebKit.
- [x] **CA-7 (O4)** : une feuille est ouverte, à 600 px puis à 900 px de large. Une molette au-dessus du fond et au-dessus de la feuille, puis les touches Page suivante et Espace, laissent `scrollY` du document inchangé. Après la fermeture, `scrollY` a la même valeur et une molette le fait changer. Preuve : `tools/qa/sheet-lock-browser.mjs` (600 et 900 px), Chromium et WebKit.
- [x] **CA-8 (O4)** : deux feuilles sont empilées. Fermer celle du dessus laisse le défilement bloqué ; fermer celle du dessous, ici par le retour du navigateur, le rétablit. Preuve : `sheet-lock-browser.mjs`, Chromium et WebKit.
- [x] **CA-9 (O4)** : sur téléphone, `ref.close()` est appelé dans la même tâche que l'ouverture. La promesse `closed` se résout, `confirm()` rend la main, et le document ne contient plus aucun `lc-sheet-presenter`. Preuve : `sheet-lock-browser.mjs` (390 px), Chromium et WebKit.
- [x] **CA-10 (O5)** : sous 768 px, on parcourt `lc-data-table` par Tab. Aucun élément qui reçoit le focus n'a une boîte de 1 px ou moins, `display: none`, `visibility: hidden`, ni un ancêtre `inert` ou `aria-hidden`. Chaque `columnheader` garde son nom accessible. Preuve : `tools/qa/data-table-narrow-browser.mjs`, Chromium et WebKit.
- [x] **CA-11 (O5)** : sous 768 px, Entrée, Espace et Flèche bas sur chaque élément du tableau qui reçoit le focus n'ouvrent aucun menu de filtre. Preuve : `data-table-narrow-browser.mjs`, Chromium et WebKit.
- [x] **CA-12 (O5)** : tant que la source n'a rien émis (état squelette), le compteur n'a pas de texte. Il prend son texte avec les premières lignes. Une source qui émet une liste vide affiche son compteur. Preuve : Vitest `data-table.component.spec.ts`, Chromium et WebKit.
- [x] **CA-13 (O6)** : une info-bulle est ouverte, puis la valeur de `lcTooltip` change. Après la détection des changements, le panneau affiche le nouveau texte, et l'info-bulle n'a été ni fermée ni rouverte. Preuve : Vitest `tooltip.directive.spec.ts`, Chromium et WebKit.
- [x] **CA-14 (O7)** : on ouvre une page par un lien d'une liste, puis on revient, par `history.back()` puis par le bouton retour de la page. Le focus est sur ce lien. Si le lien n'existe plus, ou si la navigation a été déclenchée par programme, le focus est sur le `h1`. Preuve : `page-transitions-browser.mjs` (scénario retourFocus), Chromium et WebKit.
- [x] **CA-15 (O8)** : à 412 px de large, sur `data-table--groups-and-totals` et `data-tree-table--small-screen`, `scrollLeft` vaut 0 à l'ouverture, sans aucun réglage de jeton dans la story. Preuve : `tools/qa/table-snap-browser.mjs`, Chromium et WebKit.
- [x] **CA-16 (O8)** : après un défilement horizontal calé, aucun en-tête de colonne n'est recouvert par la colonne collante : le bord gauche de l'en-tête calé est au bord droit de la 1re colonne, avec un écart de 1 px au plus. On vérifie avec une 1re colonne plus large que le jeton, puis plus étroite. Preuve : `table-snap-browser.mjs`, Chromium et WebKit.
- [x] **CA-17** : avec `reducedMotion: 'reduce'`, CA-1, CA-3, CA-5, CA-7 à CA-16 sont rejoués et restent vrais. Pour CA-2, CA-4 et CA-6, aucune copie ni aucune animation de déplacement n'est jouée (`getAnimations()` vide). Preuve : rejeu `reducedMotion: reduce` de chaque suite ci-dessus, Chromium et WebKit (voir écarts).

## 11. Découpage en tâches
Une tâche correspond à un appel à `senior-developer`. Tout se fait sur la branche `fix/audit-j1e` du kit, partie de main. Chaque tâche rejoue ses critères avec le mouvement réduit.
- [x] **T0** (`qa-engineer`) : référence WebKit sur main, puis tests d'acceptation, qui échouent avant le code.
- [x] **T1** : O1, transitions interrompues (M, couvre CA-1, CA-2, CA-3).
- [x] **T2** : O7, focus au retour (S, couvre CA-14).
- [x] **T3** : O2, sortie du dialogue et du tiroir depuis l'état affiché (S, couvre CA-4).
- [x] **T4** : O3, toasts (S, couvre CA-5, CA-6).
- [x] **T5** : O4, blocage du défilement et feuille orpheline (M, couvre CA-7, CA-8, CA-9).
- [x] **T6** : O5, `lc-data-table` sur téléphone et compteur (S, couvre CA-10, CA-11, CA-12).
- [x] **T7** : O6, `lcTooltip` vivante (S, couvre CA-13).
- [x] **T8** : O8, calage des tableaux sous 600 px (S, couvre CA-15, CA-16).

## 12. Risques et questions ouvertes
- **Choix par défaut** : O4 bloque aussi le défilement pour la feuille en carte, à partir de 768 px, comme le fait déjà le dialogue CDK.
- **Limites** : le défilement au doigt sous la feuille sur iOS réel n'est pas prouvé automatiquement. On le regarde pendant le développement, ce n'est pas un critère.
- **Dettes** : `page-transitions.directive.ts` reste dense (UK-ANIM-8).
- **Questions ouvertes** : aucune. 2026-12-01, utilisateur : focus rendu au lien d'origine au retour (O7), repli sur le `h1`.

## 13. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|
| 2026-12-01 | `cadreur` | cadrage et spec | ÉCARTS | Retenus : UK-TAB-1 et UK-TAB-2 en J1e (O8) ; corrections de documentation sorties vers J1g ; critères en pixels et en durées reformulés en états ; cas limites rattachés à des critères. Envoyé en J1f : dialogue `small` trop large, qui se corrige avec la fusion du dialogue. Remonté à l'utilisateur : focus au retour (O7). |
| 2026-12-01 | `qa-engineer` | plan de test | FAIT | Retenus : référence WebKit, suites déjà rouges exclues, critères CA-2, CA-4 à CA-8, CA-10, CA-11 et CA-17 reformulés. Choix de la session principale : on bloque les gestes, pas `scrollTo`. |
| 2026-12-02 | `qa-engineer` | vérification | GO (après 2 NO-GO corrigés) | Régressions `statique` et `ios-motion`, puis test instable de la feuille (fuite de `Element.prototype.animate`) : corrigés. |
| 2026-12-02 | `code-reviewer` | revue et simplification | APPROUVÉ | Retouches faites ; le reste reporté en J1g. |
| 2026-12-02 | `ui-ux-designer` | conformité | CONFORME | Captures 390 et 1280 px. |
| 2026-12-02 | `cadreur` | livraison | ÉCARTS sans bloquant | Écarts ci-dessous ; lien cliqué sans navigation corrigé. |
| 2026-12-01 | `ui-ux-designer` | conception | FAIT | Brief intégré au §5.4. Questions tranchées par la session principale : le tri reste possible par la liste « Ordre » de la barre d'outils, et la hauteur du compteur est réservée. |

Spec validée par l'utilisateur le 2026-12-01.

**Écarts constatés à l'implémentation** (2026-12-02, relevés par `cadreur` et la session principale) :
- CA-17 : testé par « aucune animation de déplacement » et non par `getAnimations()` vide, car le kit garde des animations factices de 0,01 ms en mouvement réduit.
- CA-14 : couvert en navigateur seulement (`page-transitions-browser.mjs`), plus un test unitaire du lien cliqué sans navigation ; pas de test Vitest de la mémoire du lien.
- CA-15 : test corrigé par `qa-engineer` (le composant pose le jeton sur son hôte par `host.style` ; seul le réglage dans les stories est interdit).
- Story `data-tree-table--small-screen` élargie de deux colonnes pour que CA-16 ait quelque chose à défiler.
- Ajout de `lib/motion/runtime/element-animations.ts` (`lcAnimationCount`, `lcCancelAnimations`, `@internal`, exportés par l'entrée principale) pour respecter la règle WAAPI du kit (aucun `getAnimations` hors `lib/motion`).
- O4 : la barre de défilement est mesurée et compensée (`--lc-sheet-lock-gutter`) au lieu de `scrollbar-gutter`, qui décentrait la carte de 7,5 px (régression `ios-motion` trouvée par la QA).
- `tools/test/motion-tokens-setup.ts` : garde `afterEach` contre la fuite de `Element.prototype.animate` entre fichiers (`ng test` tourne avec `isolate:false`) ; bug préexistant révélé par la branche, aussi nettoyé dans `card-stack.acceptance.spec.ts`.
- O1 : `clearOverlays()` sur toute navigation sans transition, y compris un simple changement de query (`shortcut:` écrit).
- O7 : le lien cliqué est oublié dès qu'une navigation ne le vise pas ; la mémoire `openedBy` (une entrée par adresse quittée) n'est pas bornée (`shortcut:` écrit ; corrigé le 2026-12-03 (`7771652`) : 50 pages au plus).
- O8 : la cellule observée n'est pas re-choisie si `selectable` change sous 600 px (`shortcut:` écrit ; corrigé le 2026-12-03 (`721d768`)).
- Reportés en J1g : option `subtree` de `lcAnimationsEnd` sans appelant, doc périmée (`2026-11-mouvement-ios.md:88-89`, `2026-11-composants-import-progressif.md:71`), suppression éventuelle de `lcAnimationCount` (un seul appelant).
- Reportés en J2 (tests instables sous charge) : `flip` sous WebKit, contrastes `axe` lus pendant un fondu.

## 14. Complément du 2026-12-02 (trouvé par les tests d'acceptation de copro-ticket)
Avec une liste chargée par une API après le retour, le lien d'origine n'existe pas encore au moment où le kit pose le focus : il retombe sur le `h1` (CA-8 de la spec sœur rouge avec le kit corrigé).
- **O7 complété** : si le lien d'origine n'est pas encore dans la page revenue, le kit l'attend (apparition dans le DOM) au plus 3 s et jusqu'au premier geste de l'utilisateur (molette, toucher, touche, pointeur), puis lui rend le focus (`preventScroll`) ; en attendant, le focus reste sur le `h1`.
- [x] **CA-18 (O7)** : liste dont les liens sont rendus après la navigation (réponse retardée) : au retour, le focus finit sur le lien d'origine dès qu'il apparaît ; si l'utilisateur agit avant, ou si le lien n'apparaît pas dans les 3 s, le focus reste sur le `h1`. Preuve : `tools/qa/page-transitions-browser.mjs` (scénario retourFocusTardif, 4 cas, mouvement normal et réduit), Vitest `page-transitions.spec.ts`, Chromium et WebKit ; PR #18.
- [x] **T9** : O7 complété (S, couvre CA-18), branche `fix/audit-j1e-focus-async`.

### Complément du 2026-12-02 (bis) : premier rendu de la pile de cartes (trouvé par T3 de copro-ticket, CA-4)
Cause prouvée dans copro-ticket (`/staff/home`) : `LcCardStackComponent` mesure (`offsetHeight`, `getComputedStyle(host).rowGap`) de façon synchrone dans un `effect` du constructeur ; ce calcul de style forcé arrive avant que les classes des cartes sœurs (`.lc-collapse--open`) soient posées : elles sont d'abord stylées fermées, puis la transition d'ouverture (`grid-template-rows` 0fr → 1fr) se joue au premier rendu et fait glisser la page (≈ 73 px). Essai : mesure différée → plus aucune transition au premier rendu.
- **O9** : une page qui contient `lc-card-stack` n'anime aucune carte (ni ouverture ni bouton) à son premier rendu.
- [x] **CA-19 (O9)** : au premier rendu d'une story qui place `lc-card-stack` à côté de `lc-card` non repliables, aucun `transitionrun` n'est émis sur les cartes sœurs ni sur leur corps ; la pile garde sa hauteur et son espacement mesurés. Preuve : `tools/qa/card-stack-first-render-browser.mjs` (rouge sur l'ancien code, vert avec le correctif), Vitest `card-stack.component.spec.ts`, Chromium et WebKit ; PR #19.
- [x] **T10** : O9 (S, couvre CA-19), branche `fix/audit-j1e-card-stack` : mesure initiale par `afterNextRender` (ou le `ResizeObserver`), pas dans l'`effect` ; défense éventuelle dans `collapse.css` (pas de transition du corps d'une carte non `collapsible`) à juger par le développeur.

### Complément du 2026-12-02 (ter) : légende du tableau pendant le chargement (trouvé par T5 de copro-ticket, CA-9)
Cause prouvée : la légende accessible de `lc-data-table` (`captionText`, rendue dans `<caption>` masqué) écrit le décompte `rows(count())` avec `count = page()?.rows.length ?? 0` même quand `page()` est `undefined` (état squelette) : « aucune demande » est donc lu par les lecteurs d'écran et par `innerText` pendant le chargement. CA-12 ne couvrait que le compteur visible.
- **O5 complété** : tant que l'état de données vaut squelette, ni la légende accessible ni l'annonce `aria-live` ne contiennent de décompte ; ils le prennent avec les premières lignes ; une source réellement vide garde son décompte (« aucune … »).
- [x] **CA-20 (O5)** : avec une source dont la réponse est retenue, le texte de `<caption>` et des zones `aria-live` de `lc-data-table` ne contient aucun décompte de lignes ; après la réponse, il contient le décompte ; une source qui rend une liste vide l'annonce. Preuve : `tools/qa/data-table-narrow-browser.mjs` (story `server-source`, rouge sans correctif), Vitest `data-table.component.spec.ts`, Chromium et WebKit ; PR #20.
- [x] **T11** : O5 complété (S, couvre CA-20), branche `fix/audit-j1e-caption`.

