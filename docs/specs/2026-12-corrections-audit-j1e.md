# Spec : corrections de l'audit du 2026-12-01, bugs visibles (J1e, partie kit)

- **Statut** : Brouillon
- **Auteur** : session principale
- **Date** : 2026-12-01
- **ADR liés** : 0011 (système de mouvement), 0012 (état des composants de données)
- **Spec sœur** : `copro-ticket/docs/specs/2026-12-corrections-audit-j1e.md` (partie application)
- **Source** : audit `docs/audits/2026-12-01-audit-ui-kit-copro-ticket/rapport-audit.md` (sur la branche `claude/skill-copro-ticket-ui-kit-y6wbhj`), identifiants des constats entre parenthèses

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** :
  - 2026-12-01 : « Sur les animation egalement, verifier qu'il n'y a pas de bug, des animation tronqué, bloquant la navigation. »
  - 2026-12-01 : « j'aimerai faire toute les correction proprement et pose des question si tu as des doutes ».
- **Besoin en trois phrases** :
  - L'audit a trouvé des défauts visibles quand on interrompt une animation du kit : une page fantôme, une page qui saute, un dialogue qui saute, des toasts qui sautent ou restent cliquables.
  - Il a aussi trouvé des défauts d'accessibilité et d'état : boutons invisibles atteignables au clavier dans `lc-data-table` sur téléphone, info-bulle figée, « 0 » affiché pendant le chargement, page qui défile sous une feuille ouverte, feuille orpheline.
  - Ce jalon les corrige dans le kit, chacun prouvé par un test automatique, sans changer l'API publique.
