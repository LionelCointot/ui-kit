# Spec : refonte des tests de mouvement (temps contrôlé, comportement, captures, WebKit)

- **Statut** : Brouillon (2026-11-28), à valider par l'utilisateur
- **Auteur** : Lionel Cointot (rédaction Claude)
- **Date** : 2026-11-28
- **ADR liés** : [0011 Système de mouvement](../adr/0011-systeme-de-mouvement.md) (inchangé)

## 0. Fiche de cadrage

- **Demande, dans les mots de l'utilisateur** : « Je vais aller plus loins, comment est fait la validation des animations? Est-ce fiable? La bonne maniere de faire? », puis « Oui » à la proposition de refondre les tests de mouvement avant de brancher le mouvement dans copro-ticket.
- **Besoin en trois phrases** : les suites navigateur de mouvement échantillonnent les animations en temps réel, si bien que leurs verdicts dépendent de la charge de la machine (faux échecs répétés : `perf`, `fidelite`, `treegrid`, spinner « en attente »). Plusieurs tests vérifient la forme de l'implémentation (chaîne `translateY`, classes, ordre de comptage) et cassent à chaque changement légitime. Aucun test ne voit le rendu (laid, saccadé) ni Safari.
- **Décisions** (proposition acceptée le 2026-11-28) : temps contrôlé ; tester le comportement ; dédoublonner `motion` ; captures à instants clés validées par l'utilisateur ; projet WebKit ; `perf` seule en médiane. Les composants ne changent pas, sauf le défaut préexistant de défilement de `lc-data-table` (§3).
- **Taille** : tâche (outillage de test) · **Angles** : architecture (outillage) ; écran et sécurité fermés.

## 1. Contexte

`tools/qa/` : ≈ 8 600 lignes, une vingtaine de suites navigateur ; `motion` seule fait ≈ 1 500 vérifications et 13 minutes ; `fidelite` compare 44 démos au site Talmo à ± 16,7 ms en temps réel. Journaux des faux échecs du 2026-11-28 : `perf` 515 à 557 ms puis 450 à 489 ms seule ; `treegrid` gelé 4 à 6 s par l'analyse a11y de Storybook ; lecture de `translateY` cassée par `translate(x, y)` ; comptage après `cancel()`.

## 2. Objectifs

- O1 : un verdict ne dépend plus de la charge de la machine (mêmes résultats seul ou en parallèle, trois fois de suite).
- O2 : un changement d'implémentation qui garde le comportement ne casse aucun test.
- O3 : le rendu visible est contrôlé sur quelques stories clés, contre une référence validée par l'utilisateur.
- O4 : les suites tournent aussi sous WebKit (Safari), là où c'est installé.
- O5 : la suite `motion` dure nettement moins (cible : moins de 5 minutes), sans perdre de critère.

## 3. Hors périmètre

- Modifier les composants (sauf le défaut CA-26 ci-dessous s'il vient du composant) ou les valeurs de mouvement.
- Installer WebKit dans ce conteneur (indisponible ici) : le projet WebKit tourne sur le Mac de l'utilisateur ou en CI.
- Le KO préexistant « motion CA-26 reduced 360px défilement du conteneur conservé » est examiné : s'il vient du test, il est corrigé avec la refonte ; s'il vient de `lc-data-table`, un correctif à part.

## 5. Solution proposée

- **Temps contrôlé (O1)** : une aide commune `tools/qa/motion-probe.mjs` : après l'action, récupérer les animations de la cible (`getAnimations`), les mettre en pause, puis les positionner à 0, 25, 50, 75 et 100 % (`currentTime`) et lire, à chaque point, la position réelle (`getBoundingClientRect`), l'opacité calculée et l'état ; durée, délai et courbe lus sur `effect.getTiming()` et `getComputedTiming()`, pas sur l'horloge. `fidelite` compare la progression à ces points (courbe) au lieu de mesurer des temps écoulés. Les transitions CSS passent par la même aide (elles sont aussi des `Animation`).
- **Comportement (O2)** : position et opacité mesurées à l'écran, focus, nombre d'éléments vivants ; plus aucune analyse de chaîne `transform` ni dépendance à un nom de classe interne quand une mesure visible existe.
- **Dédoublonnage (O5)** : une vérification par critère et par contexte ; `motion` ne garde que les cas que les suites ciblées (`reveal`, `flip`, `ios-motion`, `treegrid`…) ne couvrent pas ; découpe en lots parallèles dans `tools/qa/run.mjs`.
- **Captures (O3)** : `toHaveScreenshot` de Playwright sur ≈ 10 stories (une par famille : page, cascade de cartes, tableau groupé, arbre, accordéon, feuille, onglets, graphique, toast, compositeur), animation mise en pause à 0, 50 et 100 %, en clair à 1280 et 390 px ; références dans `tools/qa/captures-reference/`, validées par l'utilisateur à la première génération ; tolérance de pixels réglée.
- **WebKit (O4)** : chaque suite navigateur accepte `--browser webkit` ; `npm run qa -- --browser webkit` sur le Mac de l'utilisateur (Playwright installe WebKit) ; un moteur absent donne « non lancé », jamais un faux vert.
- **`perf` (O1)** : seule, médiane de 5 passes, seuil 500 ms, garde-fou 1 000 ms ; l'analyse a11y automatique coupée sur les stories de charge (déjà fait).

## 6. Cas limites

- Animation déjà finie avant la lecture : l'aide relit `effect` et `currentTime` pour savoir si elle a existé (journal des animations créées via `document.getAnimations` après l'action, sans attendre).
- Mouvement réduit : l'aide vérifie qu'aucune animation n'existe, ou qu'elles durent au plus 0,01 ms.
- Captures instables (polices, anticrénelage) : police du kit chargée avant la capture, tolérance documentée.

