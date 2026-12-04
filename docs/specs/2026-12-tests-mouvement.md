# Spec : refonte des tests de mouvement (temps contrôlé, comportement, captures, WebKit)

- **Statut** : Implémentée en partie (T1 à T4a), clôturée par l'utilisateur le 2026-11-28 ; T5 retiré par l'utilisateur le 2026-12-03 ; T6 repris au lot 4 de `2026-12-reste-a-faire-du-kit.md` ; reste de T4b : question à l'utilisateur (§ 12)
- **Auteur** : Lionel Cointot (rédaction Claude)
- **Date** : 2026-11-28
- **ADR liés** : [0011 Système de mouvement](../adr/0011-systeme-de-mouvement.md) (inchangé)

## 0. Fiche de cadrage

- **Demande, dans les mots de l'utilisateur** : « Je vais aller plus loins, comment est fait la validation des animations? Est-ce fiable? La bonne maniere de faire? », puis « Oui » à la proposition de refondre les tests de mouvement avant de brancher le mouvement dans copro-ticket.
- **Besoin en trois phrases** : les suites navigateur de mouvement échantillonnent les animations en temps réel, si bien que leurs verdicts dépendent de la charge de la machine (faux échecs répétés : `perf`, `fidelite`, `treegrid`, spinner « en attente »). Plusieurs tests vérifient la forme de l'implémentation (chaîne `translateY`, classes, ordre de comptage) et cassent à chaque changement légitime. Aucun test ne voit le rendu (laid, saccadé) ni Safari.
- **Décisions** (proposition acceptée le 2026-11-28 ; puis, à la relecture : « Oui, pixelmatch », références de captures « Une seule : Linux / Chrome ») : temps contrôlé ; tester le comportement ; dédoublonner `motion` ; captures à instants clés validées par l'utilisateur ; projet WebKit ; `perf` seule en médiane. Les composants ne changent pas, sauf le défaut préexistant de défilement de `lc-data-table` (§3).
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