- **Décisions prises pendant le cadrage** :
  - 2026-12-01, utilisateur : trois jalons avant J2. J1e couvre les bugs visibles, J1f le kit restructuré, J1g les simplifications.
  - 2026-12-01, utilisateur : les simplifications jugées « ne vaut pas la peine » par les deux vérificateurs ne sont pas faites.
  - 2026-12-01, utilisateur : le cycle du bouton de thème et le blocage des clics pendant la révélation (environ 500 ms) restent tels quels (« 500ms ca va c'est court »).
  - 2026-12-01, utilisateur : une branche par lot (`fix/...`), avec une PR chacune.
- **Taille** : Fonctionnalité. Ce sont des correctifs groupés, qui passent par les phases 1 à 5.
- **Jalon** : J1e.
- **Laissé à un autre jalon** :
  - J1f : fusion du dialogue et du tiroir, et des autres composants ; mode cartes de `lc-table` ; calage horizontal sous 600 px (UK-TAB-1, UK-TAB-2) ; points de rupture ; zones sûres ; ajouts au kit qui suppriment les contournements de copro-ticket.
  - J1g : simplifications.
  - J2 : suites WebKit du harnais qui échouent déjà sur main.
  - Hors jalon : l'en-tête de coque retiré d'un coup sur téléphone (CT-ANIM-3), qui relève de la décision D-8 de copro-ticket ; le cycle du thème (UK-ANIM-7, CT-ANIM-8), qui reste tel quel.
- **Angles ouverts** :
  - [ ] Architecture : fermé. Aucun nouveau module, aucune nouvelle dépendance ni entrée publique ; les corrections sont internes aux composants.
  - [x] Écran : ouvert. Ce que l'utilisateur voit à l'interruption, l'ordre de tabulation et le focus changent.
  - [ ] Sécurité et données : fermé. Aucune entrée utilisateur, aucune donnée ni aucun droit n'est touché.

## 1. Contexte et problème
L'audit du 2026-12-01 a mesuré chaque défaut image par image, sous Chromium et WebKit, et chacun a été contre-vérifié par deux agents. Les défauts retenus ici sont visibles par un utilisateur ordinaire : un retour rapide, un double clic, Échap pendant une ouverture, la tabulation sur téléphone. Les preuves (vidéos, captures) sont dans le dossier de l'audit.

## 2. Objectifs
- **O1** : une navigation interrompue par une autre ne montre jamais deux copies de page, et la page qui entrait repart de là où elle était affichée (UK-ANIM-2, CT-ANIM-1).
- **O2** : fermer un dialogue ou un tiroir pendant son entrée ne le fait pas sauter (UK-ANIM-1).
- **O3** : un toast qui sort ne reçoit plus de clic, et les toasts restants glissent au lieu de sauter (UK-ANIM-3, UK-ANIM-4).
- **O4** : une feuille ouverte bloque le défilement de la page derrière elle. Une fermeture demandée avant l'affichage ne laisse ni feuille orpheline ni promesse en attente (wkui-scrolllock-01, UK-ANIM-5).
- **O5** : sur téléphone, `lc-data-table` ne laisse dans l'ordre de tabulation que des contrôles visibles (UK-TAB-3), et n'affiche pas de compteur pendant l'état squelette (CT-ANIM-6).
- **O6** : `lcTooltip` affiche toujours le texte courant, même ouverte (CT-FRONT-8).
- **O7** : au retour arrière, le focus revient sur le lien qui avait ouvert la page quittée, s'il est encore là (CT-ANIM-9).

## 3. Hors périmètre (non-objectifs)
- Aucune durée, courbe ni apparence d'animation n'est changée.
- Le cycle et la révélation de la bascule de thème restent tels quels.
- Pas de refonte de `page-transitions.directive.ts` : l'extraction du geste de retour (UK-ANIM-8) relève de J1g, si elle est retenue.
- Le dialogue et le tiroir ne sont pas fusionnés ici (J1f). La correction O2 se fait dans `overlay-motion.ts`, que les deux partagent déjà.
- L'anneau de focus de WebKit sur la croix de la feuille (wkui-focus-01) est propre à WebKit et n'est pas confirmé sur Safari iOS : il est noté pour J1f.

## 4. Utilisateurs et cas d'usage
**Utilisateur principal** : les applications qui consomment le kit, et à travers elles leurs utilisateurs finaux. Pour copro-ticket, ce sont les copropriétaires et les gestionnaires décrits dans son `PRODUCT.md`.

| Acteur | Cas d'usage | Résultat attendu |
|---|---|---|
| Utilisateur pressé | Ouvre une page puis revient en arrière aussitôt | Une seule page visible, sans texte doublé ni saut |
| Utilisateur | Ouvre un dialogue puis appuie sur Échap tout de suite | Le dialogue repart de là où il était et sort |
| Utilisateur | Ferme un toast pendant qu'un autre sort | Aucun clic perdu sur le toast qui sort, les autres glissent |
| Utilisateur sur téléphone | Fait défiler pendant qu'une feuille est ouverte | La page derrière ne bouge pas |
| Utilisateur au clavier sur téléphone | Tabule dans la file en cartes | Ne tombe que sur des contrôles visibles |
| Utilisateur au clavier ou au lecteur d'écran | Ouvre une ligne puis revient | Le focus revient sur la ligne ouverte |

## 5. Solution proposée
### 5.1 Vue d'ensemble de l'architecture
Aucun changement de structure. Les corrections sont internes aux fichiers déjà localisés par l'audit.

| Objectif | Fichier ou fichiers | Principe |
|---|---|---|
| O1 | `layout/src/page-transitions/page-transitions.directive.ts` (`capture`, `run`, `frozenCopy`) | Au début de `run()`, retirer les copies (`data-lc-page-copy`) et les voiles (`data-lc-page-veil`) encore présents. Dans `capture()`, si la page quittée est encore en train d'entrer, relever son `translate` et son opacité calculés et en faire le point de départ de sa copie. |
| O2 | `overlay/src/dialog/overlay-motion.ts` (`lcOverlayLeave`, `fadeBackdrop`) | La sortie part de la valeur affichée : on retire l'image clé de départ codée en dur, ou on relève l'état calculé puis on annule l'entrée en cours, comme le fait déjà `lc-sheet` avec `current()`. |
| O3 | `styles/motion.css`, `feedback/src/toast/toast-outlet.component.*` | `pointer-events: none` sur le toast sortant, avec une spécificité suffisante. `lcFlip` sur la région, en ignorant les toasts sortants. |
| O4 | `overlay/src/sheet/sheet.component.ts`, `overlay/src/dialog/sheet-presenter.ts` | Bloquer le défilement du document tant qu'une feuille est ouverte, en téléphone comme en carte, et le rétablir à la fermeture, y compris avec plusieurs feuilles empilées. Si `leave()` est appelé avant l'ouverture du `<dialog>`, émettre `closed` tout de suite. |
| O5 | `data/src/data-table/data-table.component.*` | Sous `narrow()` : entonnoirs retirés de l'ordre de tabulation et de l'affichage, boutons de tri en `tabindex=-1`. Le nom de colonne reste dans l'en-tête accessible. Compteur masqué tant que l'état de données vaut squelette (`undefined`, ADR 0012). |
| O6 | `overlay/src/tooltip/tooltip.directive.ts` | Un effet qui répercute `lcTooltip()` sur le panneau ouvert. |
| O7 | `layout/src/page-transitions/page-transitions.directive.ts` (focus, lignes 221 à 238) | Retenir le lien qui a déclenché une navigation vers l'avant. Au retour par `popstate`, si ce lien existe encore dans la page revenue, lui rendre le focus (`preventScroll`). Sinon, garder le focus actuel sur le `h1`. |

### 5.2 Modèle de données
N/A : composants d'interface sans données persistées.

### 5.3 API / interfaces
Aucune entrée, sortie ni sélecteur public n'est modifié. Le comportement change seulement dans les cas décrits.

### 5.4 Interface utilisateur
À compléter par `ui-ux-designer` (contrôle des comportements O5 et O7). Pas de nouvel écran ; l'apparence de repos est inchangée.

## 6. Cas limites et gestion des erreurs
- **O1** : trois navigations en rafale. Une route sans transition (`lcPageTransition: false`) visée pendant un empilement ne doit pas laisser de copie au-dessus de la page statique (piste de l'audit). Avec le mouvement réduit, rien ne change : il n'y a déjà aucune copie.
- **O4** :
  - deux feuilles empilées : seule la fermeture de la dernière rétablit le défilement ;
  - une feuille fermée par le retour du navigateur ;
  - la position de défilement est conservée à la fermeture.
- **O5** : passage d'ordinateur à téléphone avec un menu ouvert ; le comportement existant (fermeture) reste.
- **O7** :
  - le lien d'origine a disparu (liste rechargée, filtre changé) : le focus va au `h1` comme aujourd'hui ;
  - la navigation vers l'avant n'est pas partie d'un lien, par exemple d'un programme : focus au `h1`.

## 7. Sécurité, performance, observabilité
- Sécurité et données : angle fermé, voir §0.
- Performance : O1 retire des nœuds et ajoute deux lectures de `getComputedStyle` à la capture ; il n'y a aucun nouvel observateur. O3 ajoute `lcFlip` à la région des toasts, au plus trois toasts.
- Logs : aucun.

## 8. Alternatives envisagées
| Option | Avantages | Inconvénients | Retenue ? |
|---|---|---|---|
| O1 : interdire une 2e navigation pendant la transition | Simple | Bloque l'utilisateur, ce qui contredit la spec mouvement-v2 §5.4.4 | Non |
| O1 : terminer la 1re transition d'un coup | Simple | Saut visible, c'est le défaut actuel | Non |
| O4 : `overscroll-behavior` sur la racine | Une ligne | Ne bloque pas la molette ni le défilement au doigt hors des bords | Non |
| O7 : rendre le focus à la dernière ligne visible | Pas de mémoire du lien | Ce n'est pas la ligne ouverte | Non |

## 9. Plan de test
Règles du projet : tous les tests sont automatiques et joués par `npm run qa`. On ne mesure ni durée, ni courbe, ni valeur de style. Les tests vérifient des états (nombre de copies, élément qui a le focus, ordre de tabulation, document qui défile ou non, cible d'un clic), dans un vrai navigateur quand la mise en page compte.
- Unitaires (`senior-developer`) : retrait des copies au début de `run()`, mémoire du lien d'origine, `leave()` avant ouverture, effet de `lcTooltip`.
- Acceptation (`qa-engineer`) : dans le harnais navigateur du kit (`tools/qa/*-browser.mjs`) ou Vitest, un test par `CA-n`, nommé avec son identifiant.
- Bout en bout : côté copro-ticket (spec sœur).
- À compléter par `qa-engineer` (plan de test).

## 10. Critères d'acceptation
Cochés à la livraison, avec le test qui les prouve.
- [ ] **CA-1 (O1)** : après une navigation A vers B, puis B vers C lancée avant la fin de la transition, le document ne contient jamais plus d'une copie de page (`[data-lc-page-copy]`) ni plus d'un voile.
- [ ] **CA-2 (O1)** : dans ce cas, la copie de B est posée à la position où B était affichée au moment de la 2e navigation. Une page qui entrait depuis la droite et qui était encore hors champ ne réapparaît pas à sa place finale.
- [ ] **CA-3 (O1)** : une 2e navigation vers une route sans transition ne laisse aucune copie ni aucun voile au-dessus de la nouvelle page une fois celle-ci affichée.
- [ ] **CA-4 (O2)** : Échap pendant l'entrée d'un dialogue, puis d'un tiroir : entre l'image qui précède Échap et la suivante, l'opacité du panneau ne remonte pas, et pour le tiroir le décalage ne revient pas à 0. La sortie part de l'état affiché.
- [ ] **CA-5 (O3)** : pendant la sortie d'un toast, un clic au point du toast sortant atteint l'élément situé dessous.
- [ ] **CA-6 (O3)** : fermer le toast le plus récent d'une pile de trois fait glisser les deux autres : un `lcFlip` (animation de déplacement) est joué sur chacun.
- [ ] **CA-7 (O4)** : une feuille ouverte, sous 768 px puis à partir de 768 px : la molette et le défilement programmé du document ne déplacent pas la page derrière. Après la fermeture, la page a gardé sa position et défile de nouveau.
- [ ] **CA-8 (O4)** : avec deux feuilles empilées, fermer la première laisse le défilement bloqué ; fermer la seconde le rétablit.
- [ ] **CA-9 (O4)** : `ref.close()` appelé dans la même tâche que l'ouverture, sur téléphone : `closed` est émis, `confirm()` rend la main, et il ne reste aucun `lc-sheet-presenter` dans le document.
- [ ] **CA-10 (O5)** : sous 768 px, aucun contrôle de l'en-tête masqué de `lc-data-table` ne reçoit le focus par Tab. Chaque en-tête de colonne garde son nom accessible.
- [ ] **CA-11 (O5)** : sous 768 px, aucune touche ne peut ouvrir le menu de filtre d'ordinateur.
- [ ] **CA-12 (O5)** : tant que la source n'a rendu aucune donnée (état squelette), le compteur de `lc-data-table` n'est pas rendu ; il apparaît avec les premières lignes.
- [ ] **CA-13 (O6)** : une info-bulle ouverte dont la valeur `lcTooltip` change affiche le nouveau texte, sans fermeture ni réouverture.
- [ ] **CA-14 (O7)** : ouvrir une page par un lien d'une liste, puis revenir par le retour du navigateur ou le bouton retour de la page : le focus est sur ce lien. Si le lien n'existe plus, il est sur le `h1`.
- [ ] **CA-15** : avec le mouvement réduit, CA-1, CA-3, CA-5, CA-7 à CA-14 restent vrais. CA-2, CA-4 et CA-6 sont sans objet, car il n'y a pas d'animation.

## 11. Découpage en tâches
Une tâche correspond à un appel à `senior-developer`. Tout se fait sur la branche `fix/audit-j1e` du kit, partie de main.
- [ ] **T1** : O1, transitions interrompues (M, couvre CA-1, CA-2, CA-3).
- [ ] **T2** : O7, focus au retour (S, couvre CA-14).
- [ ] **T3** : O2, sortie du dialogue et du tiroir depuis l'état affiché (S, couvre CA-4).
- [ ] **T4** : O3, toasts (S, couvre CA-5, CA-6).
- [ ] **T5** : O4, blocage du défilement et feuille orpheline (M, couvre CA-7, CA-8, CA-9).
- [ ] **T6** : O5, `lc-data-table` sur téléphone et compteur (S, couvre CA-10, CA-11, CA-12).
- [ ] **T7** : O6, `lcTooltip` vivante (S, couvre CA-13).
- [ ] **T8** : mouvement réduit, catalogue et documentation (S, couvre CA-15). Corriger au passage les deux lignes de spec contradictoires que l'audit a relevées dans `2026-12-reflet-rechargement.md:22` et dans le statut de CA-34b de `2026-12-mouvement-v2.md`.

## 12. Risques et questions ouvertes
- **Choix par défaut à confirmer** : O4 bloque le défilement aussi pour la feuille en carte, à partir de 768 px. C'est le comportement du dialogue CDK ; ce n'est pas un changement voulu par une spec antérieure.
- **Dettes** : `page-transitions.directive.ts` reste dense (UK-ANIM-8), à revoir en J1g si le besoin demeure.
- **Questions ouvertes** : aucune.

## 13. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|
| | `cadreur` | cadrage et spec | | |
| | `qa-engineer` | plan de test | | |
| | `ui-ux-designer` | conception | | |

**Écarts constatés à l'implémentation** : aucun pour l'instant.