## 9. Plan de test

La refonte est elle-même vérifiée par : (a) les trois passages successifs sans KO, seuls puis en parallèle ; (b) une mutation volontaire par famille (durée doublée, courbe changée, glissement retiré) qui doit faire échouer le bon test ; (c) le même nombre de critères `CA-n` couverts qu'avant (liste comparée).

## 10. Critères d'acceptation

- [ ] CA-1 (O1) : `npm run qa` trois fois de suite (suites en parallèle) puis chaque suite seule : mêmes verdicts, aucun KO hors préexistants connus et nommés.
- [ ] CA-2 (O1) : `fidelite` et les cas de durée, courbe et délai utilisent l'aide en temps contrôlé ; aucun `requestAnimationFrame` d'échantillonnage ni seuil en millisecondes écoulées dans les suites de mouvement, sauf `perf`.
- [ ] CA-3 (O2) : aucune lecture de chaîne `transform`/`translate` dans `tools/qa/` hors de l'aide commune.
- [ ] CA-4 (O2) : pour chaque famille, une mutation volontaire de l'implémentation fait échouer au moins un test, et un changement de forme sans effet visible (par exemple `translateY(n)` → `translate(0, n)`) n'en fait échouer aucun.
- [ ] CA-5 (O3) : captures de référence de ≈ 10 stories à 0, 50 et 100 %, montrées à l'utilisateur et validées ; une différence au-delà de la tolérance fait échouer `captures`.
- [ ] CA-6 (O4) : `npm run qa -- --browser webkit` tourne sur une machine où WebKit est installé ; sans WebKit, le lanceur l'annonce « non lancé ».
- [ ] CA-7 (O5) : `motion` dure moins de 5 minutes ; la liste des `CA-n` couverts est identique avant et après.
- [ ] CA-8 : le KO « CA-26 reduced 360px défilement du conteneur » est expliqué (test ou composant) et traité.

## 11. Découpage en tâches

- [ ] T1 aide `motion-probe.mjs` et ses tests ; migration de `fidelite` (CA-2). M.
- [ ] T2 migration des suites de mouvement sur l'aide, assertions de comportement, dédoublonnage de `motion`, découpe en lots (CA-2, CA-3, CA-7). L.
- [ ] T3 captures de référence et suite `captures` (CA-5). M.
- [ ] T4 option `--browser webkit` du lanceur et des suites (CA-6). S.
- [ ] T5 CA-26, mutations de contrôle, trois passages, documentation `tools/qa/README.md` (CA-1, CA-4, CA-8). S.

## 12. Risques et questions ouvertes

- **Choix par défaut à confirmer** : cible de 5 minutes pour `motion` ; ≈ 10 stories capturées, en clair seulement ; références des captures versionnées dans le dépôt (quelques Mo).
- **Risque** : réécrire ≈ 8 600 lignes de tests en une fois ; atténué par la liste des `CA-n` comparée avant et après, et par les mutations de contrôle.
- **Questions ouvertes** : aucune.

## 13. Relectures et écarts
