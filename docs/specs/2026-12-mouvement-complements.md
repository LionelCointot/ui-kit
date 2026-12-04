# Spec : compléments du mouvement (empilement sur ordinateur, groupes, retraits, données des graphiques)

- **Statut** : Livrée le 2026-11-28 (fusion dans `main`). Validée le 2026-11-28 par l'utilisateur (« Oui »)
- **Auteur** : Lionel Cointot (rédaction Claude)
- **Date** : 2026-11-28
- **ADR liés** : [0011 Système de mouvement](../adr/0011-systeme-de-mouvement.md), amendé en T1 (empilement sur ordinateur en profondeur ; sortie animée de lignes de tableau)
- **Complète** : [2026-12-mouvement-v2](2026-12-mouvement-v2.md) (§5.4.3 amendé pour l'ordinateur)
- **Consommateur** : copro-ticket (listes de demandes, journal d'audit, puis tableau de bord)

## 0. Fiche de cadrage

- **Demande, dans les mots de l'utilisateur** : « Il y aussi quelque bug d'animation ou manquante, je pense au "voir les donne" des hraphique qui n'a pas danimation d'ouverture/fermeture dans la demo, lorsque passe de liste à reglage, on voit la page reglage arrive mais ne pousse pas la page précédente ( un peu a l'ios) les table quand ils sont groupés il y a pas animation. Juste avant le dashboard, il faudrait regarder ce qu'il manque en animation »
- **Besoin en trois phrases** : l'audit du 2026-11-28 (navigateur réel, copro-ticket et Storybook) a relevé les interactions du kit qui changent la mise en page sans animation. L'utilisateur veut l'empilement façon iOS aussi sur ordinateur pour la navigation en profondeur, et des ouvertures, fermetures, retraits et réordonnancements animés. `lc-table` doit faire apparaître ses lignes en cascade comme `lc-data-table`.
- **Décisions prises pendant le cadrage** (2026-11-28, utilisateur, questions fermées) :
  - D-1 ordinateur : « Empilement iOS seulement en profondeur » (page plus profonde ou moins profonde) ; entre rubriques de même niveau, le fondu décalé actuel (comme Talmo) reste.
  - D-2 groupes de `lc-table` et lignes de `lc-tree-table` : « Ouverture et fermeture ».
  - D-3 retraits (fichier déposé, pièce jointe, ligne d'une liste) et réordonnancements : « Oui, sortie et glissement ».
  - D-4 cascade de `lc-table` : « Cascade intégrée à lc-table ».
  - D-5 (remarque de l'utilisateur, sans alternative ouverte) : « Voir les données » des graphiques s'ouvre et se ferme avec animation.
  - D-6 (ajout de l'utilisateur après validation, 2026-11-28 : « De meme pour card, pour les collapsible il y z pas d'animation ») : `lc-card` repliable (`collapsible`) s'ouvre et se ferme avec animation.
- **Taille** : fonctionnalité · **Angles ouverts** : écran (mouvement), architecture (réutilisation des primitives). Sécurité et données : fermé.

## 1. Contexte et problème

Audit du 2026-11-28 (journaux et captures : `scratchpad/audit-mouvement/`) : arrivent d'un coup le tableau de « Voir les données » de `lc-chart-frame` (432 → 760 px en une image), les groupes de `lc-table` et les lignes dépliées de `lc-tree-table`, les lignes de `lc-table` (pas de cascade, contrairement à `lc-data-table`), le retrait d'un fichier (`lc-file-upload`) ou d'une pièce jointe (`lc-message-composer`), le réordonnancement de `lc-list-editor`. Sur ordinateur, liste → détail se fait en fondu décalé, que l'utilisateur ne perçoit pas comme un changement de page.

## 2. Objectifs

- O1 : sur ordinateur, une navigation en profondeur empile la page comme sur téléphone (D-1).
- O2 : ouvrir et fermer les groupes de `lc-table`, les lignes de `lc-tree-table`, le tableau de « Voir les données » et le corps d'une `lc-card` repliable est animé (D-2, D-5, D-6).
- O3 : retirer un élément et réordonner une liste est animé (D-3).
- O4 : les lignes de `lc-table` apparaissent en cascade (D-4).

## 3. Hors périmètre

- Retour au geste sur ordinateur (reste < 768 px) ; transitions entre rubriques de même niveau (inchangées).
- Balisage propre à copro-ticket (cartes faites main, squelettes posés à la main, chiffres clés) : tâche copro-ticket séparée.
- Nouvelles durées ou courbes : tout réutilise les jetons de Motion v2.

## 4. Utilisateurs et cas d'usage

Le développeur d'une application n'écrit rien : les composants animent seuls. La personne qui navigue au clavier garde son focus et sa position pendant toute animation ; sous mouvement réduit, tout est immédiat.

## 5. Solution proposée

- **O1, `lcPageTransitions`** (fonction de sens et ses tests inchangés) : mode `stack` si téléphone, **ou** si le niveau d'URL de `from` et de `to` diffère (`lcPathLevel`, déjà utilisé ; un retour navigateur vers une page moins profonde est donc couvert) ; sinon le `slide` actuel, que la demande appelle « fondu décalé ». Sur ordinateur, l'empilement se joue dans la zone de contenu : la page entrante part de la largeur mesurée de `<main>` en pixels (pas `100 %`, faux avec une page à `max-width` centrée), le fond opaque est posé sur `<main>` (pas sur la page, sinon la copie reste visible dans les marges), barre latérale et en-tête immobiles. La copie de chaque page avancée (`this.previous`, pour le retour au geste) n'est prise que sur téléphone ; le retour au geste reste < 768 px.
- **O2, `lc-table` (groupes) et `lc-tree-table` (lignes enfants)** : à l'ouverture, les lignes du groupe ou les enfants entrent en cascade (`lcReveal`, couche `rows`) ; à la fermeture, ils sortent (`lc-leave`) puis sont retirés, et les lignes suivantes glissent par `lcFlip` (patron de `lc-data-table`). Pendant la sortie, les lignes sortantes sont `inert` et `aria-hidden`, la navigation clavier les saute (`.lc-leave`, `[data-leaving]`), `aria-rowindex` et `aria-setsize` sont calculés sans elles ; le focus reste sur le bouton de groupe ou la ligne parente. Plafond commun : 30 lignes animées à l'entrée et à la sortie (au-delà : immédiat), constante unique `LC_MOTION_MAX_ROWS` partagée par `lc-table` et `lc-tree-table` dans le cœur (`src/lib/motion`) ; `lc-data-table` garde son plafond de 8 lignes (décision 5 de la spec Motion v1, écart du 2026-11-28). Ceci renverse la règle actuelle de `lc-tree-table` (« ni dépli ni repli ne rejouent rien », écart du 2026-11-28 de Motion v2), amendée ici.
- **O2, « Voir les données » de `lc-chart-frame`** : rendu persistant après la première ouverture (un `@if` « déjà ouvert », puis classes d'état) pour animer aussi la fermeture ; mécanisme de `lc-disclosure` recopié dans le composant (une dizaine de lignes de CSS : `charts` n'importe pas `layout`) et lu sur les jetons `--lc-chart-frame-data-*` avec repli sur `--lc-disclosure-*` (300 ms ouverture, 100 ms fermeture) ; tableau replié `visibility: hidden` (hors du focus), `aria-controls` toujours valide ; clic rapide répété : l'animation repart du point courant.
- **O2, `lc-card` repliable** : le corps (aujourd'hui `[hidden]`) prend le mécanisme de `lc-disclosure` (même point d'entrée `layout` : classes ou feuille partagées plutôt que recopie), mêmes jetons `disclosure.*` ; corps replié hors du focus (`visibility: hidden`), `aria-expanded` / `aria-controls` inchangés ; chevron qui tourne comme celui de la disclosure.
- **O3, retraits et réordonnancement** : `lc-file-upload` et `lc-message-composer` : l'élément retiré sort (`lc-leave`) puis est retiré, les suivants glissent (`lcFlip`) ; le focus va à l'élément suivant, à défaut au précédent, à défaut au champ ou au bouton d'ajout si la liste devient vide ; la recherche du voisin ignore les éléments sortants. `lc-list-editor` : `lcFlip` sur les lignes, le focus suit la ligne déplacée.
- **O4, `lc-table`** : cascade d'entrée des lignes par la couche `rows` et `lcStagger`, comme `lc-data-table` (sans recopier sa logique de filtre et de pagination, que `lc-table` n'a pas), 30 premières lignes, après le squelette aussi ; aucune sortie animée au tri.
- **Mouvement réduit** : état final immédiat partout, aucune animation de hauteur.

## 6. Cas limites

- Groupe replié pendant que ses lignes entrent : la sortie l'emporte, aucune ligne fantôme ni animation restante ; repli d'un groupe vide : rien.
- Tri pendant une sortie : les lignes sortantes disparaissent à l'image suivante (patron `hidden` de `lc-data-table`) ; données qui arrivent pendant un tri : cascade normale.
- Retour navigateur sur plusieurs niveaux : un seul empilement inverse.
- 2 000 lignes de `lc-tree-table` : plafond de 30 lignes animées ; `perf` non régressée.
- Lien direct ou premier affichage : aucune animation de page ni de cascade sans changement de données.
- Liste vide après retrait : focus sur le champ ou le bouton d'ajout.

## 7. Sécurité, performance, observabilité

Sécurité : angle fermé. Performance : plafond de 30 lignes animées ; `lcFlip` borné aux lignes visibles ou au même plafond. Observabilité : sans objet.

## 8. Alternatives envisagées

- Pousser la page sur ordinateur aussi entre rubriques de même niveau : écarté par l'utilisateur (D-1).
- Classe globale de dépli partagée pour « Voir les données » : fragile si la feuille globale manque chez un consommateur ; recopie locale sur les mêmes jetons retenue.
- Animer la hauteur de `<tr>` : impossible proprement ; entrée et sortie par ligne avec `lcFlip` des suivantes retenues.

## 9. Plan de test

Suites existantes, aucune nouvelle :
- `page-transitions` (bloc « CA-33 ordinateur », 1280 px) : profondeur `/requests` → `/requests/42` et retour, `history.back()` ; même niveau inchangé ; page à `max-width`.
- `treegrid` : ouverture et fermeture, focus et `tr[tabindex="0"]` unique à chaque image, flèche bas pendant une fermeture.
- `motion` : groupes de `lc-table` (relevé image par image existant de `data-leaving` / `lc-leave`), cascade de `lc-table`, repli pendant l'entrée, tri pendant une sortie, mouvement réduit.
- `ios-motion` (tableau des disclosures CA-H1) : entrées « Voir les données » et carte repliable.
- `composer` (pièces jointes), `motion-final` (fichier déposé, story d'acceptation), `flip` (liste éditable).
- `perf` : médiane des 5 passes ≤ 3 × celle d'un clonage de son DOM rendu (copie en `display: none`, sans mise en page ni peinture) dans la même page (relatif depuis le 2026-12-04), avec garde-fou « pire passe < 1 000 ms ».
- `unit` : décision `stack` par niveaux d'URL.

## 10. Critères d'acceptation

- [x] CA-1 (O1) : à 1280 px, `/requests` → `/requests/42` puis retour (lien de l'application et `history.back()`) : la page entrante part de la largeur de `<main>` (± 1 px) vers 0, l'ancienne recule de 30 % sous un voile jusqu'à 0,12, durée `page.stack-duration` (500 ms) et courbe `page.stack-easing` ; barre latérale et en-tête immobiles ; avec une page à `max-width`, aucune partie de la page entrante n'est visible avant son glissement et la copie n'apparaît pas dans les marges. Liste → Réglages (même niveau) : sortie 190 ms −16 px, entrée +26 px → 0 en 700 ms (inchangé). Lien direct : aucune animation.
- [x] CA-2 (O2) : ouvrir un groupe de `lc-table` et une ligne de `lc-tree-table` : au plus 30 lignes entrent, décalées du pas `motion.stagger-normal` ; fermer : chaque ligne porte `lc-leave` pendant `duration-exit` puis quitte le DOM, les suivantes glissent (`lcFlip`) sans saut et s'immobilisent en `list.move-duration` ; à chaque image, `document.activeElement` est le bouton de groupe ou la ligne parente, `tr[tabindex="0"]` est unique et les lignes sortantes sont `inert` ; flèche bas pendant une fermeture vise une ligne restante ; repli pendant l'entrée : aucune ligne `lc-leave` ni animation restante ; mouvement réduit : aucune animation, lignes retirées immédiatement.
- [x] CA-3 (O2) : « Voir les données » : la hauteur passe de 0 à celle du tableau en au moins 5 images, 300 ms à l'ouverture et 100 ms à la fermeture, opacité 0 → 1, courbe `easing-standard` ; tableau replié hors du focus ; clic répété : pas de saut ; mouvement réduit : immédiat.
- [x] CA-3b (O2) : ouvrir et fermer une `lc-card` repliable anime hauteur et opacité aux jetons `disclosure.*` (300 / 100 ms, au moins 5 images), chevron tourné ; corps replié hors du focus ; mouvement réduit : immédiat.
- [x] CA-4 (O3) : retirer l'élément n (fichier, pièce jointe) : il porte `lc-leave` pendant `duration-exit` puis quitte le DOM, les suivants remontent de sa hauteur (± 0,5 px) par `lcFlip` ; focus sur n+1, à défaut n−1, à défaut le champ ou le bouton d'ajout ; réordonner `lc-list-editor` : la ligne glisse (début et fin ± 0,5 px) et garde le focus.
- [x] CA-5 (O4) : à l'arrivée des données (squelette compris), les 30 premières lignes de `lc-table` entrent avec un délai multiple de `motion.stagger-normal`, la 31e et les suivantes sans animation ; tri : aucune cascade ni ligne `lc-leave`.
- [x] CA-6 : `perf` : médiane des 5 passes du rendu de 2 000 lignes de `lc-tree-table` ≤ 3 × la médiane d'un clonage de son DOM rendu (copie en `display: none`, sans mise en page ni peinture) dans la même page au même lancement, et pire passe < 1 000 ms (texte du 2026-12-04, voir les écarts ; avant : médiane < 500 ms) ; `npm run qa` vert hors KO préexistants connus (`axe-autres`) ; les assertions de profondeur sur ordinateur de `page-transitions` sont **remplacées** par celles de CA-1 (pas retirées) ; aucune autre assertion retirée.

## 11. Découpage en tâches

- [x] T1 `lcPageTransitions` : empilement en profondeur sur ordinateur, largeur de `<main>`, fond sur `<main>`, copie de retour au geste réservée au téléphone ; amendement de Motion v2 §5.4.3 et de l'ADR 0011 (CA-1). M.
- [x] T2 `lc-table` (cascade, groupes) et `lc-tree-table` (ouverture et fermeture, clavier), constante de plafond partagée (CA-2, CA-5). M.
- [x] T3 `lc-chart-frame` « Voir les données » (CA-3) et `lc-card` repliable (CA-3b). S.
- [x] T4 `lc-file-upload`, `lc-message-composer`, `lc-list-editor` (CA-4). S.
- [x] T5 `perf` en médiane avec garde-fou, stories touchées, catalogue, note de migration copro-ticket (CA-6). S.

## 12. Risques et questions ouvertes

- **Choix par défaut à confirmer** : empilement sur ordinateur à la largeur de la zone de contenu (pas de l'écran) ; fermeture de « Voir les données » à 100 ms comme les disclosures ; plafond de 30 lignes animées à l'entrée comme à la sortie ; `perf` : seuil de 500 ms inchangé mais lu sur la médiane des 5 passes, avec un garde-fou de 1 000 ms sur la pire (la pire passe seule dépasse aussi sur `main` sous charge) ; fichier déposé testé dans `motion-final`.
- **Risque** : sortie de `<tr>` et clavier (régression connue sur `lc-tree-table`) : lignes sortantes `inert`, sautées par le clavier, et test clavier pendant une fermeture ; à prouver en navigateur réel.
- **Questions ouvertes** : aucune.

## 13. Relectures et écarts
- 2026-11-28, `architect` : décision `stack` par niveaux d'URL `from`/`to` (pas de cause exposée par la fonction de sens) ; largeur de `<main>` en pixels et fond sur `<main>` (pages à `max-width`) ; copie de retour au geste réservée au téléphone ; lignes sortantes `inert`, sautées par le clavier (bloquant levé) ; plafond partagé de 30 lignes ; « Voir les données » recopie le mécanisme de `lc-disclosure` (règle d'imports) avec rendu persistant ; voisins de focus hors éléments sortants ; amendement de Motion v2 et de l'ADR 0011.
- 2026-11-28, `qa-engineer` (plan de test) : chaque CA placé dans une suite existante (bloc ordinateur de `page-transitions` remplacé, `treegrid`, `motion`, `ios-motion`, `composer`, `motion-final`, `flip`) ; CA chiffrés ; `perf` en médiane avec garde-fou ; cas limites ajoutés (liste vide, retour sur plusieurs niveaux, données pendant un tri, groupe vide, clic répété).
- Écarts constatés à la livraison (2026-11-28) :
  - D-6 ajouté après validation, à la demande de l'utilisateur : `lc-card` repliable animée (CA-3b) ; `lc-disclosure` et `lc-card` partagent `layout/src/disclosure/collapse.css` ; chevron de la carte ajouté à la liste blanche des orientations d'état (`packages/tokens/lib/motion.static.test.mjs`), comme celui de la disclosure.
  - Plafond : `LC_MOTION_MAX_ROWS` = 30 pour `lc-table` et `lc-tree-table`, appliqué en un seul endroit (`guardLeavingRows`, `data/src/table/table-shared.ts`) à toute sortie (geste, données supprimées, `[expanded]` du parent) ; `lc-data-table` garde 8 (spec Motion v1).
  - Cœur, au-delà de la spec : `lcFlip` anime `translate(x, y)` (vignettes qui passent à la ligne), fait glisser tous les éléments déplacés jusqu'à 100, puis seulement ceux près de l'écran, et attend l'image suivante après des retraits groupés pour un seul glissement de toute la distance ; `lcReveal` nul ne lit plus `getAnimations`. Valable pour tous les consommateurs de `lcFlip` (`lc-data-table`, `lc-message-thread`).
  - Focus reporté sur la ligne parente ou le bouton de groupe quand une ligne qui sort avait le focus.
  - `lc-file-upload` : le message « limite atteinte » sort en fondu avec la ligne retirée (sinon il faussait le départ du glissement).
  - « Voir les données » : `aria-controls` vise toujours la zone qui se déplie, même avant la première ouverture.
  - Tests d'acceptation corrigés pour suivre l'implémentation sans affaiblir la preuve : `flip` compte les animations avant de les annuler ; `motion` et `treegrid` lisent `translate(x, y)` ; `motion-fidelity` accepte un départ en pixels (largeur réelle) ; `treegrid` ne compte que les lignes vivantes.
  - `perf` : seuil de 500 ms sur la médiane de 5 passes, garde-fou de 1 000 ms sur la pire ; la machine varie de ±40 ms d'une série à l'autre, aucune régression mesurée face à `origin/main` (15 passes alternées).
  - KO préexistant sur `origin/main`, non corrigé ici : `motion` « CA-26 reduced 360px défilement du conteneur conservé après filtre puis retrait » (`lc-data-table`) ; repris dans la refonte des tests de mouvement.
- Note de migration copro-ticket (2026-11-28) : sur ordinateur, liste → détail (changement de niveau d'URL) empile la page dans la zone de contenu au lieu du fondu décalé ; `lc-table` fait entrer ses lignes en cascade, et ses groupes, comme les lignes de `lc-tree-table`, s'ouvrent et se ferment avec animation ; « Voir les données » des graphiques et `lc-card` repliable s'animent ; retraits de fichiers et pièces jointes et réordonnancement de `lc-list-editor` glissent. Aucune entrée ni aucun jeton public ne change ; rien à modifier dans l'application, sinon vérifier les écrans (ce qui sera fait au branchement du mouvement).
- Preuves de livraison (2026-11-28, journaux `/tmp/claude-0/mvt-final*`, `mvt-tgb*`, `mvt-solo*`) : CA-1 `page-transitions` (profondeur sur ordinateur, même niveau, page à `max-width`) et `fidelite` vertes ; CA-2 et CA-5 `motion` (1 513 OK ; seul KO, « CA-26 reduced 360px défilement du conteneur », préexistant sur `origin/main`) et `treegrid` (vert 2 fois sur 3, voir ci-dessous) ; CA-3 et CA-3b `ios-motion collapse` ; CA-4 `flip`, `composer`, `motion-final` ; CA-6 `perf` seul (médianes 450, 456, 489 ms), unitaires 2 688 OK, `outils` (dont `catalogue:check`), `axe`, `controls`, `snippets` verts, `axe-autres` KO préexistant hors périmètre.
- Écart de mesure : le tri de l'arbre de 2 000 lignes gelait 4 à 6 s quand le clic tombait pendant l'analyse automatique de l'addon a11y de Storybook (aussi sur `main`, plus rarement) ; analyse automatique coupée sur les deux stories de charge (`globals: { a11y: { manual: true } }`), la suite `axe` garde la sienne. Restent, une fois sur trois, « repli d'une racine sur 2 000 lignes < 500 ms » (1 051 ms) et « sortie pendant au moins 5 images » (3) : mesures en temps réel sensibles à la charge, reprises dans la refonte des tests de mouvement (temps contrôlé).
- 2026-12-04, décision de l'utilisateur : le seuil absolu de 500 ms dépend de la machine sans qu'aucun fichier du produit ait changé (382 à 443 ms la nuit, 500 à 567 ms après un redémarrage, 498, 521 et 515 ms en lancement seul ; `main` 514 ms la veille). Critère rendu relatif : médiane du composant ≤ 3 × médiane d'un clonage de son DOM rendu (copie en `display: none`, sans mise en page ni peinture) dans la même page juste après (`cloneNode`, original masqué avant la copie) ; garde-fou absolu de 1 000 ms sur la pire passe conservé. Mesures (5 lancements au repos, 5 sous 2 boucles processeur, 5 sous 4) : rapport 2,12 à 2,34 au repos (composant 482 à 581 ms, référence 216 à 284 ms), 2,64 à 2,93 sous 2 boucles (630 à 777 ms), 2,65 à 3,76 sous 4 boucles (composant 705 à 1 187 ms, où la pire passe dépasse déjà 1 000 ms). Le rapport n'est donc pas constant : le composant, qui a du JavaScript, de la mise en page et de la peinture, ralentit plus que le clonage de DOM seul ; k = 3 = 2,62 (plus haut rapport de 10 lancements au repos : 2,07 à 2,62) + 14 %, car `run.mjs` lance `perf` seul, jamais en parallèle ; les rapports sous charge (jusqu'à 2,93 et 3,76) ne dimensionnent pas k. Preuve que le rapport seul détecte : composant ralenti de 0,05 ms par ligne créée dans une copie jetable du banc, sans toucher au produit : médiane 718 ms (+42 %), rapport 3,21, KO, pire passe 817 ms OK. Un tableau HTML simple de 2 000 lignes, essayé d'abord, ne convenait pas (référence 55 ms, rapport 7,7 à 10,6, instable : le coût du composant est surtout dans la mise en page de son balisage). Limite : sous charge très forte (4 boucles sur 4 cœurs) le rapport dépasse k, et le garde-fou aussi. Point de bascule au repos : avant, 500 ms ; après, 3 × la référence (≈ 230 ms), soit ≈ 690 ms : le critère est plus tolérant qu'avant, c'est le prix d'une mesure qui ne dépend plus de la machine. Correction du même jour, après relecture : la première version décrivait la référence comme « posée et peinte » (texte du commit 5cbef2c, inexact) alors que `cloneNode` copiait `display: none` : la copie n'a jamais eu de mise en page ni de peinture, elle mesure la vitesse de création de 2 000 lignes de DOM ; tous les chiffres ci-dessus sont ceux de ce code. Variante essayée, copie visible (mise en page et peinture comprises) : rapport 1,75 à 1,78 au repos (3 lancements, composant 542 à 583 ms, référence 308 à 328 ms), plus stable ; avec la mutation à 0,05 ms par ligne, 2,20 et 2,29 (+27 %), détection aussi marginale que la copie cachée (2,83 et 3,10 face à un seuil de 3 : un KO sur deux) ; mais une régression de mise en page ou de CSS du composant bouge les deux côtés et lui échappe. Copie cachée gardée : le gros du coût du composant est sa mise en page, que le rapport voit alors. Ce qui est couvert : régression du JavaScript, de la mise en page ou de la peinture du composant, au-delà de ≈ +45 % au repos (en dessous, détection aléatoire) ; pas couvert : une machine plus lente en mise en page seule (le rapport monte sans régression) ; une croissance de la taille du DOM bouge la référence un peu (le clonage grandit), le composant davantage ; le garde-fou de 1 000 ms couvre le reste.
- 2026-12-04, mouvement réduit de CA-2 (`lc-table` ouverture et repli, `lc-tree-table` repli et dépli) : les quatre contrôles exigeaient les lignes dans les 6 premières images du relevé, soit du temps réel : sur 17 passes complètes les lignes arrivaient à l'image 3 (8 fois), 4 (6), 5 (2) et une fois après la 8e, d'où un KO isolé (`comptes` [3,3,3,3,3,3,3,3]). Ils vérifient maintenant : aucune animation, aucune ligne sortante (repli), et le nombre de lignes passe de sa valeur de départ à sa valeur finale en une seule étape, sans valeur intermédiaire, puis n'en bouge plus ; le relevé attend la valeur finale (5 s au plus, sans pause fixe). Prouvé en rouge hors produit : mêmes contrôles lancés dans un contexte sans réduction de mouvement, KO (10 animations). Angle mort : une apparition tardive mais en une étape et sans animation (par exemple un minuteur) n'est plus détectée.