- Modifier les composants ou les valeurs de mouvement.
- Installer WebKit dans ce conteneur (indisponible ici) : les suites tournent sous WebKit sur le Mac de l'utilisateur ou en CI.
- `fidelite` sous WebKit : elle compare au site Talmo relevé sous Chrome ; elle reste Chromium.
- Captures sur Mac : la comparaison d'images se fait sur une seule plateforme, Linux / Chrome (ce conteneur et la CI) ; sur Mac, les suites tournent sans elle.
- Le KO préexistant « motion CA-26 reduced 360px défilement du conteneur conservé » (`lc-data-table`) : correctif à part (test qui échoue d'abord, puis correctif), lancé en T1 si la cause est le composant ; s'il vient du test, réparé dans la migration.

## 5. Solution proposée

- **Liste figée des critères (avant tout code)** : un extracteur relève les étiquettes de `check(...)` de toutes les suites (`CA-n`, `CA-T10`…) dans `tools/qa/criteres.json`, versionné ; la refonte doit garder la même liste (CA-7).
- **Lanceur commun** : `tools/qa/launch.mjs` choisit le moteur (`--browser chromium|webkit`, défaut chromium), remplace les ≈ 20 `chromium.launch` en dur et le canal forcé ; un moteur absent rend « non lancé », jamais un faux vert.
- **Temps contrôlé, deux mécanismes** :
  - (a) sonde WAAPI `tools/qa/motion-probe.mjs` pour les transitions CSS, `lcAnimate` et les animations Angular : un enregistreur posé avant l'action (`addInitScript` qui enveloppe `Element.prototype.animate`, plus `animationstart` / `transitionrun`) capte aussi les animations déjà finies ; après l'action, pause, puis `currentTime` posé explicitement à 0, 25, 50, 75 % de `getComputedTiming().activeDuration` (délai et `fill` compris), lecture de la position réelle (`getBoundingClientRect`) et de l'opacité calculée ; durée, délai et courbe lus sur `getTiming()` ; à 100 %, lecture de l'état final (élément retiré, éléments vivants) et non du rectangle, une sortie `animate.leave` retirant l'élément ; émulation du mouvement réduit gérée ;
  - (b) horloge simulée de Playwright (`page.clock`, déjà employée par `message-thread-browser.mjs`) pour ce qui avance par `requestAnimationFrame` : `lcCountUp`, `lcFlash`, ECharts (rendu SVG), démos pilotées en JavaScript ;
  - restent en temps réel, assumés : `perf`, les vérifications « plus rien ne bouge », l'amorçage de Storybook ; le geste de retour se teste par positions à des points du geste.
- **Comportement** : aucun test ne lit une chaîne `transform` / `translate` (l'aide non plus) ; positions et opacités mesurées à l'écran, focus, éléments vivants.
- **`fidelite`** : compare la progression de la position aux points de contrôle (pas un temps écoulé), avec la courbe par image clé.
- **Migration par famille** (tables et listes, indicateurs, pages et navigation, calendrier, téléphone et feuilles, graphiques), une branche ou un commit par famille, chacune validée par sa liste de critères et ses mutations ; dédoublonnage de `motion` contre les suites ciblées à partir de la table critère → suite ; lots parallèles dans `run.mjs` seulement une fois le temps contrôlé en place.
- **Captures** : `page.screenshot` + `pixelmatch` (devDependency de 3 Ko sans dépendance, justifiée : comparaison tolérante à l'anticrénelage), références dans `tools/qa/captures-reference/linux-chromium/`, option `--update` pour les régénérer, fichiers `actual` et `diff` en cas d'échec ; viewport et `deviceScaleFactor` fixés, police du kit chargée ; animations WAAPI en pause à 0, 50 et 100 %, compteurs et graphiques par l'horloge simulée ; stories (annexe) ; tolérance : `maxDiffPixelRatio` 0,1 %, seuil de couleur 0,1.
- **`perf`** : seule, médiane de 5 passes, seuil 500 ms, garde-fou 1 000 ms (inchangé).

## 6. Cas limites

- Animation à délai, `fill`, `playbackRate` ≠ 1 ou pilotée par le défilement : la sonde raisonne en `activeDuration` / `endTime`, jamais en durée brute.
- Pause d'une animation déjà commencée : `currentTime` toujours posé explicitement après la pause.
- Captures instables (polices, anticrénelage) : police chargée avant capture, tolérance ci-dessus.
- Risque d'un test trop indulgent en temps contrôlé (il ne voit plus un vrai saccadement) : `perf` et les captures restent les garde-fous.

## 9. Plan de test

- L'aide est testée elle-même : une animation connue (durée, courbe et distance fixées), positions attendues calculées à la main à chaque point.
- Mutations de contrôle nommées (au moins 6 : durée doublée, courbe linéaire, distance de glissement nulle, sortie retirée, cascade sans décalage, focus non rendu), chacune doit faire échouer le test attendu ; un changement de forme sans effet visible (`translateY(n)` → `translate(0, n)`) n'en fait échouer aucun.
- Trois passages complets, seuls puis en parallèle (suites en lots, machine chargée par les autres suites).
- Mouvement réduit : toute vérification « réduit = immobile » est accompagnée de son témoin « normal = anime » sur la même cible ; `still()` est vrai sur une liste vide, donc seul il ne prouve rien.

## 10. Critères d'acceptation

- [ ] CA-1 (O1) : `npm run qa` trois fois de suite, puis chaque suite seule : mêmes verdicts ; seuls KO admis, nommés : `axe-autres` (contrastes du curseur désactivé et du theme-builder). Tenu en partie le 2026-12-04 à `28ee0ac` : trois passes complètes vertes de suite (51 suites sur 51, aucun KO, y compris `axe-autres`). « Chaque suite seule » n'a pas été lancé tel quel : 44 suites en navigateur ont tourné ensemble, cinq fois de suite (`--only`, à `2195bc4`), toutes vertes ; `unit`, `statique`, `outils`, `axe`, `axe-autres`, `snippets` et `controls` n'ont tourné que dans les passes complètes (`2026-12-reste-a-faire-du-kit.md`, section 4).
- [ ] CA-2 (O1) : aucun test de mouvement (hors `perf`) ne compare un temps écoulé en millisecondes : durées et progressions lues sur `getComputedTiming()` ou l'horloge simulée.
- [ ] CA-3 (O2) : aucune lecture de chaîne `transform` / `translate` dans `tools/qa/`.
- [x] CA-4 (O2) : les mutations de contrôle du §9 font chacune échouer le test attendu ; le changement de forme n'en fait échouer aucun.
- [ ] ~~CA-5~~ (retiré des critères le 2026-11-29, décision de l'utilisateur : « je veux aucun test manuel à part pour vérifier pendant le développement » ; regard de l'utilisateur pendant le développement seulement) ; texte d'origine : les captures de référence des stories de l'annexe (0, 50, 100 %), générées sur Linux / Chrome, sont montrées à l'utilisateur et validées ; une différence au-delà de la tolérance fait échouer la suite `captures`.
- [ ] CA-6 (O4) : `--browser webkit` fonctionne sur toutes les suites sauf `fidelite` ; sans WebKit, le lanceur annonce « non lancé » ; la première passe WebKit (sur le Mac de l'utilisateur) rend une liste de KO classés (suite, cause), traitée à part.
- [ ] CA-7 (O5) : la liste des critères extraite après la refonte est identique à `tools/qa/criteres.json` ; la durée de `motion` est réduite d'au moins moitié par rapport à la mesure faite en T1 (cible chiffrée en T1).
- [ ] CA-8 : le KO « CA-26 reduced 360px défilement du conteneur » est expliqué ; s'il vient de `lc-data-table`, son correctif à part est livré avec un test qui échouait avant.

## 11. Découpage en tâches

- [x] T1 extracteur et liste figée des critères ; mesure de la durée de chaque partie de `motion` ; lanceur commun `launch.mjs` et migration des `chromium.launch` ; diagnostic de CA-26 (CA-6 partiel, CA-7, CA-8). M. Preuve : `criteres.json` versionné et `criteres.mjs --check` OK ; `launch.mjs` et `launch.test.mjs` ; `motion` mesurée à 851 s (cible ≤ 300 s) ; CA-26 diagnostiqué dans le composant (voir « Diagnostic CA-26 »).
- [x] T2 sonde WAAPI et enregistreur, avec ses tests ; migration de `fidelite` (CA-2). L. Preuve : `node --test tools/qa/motion-probe.test.mjs` 10/10 ; `fidelite` seule 5 passes et sous charge (`flip` + `indicators` en boucle) 2 passes : mêmes verdicts, 42 OK, 0 KO ; voir « Mesures et écarts T2 ».
- [x] T3 horloge simulée pour compteurs, flash et graphiques (CA-2). M. Preuve : `count-flash` seule 3 passes et sous charge (`flip` + `indicators` en boucle) 2 passes : 41 OK, 0 KO à chaque fois ; `criteres.mjs --check` OK ; voir « Mesures et écarts T3 ».
- [x] T4a (partiel de T4) boucle générale de `motion` sur la sonde et l'horloge simulée, chaînes relevées tour par tour, quatre stories à la fois (CA-2, CA-3, CA-7). Preuve : 1 514 OK, 0 KO ; `motion` 851 s → 300 s (une passe, machine seule) ; voir « T4a ».
- [x] T4b (partiel) dédoublonnage de `motion` contre les suites ciblées (2026-11-29, décision de l'utilisateur après audit des tests) : voir « T4b » au §13.
- [ ] Reportés : panneaux CA-7 / CA-8, listes, indicateurs, tracés, pages, calendrier, téléphone (migration en temps contrôlé) ; matrices de `fidelite` (CA-3).
- [ ] T5 (**retiré par décision de l'utilisateur du 2026-12-03 : « Retirer du plan »**, CA-5 avec lui) captures (pixelmatch, références Linux / Chrome, `--update`), validation par l'utilisateur (CA-5). M.
- [ ] T6 (reporté) mutations de contrôle (**fait le 2026-12-04, §13**), trois passages (**tenus le 2026-12-04** : trois passes vertes de suite à `28ee0ac`, après les séries qui ont corrigé les défauts de banc trouvés ; `2026-12-reste-a-faire-du-kit.md`, section 4), `tools/qa/README.md` (CA-1, CA-4). M.

## 12. Risques et questions ouvertes

- **Choix par défaut à confirmer** : stories capturées (annexe) ; tolérance des captures ; réduction de moitié de `motion` (cible chiffrée en T1).
- **Risques** : volume (≈ 8 600 lignes de tests), atténué par la liste figée des critères, la migration par famille et les mutations ; écarts WebKit inconnus avant la première passe sur Mac.
- **Question ouverte, à poser à l'utilisateur** : faut-il finir la migration en temps contrôlé des familles reportées de `motion` (§ 11, « Reportés »), pour gagner environ une minute sur une suite de six minutes (CA-7 : 360 s mesurées, cible 300 s), ou l'abandonner ? Recommandation de la session : l'abandonner. Sans réponse : rien ne change.

## Annexe : stories capturées

`layout-app-shell--animation` (page), `layout-card--animation` (cascade de cartes), `qa-motion-table--grouped` (tableau groupé), `data-tree-table--overview` (arbre), `layout-disclosure--overview` (accordéon), `overlays-sheet--animation` (feuille), `navigation-tabs--overview` (onglets), `charts-bar-chart--animation` (graphique), `feedback-toast--animation` (toast), `forms-message-composer--playground` (compositeur) ; à 1280 et 390 px, en clair.

## 13. Relectures et écarts
- 2026-11-28, `qa-engineer` (relecture) : deux mécanismes de temps contrôlé (WAAPI et horloge simulée pour le rAF) ; enregistreur posé avant l'action pour les animations déjà finies ; lecture à 100 % sur l'état final (sorties Angular) ; `pixelmatch` au lieu de `toHaveScreenshot` (absent hors `@playwright/test`) ; références par plateforme (décision : Linux / Chrome seulement) ; lanceur commun avant la migration ; `fidelite` hors WebKit ; liste figée des critères extraite avant tout code ; cible de durée de `motion` chiffrée après mesure ; découpage réévalué (migration par famille).

### Mesures T1 (2026-11-28)

Suite `motion` (`node tools/qa/storybook-browser.mjs motion`, ce que lance `run.mjs`), seule, machine sans autre charge, Chrome 158 installé dans ce conteneur (le Chromium de Playwright n'y est pas installé ; le préchargement `chan-int.cjs` redirige `chromium.launch()` vers le canal chrome, et la mesure l'a utilisé par ce canal), Storybook construit depuis cette branche ; chronomètre par section (copie jetable du script, non versionnée). Le lanceur commun, lui, lance le Chromium de Playwright sans canal (décision de relecture T1) : sur un poste qui l'a, les durées peuvent différer légèrement ; la mesure sert de référence de proportions et de cible, à refaire en fin de T4 avec le même moteur. Total **851 s** (14 min 12 s) pour 1 512 vérifications OK.

| Section (6 contextes : normal, réduit, forcé × 1 280 / 360 px) | Durée | Part |
|---|---|---|
| Boucle générale des stories d'animation (CA-3, 5, 16, 31 ; 37 stories × 4 contextes) | 583 s | 68 % |
| Panneaux CA-7 / CA-8 (entrée, fermeture, réouverture) | 136 s | 16 % |
| Listes (`motionList`, CA-20 à CA-26) | 46 s | 5 % |
| Indicateurs (`motionIndicators`) | 29 s | 3 % |
| Tables (`motionTables`) | 17 s | 2 % |
| `lc-data-table` téléphone + cascade 1 280 px | 15 s | 2 % |
| CA-7b retournement | 11 s | 1 % |
| CA-6 boutons | 6 s | 1 % |
| `lcReveal` / `lcStagger` | 5 s | 1 % |
| Calendrier | 3 s | < 1 % |

Par contexte : normal 360 px 311 s, normal 1 280 px 213 s, réduit 1 280 px 128 s, réduit 360 px 123 s, forcé 1 280 px 45 s, forcé 360 px 30 s. Stories les plus longues de la boucle générale (4 contextes) : `overlays-sheet` 38 s, `layout-app-shell` 36 s, `feedback-status-badge` 35 s, `data-data-table` 34 s, `data-kpi-card` 33 s, `forms-date-input` 28 s ; moyenne 15,7 s par story. Le temps passe dans les attentes en temps réel de la fin des animations (le « Rejouer » est attendu deux fois par story).

**Cible chiffrée** (CA-7) : **≤ 300 s** pour `motion` complète, soit − 65 % (objectif O5 « moins de 5 minutes ») ; plancher d'acceptation : ≤ 425 s (moitié de 851 s). Le levier principal est la boucle générale (583 s) : en temps contrôlé, elle ne doit plus attendre les animations en temps réel, et les stories déjà vérifiées par une suite ciblée (CA-5 par `reveal`, `indicators`, `fill-draw`…) sortent du dédoublonnage.

KO de la mesure : `CA-26 reduced 360px défilement du conteneur conservé` (préexistant, voir ci-dessous) et, une fois, `CA-3 reduced 360px feedback-spinner--animation « Rejouer »` (animation encore `pending` après une image : faux échec de charge déjà connu, §1).

### Diagnostic CA-26 (T1)

Le KO est **dans le composant**, pas dans le test. Reproduction : `motionList` seule à 360 px en mouvement réduit, trois fois de suite : `scrollTop` du conteneur `.lc-data-table__scroll` 60 → **108** après le filtre « Beta », → 60 après le retrait. Normal 360 px : 60 → 60 → 60 (OK). Preuve de la cause : avec `overflow-anchor: none` posé sur le conteneur, la même séquence en réduit donne 60 → 60 → 60 (OK). Cause : `data-table.component.ts` (effet autour de la ligne 256) ne rétablit le `scrollTop` que sur la branche animée (`if (!changed || lcPrefersReducedMotion()) return;` précède la sauvegarde / restauration) ; en mouvement réduit les lignes sont remplacées à la volée, le corps n'est pas masqué, et l'ancrage de défilement du navigateur décale le conteneur de + 48 px. Le test vérifie un comportement voulu (position conservée, tolérance 8 px) : il reste tel quel. Correctif à part (CA-8) : soit sauvegarder / restaurer `scrollTop` aussi en réduit, soit `overflow-anchor: none` sur `.lc-data-table__scroll` ; le test qui échoue avant est déjà `CA-26 … défilement du conteneur conservé` (relance : `motionList` à 360 px réduit).

### Mesures et écarts T2 (2026-11-28)

- **Sonde** `tools/qa/motion-probe.mjs` : `installProbe(page)` (enregistreur posé avant la navigation), `probe(page, action, { select, points, shared, quiet })`, `still(résultat)`. Tests : `tools/qa/motion-probe.test.mjs` (`node --test`, pas une suite navigateur : elle n'ajoute aucun critère à `criteres.json` ; se saute si le moteur est absent). Limites (`shortcut:` de l'en-tête) : tout est figé à la création, donc une animation lancée à la fin d'une autre (chaîne) n'apparaît pas ; le délai d'une animation CSS n'est vu qu'à l'image suivante (pas d'événement de création) ; les chronologies de défilement sont ignorées.
- **`fidelite` avant migration** (une passe, machine seule) : 41 OK, 1 KO : `d19 … temps à 25 % : 449,6 ms attendu 432,5 ms (±16,7)`, faux échec de charge. **Après** : 42 OK, 0 KO, d19 à −1,7 / −1,5 / −6,1 / −3,4 ms de façon répétable. Seules passes différentes du reste : la 1re passe après migration (voir d41).
- **Migration** : le relevé WAAPI part de l'enregistreur de la sonde (une animation déjà finie à la lecture n'est plus perdue) ; les démos en rAF (d14, d19, d24) lisent leurs valeurs sur l'horloge simulée de Playwright (`page.clock`, pas de 16 ms), à tolérance inchangée (±16,7 ms sur le temps à progression égale). Les 44 démos et `fidelite.json` ne changent pas. Message de moteur : l'empreinte est relevée sous le Chromium de Playwright.
- **Écart, CA-3 de `fidelite` reporté en T4** : `state()` calcule encore une matrice depuis `getComputedStyle().translate` / `.transform`, et `fidelite.json` enregistre ces matrices (`m`). La remplacer par des rectangles mesurés oblige à re-relever les 44 empreintes et à revoir les tolérances (CA-20), ce qui dépasse l'outillage de T2 ; à faire avec la migration des familles.
- **`criteres.json`** : régénéré, la liste change de 12 étiquettes, toutes dans `page-transitions-browser.mjs` (arrivées par la fusion de main), aucune par T2.
- **d41** : un KO isolé à la 1re passe après migration (`#2 div.day-ev 0 % m5 = 0 attendu 8`, 3 pages en parallèle), jamais revu ensuite : 7 passes complètes (dont 2 sous charge) et 8 lancements de `d41 d61 d29 d60` sous charge, nouvelle et ancienne version côte à côte, tous OK. Non reproduit : l'enregistreur n'est ni confirmé ni écarté ; à surveiller dans les trois passages de T6.
- **Consignes T4** : la sonde expose `chained` (cibles des animations nées après les `finish()`) ; chaque test vérifie `chained.length === 0` ou mesure la seconde animation par un second `probe`. Toute vérification « réduit = immobile » porte son témoin « normal = anime » sur la même cible (§9).
- **Moteur absent** : les tests de la sonde ne sont plus dans la suite `statique` mais dans la suite navigateur `motion-probe` de `run.mjs` (`node tools/qa/motion-probe.test.mjs`, code 3 « non lancé » sans moteur) ; sous `node --test` sans moteur, ce code 3 compte comme un échec du fichier.

### Mesures et écarts T3 (2026-11-28)

- **Suite migrée** : `count-flash-browser.mjs` seule (CA-3 compteur et flash 1 280 / 360 px, CA-14, CA-15, stories Animation de `lcCountUp` et `lcFlash`) ; mêmes 41 vérifications, mêmes étiquettes (`criteres.mjs --check` OK, `criteres.json` inchangé). Compteurs : `page.clock.install()` avant la page, `pauseAt` avant l'action, `runFor(16)` par image et relevé des textes ; le temps d'un compte est le temps simulé (dernier changement entre 60 % de `--lc-count-up-duration` et sa durée + une image). Flash (WAAPI, pas de rAF) : sonde, couleur lue à 0, 50 % et à la fin (`styles`), durée et courbe lues sur `getComputedTiming()`, « color seulement » prouvé par une cible qui ne bouge ni ne s'efface à aucun point ; `chained.length === 0`. « Aucune animation 1,2 s » de la première valeur : 75 images simulées. L'annulation du rAF à la destruction est gardée (l'enregistreur de rAF enveloppe les images simulées) : c'est aussi ce qui faisait échouer la suite une fois sur deux en temps réel (`cancelled: 0` avant, 1 KO sur 2 passes).
- **Témoins « normal = anime »** (§9) ajoutés dans les étiquettes existantes, sur la même cible et la même largeur : compteur réduit (≥ 6 valeurs en normal), flash réduit (une animation de couleur en normal, `still()` en réduit).
- **Sonde** : option `styles` (propriétés calculées lues à chaque point et à la fin) et son test ; `node --test tools/qa/*.test.mjs` 97/97.
- **Graphiques** : aucune suite navigateur de graphiques ne reste en temps réel hors `fidelite` (d14, d19, d24 en rAF simulé depuis T2) ; la partie « graphiques » de `storybook-browser.mjs` (lignes 52-58) attend un tracé qui ne bouge plus après un changement de thème, ce n'est pas un test de mouvement ; `chart-motion.static.test.mjs` est statique. Rien d'autre à migrer ici.
- **Hors T3, laissé à T4** : `indicators-browser.mjs` et `fill-draw-browser.mjs` n'ont ni compteur, ni flash, ni graphique (WAAPI : famille indicateurs) ; la boucle générale de `storybook-browser.mjs motion` contient les stories `layout-count-up--animation` et `layout-flash--animation` (CA-3, 5, 16, 31) avec les autres : à migrer avec cette boucle.
- **Durée de `count-flash`** (seule, Chrome 158 par le canal du préchargement) : avant 19 s (2 passes, dont 1 KO de faux échec) ; après 15 s (6 passes, 14 à 16 s ; 14 à 17 s sous charge).
- **Écart, correctif dans la suite** : `page.clock.pauseAt(Date.now() + 100)` échoue (« Cannot fast-forward to the past ») si la machine tarde plus de 100 ms entre la lecture et l'arrêt : vu une fois sur 4 passes (2 blocs KO). `freeze()` relit avec des marges de 200 ms, 1 s puis 5 s. `motion-fidelity.mjs` (T2) garde la marge de 100 ms : même risque sous forte charge, à corriger avec T4 ou T6.
- **Écart réglé (relu le 2026-12-04)** : `motion-fidelity.mjs` n'a plus la marge de 100 ms : il utilise `freezeClock` de `tools/qa/motion-probe.mjs` (marges de 200 ms, 1 s puis 5 s) ; `grep -rn pauseAt tools/qa/` ne trouve plus que cette aide.

### Mesures et écarts T4a (2026-11-28)

- **Reliquats de T3** : le flash relancé est prouvé en temps posé (première animation avancée à 500 ms par la sonde, puis relancée : l'ancienne est remplacée, la nouvelle repart de 0, une seule animation), sans `setTimeout` réel, étiquette inchangée ; évaluation sans effet retirée ; commentaire de `freeze` fusionné ; `motion-fidelity.mjs` utilise les mêmes marges d'arrêt de l'horloge (200 ms, 1 s, 5 s).
- **Boucle générale des stories d'animation** (`storybook-browser.mjs motion`, CA-3, 5, 16, 31 ; mêmes étiquettes, `criteres.json` inchangé) migrée : sonde WAAPI (`installProbe` + `probe`) pour toute animation du navigateur (durée, délai, propriétés animées, sélecteurs de la liste blanche de CA-5 lus sur l'animation ; défilement horizontal de CA-31 à 0, 50 et 100 %) ; `page.clock` pour tout ce qui avance par minuterie ou rAF (compteurs, canvas, graphiques ECharts, séquences de `replayable` : ouverture d'un tiroir 250 ms après « Rejouer ») : le clic et les images de 100 ms simulées (1 s au moins, 8 s au plus, arrêt après 800 ms simulées sans nouvelle animation ni changement du DOM ou d'un canvas). « Rejouer relance une animation » (CA-16b) = animation du navigateur née du clic, ou DOM / canvas changé en temps simulé. Plus aucune attente de la fin d'une animation : les animations finies en cours sont terminées d'un coup (`finish()`), les panneaux fermés par Échap sans attente.
- **Sonde** : `animations[i]` porte aussi `props`, `pseudo` et `matches` (option `match`), `chainedInfo` décrit la seconde étape d'une chaîne, option `overflow` ; test ajouté (14/14).
- **Témoin « normal = anime »** : le CA-3 réduit d'une story exige que son « Rejouer » ait animé (ou changé le DOM) dans le contexte normal de même largeur.
- **Lecture « réduit »** : CA-3 vérifie désormais durées et délais de toute animation née du rejeu, seconde étape d'une chaîne comprise (≤ 0,01 ms) ; une animation SVG de durée 0 née après la première image n'est pas un échec (premier essai : 6 KO à tort sur `forms-segmented-control` et `navigation-nav-group`, corrigé).
- **Option `--ca31-page-neuve` retirée** (`run.mjs`, README, `storybook-browser.mjs`) : la sonde mesure toujours sur la même page, l'ancien mode n'a plus d'objet.
- **Restent en temps réel** : l'ouverture de chaque story (amorçage de Storybook, ≈ 0,9 s × 148 contextes ≈ 130 s, le plancher de la boucle) et l'attente de 200 ms sans nouvelle animation de la sonde avant de mesurer (sans effet sur les valeurs lues).
- **Chaînes** (relecture de T4a) : après les `finish()`, la sonde relève jusqu'à 10 tours « deux images → nouvelles animations → scrutées (défilement horizontal à 0, 50 %, fin ; propriétés, durée, itérations) → terminées → horloge simulée avancée de 250 ms » ; arrêt après 2 tours sans rien de nouveau. Tout est dans `chainedInfo` (étape B née de la fin de A, étape C née d'une minuterie après B…) ; test de la sonde : A, B à la fin de A, C par `setTimeout(300)` après B, B et C vues avec leur défilement (15/15 tests ; `node --test tools/qa/*.test.mjs` 99/99).
- **Chaînes, avant et après** (preuve sur un worktree jetable du commit `b5aa88a`, Storybook courant, passe de `motion` complète) : les deux listes ne coïncident pas parce qu'elles ne mesurent pas la même chose. L'ancienne ligne `INFO … chaîne d'animations` (20 stories : `buttons-button`, `buttons-theme-toggle`, `data-data-table`, `data-kpi-card`, `feedback-message-thread`, `feedback-progress-bar`, `feedback-toast`, `forms-combobox`, `forms-date-input`, `forms-message-composer`, `forms-segmented-control`, `forms-switch`, `layout-disclosure`, `navigation-menu`, `navigation-nav-group`, `navigation-tabs`, `overlays-dialog`, `overlays-drawer`, `overlays-sheet`, `overlays-toggletip`) signalait toute animation vue plus d'une image après le clic, pas seulement une étape née de la fin d'une autre. La sonde enregistre ces animations comme les autres (elles naissent pendant l'enregistrement, figées) : `chainedInfo` ne contient que les étapes nées après les `finish()`, et la liste « après » est **vide** sur la passe complète (une seule fois vue, `forms-date-input`, avant l'allongement de la fenêtre simulée : l'étape tardive est maintenant enregistrée normalement). Preuve que rien n'échappe : le nombre d'animations lues par CA-5 est supérieur ou égal à l'ancien pour chaque « Rejouer » (ex. `layout-draw` 2 → 4, `forms-date-input` 35 → 77, `feedback-message-thread` 9 → 39) sauf `feedback-progress-bar` n°2, 11 → 10 (deux relevés réels indépendants de l'ancien code donnent 10, le 11 était une animation de plus due au hasard de la charge). Cause des écarts « plus » : la fenêtre simulée va jusqu'à 3 s sans nouveauté (l'ancienne s'arrêtait à 0,9 s) ; ex. `layout-draw` rejoue son tracé 1,2 s après le premier.
- **Écart +2 (1 512 → 1 514)** : même passe `motion` complète, ancien worktree (`b5aa88a`) contre la boucle migrée, lignes `OK` et `KO` triées : 1 514 lignes de part et d'autre, **0 KO** des deux côtés, et les 1 514 libellés (70 premiers caractères) sont identiques ; seules les valeurs mesurées en détail changent (écarts de CA-26 à ± 6 ms, positions de CA-2b à 0,1 px, rangées de CA-2 à ± 1 ms, détail `[]` de CA-3 retiré du libellé affiché). Les 2 lignes de plus que la mesure de T1 (1 512 OK) sont les deux KO qu'elle portait : `CA-26 reduced 360px défilement du conteneur conservé` (corrigé sur main, présent et OK dans les deux passes) et le faux KO `CA-3 reduced 360px feedback-spinner--animation « Rejouer »` (animation encore `pending`, faux échec de charge connu), plus rien à signaler depuis que la mesure ne dépend plus du temps. Aucun critère ajouté ni perdu (`criteres.mjs --check`).
- **CA-3 réduit** : la mesure porte désormais sur « durée et délai ≤ 0,01 ms, aucune boucle infinie » (`iterations === Infinity` refusé, en plus des durées et délais), seconde étape d'une chaîne comprise ; l'étiquette ne change pas.
- **Fenêtre et parallélisme** : la fenêtre simulée est en pas de 100 ms puis de 600 ms une fois le calme venu (3 s sans nouveauté au moins, 12 s au plus) ; la boucle ouvre 4 stories à la fois, chacune dans un contexte à elle (l'horloge simulée est celle du contexte) : le temps est posé, la charge ne change aucun verdict.
- **`freezeClock`** est définie une fois dans la sonde et utilisée par `count-flash`, `fidelite` et la boucle.
- **Durées** (Chrome 158 par le canal du préchargement, machine seule ; mesures après la relecture : chaînes, fenêtre simulée, 4 stories à la fois) : `motion` complète **851 s → 309 s et 320 s** (− 63 %, plancher d'acceptation de 425 s tenu, cible de 300 s à 3 % près) ; boucle générale **583 s → 79 s et 84 s** (durée réelle de la boucle, 4 stories à la fois ; première version séquentielle de la migration : 184 s et 192 s, 402 s et 415 s en tout) ; reste de `motion` ≈ 230 s (panneaux CA-7 / CA-8, listes…), à migrer en T4b. Sous charge (`flip` en boucle) : 349 s. Verdicts : 1 514 OK, 0 KO à chaque passage (2 seuls, 1 sous charge). `count-flash` : 41 OK ; `fidelite` : 42 OK.
- **Écart** : le dernier commit de reliquats contient le retour de l'étiquette de CA-15 « relancé » à sa forme d'origine (fait avec la boucle).

### Clôture (2026-11-28)
- Décision de l'utilisateur : clore le chantier pour avancer (« Clore et passer à #28 »). Livré : T1, T2, T3, T4a et les réserves de sa relecture (`a83ada3` : contexte fermé et échec écrit si une story lève ; `608b0cd` : la chaîne s'arrête après 3 s simulées sans nouveauté, étape tardive testée).
- Mesure finale : `motion` complète 300,0 s (une seule passe, machine seule, Chrome 158 par le préchargement), 1 514 OK, 0 KO ; `node --test tools/qa/*.test.mjs` 100/100 ; `criteres.mjs --check` inchangé. La cible de 300 s est tenue de justesse et sur une passe : sous charge, la dernière mesure (T4a) donnait 349 s.
- Reporté, non prouvé : CA-5 (captures, T5), CA-1 et CA-4 (mutations, T6) ; CA-7 seulement pour la boucle générale (les autres familles restent en temps réel) ; CA-3 de `fidelite` (matrices). Relecture de code : T4a APPROUVÉ ; ses réserves 2 et 3 traitées sans nouvelle relecture, réserve 1 (preuve avant / après statistique) acceptée.


### T4b et nettoyage des faux échecs (2026-11-29)
Décision de l'utilisateur après audit des tests. Branche `test/qa-faux-echecs`, un commit par point.
- **Table critère → suite ciblée** (le dédoublonnage est limité à ce que la suite prouve déjà ; la boucle générale de `motion` garde pour toutes les stories CA-16b « Rejouer relance une animation », CA-3 « réduit = immobile » avec son témoin normal, CA-16a et CA-16c) :

| Story d'animation | Suite ciblée | CA-5 (propriétés animées) | CA-31 (360 px sans défilement horizontal) |
|---|---|---|---|
| `layout-count-up--animation` | `count-flash` | retiré de la boucle : aucune propriété CSS animée (compteur en JavaScript) | reste dans la boucle |
| `layout-flash--animation` | `count-flash` | retiré : CA-15 « propriété color seulement » | reste |
| `layout-fill--animation`, `layout-draw--animation`, `layout-pulse-lift--animation` | `fill-draw` | retiré : CA-12 / 13 (scale, stroke-dashoffset), CA-30 (transform, opacité) | reste |
| `layout-page--animation` | `split-text` | retiré : CA-5 lettres et trait | reste |
| `buttons-theme-toggle--animation` | `theme-toggle` | retiré : CA-29 (clip-path du pseudo-élément) | reste |
| `forms-segmented-control--animation` | `indicators` | reste (la suite ne borne pas les propriétés animées) | retiré : CA-31 de `indicators` |
| `buttons-button`, `forms-switch`, `navigation-tabs`, `navigation-nav-group`, `navigation-stepper`, `overlays-sheet`, `layout-app-shell` et les autres | `indicators`, `ios-motion`, `page-transitions` | reste : aucune suite ne prouve la liste blanche de ces stories | reste |

  CA-3 (réduit) de ces stories est aussi prouvé par leur suite, mais la boucle le garde (c'est l'un des deux contrôles). Code : `CA5_PROVEN_BY` et `CA31_PROVEN_BY` dans `storybook-browser.mjs`.
- **Faux échecs corrigés** : `treegrid` (seuils de 500 ms retirés, CA-2 aux instants posés par la sonde, qui lit désormais `inert`, le focus et des comptes) ; `dom` CA-6 (cause : `#error-message` est dans le HTML d'`iframe.html` avant tout rendu, l'attente retournait tout de suite ; sous 8 boucles CPU l'ancien code donnait 2 KO, le nouveau 0) ; `ios-motion` (jetons lus dans `motion-values.json`, un seul geste de la feuille ; repli CA-3 / CA-3b figé à la création des animations) ; `thread` (rectangles comparés entre eux).
- **`page-transitions`** : le scénario `geste` (CA-34a) est joué par défaut (il était hors défaut : `npm run qa` ne le jouait jamais).
- **Écart, `layout-app-shell--animation` CA-31 (« Rejouer » n°3 et n°4) : vrai défaut du composant, test inchangé.** Après « Rejouer » n°2 (page d'une demande, bouton retour `‹ Mes demandes` de 180 px) puis n°3 (défilement de 120 px : le titre vient dans l'en-tête), `span.lc-shell__title--shown` occupe 208-326 px et `div.lc-shell__header-content` (« Application ») est réduit à 6 px (338-344) : son texte déborde, `scrollWidth` 428 pour 360. Le débordement n'existe pas avant le défilement ; il persiste pour « Rejouer » n°4. À corriger dans `lc-app-shell` (en-tête mobile).
- **Décision de l'utilisateur, 2026-12-03, sur cet écart** (question posée : que doit faire l'en-tête quand le titre apparaît au défilement ? réponse : « Masquer le contenu ») : sur téléphone, pendant que le titre est affiché dans l'en-tête au défilement, le contenu projeté de l'en-tête (`[lcShellHeader]`) est masqué ; il revient quand on remonte en haut. Plus rien ne déborde. Correctif dans `lc-app-shell` (branche `fix/qa-kit-au-vert`), CA-31 inchangé.
- **Écart, CA-T13 du fil de messages** : quand un message arrive pendant l'entrée du précédent, la bulle précédente se décale de 0,7 à 2 px (relevés +1,99 et −0,68 px) : composition de l'entrée en cours et du glissement. Le test borne le saut à une `bubble-gap` ; à examiner côté composant. **Corrigé le 2026-12-03** : le glissement animait `transform: translateY`, appliqué dans le repère mis à l'échelle par l'entrée en cours, ce qui raccourcissait le décalage de delta × (scale − 1) ; il anime désormais `translate`. Le test est resserré à ± 1 px, l'entrée du premier figée à 60, 100, 150 et 200 ms (avant correctif : −15,2 px à 60 ms, +3,9 px à 150 ms, +1,5 px à 200 ms ; après : aucun saut).
- **Mesure T4b** (`motion` seule, même machine, l'une après l'autre) : avant 361 s et 1 512 OK, après 360 s et 1 494 OK (18 vérifications de moins, 2 KO identiques : le défaut de `lc-app-shell` ci-dessus). Le dédoublonnage ne réduit pas la durée : elle vient de l'ouverture de chaque story (≈ 25 s par contexte) et des sections hors boucle (panneaux, listes). **CA-7 (≤ 300 s) reste non tenu** sur cette machine ; il demande la migration des sections restantes.

### Mutations de contrôle (T6, 2026-12-04)
Copie jetable du dépôt (worktree à `HEAD`, supprimée ensuite), un Storybook construit par mutation, la suite la plus étroite qui doit la voir, lancée depuis le dépôt avec `STORYBOOK_DIR`. Tableau complet, libellés exacts et façon de rejouer : `tools/qa/README.md`, « Mutations de contrôle ».

| Mutation | Suite | KO | Verdict |
|---|---|---|---|
| Durée doublée (feuille) | `ios-motion … sheet` | 12 | échoue : OK |
| Courbe linéaire | idem | 4 | échoue : OK |
| Distance de glissement nulle | idem | 3 | échoue : OK |
| Sortie retirée | idem | 7 | échoue : OK |
| Cascade sans décalage (`motion.css`) | `indicators` | 2 | échoue : OK |
| Cascade sans décalage (rang de `lcReveal`) | `reveal` | 6 | échoue : OK ; `indicators` ne la voit pas : la mutation visait la mauvaise couche pour cette suite, pas un trou (les onglets posent leur rang eux-mêmes, `tabs.component.ts` `revealPanel`) |
| Focus non rendu | `ios-motion … sheet` | 1 | échoue : OK |
| Changement de forme sans effet | idem | 0 | aucun échec, comme exigé : OK |

Aucun trou : aucun test ajouté ni resserré pour les mutations. Limites : la durée est doublée par `updateTiming` sur l'animation de la feuille, pas sur un jeton (un jeton se compile dans `packages/tokens/dist` : reconstruction hors de cette passe) ; les trois passages complets de T6 (CA-1) restent à faire.

